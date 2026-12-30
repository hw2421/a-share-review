# -*- coding: utf-8 -*-
"""全模块统一数据编排与一致性校验（CI 每日唯一入口，幂等）。

背景（用户口径）：
  山顶洞人复盘所有模块必须共享同一套数据、同一交易日基准，不能出现
  「情绪用 12-30、主数据用 12-29、机会复盘用 12-28」的跨模块分裂。

本脚本做三件事：
  1) 按固定顺序重建全部模块数据产物（行情/题材唯一权威源为 ci_daily.py 产出的
     data.json；其余模块一律由它派生，禁止各自独立抓另一套口径）：
       build_attack_open → build_next_day → rebuild_today_allmarket
       → build_monitor_daily → build_chance_review → selfheal
  2) 逐个模块提取「最新数据日」与关键口径指标，与权威基准日 anchor=data.json.today 比对；
  3) 写出 unified_meta.js / .unified_meta.json，并把一致性结果并入 .ci_status.js，
     前端顶栏直接可见「全模块统一至 X月X日 / 数据不一致明细」。

用法：
  python unify_all.py             # 重建 + 校验 + 写统一元信息
  python unify_all.py --check-only # 只检测并写统一元信息（供盘后情绪工作流协同）
"""
import base64
import datetime
import json
import os
import re
import subprocess
import sys
import zlib

BASE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, BASE)

META_JSON = os.path.join(BASE, '.unified_meta.json')
META_JS = os.path.join(BASE, 'unified_meta.js')
STATUS_F = os.path.join(BASE, '.ci_daily_status.json')
STATUS_JS = os.path.join(BASE, '.ci_status.js')

STEPS = [
    ('当日开盘涨幅', 'build_attack_open.py', 600),
    ('次日涨跌与延续', 'build_next_day.py', 600),
    ('情绪温度分时', 'rebuild_today_allmarket.py', 900),
    ('市场监控/识股寻龙', 'build_monitor_daily.py', 1800),
    ('超预期判定', 'build_expect.py', 600),
    ('机会复盘', 'build_chance_review.py', 900),
    ('落后数据自愈', 'selfheal.py', 900),
]


def log(msg):
    print('[unify %s] %s' % (datetime.datetime.now().strftime('%H:%M:%S'), msg), flush=True)


def _load_js_obj(path, var):
    if not os.path.exists(path):
        return None
    s = open(path, encoding='utf-8').read()
    i = s.find(var)
    if i < 0:
        return None
    i = s.find('{', i)
    if i < 0:
        return None
    try:
        return json.JSONDecoder().raw_decode(s[i:])[0]
    except Exception:
        return None


def _max_date_in_map(obj):
    """从 {code:{date:[...]}} 结构中提取最新日期。"""
    best = ''
    if not isinstance(obj, dict):
        return best
    for v in obj.values():
        if isinstance(v, dict):
            for k in v:
                if len(str(k)) == 8 and str(k).isdigit() and str(k) > best:
                    best = str(k)
    return best


def _xl_latest():
    p = os.path.join(BASE, 'shigu_xunlong.html')
    if not os.path.exists(p):
        return ''
    s = open(p, encoding='utf-8').read()
    m = re.search(r'<script id="XLDATA" type="text/plain">(.*?)</script>', s, re.S)
    if not m:
        return ''
    try:
        d = json.loads(zlib.decompress(base64.b64decode(m.group(1))).decode('utf-8'))
        days = d.get('days') or []
        return str(days[0].get('d') or '') if days else ''
    except Exception:
        return ''


def _theme_leaders_latest():
    o = _load_js_obj(os.path.join(BASE, 'theme_leaders.js'), 'window.THEME_LEADERS=')
    if not o:
        return ''
    p = o.get('p') or {}
    return max([str(k) for k in p.keys() if len(str(k)) == 8]) if p else ''


