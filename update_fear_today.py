# -*- coding: utf-8 -*-
"""增量更新"今天"的5分钟情绪数据到 fear_data.js（口径与历史完全一致）：
  - 主路径：新浪5分钟K线全量重建当日（昨收=最近交易日最后一根bar收盘），回填所有时点
  - 回退路径：新浪盘中被限流（样本<500）时，改用腾讯实时行情快照，只写"当前时点"一个
    真实点（合并进已有记录，不动其他时点）；收盘后新浪恢复再用K线全量重建为权威
  - 统计今日各时点 跌超/涨超 3/5/7/9% 家数 → mf.days[今天]
  - 昨涨停股(数据里最近交易日的涨停池)今日分时均涨/胜率/涨超5% → zt.days[今天]
  - 今日涨停股名单 → ztpool[今天]（供明日叠加线用）
  - 盘中未到的时点留0，用 valid 标记有效时点数；最大时点钳制不超过当前北京时间（防占位假数据）
"""
import json, requests, time, os, re, datetime, threading, sys
from concurrent.futures import ThreadPoolExecutor, as_completed

# --snapshot 快速模式：盘中每5分钟定时抓取时跳过慢速/易限流的新浪K线全量，
# 直接用稳定的实时快照只写当前时点（收盘不带此参数仍走K线全量重建，为权威数据）
SNAP_ONLY = '--snapshot' in sys.argv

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
    print('今日 %s 非交易日/行情日期=%s，跳过更新' % (TODAY, _qday), flush=True)
    # 盘中快速模式用退出码 2 告知 shell 循环「非交易日，停止循环」；其余场景维持 exit 0
    raise SystemExit(2 if SNAP_ONLY else 0)
print('目标日', TODAY, '| 昨交易日', PREV, '| 昨涨停池', len(ZPOOL_PREV), '只', flush=True)

# ---- 当前北京时间对应的可信槽位（防未来/占位假数据）----
def cap_slot():
    _bj2 = datetime.datetime.utcnow() + datetime.timedelta(hours=8)
    _m = _bj2.hour * 60 + _bj2.minute
    if _m < 9 * 60 + 35: return -1                       # 盘前
    if _m <= 11 * 60 + 30: return (_m - (9 * 60 + 35)) // 5   # 上午
    if _m < 13 * 60 + 5: return 23                       # 午休：停在上半天末
    if _m <= 15 * 60: return 24 + (_m - (13 * 60 + 5)) // 5   # 下午（13:05=槽位24）
    return NS - 1                                        # 收盘后：全天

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

if not SNAP_ONLY:
    done = 0
    with ThreadPoolExecutor(max_workers=20) as ex:
        for fut in as_completed([ex.submit(work, c) for c in CODES]):
            fut.result()
            done += 1
            if done % 800 == 0:
                print('  抓取 %d/%d' % (done, len(CODES)), flush=True)
    print('抓取完成，今日有效股票', n, '只', flush=True)
else:
    print('--snapshot 快速模式：跳过新浪K线，直接走实时快照写当前时点', flush=True)

def _pfx(code):
    return 'sh' if code[0] == '6' else ('sz' if code[0] in '013' else 'bj')

def tx_snapshot():
    """腾讯实时行情全市场快照（与前端同源）→ ({code: pct}, qday)"""
    out = {}
    qday = ''
    lk = threading.Lock()
    groups = [CODES[i:i + 120] for i in range(0, len(CODES), 120)]
    def tx_work(grp):
        nonlocal qday
        url = 'https://qt.gtimg.cn/q=' + ','.join(_pfx(c) for c in grp)
        try:
            r = sess().get(url, timeout=15)
            r.encoding = 'gbk'
        except Exception:
            return
        loc_day = ''
        loc = {}
        for m in re.finditer(r'v_(?:sh|sz|bj)(\d{6})="([^"]*)"', r.text):
            f = m.group(2).split('~')
            if len(f) > 32:
                try:
                    v = float(f[32])
                except Exception:
                    continue
                loc[m.group(1)] = v
                if not loc_day and len(f) > 30:
                    loc_day = f[30][:8]
        with lk:
            out.update(loc)
            if not qday and loc_day:
                qday = loc_day
    with ThreadPoolExecutor(max_workers=8) as ex2:
        list(ex2.map(tx_work, groups))
    return out, qday

