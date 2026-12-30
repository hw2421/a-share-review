# -*- coding: utf-8 -*-
"""每日全量重建「机会复盘」模块数据（CI 自动调用，幂等）。

口径（用户最终版）：
  锚点 = 同题材（含关键词扩散）近 40 个交易日最高连板 >=3 板的龙头；
  候选 = T 日该题材里新走出 1板/2板（T+1 若涨停即 2板/3板，含与 3 板锚齐平）的后来者；
  入选（市场替我选）= T+1 日真涨停，或符合条件但 T+1 炸板；
  剔除 = 一字加速（形态「一字」/ 涨停开盘全天封死买不进）；
  展示 = 机会日涨停形态（站点六分类）+ 当日开收盘涨跌幅 + 当日板块涨停个数 + 题材梯队（点击可看梯队）。

数据源全部为仓库内 CI 每日更新的产物：
  - monitor_data_2026.js: D.lad[题材].lst（含 c/n/b/t/sh/op/cl/zb/nop/ncl/role）、D.tcards
  - data.json: shapeAll / dayZT / dates
  - klines/klines_*.json: 不复权日K（仅对候选股补算最新日期的涨停形态，与 build_merged._up_shape 同口径）
"""
import collections
import datetime
import glob
import json
import os
import re
import sys

BASE = os.path.dirname(os.path.abspath(__file__))


def log(msg):
    print('[chance_review %s] %s' % (datetime.datetime.now().strftime('%H:%M:%S'), msg), flush=True)


def load_monitor():
    p = os.path.join(BASE, 'monitor_data_2026.js')
    s = open(p, encoding='utf-8').read()
    key = "window.MONITOR_YEAR['2026']="
    i = s.find(key)
    if i < 0:
        raise RuntimeError('monitor_data_2026.js 缺少 2026 数据')
    obj, _ = json.JSONDecoder().raw_decode(s, i + len(key))
    return obj['days']


def toks(th):
    return set(t.strip() for t in re.split(r'[+／/、·]', str(th or '').replace('机器入', '机器人')) if t.strip())


def norm(th):
    return ''.join(sorted(toks(th)))


def md(d):
    return '%d月%d日' % (int(d[4:6]), int(d[6:8]))


def lim_of(code, name=''):
    if 'ST' in str(name or '').upper():
        return 4.8
    if str(code).startswith(('300', '301', '688', '689')):
        return 19
    if str(code).startswith(('43', '83', '87', '92')):
        return 29
    return 9.7


def tmin(t):
    if not t or ':' not in str(t):
        return None
    a, b = str(t).split(':')
    try:
        return int(a) * 60 + int(b)
    except ValueError:
        return None


def up_shape_from_bars(b, pv, lim):
    """与 build_merged._up_shape 同口径六分类（不复权日K [d,o,c,l,h,v]）。"""
    if not b or not pv:
        return ''
    up_lim = round(pv * (1 + lim), 2)
    dn_lim = round(pv * (1 - lim), 2)
    if b[2] < up_lim - .011:
        return ''
    amp = (b[4] - b[3]) / pv * 100
    has_gap = b[3] > pv - .004
    if b[1] <= dn_lim + .011:
        return '地天'
    if b[1] >= up_lim - .011 and b[3] >= up_lim - .011:
        return '一字'
    if has_gap:
        return '赚钱'
    if amp < 8 and b[1] < pv:
        return '低开'
    if amp < 8:
        return '普通'
    if amp > 12:
        return '长腿'
    return '普通'


def load_kline_shape_map(need):
    """need = {code: set(日期)}，按分片流式读取，只留候选股所需日期，返回 {(code,d): shape}。
    本地 K 线缺失的最新日期，再用同花顺官方批量历史日K（不复权）兜底补算。"""
    if not need:
        return {}
    wanted = set().union(*need.values())
    bars = {}
    for fp in sorted(glob.glob(os.path.join(BASE, 'klines', 'klines_*.json'))):
        obj = json.load(open(fp, encoding='utf-8'))
        for c, want in need.items():
            arr = obj.get(c)
            if not arr or len(arr) < 2:
                continue
            dmap = {r[0]: k for k, r in enumerate(arr)}
            for d in want:
                k = dmap.get(d)
                if k is None or k < 1:
                    continue
                pv = arr[k - 1][2]
                if pv:
                    bars[(c, d)] = up_shape_from_bars(arr[k], pv, lim_of(c))
        del obj
    miss = {(c, d) for c, want in need.items() for d in want if (c, d) not in bars}
    if miss:
        bars.update(ths_shape_map(miss))
    log('K线补算涨停形态：%d 只候选股 / %d 天 / 补齐 %d 条（待补 %d 条）' % (
        len(need), len(wanted), len(bars), len(miss)))
    return bars


