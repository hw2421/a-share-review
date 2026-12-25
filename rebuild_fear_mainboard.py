# -*- coding: utf-8 -*-
"""按「沪深主板 + 剔除ST」口径重算全部情绪数据（历史分时+daily+今日）。
主板 = 600/601/603/605 + 000/001/002/003；ST/*ST/退市按当前名单剔除。
 - 分时日(105天)：新浪5分钟K线 datalen=5200 拉全历史，按主板池统计每48时点 跌超/涨超 3/5/7/9% 家数
 - daily日(124天)：本地日K缓存算收盘涨跌幅家数，48槽填收盘值(daily=1)
 - 昨涨停股表现：涨停池按主板池过滤后重算
 - 今日(20261216)：同样用新浪5分钟K线(与历史同源，口径一致)覆盖
输出 market_fear_data.json / zt_intraday_data.json / fear_data.js
"""
import json, requests, time, threading, os, datetime
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed

BASE = os.path.dirname(os.path.abspath(__file__))
MAIN = json.load(open('/tmp/main_codes.json'))          # 主板池(已剔除ST)
STPOOL = set(json.load(open('/tmp/st_codes.json')))
MF0 = json.load(open(BASE + '/market_fear_data.json'))
ZT0 = json.load(open(BASE + '/zt_intraday_data.json'))
PC = json.load(open(BASE + '/.pool_cache.json'))
KCO = json.load(open(BASE + '/.stock_kline_cache.json')) # 日K缓存
SLOTS = MF0['slots']; NS = len(SLOTS); SIDX = {t: i for i, t in enumerate(SLOTS)}
TH = [3, 5, 7, 9]
INTR_DAYS = set(d for d in MF0['days'] if not MF0['days'][d].get('daily'))
print('主板池', len(MAIN), '只 | 分时日', len(INTR_DAYS), '| 剔除ST', len(STPOOL), flush=True)

_tls = threading.local()
def sess():
    s = getattr(_tls, 's', None)
    if s is None:
        s = requests.Session(); s.headers.update({'User-Agent': 'Mozilla/5.0', 'Referer': 'https://finance.sina.com.cn/'}); _tls.s = s
    return s
def pfx(c): return 'sh' if c[0] == '6' else ('sz' if c[0] in '013' else 'bj')

# ---------- 1) 分时：新浪5分钟K线全历史 ----------
def fetch5(c):
    u = ('https://vip.stock.finance.sina.com.cn/quotes_service/api/json_v2.php/'
         'CN_MarketData.getKLineData?symbol=%s&scale=5&ma=no&datalen=5200' % (pfx(c) + c))
    for a in range(3):
        try:
            arr = json.loads(sess().get(u, timeout=25).text)
            if isinstance(arr, list) and len(arr) > 0:
                return c, arr
        except Exception:
            pass
        time.sleep(0.3 * (a + 1))
    return c, None

# daychg[day][i] = chg%  按股票聚合
day_dn = defaultdict(lambda: {t: [0]*NS for t in TH})
day_up = defaultdict(lambda: {t: [0]*NS for t in TH})
day_n = defaultdict(int)   # 每天有完整分时bar的股票数（判断该天分时是否可信）
code_daychg = {}   # code -> {day: {i: pct}}
n5 = 0; lock = threading.Lock()
def work5(c):
    global n5
    _, arr = fetch5(c)
    if not arr: return
    # 按日分组
    bd = defaultdict(dict)   # day -> {slotidx: close}
    for b in arr:
        ds = b['day']; day = ds[:10].replace('-', ''); t = ds[11:16]
        i = SIDX.get(t)
        if i is None: continue
        try: cl = float(b['close'])
        except Exception: continue
        if cl > 0: bd[day][i] = cl
    if not bd: return
    days_sorted = sorted(bd)
    cd = {}
    for k, day in enumerate(days_sorted):
        if k == 0: continue
        prevc = max(bd[days_sorted[k-1]].values()) if bd[days_sorted[k-1]] else 0
        # 昨收应为前一日最后一根bar(15:00)收盘；用最大slot对应值
        pb = bd[days_sorted[k-1]]
        prevc = pb[max(pb.keys())] if pb else 0
        if prevc <= 0: continue
        chgmap = {i: (cl/prevc-1)*100 for i, cl in bd[day].items()}
        if not chgmap: continue
        cd[day] = chgmap
        with lock:
            if len(bd[day]) >= 6:   # 该天该股分时bar足够（首日截断只9根也给算，但整体看day_n）
                day_n[day] += 1
            for i, chg in chgmap.items():
                for t in TH:
                    if chg <= -t: day_dn[day][t][i] += 1
                    if chg >= t: day_up[day][t][i] += 1
    with lock:
        n5 += 1
        code_daychg[c] = cd

