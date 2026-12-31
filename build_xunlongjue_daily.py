# -*- coding: utf-8 -*-
"""寻龙诀 · 2026 每日自动重建（v294 统一数据源）
- 与「市场监控 / 识股寻龙」同源：直接读线上 monitor_data_YYYY.js、expect_data.js、monitor_kline_YYYY_*.js
- 市场阶段严格取明细表 day.stage（节点/补涨/突破/主升）+ day.note 原文
- 空间统计收盘封住的连板（2 板起）+ 冲击 3 板及以上真炸板（收盘未封）
- 跨年上下文仍读 2015–2025 monitor 与日 K，保证年初前任空间、量比、开收盘口径不变
- 只重写 space_map_2026.js 与 space_map_meta.js；历史逐年 JS 不重算
"""
import json, os, re, collections, sys

BASE = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = BASE if len(sys.argv) < 2 else sys.argv[1]
os.makedirs(OUT_DIR, exist_ok=True)
YEARS = [str(y) for y in range(2015, 2027)]
EXP = os.path.join(BASE, "expect_data.js")

def load_after(path, marker):
    s = open(path, encoding="utf-8").read()
    i = s.find(marker)
    assert i >= 0, (path, marker)
    return json.JSONDecoder().raw_decode(s[i + len(marker):])[0]

def load_year_days(y):
    p = os.path.join(BASE, "monitor_data_%s.js" % y)
    return load_after(p, "window.MONITOR_YEAR['%s']=" % y)["days"]

RAWD = []
for y in YEARS:
    dy = load_year_days(y)
    print("LOAD MONITOR", y, len(dy), dy[0]["d"], dy[-1]["d"], flush=True)
    RAWD.extend(dy)
try:
    EXPD = load_after(EXP, "window.EXPECT_DATA=")
except Exception as e:
    print("EXPD SKIP", e); EXPD = {}

def fmt(d):
    return "%d月%d日" % (int(str(d)[4:6]), int(str(d)[6:8]))

def hhmm(t):
    try:
        p = str(t or "").split(":"); return int(p[0]) * 60 + int(p[1])
    except Exception: return 9999

def all_recs(d):
    o = {}
    for k in ("rows", "zbs"):
        for r in (d.get(k) or []):
            if r.get("c"): o[str(r["c"])] = r
    for th, v in (d.get("lad") or {}).items():
        for r in (v.get("lst") or []):
            if r.get("c") and str(r["c"]) not in o:
                q = dict(r); q["th"] = q.get("th") or th; o[str(q["c"])] = q
    return o

RECS_ALL = [all_recs(d) for d in RAWD]
def prev_rec(c, i):
    for j in range(i - 1, max(-1, i - 6), -1):
        r = RECS_ALL[j].get(c)
        if r: return r, RAWD[j]["d"]
    return None, ""

def judge_stage4(r, th, cnt, st, sup):
    b = int(r.get("b") or 1); sh = r.get("sh") or ""; op = r.get("op"); t = r.get("t") or ""
    role = r.get("role") or ""
    lead = "龙头" in role or "卡位" in role
    why = []
    if r.get("zb") or (op is not None and r.get("cl") is not None and op >= 3 and r.get("cl") < op - 5):
        return 4, "炸板/高开低走，预期进入兑现或证伪，追涨盘接最后一棒"
    if sh in ("一字", "T字") or (op is not None and op >= 9.8):
        why.append("%d板「%s」买盘最饱满、无分歧换手" % (b, sh or "高开"))
        return 3, "；".join(why) + " → 一致预期，正是筹码最容易交出去的位置"
    if t and hhmm(t) <= 935 and op is not None and op >= 7 and b >= 2:
        why.append("早盘秒板（%s，高开 +%.2f%%）" % (t, op))
        return 3, "；".join(why) + " → 加速进入一致预期"
    if b >= 3 and cnt >= 10 and lead:
        return 3, "%d板主线龙头带领题材 %d 只涨停，市场高度一致" % (b, cnt)
    if st == "转弱" and op is not None and r.get("cl") is not None and r.get("cl") < op:
        return 4, "题材转弱且高开低走，共识松动进入兑现期"
    if b >= 2 and (cnt >= 4 or lead or sh in ("换手", "长腿", "赚钱", "普通")):
        why.append("%d板 %s，%s" % (b, sh or "换手", "题材龙头带队" if lead else "题材 %d 只涨停" % cnt))
        return 2, "；".join(why) + " → 养预期（搭梯队、分歧中确立共识）"
    return 1, "首板/题材%s，仅试水温，预期尚未扩散" % (st or "启动")

