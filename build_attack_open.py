# -*- coding: utf-8 -*-
"""每日增量：为「资金攻击·个股明细」的开盘涨幅列补新交易日数据。

输入：
  data.json            —— 当日及历史涨停池 / 炸板池 / 梯队（CI 每日更新）
  klines/klines_*.json —— 各股日K（CI fill_today_kline.py 每日补当日 OHLC）
  attack_open.js       —— 已有数据（window.ATTACK_OPEN={code:{date:pct}}）
输出：
  attack_open.js       —— 只追加缺失的 (code, date)，不重写已有项；无新增时不落盘

口径：开盘涨幅 = 当日开盘价 / 前一交易日收盘价 − 1（%），即集合竞价涨幅。

数据源与防错（v281）：
  1) 最新交易日：腾讯行情 qt.gtimg.cn 批量取「昨收 p[4] / 今开 p[5]」，
     覆盖涨停池+炸板池全量，且校验接口日期等于目标日，避免本地稀疏 K 线错配；
  2) 历史日期：本地 klines（行格式 [date, open, close, low, high, vol]），
     必须校验前一行日期确为相邻交易日（日历差 1~4 天），否则跳过，
     防止把数周前的收盘价当成昨收（曾导致浙江东方 20261225 算出 -9.94%）。
"""
import json, glob, os, sys, datetime, requests

BASE = os.path.dirname(os.path.abspath(__file__))
OPEN_JS = os.path.join(BASE, 'attack_open.js')
DATA_JSON = os.path.join(BASE, 'data.json')


def load_existing():
    if not os.path.exists(OPEN_JS):
        return {}
    s = open(OPEN_JS, encoding='utf-8').read()
    i = s.index('=')
    return json.loads(s[i + 1:].strip().rstrip(';'))


def load_pairs():
    d = json.load(open(DATA_JSON, encoding='utf-8'))
    pairs = {}
    for src in ('dayZT', 'dayZB'):
        for dt, m in (d.get(src) or {}).items():
            for c in m:
                pairs.setdefault(c, set()).add(str(dt))
    for dt, themes in (d.get('ladderFull') or {}).items():
        for _, lst in themes.items():
            for x in lst:
                if isinstance(x, dict) and x.get('code'):
                    pairs.setdefault(x['code'], set()).add(str(dt))
    return pairs, str(d.get('today') or '')


def load_klines():
    K = {}
    for f in glob.glob(os.path.join(BASE, 'klines', 'klines_*.json')):
        try:
            part = json.load(open(f, encoding='utf-8'))
        except Exception as e:
            print('  skip', os.path.basename(f), e)
            continue
        for c, v in part.items():
            if v:
                K[c] = v
    return K


def fetch_today(codes, today):
    """腾讯批量行情：当日昨收/今开，权威覆盖涨停+炸板股。"""
    out = {}
    codes = sorted(codes)
    for i in range(0, len(codes), 50):
        batch = codes[i:i + 50]
        q = ','.join(('sh' if c[0] == '6' else 'sz') + c for c in batch)
        try:
            txt = requests.get('https://qt.gtimg.cn/q=' + q, timeout=20).content.decode('gbk', 'ignore')
        except Exception as e:
            print('  腾讯行情批次失败', i, e)
            continue
        for line in txt.splitlines():
            if '="' not in line:
                continue
            c = line.split('="')[0].split('_')[-1][2:]
            p = line.split('="')[1].split('~')
            if len(p) < 35 or c not in batch:
                continue
            if p[30][:8] != today:
                continue
            try:
                pc, op = float(p[4]), float(p[5])
                if pc <= 0 or op <= 0:
                    continue
                v = (op / pc - 1) * 100
                if -30 < v < 30:
                    out[c] = round(v, 2)
            except Exception:
                pass
    return out


def prev_trading_ok(prev_dt, dt):
    """校验 K 线前一行确为相邻交易日（日历差 1~4 天，覆盖周末与短假）。"""
    try:
        a = datetime.datetime.strptime(str(prev_dt), '%Y%m%d').date()
        b = datetime.datetime.strptime(str(dt), '%Y%m%d').date()
        return 1 <= (b - a).days <= 4
    except Exception:
        return False


def main():
    A = load_existing()
    pairs, today = load_pairs()
    K = load_klines()
    added = 0

    # 1) 最新交易日走腾讯昨收/今开（含全部炸板股，避免稀疏 K 线错配）
    today_codes = [c for c, ds in pairs.items() if today in ds]
    if today and today_codes:
        tq = fetch_today(today_codes, today)
        for c, v in tq.items():
            if A.get(c, {}).get(today) is None:
                A.setdefault(c, {})[today] = v
                added += 1
        print('腾讯当日', today, '取到', len(tq), '只 / 需补', len(today_codes), flush=True)

    # 2) 历史日期走本地 K 线，严格校验前一交易日
    for c, dates in pairs.items():
        k = K.get(c)
        if not k:
            continue
        idx = {b[0]: i for i, b in enumerate(k)}
        for dt in dates:
            if dt == today or dt in A.get(c, {}):
                continue
            i = idx.get(dt)
            if not i or i < 1:
                continue
            if not prev_trading_ok(k[i - 1][0], dt):
                continue
            pc = k[i - 1][2] if len(k[i - 1]) > 2 else None
            op = k[i][1]
            if not pc or not op:
                continue
            v = (op / pc - 1) * 100
            if -30 < v < 30:
                A.setdefault(c, {})[dt] = round(v, 2)
                added += 1
    print('pairs', sum(len(v) for v in pairs.values()), 'klines codes', len(K), 'added', added, flush=True)
    if not added:
        print('无新增，不重写 attack_open.js')
        return
    js = 'window.ATTACK_OPEN=' + json.dumps(A, separators=(',', ':'), ensure_ascii=False) + ';\n'
    open(OPEN_JS, 'w', encoding='utf-8').write(js)
    print('written', len(js) // 1024, 'KB', 'total', sum(len(v) for v in A.values()))


if __name__ == '__main__':
    main()
