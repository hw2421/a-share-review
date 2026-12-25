# -*- coding: utf-8 -*-
"""每日增量：为「资金攻击·个股明细」的开盘涨幅列补新交易日数据。

输入：
  data.json            —— 当日及历史涨停池 / 炸板池 / 梯队（CI 每日更新）
  klines/klines_*.json —— 各股日K（CI fill_today_kline.py 每日补当日 OHLC）
  attack_open.js       —— 已有数据（window.ATTACK_OPEN={code:{date:pct}}）
输出：
  attack_open.js       —— 只追加缺失的 (code, date)，不重写已有项；无新增时不落盘

口径：开盘涨幅 = 当日开盘价 / 前一交易日收盘价 − 1（%），即集合竞价涨幅。
"""
import json, glob, os, sys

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
                pairs.setdefault(c, set()).add(dt)
    for dt, themes in (d.get('ladderFull') or {}).items():
        for _, lst in themes.items():
            for x in lst:
                if isinstance(x, dict) and x.get('code'):
                    pairs.setdefault(x['code'], set()).add(dt)
    return pairs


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


def main():
    A = load_existing()
    pairs = load_pairs()
    K = load_klines()
    added = 0
    for c, dates in pairs.items():
        k = K.get(c)
        if not k:
            continue
        idx = {b[0]: i for i, b in enumerate(k)}
        for dt in dates:
            if dt in A.get(c, {}):
                continue
            i = idx.get(dt)
            if not i:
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