DAYS = []
for i, d in enumerate(RAWD):
    did = d["d"]
    recs = RECS_ALL[i]
    cards = d.get("tcards") or []
    cardmap = {}
    for c in cards:
        for nm in re.split(r"[+]", str(c.get("n") or "")):
            if nm.strip(): cardmap[nm.strip()] = c
    lad = d.get("lad") or {}
    sup = d.get("supStocks") or []
    cand = {}
    def add_cand(r, th, flag):
        if not r or not r.get("c"): return
        c = str(r["c"])
        if c not in cand:
            q = dict(r); q["th"] = q.get("th") or th or ""
            q["flags"] = set(); cand[c] = q
        cand[c]["flags"].add(flag)
    for c in cards:
        ld = c.get("leader")
        if ld and ld.get("c"):
            r = recs.get(str(ld["c"]), {})
            q = dict(r); q.update({k: v for k, v in ld.items() if v is not None and k != "s"})
            q["th"] = q.get("th") or c.get("n")
            add_cand(q, c.get("n"), "card")
            p3 = c.get("prev3")
            if p3 and p3.get("bd") == did and str(p3.get("c")) != str(ld["c"]):
                cand.setdefault(str(ld["c"]), {"flags": set()})["flags"].add("switch")
    for th, o in lad.items():
        if o.get("leader"):
            add_cand(recs.get(str(o["leader"]), {"c": str(o["leader"])}), th, "lad")
        for r in (o.get("lst") or []):
            if r.get("role") and "龙头" in str(r["role"]):
                add_cand(r, th, "role")
    for x in (EXPD.get(did) or []):
        if "卡位" in (x.get("tags") or []) and x.get("c"):
            add_cand(recs.get(str(x["c"]), {"c": str(x["c"]), "n": x.get("n"), "b": x.get("b"),
                                            "t": x.get("t"), "sh": x.get("sh"), "op": x.get("op"),
                                            "cl": x.get("cl"), "th": x.get("th")}), x.get("th"), "kawei")
            cand[str(x["c"])]["flags"].add("switch")
    for x in sup:
        if x.get("bd") == did and x.get("c"):
            add_cand(recs.get(str(x["c"]), {"c": str(x["c"]), "n": x.get("n"), "b": x.get("b"),
                                            "th": x.get("th")}), x.get("th"), "anchorBreak")
    tops = [r for r in (d.get("rows") or []) if not r.get("zb")]
    if tops:
        top = max(tops, key=lambda r: int(r.get("b") or 1))
        add_cand(recs.get(str(top["c"]), top), top.get("th"), "top")
    leaders = []
    for c, r in cand.items():
        th = r.get("th") or ""
        card = cardmap.get(th) or {}
        thcnt = max(card.get("cnt") or 0, (lad.get(th) or {}).get("cnt") or 0,
                    len([z for z in ((lad.get(th) or {}).get("lst") or []) if not z.get("zb")]),
                    len([z for z in (d.get("rows") or []) if (z.get("th") or "") == th and not z.get("zb")]),
                    len([z for z in (d.get("zbs") or []) if (z.get("th") or "") == th]))
        pr, pd = prev_rec(c, i)
        pr = dict(pr or {}); pr["d"] = pd
        s4, s4why = judge_stage4(r, th, thcnt, card.get("st") or "", sup)
        p3 = card.get("prev3")
        pl = (lad.get(th) or {}).get("prevLeader")
        leaders.append({
            "c": c, "n": r.get("n", ""), "th": th, "b": int(r.get("b") or 1),
            "t": r.get("t") or "", "sh": r.get("sh") or "",
            "op": r.get("op"), "cl": r.get("cl"), "zb": 1 if r.get("zb") else 0,
            "role": r.get("role") or "", "flags": sorted(r["flags"]),
            "top": "top" in r["flags"], "cardLeader": "card" in r["flags"], "thCnt": thcnt,
            "kawei": "kawei" in r["flags"], "switch": "switch" in r["flags"],
            "anchorBreak": "anchorBreak" in r["flags"],
            "s4": s4, "s4why": s4why,
            "prev": pr if pr.get("c") else None,
            "anchors": {
                "prev3": {k: p3.get(k) for k in ("n", "c", "b", "d", "bd", "bf", "d0", "t", "th")} if p3 else None,
                "prevTop": card.get("prevTop"), "prevLeader": pl,
            },
        })
    leaders.sort(key=lambda x: (x["anchorBreak"], -x["b"], not x["top"],
                                not (x["switch"] or x["kawei"]), not x["cardLeader"], x["zb"], x["c"]))
    zt = d.get("ztN") or 0; dt = d.get("dtN") or 0
    zb = d.get("zbN") or len(d.get("zbs") or [])
    DAYS.append({
        "d": did, "ds": fmt(did), "stage": d.get("stage") or "", "space": d.get("space") or 0,
        "ztN": zt, "zbN": zb, "dtN": dt, "zbRate": round(zb / max(zt + zb, 1), 3),
        "anchors": [{"c": x.get("c"), "n": x.get("n"), "b": x.get("b"), "bd": x.get("bd"), "th": x.get("th")} for x in sup],
        "leaders": leaders,
    })
NDAY = len(DAYS)
assert len(RAWD) == NDAY

# ---- 收盘封住的连板 / 盘中曾涨停 ----
SEALED, ZBONCE, ZBFAIL = [], [], []
def limit_pct(c):
    c = str(c)
    if c.startswith(("300", "301", "688", "689")): return 19.8
    if c.startswith(("83", "87", "92", "43")): return 29.8
    return 9.8
for d in RAWD:
    s, z = {}, {}
    for r in (d.get("rows") or []):
        c = r.get("c")
        if c and not r.get("zb") and int(r.get("b") or 0) >= 2:
            s[str(c)] = r
    for r in (d.get("zbs") or []):
        c = r.get("c")
        if c: z[str(c)] = r
    SEALED.append(s); ZBONCE.append(z)
    # 真炸板：盘中涨停过、收盘未封住（收盘回到涨停价的「炸板回封」不算炸板）
    zf = {}
    for c, r in z.items():
        b = int(r.get("b") or 0)
        cl = r.get("cl")
        if b >= 3 and c not in s and (cl is None or cl < limit_pct(c)):
            zf[c] = r
    ZBFAIL.append(zf)
ALLREC = []
for i in range(NDAY):
    m = dict(SEALED[i]); m.update(ZBFAIL[i]); ALLREC.append(m)

