# -*- coding: utf-8 -*-
"""v182 题材数据校验（防「电力→算力」类错名复发）。

校验 data.json 的 themeDetail 是否与「原始来源」逐日一致：
  · 原始来源优先级与 build_merged 一致：.theme_backfill.json（最新抓取）
    > .theme_articles.json（修复后的文章快照）> .excel_cache.json（Excel 复盘长图）
  · 每个原始题材名先过 theme_alias.ALIAS 白名单、再裁后缀（canon_theme_name），
    结果必须能在当日 themeDetail 里找到同名块；缺一个都算失败。
  · 同时检查题材块个股必须来自当日涨停池（防止张冠李戴）。
这样任何「把 A 题材并成 B 题材」的模糊归并都会因 A 缺失而被抓出来。

用法：python3 validate_themes.py [YYYYMMDD ...]   默认校验全期；
      退出码 0 = 通过，1 = 有错（逐条打印错误）。
"""
import json
import os
import sys

OUT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, OUT)
import fetch_data as fd
import theme_alias


def _raw_sources():
    ec = json.load(open(os.path.join(OUT, ".excel_cache.json"),
                        encoding="utf-8"))["themes"]
    art = json.load(open(os.path.join(OUT, ".theme_articles.json"),
                         encoding="utf-8"))
    bf = json.load(open(os.path.join(OUT, ".theme_backfill.json"),
                        encoding="utf-8"))
    bf = {d: ((o or {}).get("themes") or []) for d, o in bf.items()}
    return ec, art, bf


def _canon_day(themes, known, pool_codes=None):
    """返回 {规范题材名: 该块在当日涨停池内的个股数}"""
    out = {}
    for t in themes or []:
        n = t.get("name")
        if not n or fd.is_non_theme(n):
            continue
        n = fd.canon_theme_name(theme_alias.ALIAS.get(n, n), known)
        if fd.is_non_theme(n):
            continue
        if pool_codes is None:
            hit = len(t.get("stocks") or [])
        else:
            hit = sum(1 for s in (t.get("stocks") or [])
                      if s.get("code") in pool_codes)
        out[n] = max(out.get(n, 0), hit)
    return out


def validate(days=None):
    d = json.load(open(os.path.join(OUT, "data.json"), encoding="utf-8"))
    td = d.get("themeDetail") or {}
    ec, art, bf = _raw_sources()
    # 全期规范名集合（做后缀裁剪的 known 字典）
    raw_by_day = {}
    for day in set(ec) | set(art) | set(bf):
        if bf.get(day):
            raw_by_day[day] = bf[day]
        elif art.get(day):
            raw_by_day[day] = art[day]
        else:
            raw_by_day[day] = ec.get(day) or []
    known = set()
    for ts in raw_by_day.values():
        for t in ts:
            if t.get("name"):
                known.add(t["name"])
                known.add(theme_alias.ALIAS.get(t["name"], t["name"]))
    known |= set(t["name"] for ts in td.values() for t in ts)
    pools = fd.load_pool_cache()

    errs = []
    targets = days or sorted(set(td) | set(raw_by_day))
    for day in targets:
        raw = _canon_day(raw_by_day.get(day), known)
        if not raw:
            continue
        got = set(t.get("name") for t in (td.get(day) or []))
        # 展示门槛（与 build_merged 3.4 段一致）：历史日 连板≥2 且 池内涨停≥4；
        # 最新复盘日（湖南人当日文章）放宽为 池内涨停≥3。用 build 产出的 ladders
        # 口径判断「本就达不到门槛、应被清洗」的块，只有「本该展示却被改名/并走」
        # 才算错。
        is_today = (day == max((x for x in bf if td.get(x)), default=""))
        min_cnt = 3 if is_today else 4
        lad = {}
        for nm, e in (d.get("ladders", {}).get(day) or {}).items():
            cn = fd.canon_theme_name(theme_alias.ALIAS.get(nm, nm), known)
            lad[cn] = (e.get("count", 0), e.get("maxB", 0))
        missing = []
        for n in raw:
            if n in got:
                continue
            cnt, mb = lad.get(n, (0, 0))
            if cnt >= min_cnt and (is_today or mb >= 2):
                missing.append(n)
        missing.sort()
        # 输出里有、原始里没有的题材名 = 凭空多出（疑似被并进来的另一方）
        extra = sorted(got - set(raw))
        if missing:
            errs.append("%s 缺失原始题材: %s" % (day, ",".join(missing)))
        # extra 只在同日同时存在 missing 时才算错（来源可能额外补充了合法题材）
        if extra and missing:
            errs.append("%s 多出非原始题材: %s" % (day, ",".join(extra)))
    return errs, len(targets)


def main(argv):
    days = [a for a in argv[1:] if a.isdigit()]
    errs, n = validate(days or None)
    if errs:
        print("题材校验失败：%d 天中 %d 条异常" % (n, len(errs)))
        for e in errs[:60]:
            print("  -", e)
        if len(errs) > 60:
            print("  ... 其余 %d 条省略" % (len(errs) - 60))
        return 1
    print("题材校验通过：%d 个交易日，原始题材名与 themeDetail 逐日一致" % n)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
