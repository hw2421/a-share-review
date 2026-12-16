# -*- coding: utf-8 -*-
"""盘后重建「今天」情绪温度（昨日涨停股口径）。
统计对象＝前一交易日涨停股(主板剔除ST)：
 - mf.days[今天].dn = 这些股今天跌超 3/5/7/9% 的家数(48时点横截面)
 - zt.days[今天]    = 这些股今天均涨/胜率/涨超5%(与历史同源)
数据源：新浪5分钟K线(datalen=120)。与 rebuild_ydzt.py 历史口径一致。
今日涨停池写回 .pool_cache.json 供次日使用（若当日已有则不覆盖）。
非交易日退出码 0；样本不足退出码 1（防脏数据）。
"""
import json, requests, time, os, datetime, threading
from concurrent.futures import ThreadPoolExecutor, as_completed

BASE = os.path.dirname(os.path.abspath(__file__))
def load_fd():
    return json.loads(open(BASE + '/fear_data.js', encoding='utf-8').read()[len('window.FEAR='):].rstrip(';'))
F = load_fd()
MF, ZT = F['mf'], F['zt']
SLOTS = MF['slots']; NS = len(SLOTS); SIDX = {t: i for i, t in enumerate(SLOTS)}
TH = [3, 5, 7, 9]
CODES = set(F['codes'])

_bj = datetime.datetime.utcnow() + datetime.timedelta(hours=8)
TODAY = _bj.strftime('%Y%m%d')
_prevs = [d for d in MF['days'] if d < TODAY]
PREV = max(_prevs) if _prevs else None
if not PREV:
    print('!! 无早于今天的历史日，中止', flush=True); raise SystemExit(1)

PC = json.load(open(BASE + '/.pool_cache.json'))
# 昨涨停池：优先 pool_cache，回退 fear.ztpool
def prev_pool():
    if PREV in PC:
        return set(str(x.get('code', '')) for x in PC[PREV] if str(x.get('code', '')) in CODES)
    return set(F['ztpool'].get(PREV, []))
ZPOOL_PREV = prev_pool()
if not ZPOOL_PREV:
    print('!! 昨日涨停池为空，中止', flush=True); raise SystemExit(1)

def _is_trading_day():
    try:
        r = requests.get('https://qt.gtimg.cn/q=sh000001', timeout=10); r.encoding = 'gbk'
        return r.text.split('~')[30][:8] == TODAY
    except Exception:
        return False
if not _is_trading_day():
    print('今日 %s 非交易日，跳过' % TODAY, flush=True); raise SystemExit(0)
print('目标日', TODAY, '| 昨交易日', PREV, '| 昨涨停股', len(ZPOOL_PREV), '只', flush=True)

_tls = threading.local()
def sess():
    s = getattr(_tls, 's', None)
    if s is None:
        s = requests.Session(); s.headers.update({'User-Agent': 'Mozilla/5.0', 'Referer': 'https://finance.sina.com.cn/'}); _tls.s = s
    return s
def pfx(c): return 'sh' if c[0] == '6' else ('sz' if c[0] in '013' else 'bj')
def fetch(c):
    u = ('https://vip.stock.finance.sina.com.cn/quotes_service/api/json_v2.php/'
         'CN_MarketData.getKLineData?symbol=%s&scale=5&ma=no&datalen=160' % (pfx(c) + c))
    for a in range(3):
        try:
            arr = json.loads(sess().get(u, timeout=25).text)
            if isinstance(arr, list): return c, arr
        except Exception: pass
        time.sleep(0.3 * (a + 1))
    return c, None

