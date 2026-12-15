# -*- coding: utf-8 -*-
"""抓取全市场个股日K线（新浪 scale=240），计算 2026 全年每个交易日「收盘时点」跌幅超阈值家数
以及昨日涨停股当日收盘表现。用于把情绪温度数据从 ~105 天扩展为 2026 全年。

与 5 分钟口径一致性：新浪日K收盘价与 5 分钟最后一根 bar 收盘价完全一致（已验证），
故用相邻交易日日K收盘价算的涨跌幅 = 5 分钟口径收盘涨跌幅，计数可直接拼接。
"""
import json, requests, time, threading, os
from concurrent.futures import ThreadPoolExecutor, as_completed
from collections import defaultdict

BASE = os.path.dirname(os.path.abspath(__file__))
kc = json.load(open(os.path.join(BASE, '.stock_kline_cache.json'), encoding='utf-8'))
CODES = sorted([c for c in kc.keys() if len(c) == 6 and c.isdigit()])
print('待抓股票数:', len(CODES), flush=True)

TH = [3, 5, 7, 9]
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
           'CN_MarketData.getKLineData?symbol=%s&scale=240&ma=no&datalen=6000' % (pfx + code))
    for a in range(3):
        try:
            r = sess().get(url, timeout=25)
            arr = json.loads(r.text)
            if isinstance(arr, list):
                return code, arr
        except Exception:
            pass
        time.sleep(0.4 * (a + 1))
    return code, None

# day -> {n, dn:{th:count}, up:{th:count}}  （收盘时点单点）
cnt = defaultdict(lambda: dict(n=0, dn={t: 0 for t in TH}, up={t: 0 for t in TH}))
done = hit = 0
lock = threading.Lock()

def work(code):
    global done, hit
    code, arr = fetch(code)
    res = False
    if arr:
        seq = []
        for b in arr:
            day = b['day'][:10].replace('-', '')
            if not day.startswith('2026'):
                continue
            try:
                seq.append((day, float(b['close'])))
            except Exception:
                pass
        if len(seq) >= 2:
            for i in range(1, len(seq)):
                day, cl = seq[i]
                prev = seq[i - 1][1]
                if prev <= 0:
                    continue
                pct = (cl / prev - 1) * 100
                rec = cnt[day]
                rec['n'] += 1
                for t in TH:
                    if pct <= -t:
                        rec['dn'][t] += 1
                    if pct >= t:
                        rec['up'][t] += 1
            res = True
    with lock:
        done += 1
        if res:
            hit += 1
        if done % 400 == 0:
            print('  抓取 %d/%d 命中 %d' % (done, len(CODES), hit), flush=True)

with ThreadPoolExecutor(max_workers=16) as ex:
    futs = [ex.submit(work, c) for c in CODES]
    for fut in as_completed(futs):
        fut.result()

days = sorted([d for d in cnt if cnt[d]['n'] > 800])
print('抓取完成: 命中 %d/%d, 有效交易日 %d (%s ~ %s)' %
      (hit, len(CODES), len(days), days[0] if days else '-', days[-1] if days else '-'), flush=True)

out = dict(meta=dict(src='新浪日K线 scale=240', scope='2026收盘时点情绪', stocks=len(CODES),
                     hit=hit, days=len(days), first=days[0] if days else '',
                     last=days[-1] if days else ''),
           days={d: cnt[d] for d in days})
json.dump(out, open(os.path.join(BASE, 'daily_fear_2026.json'), 'w', encoding='utf-8'),
          ensure_ascii=False, separators=(',', ':'))
print('输出 daily_fear_2026.json %.2fMB' %
      (os.path.getsize(os.path.join(BASE, 'daily_fear_2026.json')) / 1e6), flush=True)
