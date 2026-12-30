# -*- coding: utf-8 -*-
"""每日全量重建「机会复盘」模块数据（CI 自动调用，幂等）。

口径（v290 按机会日统计，用户最终版）：
  锚点 = 同题材（含关键词扩散）近 40 个交易日最高连板 >=3 板的龙头；
  机会日 T = 题材 A 已有 >=3 板锚后，新走出 1板/2板（含 T 日炸板）的后来者，
             即 T+1 若涨停就是 2板/3板（含与 3 板锚齐平）；
  入选 = 机会日满足条件的所有个股，**含机会日炸板**（符合条件但没封住也是复制行为）；
  剔除 = 机会日一字加速（买不进）；
  展示 = 机会日板数/首封/涨停形态（六分类，炸板标黄）+ 机会日板块涨停个数与题材梯队
         + 空间锚 + 跟踪日(T+1)开收盘涨跌幅 + 跟踪之后(T+2)开收盘涨跌幅；
  最新机会日 T=今日 也照常列出，尚未发生的跟踪日留空待次日自动补齐。

数据源（全部为仓库内 CI 每日更新的产物，与其余模块同源）：
  - monitor_data_2026.js: D.lad（涨停梯队）+ D.zbs（炸板池）合并为当日个股全景
  - data.json: shapeAll / dayZT / dayZB
  - klines/klines_*.json: 不复权日K（补算形态与开收盘涨跌幅）
  - 同花顺官方 prices/historical-batch（不复权）：本地 K 线缺最新日时兜底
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


def load_bars_map(need):
    """need={code:set(日期)} → {(code,d):(bar,prev_close)}；缺失项留给同花顺兜底。"""
    if not need:
        return {}, set()
    wanted = set().union(*need.values())
    bars = {}
    for fp in sorted(glob.glob(os.path.join(BASE, 'klines', 'klines_*.json'))):
        obj = json.load(open(fp, encoding='utf-8'))
        for c, ds in need.items():
            arr = obj.get(c)
            if not arr or len(arr) < 2:
                continue
            dmap = {r[0]: k for k, r in enumerate(arr)}
            for d in wanted & ds:
                k = dmap.get(d)
                if k is None or k < 1:
                    continue
                pv = arr[k - 1][2]
                if pv:
                    bars[(c, d)] = (arr[k], pv)
        del obj
    miss = {(c, d) for c, ds in need.items() for d in ds if (c, d) not in bars}
    # 线上无 klines 分片：先走新浪全期日K（覆盖全年），再用同花顺兜底新浪未覆盖的最新日
    if miss:
        got2 = sina_bars_map(miss)
        bars.update(got2)
        miss = {(c, d) for c, d in miss if (c, d) not in got2}
    if miss:
        got = ths_bars_map(miss)
        bars.update(got)
        miss = {(c, d) for c, d in miss if (c, d) not in got}
    return bars, miss


def ths_bars_map(miss):
    """同花顺官方 prices/historical-batch 兜底（不复权、价格单位为分→元），失败静默。"""
    key = os.environ.get('THS_API_KEY', '')
    if not key or not miss:
        return {}
    try:
        import requests
        TZ8 = datetime.timezone(datetime.timedelta(hours=8))

        def ms(d):
            return int(datetime.datetime.strptime(str(d), '%Y%m%d').replace(tzinfo=TZ8).timestamp() * 1000)

        codes = sorted({c for c, d in miss})
        ds = sorted({d for c, d in miss})
        # 只补最近 35 天窗口（新浪已覆盖更早日期），避免整年范围触发接口超限
        d0 = (datetime.datetime.strptime(ds[-1], '%Y%m%d') - datetime.timedelta(days=35)).strftime('%Y%m%d')
        start, end = ms(d0), ms(ds[-1]) + 86399999
        out = {}
        for i in range(0, len(codes), 10):
            g = codes[i:i + 10]
            thsc = ','.join(c + ('.SH' if c[0] == '6' else ('.BJ' if c[0] in '48' else '.SZ')) for c in g)
            r = requests.get('https://fuyao.aicubes.cn/prices/historical-batch',
                             params={'thscodes': thsc, 'interval': '1d', 'start': start, 'end': end, 'adjust': 'none'},
                             headers={'X-api-key': key}, timeout=25)
            if r.status_code != 200 or (r.json() or {}).get('code') != 0:
                continue
            data = (r.json() or {}).get('data') or {}
            for item in (data.get('item') or []):
                c = str(item.get('thscode') or '').split('.')[0]
                seq = []
                for b in (item.get('item') or []):
                    d = datetime.datetime.fromtimestamp(b['date_ms'] / 1000, TZ8).strftime('%Y%m%d')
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
                        out[(c, dd)] = (seq[pos[dd]], pv)
        return out
    except Exception as e:
        log('同花顺日K兜底跳过：%s' % str(e)[:100])
        return {}


def sina_bars_map(miss):
    """同花顺仍未覆盖的最近日期，用新浪 12 日日K兜底（并发 16 路），保证跟踪开收盘补齐。"""
    if not miss:
        return {}
    try:
        import requests
        from concurrent.futures import ThreadPoolExecutor, as_completed

        want = collections.defaultdict(set)
        for c, d in miss:
            want[c].add(d)
        codes = sorted(want)

        def one(c):
            pfx = 'sh' if c.startswith('6') else ('bj' if c[0] in '48' else 'sz')
            u = ('https://vip.stock.finance.sina.com.cn/quotes_service/api/json_v2.php/'
                 'CN_MarketData.getKLineData?symbol=%s%s&scale=240&ma=no&datalen=260' % (pfx, c))
            for a in range(2):
                try:
                    arr = requests.get(u, timeout=12).json()
                    if isinstance(arr, list) and arr:
                        seq = []
                        for b in arr:
                            d = str(b['day'])[:10].replace('-', '')
                            seq.append([d, float(b['open']), float(b['close']),
                                        float(b['low']), float(b['high'])])
                        seq.sort(key=lambda x: x[0])
                        out = {}
                        for k, r in enumerate(seq):
                            if k and r[0] in want[c]:
                                out[(c, r[0])] = (r, seq[k - 1][2])
                        return out
                except Exception:
                    pass
            return {}

        out = {}
        with ThreadPoolExecutor(max_workers=16) as ex:
            for f in as_completed([ex.submit(one, c) for c in codes]):
                out.update(f.result())
        log('新浪日K兜底补齐：%d 条' % len(out))
        return out
    except Exception as e:
        log('新浪日K兜底跳过：%s' % str(e)[:100])
        return {}


def chg_pair(rec, bar):
    """返回 (开盘涨跌幅, 收盘涨跌幅)；优先当日梯队/炸板池记录，缺失用日K补算。"""
    op, cl = (rec or {}).get('op'), (rec or {}).get('cl')
    if op is None and bar:
        b, pv = bar
        op = round((b[1] / pv - 1) * 100, 2)
    if cl is None and bar:
        b, pv = bar
        cl = round((b[2] / pv - 1) * 100, 2)
    return op, cl


def main():
    days = load_monitor()
    R = json.load(open(os.path.join(BASE, 'data.json'), encoding='utf-8'))
    shape_all = R.get('shapeAll', {})
    day_zt = R.get('dayZT', {})
    N = len(days)
    DATES = [d['d'] for d in days]

    # 1) 当日个股全景：lad（涨停梯队）+ zbs（炸板池）合并，题材与板数同口径
    BY, TH, LAD = [], [], []
    for i, D in enumerate(days):
        m, tm = {}, {}
        for th, blk in (D.get('lad') or {}).items():
            for x in (blk.get('lst') or []):
                c = x.get('c')
                if not c:
                    continue
                rec = dict(x)
                rec['th'] = th
                if c not in m or (not x.get('zb') and m[c].get('zb')) or x.get('b', 0) > m[c].get('b', 0):
                    m[c] = rec
                tm[c] = th
        for x in (D.get('zbs') or []):
            c = x.get('c')
            if not c:
                continue
            rec = dict(x)
            rec['th'] = x.get('th') or ''
            rec['zb'] = 1
            if c not in m or m[c].get('zb'):
                # 炸板池的目标板数按前一日有效连板 +1 统一推算（lad 中炸板 b 字段不可靠）
                prev_b = BY[i - 1].get(c, {}).get('vb', 0) if i else 0
                rec['b'] = prev_b + 1
                m[c] = rec
                tm[c] = rec['th']
        # 非炸板股的有效连板高度
        for c, rec in m.items():
            rec['vb'] = 0 if rec.get('zb') else max(rec.get('b', 0),
                                                 BY[i - 1].get(c, {}).get('vb', 0) + 1 if i else 1)
        BY.append(m)
        TH.append(tm)
        LAD.append(D.get('lad') or {})

    def peak_before(code, j):
        b, first, k = 0, j, j
        while k >= 0 and code in BY[k] and not BY[k][code].get('zb'):
            b = max(b, BY[k][code].get('vb', 0))
            first = k
            k -= 1
        return b, first

    def break_after(code, j):
        k = j + 1
        while k < N and code in BY[k] and not BY[k][code].get('zb'):
            k += 1
        return DATES[k] if k < N else None

    # 2) 空间锚：近 40 日同题材（token 扩散）>=3 板龙头，按「板高优先、日期近」排序保留前若干名。
    #    若候选股本身就是历史最高板龙头（如西安饮食曾在消费打出 6 板），自动顺延取次优锚，
    #    避免「自己不能复制自己」而漏掉老龙头断板后的 2 板再起。
    ANCHORS = {}
    for i in range(N):
        for th in set(list((days[i].get('lad') or {}).keys()) +
                      [x.get('th') for x in (days[i].get('zbs') or []) if x.get('th')]):
            tk = toks(th)
            bycode = {}
            for j in range(max(0, i - 40), i):
                for cc, rec in BY[j].items():
                    if not (toks(rec.get('th')) & tk) or rec.get('zb'):
                        continue
                    if rec.get('vb', 0) < 3:
                        continue
                    b, first = peak_before(cc, j)
                    score = b * 1000 - j
                    if cc not in bycode or score > bycode[cc]['score']:
                        bycode[cc] = dict(score=score, code=cc, name=rec.get('n', ''), b=b,
                                          d=DATES[first], breakD=break_after(cc, j),
                                          age=i - j, same=norm(rec.get('th')) == norm(th))
            ANCHORS[(i, th)] = sorted(bycode.values(), key=lambda z: -z['score'])[:8]

    # 3) 按机会日 T 收集全部候选（含最新一日、含机会日炸板、含 zbs）
    raw = []
    AUD = collections.Counter()
    need_bar = collections.defaultdict(set)
    for i in range(N):
        d = DATES[i]
        d1 = DATES[i + 1] if i + 1 < N else ''
        d2 = DATES[i + 2] if i + 2 < N else ''
        ths = set(list((days[i].get('lad') or {}).keys()) +
                  [x.get('th') for x in (days[i].get('zbs') or []) if x.get('th')])
        for th in ths:
            cands = ANCHORS.get((i, th)) or []
            if not cands or cands[0]['b'] < 3:
                continue
            for x in BY[i].values():
                if x.get('th') != th:
                    continue
                # 排除候选自身作为锚（顺延至该题材次优 >=3 板龙头）
                a = next((v for v in cands if v['code'] != x['c']), None)
                if not a or a['b'] < 3:
                    continue
                b0 = x.get('b', 0)
                if b0 not in (1, 2) or b0 + 1 > a['b']:
                    continue
                # 机会日炸板：只收冲击 2 板/3 板的复制行为，过滤首板即炸的噪音
                if x.get('zb') and b0 < 2:
                    continue
                if a['code'] != cands[0]['code']:
                    AUD['alt_anchor'] += 1
                if x.get('zb'):
                    AUD['t_zb'] += 1
                    lad_codes = {q.get('c') for q in ((LAD[i].get(th) or {}).get('lst') or [])}
                    if x['c'] not in lad_codes:
                        AUD['from_zbs'] += 1
                if i + 1 < N and x['c'] not in BY[i + 1]:
                    AUD['no_t1_lad'] += 1
                if i == N - 1:
                    AUD['latest_day'] += 1
                # 剔除机会日买不进的一字加速
                L = lim_of(x['c'], x.get('n', ''))
                if not x.get('zb') and (x.get('sh') == '一字' or
                                        (x.get('op') is not None and x.get('cl') is not None and
                                         x['op'] >= L - 0.3 and x['cl'] >= L - 0.3)):
                    continue
                y = BY[i + 1].get(x['c']) if i + 1 < N else None
                z = BY[i + 2].get(x['c']) if i + 2 < N else None
                s = x.get('sh') or (shape_all.get(d) or {}).get(x['c']) or ''
                if not s and not x.get('zb'):
                    zt = (day_zt.get(d) or {}).get(x['c'])
                    if zt and len(zt) > 2:
                        s = zt[2] or ''
                need_bar[x['c']].add(d)
                if d1:
                    need_bar[x['c']].add(d1)
                if d2:
                    need_bar[x['c']].add(d2)
                raw.append((i, d, d1, d2, th, x, y, z, a, s))

    bars, _ = load_bars_map(need_bar)
    log('候选 %d 条 / %d 只个股 / 日K补算 %d 条' % (len(raw), len(need_bar), len(bars)))

    OUT = []
    byday = collections.defaultdict(list)
    for i, d, d1, d2, th, x, y, z, a, s in raw:
        zb0 = 1 if x.get('zb') else 0
        zb1 = 1 if (y and y.get('zb')) else 0
        b1, p1 = bars.get((x['c'], d1), (None, None)) if d1 else (None, None)
        b2, p2 = bars.get((x['c'], d2), (None, None)) if d2 else (None, None)
        op1, cl1 = chg_pair(y, (b1, p1) if (b1 and p1) else None)
        op2, cl2 = chg_pair(z, (b2, p2) if (b2 and p2) else None)
        # 机会日板块涨停数与梯队：按机会日 T 统计（缺失才回退 T+1）
        tblk = LAD[i].get(x.get('th')) or LAD[i].get(th) or (LAD[i + 1].get(x.get('th')) if i + 1 < N else None)
        zt_cnt = 0
        tier = ''
        if tblk:
            sealed = [q for q in (tblk.get('lst') or []) if not q.get('zb')]
            zt_cnt = len(sealed)
            tier = '-'.join(str(v) for v in sorted({q.get('b', 1) for q in sealed}, reverse=True))
        old_tblk = ((LAD[i + 1].get(TH[i + 1].get(x['c'], '')) or LAD[i + 1].get(th))
                    if i + 1 < N else None)
        old_sealed = [q for q in ((old_tblk or {}).get('lst') or []) if not q.get('zb')]
        if (len(old_sealed), '-'.join(str(v) for v in sorted({q.get('b', 1) for q in old_sealed}, reverse=True))) != (zt_cnt, tier):
            AUD['board_day_fixed'] += 1
        up = 1 if (d1 and y and not zb1 and cl1 is not None and
                   cl1 >= lim_of(x['c'], x.get('n', '')) - 0.3) else 0
        r = [d, th, x['c'], x.get('n', ''), x.get('b', 1),
             x.get('t', ''), '炸板' if zb0 else (s or '普通'), zb0,
             a['name'], a['b'], a['breakD'] or '',
             op1, cl1, zt_cnt, tier,
             op2, cl2, up, d1]
        # v292：昨日机会 → 今日（验证日 T+1）实际是否符合（涨停或炸板均算符合，含炸板）
        fit1 = 1 if (d1 and y) else 0
        y_zb = 1 if (y and y.get('zb')) else 0
        y_b = int(y.get('vb') or y.get('b') or 0) if y else 0
        y_t = (y.get('t') or '') if y else ''
        y_sh = ('炸板' if y_zb else (y.get('sh') or '')) if y else ''
        r += [fit1, y_zb, y_b, y_t, y_sh]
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
    allrows = [r for D in OUT for r in D['rows']]
    t1_ok = sum(1 for r in allrows if r[11] is not None and r[12] is not None)
    t2_ok = sum(1 for r in allrows if r[15] is not None and r[16] is not None)
    log('完成：%d 个机会日 / %d 条机会复盘（含机会日炸板，已剔除一字加速）' % (len(OUT), total))
    log('修复统计：最新机会日=%d 机会日炸板=%d(炸板池独有=%d) 次优锚挽回=%d '
        'T+1无梯队仍入选=%d 板块梯队改按机会日=%d'
        % (AUD['latest_day'], AUD['t_zb'], AUD['from_zbs'], AUD['alt_anchor'],
           AUD['no_t1_lad'], AUD['board_day_fixed']))
    log('跟踪开收盘补齐：T+1 %d/%d 条，T+2 %d/%d 条（未来日留空待次日补齐）'
        % (t1_ok, total, t2_ok, total))
    fit_ok = sum(1 for r in allrows if r[19])
    fit_zb = sum(1 for r in allrows if r[19] and r[20])
    log('昨日机会→今日符合：%d 条（含今日炸板 %d 条）' % (fit_ok, fit_zb))
    return 0


if __name__ == '__main__':
    sys.exit(main())
