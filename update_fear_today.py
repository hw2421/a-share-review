# -*- coding: utf-8 -*-
"""增量更新"今天"的5分钟情绪数据到 fear_data.js（口径与历史完全一致）：
  - 新浪5分钟K线，昨收=最近交易日最后一根bar收盘
  - 统计今日各时点 跌超/涨超 3/5/7/9% 家数 → mf.days[今天]
  - 昨涨停股(数据里最近交易日的涨停池)今日分时均涨/胜率/涨超5% → zt.days[今天]
  - 今日涨停股名单 → ztpool[今天]（供明日叠加线用）
  - 盘中未到的时点留0，用 valid 标记有效时点数
"""
import json, requests, time, os, datetime, threading
from concurrent.futures import ThreadPoolExecutor, as_completed

BASE = os.path.dirname(os.path.abspath(__file__))
F = json.loads(open(BASE + '/fear_data.js', encoding='utf-8').read()[len('window.FEAR='):].rstrip(';'))
MF, ZT = F['mf'], F['zt']
SLOTS = MF['slots']; NS = len(SLOTS); SIDX = {t: i for i, t in enumerate(SLOTS)}
TH = [3, 5, 7, 9]
CODES = F['codes']
# 北京时间口径（Actions 服务器是 UTC，必须显式 +8）
_bj = datetime.datetime.utcnow() + datetime.timedelta(hours=8)
TODAY = _bj.strftime('%Y%m%d')
# 幂等关键：昨天 = 严格小于今天的最大交易日（今天可能已在数据里——盘中跑过一次）
_prevs = [d for d in MF['days'] if d < TODAY]
PREV = max(_prevs) if _prevs else None
if not PREV:
    print('!! 数据中无早于 %s 的交易日，中止' % TODAY, flush=True)
    raise SystemExit(1)
ZPOOL_PREV = F['ztpool'].get(PREV, []) # 昨日涨停池 = 今日的"昨涨停股"

# ---- 预检：今天是否交易日（腾讯行情上证指数的行情日期）----
def _is_trading_day():
    try:
        r = requests.get('https://qt.gtimg.cn/q=sh000001', timeout=10)
        r.encoding = 'gbk'
        qday = r.text.split('~')[30][:8]   # 行情时间 yyyymmddhhmmss
        return qday == TODAY, qday
    except Exception as e:
        print('预检请求失败:', e, flush=True)
        return False, ''
_ok, _qday = _is_trading_day()
if not _ok:
    print('今日 %s 非交易日/行情日期=%s，跳过更新（exit 0）' % (TODAY, _qday), flush=True)
    raise SystemExit(0)
print('目标日', TODAY, '| 昨交易日', PREV, '| 昨涨停池', len(ZPOOL_PREV), '只', flush=True)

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
           'CN_MarketData.getKLineData?symbol=%s&scale=5&ma=no&datalen=40' % (pfx + code))
    for a in range(3):
        try:
            arr = json.loads(sess().get(url, timeout=20).text)
            if isinstance(arr, list):
                return code, arr
        except Exception:
            pass
        time.sleep(0.3 * (a + 1))
    return code, None

def byday(arr):
    d = {}
    for b in arr:
        day = b['day'][:10].replace('-', '')
        t = b['day'][11:16]
        if t not in SIDX:
            continue
        try:
            c = float(b['close'])
        except Exception:
            continue
        if c > 0:
            d.setdefault(day, {})[t] = c
    return d

def lastclose(dayd):
    for t in reversed(SLOTS):
        if t in dayd:
            return dayd[t]
    return None

today_dn = {t: [0] * NS for t in TH}
today_up = {t: [0] * NS for t in TH}
daychg = {}            # code -> {slot_idx: pct}
n = 0
ztset = set(ZPOOL_PREV)
lock = threading.Lock()

