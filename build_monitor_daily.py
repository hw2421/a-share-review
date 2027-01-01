# -*- coding: utf-8 -*-
"""每日增量更新「市场监控」与「识股寻龙」（CI 自动调用，幂等）。

背景：CI 每日重建 data.js/data.json（资金攻击等模块直接消费主数据，因此会自动更新），
但市场监控的 monitor_data_YYYY.js / theme_leaders.js 与识股寻龙的 shigu_xunlong.html
此前是构建期静态快照，需要人工补日，导致主数据已到 T 日而这两个模块仍停在 T-1。

数据源优先级（用户口径）：
  - 行情/涨跌停/炸板/连板：优先同花顺官方 API（fuyao.aicubes.cn，X-api-key=THS_API_KEY），
    失败才回退新浪日K / 东财跌停池；
  - 题材归属：优先淘股吧「湖南人复盘」（themeAt / ladderFull / themeDetail / stockTheme），
    同花顺 limit_up_reason 只作最后兜底，不覆盖湖南人复盘。

本脚本只做「当日增量」，不重算历史，因此无需 372MB 全量 K 线缓存：
  1) 从 data.json 读取今日主数据（dayZT/dayZB/lb/themeDetail/themeAt/stages/...）
  2) 从同花顺官方批量历史K补当日及前两日 OHLC（失败回退新浪日K）
  3) 从同花顺官方涨停/跌停/炸板池取全市场家数（全A口径，含ST/北交）
  4) 按 build_monitor_v10 口径组装当日监控 day，追加到 monitor_data_YYYY.js
  5) 按 12-28 补齐口径生成当日全量题材卡（含仅 1 只涨停的新题材），
     为 prev3 补「前任空间股断板日期 bd」，
     追加到 shigu_xunlong.html 内嵌 XLDATA，并同步更新 theme_leaders.js 精确映射

幂等：若年份分片最后一天 >= today 且识股寻龙已有当日，直接跳过。
"""
import argparse
import base64
import bisect
import collections
import datetime
import json
import os
import re
import sys
import threading
import time
import zlib
from concurrent.futures import ThreadPoolExecutor, as_completed

import requests

BASE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, BASE)

ALIAS = {'短剧传媒': '短剧', '机器人+物理AI': '机器人', '“华”字辈': '华字辈', '"华"字辈': '华字辈'}
TLS = threading.local()


def log(msg):
    print('[mon_daily %s] %s' % (datetime.datetime.now().strftime('%H:%M:%S'), msg), flush=True)


def tn(x):
    return ALIAS.get(str(x or '').strip(), str(x or '').strip())


def fmt(d):
    return d[:4] + '-' + d[4:6] + '-' + d[6:]


def tmin(s):
    try:
        return int((s or '99:99')[:2]) * 60 + int((s or '99:99')[3:5])
    except Exception:
        return 999


def lim(c):
    if c.startswith(('300', '301', '688', '689')):
        return 20.0
    if c.startswith(('43', '83', '87', '92')):
        return 30.0
    return 10.0


THS_KEY = os.environ.get('THS_API_KEY', '')
THS_BASE = 'https://fuyao.aicubes.cn/api/a-share/'
TZ8 = datetime.timezone(datetime.timedelta(hours=8))


def ths_ms(d):
    return int(datetime.datetime.strptime(str(d), '%Y%m%d').replace(tzinfo=TZ8).timestamp() * 1000)


def ths_api(path, params=None, key=None):
    """同花顺官方金融数据 API（优先数据源），失败返回 None。"""
    k = key if key is not None else THS_KEY
    if not k:
        return None
    u = THS_BASE + path
    for a in range(3):
        try:
            r = requests.get(u, params=params, headers={'X-api-key': k}, timeout=25)
            if r.status_code == 429:
                time.sleep(1.0 * (a + 1))
                continue
            j = r.json()
            if r.status_code == 200 and j.get('code') == 0:
                return j.get('data')
            return None
        except Exception as e:
            if a == 2:
                log('同花顺API失败 %s: %s' % (path, str(e)[:100]))
            time.sleep(0.4 * (a + 1))
    return None


def ths_pool_total(date, kind):
    """同花顺官方涨停/跌停/炸板池全A家数（kind: limit-up-pool / limit-down-pool / limit-break-pool）。"""
    d = ths_api('special-data/' + kind, {'date_ms': ths_ms(date), 'size': 1})
    if not d:
        return None
    v = ((d.get('pagination') or {}).get('total'))
    return v if isinstance(v, int) and v >= 0 else None


def ths_pool_items(date, kind, page=1):
    d = ths_api('special-data/' + kind,
                {'date_ms': ths_ms(date), 'size': 200, 'page': page})
    return (d or {}).get('item') or []


def ths_code(c):
    return str(c) + ('.SH' if c[0] == '6' else ('.BJ' if c[0] in '48' else '.SZ'))


def ths_kline_batch(codes, want):
    """同花顺官方批量历史日K（不复权，10只/批），优先于新浪。"""
    if not THS_KEY or not codes or not want:
        return {}
    ds = sorted(str(x) for x in want if len(str(x)) == 8 and str(x).isdigit())
    if not ds:
        return {}
    d0 = (datetime.datetime.strptime(ds[0], '%Y%m%d') - datetime.timedelta(days=12)).strftime('%Y%m%d')
    # end 不能超过服务端最新交易日，否则上游返回 5003；取所需最晚日期当日 23:59:59
    start = ths_ms(d0)
    end = ths_ms(ds[-1]) + 86399999
    out = {}
    groups = [codes[i:i + 10] for i in range(0, len(codes), 10)]
    for g in groups:
        data = ths_api('prices/historical-batch', {
            'thscodes': ','.join(ths_code(c) for c in g),
            'interval': '1d', 'start': start, 'end': end, 'adjust': 'none'})
        if not data:
            return {}
        for item in (data.get('item') or []):
            code = str(item.get('thscode') or '').split('.')[0]
            bars = {}
            for b in (item.get('item') or []):
                d = datetime.datetime.fromtimestamp(b['date_ms'] / 1000, TZ8).strftime('%Y%m%d')
                if d in want:
                    try:
                        bars[d] = [round(float(b[k]) * 100) for k in
                                   ('open_price', 'high_price', 'low_price', 'close_price')] + \
                                  [int(float(b.get('volume') or 0))]
                    except Exception:
                        pass
            if bars:
                out[code] = bars
    return out


def sess():
    s = getattr(TLS, 's', None)
    if s is None:
        s = requests.Session()
        s.headers.update({'User-Agent': 'Mozilla/5.0', 'Referer': 'https://finance.sina.com.cn/'})
        TLS.s = s
    return s


def pfx(c):
    return 'sh' if c[0] == '6' else ('sz' if c[0] in '013' else 'bj')


def fetch_kline(code, want):
    u = ('https://vip.stock.finance.sina.com.cn/quotes_service/api/json_v2.php/'
         'CN_MarketData.getKLineData?symbol=%s&scale=240&ma=no&datalen=12' % (pfx(code) + code))
    for a in range(3):
        try:
            arr = json.loads(sess().get(u, timeout=20).text)
            if isinstance(arr, list) and arr:
                out = {}
                for b in arr:
                    d = str(b['day'])[:10].replace('-', '')
                    if d in want:
                        try:
                            out[d] = [round(float(b[k]) * 100) for k in ('open', 'high', 'low', 'close')] + [int(float(b['volume']))]
                        except Exception:
                            pass
                return code, out
        except Exception:
            pass
        time.sleep(0.3 * (a + 1))
    return code, {}


