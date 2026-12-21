# -*- coding: utf-8 -*-
"""盘后补充：复盘出现个股的「次日开盘涨幅 / 次日收盘涨幅 / 延续标记」。
数据源：腾讯日K(ifzq.gtimg.cn, 前复权, 末bar含最新交易日)。bar=[日期,开,收,高,低,量]。
次日定义：个股出现日 d 的下一个交易日(全市场交易日序列 dates)。
 - open  = (次日开盘 / 当日收盘 - 1) * 100
 - close = (次日收盘 / 当日收盘 - 1) * 100
 - ext(延续) = 次日高开(open>0) 且 收盘涨停 且 非一字涨停（三者同时满足才算，没涨停不算）
   涨停阈值按板块：主板≥9.8%(10%) / 创业·科创≥19.8%(20%) / 北交≥29.8%(30%)
   一字涨停 = 次日 开==高==低==收 且 收盘涨幅达到对应板块涨停阈值（一字买不进，不算延续）
提取范围：ladderFull / themeDetail / dayZT / recentPools 中最近 LOOKBACK 个交易日出现的个股。
输出 next_day.js: window.NEXTDAY = { code: { date: [openPct, closePct, extFlag] } }
"""
import json, requests, os, time, threading
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed

BASE = os.path.dirname(os.path.abspath(__file__))
O = json.load(open(BASE + '/data.json', encoding='utf-8'))
DATES = [str(x) for x in O.get('dates', [])]
LOOKBACK = 120
recent = DATES[-LOOKBACK:] if len(DATES) > LOOKBACK else DATES
recent_set = set(recent)
print('复盘交易日', len(DATES), '| 提取最近', len(recent), '天', recent[0] if recent else '-', '~', recent[-1] if recent else '-', flush=True)

# v212：加载已有 next_day.js（全历史，由 build_next_day_full.py 基于本地K线缓存一次性生成）作为基础，
#       本脚本每日盘后仅增量覆盖最近 LOOKBACK 天的对，绝不丢失历史数据。
NEXT = {}
_prev = os.path.join(BASE, 'next_day.js')
if os.path.exists(_prev):
    try:
        _s = open(_prev, encoding='utf-8').read()
        NEXT = json.loads(_s[_s.index('=')+1:_s.rindex(';')])
        print('载入已有 next_day', len(NEXT), '只 /', sum(len(v) for v in NEXT.values()), '对（增量更新最近', len(recent), '天）', flush=True)
    except Exception as _e:
        print('载入已有 next_day 失败:', _e, flush=True)

# ---- 提取 (date, code) ----
occur = defaultdict(set)   # code -> set(date)
def add(d, c):
    c = str(c).zfill(6)
    if d in recent_set and c.isdigit(): occur[c].add(d)

for d in recent:
    # ladderFull[theme] -> list of {code}
    lf = O.get('ladderFull', {}).get(d) or {}
    if isinstance(lf, dict):
        for theme, lst in lf.items():
            if isinstance(lst, list):
                for s in lst:
                    if isinstance(s, dict): add(d, s.get('code', ''))
    # themeDetail -> list of {stocks:[{code}]}
    td = O.get('themeDetail', {}).get(d) or []
    if isinstance(td, list):
        for t in td:
            if isinstance(t, dict):
                for s in (t.get('stocks') or []):
                    if isinstance(s, dict): add(d, s.get('code', ''))
    # dayZT -> dict code
    dz = O.get('dayZT', {}).get(d) or {}
    if isinstance(dz, dict):
        for c in dz: add(d, c)
    # recentPools -> list of {code}
    rp = O.get('recentPools', {}).get(d) or []
    if isinstance(rp, list):
        for s in rp:
            if isinstance(s, dict): add(d, s.get('code', ''))

print('涉及个股', len(occur), '只 | (个股,日期) 对', sum(len(v) for v in occur.values()), flush=True)

_tls = threading.local()
def sess():
    s = getattr(_tls, 's', None)
    if s is None:
        s = requests.Session(); s.headers.update({'User-Agent': 'Mozilla/5.0'}); _tls.s = s
    return s
def sym(c): return ('sh' if c[0] == '6' else ('sz' if c[0] in '013' else 'bj')) + c