# ---- 全市场个股今日/次日开收盘涨跌幅 ----
MONOC = {}
for d in RAWD:
    dt = d["d"]
    for k in ("rows", "zbs"):
        for r in (d.get(k) or []):
            c = r.get("c")
            if c and r.get("op") is not None:
                MONOC[(dt, str(c))] = (r.get("op"), r.get("cl"))
NEED = set()
for i in range(NDAY):
    NEED.update(SEALED[i].keys())
    NEED.update(ZBFAIL[i].keys())
    for l in DAYS[i]["leaders"]: NEED.add(str(l["c"]))
print("NEED CODES", len(NEED), flush=True)

import gc
from datetime import date
def dgap(a, b):
    return (date(int(b[:4]), int(b[4:6]), int(b[6:8])) - date(int(a[:4]), int(a[4:6]), int(a[6:8]))).days

KOC, KVR, KL_PCT = {}, {}, {}
try:
    last_close = {}
    for y in YEARS:
        bycode = collections.defaultdict(list)
        for half in ("1", "2"):
            p = os.path.join(BASE, "monitor_kline_%s_%s.js" % (y, half))
            s = open(p, encoding="utf-8").read()
            i = s.find('{"d":')
            o = json.JSONDecoder().raw_decode(s[i:])[0]
            ds = o["d"]
            for c, arr in o["k"].items():
                if not isinstance(arr, list) or str(c) not in NEED: continue
                for dt, row in zip(ds, arr):
                    if isinstance(row, list) and len(row) >= 5 and row[0] and row[3]:
                        bycode[str(c)].append((dt, [row[0], row[3], row[1], row[2], row[4]]))
            del o, s
        for c, arr in bycode.items():
            seen = {}
            for dt, row in arr: seen[dt] = row
            arr = sorted(seen.items())
            if not arr: continue
            def add_pair(dt, cur, prev, pvol):
                if prev and cur[1] is not None and cur[2] is not None:
                    KOC[(dt, c)] = (round((cur[1] / prev - 1) * 100, 2),
                                    round((cur[2] / prev - 1) * 100, 2))
                    if dt[:4] != "2026":
                        KL_PCT[(dt, c)] = (round((cur[0] / prev - 1) * 100, 2) if cur[0] else None,
                                           round((cur[2] / prev - 1) * 100, 2),
                                           round((cur[1] / prev - 1) * 100, 2))
                if cur[4] and pvol: KVR[(dt, c)] = round(cur[4] / pvol, 2)
            lc = last_close.get(c)
            if lc and lc[0] < arr[0][0] and dgap(lc[0], arr[0][0]) <= 12:
                add_pair(arr[0][0], arr[0][1], lc[1], None)
            for j in range(1, len(arr)):
                add_pair(arr[j][0], arr[j][1], arr[j - 1][1][1], arr[j - 1][1][4])
            last_close[c] = (arr[-1][0], arr[-1][1][1])
        del bycode; gc.collect()
        print("LOAD KLINE", y, "KOC", len(KOC), flush=True)
    print("KLINE RECORDS", len(KOC), "VR", len(KVR), "PCT", len(KL_PCT), flush=True)
except Exception as e:
    import traceback; traceback.print_exc()
    print("KLINE SKIP", e)

def oc(i, c):
    dt = RAWD[i]["d"]
    return MONOC.get((dt, c)) or KOC.get((dt, c)) or (None, None)

def vr(i, c):
    return KVR.get((RAWD[i]["d"], c))

# ---- 2015–2025 补充：历史 monitor 炸板池仅记 1 板，按日K线「最高触及涨停、收盘未封」推导冲击 3 板+真炸板 ----
hist_zb = collections.Counter()
for i in range(1, NDAY):
    d = RAWD[i]
    if d["d"].startswith("2026"): continue
    dt = d["d"]
    for c, pr in SEALED[i - 1].items():
        pb = int(pr.get("b") or 0)
        if pb < 2 or c in SEALED[i] or c in ZBFAIL[i]: continue
        p = KL_PCT.get((dt, c))
        if not p or p[1] is None or p[2] is None: continue
        L = limit_pct(c)
        if p[1] >= L - 0.15 and p[2] < L - 0.3:
            b = pb + 1
            if b >= 3:
                ZBFAIL[i][c] = {"c": c, "n": pr.get("n"), "b": b, "th": pr.get("th"),
                                "sh": "炸板", "op": p[0], "cl": p[2], "t": "", "zb": 1}
                hist_zb[dt[:4]] += 1
for i in range(NDAY):
    m = dict(SEALED[i]); m.update(ZBFAIL[i]); ALLREC[i] = m
print("HIST KLINE ZBFAIL", dict(sorted(hist_zb.items())), "TOTAL", sum(hist_zb.values()), flush=True)

def days_out_md(i):
    ds = str(DAYS[i]["d"])
    return "%d/%d" % (int(ds[4:6]), int(ds[6:8]))

def day_theme_sealed(i, th):
    """同题材当日除自身外收盘封住的连板数（助攻数）"""
    n = 0
    for r in SEALED[i].values():
        if (r.get("th") == th or th in str(r.get("th") or "")):
            n += 1
    return n

# ---- 每日题材卡全字段索引（前任空间口径与「连续炒作线路图」完全一致）----
TCARD_MAP = []
RAW_LAD = []
for i, d in enumerate(RAWD):
    TCARD_MAP.append({t.get("n"): t for t in (d.get("tcards") or [])})
    RAW_LAD.append(d.get("lad") or {})