def em_snapshot():
    """东方财富全市场快照（分页，请求数少）→ ({code: pct}, qday)"""
    out = {}
    qday = ''
    hd = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'Referer': 'https://quote.eastmoney.com/'}
    for pn in range(1, 30):
        p = {'pn': pn, 'pz': 200, 'po': 1, 'np': 1, 'fltt': 2, 'invt': 2, 'fid': 'f12',
             'fs': 'm:0+t:6,m:0+t:80,m:1+t:2,m:1+t:23', 'fields': 'f3,f12,f124'}
        try:
            r = requests.get('https://push2.eastmoney.com/api/qt/clist/get', params=p, timeout=15, headers=hd)
            d = r.json()
        except Exception:
            break
        rows = (d.get('data') or {}).get('diff') or []
        if not rows:
            break
        for it in rows:
            v = it.get('f3'); c = it.get('f12'); ts = it.get('f124')
            if isinstance(v, (int, float)) and c and ts:
                out[str(c)] = v
                if not qday:
                    try: qday = datetime.datetime.fromtimestamp(int(ts)).strftime('%Y%m%d')
                    except Exception: pass
        if len(rows) < 200:
            break
    return out, qday

def sina_realtime():
    """新浪实时行情快照（hq.sinajs.cn，与K线服务独立）→ ({code: pct}, qday)"""
    out = {}
    qday = ''
    lk = threading.Lock()
    groups = [CODES[i:i + 120] for i in range(0, len(CODES), 120)]
    def sw(grp):
        nonlocal qday
        url = 'https://hq.sinajs.cn/list=' + ','.join(_pfx(c) + c for c in grp)
        loc = {}; loc_day = ''
        try:
            r = sess().get(url, timeout=15)
            r.encoding = 'gbk'
            for m in re.finditer(r'hq_str_(?:sh|sz|bj)(\d{6})="([^"]*)"', r.text):
                f = m.group(2).split(',')
                if len(f) > 30 and f[3]:
                    price = float(f[3]); pre = float(f[2])
                    if pre > 0:
                        loc[m.group(1)] = round((price / pre - 1) * 100, 2)
                    if not loc_day:
                        loc_day = f[30].replace('-', '')[:8]
        except Exception:
            return
        with lk:
            out.update(loc)
            if not qday and loc_day:
                qday = loc_day
    with ThreadPoolExecutor(max_workers=8) as ex2:
        list(ex2.map(sw, groups))
    return out, qday

def write_out(zt_today, n_used, avg, lastslot_idx):
    MF['days'][TODAY] = dict(n=n_used,
        dn={str(t): today_dn[t] for t in TH}, up={str(t): today_up[t] for t in TH},
        valid=lastslot_idx + 1)
    ZT['days'][TODAY] = dict(n=len(ZPOOL_PREV), avg=avg[:NS], win=win[:NS], up5=up5[:NS],
        valid=lastslot_idx + 1)
    F['ztpool'][TODAY] = zt_today
    MF['meta'].update(last=TODAY, days=len(MF['days']))
    ZT['meta'].update(last=TODAY, days=len(ZT['days']))
    out = ('window.FEAR={"mf":' + json.dumps(MF, ensure_ascii=False, separators=(',', ':')) +
           ',"zt":' + json.dumps(ZT, ensure_ascii=False, separators=(',', ':')) +
           ',"codes":' + json.dumps(CODES, ensure_ascii=False, separators=(',', ':')) +
           ',"ztpool":' + json.dumps(F['ztpool'], ensure_ascii=False, separators=(',', ':')) + '};')
    open(BASE + '/fear_data.js', 'w', encoding='utf-8').write(out)
    print('写入完成:', TODAY, '| mf.days', len(MF['days']), '| 跌超5%截至', today_dn[5][lastslot_idx],
          '| 昨涨停均涨(最新)', avg[lastslot_idx], '% | 今日涨停池', len(zt_today), '只', flush=True)
    print('fear_data.js %.2fMB' % (os.path.getsize(BASE + '/fear_data.js') / 1e6), flush=True)