def work(code):
    global n
    _, arr = fetch(code)
    if not arr:
        return
    dm = byday(arr)
    if TODAY not in dm:
        return
    prevc = lastclose(dm.get(PREV, {}))
    if not prevc or prevc <= 0:
        return
    cd = dm[TODAY]
    chgmap = {}
    for i, t in enumerate(SLOTS):
        c = cd.get(t)
        if not c:
            continue
        chg = (c / prevc - 1) * 100
        chgmap[i] = chg
    if not chgmap:
        return
    with lock:
        n += 1
        daychg[code] = chgmap
        for i, chg in chgmap.items():
            for th in TH:
                if chg <= -th: today_dn[th][i] += 1
                if chg >= th: today_up[th][i] += 1

done = 0
with ThreadPoolExecutor(max_workers=20) as ex:
    for fut in as_completed([ex.submit(work, c) for c in CODES]):
        fut.result()
        done += 1
        if done % 800 == 0:
            print('  抓取 %d/%d' % (done, len(CODES)), flush=True)

print('抓取完成，今日有效股票', n, '只', flush=True)
if n < 500:
    print('!! 今日样本不足500，中止写入', flush=True)
    raise SystemExit(1)

# 有效时点 = 出现最大 slot 索引 +1；钳制不超过当前北京时间所在槽位（防午休/盘前占位K线造出未来假数据）
from datetime import datetime, timezone, timedelta as _td
_bj = datetime.now(timezone(_td(hours=8)))
_m = _bj.hour * 60 + _bj.minute
if _m < 9 * 60 + 35:
    _cap = -1                    # 盘前：无可信时点
elif _m <= 11 * 60 + 30:
    _cap = (_m - (9 * 60 + 35)) // 5          # 上午
elif _m < 13 * 60 + 5:
    _cap = 23                   # 午休：停在上半天末
elif _m <= 15 * 60:
    _cap = 24 + (_m - (13 * 60 + 5)) // 5     # 下午（13:05 起为槽位 24）
else:
    _cap = NS - 1               # 收盘后：全天
lastslot = max((max(m.keys()) for m in daychg.values()), default=0)
if lastslot > _cap:
    print('!! K线最大时点 %s 超过当前北京时间可信槽位 %s，钳制（防占位假数据）' % (SLOTS[lastslot], SLOTS[max(_cap, 0)]), flush=True)
    lastslot = _cap
valid = lastslot + 1
print('今日有效时点', valid, '（至', SLOTS[lastslot], '）', flush=True)

# 昨涨停股今日分时表现（逐时点）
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

# 今日涨停股名单：任一有效时点涨幅≥9.8%（近似，明日作昨涨停池用）
zt_today = [c for c, m in daychg.items() if any(v >= 9.8 for v in m.values())]

# 写入
MF['days'][TODAY] = dict(n=n,
    dn={str(t): today_dn[t] for t in TH}, up={str(t): today_up[t] for t in TH}, valid=valid)
ZT['days'][TODAY] = dict(n=len(ZPOOL_PREV), avg=avg, win=win, up5=up5, valid=valid)
F['ztpool'][TODAY] = zt_today
MF['meta'].update(last=TODAY, days=len(MF['days']))
ZT['meta'].update(last=TODAY, days=len(ZT['days']))

out = ('window.FEAR={"mf":' + json.dumps(MF, ensure_ascii=False, separators=(',', ':')) +
       ',"zt":' + json.dumps(ZT, ensure_ascii=False, separators=(',', ':')) +
       ',"codes":' + json.dumps(CODES, ensure_ascii=False, separators=(',', ':')) +
       ',"ztpool":' + json.dumps(F['ztpool'], ensure_ascii=False, separators=(',', ':')) + '};')
open(BASE + '/fear_data.js', 'w', encoding='utf-8').write(out)

print('写入完成:', TODAY, '| mf.days', len(MF['days']), '| 跌超5%截至', today_dn[5][lastslot],
      '| 昨涨停均涨(最新)', avg[lastslot], '% | 今日涨停池', len(zt_today), '只', flush=True)
print('fear_data.js %.2fMB' % (os.path.getsize(BASE + '/fear_data.js') / 1e6), flush=True)