def prev_space(i, th):
    """返回该日该题材的前任空间（连续炒作线路图·前任断板龙头字段）"""
    t = (TCARD_MAP[i] or {}).get(th) or {}
    p3 = t.get("prev3")
    p3o = {k: p3.get(k) for k in ("n", "c", "b", "d", "f", "d0", "bd", "bf", "t", "th", "pure", "others")} if p3 else None
    return p3o, (t.get("prevTop") or None)

# ---- 题材当日助攻 / 赚钱效应股 / 亏钱股上下文 ----
def theme_ctx(i, th, c):
    g = (RAW_LAD[i] or {}).get(th) or {}
    tc = (TCARD_MAP[i] or {}).get(th) or {}
    lst = g.get("lst") or []
    assist = sum(1 for z in lst if str(z.get("c") or "") != c and not z.get("zb"))
    assist2 = sum(1 for z in lst if str(z.get("c") or "") != c and not z.get("zb") and int(z.get("b") or 1) >= 2)
    earn = 1 if tc.get("earn") else 0
    # 亏钱股：同题材炸板收盘大跌（≤−5%），或该题材前任空间股当日大跌（≤−7%）
    loss = []
    for z in lst:
        if z.get("zb") and z.get("cl") is not None and z["cl"] <= -5:
            loss.append("%s(%.2f%%)" % (z.get("n") or z.get("c"), z["cl"]))
    p3 = tc.get("prev3")
    if p3 and p3.get("c"):
        pc = str(p3["c"])
        _, pcl = oc(i, pc)
        if pcl is not None and pcl <= -7:
            loss.append("%s(%.2f%%)" % (p3.get("n") or pc, pcl))
    # 卡位对象：昨日同题材龙头（与 build_expect.py 同源），绝非拿个股自身昨日开盘比较
    # 优先取前一日题材卡 leader（即使当日该题材未进 tcards，如 12/23 机器人），
    # 再退回当日 prevTop / leader。
    kt = None
    if i > 0:
        tc_prev = (TCARD_MAP[i - 1] or {}).get(th) or {}
        ptop = tc_prev.get("leader") or tc.get("prevTop") or tc.get("leader") or {}
        ac = str(ptop.get("c") or "")
        if not ac or ac == c:
            lc = str((tc.get("leader") or {}).get("c") or "")
            ac = lc if lc and lc != c else ""
        if ac:
            aprev = (SEALED[i - 1] or {}).get(ac) or (ALLREC[i - 1] or {}).get(ac)
            acur = ALLREC[i].get(ac)
            aoy = oc(i - 1, ac)[0]
            aot = oc(i, ac)[0]
            ab_prev = int((aprev or {}).get("b") or 0)
            weak, wwhy = False, ""
            anm = (acur or aprev or {}).get("n") or ac
            a_prev_sh = (aprev or {}).get("sh") or ""
            a_yest_consistent = (a_prev_sh == "一字") or (
                aoy is not None and aoy >= 9.8 and not (aprev or {}).get("zb"))
            a_zb_now = bool((acur or {}).get("zb")) or (ac in ZBONCE[i])
            if acur and ac not in SEALED[i]:
                weak = True
                wwhy = "昨日题材龙头 %s（%d板）今日断板未封" % (anm, ab_prev)
            elif a_yest_consistent and a_zb_now and aot is not None and aot >= 5:
                weak = True
                wwhy = "昨日题材龙头 %s（%d板）昨日%s一致，今日%s后炸板转弱（开 %+.2f%%）" % (
                    anm, ab_prev, a_prev_sh or "涨停开",
                    "涨停开" if aot >= 9.5 else "高开", aot)
            elif aot is not None and aoy is not None and aot - aoy <= -3 and aot < 5:
                weak = True
                wwhy = "昨日题材龙头 %s 昨日开 %+.2f%% → 今日开 %+.2f%% 明显走弱" % (anm, aoy, aot)
            if weak and ab_prev >= 2:
                kt = {"c": ac, "n": (acur or aprev or {}).get("n") or ac, "b": ab_prev,
                      "op_yest": aoy, "op_today": aot, "why": wwhy}
    return {"assist": assist, "assist2": assist2, "earn": earn, "loss": loss, "kawei_target": kt}

def kawei_hit(i, c, r, ctx):
    """卡位判定（唯一口径）：同题材低位连板股高开 ≥5% 并连板，卡位昨日走弱的题材龙头"""
    kt = ctx.get("kawei_target")
    if not kt or kt["c"] == c:
        return False, None
    b_now = int(r.get("b") or 0)
    op = r.get("op")
    if b_now < 2 or b_now >= kt["b"] or op is None or op < 5:
        return False, None
    return True, kt