done = 0
with ThreadPoolExecutor(max_workers=16) as ex:
    for f in as_completed([ex.submit(work5, c) for c in MAIN]):
        f.result(); done += 1
        if done % 600 == 0: print('  分时抓取 %d/%d' % (done, len(MAIN)), flush=True)
print('分时抓取完成，有效', n5, '只 | 覆盖交易日', len(day_dn), flush=True)

# ---------- 2) daily日：日K缓存算收盘家数 ----------
KC_MAIN = {c: KCO[c] for c in MAIN if c in KCO}
def kc_pct(barseq):
    """日K barseq -> {day: pct} 相邻交易日收盘涨跌幅(仅2026)"""
    seq = []
    for b in barseq:
        day = str(b[0])[:8]
        if day.startswith('2026'):
            try: seq.append((day, float(b[2])))  # b[2]=收盘
            except Exception: pass
    out = {}
    for i in range(1, len(seq)):
        day, cl = seq[i]; prev = seq[i-1][1]
        if prev > 0: out[day] = (cl/prev-1)*100
    return out
kc_daypct = {c: kc_pct(v) for c, v in KC_MAIN.items()}
daily_dn = defaultdict(lambda: {t: 0 for t in TH})
daily_up = defaultdict(lambda: {t: 0 for t in TH})
for c, dd in kc_daypct.items():
    for day, pct in dd.items():
        for t in TH:
            if pct <= -t: daily_dn[day][t] += 1
            if pct >= t: daily_up[day][t] += 1

# ---------- 3) 组装 MF ----------
newMF = {'meta': dict(MF0['meta']), 'slots': SLOTS, 'days': {}}
# all_days 纳入分时抓到的全部交易日（含今日）+ daily日
all_days = sorted(set(day_dn) | set(INTR_DAYS) | set(daily_dn))
MIN_INTR = int(len(MAIN) * 0.6)   # 分时可信：至少60%主板股有完整分时
intr_ok_days = []
for day in all_days:
    if day in day_dn and day_n.get(day, 0) >= MIN_INTR:
        n_used = day_n[day]
        newMF['days'][day] = dict(n=n_used,
            dn={str(t): day_dn[day][t] for t in TH},
            up={str(t): day_up[day][t] for t in TH})
        intr_ok_days.append(day)
    else:
        # 分时残缺(如新浪首日20260714只有9根bar)或更早 → 回退daily收盘口径
        dd = daily_dn.get(day)
        if dd is None:   # 日K缓存没有的日子(如今天) 但分时也不够 → 跳过
            continue
        newMF['days'][day] = dict(n=len(KC_MAIN),
            dn={str(t): [dd[t]]*NS for t in TH},
            up={str(t): [daily_up[day][t]]*NS for t in TH}, daily=1)
INTR_DAYS_FINAL = set(intr_ok_days)
alld = sorted(newMF['days'])
newMF['meta'].update(src='新浪5分钟K线(近105天)+日K线(2026全年)|沪深主板剔除ST',
    days=len(alld), first=alld[0], last=alld[-1], stocks=len(MAIN), hit=n5,
    intraday_days=len([d for d in alld if not newMF['days'][d].get('daily')]),
    universe='沪深主板(600/601/603/605/000/001/002/003)剔除ST')

