# -*- coding: utf-8 -*-
"""v155：为 earnToday 每个交易日生成「昨日赚钱效应股今表现」个股明细 list。

明细口径与 earnToday 汇总 100% 同源，字段：
  list = [{code, name, theme, boards(昨日连板), chg(今日涨跌幅%)}, ...]
  按 boards 降序、同板按 chg 降序。

两种口径（按 prev 日是否在 dayZT 判定）：
  - 近窗(prev∈dayZT)：用 data.json 的 dayZT[prev] + gapMap[prev] + K线，
    与 build_merged.EARN_TODAY 近窗增量完全一致。
  - 历史：用 .hunan_boards.json 板数 + K线缺口 + 非一字 + themeAt/stockTheme 题材，
    已验证可 100% 复现历史基线汇总（2018/2020/2023/2024 逐日 MATCH）。

写出：
  - output/custom_fields_base.json 的 earnToday[d].list（全历史基线）
  - 当前 data.json 的 earnToday[d].list（供本次直接打包）
生成后逐日校验 n/red/green/avg 与既有汇总一致，不一致打印 WARN。

用法：python3 gen_earn_detail.py
"""
import json, os, glob, bisect, sys

OUT = os.path.dirname(os.path.abspath(__file__))

def jload(p, default=None):
    try:
        return json.load(open(p, encoding="utf-8"))
    except Exception:
        return default