# ---- 分歧与一致（v7 口径：一致不能只看涨停开盘，须叠加助攻/赚钱效应确认）----
def judge_div(i, c, r, ctx, prev_rec, vratio, prev_oc):
    op = r.get("op"); sh = r.get("sh") or ""; t = r.get("t") or ""
    had_zb = c in ZBONCE[i]
    limit_open = (op is not None and op >= 9.8) or sh in ("一字", "赚T") or (t and t[:5] <= "09:25")
    # 涨停开但非一字（换手/赚钱/普通/长腿/地天等）＝经历一致后分歧；一字才是纯粹一致加速
    turned = sh not in ("一字", "")
    # 前一日缩量涨停（一字或量比<0.85），今日未高开太多（<5%）→ 分歧
    prev_shrink = bool(prev_rec and ((prev_rec.get("sh") == "一字") or
                                     (prev_rec.get("vr") is not None and prev_rec["vr"] < 0.85)))
    no_high_open = (op is not None and op < 5)
    why, divs = [], []
    if op is not None:
        why.append("开盘 %+.2f%%（%s）" % (op, "涨停开" if limit_open else "非涨停开"))
    if had_zb:
        divs.append("涨停开炸板" if limit_open else "盘中炸板")
        why.append("盘中曾炸板（涨停开炸板亦属分歧）" if limit_open else "盘中曾炸板 → 分歧")
    if not limit_open:
        divs.append("非涨停开")
        why.append("非涨停开 → 分歧")
    if limit_open and turned:
        divs.append("涨停开换手")
        why.append("涨停开但为「%s」换手板 → 一致后分歧" % sh)
    if prev_shrink and no_high_open:
        divs.append("缩量次日不高开")
        why.append("前一日缩量涨停，今日仅开 %+.2f%%（未高开太多）→ 分歧" % op)
    if vratio is not None and vratio > 1.0:
        divs.append("较昨日放量")
        why.append("成交量较昨日放大（量比 %.2f）→ 分歧" % vratio)
    has_div = bool(divs)
    if not has_div:
        why.append("一字/涨停开无炸板无换手 → 无明显分歧过程")

    # 一致确认：必须叠加「题材有助攻股」或「题材有赚钱效应股」（回封未必一致）
    conf = []
    if ctx["assist"] > 0:
        conf.append("同板块 %d 只助攻（含 %d 只连板）" % (ctx["assist"], ctx["assist2"]))
    if ctx["earn"]:
        conf.append("题材有赚钱效应股")
    if ctx["loss"]:
        why.append("提示：题材当日存在亏钱股 " + "、".join(ctx["loss"]))
    elif has_div and turned:
        why.append("换手承接、题材无亏钱股")
    confirmed = bool(conf)

    # 卡位：同题材低位连板股高开 ≥5% 并连板，卡位走弱的昨日题材龙头（不是自己卡位自己）
    # 龙头若涨停开后炸板转弱，低位股不可能开得比涨停价更高，故不再比较两者开盘价；
    # 走弱与强势已分别由「龙头一致转弱/开盘转弱/断板」与「本股高开≥5%并连板」界定。
    kawei, kt = kawei_hit(i, c, r, ctx)
    if kawei:
        why.append("卡位：%s；本股低位 %d 板高开 %+.2f%% 并连板 → 卡位龙头" % (kt["why"], int(r.get("b") or 0), op))

    if confirmed:
        why.append("一致确认：" + "、".join(conf))
    else:
        why.append("无板块助攻、无赚钱效应股 → 未获一致确认")

    # 分歧转一致严格口径：放量换手后回封 + 板块有赚钱效应股（日K量比缺失时不作否决）
    vol_up = (vratio is None) or (vratio > 1.0)
    turn_back = bool(had_zb or turned)
    if vratio is None:
        why.append("日K量比缺失，按换手与赚钱效应确认")
    turn_consistent = bool(has_div and vol_up and turn_back and ctx["earn"])
    if turn_consistent:
        why.append("满足「放量 + 换手回封 + 题材有赚钱效应股」→ 分歧转一致")
        return "分歧转一致", why, kawei
    if has_div:
        return ("分歧回封" if had_zb else "分歧开盘"), why, kawei
    if confirmed:
        return ("一致加速" if sh == "一字" or (vratio is not None and vratio < 0.85) else "一致封板"), why, kawei
    return "未确认封板", why, kawei

# ---- 第一遍：找出曾冲击 3 板及以上的龙头代码（仅收盘连板）----
leaders_by_day = collections.defaultdict(dict)
meta_name = {}
for i, d in enumerate(DAYS):
    for l in d["leaders"]:
        c = str(l["c"])
        if c not in SEALED[i]:
            continue
        old = leaders_by_day[i].get(c)
        if old is None or (l.get("top"), l.get("cardLeader"), l.get("switch")) > \
                          (old.get("top"), old.get("cardLeader"), old.get("switch")):
            leaders_by_day[i][c] = l
        nm = l.get("n") or ""
        if len(nm) > len(meta_name.get(c, "")): meta_name[c] = nm

qual = {c for i in range(NDAY) for c, l in leaders_by_day[i].items() if int(l.get("b") or 1) >= 3}
# 补充：冲击 3 板+但收盘未封（真炸板）的个股，反推回 2 板起连续连板日
for i in range(NDAY):
    qual.update(ZBFAIL[i].keys())
# 补充：同题材低位卡位股（2 板卡位后即便次日断板、未再连板，也必须在主图显示）
for i in range(NDAY):
    for c, r in SEALED[i].items():
        if int(r.get("b") or 0) != 2:
            continue
        th = r.get("th") or ""
        if not th:
            continue
        op = oc(i, c)[0]
        hit, _ = kawei_hit(i, c, {"b": 2, "op": op}, theme_ctx(i, th, c))
        if hit:
            qual.add(c)