def limit_pct(c):
    """该股涨停幅度阈值（%）：主板10 / 创业·科创20 / 北交30，用略低阈值做容差。"""
    if c[:2] in ('30', '68'): return 19.8
    if c[0] in ('4', '8'): return 29.8
    return 9.8

def fetch_kline(c):
    # v257：腾讯 ifzq 常被 WAF 限流(501)，命中不全（如太极股份/粤宏远A/中广核技/海能达）。
    # 失败时切新浪日K兜底，转成腾讯 [date,open,close,high,low] 格式，保证接力情绪溢价与今日复盘同源完整。
    u = 'https://ifzq.gtimg.cn/appstock/app/fqkline/get?param=%s,day,,,700,qfq' % sym(c)
    for a in range(3):
        try:
            r = sess().get(u, timeout=20)
            if r.status_code == 200:
                d = r.json()
                dat = (d.get('data') or {}).get(sym(c), {})
                k = dat.get('qfqday') or dat.get('day') or []
                if k: return c, k
        except Exception: pass
        time.sleep(0.3 * (a + 1))
    # 新浪兜底（不复权日K；区间一致时涨跌幅口径与腾讯前复权一致）
    try:
        su = ('https://quotes.sina.cn/cn/api/jsonp_v2.php/var _=/CN_MarketDataService.getKLineData'
              '?symbol=%s&scale=240&ma=no&datalen=700' % sym(c))
        txt = sess().get(su, timeout=20).text
        js = txt[txt.index('=(')+2 : txt.rindex(')')] if '=(' in txt and ')' in txt else ''
        arr = json.loads(js)
        k = []
        for it in arr:
            day = str(it.get('day','')).replace('-','')
            k.append([day, it['open'], it['close'], it['high'], it['low']])
        if k: return c, k
    except Exception: pass
    return c, None

lock = threading.Lock(); done = 0
def work(c):
    global done
    _, k = fetch_kline(c)
    if k:
        # 建 date->bar 映射 & 有序日期
        bmap = {}
        for bar in k:
            try:
                day = str(bar[0]).replace('-', '')
                op, cl, hi, lo = float(bar[1]), float(bar[2]), float(bar[3]), float(bar[4])
                bmap[day] = (op, cl, hi, lo)
            except Exception: pass
        ds = sorted(bmap)
        idx = {d: i for i, d in enumerate(ds)}
        out = {}
        for d in occur.get(c, ()):
            if d not in idx: continue
            i = idx[d]
            if i + 1 >= len(ds): continue   # 无次日
            cur = bmap[d]; nd = ds[i+1]; nb = bmap[nd]
            closep, nopen, nhigh, nlow, nclose = cur[1], nb[0], nb[2], nb[3], nb[1]
            if closep <= 0: continue
            opct = round((nopen/closep - 1)*100, 2)
            cpct = round((nclose/closep - 1)*100, 2)
            lim = limit_pct(c)
            is_zt = cpct >= lim   # 次日收盘必须涨停（主板≈10% / 创业科创≈20% / 北交≈30%）
            # v213 一字修正：开=收=高=低（前复权/接口价有舍入误差，容差放宽），一字买不进不算延续
            tol = max(0.02, closep*0.001)
            is_yizi = is_zt and (abs(nopen-nclose)<=tol and abs(nhigh-nlow)<=tol and abs(nopen-nhigh)<=tol)
            ext = 1 if (opct > 0 and is_zt and not is_yizi) else 0
            out[d] = [opct, cpct, ext]
        if out:
            with lock: NEXT.setdefault(c, {}).update(out)   # v212：增量并入，保留全历史
    with lock:
        done += 1
        if done % 300 == 0: print('  抓取 %d/%d' % (done, len(occur)), flush=True)

with ThreadPoolExecutor(max_workers=14) as ex:
    for f in as_completed([ex.submit(work, c) for c in occur]):
        f.result()
print('完成，有效个股', len(NEXT), flush=True)

js = 'window.NEXTDAY=' + json.dumps(NEXT, ensure_ascii=False, separators=(',', ':')) + ';'
open(BASE + '/next_day.js', 'w', encoding='utf-8').write(js)
pairs = sum(len(v) for v in NEXT.values())
print('输出 next_day.js %.2fMB | %d 只 / %d 对' % (os.path.getsize(BASE+'/next_day.js')/1e6, len(NEXT), pairs), flush=True)
