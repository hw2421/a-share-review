#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
超预期个股判定（v291）
数据源：monitor_data_2026.js（与全站同源，由 unify_all.py 每日统一编排调用）

两条硬门槛：
  1) 只统计 2 板及以上连板（首板不计）
  2) 所属题材前一日必须有题材效应（前一日复盘题材卡片存在且涨停 ≥2 只；剔除无题材效应的纯形态连板）
另剔除一字加速（买不进，预期差已打满）。

判定维度（可叠加，逐条给出数据依据）：
  卡位 > 弱转强 > 提前封板 > 分歧回封 > 高开晋级
"""
import json, os, re, sys

BASE = os.path.dirname(os.path.abspath(__file__))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(BASE, 'monitor_data_2026.js')
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(BASE, 'expect_data.js')


def lim(code):
    return 20 if str(code).startswith(('300', '301', '688', '689')) else 10


def is_zt(r):
    if not r:
        return False
    if r.get('sh') == '炸板' or r.get('zb', 0) > 0:
        return False
    c = r.get('cl')
    return c is not None and c >= lim(r.get('c')) - 0.6


def tmin(t):
    m = re.match(r'^\s*(\d{1,2})[:：](\d{2})', str(t or ''))
    return int(m.group(1)) * 60 + int(m.group(2)) if m else None


def tm(t):
    return str(t or '').strip() or '—'


def pct(v):
    if v is None:
        return '—'
    return ('+' if v > 0 else '') + f'{float(v):.2f}%'


def fmt_md(d):
    return f'{int(d[4:6])}月{int(d[6:8])}日'


def load_mon():
    s = open(SRC, encoding='utf-8').read().splitlines()[1]
    return json.loads(s[s.index('{'):].rstrip().rstrip(';'))


def collect(day):
    """把 rows / zbs / lad.lst 合并成 bycode 与 byteh"""
    bycode, byteh = {}, {}
    def add(r, th=None):
        if not r or not r.get('c'):
            return
        r = dict(r)
        t = r.get('th') or th or '未归类'
        r['th'] = t
        old = bycode.get(r['c'])
        if not old or (is_zt(r) and not is_zt(old)) or (int(r.get('b') or 0) > int(old.get('b') or 0)):
            bycode[r['c']] = r
        byteh.setdefault(t, []).append(r)
    for r in day.get('rows', []):
        add(r)
    for r in day.get('zbs', []):
        add(r)
    for th, o in (day.get('lad') or {}).items():
        for r in (o.get('lst') or []):
            add(r, th)
    return bycode, byteh


def top_of(byteh, th):
    # v306：一字板不能是龙头，卡位参照的「昨日题材龙头」同样排除一字
    arr = [r for r in byteh.get(th, []) if is_zt(r) and r.get('sh') != '一字']
    return sorted(arr, key=lambda x: (-int(x.get('b') or 0), tmin(x.get('t')) or 9999))[0] if arr else None


def theme_effect(prev_day, th):
    """前一日该题材是否有题材效应：复盘题材卡片存在，且当日涨停 ≥2 只（兼容「A+B」复合题材名）"""
    if not prev_day or not th or th == '未归类':
        return None, 0
    card = None
    for t in prev_day.get('tcards', []):
        names = [x.strip() for x in str(t.get('n') or '').split('+') if x.strip()]
        if th in names or any(th in nm or nm in th for nm in names):
            card = t
            break
    if not card:
        return None, 0
    ladzt = len([r for r in ((prev_day.get('lad') or {}).get(th, {}).get('lst') or []) if is_zt(r)])
    cnt = max(int(card.get('cnt') or 0), ladzt)
    return (card if cnt >= 2 else None), cnt


def anchor_of(day, th):
    for t in day.get('tcards', []):
        if t.get('n') == th:
            a = t.get('prev3') or t.get('prevTop')
            if a:
                return f"{a.get('n')}（{a.get('b')}板，{fmt_md(a.get('bd') or a.get('d') or '')}断板）"
    return ''


def build_day(DAYS, IDX, i):
    day = DAYS[i]
    bycode, byteh = IDX[i]
    prev_day = DAYS[i - 1] if i > 0 else None
    p_bycode, p_byteh = IDX[i - 1] if i > 0 else ({}, {})
    out = []

    # 候选：当日最终封板、非一字、且 2 板及以上（首板不计）
    cands = {}
    for r in day.get('rows', []) + [x for o in (day.get('lad') or {}).values() for x in (o.get('lst') or [])]:
        if not r or not r.get('c'):
            continue
        if r.get('sh') == '一字' or not is_zt(r):
            continue
        if int(r.get('b') or 0) < 2:
            continue
        cands[r['c']] = r

    for code, r in cands.items():
        th = r.get('th') or '未归类'
        b = int(r.get('b') or 0)
        prev = p_bycode.get(code)
        p_card, p_cnt = theme_effect(prev_day, th)
        if not p_card:
            continue  # 硬门槛②：昨日无题材效应的纯形态连板不统计
        p_top = top_of(p_byteh, th)
        c_cnt = len([x for x in byteh.get(th, []) if is_zt(x)])
        anchor = anchor_of(day, th)
        anchor_txt = f'；题材锚点 {anchor}' if anchor else ''
        tags, facts, scores = [], [], []

        # A. 卡位 / 该弱不弱
        if p_top and int(p_top.get('b') or 0) >= 2 and p_top['c'] != code and b < int(p_top['b']):
            cur_top = bycode.get(p_top['c'])
            weak, reason = False, ''
            if cur_top and not is_zt(cur_top):
                weak = True
                reason = (f"昨日题材龙头 {p_top['n']}（{p_top['b']}板）今日 "
                          + (f"开盘{pct(cur_top.get('op'))}后炸板收{pct(cur_top.get('cl'))}"
                             if cur_top.get('zb') or cur_top.get('sh') == '炸板'
                             else f"未能封板（收{pct(cur_top.get('cl'))}）"))
            elif (cur_top and cur_top.get('op') is not None and p_top.get('op') is not None
                  and cur_top['op'] - p_top['op'] <= -3):
                weak = True
                reason = (f"昨日题材龙头 {p_top['n']}（{p_top['b']}板）今日开盘{pct(cur_top['op'])}，"
                          f"较昨日{pct(p_top['op'])}明显走弱")
            if weak:
                tags.append('卡位')
                scores.append(100)
                facts.append(('一致预期', f"{reason}，按惯例同题材后排今日应跟随分歧退潮；昨日「{th}」有 {p_cnt} 只涨停{anchor_txt}"))
                facts.append(('实际表现', f"{r['n']} {b}板 开盘{pct(r.get('op'))}，{tm(r.get('t'))} {r.get('sh','换手')}封板，收{pct(r.get('cl'))}"))
                facts.append(('预期差', f"龙头分歧时该股不跌反封，是同题材更强低位接力（卡位），当日「{th}」共 {c_cnt} 只涨停"))

        # B. 弱转强（开盘对比前一日自身）
        if prev:
            pop, rop = prev.get('op'), r.get('op')
            prev_weak = (prev.get('zb', 0) > 0 or prev.get('sh') == '炸板'
                         or (pop is not None and pop < 3) or (prev.get('cl') is not None and prev.get('cl') < 5))
            if prev_weak and pop is not None and rop is not None and rop - pop >= 3:
                tags.append('弱转强')
                scores.append(80)
                p_desc = ('炸板收' + pct(prev.get('cl')) if prev.get('zb') or prev.get('sh') == '炸板' else '开盘' + pct(pop))
                facts.append(('自身对比', f"昨日{p_desc} → 今日开盘{pct(rop)}，抬升 {rop-pop:.2f} 个点，{tm(r.get('t'))} 封 {b} 板"))
        elif r.get('op') is not None and r['op'] >= 4:
            tags.append('高开晋级')
            scores.append(45)
            facts.append(('预期差', f"昨日未进入连板梯队名单，今日直接高开{pct(r['op'])}、{tm(r.get('t'))} {r.get('sh','换手')}封 {b} 板，接力强度高于常规预期"))
            facts.append(('一致预期', '首板次日通常按平开或小幅高开观察承接，能直接高开抢筹并封板属于资金主动加强'))

        # C. 提前封板
        if prev and is_zt(prev) and b == int(prev.get('b') or 0) + 1:
            t1, t2 = tmin(r.get('t')), tmin(prev.get('t'))
            if t1 is not None and t2 is not None and t2 - t1 >= 15:
                tags.append('提前封板')
                scores.append(60)
                facts.append(('封板时间', f"昨日 {tm(prev.get('t'))} 封 {prev['b']} 板 → 今日 {tm(r['t'])} 封 {b} 板，提前 {t2-t1} 分钟"))

        # D. 分歧回封
        if r.get('zb', 0) > 0 and is_zt(r):
            tags.append('分歧回封')
            scores.append(55)
            facts.append(('盘中强度', f"盘中炸板后回封，收{pct(r.get('cl'))}，分歧转一致"))
        elif prev and (prev.get('zb', 0) > 0 or prev.get('sh') == '炸板') and b >= 2:
            tags.append('昨日炸板今晋级')
            scores.append(65)
            facts.append(('自身对比', f"昨日炸板收{pct(prev.get('cl'))} → 今日 {b} 板封住（{tm(r.get('t'))}），弱转强晋级"))

        if not tags:
            continue

        nxt = IDX[i + 1][0].get(code) if i + 1 < len(DAYS) else None
        track = None
        if nxt and (nxt.get('nop') is not None or nxt.get('ncl') is not None):
            track = f"次日开{pct(nxt.get('nop'))} 收{pct(nxt.get('ncl'))}"

        uniq = list(dict.fromkeys(tags))
        score = max(scores) + min(len(uniq) - 1, 2) * 5
        facts.insert(0, ('题材效应', f"前一日「{th}」复盘题材卡片存在且涨停 {p_cnt} 只（{'赚钱效应' if p_card.get('earn') else p_card.get('st','有炒作')}），非纯形态连板"))
        out.append({
            'c': code, 'n': r['n'], 'th': th, 'b': b, 't': tm(r.get('t')),
            'op': r.get('op'), 'cl': r.get('cl'), 'sh': r.get('sh', ''),
            'tags': uniq, 'score': score, 'facts': facts,
            'anchor': anchor, 'track': track,
            'day': day['d'], 'f': day['f'],
        })

    out.sort(key=lambda x: (-x['score'], -x['b'], x['t']))
    return out[:6]


def main():
    MON = load_mon()
    DAYS = MON['days']
    IDX = [collect(d) for d in DAYS]
    DATA = {}
    for i in range(len(DAYS)):
        arr = build_day(DAYS, IDX, i)
        if arr:
            DATA[DAYS[i]['d']] = arr
    last_day = str(DAYS[-1].get('d') or '') if DAYS else ''
    meta = {'day': last_day, 'days': len(DATA), 'total': sum(len(v) for v in DATA.values())}
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write('window.EXPECT_DATA=' + json.dumps(DATA, ensure_ascii=False, separators=(',', ':')) + ';\n')
        f.write('window.EXPECT_META=' + json.dumps(meta, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print(f'[expect] 完成：{len(DATA)} 天 / {meta["total"]} 条（基准 {last_day}） -> {os.path.basename(OUT)}')
    for d in list(DATA.keys())[-3:]:
        print(' ', d, [(x['n'], x['b'], '/'.join(x['tags'])) for x in DATA[d]])


if __name__ == '__main__':
    main()
