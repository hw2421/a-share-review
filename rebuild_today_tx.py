# -*- coding: utf-8 -*-
"""用腾讯历史5分钟K线(ifzq.gtimg.cn m5)全量重建"今天"48个时点的情绪数据。
口径与 update_fear_today.py 完全一致：跌超/涨超 3/5/7/9% 家数，昨收=前一交易日末根收盘。
用途：新浪K线在 Actions/本地被限流时，用腾讯线路补全天（含下午）数据。
"""
import json, requests, time, os, datetime, threading, sys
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
PREV_DASH = PREV[:4] + '-' + PREV[4:6] + '-' + PREV[6:]
TODAY_DASH = TODAY[:4] + '-' + TODAY[4:6] + '-' + TODAY[6:]
ZPOOL_PREV = F['ztpool'].get(PREV, [])

# 交易日预检：腾讯上证指数行情日期必须等于今天（节假日/周末跳过）
def _is_trading_day():
    try:
        r = requests.get('https://qt.gtimg.cn/q=sh000001', timeout=10)
        r.encoding = 'gbk'
        qday = r.text.split('~')[30][:8]
        return qday == TODAY, qday
    except Exception as e:
        print('预检失败:', e, flush=True)
        return False, ''
_ok, _qday = _is_trading_day()
if not _ok:
    print('今日 %s 非交易日/行情日期=%s，跳过重建' % (TODAY, _qday), flush=True)
    raise SystemExit(0)
print('目标日', TODAY, '| 昨交易日', PREV, '| 昨涨停池', len(ZPOOL_PREV), '只', flush=True)

_tls = threading.local()
def sess():
    s = getattr(_tls, 's', None)
    if s is None:
        s = requests.Session()
        s.headers.update({'User-Agent': 'Mozilla/5.0'})
        _tls.s = s
    return s

def pfx(c):
    return 'sh' if c[0] == '6' else ('sz' if c[0] in '013' else 'bj')

def fetch(code):
    sym = pfx(code) + code
    url = 'https://ifzq.gtimg.cn/appstock/app/kline/mkline?param=%s,m5,,320' % sym
    for a in range(3):
        try:
            d = sess().get(url, timeout=15).json()
            mk = ((d.get('data') or {}).get(sym) or {}).get('m5') or []
            if mk:
                return code, mk
        except Exception:
            pass
        time.sleep(0.3 * (a + 1))
    return code, None

today_dn = {t: [0] * NS for t in TH}
today_up = {t: [0] * NS for t in TH}
daychg = {}
n = 0
lock = threading.Lock()

def work(code):
    global n
    _, mk = fetch(code)
    if not mk:
        return
    prevc = None
    todaybars = {}
    for x in mk:
        ts = str(x[0]); day = ts[:8]; t = ts[8:12]
        try:
            c = float(x[2])  # 收盘价字段
        except Exception:
            continue
        if c <= 0:
            continue
        if day == PREV:
            prevc = c            # 昨交易日最后一根（遍历顺序时间升序，最后赋值即15:00）
        elif day == TODAY:
            hhmm = t[:2] + ':' + t[2:]
            if hhmm in SIDX:
                todaybars[SIDX[hhmm]] = c
    if not prevc or not todaybars:
        return
    chgmap = {i: (c / prevc - 1) * 100 for i, c in todaybars.items()}
    with lock:
        n += 1
        daychg[code] = chgmap
        for i, chg in chgmap.items():
            for th in TH:
                if chg <= -th: today_dn[th][i] += 1
                if chg >= th: today_up[th][i] += 1

done = 0
with ThreadPoolExecutor(max_workers=16) as ex:
    for fut in as_completed([ex.submit(work, c) for c in CODES]):
        fut.result()
        done += 1
        if done % 800 == 0:
            print('  抓取 %d/%d' % (done, len(CODES)), flush=True)
print('抓取完成，今日有效股票', n, '只', flush=True)

# 收盘后重建全天：可信时点为全天
lastslot = max((max(m.keys()) for m in daychg.values()), default=0)
lastslot = max(lastslot, 0)
valid = lastslot + 1
print('今日有效时点', valid, '（至', SLOTS[lastslot], '）', flush=True)

# 昨涨停股今日分时表现
avg = [0.0] * NS; win = [0.0] * NS; up5 = [0.0] * NS
ztvals = {i: [] for i in range(valid)}
for code in ZPOOL_PREV:
    m = daychg.get(code, {})
    for i in range(valid):
        if i in m:
            ztvals[i].append(m[i])
for i in range(valid):
    v = ztvals[i]
    if v:
        avg[i] = round(sum(v) / len(v), 3)
        win[i] = round(sum(1 for x in v if x > 0) / len(v) * 100, 1)
        up5[i] = round(sum(1 for x in v if x >= 5) / len(v) * 100, 1)

zt_today = [c for c, m in daychg.items() if any(v >= 9.8 for v in m.values())]

MF['days'][TODAY] = dict(n=n,
    dn={str(t): today_dn[t] for t in TH}, up={str(t): today_up[t] for t in TH},
    valid=valid)
ZT['days'][TODAY] = dict(n=len(ZPOOL_PREV), avg=avg[:NS], win=win[:NS], up5=up5[:NS], valid=valid)
F['ztpool'][TODAY] = zt_today
MF['meta'].update(last=TODAY, days=len(MF['days']))
ZT['meta'].update(last=TODAY, days=len(ZT['days']))
out = ('window.FEAR={"mf":' + json.dumps(MF, ensure_ascii=False, separators=(',', ':')) +
       ',"zt":' + json.dumps(ZT, ensure_ascii=False, separators=(',', ':')) +
       ',"codes":' + json.dumps(CODES, ensure_ascii=False, separators=(',', ':')) +
       ',"ztpool":' + json.dumps(F['ztpool'], ensure_ascii=False, separators=(',', ':')) + '};')
open(BASE + '/fear_data.js', 'w', encoding='utf-8').write(out)
print('写入完成:', TODAY, '| 跌超5%截至', today_dn[5][lastslot],
      '| 昨涨停均涨(最新)', avg[lastslot], '% | 今日涨停池', len(zt_today), '只', flush=True)
print('fear_data.js %.2fMB' % (os.path.getsize(BASE + '/fear_data.js') / 1e6), flush=True)
