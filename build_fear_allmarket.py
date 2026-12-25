# -*- coding: utf-8 -*-
"""情绪温度：全市场口径重建。
统计对象 = 全部沪深主板非ST股(F['codes'], 约3043只) —— 不再是「昨日涨停股」。
 - mf.days[d].dn[t] = 全市场在 d 日「跌超 t%」的家数(48时点横截面)
 - mf.days[d].up[t] = 全市场在 d 日「涨超 t%」的家数
 - 分时覆盖(新浪5分钟K线, 近约105天)：逐时点横截面家数；早期用日K缓存算收盘家数(平线 daily=1)
 - zt(昨涨停股均涨/胜率) 原样保留，供红虚线使用（独立维度）
输出 fear_data.js / market_fear_data.json。
"""
import json, requests, time, os, threading
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed

BASE = os.path.dirname(os.path.abspath(__file__))
F0 = json.loads(open(BASE + '/fear_data.js', encoding='utf-8').read()[len('window.FEAR='):].rstrip().rstrip().rstrip(';'))
MF0 = json.load(open(BASE + '/market_fear_data.json'))
KCO = json.load(open(BASE + '/.stock_kline_cache.json'))
CODES = list(F0['codes']); CODESET = set(CODES)
SLOTS = MF0['slots']; NS = len(SLOTS); SIDX = {t: i for i, t in enumerate(SLOTS)}
TH = [3, 5, 7, 9]
print('全市场股票', len(CODES), '| slots', NS, flush=True)

_tls = threading.local()
def sess():
    s = getattr(_tls, 's', None)
    if s is None:
        s = requests.Session(); s.headers.update({'User-Agent': 'Mozilla/5.0', 'Referer': 'https://finance.sina.com.cn/'})
        _tls.s = s
    return s
def pfx(c): return 'sh' if c[0] == '6' else ('sz' if c[0] in '013' else 'bj')

def fetch5(c):
    u = ('https://vip.stock.finance.sina.com.cn/quotes_service/api/json_v2.php/'
         'CN_MarketData.getKLineData?symbol=%s&scale=5&ma=no&datalen=5200' % (pfx(c) + c))
    for a in range(3):
        try:
            arr = json.loads(sess().get(u, timeout=25).text)
            if isinstance(arr, list) and len(arr): return c, arr
        except Exception: pass
        time.sleep(0.3 * (a + 1))
    return c, None

# code -> {day: {slotidx: pct}}，按「当日收盘 vs 昨收盘」计算成就点涨跌幅
code_daychg = {}
lock = threading.Lock(); done = 0
def work5(c):
    global done
    _, arr = fetch5(c)
    if arr:
        bd = defaultdict(dict)
        for b in arr:
            ds = b['day']; day = ds[:10].replace('-', ''); t = ds[11:16]
            i = SIDX.get(t)
            if i is None: continue
            try: cl = float(b['close'])
            except Exception: continue
            if cl > 0: bd[day][i] = cl
        ds_sorted = sorted(bd); cd = {}
        for k in range(1, len(ds_sorted)):
            day = ds_sorted[k]; prev = bd[ds_sorted[k-1]]
            prevc = prev[max(prev.keys())] if prev else 0
            if prevc <= 0: continue
            cd[day] = {i: (cl/prevc-1)*100 for i, cl in bd[day].items()}
        with lock:
            code_daychg[c] = cd
    with lock:
        done += 1
        if done % 400 == 0: print('  抓取 %d/%d' % (done, len(CODES)), flush=True)

with ThreadPoolExecutor(max_workers=18) as ex:
    for f in as_completed([ex.submit(work5, c) for c in CODES]):
        f.result()
print('分时抓取完成，有效', len(code_daychg), '只', flush=True)

# 收集所有交易日(分时出现的 + 日K缓存的 + 原有 days)
intr_days = set()
for c, cd in code_daychg.items(): intr_days.update(cd.keys())
# 只取 2026 的交易日（与历史口径一致）
intr_days = sorted(d for d in intr_days if d.startswith('2026'))
print('分时交易日', len(intr_days), intr_days[0] if intr_days else '-', '~', intr_days[-1] if intr_days else '-', flush=True)

