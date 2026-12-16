# -*- coding: utf-8 -*-
"""盘后补充：复盘出现个股的「次日开盘涨幅 / 次日收盘涨幅 / 延续标记」——全历史版。
覆盖：earnStreak.eventsAll（历史复盘全部个股，跨全历史）+ ladderFull/themeDetail/
      dayZT/recentPools（题材/梯队/涨停池）中的全部 (个股,日期) 对。
数据源优先级：
  1) 本地 klines/klines_*.json 分片缓存（字段顺序 [日期,开,收,低,高,量]）—— 覆盖全历史、无限流；
  2) 腾讯 fqkline（字段顺序 [日期,开,收,高,低,量]）—— 缓存缺失时回退（增量）。
次日定义：个股出现日 d 的下一个交易日（个股自身 K 线序列的下一根 bar）。
 - open  = (次日开盘 / 当日收盘 - 1) * 100
 - close = (次日收盘 / 当日收盘 - 1) * 100
 - ext(延续) = 次日高开(open>0) 且 收盘涨停 且 非一字涨停（三者同时满足）
   涨停阈值按板块：主板≥9.8% / 创业·科创≥19.8% / 北交≥29.8%
   一字涨停 = 次日 开==高==低==收 且 收盘达涨停阈值（一字买不进，不算延续）
输出 next_day.js: window.NEXTDAY = { code: { date: [openPct, closePct, extFlag] } }
"""
import json, os, glob, requests, time, threading
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed

BASE = os.path.dirname(os.path.abspath(__file__))
O = json.load(open(BASE + '/data.json', encoding='utf-8'))
DATES = [str(x) for x in O.get('dates', [])]

# ---- 1. 提取全部 (code, date) ----
occur = defaultdict(set)   # code -> set(date)
def add(d, c):
    c = str(c).zfill(6)
    if c.isdigit(): occur[c].add(str(d))

# 历史复盘全部个股（eventsAll）
ea = (O.get('earnStreak') or {}).get('eventsAll') or []
for e in ea:
    add(e.get('d', ''), e.get('code', ''))
# 题材/梯队/涨停池/近期池（全历史遍历）
for d in DATES:
    lf = O.get('ladderFull', {}).get(d) or {}
    if isinstance(lf, dict):
        for theme, lst in lf.items():
            if isinstance(lst, list):
                for s in lst:
                    if isinstance(s, dict): add(d, s.get('code', ''))
    td = O.get('themeDetail', {}).get(d) or []
    if isinstance(td, list):
        for t in td:
            if isinstance(t, dict):
                for s in (t.get('stocks') or []):
                    if isinstance(s, dict): add(d, s.get('code', ''))
    dz = O.get('dayZT', {}).get(d) or {}
    if isinstance(dz, dict):
        for c in dz: add(d, c)
    rp = O.get('recentPools', {}).get(d) or []
    if isinstance(rp, list):
        for s in rp:
            if isinstance(s, dict): add(d, s.get('code', ''))

all_pairs = sum(len(v) for v in occur.values())
print('提取个股', len(occur), '只 | (个股,日期)对', all_pairs, flush=True)

# ---- 2. 加载本地 klines 缓存 ----
K = {}
for f in sorted(glob.glob(os.path.join(BASE, 'klines', 'klines_*.json'))):
    try: K.update(json.load(open(f, encoding='utf-8')))
    except Exception: pass
print('本地K线缓存', len(K), '只', flush=True)

def limit_pct(c):
    if c[:2] in ('30', '68'): return 19.8
    if c[0] in ('4', '8'): return 29.8
    return 9.8

def sym(c): return ('sh' if c[0] == '6' else ('sz' if c[0] in '013' else 'bj')) + c

_tls = threading.local()
def sess():
    s = getattr(_tls, 's', None)
    if s is None:
        s = requests.Session(); s.headers.update({'User-Agent': 'Mozilla/5.0'}); _tls.s = s
    return s

def fetch_tx(c):
    """缓存缺失时回退腾讯。返回统一结构 [(date,open,close,low,high), ...]"""
    u = 'https://ifzq.gtimg.cn/appstock/app/fqkline/get?param=%s,day,,,700,qfq' % sym(c)
    for a in range(3):
        try:
            d = sess().get(u, timeout=20).json()
            dat = (d.get('data') or {}).get(sym(c), {})
            k = dat.get('qfqday') or dat.get('day') or []
            if k:
                return [(str(b[0]).replace('-', ''), float(b[1]), float(b[2]), float(b[4]), float(b[3])) for b in k]  # 腾讯[..高..低] → 统一[低,高]
        except Exception: pass
        time.sleep(0.4 * (a + 1))
    return None