def load_shard(year):
    p = os.path.join(BASE, 'monitor_data_%s.js' % year)
    s = open(p, encoding='utf-8').read()
    pref = "window.MONITOR_YEAR['%s']=" % year
    obj, _ = json.JSONDecoder().raw_decode(s.split(pref, 1)[1].lstrip())
    return p, pref, obj


def save_shard(p, pref, obj):
    out = ('window.MONITOR_YEAR=window.MONITOR_YEAR||{};\n' + pref +
           json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + ';\n')
    with open(p, 'w', encoding='utf-8') as f:
        f.write(out)
    return out


def load_fear():
    p = os.path.join(BASE, 'fear_data.js')
    try:
        return json.loads(open(p, encoding='utf-8').read().split('=', 1)[1].rstrip().rstrip(';'))
    except Exception:
        return {}


def fear_brief(F, d):
    try:
        mf = F['mf']; slots = mf.get('slots', []); ns = len(slots)
        zt = F.get('zt', {}).get('days', {})
        lvcol = ['#2ebd85', '#5fd0a8', '#f0b90b', '#ff7a45', '#f5455c']
        lvname = ['乐观', '中性偏暖', '中性偏冷', '悲观', '恐慌']
        r = mf['days'][d]
        dn = r.get('dn', {}).get('5') or []
        v = None
        for i in range(min(ns, r.get('valid') or ns) - 1, -1, -1):
            if i < len(dn) and dn[i] is not None:
                v = dn[i]; break
        if v is None:
            return None
        fd = sorted(mf['days'])
        close5 = []
        for dd in fd:
            rr = mf['days'][dd]
            if (not rr.get('valid')) or rr['valid'] >= ns:
                a = rr.get('dn', {}).get('5') or []
                close5.append(a[ns - 1] if len(a) >= ns else None)
        p = sum(1 for x in close5 if (x if x is not None else 0) <= v) / max(1, len(close5))
        if p >= 0.90: li = 0; act = '接力意愿强，聚焦最强主线核心，仓位60-80%'
        elif p >= 0.75: li = 1; act = '聚焦最强主线核心，正常仓位40-60%'
        elif p >= 0.50: li = 2; act = '降仓30-40%，只做最强主线，避免接力后排'
        elif p >= 0.25: li = 3; act = '原则不出手；如手痒只打最硬人气板、单票≤20%试错'
        else: li = 4; act = '空仓观望，等涨停家数明显回升'
        z = zt.get(d); zv = None
        if z:
            a = z.get('avg') or []
            for i in range(min(ns, r.get('valid') or ns) - 1, -1, -1):
                if i < len(a) and a[i] is not None:
                    zv = a[i]; break
        return {'name': lvname[li], 'short': {'中性偏暖': '偏暖', '中性偏冷': '偏冷'}.get(lvname[li], lvname[li]),
                'color': lvcol[li], 'close': v, 'p': round(p * 100), 'zt': zv, 'act': act}
    except Exception:
        return None


def avg_str(vals):
    v = [x for x in vals if x is not None]
    if not v:
        return '—', None
    a = sum(v) / len(v)
    return ('+' if a >= 0 else '') + format(a, '.1f') + '%', ('c-up' if a >= 0 else 'c-down')


def is_lim(v, name=''):
    if v is None:
        return False
    return v >= (4.8 if 'ST' in (name or '').upper() else 9.7)


def fetch_dt_count(date):
    """当日全市场跌停家数：同花顺官方API优先（全A口径），失败回退东财跌停池。"""
    v = ths_pool_total(date, 'limit-down-pool')
    if v is not None:
        return v
    u = ('https://push2ex.eastmoney.com/getTopicDTPool?ut=7eea3edcaed734bea9cbfc24409ed989'
         '&dpt=wz.ztzt&Pageindex=0&pagesize=5&sort=fbt%%3Aasc&date=%s' % date)
    for a in range(3):
        try:
            d = (requests.get(u, headers={'User-Agent': 'Mozilla/5.0'}, timeout=15).json() or {}).get('data') or {}
            v = d.get('tc')
            if isinstance(v, int) and v >= 0:
                return v
        except Exception as e:
            log('跌停家数抓取重试 %d %s: %s' % (a + 1, date, e))
        time.sleep(0.5 * (a + 1))
    return None


def fetch_zt_count(date):
    """当日全市场涨停家数：同花顺官方涨停池优先（全A口径）。"""
    return ths_pool_total(date, 'limit-up-pool')


def fetch_zb_count(date):
    """当日全市场炸板家数：同花顺官方炸板池优先（全A口径）。"""
    return ths_pool_total(date, 'limit-break-pool')


def read_theme_fix():
    p = os.path.join(BASE, '.theme_fix.json')
    if os.path.exists(p):
        try:
            return json.load(open(p, encoding='utf-8'))
        except Exception:
            pass
    return {}


def kret(bar, prev_bar):
    """返回相对前收的 (开%, 高%, 低%, 收%)，前收异常返回 None"""
    if not bar or not prev_bar or not prev_bar[3]:
        return None
    pc = prev_bar[3] / 100.0
    return tuple(round((bar[j] / 100.0 / pc - 1) * 100, 2) for j in (0, 1, 2, 3))


