# -*- coding: utf-8 -*-
"""按 F['codes']（主板剔除ST池）用新浪5分钟K线全量重建"今天"48时点。
口径与 rebuild_fear_mainboard.py 历史部分完全一致（同源新浪5分钟K线），
供 workflow 收盘重建调用，替换腾讯版以保证历史/今日口径统一。
"""
import json, requests, time, os, datetime, threading
from concurrent.futures import ThreadPoolExecutor, as_completed

BASE = os.path.dirname(os.path.abspath(__file__))
F = json.loads(open(BASE + '/fear_data.js', encoding='utf-8').read()[len('window.FEAR='):].rstrip(';'))
MF, ZT = F['mf'], F['zt']
SLOTS = MF['slots']; NS = len(SLOTS); SIDX = {t: i for i, t in enumerate(SLOTS)}
TH = [3, 5, 7, 9]
CODES = F['codes']

_bj = datetime.datetime.utcnow() + datetime.timedelta(hours=8)
TODAY = _bj.strftime('%Y%m%d')
_prevs = [d for d in MF['days'] if d < TODAY]
PREV = max(_prevs) if _prevs else None
if not PREV:
    print('!! 无早于今天的历史日，中止', flush=True); raise SystemExit(1)
ZPOOL_PREV = F['ztpool'].get(PREV, [])

def _is_trading_day():
    try:
        r = requests.get('https://qt.gtimg.cn/q=sh000001', timeout=10); r.encoding = 'gbk'
        return r.text.split('~')[30][:8] == TODAY
    except Exception:
        return False
if not _is_trading_day():
    print('今日 %s 非交易日，跳过' % TODAY, flush=True); raise SystemExit(0)
print('目标日', TODAY, '| 昨交易日', PREV, '| 昨涨停池', len(ZPOOL_PREV), '| 主板池', len(CODES), flush=True)

_tls = threading.local()
def sess():
    s = getattr(_tls, 's', None)
    if s is None:
        s = requests.Session(); s.headers.update({'User-Agent': 'Mozilla/5.0', 'Referer': 'https://finance.sina.com.cn/'}); _tls.s = s
    return s
def pfx(c): return 'sh' if c[0] == '6' else ('sz' if c[0] in '013' else 'bj')

def fetch(c):
    u = ('https://vip.stock.finance.sina.com.cn/quotes_service/api/json_v2.php/'
         'CN_MarketData.getKLineData?symbol=%s&scale=5&ma=no&datalen=120' % (pfx(c) + c))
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
        for i, chg in chgmap.items():
            for t in TH:
                if chg <= -t: today_dn[t][i] += 1
                if chg >= t: today_up[t][i] += 1

done = 0
with ThreadPoolExecutor(max_workers=16) as ex:
    for f in as_completed([ex.submit(work, c) for c in CODES]):
        f.result(); done += 1
        if done % 800 == 0: print('  抓取 %d/%d' % (done, len(CODES)), flush=True)
print('抓取完成，今日有效', n, '只', flush=True)
if n < 1500:
    print('!! 有效样本不足(%d)，中止写入（防脏数据）' % n, flush=True); raise SystemExit(1)

lastslot = max((max(m.keys()) for m in daychg.values()), default=0)
valid = lastslot + 1

avg = [0.0]*NS; win = [0.0]*NS; up5 = [0.0]*NS
ztvals = {i: [] for i in range(valid)}
for c in ZPOOL_PREV:
    m = daychg.get(c, {})
    for i in range(valid):
        if i in m: ztvals[i].append(m[i])
for i in range(valid):
    v = ztvals[i]
    if v:
        avg[i] = round(sum(v)/len(v), 3)
        win[i] = round(sum(1 for x in v if x > 0)/len(v)*100, 1)
        up5[i] = round(sum(1 for x in v if x >= 5)/len(v)*100, 1)
zt_today = [c for c, m in daychg.items() if any(v >= 9.8 for v in m.values())]

MF['days'][TODAY] = dict(n=n, dn={str(t): today_dn[t] for t in TH},
    up={str(t): today_up[t] for t in TH})
ZT['days'][TODAY] = dict(n=len(ZPOOL_PREV), avg=avg[:NS], win=win[:NS], up5=up5[:NS])
F['ztpool'][TODAY] = zt_today
MF['meta'].update(last=TODAY, days=len(MF['days']))
ZT['meta'].update(last=TODAY, days=len(ZT['days']))
out = ('window.FEAR={"mf":' + json.dumps(MF, ensure_ascii=False, separators=(',', ':')) +
       ',"zt":' + json.dumps(ZT, ensure_ascii=False, separators=(',', ':')) +
       ',"codes":' + json.dumps(CODES, ensure_ascii=False, separators=(',', ':')) +
       ',"ztpool":' + json.dumps(F['ztpool'], ensure_ascii=False, separators=(',', ':')) + '};')
open(BASE + '/fear_data.js', 'w', encoding='utf-8').write(out)
print('写入完成:', TODAY, '| valid', valid, '| 跌超5%截至', today_dn[5][lastslot],
      '| 今日涨停池', len(zt_today), '只', flush=True)