today_dn = {t: [0]*NS for t in TH}
today_up = {t: [0]*NS for t in TH}
daychg = {}
n = 0; lock = threading.Lock()
def work(c):
    global n
    _, arr = fetch(c)
    if not arr: return
    bd = {}
    for b in arr:
        day = b['day'][:10].replace('-', ''); t = b['day'][11:16]
        i = SIDX.get(t)
        if i is None: continue
        try: cl = float(b['close'])
        except Exception: continue
        if cl > 0: bd.setdefault(day, {})[i] = cl
    pb = bd.get(PREV, {})
    prevc = pb[max(pb.keys())] if pb else 0
    cd = bd.get(TODAY, {})
    if not prevc or not cd: return
    chgmap = {i: (cl/prevc-1)*100 for i, cl in cd.items()}
    with lock:
        n += 1; daychg[c] = chgmap
        # 横截面：每个时点统计已披露到该时点的股票中跌超家数
        for i, chg in chgmap.items():
            for t in TH:
                if chg <= -t: today_dn[t][i] += 1
                if chg >= t: today_up[t][i] += 1

done = 0
with ThreadPoolExecutor(max_workers=12) as ex:
    for f in as_completed([ex.submit(work, c) for c in ZPOOL_PREV]):
        f.result(); done += 1
        if done % 20 == 0: print('  抓取 %d/%d' % (done, len(ZPOOL_PREV)), flush=True)
print('抓取完成，昨涨停股今日有效', n, '只', flush=True)
if n < max(3, len(ZPOOL_PREV)*0.5):
    print('!! 有效样本不足(%d/%d)，中止写入（防脏数据）' % (n, len(ZPOOL_PREV)), flush=True); raise SystemExit(1)

lastslot = max((max(m.keys()) for m in daychg.values()), default=0)
valid = lastslot + 1
# 横截面家数：某时点 i 只统计「有该时点bar」的股票，天然随 i 递增样本
avg = [0.0]*NS; win = [0.0]*NS; up5 = [0.0]*NS
ztvals = {i: [] for i in range(NS)}
for c in ZPOOL_PREV:
    m = daychg.get(c, {})
    for i, v in m.items(): ztvals[i].append(v)
for i in range(NS):
    v = ztvals[i]
    if v:
        avg[i] = round(sum(v)/len(v), 3)
        win[i] = round(sum(1 for x in v if x > 0)/len(v)*100, 1)
        up5[i] = round(sum(1 for x in v if x >= 5)/len(v)*100, 1)

MF['days'][TODAY] = dict(n=len(ZPOOL_PREV), dn={str(t): today_dn[t] for t in TH},
    up={str(t): today_up[t] for t in TH})
ZT['days'][TODAY] = dict(n=len(ZPOOL_PREV), avg=avg, win=win, up5=up5)
# 今日涨停池（涨幅≥9.8%）写回 pool_cache，供次日统计
zt_today = sorted(c for c, m in daychg.items() if any(v >= 9.8 for v in m.values()))
if TODAY not in PC and zt_today:
    PC[TODAY] = [{'code': c} for c in zt_today]
    json.dump(PC, open(BASE + '/.pool_cache.json', 'w', encoding='utf-8'), ensure_ascii=False)
F['ztpool'][TODAY] = zt_today
MF['meta'].update(last=TODAY, days=len(MF['days']))
ZT['meta'].update(last=TODAY, days=len(ZT['days']))
out = ('window.FEAR={"mf":' + json.dumps(MF, ensure_ascii=False, separators=(',', ':')) +
       ',"zt":' + json.dumps(ZT, ensure_ascii=False, separators=(',', ':')) +
       ',"codes":' + json.dumps(F['codes'], ensure_ascii=False, separators=(',', ':')) +
       ',"ztpool":' + json.dumps(F['ztpool'], ensure_ascii=False, separators=(',', ':')) + '};')
open(BASE + '/fear_data.js', 'w', encoding='utf-8').write(out)
print('写入完成:', TODAY, '| valid', valid, '| 昨涨停股跌超5%收盘', today_dn[5][min(lastslot, NS-1)],
      '| 今日涨停池', len(zt_today), '只', flush=True)
