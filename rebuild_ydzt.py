# -*- coding: utf-8 -*-
"""情绪温度新口径：mf.days[d].dn = 「昨日涨停股」在 d 日跌超 3/5/7/9% 的家数。
统计对象 = 前一交易日涨停股(沪深主板剔除ST)，与 ZT(昨涨停股表现)同源。
分时日(新浪5分钟K线近105天)：按48时点统计；早期用日K收盘(daily=1)。
输出 fear_data.js / market_fear_data.json（zt 保持不变）。
"""
import json, requests, time, os, threading
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed

BASE = os.path.dirname(os.path.abspath(__file__))
F0 = json.loads(open(BASE + '/fear_data.js', encoding='utf-8').read()[len('window.FEAR='):].rstrip(';'))
MAIN = F0['codes']; MAINSET = set(MAIN)
PC = json.load(open(BASE + '/.pool_cache.json'))
KCO = json.load(open(BASE + '/.stock_kline_cache.json'))
MF0 = json.load(open(BASE + '/market_fear_data.json'))
SLOTS = MF0['slots']; NS = len(SLOTS); SIDX = {t: i for i, t in enumerate(SLOTS)}
TH = [3, 5, 7, 9]
print('主板池', len(MAIN), '| 涨停池天', len(PC), flush=True)

_tls = threading.local()
def sess():
    s = getattr(_tls, 's', None)
    if s is None:
        s = requests.Session(); s.headers.update({'User-Agent': 'Mozilla/5.0', 'Referer': 'https://finance.sina.com.cn/'}); _tls.s = s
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

# 只抓「曾出现在涨停池」的主板股（它们才可能成为"昨日涨停股"）
POOL_CODES = set()
for d, lst in PC.items():
    for s in lst:
        c = str(s.get('code', ''))
        if c in MAINSET: POOL_CODES.add(c)
print('曾涨停主板股', len(POOL_CODES), '只', flush=True)

code_daychg = {}   # code -> {day: {slotidx: pct}}
lock = threading.Lock(); done = 0
def work5(c):
    global done
    _, arr = fetch5(c)
    if not arr:
        with lock: done += 1
        return
    bd = defaultdict(dict)
    for b in arr:
        ds = b['day']; day = ds[:10].replace('-', ''); t = ds[11:16]
        i = SIDX.get(t)
        if i is None: continue
        try: cl = float(b['close'])
        except Exception: continue
        if cl > 0: bd[day][i] = cl
    ds_sorted = sorted(bd); cd = {}
    for k, day in enumerate(ds_sorted):
        if k == 0: continue
        pb = bd[ds_sorted[k-1]]
        prevc = pb[max(pb.keys())] if pb else 0
        if prevc <= 0: continue
        cd[day] = {i: (cl/prevc-1)*100 for i, cl in bd[day].items()}
    with lock:
        done += 1; code_daychg[c] = cd
        if done % 600 == 0: print('  抓取 %d/%d' % (done, len(POOL_CODES)), flush=True)

with ThreadPoolExecutor(max_workers=16) as ex:
    for f in as_completed([ex.submit(work5, c) for c in POOL_CODES]):
        f.result()
print('分时抓取完成，有效', len(code_daychg), '只', flush=True)

# 日K缓存 -> {code: {day: pct}}
def kc_pct(barseq):
    seq = []
    for b in barseq:
        day = str(b[0])[:8]
        if day.startswith('2026'):
            try: seq.append((day, float(b[2])))
            except Exception: pass
    out = {}
    for i in range(1, len(seq)):
        day, cl = seq[i]; prev = seq[i-1][1]
        if prev > 0: out[day] = (cl/prev-1)*100
    return out
kc_daypct = {c: kc_pct(v) for c, v in KCO.items() if c in MAINSET}

alld = sorted(set(MF0['days']) | set(PC))
prevof = {alld[i]: (alld[i-1] if i > 0 else None) for i in range(len(alld))}
def pool_main(day):
    lst = PC.get(day)
    if not lst: return None
    s = set(str(x.get('code', '')) for x in lst if str(x.get('code', '')) in MAINSET)
    return s or None