def build_day(D, prev, K, prev_d, today, F, fix):
    NM = D.get('nameMap') or {}
    NAME2CODE = {}
    for c, n in NM.items():
        NAME2CODE.setdefault(n, c)
    TD = D.get('themeDetail') or {}
    LB = D.get('lb') or {}
    LF = D.get('ladderFull') or {}
    TA = (D.get('themeAt') or {}).get(today) or {}
    STOCKTH = D.get('stockTheme') or {}
    SH = D.get('shapeAll') or {}
    STG = {x['date']: x for x in (D.get('stages') or [])}
    s = STG.get(today, {})
    ZT = (D.get('dayZT') or {}).get(today) or {}
    ZB = (D.get('dayZB') or {}).get(today) or {}
    lb_today = LB.get(today, [])
    lf_today = LF.get(today) or {}

    ST = {c for c, n in NM.items() if 'ST' in str(n).upper()}
    ST |= {c for c, v in ZT.items() if 'ST' in str(v[0]).upper()}
    ST |= {c for c, v in ZB.items() if 'ST' in str(v[0]).upper()}
    for it in lb_today:
        if len(it) >= 5 and 'ST' in str(it[0]).upper():
            ST.add(str(it[3]))

    def is_st(c):
        return str(c) in ST

    def theme_of(c, lb_th=''):
        # 题材优先级：人工校正 → 淘股吧湖南人复盘（themeAt/ladderFull/themeDetail）→
        # 湖南人连板梯队 → 同花顺补充（UPMAP th）→ 历史 stockTheme。
        # 同花顺仅作兜底，绝不覆盖湖南人复盘的题材归类。
        if c in fix:
            return tn(fix[c])
        ta = TA.get(c)
        if ta:
            return tn(ta)
        for th, arr in lf_today.items():
            if any(str(z.get('code')) == c for z in arr):
                return tn(th)
        for t in TD.get(today, []):
            for z in (t.get('stocks') or []):
                if str(z.get('code')) == c:
                    return tn(t['name'])
        if lb_th:
            return tn(lb_th)
        zt_th = (UPMAP.get(c) or {}).get('th')
        if zt_th:
            return tn(zt_th)
        return tn(STOCKTH.get(c) or '未归类')

    def shape_of(c, s0=''):
        r = UPMAP.get(c)
        if r and r.get('sh'):
            return r['sh']
        return s0 or SH.get(today, {}).get(c) or ''

    # ---- 当日开收盘涨幅与形态 ----
    UPMAP = {}
    BRKMAP = {}
    for c, v in ZT.items():
        if c in ST or len(v) < 4:
            continue
        nm, tm, _, b, th = v[0], v[1] or '', '', int(v[3] or 1), v[4] or ''
        bars = K.get(c) or {}
        bar = bars.get(today)
        pbar = bars.get(prev_d)
        kk = kret(bar, pbar)
        op, cl = (kk[0], kk[3]) if kk else (None, None)
        yz = False
        if bar and pbar and pbar[3] > 0:
            pc = pbar[3] / 100.0
            tp = round(pc * (1 + lim(c) / 100), 2)
            yz = ((bar[1] - bar[2]) < 0.5) and bar[3] / 100.0 >= tp - 0.02
        UPMAP[c] = {'op': op, 'cl': cl, 'b': b, 'sh': '一字' if yz else '换手',
                    't': tm, 'n': nm, 'th': th, 'hi': kk[1] if kk else None, 'lo': kk[2] if kk else None}
    for c, v in ZB.items():
        nm, tm, cl0 = v[0], v[1] or '', v[2]
        code = c if c in NM else NAME2CODE.get(nm)
        if not code or code in ST:
            continue
        bars = K.get(code) or {}
        kk = kret(bars.get(today), bars.get(prev_d))
        BRKMAP[code] = {'op': kk[0] if kk else None, 'cl': cl0 if cl0 is not None else (kk[3] if kk else None),
                        'b': 1, 'n': nm, 't': tm}

    # 连板时间优先取 LB
    lb_map = {}
    for it in lb_today:
        if len(it) >= 5 and not is_st(it[3]):
            lb_map[str(it[3])] = (it[0], int(it[1]), it[2] or '', it[4] or '')

    def stock(c, b, t, th, shape='', is_zb=False, rec=None):
        r = rec or UPMAP.get(c) or BRKMAP.get(c) or {}
        return {'c': c, 'n': r.get('n') or NM.get(c) or c, 'b': b, 't': t or '',
                'th': th or '未归类', 'sh': '炸板' if is_zb else (shape or ''),
                'op': r.get('op'), 'cl': r.get('cl'), 'bold': 0, 'zb': 1 if is_zb else 0,
                'nop': None, 'ncl': None}

    # ---- 题材卡（文章题材，与历史口径一致）----
    tcards = []
    if TD.get(today):
        for b in sorted(TD[today], key=lambda x: -(x.get('count') or 0)):
            nm = tn(b['name'])
            le = (D.get('ladders') or {}).get(today, {}).get(nm)
            boards = le['boards'] if (le and le.get('boards')) else sorted(set(x['boards'] for x in (b.get('stocks') or [])), reverse=True)
            lad = (str(boards[0]) + '板梯队') if len(boards) == 1 else (('-'.join(str(x) for x in boards) + '梯队') if boards else '')
            cnt = (le.get('count') if le else None) or b.get('count') or 0
            top = boards[0] if boards else 0
            full = bool(top >= 2 and any(x >= 2 and x < top for x in boards) and any(x == 1 for x in boards))
            stk = b.get('stocks') or []
            # v306：一字板涨停不能是龙头（尤其同身位有换手股时由换手股担任）；全一字则该题材不设龙头
            shmap = SH.get(today) or {}
            ld_stk = [x for x in stk if shmap.get(str(x['code'])) != '一字'
                      and UPMAP.get(str(x['code']), {}).get('sh') != '一字']
            leader = max(ld_stk, key=lambda x: x['boards']) if ld_stk else None
            earn = 1 if any(tn(x.get('theme')) == nm for x in (D.get('money', {}).get(today, []) or [])) else 0
            tcards.append({'n': nm, 'earn': earn, 'st': '', 'brkN': 0, 'cnt': cnt, 'lad': lad,
                           'full': int(full), 'col': '', 'src': D.get('themeSource', {}).get(today, ''),
                           'leader': ({'c': str(leader['code']), 'n': leader['name'], 'b': leader['boards'],
                                       's': shmap.get(str(leader['code'])) or UPMAP.get(str(leader['code']), {}).get('sh') or ''} if leader else None)})

    # 题材阶段（沿用历史出现顺序）
    occ = collections.defaultdict(list)
    for day in ALL_DAYS:
        for t in (day.get('tcards') or []):
            if not occ[t['n']] or occ[t['n']][-1] != day['d']:
                occ[t['n']].append(day['d'])
    blk = {(day['d'], t['n']): t for day in ALL_DAYS for t in (day.get('tcards') or [])}
    for t in tcards:
        nm = t['n']
        ds = occ.get(nm, [])
        if not ds:
            t['st'] = '启动'; t['col'] = COLORS.get(nm) or default_color(nm); continue
        c = t['cnt']
        k = len(ds)
        if k == 1 or ds[-1] != prev_d:
            t['st'] = '启动'
        else:
            pc = (blk.get((prev_d, nm)) or {}).get('cnt') or 0
            t['st'] = '加强' if c > pc else ('转弱' if c < pc else '反复')
        t['col'] = COLORS.get(nm) or default_color(nm)

    # ---- rows（连板股）----
    rows = []
    seen = set()
    for it in lb_today:
        if len(it) < 5:
            continue
        name, b, lb_th, code, t = it[0], int(it[1]), it[2], str(it[3]), it[4] or ''
        if is_st(code) or b < 2:
            continue
        rows.append(stock(code, b, t, theme_of(code, lb_th), shape_of(code, SH.get(today, {}).get(code) or '')))
        seen.add(code)
    for c, r in UPMAP.items():
        if r['b'] >= 2 and c not in seen and not is_st(c):
            rows.append(stock(c, r['b'], r.get('t', ''), theme_of(c, r.get('th', '')), r['sh'], rec=r))
            seen.add(c)
    rows.sort(key=lambda x: (-x['b'], x['t'] or '99:99'))

    # ---- zbs（炸板）----
    zbs = []
    for c, r in BRKMAP.items():
        zbs.append(stock(c, r['b'], r.get('t', ''), theme_of(c), '炸板', True, r))
    zbs.sort(key=lambda x: (-x['b'], x['t'] or '99:99'))

    # ---- 连续两日换手涨停（earn）----
    prev_hand = set()
    for x in ((prev or {}).get('rows') or []):
        if x.get('sh') != '一字' and x.get('zb') != 1:
            prev_hand.add(str(x.get('c')))
    for th, o in ((prev or {}).get('lad') or {}).items():
        for x in (o.get('lst') or []):
            if x.get('sh') != '炸板' and x.get('sh') != '一字' and x.get('zb') != 1:
                prev_hand.add(str(x.get('c')))
    earn = []
    for c, r in UPMAP.items():
        if r['b'] >= 2 and c in prev_hand and r['sh'] != '一字' and not is_st(c):
            earn.append(stock(c, r['b'], '', theme_of(c, r.get('th', '')), r['sh'], rec=r))
    earn.sort(key=lambda x: (-x['b'], x['th']))

    # ---- 题材梯队 lad ----
    lad = {}
    for t in tcards:
        nm = t['n']
        lst = [x for x in rows if x['th'] == nm] + [x for x in zbs if x['th'] == nm]
        seen2 = set(x['c'] for x in lst)
        for c, r in UPMAP.items():
            if c in seen2 or theme_of(c, r.get('th', '')) != nm:
                continue
            lst.append(stock(c, r['b'], r.get('t', ''), nm, r['sh'], rec=r))
            seen2.add(c)
        lst.sort(key=lambda x: (-x['b'], x['t'] or '99:99'))
        hi5 = sum(1 for x in lst if x['op'] is not None and x['op'] >= 5)
        lad[nm] = {'stg': t['st'], 'col': t['col'],
                   'cnt': sum(1 for x in lst if not x['zb']),
                   'zbCnt': sum(1 for x in lst if x['zb']), 'lst': lst, 'hi5': hi5}
    for t in tcards:
        t['hi5'] = lad.get(t['n'], {}).get('hi5', 0)

    # ---- 晋级统计 ----
    def grp(b):
        return '2' if b == 2 else ('3' if b == 3 else ('4p' if b >= 4 else None))

    def pool_of(items):
        m = {}
        for it in items:
            if len(it) >= 5 and not is_st(it[3]):
                m[str(it[3])] = {'name': it[0], 'boards': int(it[1]) or 0, 'theme': it[2] or ''}
        return m

    curP = pool_of(lb_today)
    prevP = pool_of(LB.get(prev_d, []))
    if not prevP and prev:
        prevP = {str(x['c']): {'name': x['n'], 'boards': x['b'], 'theme': x['th']}
                 for x in (prev.get('rows') or []) if x.get('b', 0) >= 2}
    cur = {'2': 0, '3': 0, '4p': 0}
    for o in curP.values():
        g = grp(o['boards'])
        if g:
            cur[g] += 1
    prevG = {'2': [], '3': [], '4p': []}
    for c, o in prevP.items():
        g = grp(o['boards'])
        if g:
            prevG[g].append(c)
    promo = {}; promoC = {}; avg = {}; avgC = {}; statNames = {}
    day_avgOp = {}; day_avgOpC = {}; day_avgCl = {}; day_avgClC = {}
    for g, codes in prevG.items():
        p = 0; ss = 0; cnt = 0; names = []
        for c in codes:
            hit = 1 if c in curP else 0
            p += hit
            kk = kret((K.get(c) or {}).get(today), (K.get(c) or {}).get(prev_d))
            chg = kk[3] if kk else None
            if chg is not None:
                ss += chg; cnt += 1
            names.append({'c': c, 'n': prevP[c]['name'], 'b': prevP[c]['boards'],
                          'th': prevP[c]['theme'], 'p': hit, 'chg': chg,
                          'op': kk[0] if kk else None, 'cl': chg, 'nop': None, 'ncl': None})
        a = (ss / cnt) if cnt else None
        aop, acp = avg_str([x['op'] for x in names]), avg_str([x['cl'] for x in names])
        promo[g] = ('—' if not codes else str(round(p / len(codes) * 100)) + '%')
        promoC[g] = '' if not codes else ('c-up' if p / len(codes) >= 0.5 else 'c-down')
        avg[g] = acp[0]; avgC[g] = acp[1] or ''
        day_avgOp[g] = aop[0]; day_avgOpC[g] = aop[1]
        day_avgCl[g] = acp[0]; day_avgClC[g] = acp[1]
        statNames[g] = {'n': len(codes), 'promo': p, 'promoPct': (p / len(codes) * 100) if codes else None,
                        'avg': a, 'avgOp': aop[0], 'avgOpC': aop[1], 'avgCl': acp[0], 'avgClC': acp[1],
                        'names': names}
    for g in ('2', '3', '4p'):
        promo.setdefault(g, '—'); promoC.setdefault(g, '')
        avg.setdefault(g, '—'); avgC.setdefault(g, '')
        day_avgOp.setdefault(g, '—'); day_avgOpC.setdefault(g, None)
        day_avgCl.setdefault(g, '—'); day_avgClC.setdefault(g, None)

    # ---- 全市场涨跌停/炸板家数：同花顺官方API优先（全A口径），失败才退回湖南人表计数 ----
    zt_api = fetch_zt_count(today)
    ztN = zt_api if zt_api is not None else len(ZT)
    dtN = fetch_dt_count(today)
    zbN = fetch_zb_count(today)
    if dtN is None:
        log('警告：%s 跌停家数未取到，留空待补（不写 0，避免误报无跌停）' % today)
    fb = fear_brief(F, today)
    z = (F.get('zt', {}).get('days') or {}).get(today)
    if z and z.get('avg'):
        av = z['avg'][-1] if z['avg'][-1] is not None else 0
        pe_obj = {'txt': ('+' if av >= 0 else '') + format(av, '.2f') + '%',
                  'cls': 'c-up' if av >= 0 else 'c-down', 'prev': prev_d, 'n': 0,
                  'list': [], 'opTxt': '—', 'opCls': ''}
    else:
        prev_first = [str(x['c']) for o in ((prev or {}).get('lad') or {}).values()
                      for x in (o.get('lst') or []) if x.get('b', 0) == 1 and not x.get('zb') and x.get('sh') != '炸板']
        vals = [kk[3] for c in prev_first
                for kk in [kret((K.get(c) or {}).get(today), (K.get(c) or {}).get(prev_d))] if kk]
        av = sum(vals) / len(vals) if vals else 0
        pe_obj = {'txt': ('+' if av >= 0 else '') + format(av, '.2f') + '%',
                  'cls': 'c-up' if av >= 0 else 'c-down', 'prev': prev_d, 'n': len(vals),
                  'list': [], 'opTxt': '—', 'opCls': ''}

    # ---- 空间压制股 ----
    sf = []
    for x in (s.get('spaceFull') or []):
        c = str(x.get('code'))
        # v306：一字板买不入，不能作为「空间龙头」展示
        if x.get('s') == '一字' or UPMAP.get(c, {}).get('sh') == '一字':
            continue
        kk = kret((K.get(c) or {}).get(today), (K.get(c) or {}).get(prev_d))
        sf.append({'c': c, 'n': x.get('name'), 'b': x.get('boards'), 'th': x.get('theme') or '',
                   's': x.get('s') or '', 'op': kk[0] if kk else None, 'cl': kk[3] if kk else None,
                   'nop': None, 'ncl': None})
    supStocks = []
    for x in (s.get('suppressStocks') or []):
        c = str(x.get('code') or '')
        if not c or is_st(c) or 'ST' in str(x.get('name') or '').upper():
            continue
        bd = x.get('breakDate') or today
        kk = kret((K.get(c) or {}).get(bd), (K.get(c) or {}).get(prev_d))
        supStocks.append({'c': c, 'n': x.get('name'), 'b': x.get('boards'), 'bd': bd,
                          'th': x.get('theme') or '', 'op': kk[0] if kk else None,
                          'cl': kk[3] if kk else None, 'nop': None, 'ncl': None})
    supStocks = supStocks[:4]

    # ---- 明日赚钱效应候选 ----
    ne = ((D.get('nextEarn') or {}).get('byDate') or {}).get(today)
    cand = []; candSrc = '同口径推算'
    if ne:
        candSrc = '复盘官方候选'
        for x in ne:
            c = str(x.get('code'))
            if is_st(c) or 'ST' in str(x.get('name') or '').upper():
                continue
            kk = kret((K.get(c) or {}).get(today), (K.get(c) or {}).get(prev_d))
            cand.append({'c': c, 'n': x.get('name'), 'b': x.get('b') or 0,
                         'th': tn(x.get('theme') or ''), 's': x.get('s') or '', 't': x.get('t') or '',
                         'op': kk[0] if kk else None, 'cl': kk[3] if kk else None,
                         'nop': None, 'ncl': None})
    else:
        for c, r in UPMAP.items():
            if r['b'] < 2 or r['sh'] == '一字' or is_st(c):
                continue
            cand.append({'c': c, 'n': r['n'], 'b': r['b'], 'th': theme_of(c, r.get('th', '')),
                         's': r['sh'], 't': r.get('t', ''), 'op': r['op'], 'cl': r['cl'],
                         'nop': None, 'ncl': None})
        cand.sort(key=lambda x: (-x['b'], x['n']))

    day = {'d': today, 'f': fmt(today), 'stage': s.get('stage') or '',
           'space': s.get('spaceTop') or max([r['b'] for r in UPMAP.values()], default=0),
           'sup': s.get('suppress'), 'supTrend': '', 'zt': ztN, 'note': s.get('note', ''),
           'ztN': ztN, 'dtN': dtN, 'zbN': zbN, 'fear': fb, 'sf': sf, 'cur': cur,
           'promo': promo, 'promoC': promoC, 'avg': avg, 'avgC': avgC,
           'pe': pe_obj, 'statNames': statNames, 'tcards': tcards, 'rows': rows,
           'zbs': zbs, 'earn': earn, 'lad': lad, 'hi5': hi5,
           'avgOp': day_avgOp, 'avgOpC': day_avgOpC, 'avgCl': day_avgCl, 'avgClC': day_avgClC,
           'supStocks': supStocks, 'cand': cand, 'candSrc': candSrc,
           'ztDiff': (ztN - (prev or {}).get('ztN')) if (prev or {}).get('ztN') is not None else None,
           'dtDiff': (dtN - prev.get('dtN')) if (prev and prev.get('dtN') is not None and dtN is not None) else None,
           'ctch': []}

    if prev and prev.get('sup') is not None and day.get('sup') is not None:
        day['supTrend'] = 'compress' if day['sup'] < prev['sup'] else ('break' if day['sup'] > prev['sup'] else '')

    # 梯队角色与上一龙头（沿用 12-28 口径）
    for th, obj in (day.get('lad') or {}).items():
        lst = obj.get('lst') or []
        # v306：一字板不得标「龙头」；同身位有换手股时由换手股担任，全一字则不设龙头
        live = [x for x in lst if not x.get('zb') and (x.get('b') or 0) > 0]
        live_ld = [x for x in live if x.get('sh') != '一字']
        mx = max((x.get('b') or 0) for x in live_ld) if live_ld else 0
        leader = next((x for x in live_ld if (x.get('b') or 0) == mx), None) if mx else None
        prev_lead = None
        plad = ((prev or {}).get('lad') or {}).get(th)
        if plad:
            plive = [x for x in (plad.get('lst') or []) if not x.get('zb') and (x.get('b') or 0) > 0
                     and x.get('sh') != '一字']
            pmx = max((x.get('b') or 0) for x in plive) if plive else 0
            pcand = next((x for x in plive if (x.get('b') or 0) == pmx), None) if pmx else None
            if pcand:
                code = pcand['c']; maxb = pmx
                # 追溯该股此前连续涨停高度
                for pd in reversed([x['d'] for x in ALL_DAYS if x['d'] < today][-10:]):
                    r = (D.get('dayZT') or {}).get(pd, {}).get(code)
                    if not r:
                        break
                    maxb = max(maxb, int(r[3] or 1))
                prev_lead = {'c': code, 'n': pcand.get('n'), 'b': maxb, 'd': prev['d']}
        obj['leader'] = leader['c'] if leader else ''
        obj['prevLeader'] = prev_lead
        for x in lst:
            if leader and x['c'] == leader['c']:
                role = '龙头'
            elif prev_lead and x['c'] == prev_lead['c']:
                role = '前龙头'
            elif int(x.get('b') or 0) >= 2:
                role = '助攻'
            else:
                role = '跟风'
            x['role'] = role
        for t in (day.get('tcards') or []):
            if t.get('n') == th:
                t['prevTop'] = prev_lead
    return day, UPMAP, ZT, ZB, ST