def collect_modules(anchor):
    """返回各模块最新数据日、是否达标与口径说明。"""
    data = {}
    if os.path.exists(os.path.join(BASE, 'data.json')):
        try:
            data = json.load(open(os.path.join(BASE, 'data.json'), encoding='utf-8'))
        except Exception:
            data = {}

    fear = _load_js_obj(os.path.join(BASE, 'fear_data.js'), 'window.FEAR=') or {}
    mf = fear.get('mf') or {}
    fear_last = str((mf.get('meta') or {}).get('last') or '')
    ztpool = fear.get('ztpool') or {}
    fear_pool_last = max([str(k) for k in ztpool.keys()]) if ztpool else ''

    mon = _load_js_obj(os.path.join(BASE, 'monitor_data_2026.js'),
                       "window.MONITOR_YEAR['2026']=") or {}
    mon_days = mon.get('days') or []
    mon_last = str(mon_days[-1].get('d') or '') if mon_days else ''
    mon_day = mon_days[-1] if mon_days else {}

    exp_meta = _load_js_obj(os.path.join(BASE, 'expect_data.js'), 'window.EXPECT_META=') or {}
    exp_last = str(exp_meta.get('day') or '')

    cr = _load_js_obj(os.path.join(BASE, 'chance_review.js'), 'window.CHANCE_REVIEW=') or {}
    cr_last = str(cr.get('today') or '')

    nd = _load_js_obj(os.path.join(BASE, 'next_day.js'), 'window.NEXTDAY=') or {}
    nd_last = _max_date_in_map(nd)

    ao = _load_js_obj(os.path.join(BASE, 'attack_open.js'), 'window.ATTACK_OPEN=') or {}
    ao_last = _max_date_in_map(ao)

    xl_last = _xl_latest()
    tl_last = _theme_leaders_latest()

    modules = [
        dict(name='资金攻击·主数据', files=['data.json', 'data.js', 'version.js'],
             day=str(data.get('today') or ''), role='权威源'),
        dict(name='资金攻击·情绪分时', files=['fear_data.js', 'market_fear_data.json'],
             day=fear_last, poolDay=fear_pool_last,
             note='盘中为当日实时分时；ztpool 为沪深主板非ST独立口径'),
        dict(name='资金攻击·次日/开盘', files=['attack_open.js', 'next_day.js'],
             day=ao_last, resultDay=nd_last, note='次日结果按 T+1 结算，天然滞后一日'),
        dict(name='市场监控', files=['monitor_data_2026.js', 'theme_leaders.js', 'expect_data.js'],
             day=mon_last, secondary=tl_last, expectDay=exp_last),
        dict(name='识股寻龙', files=['shigu_xunlong.html'], day=xl_last),
        dict(name='机会复盘', files=['chance_review.js'], day=cr_last,
             note='按机会日统计，与全站基准对齐'),
    ]

    # 一致性判定：每个模块按其自身口径与权威基准日 anchor 对齐
    #   - 情绪分时：以 mf.meta.last 为准（ztpool 为沪深主板非ST独立口径，不作跨日硬门槛）
    #   - 次日/开盘：以当日开盘涨幅 attack_open.js 为准（次日结果映射天然滞后一日）
    #   - 其余模块：最新数据日与题材映射均须 >= anchor
    for m in modules:
        d = m.get('day') or ''
        m['ok'] = bool(anchor and d and d >= anchor)
        if m['ok'] and m.get('secondary') and m['secondary'] < anchor:
            m['ok'] = False
            m['note'] = '题材映射落后至 %s' % m['secondary']
        if m['ok'] and m.get('name') == '市场监控':
            if not m.get('expectDay'):
                m['ok'] = False
                m['note'] = '超预期判定缺失'
            elif m['expectDay'] < anchor:
                m['ok'] = False
                m['note'] = '超预期判定落后至 %s' % m['expectDay']

    metrics = dict(
        anchor=anchor,
        mainZT=len((data.get('dayZT') or {}).get(anchor) or {}),
        fearPoolZT=len(ztpool.get(anchor) or []),
        monitorZT=mon_day.get('zt'),
        monitorZTn=mon_day.get('ztN'),
        monitorDTn=mon_day.get('dtN'),
        themes=len((data.get('themeDetail') or {}).get(anchor) or []),
    )
    return modules, metrics


