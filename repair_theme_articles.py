# -*- coding: utf-8 -*-
"""v182 修复 .theme_articles.json 中被旧「编辑距离模糊归并」污染的题材名。

背景：旧 merge_theme_names 把编辑距离≤1 的题材名按天数多者吞并，导致
`.theme_articles.json`（早期从 data.json 抽出的固定快照）里
电力→算力、军工→化工、基建→福建、医美→医药 等 500+ 个题材块被改名，
且同日被并块。`.excel_cache.json`（Excel 复盘长图 OCR，另一条独立来源）
保存着未做模糊归并的原始题材名，用它作「名字裁判」：
  1) 按股票代码把文章块里的个股对应到 Excel 原始题材名；
  2) 单一块按 Excel 名字改名；一块里混了多个 Excel 题材的按题材拆分；
  3) 未匹配上的个股归入该块的主导题材，不丢股。
备份写入 .theme_articles.bak.json（只写一次）。
"""
import collections
import json
import os
import shutil

OUT = os.path.dirname(os.path.abspath(__file__))
ART = os.path.join(OUT, ".theme_articles.json")
BAK = os.path.join(OUT, ".theme_articles.bak.json")
EX = os.path.join(OUT, ".excel_cache.json")

art = json.load(open(ART, encoding="utf-8"))
ec = json.load(open(EX, encoding="utf-8"))["themes"]

if not os.path.exists(BAK):
    shutil.copy(ART, BAK)

n_ren = n_split = n_blk = 0
for d, blocks in art.items():
    ex = ec.get(d)
    if not ex:
        continue
    c2t = {}
    for t in ex:
        for s in t.get("stocks", []):
            if s.get("code"):
                c2t.setdefault(s["code"], t["name"])
    out_blocks = []
    for b in blocks:
        stocks = b.get("stocks") or []
        if not stocks:
            continue
        n_blk += 1
        groups = collections.OrderedDict()
        unmatched = []
        for s in stocks:
            nm = c2t.get(s.get("code"))
            if nm:
                groups.setdefault(nm, []).append(s)
            else:
                unmatched.append(s)
        if not groups:
            out_blocks.append(b)
            continue
        dom = max(groups.items(), key=lambda kv: len(kv[1]))[0]
        # 只保留 ≥2 只的独立题材块；单只孤股（多为 Excel 一码多题材的重复归类）
        # 并入主导块，避免制造 1 股题材噪声
        for nm in list(groups.keys()):
            if nm != dom and len(groups[nm]) < 2:
                groups[dom].extend(groups.pop(nm))
        groups[dom].extend(unmatched)
        if len(groups) == 1:
            if dom != b["name"]:
                n_ren += 1
                b = dict(b)
                b["name"] = dom
            out_blocks.append(b)
        else:
            n_split += 1
            for nm, ss in groups.items():
                nb = {"name": nm, "count": len(ss), "stocks": ss,
                      "src": b.get("src", "article")}
                if nm == dom:
                    nb["amount"] = b.get("amount", 0)
                out_blocks.append(nb)
    # 同日同名块合并
    agg = {}
    for b in out_blocks:
        o = agg.get(b["name"])
        if not o:
            agg[b["name"]] = b
            continue
        seen = {s.get("code") for s in o.get("stocks", [])}
        for s in b.get("stocks", []):
            if s.get("code") not in seen:
                o["stocks"].append(s)
                seen.add(s.get("code"))
        o["count"] = len(o["stocks"])
        o["amount"] = max(o.get("amount", 0), b.get("amount", 0))
    art[d] = list(agg.values())

json.dump(art, open(ART, "w", encoding="utf-8"), ensure_ascii=False)
print("修复文章题材快照：扫描 %d 块，改名 %d，拆并块 %d" % (n_blk, n_ren, n_split))

# 复核：电力 / 算力 各自天数
cnt = collections.Counter()
for d, ts in art.items():
    for t in ts:
        cnt[t["name"]] += 1
for k in ("电力", "算力", "军工", "化工", "基建", "福建", "医美", "医药", "核电", "风电"):
    print("  %s: %d 天" % (k, cnt.get(k, 0)))