def build_ctch(day, D, K, prev_d, today, ST):
    """v18 领航股：首涨停后10分钟内同题材>=3涨停 且 带动全市场>=1连板股涨停。"""
    ZT = (D.get('dayZT') or {}).get(today) or {}

    def is_open_zt(c):
        b = (K.get(c) or {}).get(today)
        pb = (K.get(c) or {}).get(prev_d)
        if not b or not pb or pb[3] <= 0:
            return False, False
        pc = pb[3] / 100.0
        tp = round(pc * (1 + lim(c) / 100), 2)
        o, h, l, cl = [x / 100.0 for x in b[:4]]
        yizi = (h - l) < 0.005 and cl >= tp - 0.02
        return yizi, (o >= tp - 0.02)

    ev = {}
    for c, v in ZT.items():
        if len(v) < 5 or c in ST:
            continue
        n, t, _, b, th = v[0], v[1], '', int(v[3] or 1), v[4] or ''
        yizi, open_zt = is_open_zt(c)
        if yizi:
            continue
        ev[c] = {'c': c, 'n': n, 't': tmin(t), 'b': b, 'th': th, 'open_zt': open_zt}
    arr = sorted(ev.values(), key=lambda x: (x['t'], x['c']))
    ld = {}
    for th, obj in (day.get('lad') or {}).items():
        if obj.get('leader'):
            ld[str(obj['leader'])] = th
        for z in (obj.get('lst') or []):
            if z.get('role') == '龙头' and z.get('c'):
                ld[str(z['c'])] = th
    ctch = []
    for L in arr:
        if L['b'] < 2 or L['open_zt']:
            continue
        T, th = L['t'], L['th']
        th10, m10 = [], []
        for x in arr:
            if x['c'] == L['c'] or x['open_zt']:
                continue
            eff = x['t']
            kw = 0
            if ld.get(x['c']) == (th or x['th']) and ld.get(x['c']) == x['th'] and L['c'] not in ld and eff > T:
                kw = 1
            dt = eff - T
            if dt < 0 or dt > 10:
                continue
            x2 = dict(x); x2['eff'] = eff; x2['kw'] = kw
            m10.append(x2)
            if th and x2['th'] == th:
                th10.append(x2)
        lb10 = sum(1 for x in m10 if x['b'] >= 2)
        if not (len(th10) >= 3 and lb10 >= 1):
            continue
        score = len(th10) * 8 + len(m10) * 3 + lb10 * 6

        def pack(z):
            return [z['c'], z['n'], z['th'], z['b'], '%02d:%02d' % divmod(z['eff'], 60),
                    z.get('zb', 0), z.get('kw', 0)]
        ctch.append([L['c'], L['n'], '%02d:%02d' % divmod(T, 60), L['b'], th,
                     len(th10), len(m10), lb10, score, [pack(z) for z in th10], [pack(z) for z in m10]])
    ctch.sort(key=lambda x: (-x[8], x[2], x[0]))
    return ctch