def ths_shape_map(miss):
    """同花顺官方 prices/historical-batch 兜底（不复权、价格单位为分→元），失败静默。"""
    key = os.environ.get('THS_API_KEY', '')
    if not key or not miss:
        return {}
    try:
        import datetime as _dt
        import requests
        TZ8 = _dt.timezone(_dt.timedelta(hours=8))
        base = 'https://fuyao.aicubes.cn/'
        def ms(d):
            return int(_dt.datetime.strptime(str(d), '%Y%m%d').replace(tzinfo=TZ8).timestamp() * 1000)
        codes = sorted({c for c, d in miss})
        ds = sorted({d for c, d in miss})
        d0 = (_dt.datetime.strptime(ds[0], '%Y%m%d') - _dt.timedelta(days=12)).strftime('%Y%m%d')
        start, end = ms(d0), ms(ds[-1]) + 86399999
        out = {}
        for i in range(0, len(codes), 10):
            g = codes[i:i + 10]
            thsc = ','.join(c + ('.SH' if c[0] == '6' else ('.BJ' if c[0] in '48' else '.SZ')) for c in g)
            r = requests.get(base + 'prices/historical-batch',
                             params={'thscodes': thsc, 'interval': '1d', 'start': start, 'end': end, 'adjust': 'none'},
                             headers={'X-api-key': key}, timeout=25)
            if r.status_code != 200 or (r.json() or {}).get('code') != 0:
                continue
            data = (r.json() or {}).get('data') or {}
            for item in (data.get('item') or []):
                c = str(item.get('thscode') or '').split('.')[0]
                seq = []
                for b in (item.get('item') or []):
                    d = _dt.datetime.fromtimestamp(b['date_ms'] / 1000, TZ8).strftime('%Y%m%d')
                    try:
                        seq.append([d] + [float(b[k]) / 100 for k in
                                    ('open_price', 'close_price', 'low_price', 'high_price')])
                    except Exception:
                        pass
                seq.sort(key=lambda x: x[0])
                pos = {r[0]: k for k, r in enumerate(seq)}
                for cc, dd in miss:
                    if cc != c or dd not in pos or pos[dd] < 1:
                        continue
                    pv = seq[pos[dd] - 1][2]
                    if pv:
                        out[(c, dd)] = up_shape_from_bars(seq[pos[dd]], pv, lim_of(c))
        return out
    except Exception as e:
        log('同花顺形态兜底跳过：%s' % str(e)[:100])
        return {}