# ---- 第二遍：反推回 2 板起（收盘连板 + 冲击 3 板+炸板未回封日）----
tracks = collections.defaultdict(dict)
info = {}
for i in range(NDAY):
    d = DAYS[i]
    dl = leaders_by_day[i]
    for c in qual:
        raw = ALLREC[i].get(c)
        if not raw: continue
        ld = dl.get(c)
        src = ld or raw
        base = dict(raw)
        for k in ("c", "n", "th", "top", "cardLeader", "switch", "kawei", "role",
                  "thCnt", "prev", "anchors", "s4", "s4why"):
            if ld and ld.get(k) is not None: base[k] = ld[k]
        th = base.get("th") or "未归类"
        ctx = theme_ctx(i, th, c)
        assist = ctx["assist"]
        prev_oc = oc(i - 1, c) if i else (None, None)
        prev_rec = (SEALED[i - 1] or ZBONCE[i - 1]).get(c) if i else None
        if prev_rec:
            prev_rec = dict(prev_rec); prev_rec["vr"] = vr(i - 1, c)
        vratio = vr(i, c)
        zbfail = 1 if c in ZBFAIL[i] else 0
        if zbfail:
            div, kawei = "冲板炸板", False
            pr = SEALED[i - 1].get(c) if i else None
            div_why = ["前一日 %d 板收盘封住，今日冲击 %d 板" %
                       (int(pr.get("b") or 2) if pr else 0, int(base.get("b") or 3))]
            if vratio is not None:
                div_why.append("成交量较昨日%s（量比 %.2f）" % ("放大" if vratio > 1 else "缩小", vratio))
            if ctx["earn"]: div_why.append("题材仍有赚钱效应股")
            if ctx["assist"]: div_why.append("同板块 %d 只封板助攻" % ctx["assist"])
            else: div_why.append("同板块无封板助攻")
            div_why.append("盘中涨停过但收盘未封住（炸板回封不计）→ 预期证伪，轨迹就此终止")
            base["s4"] = 4
            base["s4why"] = "冲击 %d 板炸板未回封，预期证伪" % int(base.get("b") or 3)
        else:
            div, div_why, kawei = judge_div(i, c, base, ctx, prev_rec, vratio, prev_oc)
            # 炸板回封/换手分歧转一致，预期阶段落在「养预期 → 一致预期」确认点
            if div == "分歧转一致":
                base["s4"] = 2 if c in ZBONCE[i] else int(base.get("s4") or 2)
                base["s4why"] = "经历分歧后换手承接封板，叠加板块助攻/赚钱效应确认 → 分歧转一致"
        op, cl = oc(i, c)
        nop, ncl = oc(i + 1, c) if i + 1 < NDAY else (None, None)
        p3, ptop = prev_space(i, th)
        base.update({
            "di": i, "d": d["d"], "ds": d["ds"], "md": days_out_md(i),
            "c": c, "b": int(base.get("b") or 2), "zb": zbfail, "zbfail": zbfail,
            "hadZb": 1 if c in ZBONCE[i] else 0,
            "th": th, "op": op, "cl": cl, "nop": nop, "ncl": ncl,
            "assist": assist, "div": div, "divWhy": div_why, "kawei": 1 if kawei else 0,
            "s4": int(base.get("s4") or 1), "s4why": base.get("s4why") or "",
            "sys": d.get("stage") or "", "sysWhy": d.get("note") or "",
            "space": int(d.get("space") or 0),
            "prev3": p3, "prevTop": ptop,
            "vr": vratio, "solo": 1 if (ctx["assist"] == 0 and not ctx["earn"]) else 0,
        })
        tracks[c][i] = base
        nm = base.get("n") or ""
        cur = info.setdefault(c, {"c": c, "n": nm, "th": th})
        if len(nm) > len(cur["n"] or ""): cur["n"] = nm
        if th and cur["th"] in ("", "未归类"): cur["th"] = th

# ---- 波段切分 ----
items = []
for c, byday in tracks.items():
    seq_all = [byday[i] for i in sorted(byday)]
    waves = []
    cur = [seq_all[0]]
    for r in seq_all[1:]:
        # 严格按连续交易日成段：只要中间断板（含炸板未回封），旧轨迹立即终止，
        # 次日不再显示该股；重新起板算独立新波段。所有 3板+ 龙头的 2板起点均随次日连板一并反推展示。
        if r["di"] - cur[-1]["di"] > 1:
            waves.append(cur); cur = [r]
        else:
            cur.append(r)
    waves.append(cur)
    for wi, seq in enumerate(waves):
        maxb = max(r["b"] for r in seq)
        # 卡位股即便只是 2 板、次日没有继续连板，也必须在主图显示
        if maxb < 3 and not any(r.get("kawei") for r in seq): continue
        sealb = max([r["b"] for r in seq if not r.get("zbfail")] or [0])
        has_main = any(r.get("top") or r.get("cardLeader") or r.get("switch") or r.get("kawei") or
                       "龙头" in (r.get("role") or "") for r in seq)
        has_space = any(r.get("top") for r in seq)
        wid = "%s_%d" % (c, wi)
        for r in seq: r["w"] = wid
        items.append({
            "w": wid, "c": c, "n": info[c]["n"], "th": info[c]["th"], "maxB": maxb,
            "sealB": sealb, "zbFail": sum(1 for r in seq if r.get("zbfail")),
            "first": seq[0]["di"], "last": seq[-1]["di"], "len": len(seq),
            "main": has_main, "space": has_space, "seq": seq,
            "stages": list(dict.fromkeys(r["sys"] for r in seq)),
            "s4s": sorted(set(r["s4"] for r in seq)),
            "divs": list(dict.fromkeys(r["div"] for r in seq)),
        })

items.sort(key=lambda x: (x["first"], -x["maxB"], -x["len"], x["c"]))
for k, x in enumerate(items):
    x["idx"] = k
    for r in x["seq"]: r["idx"] = k

