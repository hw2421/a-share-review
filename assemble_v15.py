# -*- coding: utf-8 -*-
"""v15 拼装：精简模块 + 逐笔回测独立子模块（不含山顶洞人复盘数据）。"""
import json, os

def load(f):
    return json.load(open(f, encoding="utf-8"), strict=False)

td = load("trading_data.json")
data = {
 "FULL": load("full_backtest.json"),
 "AID": load("aid_strategy.json"),
 "CARDS": load("decision_cards.json"),
 "LIVE": td["live"],
 "REVIEW": td["review"],
 "FINAL": load("trading_final.json"),
 "V5DETAIL": load("trading_detail_v5_v11.json"),
 "TP": load("takeprofit_scan.json"),
 "INTRADAY": load("intraday_v7.json"),
 "FULLRV": load("full_review_v10.json"),
 "LIVEBD": load("live_bydate_v8.json"),
 "TPRULES": load("v9_tp_rules.json"),
 "STRAT": load("v9_strategy.json"),
 "THCONT": load("v9_theme_cont.json"),
 "STOCKKLINE": load("v9_stock_kline.json"),
 "CONSEC": load("v10_consec.json"),
 "LEADREC": load("v13_leader_rec.json"),
}

tpl = open("trading_system_v15_template.html", encoding="utf-8").read()
for k, v in data.items():
    ph = "__" + k + "__"
    assert ph in tpl, "占位符缺失: " + ph
    s = json.dumps(v, ensure_ascii=False, separators=(",", ":"))
    tpl = tpl.replace(ph, s)

left = [k for k in data if "__" + k + "__" in tpl]
assert not left, "残留占位符: " + str(left)

out = "/workspace/涨停接力交易系统_v15.html"
open(out, "w", encoding="utf-8").write(tpl)
print("已生成:", out)
print("大小: %.2f MB" % (os.path.getsize(out) / 1e6))
for k, v in data.items():
    print(f"  {k}: {len(v) if hasattr(v,'__len__') else '-'}")