def normalize_cache(bars):
    """缓存 [日期,开,收,低,高,量] → 统一 [(日期,开,收,低,高)]"""
    out = []
    for b in bars:
        try:
            out.append((str(b[0]).replace('-', ''), float(b[1]), float(b[2]), float(b[3]), float(b[4])))
        except Exception: pass
    return out

# ---- 3. 合并已有 next_day（保留历史，避免丢失任何已算好的对）----
NEXT = {}
prev = os.path.join(BASE, 'next_day.js')
if os.path.exists(prev):
    try:
        s = open(prev, encoding='utf-8').read()
        NEXT = json.loads(s[s.index('=') + 1:s.rindex(';')])
        print('已有 next_day', len(NEXT), '只 /', sum(len(v) for v in NEXT.values()), '对（将保留并补全）', flush=True)
    except Exception as e:
        print('读取已有 next_day 失败:', e, flush=True)

def calc(code, bars):
    """统一 bars: [(date,open,close,low,high)] → {d:[opct,cpct,ext]}"""
    bmap = {b[0]: b for b in bars}
    ds = sorted(bmap)
    idx = {d: i for i, d in enumerate(ds)}
    out = {}
    for d in occur.get(code, ()):
        key = str(d).zfill(6)
        if key in (NEXT.get(code) or {}):   # 已有结果，保留
            continue
        if key not in idx: continue
        i = idx[key]
        if i + 1 >= len(ds): continue       # 无次日
        cur = bmap[key]; nb = bmap[ds[i + 1]]
        closep = cur[2]                     # 当日收盘
        nopen, nclose, nlow, nhigh = nb[1], nb[2], nb[3], nb[4]
        if closep <= 0: continue
        opct = round((nopen / closep - 1) * 100, 2)
        cpct = round((nclose / closep - 1) * 100, 2)
        is_zt = cpct >= limit_pct(code)
        # 一字涨停（买不进，不算延续）：开=收=高=低（前复权价有舍入误差，容差按价格比例放宽）
        # 或 最低价贴近涨停价（全天封死未开板）。v212 修正：原来 abs<1e-6 太严，漏判25个一字。
        tol = max(0.02, closep * 0.001)   # 价格容差：0.02元或昨收0.1%
        is_yizi = is_zt and (
            (abs(nopen - nclose) <= tol and abs(nhigh - nlow) <= tol and abs(nopen - nhigh) <= tol)
        )
        ext = 1 if (opct > 0 and is_zt and not is_yizi) else 0
        out[key] = [opct, cpct, ext]
    return out

# ---- 4. 计算缺失对 ----
lock = threading.Lock()
done = [0]
def work(code):
    need = [d for d in occur[code] if str(d).zfill(6) not in (NEXT.get(code) or {})]
    if not need: return
    if code in K:
        bars = normalize_cache(K[code])
    else:
        bars = fetch_tx(code)
    if not bars: return
    res = calc(code, bars)
    with lock:
        if res:
            NEXT.setdefault(code, {}).update(res)
        done[0] += 1

codes = list(occur.keys())
with ThreadPoolExecutor(max_workers=12) as ex:
    futs = [ex.submit(work, c) for c in codes]
    for f in as_completed(futs):
        try: f.result()
        except Exception: pass

total = sum(len(v) for v in NEXT.values())
out = 'window.NEXTDAY=' + json.dumps(NEXT, ensure_ascii=False, separators=(',', ':')) + ';'
open(os.path.join(BASE, 'next_day.js'), 'w', encoding='utf-8').write(out)
print('生成 next_day.js：', len(NEXT), '只 /', total, '对', flush=True)

# 覆盖率报告
hit = sum(1 for e in ea if str(e['code']).zfill(6) in NEXT and str(e['d']).zfill(6) in NEXT[str(e['code']).zfill(6)])
print('历史复盘 eventsAll 覆盖:', hit, '/', len(ea), '(%.1f%%)' % (100 * hit / len(ea) if ea else 0), flush=True)