# ---- 顶部日期/阶段/空间龙头/梯队快照 ----
STAGE_ORDER = ["节点", "补涨", "突破", "主升"]
days_out, ladder_all = [], []
for i, d in enumerate(DAYS):
    rd = RAWD[i]
    st = rd.get("stage") or d.get("stage") or ""
    why = rd.get("note") or ""
    # 空间龙头只取收盘封住连板的最高板
    sp = None
    for c, r in sorted(SEALED[i].items(), key=lambda kv: (-int(kv[1].get("b") or 0), kv[0])):
        op, cl = oc(i, c); nop, ncl = oc(i + 1, c) if i + 1 < NDAY else (None, None)
        sp = {"c": c, "n": r.get("n") or "", "th": r.get("th") or "",
              "b": int(r.get("b") or 0), "sh": r.get("sh") or "", "t": r.get("t") or "",
              "op": op, "cl": cl, "nop": nop, "ncl": ncl,
              "w": (("%s_%d" % (c, 0)) if c in tracks else "")}
        break
    days_out.append({
        "d": d["d"], "ds": d["ds"], "md": days_out_md(i),
        "stage": st, "sys": st, "sysWhy": why,
        "space": sp["b"] if sp else 0, "ztN": d.get("ztN"), "zbN": d.get("zbN"),
        "dtN": d.get("dtN"), "zbRate": d.get("zbRate"), "spLeader": sp,
        "anchors": d.get("anchors") or [],
        "tcards": [{"n": c["n"], "cnt": c["cnt"], "st": c["st"], "lad": c["lad"],
                    "leader": c.get("leader"), "prev3": c.get("prev3"), "prevTop": c.get("prevTop")}
                   for c in (rd.get("tcards") or [])],
    })
    cardmap = {}
    for c in (rd.get("tcards") or []):
        p3 = c.get("prev3")
        cardmap[c.get("n")] = {
            "prev3": {k: p3.get(k) for k in ("n", "c", "b", "d", "f", "d0", "bd", "bf", "t", "th", "pure", "others")} if p3 else None,
            "prevTop": c.get("prevTop"), "st": c.get("st") or "", "cnt": c.get("cnt") or 0,
            "stg": c.get("stg") or "",
        }
    lads = []
    for th, o in (rd.get("lad") or {}).items():
        cm = cardmap.get(th) or {}
        pl = o.get("prevLeader")
        lst = []
        for r in (o.get("lst") or []):
            c = str(r.get("c") or "")
            op, cl = oc(i, c); nop, ncl = oc(i + 1, c) if i + 1 < NDAY else (None, None)
            zb_final = (c in ZBONCE[i] and c not in SEALED[i])
            lst.append({
                "c": c, "n": r.get("n"), "b": int(r.get("b") or 1),
                "t": r.get("t") or "", "sh": r.get("sh") or "", "role": r.get("role") or "",
                "op": op, "cl": cl, "nop": nop, "ncl": ncl,
                "zb": 1 if zb_final else 0, "hadZb": 1 if c in ZBONCE[i] else 0,
            })
        lads.append({
            "th": th, "cnt": o.get("cnt") or 0, "zbCnt": o.get("zbCnt") or 0,
            "stg": o.get("stg") or cm.get("stg") or "", "st": cm.get("st") or "",
            "leader": o.get("leader"), "prevLeader": pl,
            "prev3": cm.get("prev3"), "prevTop": cm.get("prevTop"), "lst": lst,
        })
    ladder_all.append({
        "d": d["d"], "ds": d["ds"], "sys": st, "sysWhy": why,
        "space": sp["b"] if sp else 0, "spLeader": sp,
        "supStocks": [{"c": x.get("c"), "n": x.get("n"), "b": x.get("b"), "bd": x.get("bd"),
                       "op": x.get("op"), "cl": x.get("cl")} for x in (rd.get("supStocks") or [])],
        "lads": lads, "tcards": days_out[-1]["tcards"],
    })

# ---- 主图方块 ----
cells = collections.defaultdict(list)
C2W = {}
for x in items:
    for r in x["seq"]:
        C2W["%d|%s" % (r["di"], x["c"])] = x["w"]
        cells[(r["di"], r["b"])].append({
            "w": x["w"], "c": x["c"], "idx": x["idx"], "n": r.get("n") or x["n"],
            "th": r.get("th") or x["th"], "maxB": x["maxB"], "hadZb": r["hadZb"],
            "s4": r["s4"], "div": r["div"], "kawei": r["kawei"], "assist": r["assist"],
            "top": bool(r.get("top")), "cardLeader": bool(r.get("cardLeader")),
            "main": x["main"], "space": x["space"], "sys": r["sys"],
            "sh": r.get("sh") or "", "t": r.get("t") or "",
            "op": r["op"], "cl": r["cl"], "nop": r["nop"], "ncl": r["ncl"],
            "prev3": r["prev3"], "prevTop": r["prevTop"], "vr": r["vr"], "solo": r["solo"],
            "zbfail": r["zbfail"], "zb": r["zb"], "hadZb": r["hadZb"],
        })
for k in cells:
    cells[k].sort(key=lambda z: (not z["top"], not z["cardLeader"],
                                 z["div"] != "分歧转一致", not z["main"], z["idx"]))

print("GLOBAL DAYS", NDAY, "ITEMS", len(items), "ROWS", sum(len(x["seq"]) for x in items),
      "ZBFAIL", sum(1 for x in items for r in x["seq"] if r.get("zbfail")), flush=True)

YEAR_IDX = collections.defaultdict(list)
for i, d in enumerate(days_out):
    YEAR_IDX[d["d"][:4]].append(i)