if n < 500:
    # ---- 回退路径：实时快照，只写当前时点（合并已有记录，其他时点不动）----
    if SNAP_ONLY:
        print('盘中快速模式：抓取实时快照写当前时点', flush=True)
    else:
        print('新浪K线样本不足(%d只，疑似盘中限流)，回退腾讯实时快照' % n, flush=True)
    _cap = cap_slot()
    if _cap < 0:
        print('!! 盘前无可信时点，中止写入', flush=True)
        raise SystemExit(1)
    snap, qday2 = tx_snapshot()
    src = '腾讯'
    if len(snap) < 3000:
        print('腾讯快照不可用(%d只)，尝试东方财富…' % len(snap), flush=True)
        snap, qday2 = em_snapshot(); src = '东财'
    if len(snap) < 3000:
        print('东财快照不可用(%d只)，尝试新浪实时行情…' % len(snap), flush=True)
        snap, qday2 = sina_realtime(); src = '新浪实时'
    print('%s快照 %d 只，行情日期 %s' % (src, len(snap), qday2), flush=True)
    if len(snap) < 3000:
        print('!! 腾讯快照样本不足，中止写入', flush=True)
        raise SystemExit(1)
    if qday2 != TODAY:
        print('!! 腾讯行情日期 %s != 今天，中止写入' % qday2, flush=True)
        raise SystemExit(1)
    slot = min(_cap, NS - 1)
    # 当日家数（快照口径）写入当前槽位，其他槽位沿用已有记录
    dnS = {t: 0 for t in TH}; upS = {t: 0 for t in TH}
    for c2, v in snap.items():
        for th in TH:
            if v <= -th: dnS[th] += 1
            if v >= th: upS[th] += 1
    old = MF['days'].get(TODAY) or {}
    for t in TH:
        a = list((old.get('dn') or {}).get(str(t)) or [0] * NS)
        b = list((old.get('up') or {}).get(str(t)) or [0] * NS)
        while len(a) < NS: a.append(0)
        while len(b) < NS: b.append(0)
        a[slot] = dnS[t]; b[slot] = upS[t]
        today_dn[t] = a; today_up[t] = b
    n_used = old.get('n') or len(snap)
    # 昨涨停股实时表现（当前槽位）
    pv = [snap[c] for c in ZPOOL_PREV if c in snap]
    zold = ZT['days'].get(TODAY) or {}
    avg = list(zold.get('avg') or [0.0] * NS)
    win = list(zold.get('win') or [0.0] * NS)
    up5 = list(zold.get('up5') or [0.0] * NS)
    while len(avg) < NS: avg.append(0.0)
    while len(win) < NS: win.append(0.0)
    while len(up5) < NS: up5.append(0.0)
    if pv:
        avg[slot] = round(sum(pv) / len(pv), 3)
        win[slot] = round(sum(1 for x in pv if x > 0) / len(pv) * 100, 1)
        up5[slot] = round(sum(1 for x in pv if x >= 5) / len(pv) * 100, 1)
    zt_today = [c for c, v in snap.items() if v >= 9.8]
    write_out(zt_today, n_used, avg, slot)
    print('快照模式：已写入时点 %s（其余时点沿用已有记录/留空）' % SLOTS[slot], flush=True)
    raise SystemExit(0)

# ---- 主路径：新浪K线全量重建 ----
_cap = cap_slot()
lastslot = max((max(m.keys()) for m in daychg.values()), default=0)
if lastslot > _cap:
    print('!! K线最大时点 %s 超过当前北京时间可信槽位 %s，钳制（防占位假数据）' % (SLOTS[lastslot], SLOTS[max(_cap, 0)]), flush=True)
    lastslot = max(_cap, 0)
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

write_out(zt_today, n, avg, lastslot)

# ---- 盘中循环模式：--loop 时每5分钟抓一次直到收盘（绕开 GitHub 高频 cron 不可靠问题）----
import sys
if '--loop' in sys.argv:
    import subprocess
    while True:
        _bj3 = datetime.datetime.utcnow() + datetime.timedelta(hours=8)
        _m3 = _bj3.hour * 60 + _bj3.minute
        if _m3 >= 15 * 60 + 6:
            print('盘中循环结束（已过15:06，收盘段由15:35全量重建收尾）', flush=True)
            break
        _nxt = ((_m3 // 5) + 1) * 5
        _wait = (_nxt - _m3) * 60 + 15
        print('休眠 %d 秒至下一时点…' % _wait, flush=True)
        time.sleep(_wait)
        _cmd = [sys.executable, os.path.abspath(__file__)]
        if SNAP_ONLY: _cmd.append('--snapshot')   # 盘中循环统一用快速快照模式
        _r = subprocess.run(_cmd)
        print('子进程退出码', _r.returncode, flush=True)
    raise SystemExit(0)
