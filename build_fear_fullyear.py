# -*- coding: utf-8 -*-
"""构建 2026 全年情绪温度数据：
  - 抓取全市场日K线(新浪 scale=240) → 每日收盘时点 跌超/涨超 阈值家数
  - 用涨停池 + 日K收盘涨跌 → 每日「昨日涨停股收盘均涨/胜率/涨超5%」
  - 与已有 5 分钟分时数据(105天)合并：有分时的日用真实48点，历史日仅收盘口径(48点填收盘值, daily=1)
  - 输出 market_fear_data.json / zt_intraday_data.json / fear_data.js
"""
import json, requests, time, threading, os
from concurrent.futures import ThreadPoolExecutor, as_completed
from collections import defaultdict

BASE = os.path.dirname(os.path.abspath(__file__))
kc = json.load(open(os.path.join(BASE, '.stock_kline_cache.json'), encoding='utf-8'))
PC = json.load(open(os.path.join(BASE, '.pool_cache.json'), encoding='utf-8'))
MF = json.load(open(os.path.join(BASE, 'market_fear_data.json'), encoding='utf-8'))
ZT = json.load(open(os.path.join(BASE, 'zt_intraday_data.json'), encoding='utf-8'))
SLOTS = MF['slots']; NS = len(SLOTS)
CODES = sorted([c for c in kc.keys() if len(c) == 6 and c.isdigit()])
TH = [3, 5, 7, 9]

_tls = threading.local()
def sess():
    s = getattr(_tls, 's', None)
    if s is None:
        s = requests.Session()
        s.headers.update({'User-Agent': 'Mozilla/5.0', 'Referer': 'https://finance.sina.com.cn/'})
        _tls.s = s
    return s

def fetch(code):
    pfx = 'sh' if code[0] == '6' else ('sz' if code[0] in '013' else 'bj')
    url = ('https://vip.stock.finance.sina.com.cn/quotes_service/api/json_v2.php/'
           'CN_MarketData.getKLineData?symbol=%s&scale=240&ma=no&datalen=6000' % (pfx + code))
    for a in range(3):
        try:
            arr = json.loads(sess().get(url, timeout=25).text)
            if isinstance(arr, list):
                return code, arr
        except Exception:
            pass
        time.sleep(0.4 * (a + 1))
    return code, None

# pctday[day] = {code: pct}   （仅2026，相邻交易日日K收盘涨跌幅）
pctday = defaultdict(dict)
done = hit = 0
lock = threading.Lock()
def work(code):
    global done, hit
    code, arr = fetch(code); ok = False
    if arr:
        seq = []
        for b in arr:
            day = b['day'][:10].replace('-', '')
            if day.startswith('2026'):
                try: seq.append((day, float(b['close'])))
                except Exception: pass
        if len(seq) >= 2:
            for i in range(1, len(seq)):
                day, cl = seq[i]; prev = seq[i - 1][1]
                if prev > 0:
                    pctday[day][code] = (cl / prev - 1) * 100
            ok = True
    with lock:
        done += 1
        if ok: hit += 1
        if done % 500 == 0: print('  抓取 %d/%d 命中 %d' % (done, len(CODES), hit), flush=True)

with ThreadPoolExecutor(max_workers=16) as ex:
    for fut in as_completed([ex.submit(work, c) for c in CODES]):
        fut.result()
print('日K抓取完成 %d/%d' % (hit, len(CODES)), flush=True)

alldays = sorted(d for d in pctday if len(pctday[d]) > 800)
prevof = {alldays[i]: (alldays[i - 1] if i > 0 else None) for i in range(len(alldays))}
print('全年交易日 %d (%s ~ %s)' % (len(alldays), alldays[0], alldays[-1]), flush=True)

# ---- 每日收盘情绪家数 ----
def close_counts(day):
    c = {t: 0 for t in TH}; u = {t: 0 for t in TH}; n = 0
    for code, pct in pctday[day].items():
        n += 1
        for t in TH:
            if pct <= -t: c[t] += 1
            if pct >= t: u[t] += 1
    return n, c, u

# ---- 每日昨涨停股收盘表现 ----
def pool_codes(day):
    lst = PC.get(day)
    if not lst: return None
    return set(str(s.get('code', '')) for s in lst if len(str(s.get('code', ''))) == 6)

def zt_close(day):
    p = prevof.get(day)
    zc = pool_codes(p) if p else None
    if not zc: return None
    vals = [v for c, v in pctday[day].items() if c in zc]
    if not vals: return None
    return dict(n=len(vals), avg=round(sum(vals) / len(vals), 3),
                win=round(sum(1 for v in vals if v > 0) / len(vals) * 100, 1),
                up5=round(sum(1 for v in vals if v >= 5) / len(vals) * 100, 1))

# ---- 合并：有5分钟分时的日用真实数据，历史日用收盘口径 ----
newMF = {'meta': dict(MF['meta']), 'slots': SLOTS, 'days': {}}
newZT = {'meta': dict(ZT['meta']), 'slots': SLOTS, 'days': {}}
intraday_days = set(MF['days'])
for day in alldays:
    n, c, u = close_counts(day)
    if day in intraday_days:
        rec = MF['days'][day]
        newMF['days'][day] = dict(rec)  # 保留真实48点
        if day in ZT['days']:
            newZT['days'][day] = dict(ZT['days'][day])
        else:
            z = zt_close(day)
            if z:
                newZT['days'][day] = dict(n=z['n'],
                    avg=[z['avg']] * NS, win=[z['win']] * NS, up5=[z['up5']] * NS, daily=1)
    else:
        # 历史日：48点全填收盘值，标记 daily=1
        rec = dict(n=n, dn={str(t): [c[t]] * NS for t in TH},
                   up={str(t): [u[t]] * NS for t in TH}, daily=1)
        newMF['days'][day] = rec
        z = zt_close(day)
        if z:
            newZT['days'][day] = dict(n=z['n'],
                avg=[z['avg']] * NS, win=[z['win']] * NS, up5=[z['up5']] * NS, daily=1)

alld = sorted(newMF['days'])
newMF['meta'].update(src='新浪5分钟K线(近105天)+日K线(2026全年)', days=len(alld),
                     first=alld[0], last=alld[-1], stocks=len(CODES), hit=hit,
                     intraday_days=len(intraday_days))
newZT['meta'].update(days=len(newZT['days']), first=min(newZT['days']), last=max(newZT['days']),
                     note='近104天5分钟分时 + 2026全年收盘口径')

json.dump(newMF, open(os.path.join(BASE, 'market_fear_data.json'), 'w', encoding='utf-8'),
          ensure_ascii=False, separators=(',', ':'))
json.dump(newZT, open(os.path.join(BASE, 'zt_intraday_data.json'), 'w', encoding='utf-8'),
          ensure_ascii=False, separators=(',', ':'))
mfjs = json.dumps(newMF, ensure_ascii=False, separators=(',', ':'))
ztjs = json.dumps(newZT, ensure_ascii=False, separators=(',', ':'))
codejs = json.dumps(CODES, ensure_ascii=False, separators=(',', ':'))
open(os.path.join(BASE, 'fear_data.js'), 'w', encoding='utf-8').write(
    'window.FEAR={"mf":' + mfjs + ',"zt":' + ztjs + ',"codes":' + codejs + '};')
print('输出完成: MF %d 天(其中分时 %d), ZT %d 天; fear_data.js %.2fMB' %
      (len(newMF['days']), len(intraday_days), len(newZT['days']),
       os.path.getsize(os.path.join(BASE, 'fear_data.js')) / 1e6), flush=True)