def write_meta(anchor, modules, metrics, steps, consistent):
    st = {}
    if os.path.exists(STATUS_F):
        try:
            st = json.load(open(STATUS_F, encoding='utf-8'))
        except Exception:
            pass
    meta = dict(
        anchor=anchor,
        consistent=consistent,
        generated=datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
        themeSrc=st.get('theme_src') or ('ztpool' if st.get('reason') == 'post_not_published_use_ztpool' else 'hunan'),
        ciCode=st.get('code') or '',
        steps=steps,
        metrics=metrics,
        modules=modules,
    )
    # 幂等：若基准日、各模块日期、一致性、来源与诊断码均未变化，不重写元信息，
    # 避免周末/重复班次产生只有时间戳变化的空提交。
    sig = dict(anchor=anchor, consistent=consistent, themeSrc=meta['themeSrc'],
               ciCode=meta['ciCode'],
               mods=[(m['name'], m.get('day'), m.get('poolDay'), m.get('secondary'), m['ok'])
                     for m in modules])
    if os.path.exists(META_JSON):
        try:
            old = json.load(open(META_JSON, encoding='utf-8'))
            old_sig = dict(anchor=old.get('anchor'), consistent=old.get('consistent'),
                           themeSrc=old.get('themeSrc'), ciCode=old.get('ciCode'),
                           mods=[(m['name'], m.get('day'), m.get('poolDay'),
                                  m.get('secondary'), m['ok']) for m in (old.get('modules') or [])])
            if old_sig == sig:
                log('统一元信息无变化，跳过重写（anchor=%s）' % anchor)
                return meta
        except Exception:
            pass
    with open(META_JSON, 'w', encoding='utf-8') as f:
        json.dump(meta, f, ensure_ascii=False, indent=1)
    with open(META_JS, 'w', encoding='utf-8') as f:
        f.write('window.UNIFIED_META=' + json.dumps(meta, ensure_ascii=False, separators=(',', ':')) + ';\n')

    # 并入诊断状态（不覆盖主错误码，仅附加统一性结论）
    st['unified'] = dict(consistent=consistent, anchor=anchor,
                         bad=[m['name'] + ':' + (m.get('day') or '空') for m in modules if not m['ok']])
    if os.path.exists(STATUS_JS):
        try:
            s = open(STATUS_JS, encoding='utf-8').read()
            slim = json.loads(s[s.find('{'):s.rfind('}') + 1])
            slim['unified'] = st['unified']
            with open(STATUS_JS, 'w', encoding='utf-8') as f:
                f.write('window.CI_STATUS=' + json.dumps(slim, ensure_ascii=False) + ';')
        except Exception:
            pass
    log('统一元信息：anchor=%s consistent=%s 模块=%d'
        % (anchor, consistent, len(modules)))
    for m in modules:
        log('  %-16s %s  %s %s'
            % (m['name'], m.get('day') or '空', '✓' if m['ok'] else '✗',
               ('| ' + m['note']) if m.get('note') else ''))
    return meta


def need_monitor_force():
    """湖南人主贴到达后，把同花顺池兜底生成的当日监控/识股寻龙整体覆盖为复盘口径。"""
    try:
        d = json.load(open(os.path.join(BASE, 'data.json'), encoding='utf-8'))
        today = str(d.get('today') or '')
        ts = (d.get('themeSource') or {}).get(today)
        if ts not in ('tgb', 'weibo', 'excel'):
            return False
        mon = _load_js_obj(os.path.join(BASE, 'monitor_data_2026.js'),
                           "window.MONITOR_YEAR['2026']=") or {}
        mdays = mon.get('days') or []
        if not mdays or str(mdays[-1].get('d')) != today:
            return False
        srcs = {str(c.get('src') or '') for c in (mdays[-1].get('tcards') or [])}
        if srcs and srcs <= {'ztpool', ''}:
            return True
    except Exception:
        pass
    try:
        old = json.load(open(META_JSON, encoding='utf-8'))
        st = json.load(open(STATUS_F, encoding='utf-8'))
        return old.get('themeSrc') == 'ztpool' and st.get('theme_src') != 'ztpool'
    except Exception:
        return False


def run_steps():
    steps = []
    force_mon = need_monitor_force()
    if force_mon:
        log('检测到湖南人复盘主贴已覆盖兜底题材，市场监控/识股寻龙将 --force 覆盖当日')
    for name, script, timeout in STEPS:
        p = os.path.join(BASE, script)
        if not os.path.exists(p):
            steps.append(dict(name=name, script=script, rc=-1, note='脚本不存在'))
            log('%s：脚本不存在，跳过' % name)
            continue
        argv = [sys.executable, p]
        if script == 'build_monitor_daily.py' and force_mon:
            argv.append('--force')
        t0 = datetime.datetime.now()
        try:
            r = subprocess.run(argv, cwd=BASE, capture_output=True,
                               text=True, timeout=timeout)
            rc = r.returncode
            out = ((r.stdout or '') + '\n' + (r.stderr or '')).strip().splitlines()
            tail = out[-1][:220] if out else ''
        except subprocess.TimeoutExpired:
            rc, tail = -9, '超时 %ds' % timeout
        except Exception as e:
            rc, tail = -1, str(e)[:200]
        sec = int((datetime.datetime.now() - t0).total_seconds())
        steps.append(dict(name=name, script=script, rc=rc, sec=sec, tail=tail))
        log('%s rc=%d %ds %s' % (name, rc, sec, tail))
    return steps


def main():
    check_only = '--check-only' in sys.argv
    steps = [] if check_only else run_steps()
    d = {}
    if os.path.exists(os.path.join(BASE, 'data.json')):
        d = json.load(open(os.path.join(BASE, 'data.json'), encoding='utf-8'))
    anchor = str(d.get('today') or '')
    modules, metrics = collect_modules(anchor)
    consistent = bool(anchor) and all(m['ok'] for m in modules)
    write_meta(anchor, modules, metrics, steps, consistent)
    return 0


if __name__ == '__main__':
    sys.exit(main())