def main():
    data = jload(os.path.join(OUT, "data.json"))
    base = jload(os.path.join(OUT, "output", "custom_fields_base.json"))
    if not data or not base:
        print("gen_earn_detail: 缺少 data.json 或基线快照"); return 1

    HB   = jload(os.path.join(OUT, ".hunan_boards.json"), {}) or {}
    PC   = jload(os.path.join(OUT, ".pool_cache.json"), {}) or {}   # 2026 涨停池（递推板数，覆盖 hb 空日）
    THEMEAT = data.get("themeAt", {}) or {}
    STOCKTHEME = data.get("stockTheme", {}) or {}
    LADDERFULL = data.get("ladderFull", {}) or {}
    THEMEDETAIL = data.get("themeDetail", {}) or {}
    DAYZT = data.get("dayZT", {}) or {}
    GAPMAP = data.get("gapMap", {}) or {}
    NM = data.get("nameMap", {}) or {}
    # 名称反查：code->name（优先 nameMap）
    codeName = {str(c): n for c, n in NM.items()}
    for d, m in DAYZT.items():
        for c, v in m.items():
            if isinstance(v, list) and v and v[0]:
                codeName.setdefault(str(c), v[0])
    for d, arr in THEMEDETAIL.items():
        for t in arr:
            for s in (t.get("stocks") or []):
                if s.get("name"):
                    codeName.setdefault(str(s.get("code")), s["name"])

    # 全量日K（与 build_merged 同源：分片 + 三份缓存，同股票日取成交量大的）
    KB = {}
    sources = [os.path.join(OUT, fn) for fn in
               (".kline_cache.json", ".sup_kline_cache.json", ".stock_kline_cache.json")]
    sources += sorted(glob.glob(os.path.join(OUT, "klines", "klines_*.json")))
    for p in sources:
        if not os.path.exists(p):
            continue
        try:
            for c, bars in json.load(open(p, encoding="utf-8")).items():
                rec = KB.setdefault(str(c), {})
                for b in bars:
                    if not b or len(b) < 5:
                        continue
                    if not isinstance(b[2], (int, float)) or b[2] <= 0:
                        continue
                    old = rec.get(b[0])
                    if old is not None and (b[5] if len(b) > 5 else 0) < (old[5] if len(old) > 5 else 0):
                        continue
                    rec[b[0]] = b
        except Exception as e:
            print("日K读取失败 %s: %s" % (p, e))

    def prev_bar(code, d):
        rec = KB.get(str(code))
        if not rec:
            return None
        ks = sorted(rec)
        i = bisect.bisect_left(ks, d)
        return rec[ks[i-1]] if i > 0 else None

    def is_yizi(bar):
        return len(bar) >= 5 and abs(bar[1]-bar[2]) < .001 and abs(bar[1]-bar[3]) < .001 and abs(bar[1]-bar[4]) < .001

    def theme_of(d, code):
        c = str(code)
        ta = THEMEAT.get(d) or {}
        if ta.get(c):
            return ta[c]
        for t in (THEMEDETAIL.get(d) or []):
            if any(str(s.get("code")) == c for s in (t.get("stocks") or [])):
                return t.get("name") or ""
        lf = LADDERFULL.get(d) or {}
        for th, arr in lf.items():
            if any(str(s.get("code")) == c for s in arr):
                return th
        return STOCKTHEME.get(c, "") or ""

    def detail_for(dt, v):
        """返回 (detail_list, ok) —— ok=汇总是否一致"""
        dp = v.get("prev")
        if not dp:
            return [], False
        near = (dp in DAYZT) and (dp in GAPMAP)
        picks = []
        if near:
            zt = DAYZT.get(dp) or {}
            gm = GAPMAP.get(dp) or {}
            for c, rec in zt.items():
                if not isinstance(rec, list) or len(rec) < 5:
                    continue
                try:
                    b = int(rec[3])
                except (ValueError, TypeError):
                    b = 0
                if b < 2 or gm.get(c) != 1 or rec[2] == "一字":
                    continue
                b0 = KB.get(str(c), {}).get(dp)
                b1 = KB.get(str(c), {}).get(dt)
                if not b0 or not b1 or len(b0) < 3 or len(b1) < 3 or not b0[2]:
                    continue
                chg = round((b1[2]/b0[2]-1)*100, 2)
                picks.append({"code": str(c), "name": rec[0] or codeName.get(str(c), ""),
                              "theme": theme_of(dp, c), "boards": b, "chg": chg})
        else:
            # 板数源三级优先：2026 涨停池(pc) → 湖南人连板锚点(hb)；两者覆盖互补
            if PC.get(dp):
                bd = {str(s.get("code")): int(s.get("boards") or 1) for s in PC[dp]}
            else:
                bd = {str(c): int(b) for c, b in (HB.get(dp) or {}).items()}
            for c, b in bd.items():
                if b < 2:
                    continue
                bar = KB.get(str(c), {}).get(dp)
                pb = prev_bar(c, dp)
                if not bar or not pb or len(bar) < 5 or len(pb) < 5:
                    continue
                if is_yizi(bar):
                    continue
                if not (bar[3] > pb[2] - .004):   # 缺口：今低 > 昨收
                    continue
                b1 = KB.get(str(c), {}).get(dt)
                if not b1 or not b1[2]:
                    continue
                chg = round((b1[2]/bar[2]-1)*100, 2)
                picks.append({"code": str(c), "name": codeName.get(str(c), ""),
                              "theme": theme_of(dp, c), "boards": b, "chg": chg})
        picks.sort(key=lambda x: (-x["boards"], -x["chg"], x["code"]))
        n = len(picks)
        red = sum(1 for x in picks if x["chg"] > 0)
        green = sum(1 for x in picks if x["chg"] < 0)
        avg = round(sum(x["chg"] for x in picks)/n, 2) if n else 0
        ok = (n == v.get("n") and red == v.get("red") and green == v.get("green") and avg == v.get("avg"))
        return picks, ok

    et = data.get("earnToday", {}) or {}
    bet = base.get("earnToday", {}) or {}
    all_days = sorted(set(et) | set(bet))
    warn = 0
    built = {}
    for dt in all_days:
        v = dict(et.get(dt) or bet.get(dt) or {})
        picks, ok = detail_for(dt, v)
        v["list"] = picks
        built[dt] = v
        if not ok and v.get("n"):
            warn += 1
            if warn <= 12:
                print("WARN 汇总不一致 %s prev=%s: 明细 n/red/green/avg=%d/%d/%d/%s vs 汇总=%s/%s/%s/%s"
                      % (dt, v.get("prev"), len(picks),
                         sum(1 for x in picks if x["chg"] > 0), sum(1 for x in picks if x["chg"] < 0),
                         round(sum(x["chg"] for x in picks)/len(picks), 2) if picks else 0,
                         v.get("n"), v.get("red"), v.get("green"), v.get("avg")))
    built = {k: built[k] for k in sorted(built)}
    print("生成明细 %d 天（近窗精确 %d / 历史 %d），汇总不一致 %d 天"
          % (len(built),
             sum(1 for k,v in built.items() if v.get('prev') in DAYZT),
             sum(1 for k,v in built.items() if v.get('prev') not in DAYZT), warn))
    # 写基线 + 当前 data.json
    base["earnToday"] = built
    json.dump(base, open(os.path.join(OUT, "output", "custom_fields_base.json"), "w", encoding="utf-8"),
              ensure_ascii=False)
    data["earnToday"] = built
    json.dump(data, open(os.path.join(OUT, "data.json"), "w", encoding="utf-8"), ensure_ascii=False)
    print("已写入 output/custom_fields_base.json 与 data.json")
    return 0

if __name__ == "__main__":
    sys.exit(main())
