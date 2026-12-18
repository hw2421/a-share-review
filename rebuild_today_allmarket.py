# -*- coding: utf-8 -*-
"""盘后重建「今天」情绪温度（全市场口径）。
统计对象＝全部沪深主板非ST股(F['codes'], 约3043只) —— 不再是「昨日涨停股」：
 - mf.days[今天].dn = 全市场今天跌超 3/5/7/9% 的家数(48时点横截面)
 - mf.days[今天].up = 全市场今天涨超 3/5/7/9% 的家数
 - zt.days[今天]    = 昨日涨停股今天均涨/胜率(红虚线, 独立维度, 保留)
数据源：新浪5分钟K线(datalen=160)。与 build_fear_allmarket.py 口径一致。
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
CODES = list(F['codes']); CODESET = set(CODES)

_bj = datetime.datetime.utcnow() + datetime.timedelta(hours=8)
BJ_TODAY = _bj.strftime('%Y%m%d')

# v2 修复：目标日不再用「北京时间今天」猜，而是取腾讯实时接口返回的最新交易日
# （数据实际归属日）。GitHub Actions cron 高峰期会漂移数小时到次日凌晨才执行，
# 旧逻辑在凌晨拿 BJ_TODAY(次日) 去比对接口返回的上一交易日，永远不等 → 天天「非交易日跳过」，
# 盘后数据永远建不出来。改为：目标日 = 接口返回的交易日，与本地时钟无关。
def _latest_trade_date():
    try:
        r = requests.get('https://qt.gtimg.cn/q=sh000001', timeout=10); r.encoding = 'gbk'
        d = r.text.split('~')[30][:8]
        return d if len(d) == 8 and d.isdigit() else None
    except Exception:
        return None

TODAY = _latest_trade_date()
if not TODAY:
    print('!! 无法获取最新交易日（接口失败），中止', flush=True); raise SystemExit(1)

_prevs = [d for d in MF['days'] if d < TODAY]
PREV = max(_prevs) if _prevs else None
if not PREV:
    print('!! 无早于目标日的历史日，中止', flush=True); raise SystemExit(1)

PC = json.load(open(BASE + '/.pool_cache.json'))
def prev_pool():
    if PREV in PC:
        return set(str(x.get('code', '')) for x in PC[PREV] if str(x.get('code', '')) in CODESET)
    return set(F['ztpool'].get(PREV, []))
ZPOOL_PREV = prev_pool()   # 红虚线用：昨涨停股
# v239：把昨日涨停池写回 ztpool[PREV]，保证浏览器端新建今日时也能算出红虚线。
# 此前 ztpool 只由别的脚本维护、常滞后一天，导致页面「昨涨停均涨」显示 —。
if ZPOOL_PREV and not F['ztpool'].get(PREV):
    F['ztpool'][PREV] = sorted(ZPOOL_PREV)

# 幂等：仅当目标日已有「盘后完整数据」(无 valid 字段 = 满槽权威)且槽位充足时才跳过。
# v239：盘中增量日带 valid 字段(残缺)，盘后必须重建覆盖为完整权威数据，绝不跳过。
_ex = MF['days'].get(TODAY)
if _ex and not _ex.get('valid'):
    _dn5 = (_ex.get('dn') or {}).get('5') or []
    if sum(1 for x in _dn5 if isinstance(x, (int, float)) and x > 0) >= 40:
        print('目标日 %s 盘后完整数据已存在，跳过（幂等）' % TODAY, flush=True); raise SystemExit(0)

# 盘中保护：目标日就是北京时间当天、且还没到收盘(15:10) → 抓到的是残缺分时，跳过
if TODAY == BJ_TODAY and (_bj.hour < 15 or (_bj.hour == 15 and _bj.minute < 10)):
    print('目标日 %s 尚未收盘(%s)，跳过' % (TODAY, _bj.strftime('%H:%M')), flush=True); raise SystemExit(0)
print('目标日', TODAY, '| 昨交易日', PREV, '| 全市场', len(CODES), '只 | 昨涨停股', len(ZPOOL_PREV), '只', flush=True)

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
daychg = {}   # 全市场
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
with ThreadPoolExecutor(max_workers=18) as ex:
    for f in as_completed([ex.submit(work, c) for c in CODES]):
        f.result(); done += 1
        if done % 400 == 0: print('  抓取 %d/%d' % (done, len(CODES)), flush=True)
print('抓取完成，全市场今日有效', n, '只', flush=True)
if n < len(CODES) * 0.5:
    print('!! 有效样本不足(%d/%d)，中止写入（防脏数据）' % (n, len(CODES)), flush=True); raise SystemExit(1)

lastslot = max((max(m.keys()) for m in daychg.values()), default=0)
valid = lastslot + 1
# v237 防平线入库保险：盘后应抓到接近满槽(48)的分时；覆盖不足说明接口只回了日K/残缺，
# 中止写入、保留上一版完整数据，等下次 CI 重抓，避免「只有收盘没有盘中」的平线进 fear_data.js。
if valid < 40:
    print('!! 今日分时槽位覆盖不足(%d/48)，疑似平线/残缺，中止写入（防脏数据）' % valid, flush=True)
    raise SystemExit(1)
# 红虚线 zt：昨涨停股均涨/胜率/up5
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

MF['days'][TODAY] = dict(n=n, dn={str(t): today_dn[t] for t in TH},
    up={str(t): today_up[t] for t in TH})
ZT['days'][TODAY] = dict(n=len(ZPOOL_PREV), avg=avg, win=win, up5=up5)
MF['meta'].update(last=TODAY, days=len(MF['days']),
    src='全市场沪深主板非ST股跌幅家数|新浪5分钟K线(近105天)+日K(2026)|统计对象=全部主板非ST股',
    universe='沪深主板剔除ST|统计对象=全部主板非ST股(非昨涨停股)')
ZT['meta'].update(last=TODAY, days=len(ZT['days']))
out = ('window.FEAR={"mf":' + json.dumps(MF, ensure_ascii=False, separators=(',', ':')) +
       ',"zt":' + json.dumps(ZT, ensure_ascii=False, separators=(',', ':')) +
       ',"codes":' + json.dumps(F['codes'], ensure_ascii=False, separators=(',', ':')) +
       ',"ztpool":' + json.dumps(F['ztpool'], ensure_ascii=False, separators=(',', ':')) + '};')
open(BASE + '/fear_data.js', 'w', encoding='utf-8').write(out)
# 同步 market_fear_data.json
json.dump(MF, open(BASE + '/market_fear_data.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('写入完成:', TODAY, '| valid', valid, '| 全市场跌超5%收盘', today_dn[5][min(lastslot, NS-1)],
      '只 | 昨涨停均涨', avg[min(lastslot, NS-1)], '%', flush=True)