ALL_META = {}
for y in sorted(YEAR_IDX):
    idxs = YEAR_IDX[y]
    idxset = set(idxs)
    remap = {old: new for new, old in enumerate(idxs)}
    d_y = [days_out[i] for i in idxs]
    l_y = [ladder_all[i] for i in idxs]
    items_y = []
    c2w_y = {}
    for x in items:
        seq = [r for r in x["seq"] if r["di"] in idxset]
        if not seq: continue
        seq = [dict(r, di=remap[r["di"]]) for r in seq]
        maxb = max(r["b"] for r in seq)
        sealb = max([r["b"] for r in seq if not r.get("zbfail")] or [0])
        nx = {k: v for k, v in x.items() if k not in
              ("first", "last", "len", "maxB", "sealB", "zbFail", "main", "space",
               "stages", "s4s", "divs", "seq", "idx")}
        nx.update({
            "maxB": maxb, "sealB": sealb,
            "zbFail": sum(1 for r in seq if r.get("zbfail")),
            "first": seq[0]["di"], "last": seq[-1]["di"], "len": len(seq),
            "main": any(r.get("top") or r.get("cardLeader") or r.get("switch") or r.get("kawei") or
                        "龙头" in (r.get("role") or "") for r in seq),
            "space": any(r.get("top") for r in seq),
            "stages": list(dict.fromkeys(r["sys"] for r in seq)),
            "s4s": sorted(set(r["s4"] for r in seq)),
            "divs": list(dict.fromkeys(r["div"] for r in seq)),
            "seq": seq,
        })
        items_y.append(nx)
    items_y.sort(key=lambda x: (x["first"], -x["maxB"], -x["len"], x["c"]))
    cells_y = collections.defaultdict(list)
    for k, x in enumerate(items_y):
        x["idx"] = k
        for r in x["seq"]:
            r["idx"] = k
            c2w_y["%d|%s" % (r["di"], x["c"])] = x["w"]
            cells_y[(r["di"], r["b"])].append({
                "w": x["w"], "c": x["c"], "idx": k, "n": r.get("n") or x["n"],
                "th": r.get("th") or x["th"], "maxB": x["maxB"], "hadZb": r["hadZb"],
                "s4": r["s4"], "div": r["div"], "kawei": r["kawei"], "assist": r["assist"],
                "top": bool(r.get("top")), "cardLeader": bool(r.get("cardLeader")),
                "main": x["main"], "space": x["space"], "sys": r["sys"],
                "sh": r.get("sh") or "", "t": r.get("t") or "",
                "op": r["op"], "cl": r["cl"], "nop": r["nop"], "ncl": r["ncl"],
                "prev3": r["prev3"], "prevTop": r["prevTop"], "vr": r["vr"], "solo": r["solo"],
                "zbfail": r["zbfail"], "zb": r["zb"],
            })
    for k in cells_y:
        cells_y[k].sort(key=lambda z: (not z["top"], not z["cardLeader"],
                                       z["div"] != "分歧转一致", not z["main"], z["idx"]))
    meta_y = {
        "year": y, "days": len(d_y), "first": d_y[0]["d"], "last": d_y[-1]["d"],
        "maxB": max([int(x.get("space") or 0) for x in DAYS if x["d"].startswith(y)] +
                    [int(l["b"]) for x in DAYS if x["d"].startswith(y) for l in x["leaders"]] +
                    [r["b"] for x in items_y for r in x["seq"]] + [1]),
        "tracks": len(items_y),
        "main": sum(1 for x in items_y if x["main"]),
        "space": sum(1 for x in items_y if x["space"]),
        "divTurn": sum(1 for x in items_y for r in x["seq"] if r["div"] == "分歧转一致"),
        "zbFail": sum(1 for x in items_y for r in x["seq"] if r.get("zbfail")),
        "zbFailByB": dict(collections.Counter(r["b"] for x in items_y for r in x["seq"] if r.get("zbfail"))),
        "zbFailOnly": sum(1 for x in items_y if x["zbFail"] and x["sealB"] < 3),
        "stageOrder": STAGE_ORDER,
        "stageDist": dict(collections.Counter(x["sys"] for x in d_y)),
    }
    OUTD = {
        "days": d_y, "items": items_y,
        "cellMap": {"%d|%d" % k: v for k, v in cells_y.items()},
        "c2w": c2w_y, "ladders": l_y, "meta": meta_y,
    }
    js = "window.SPACE_MAP=window.SPACE_MAP||{};window.SPACE_MAP['%s']=" % y + \
         json.dumps(OUTD, ensure_ascii=False, separators=(",", ":")) + ";"
    ALL_META[y] = meta_y
    if y == "2026":
        p = os.path.join(OUT_DIR, "space_map_2026.js")
        with open(p, "w", encoding="utf-8") as f: f.write(js)
        print("WROTE", p, "days", meta_y["days"], "tracks", meta_y["tracks"],
              "zbFail", meta_y["zbFail"], "maxB", meta_y["maxB"], "size", os.path.getsize(p), flush=True)

with open(os.path.join(OUT_DIR, "space_map_meta.js"), "w", encoding="utf-8") as f:
    f.write("window.SPACE_MAP_META=" + json.dumps(ALL_META, ensure_ascii=False, separators=(",", ":")) + ";")
print("TOTAL DAYS", sum(m["days"] for m in ALL_META.values()),
      "TRACKS", sum(m["tracks"] for m in ALL_META.values()),
      "ZBFAIL", sum(m["zbFail"] for m in ALL_META.values()))
print("WROTE", os.path.join(OUT_DIR, "space_map_meta.js"))
