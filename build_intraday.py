# -*- coding: utf-8 -*-
"""盘中每5分钟增量抓取「今天」情绪温度（全市场口径，与 rebuild_today_allmarket.py 完全同源）。

与盘后脚本的区别：
 - 盘后脚本抓全天48槽、写完整权威数据（无 valid 字段=满槽）；
 - 本脚本盘中抓「截至当前」的时点，写成 valid=最后有效槽+1 的残缺日，
   未到的槽位保持 null（前端 v238+ 跳过 null 空点、画真实点，不会画平线）。
 - 增量合并：已抓到的更早时点保留，只覆盖本次抓到的时点；valid 单调不回退。
 - 幂等保护：若当天已由盘后写成完整日（无 valid），本脚本跳过，绝不回退成残缺日。

口径：统计对象=全部沪深主板非ST股(F['codes'],约3043只)；红虚线=昨涨停股均涨/胜率。
数据源：新浪5分钟K线(datalen=160)。非交易时段/周末退出码0；样本不足退出码1（防脏数据）。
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
CODES = list(F['codes']); CODESET = set(CODES)

_bj = datetime.datetime.utcnow() + datetime.timedelta(hours=8)
BJ_TODAY = _bj.strftime('%Y%m%d')
_hm = _bj.hour * 60 + _bj.minute

# 盘中交易时段：09:30–11:30、13:00–15:00，但尾端放宽到 15:20
# （GitHub Actions cron 常延迟几分钟到几十分钟：15:00 那一次若 15:05/15:15 才跑，
#  不能再因为"已过 15:00"直接跳过而丢掉收盘时点；15:20 前的抓取仍会在 15:35 盘后重建时被全量覆盖）
def in_session():
    if _bj.weekday() >= 5: return False
    return (9 * 60 + 30 <= _hm <= 11 * 60 + 30) or (13 * 60 <= _hm <= 15 * 60 + 20)
if not in_session():
    print('非盘中交易时段(%s %02d:%02d)，跳过' % (BJ_TODAY, _bj.hour, _bj.minute), flush=True)
    raise SystemExit(0)

# 目标交易日 = 接口返回的最新交易日（与盘后脚本同法，避免凌晨漂移）
def _latest_trade_date():
    try:
        r = requests.get('https://qt.gtimg.cn/q=sh000001', timeout=10); r.encoding = 'gbk'
        d = r.text.split('~')[30][:8]
        return d if len(d) == 8 and d.isdigit() else None
    except Exception:
        return None
TODAY = _latest_trade_date() or BJ_TODAY

# 若当天已被盘后写成完整日（无 valid），盘中不得回退覆盖
_ex = MF['days'].get(TODAY)
if _ex and not _ex.get('valid'):
    print('目标日 %s 已是盘后完整数据，跳过盘中增量（防回退）' % TODAY, flush=True)
    raise SystemExit(0)

_prevs = [d for d in MF['days'] if d < TODAY]
PREV = max(_prevs) if _prevs else None
if not PREV:
    print('!! 无早于目标日的历史日，中止', flush=True); raise SystemExit(1)

try:
    PC = json.load(open(BASE + '/.pool_cache.json'))
except Exception:
    PC = {}
def prev_pool():
    if PREV in PC:
        return set(str(x.get('code', '')) for x in PC[PREV] if str(x.get('code', '')) in CODESET)
    return set(F['ztpool'].get(PREV, []))
ZPOOL_PREV = prev_pool()

_tls = threading.local()
def sess():
    s = getattr(_tls, 's', None)
    if s is None:
        s = requests.Session(); s.headers.update({'User-Agent': 'Mozilla/5.0', 'Referer': 'https://finance.sina.com.cn/'}); _tls.s = s
    return s
def fetch(c):
    sym = ('sh' if c[0] == '6' else 'sz') + c
    # v258：旧接口 vip.stock.finance.sina.com.cn 已失效（返回 __ERROR:3 Service not valid），
    #       盘中昨涨停红虚线抓不到。改用 quotes.sina.cn 同款 5 分钟接口（JSONP 包装），
    #       返回 day/open/high/low/close 格式不变，剥掉 var _=(...) 包装后解析。
    url = ('https://quotes.sina.cn/cn/api/jsonp_v2.php/var%%20_=/CN_MarketDataService.getKLineData'
           '?symbol=%s&scale=5&ma=no&datalen=160' % sym)
    s = sess()
    for k in range(3):
        try:
            txt = s.get(url, timeout=12).text
            js = txt[txt.index('=(') + 2 : txt.rindex(')')]
            arr = json.loads(js)
            if isinstance(arr, list): return c, arr
        except Exception:
            time.sleep(0.3 * (k + 1))
    return c, None

def work(c):
    global n
    _, arr = fetch(c)
    if not isinstance(arr, list): return  # 新浪偶发返回错误对象/限流页，跳过该只
    bd = {}
    for b in arr:
        if not isinstance(b, dict) or 'day' not in b: continue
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
    chgmap = {i: (cl / prevc - 1) * 100 for i, cl in cd.items()}
    with lock:
        n += 1; daychg[c] = chgmap
        for i, chg in chgmap.items():
            for t in TH:
                if chg <= -t: today_dn[t][i] += 1
                if chg >= t: today_up[t][i] += 1

# 每次全量重算当天（新浪K线每天返回全量5分钟序列，不依赖上次残留，更准）
_ex_valid = _ex.get('valid', 0) if _ex else 0
today_dn = {t: [0] * NS for t in TH}
today_up = {t: [0] * NS for t in TH}

daychg = {}
n = 0; lock = threading.Lock()
done = 0
with ThreadPoolExecutor(max_workers=18) as ex:
    for f in as_completed([ex.submit(work, c) for c in CODES]):
        f.result(); done += 1
        if done % 500 == 0: print('  抓取 %d/%d' % (done, len(CODES)), flush=True)
print('抓取完成，全市场今日有效', n, '只', flush=True)
if n < len(CODES) * 0.5:
    print('!! 有效样本不足(%d/%d)，中止写入（防脏数据）' % (n, len(CODES)), flush=True)
    raise SystemExit(1)

# 本次抓到的最大时点；只有「所有股票在该时点都有统计」才算有效槽
cover = {}
for c, m in daychg.items():
    for i in m: cover[i] = cover.get(i, 0) + 1
min_cover = max(1, int(n * 0.5))
valid_slots = [i for i, cnt in cover.items() if cnt >= min_cover and i < NS]
if not valid_slots:
    print('!! 无可用时点，中止写入', flush=True); raise SystemExit(1)
lastslot = max(valid_slots)
valid = max(_ex_valid, lastslot + 1)

# 对未达覆盖门槛的时点：有旧值则保留（增量不回退），没有则置 null（不画假数据）
_ex_dn = (_ex.get('dn') if _ex else {}) or {}
_ex_up = (_ex.get('up') if _ex else {}) or {}
for t in TH:
    pdn = _ex_dn.get(str(t)) or []
    pup = _ex_up.get(str(t)) or []
    for i in range(NS):
        if i not in cover or cover[i] < min_cover:
            today_dn[t][i] = pdn[i] if i < len(pdn) and pdn[i] is not None else None
            today_up[t][i] = pup[i] if i < len(pup) and pup[i] is not None else None

# 红虚线：昨涨停股本次抓到时点的均涨/胜率（增量合并历史时点）
_ex_zt = (ZT['days'].get(TODAY) or {}) if ZT.get('days') else {}
def zt_series(key):
    out = [None] * NS
    prev = _ex_zt.get(key) or []
    for i in range(min(NS, len(prev))):
        v = prev[i]
        if isinstance(v, (int, float)) and v != 0: out[i] = v
    return out
avg = zt_series('avg'); win = zt_series('win'); up5 = zt_series('up5')
ztvals = {i: [] for i in valid_slots}
for c in ZPOOL_PREV:
    m = daychg.get(c, {})
    for i, v in m.items():
        if i in ztvals: ztvals[i].append(v)
for i in valid_slots:
    v = ztvals[i]
    if v:
        avg[i] = round(sum(v) / len(v), 3)
        win[i] = round(sum(1 for x in v if x > 0) / len(v) * 100, 1)
        up5[i] = round(sum(1 for x in v if x >= 5) / len(v) * 100, 1)

# 增量写入当天记录（valid 标记残缺）
newrec = dict(n=n, dn={str(t): today_dn[t] for t in TH},
              up={str(t): today_up[t] for t in TH}, valid=valid)
MF['days'][TODAY] = newrec
ZT['days'][TODAY] = dict(n=len(ZPOOL_PREV), avg=avg, win=win, up5=up5, valid=valid)
# 盘中不改 meta.last 的生产语义：仅当 last 早于今天时更新为今天（让前端锚定最新日）
if MF['meta'].get('last', '') < TODAY:
    MF['meta']['last'] = TODAY
    ZT['meta']['last'] = TODAY

out = ('window.FEAR={"mf":' + json.dumps(MF, ensure_ascii=False, separators=(',', ':')) +
       ',"zt":' + json.dumps(ZT, ensure_ascii=False, separators=(',', ':')) +
       ',"codes":' + json.dumps(F['codes'], ensure_ascii=False, separators=(',', ':')) +
       ',"ztpool":' + json.dumps(F['ztpool'], ensure_ascii=False, separators=(',', ':')) + '};')
open(BASE + '/fear_data.js', 'w', encoding='utf-8').write(out)
json.dump(MF, open(BASE + '/market_fear_data.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
dn_close = next((today_dn[5][i] for i in range(NS - 1, -1, -1) if today_dn[5][i] is not None), None)
zt_close = next((avg[i] for i in range(NS - 1, -1, -1) if avg[i] is not None), None)
print('盘中写入完成:', TODAY, '| valid', valid, '| 跌超5%(最新)', dn_close,
      '只 | 昨涨停均涨', zt_close, '%', flush=True)