newMF = {'meta': dict(MF0['meta']), 'slots': SLOTS, 'days': {}}
# ---- 1) 分时日：逐时点全市场横截面家数 ----
for day in intr_days:
    dn = {str(t): [0]*NS for t in TH}
    up = {str(t): [0]*NS for t in TH}
    cross = {i: [] for i in range(NS)}   # slot -> [pct across all stocks]
    have = 0
    for c in CODES:
        m = code_daychg.get(c, {}).get(day)
        if not m: continue
        if len(m) >= 6: have += 1
        for i, v in m.items(): cross[i].append(v)
    # 有效样本阈值：分时日至少要有全市场 50% 的股票有数据
    if have < len(CODES) * 0.5:
        continue
    for i in range(NS):
        vv = cross[i]
        for t in TH:
            dn[str(t)][i] = sum(1 for x in vv if x <= -t)
            up[str(t)][i] = sum(1 for x in vv if x >= t)
    newMF['days'][day] = dict(n=have, dn=dn, up=up)
print('分时写入', len(newMF['days']), '天', flush=True)

# ---- 2) 早期日(日K缓存)：收盘家数(平线) ----
def kc_pct(barseq):
    seq = []
    for b in barseq:
        day = str(b[0])[:8]
        if day.startswith('2026'):
            try: seq.append((day, float(b[2])))  # bar=[日期,开,收,低,高,量]
            except Exception: pass
    out = {}
    for i in range(1, len(seq)):
        day, cl = seq[i]; prev = seq[i-1][1]
        if prev > 0: out[day] = (cl/prev-1)*100
    return out
kc_daypct = {c: kc_pct(KCO[c]) for c in CODES if c in KCO}
alld = sorted(set(MF0['days']) | set(intr_days))
n_daily = 0
for day in alld:
    if day in newMF['days']: continue
    dv = [kc_daypct.get(c, {}).get(day) for c in CODES]
    dv = [x for x in dv if x is not None]
    if len(dv) < len(CODES) * 0.5: continue
    dn = {str(t): [0]*NS for t in TH}
    up = {str(t): [0]*NS for t in TH}
    for t in TH:
        a = sum(1 for x in dv if x <= -t); b = sum(1 for x in dv if x >= t)
        dn[str(t)] = [a]*NS; up[str(t)] = [b]*NS
    newMF['days'][day] = dict(n=len(dv), dn=dn, up=up, daily=1)
    n_daily += 1
print('日K补', n_daily, '天', flush=True)

days_out = sorted(newMF['days'])
intraday_days = sum(1 for d in days_out if not newMF['days'][d].get('daily'))
newMF['meta'].update(
    src='全市场沪深主板非ST股跌幅家数|新浪5分钟K线(近105天)+日K(2026)|统计对象=全部主板非ST股',
    days=len(days_out), first=days_out[0], last=days_out[-1],
    stocks=len(CODES), hit=len(CODES), intraday_days=intraday_days,
    universe='沪深主板剔除ST|统计对象=全部主板非ST股(非昨涨停股)')
MFJS = json.dumps(newMF, ensure_ascii=False, separators=(',', ':'))
ZTJS = json.dumps(F0['zt'], ensure_ascii=False, separators=(',', ':'))
CODEJS = json.dumps(CODES, ensure_ascii=False, separators=(',', ':'))
POOLJS = json.dumps(F0['ztpool'], ensure_ascii=False, separators=(',', ':'))
open(BASE + '/fear_data.js', 'w', encoding='utf-8').write(
    'window.FEAR={"mf":'+MFJS+',"zt":'+ZTJS+',"codes":'+CODEJS+',"ztpool":'+POOLJS+'};')
json.dump(newMF, open(BASE + '/market_fear_data.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
# 抽样打印最近几天的收盘跌超5%家数
for d in days_out[-5:]:
    rec = newMF['days'][d]
    print('  ', d, '收盘跌超5%', rec['dn']['5'][-1], '只', '样本', rec['n'], 'daily' if rec.get('daily') else '分时', flush=True)
print('输出完成: %d天(分时%d) | fear_data.js %.2fMB' % (
    len(days_out), intraday_days, os.path.getsize(BASE+'/fear_data.js')/1e6), flush=True)