# ---------- 4) 组装 ZT（昨涨停股表现，按主板池过滤）----------
MAINSET = set(MAIN)
def pool_main(day):
    lst = PC.get(day)
    if not lst: return None
    return set(str(s.get('code', '')) for s in lst if str(s.get('code', '')) in MAINSET)
alld_z = sorted(newMF['days'])
prevof = {alld_z[i]: (alld_z[i-1] if i>0 else None) for i in range(len(alld_z))}
newZT = {'meta': dict(ZT0['meta']), 'slots': SLOTS, 'days': {}}
for i, day in enumerate(alld_z):
    p = prevof.get(day)
    zpool = pool_main(p) if p else None
    if not zpool: continue
    intr = day in INTR_DAYS_FINAL
    if intr:
        avg=[0.0]*NS; win=[0.0]*NS; up5=[0.0]*NS
        vals={i: [] for i in range(NS)}
        for c in zpool:
            m = code_daychg.get(c, {}).get(day, {})
            for i, v in m.items(): vals[i].append(v)
        for i in range(NS):
            v=vals[i]
            if v:
                avg[i]=round(sum(v)/len(v),3)
                win[i]=round(sum(1 for x in v if x>0)/len(v)*100,1)
                up5[i]=round(sum(1 for x in v if x>=5)/len(v)*100,1)
        newZT['days'][day]=dict(n=len(zpool),avg=avg,win=win,up5=up5)
    else:
        vals=[]
        for c in zpool:
            v=kc_daypct.get(c,{}).get(day)
            if v is not None: vals.append(v)
        if vals:
            a=round(sum(vals)/len(vals),3); w=round(sum(1 for x in vals if x>0)/len(vals)*100,1)
            u=round(sum(1 for x in vals if x>=5)/len(vals)*100,1)
            newZT['days'][day]=dict(n=len(vals),avg=[a]*NS,win=[w]*NS,up5=[u]*NS,daily=1)
zdays=sorted(newZT['days'])
newZT['meta'].update(days=len(zdays),first=zdays[0],last=zdays[-1],
    note='沪深主板剔除ST|近105天5分钟分时+2026全年收盘口径', stocks=len(MAIN))

json.dump(newMF, open(BASE+'/market_fear_data.json','w',encoding='utf-8'), ensure_ascii=False, separators=(',',':'))
json.dump(newZT, open(BASE+'/zt_intraday_data.json','w',encoding='utf-8'), ensure_ascii=False, separators=(',',':'))
mfjs=json.dumps(newMF,ensure_ascii=False,separators=(',',':'))
ztjs=json.dumps(newZT,ensure_ascii=False,separators=(',',':'))
codejs=json.dumps(MAIN,ensure_ascii=False,separators=(',',':'))
# ztpool: 从原fear_data取涨停池，按主板池过滤
F0=json.loads(open(BASE+'/fear_data.js',encoding='utf-8').read()[len('window.FEAR='):].rstrip().rstrip().rstrip(';'))
ztpool={d:[c for c in lst if c in MAINSET] for d,lst in F0['ztpool'].items()}
pooljs=json.dumps(ztpool,ensure_ascii=False,separators=(',',':'))
open(BASE+'/fear_data.js','w',encoding='utf-8').write(
    'window.FEAR={"mf":'+mfjs+',"zt":'+ztjs+',"codes":'+codejs+',"ztpool":'+pooljs+'};')
print('输出完成: MF %d天(分时%d) ZT %d天 codes %d | fear_data.js %.2fMB' % (
    len(alld), newMF['meta']['intraday_days'], len(zdays), len(MAIN),
    os.path.getsize(BASE+'/fear_data.js')/1e6), flush=True)