def default_color(nm):
    i = len(COLORS)
    h = (205 + i * 137.508) % 360
    l = 63 if i < 16 else (55 if i % 2 else 69)
    sat = 70 if i < 16 else 55
    return 'hsl(%d,%d%%,%d%%)' % (round(h), sat, l)


def fill_break_dates(cy_days, mon_dates):
    """为每张题材卡的 prev3 补真实断板日期 bd/bf（最后涨停日之后首个未涨停交易日）。"""
    dates = sorted(set(str(x) for x in mon_dates) | {x['d'] for x in cy_days})
    zt = collections.defaultdict(set)
    for day in cy_days:
        for c in day['cards']:
            for z in c['lst']:
                if not z.get('zb') and z.get('c'):
                    zt[day['d']].add(z['c'])
    idx = {d: i for i, d in enumerate(dates)}
    n = 0
    for day in cy_days:
        for c in day['cards']:
            p = c.get('prev3')
            if not p or not p.get('d'):
                continue
            i = idx.get(p['d'])
            if i is None:
                continue
            for nd in dates[i + 1:]:
                if p['c'] not in zt.get(nd, ()):
                    p['bd'] = nd
                    p['bf'] = nd[4:6] + '-' + nd[6:]
                    n += 1
                    break
    return n


def compute_prev_break(cy_days):
    """重算「上一个断板龙头」：截至该日最近断板日 → 同日断板中连板高度最高（≥3板，剔纯一字连板到断板）。

    返回 {(day_d, theme): prev3 or None}；prev3 含 n/c/b/d/f/d0/bd/bf/others，
    others 为同日断板的其它 ≥3板龙头（按高度降序），机器人 11-30 即 克来机电6板
    （同日利君股份4板、宏达高科3板），替代旧「单日单卡最高」的错口径。
    """
    days = sorted(cy_days, key=lambda x: x['d'])
    DATES = [x['d'] for x in days]
    NEXT = {DATES[i]: DATES[i + 1] for i in range(len(DATES) - 1)}
    by_code = collections.defaultdict(dict)
    for day in days:
        d = day['d']
        for c in day['cards']:
            for z in c.get('lst') or []:
                if z.get('zb') or not z.get('c'):
                    continue
                code = z['c']
                rec = {'d': d, 'c': code, 'n': z.get('n') or '', 'b': int(z.get('b') or 1),
                       'th': c['th'], 't': z.get('t') or '', 'ko': z.get('ko'), 'sh': z.get('sh') or ''}
                old = by_code[code].get(d)
                if old is None or (rec['b'], tmin(rec['t'])) > (old['b'], tmin(old['t'])):
                    by_code[code][d] = rec
    segs = collections.defaultdict(list)
    for code, mp in by_code.items():
        cur = []
        for d in sorted(mp) + [None]:
            if cur and d and NEXT.get(cur[-1]) == d:
                cur.append(d)
            else:
                if cur:
                    last = mp[cur[-1]]
                    b = max(mp[x]['b'] for x in cur)
                    pure = (len(cur) >= 2 and
                            all(is_lim(mp[x]['ko'], mp[x]['n']) or mp[x]['sh'] == '一字' for x in cur))
                    bd = NEXT.get(cur[-1])
                    if bd and b >= 3 and not pure:
                        segs[(last['th'], bd)].append({
                            'n': last['n'], 'c': code, 'b': b, 'd': cur[-1], 'f': fmt(cur[-1]),
                            'd0': cur[0], 'bd': bd, 'bf': fmt(bd), 't': last['t'], 'th': last['th'], 'pure': 0})
                cur = [d] if d else []
    bd_by_th = collections.defaultdict(list)
    for (th, bd), arr in segs.items():
        arr.sort(key=lambda s: (-s['b'], tmin(s['t']), s['d0'], s['c']))
        bd_by_th[th].append(bd)
    for th in bd_by_th:
        bd_by_th[th].sort()
    out = {}
    for day in days:
        d = day['d']
        for c in day['cards']:
            bds = bd_by_th.get(c['th']) or []
            lo, hi, pos = 0, len(bds) - 1, -1
            while lo <= hi:
                mid = (lo + hi) // 2
                if bds[mid] <= d:
                    pos = mid
                    lo = mid + 1
                else:
                    hi = mid - 1
            if pos < 0:
                out[(d, c['th'])] = None
            else:
                arr = segs[(c['th'], bds[pos])]
                p = dict(arr[0])
                p['others'] = [{'n': x['n'], 'c': x['c'], 'b': x['b'], 'f': x['f']} for x in arr[1:]]
                out[(d, c['th'])] = p
    return out