newMF = {'meta': dict(MF0['meta']), 'slots': SLOTS, 'days': {}}
intr_days = 0
for day in alld:
    p = prevof.get(day)
    zp = pool_main(p) if p else None
    if not zp: continue
    dn = {str(t): [0]*NS for t in TH}
    up = {str(t): [0]*NS for t in TH}
    # 分时统计：统计 zp 中有多少只抓到该天 >6 根bar
    have = 0
    vals = {i: [] for i in range(NS)}
    for c in zp:
        m = code_daychg.get(c, {}).get(day)
        if m and len(m) >= 6:
            have += 1
            for i, v in m.items(): vals[i].append(v)
    if have >= max(1, len(zp)*0.6):
        # 分时口径：48 时点，每个时点只统计"已披露到该时点"的股票（分母=有bar且slot<=i的股票数）
        # 采用累计口径：时点 i 只累计 slot<=i 的涨跌（盘中越早样本越少），与历史分时家数一致
        cum = {i: [] for i in range(NS)}
        for c in zp:
            m = code_daychg.get(c, {}).get(day)
            if not m: continue
            for i in range(NS):
                if i in m: cum[i].append(m[i])
                elif len([k for k in m if k <= i]) >= 6:
                    pass  # 该股该时点无bar，跳过
        # 更简单稳健：直接按每个时点的横截面家数
        cross = {i: [] for i in range(NS)}
        for c in zp:
            m = code_daychg.get(c, {}).get(day, {})
            for i, v in m.items(): cross[i].append(v)
        for i in range(NS):
            vv = cross[i]
            for t in TH:
                dn[str(t)][i] = sum(1 for x in vv if x <= -t)
                up[str(t)][i] = sum(1 for x in vv if x >= t)
        newMF['days'][day] = dict(n=len(zp), dn=dn, up=up)
        intr_days += 1
    else:
        # 日K收盘口径
        dv = [kc_daypct.get(c, {}).get(day) for c in zp]
        dv = [x for x in dv if x is not None]
        if not dv: continue
        for t in TH:
            a = sum(1 for x in dv if x <= -t); b = sum(1 for x in dv if x >= t)
            dn[str(t)] = [a]*NS; up[str(t)] = [b]*NS
        newMF['days'][day] = dict(n=len(dv), dn=dn, up=up, daily=1)

days_out = sorted(newMF['days'])
newMF['meta'].update(
    src='昨日涨停股跌幅家数|新浪5分钟K线(近105天)+日K(2026)|沪深主板剔除ST',
    days=len(days_out), first=days_out[0], last=days_out[-1],
    stocks=len(MAIN), intraday_days=intr_days,
    universe='沪深主板剔除ST|统计对象=前一交易日涨停股')
MFJS = json.dumps(newMF, ensure_ascii=False, separators=(',', ':'))
ZTJS = json.dumps(F0['zt'], ensure_ascii=False, separators=(',', ':'))
CODEJS = json.dumps(MAIN, ensure_ascii=False, separators=(',', ':'))
# ztpool 补全为完整涨停池（主板过滤），便于口径/前端使用
ztpool = {d: sorted(str(x.get('code', '')) for x in lst if str(x.get('code', '')) in MAINSET) for d, lst in PC.items()}
POOLJS = json.dumps(ztpool, ensure_ascii=False, separators=(',', ':'))
open(BASE + '/fear_data.js', 'w', encoding='utf-8').write(
    'window.FEAR={"mf":'+MFJS+',"zt":'+ZTJS+',"codes":'+CODEJS+',"ztpool":'+POOLJS+'};')
json.dump(newMF, open(BASE + '/market_fear_data.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('输出完成: %d天(分时%d) | fear_data.js %.2fMB' % (
    len(days_out), intr_days, os.path.getsize(BASE+'/fear_data.js')/1e6), flush=True)