def main():
    days = load_monitor()
    R = json.load(open(os.path.join(BASE, 'data.json'), encoding='utf-8'))
    shape_all = R.get('shapeAll', {})
    day_zt = R.get('dayZT', {})
    N = len(days)
    DATES = [d['d'] for d in days]

    BY, TH = [], []
    for D in days:
        m, tm = {}, {}
        for th, blk in (D.get('lad') or {}).items():
            for x in (blk.get('lst') or []):
                c = x.get('c')
                if not c:
                    continue
                if c not in m or (not x.get('zb') and m[c].get('zb')) or x.get('b', 0) > m[c].get('b', 0):
                    m[c] = x
                tm[c] = th
        BY.append(m)
        TH.append(tm)

    def peak_before(code, j):
        b, first, k = 0, j, j
        while k >= 0 and code in BY[k] and not BY[k][code].get('zb'):
            b = max(b, BY[k][code].get('b', 0))
            first = k
            k -= 1
        return b, first

    def break_after(code, j):
        k = j + 1
        while k < N and code in BY[k] and not BY[k][code].get('zb'):
            k += 1
        return DATES[k] if k < N else None

    ANCHOR = {}
    for i, D in enumerate(days):
        for th in (D.get('lad') or {}):
            tk = toks(th)
            best = None
            for j in range(max(0, i - 40), i):
                for cc, blk in (days[j].get('lad') or {}).items():
                    if not (toks(cc) & tk):
                        continue
                    for x in (blk.get('lst') or []):
                        if x.get('zb') or x.get('b', 0) < 3:
                            continue
                        b, first = peak_before(x['c'], j)
                        score = b * 1000 - j
                        if best is None or score > best['score']:
                            best = dict(score=score, code=x['c'], name=x.get('n', ''), b=b,
                                        d=DATES[first], breakD=break_after(x['c'], j),
                                        age=i - j, same=norm(cc) == norm(th))
            ANCHOR[(i, th)] = best

    # 第一遍：收集全部候选事件（尚未剔除一字，先按需补算形态）
    raw = []
    need = collections.defaultdict(set)
    for i, D in enumerate(days):
        if i >= N - 1:
            break
        d, d1 = DATES[i], DATES[i + 1]
        lad1 = days[i + 1].get('lad') or {}
        for th, blk in (D.get('lad') or {}).items():
            a = ANCHOR.get((i, th))
            if not a or a['b'] < 3:
                continue
            for x in (blk.get('lst') or []):
                if x.get('zb') or x['c'] == a['code']:
                    continue
                b0 = x.get('b', 0)
                if b0 not in (1, 2) or b0 + 1 > a['b']:
                    continue
                y = BY[i + 1].get(x['c'])
                if not y:
                    continue
                zb = 1 if y.get('zb') else 0
                s = (shape_all.get(d1) or {}).get(x['c']) or ''
                if not s:
                    zt = (day_zt.get(d1) or {}).get(x['c'])
                    if zt and len(zt) > 2:
                        s = zt[2] or ''
                if not s and not zb:
                    need[x['c']].add(d1)
                raw.append((i, d, d1, th, x, y, a, zb, s))
    kshape = load_kline_shape_map(need)

    def shape_of(d1, code, y, s):
        if s:
            return s
        return kshape.get((code, d1)) or (y.get('sh') if y.get('sh') in ('一字', '地天', '长腿', '低开', '赚钱', '普通') else '')

    def is_yizi(code, name, y, shape):
        if shape == '一字' or y.get('sh') == '一字':
            return True
        L = lim_of(code, name)
        op, cl = y.get('op'), y.get('cl')
        if op is not None and cl is not None and op >= L - 0.3 and cl >= L - 0.3 and not y.get('zb'):
            return True
        return False

    OUT = []
    byday = collections.defaultdict(list)
    for i, d, d1, th, x, y, a, zb, s in raw:
        sh = shape_of(d1, x['c'], y, s)
        if not zb and is_yizi(x['c'], x.get('n', ''), y, sh):
            continue   # 一字加速参与不了，剔除
        lad1 = days[i + 1].get('lad') or {}
        # 板块涨停数与梯队：优先取机会股次日所属题材（保证包含该股），否则取原题材
        tblk = lad1.get(TH[i + 1].get(x['c'], '')) or lad1.get(th)
        zt_cnt, tier = 0, ''
        if tblk:
            sealed = [z for z in (tblk.get('lst') or []) if not z.get('zb')]
            zt_cnt = len(sealed)
            bs = sorted({z.get('b', 1) for z in sealed}, reverse=True)
            tier = '-'.join(str(b) for b in bs)
        up = 0
        if not zb and y.get('ncl') is not None:
            up = 1 if y['ncl'] >= lim_of(x['c'], x.get('n', '')) - 0.3 else 0
        r = [d, th, x['c'], x.get('n', ''), b0 + 1,
             y.get('t', ''), '炸板' if zb else sh, zb,
             a['name'], a['b'], a['breakD'] or '',
             y.get('op'), y.get('cl'), zt_cnt, tier,
             y.get('nop'), y.get('ncl'), up, d1]
        byday[d].append(r)

    for d, rows in byday.items():
        seen = set()
        ded = []
        for r in sorted(rows, key=lambda z: (z[9] - z[4], -z[9], tmin(z[5]) or 9999)):
            if r[2] in seen:
                continue
            seen.add(r[2])
            ded.append(r)
        ded.sort(key=lambda z: (z[1], -z[4], tmin(z[5]) or 9999, z[3]))
        OUT.append(dict(d=d, ds=md(d), rows=ded))
    OUT.sort(key=lambda z: z['d'])
    total = sum(len(x['rows']) for x in OUT)
    obj = dict(days=OUT, total=total, today=DATES[-1])
    js = 'window.CHANCE_REVIEW=' + json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + ';\n'
    with open(os.path.join(BASE, 'chance_review.js'), 'w', encoding='utf-8') as f:
        f.write(js)
    log('完成：%d 个交易日 / %d 条机会复盘（已剔除一字加速）' % (len(OUT), total))
    return 0


if __name__ == '__main__':
    sys.exit(main())