def build_xl_card(D, K, prev_d, prev2_d, today, fix, cy_days, cy_stat):
    """按 12-28 全量题材卡口径生成当日识股寻龙卡片（含仅 1 只涨停的题材）。"""
    ZT = (D.get('dayZT') or {}).get(today) or {}
    ZB = (D.get('dayZB') or {}).get(today) or {}
    TA = (D.get('themeAt') or {}).get(today) or {}
    ST_TH = D.get('stockTheme') or {}
    NM = D.get('nameMap') or {}
    NAME2CODE = {}
    for c, n in NM.items():
        NAME2CODE.setdefault(n, c)

    def kcalc(c, d):
        bars = K.get(c) or {}
        if d == today:
            return kret(bars.get(today), bars.get(prev_d))
        if d == prev_d:
            return kret(bars.get(prev_d), bars.get(prev2_d))
        return None

    agg = collections.defaultdict(lambda: {'sealed': [], 'zbl': []})
    for code, rec in ZT.items():
        nm, tm, _, b, th = rec[0], rec[1] or '', '', int(rec[3] or 1), rec[4] or '未归类'
        th = tn(fix.get(code) or TA.get(code) or ST_TH.get(code) or th)
        kk = kcalc(code, today)
        ko, kh, kl, kc = kk if kk else (None, None, None, None)
        agg[th]['sealed'].append({'c': code, 'n': nm, 'b': b, 'op': ko, 'cl': kc, 't': tm,
                                  'sh': '赚钱' if b >= 2 else '', 'zb': 0,
                                  'yz': 1 if UPMAP.get(code, {}).get('sh') == '一字' else 0,
                                  'ko': ko, 'kh': kh, 'kl': kl, 'kc': kc,
                                  'yop': None, 'ycl': None, 'weak': 0})
    for nm, rec in ZB.items():
        code = NAME2CODE.get(nm)
        if not code:
            continue
        th = fix.get(code) or TA.get(code) or ST_TH.get(code)
        if not th or tn(th) not in agg:
            continue
        th = tn(th)
        kk = kcalc(code, today)
        ko, kh, kl, kc = kk if kk else (None, None, None, None)
        agg[th]['zbl'].append({'c': code, 'n': nm, 'b': 1, 'op': ko, 'cl': rec[2], 't': rec[1] or '',
                               'sh': '炸板', 'zb': 1, 'ko': ko, 'kh': kh, 'kl': kl, 'kc': kc,
                               'yop': None, 'ycl': None, 'weak': 0})

    DAYS_ASC = sorted(cy_days, key=lambda x: x['d'])
    DATES = [x['d'] for x in DAYS_ASC]
    IDX = {d: i for i, d in enumerate(DATES)}
    seq = collections.defaultdict(list)
    for day in DAYS_ASC:
        d = day['d']
        for c in day['cards']:
            for z in c['lst']:
                if z.get('zb') or not z.get('c'):
                    continue
                if not any(x[0] == d for x in seq[z['c']]):
                    seq[z['c']].append((d, z.get('ko'), z.get('sh') or ''))
    SEG = {}
    for c, ss in seq.items():
        ss.sort(key=lambda x: x[0])
        cur = []
        for rec in ss + [(None,) * 3]:
            d = rec[0]
            if cur and d and IDX[d] == IDX[cur[-1][0]] + 1:
                cur.append(rec)
            else:
                if cur:
                    s = {'n': len(cur), 'd0': cur[0][0],
                         'pure': (len(cur) >= 2 and all(is_lim(x[1], '') or x[2] == '一字' for x in cur))}
                    for x in cur:
                        SEG[(c, x[0])] = s
                cur = [rec] if d else []

    def valid(z, d):
        s = SEG.get((z.get('c'), d))
        return not (s and s['pure'])

    YR = {}
    G3 = collections.defaultdict(list)
    for day in DAYS_ASC:
        d = day['d']
        for c in day['cards']:
            th = c['th']
            ym = c.get('yrMax') or 0
            if ym > YR.get(th, (0, []))[0]:
                YR[th] = (ym, c.get('yrTop') or [])
            elif ym == YR.get(th, (0, []))[0] and c.get('yrTop'):
                tops = YR[th][1] + [t for t in c['yrTop'] if t not in YR[th][1]]
                YR[th] = (ym, tops)
            hi = [z for z in c['lst'] if not z.get('zb') and z.get('b', 0) >= 3 and valid(z, d)]
            if hi:
                top = max(hi, key=lambda z: (z.get('b', 0), -tmin(z.get('t'))))
                G3[th].append({'d': d, 'f': day['f'], 'c': top.get('c'), 'n': top.get('n'),
                               'b': top.get('b'), 'd0': (SEG.get((top.get('c'), d)) or {}).get('d0', '')})
    G3D = {th: [x['d'] for x in v] for th, v in G3.items()}

    # 当日有效涨停股纳入「年空间」（前任 prev3 仍严格早于当日，不受影响）
    for th, grp in agg.items():
        for z in grp['sealed']:
            if not valid(z, today):
                continue
            b = z.get('b', 0)
            cur = YR.get(th, (0, []))
            item = {'n': z['n'], 'c': z['c'], 'b': b, 'f': fmt(today),
                    't': z.get('t') or '', 'sh': z.get('sh') or ''}
            if b > cur[0]:
                YR[th] = (b, [item])
            elif b == cur[0] and b > 0:
                tops = cur[1] + [t for t in cur[1] if t.get('c') != item['c']]
                if not any(t.get('c') == item['c'] for t in cur[1]):
                    tops.append(item)
                YR[th] = (b, tops)

    PREV_LEAD = {}
    if DAYS_ASC and DAYS_ASC[-1]['d'] == prev_d:
        PREV_LEAD = {c['th']: c['top'] for c in DAYS_ASC[-1]['cards']}

    cards = []
    for th, grp in agg.items():
        sealed = sorted(grp['sealed'], key=lambda z: (-z['b'], tmin(z['t'])))
        zbl = sorted(grp['zbl'], key=lambda z: tmin(z['t']))
        if not sealed:
            continue
        cnt = collections.Counter(z['b'] for z in sealed)
        bs = [[b, cnt[b]] for b in sorted(cnt, reverse=True)]
        maxb = max(cnt)
        tops = [z for z in sealed if z['b'] == maxb]
        top = min(tops, key=lambda z: (tmin(z.get('t')), 0 if z.get('sh') == '赚钱' else 1))
        yk = kcalc(top['c'], today)
        lk = kk[0] if (kk := kcalc(top['c'], today)) else top.get('ko')
        same_yop = yk[0] if yk else None
        ptop = PREV_LEAD.get(th)
        ptop_k = kcalc(ptop['c'], prev_d) if ptop else None
        ylead = ({'n': ptop['n'], 'c': ptop['c'], 'b': ptop.get('b'),
                  'op': (ptop_k[0] if ptop_k else None), 'f': DAYS_ASC[-1]['f']} if ptop else None)
        cmp_ = None
        if ylead and ylead['op'] is not None:
            cmp_ = {'kind': 'ylead', 'label': '昨题材龙头 %s 开' % ylead['n'], 'val': ylead['op'],
                    'name': ylead['n'], 'f': ylead['f'], 'b': ylead.get('b')}
        elif same_yop is not None:
            cmp_ = {'kind': 'self', 'label': '本股昨开', 'val': same_yop,
                    'name': top['n'], 'f': '', 'b': ''}
        weak = 0; cmp_kind = 'none'
        if cmp_ and lk is not None:
            both_lim = is_lim(lk, top['n']) and is_lim(cmp_['val'], cmp_.get('name'))
            cmp_kind = 'limit' if both_lim else 'normal'
            weak = 0 if both_lim else (1 if lk < cmp_['val'] else 0)
        lead_chg = round(lk - cmp_['val'], 2) if (cmp_ and lk is not None) else None
        card = {'th': th, 'n': len(sealed), 'zbN': len(zbl), 'bs': bs,
                'ladder': '-'.join(str(b) for b, _ in bs),
                'ladderFull': '/'.join('%d板%d家' % (b, n) for b, n in bs),
                'maxb': maxb, 'status': ('启动' if maxb <= 2 else '反复'), 'hasFirst': (1 in cnt),
                'top': {'c': top['c'], 'n': top['n'], 'b': maxb, 't': top.get('t') or '', 'sh': top.get('sh') or '',
                        'yz': top.get('yz', 0)},
                'yrMax': YR.get(th, (0, []))[0], 'yrTop': YR.get(th, (0, []))[1],
                'prev3': None, 'hasG3': 0,
                'lead': {'n': top['n'], 'c': top['c'], 'b': maxb, 'op': lk,
                         'cl': (kk[3] if kk else top.get('cl')),
                         'hi': (kk[1] if kk else None), 'lo': (kk[2] if kk else None),
                         'yop': same_yop, 'ylead': ylead},
                'cmp': cmp_, 'cmpKind': cmp_kind, 'weak': weak, 'leadChg': lead_chg,
                'weakSame': (1 if (same_yop is not None and lk is not None and lk < same_yop) else 0),
                'lst': sealed + zbl}
        for z in card['lst']:
            yk2 = kcalc(z['c'], prev_d)
            z['yop'] = yk2[0] if yk2 else None
            z['ycl'] = yk2[3] if yk2 else None
        pidx = bisect.bisect_left(G3D.get(th, []), today) - 1
        card['prev3'] = G3[th][pidx] if pidx >= 0 else None
        hi = [z for z in sealed if z['b'] >= 3 and valid(z, today)]
        card['hasG3'] = 1 if hi else 0
        cards.append(card)
    cards.sort(key=lambda c: (-c['maxb'], -c['n'], c['th']))
    return {'d': today, 'f': fmt(today), 'cards': cards}, YR, G3, G3D, SEG


def main():
    global ALL_DAYS, TCARDS_REF, COLORS
    ap = argparse.ArgumentParser()
    ap.add_argument('--data', default=os.path.join(BASE, 'data.json'))
    ap.add_argument('--force', action='store_true',
                    help='当日已存在时仍覆盖重建（主贴发布后升级同花顺兜底日用）')
    args = ap.parse_args()
    D = json.load(open(args.data, encoding='utf-8'))
    today = D.get('today')
    if not today:
        log('主数据无 today，退出'); return 0
    year = today[:4]
    shard_p, pref, shard = load_shard(year)
    ALL_DAYS = shard['days']
    COLORS = shard.get('colors') or {}
    TCARDS_REF = None
    if args.force and ALL_DAYS and ALL_DAYS[-1]['d'] == today:
        log('--force：移除当日切片 %s，按最新权威题材覆盖重建' % today)
        ALL_DAYS.pop()
    prev = ALL_DAYS[-1] if ALL_DAYS and ALL_DAYS[-1]['d'] < today else None
    if prev is None:
        log('市场监控已是 %s（>= %s），跳过' % (ALL_DAYS[-1]['d'] if ALL_DAYS else '-', today))
        return 0
    prev_d = prev['d']
    # 找前一交易日（按分片日期序列，避免跨周末/节假日）
    dates = [x['d'] for x in ALL_DAYS]
    prev_d = dates[-1]
    prev2_d = dates[-2] if len(dates) >= 2 else ''

    xl_p = os.path.join(BASE, 'shigu_xunlong.html')
    html = open(xl_p, encoding='utf-8').read()
    m = re.search(r'<script id="XLDATA" type="text/plain">(.*?)</script>', html, re.S)
    if not m:
        log('识股寻龙缺少 XLDATA，退出'); return 1
    cy = json.loads(zlib.decompress(base64.b64decode(m.group(1))).decode('utf-8'))
    cy_days = cy['days']
    if cy_days and cy_days[0]['d'] == today:
        if args.force:
            log('--force：移除识股寻龙当日卡片 %s，按最新权威题材覆盖重建' % today)
            cy_days.pop(0)
        else:
            log('识股寻龙已含 %s，跳过' % today)
            return 0

    ZT = (D.get('dayZT') or {}).get(today) or {}
    ZB = (D.get('dayZB') or {}).get(today) or {}
    TD = D.get('themeDetail') or {}
    TA = (D.get('themeAt') or {}).get(today) or {}
    NM = D.get('nameMap') or {}
    fix = read_theme_fix()
    codes = set(ZT) | set(ZB) | set(TA)
    for it in (D.get('lb') or {}).get(today, []):
        if len(it) >= 5:
            codes.add(str(it[3]))
    for t in TD.get(today, []):
        for z in (t.get('stocks') or []):
            codes.add(str(z.get('code')))
    for x in (({x['date']: x for x in D.get('stages') or []}).get(today) or {}).get('spaceFull', []):
        codes.add(str(x.get('code')))
    for x in (({x['date']: x for x in D.get('stages') or []}).get(today) or {}).get('suppressStocks', []):
        codes.add(str(x.get('code')))
    codes = sorted(c for c in codes if len(c) == 6 and c.isdigit())
    # 前一日个股（用于算 yop/ycl、连续两日换手涨停）
    for x in (prev.get('rows') or []):
        codes.append(str(x['c']))
    for o in (prev.get('lad') or {}).values():
        for x in (o.get('lst') or []):
            codes.append(str(x['c']))
    codes = sorted(set(c for c in codes if len(c) == 6 and c.isdigit()))
    want = {today, prev_d, prev2_d}
    log('抓当日K线 %s，共 %d 只，前收日 %s/%s（同花顺官方优先）' % (today, len(codes), prev_d, prev2_d))
    K = ths_kline_batch(codes, want) if THS_KEY else {}
    if len(K) < len(codes) * 0.5:
        # 同花顺未覆盖部分用新浪补齐
        miss = [c for c in codes if c not in K]
        with ThreadPoolExecutor(max_workers=16) as ex:
            futs = [ex.submit(fetch_kline, c, want) for c in miss]
            for f in as_completed(futs):
                c, mp = f.result()
                if mp:
                    K[c] = mp
    log('K线到手 %d 只（同花顺优先）' % len(K))
    if not K:
        log('K线抓取为空，退出'); return 1

    F = load_fear()
    day, _, _, _, ST = build_day(D, prev, K, prev_d, today, F, fix)
    day['ctch'] = build_ctch(day, D, K, prev_d, today, ST)
    log('监控日 %s：涨停 %d 跌停 %d 连板 %d 炸板 %d 题材卡 %d 领航股 %d'
        % (today, day['ztN'], day['dtN'], len(day['rows']), len(day['zbs']), len(day['tcards']), len(day['ctch'])))

    # 新题材补色
    for t in day['tcards'] + list((day.get('lad') or {}).keys()):
        nm = t['n'] if isinstance(t, dict) else t
        if nm and nm not in COLORS:
            COLORS[nm] = default_color(nm)
            shard.setdefault('ranks', {})[nm] = len(COLORS)
    shard['days'].append(day)
    shard['range'] = [shard.get('range', [None, None])[0], fmt(today)]

    # 识股寻龙当日卡片
    TCARDS_REF = day['tcards']
    xl_day, YR, G3, G3D, SEG = build_xl_card(D, K, prev_d, prev2_d, today, fix, cy_days, cy.get('stat') or {})
    xl_day['stage'] = day.get('stage') or ''  # v304：识股寻龙每日日期下显示当日市场阶段
    cy_days.insert(0, xl_day)

    # 统一重算「上一个断板龙头」，保证市场监控线路图 / 识股寻龙线路卡 / 个股弹窗同口径
    pb = compute_prev_break(cy_days)
    for x in cy_days:
        for c in x['cards']:
            c['prev3'] = pb.get((x['d'], c['th']))
    for x in shard['days']:
        for t in x.get('tcards') or []:
            t['prev3'] = pb.get((x['d'], t['n']))
    save_shard(shard_p, pref, shard)
    log('前任断板龙头统一重算：%d 条映射，同步 %d 天监控题材卡'
        % (sum(1 for v in pb.values() if v), len(shard['days'])))
    cy['stat'] = {'days': len(cy_days), 'cards': sum(len(x['cards']) for x in cy_days),
                  'themes': len({c['th'] for x in cy_days for c in x['cards']}),
                  'pureYizi': (cy.get('stat') or {}).get('pureYizi', 0),
                  'withPrev': sum(1 for x in cy_days for c in x['cards'] if c.get('prev3'))}
    log('识股寻龙 %s：%d 张题材卡（含单只涨停题材）' % (today, len(xl_day['cards'])))
    raw = json.dumps(cy, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    b64 = base64.b64encode(zlib.compress(raw, 9)).decode('ascii')
    html2 = re.sub(r'(<script id="XLDATA" type="text/plain">).*?(</script>)',
                   lambda mm: mm.group(1) + b64 + mm.group(2), html, count=1, flags=re.S)
    assert html2 != html and 'showThLine' in html2 and 'pngDeliver' in html2
    with open(xl_p, 'w', encoding='utf-8') as f:
        f.write(html2)

    # theme_leaders.js 的 2026 精确映射同步（p 段）
    tl_p = os.path.join(BASE, 'theme_leaders.js')
    if os.path.exists(tl_p):
        s = open(tl_p, encoding='utf-8').read()
        obj, _ = json.JSONDecoder().raw_decode(s.split('window.THEME_LEADERS=', 1)[1].lstrip().rstrip(';'))
        P = collections.defaultdict(dict)
        for x in cy_days:
            if not x['d'].startswith('2026'):
                continue
            for c in x['cards']:
                p = c.get('prev3')
                if p:
                    P[x['d']][c['th']] = [p.get('bd') or p['d'], p.get('d0', ''), p['c'], p['n'], p['b']]
        obj['p'] = dict(P)
        with open(tl_p, 'w', encoding='utf-8') as f:
            f.write('window.THEME_LEADERS=' + json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + ';')
        log('theme_leaders.js p 段更新：%d 天 / %d 条' % (len(P), sum(len(v) for v in P.values())))

    # 递增前端缓存版本，避免浏览器命中旧快照
    ip = os.path.join(BASE, 'index.html')
    if os.path.exists(ip):
        s = open(ip, encoding='utf-8').read()
        s2 = re.sub(r"window\.__MON_V\|\|'(\d+)'",
                    lambda mm: "window.__MON_V||'%d'" % (int(mm.group(1)) + 1), s, count=1)
        s2 = re.sub(r'shigu_xunlong\.html\?v=(\d+)',
                    lambda mm: 'shigu_xunlong.html?v=%d' % (int(mm.group(1)) + 1), s2)
        if s2 != s:
            with open(ip, 'w', encoding='utf-8') as f:
                f.write(s2)
            log('index.html 缓存版本已递增')
    log('完成')
    return 0


if __name__ == '__main__':
    sys.exit(main())
