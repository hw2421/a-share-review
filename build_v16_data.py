# -*- coding: utf-8 -*-
"""v16 龙头捕手外部数据包：lt_data.js（pako + zlib 压缩，约 3.5MB）
只打包 v16 实际用到的 6 个数据集：V5DETAIL / FULLRV / LIVEBD / TPRULES / STOCKKLINE / CONSEC
"""
import base64
import hashlib
import json
import os
import re
import zlib

BASE = os.path.dirname(os.path.abspath(__file__))
PAKO = os.path.join(BASE, ".pako_inflate.min.js")

FILES = {
    "V5DETAIL": "trading_detail_v5_v11.json",
    "FULLRV": "full_review_v10.json",
    "LIVEBD": "live_bydate_v8.json",
    "TPRULES": "v9_tp_rules.json",
    "STOCKKLINE": "v9_stock_kline.json",
    "CONSEC": "v10_consec.json",
}

data = {}
for k, f in FILES.items():
    with open(os.path.join(BASE, f), encoding="utf-8") as fp:
        data[k] = json.load(fp)

# 瘦身：逐笔记录里前端不用的展示冗余字段（v16 模板仅用 y 做年份筛选）
det = data["V5DETAIL"]["detail"]
data["V5DETAIL"]["detail"] = [
    {kk: vv for kk, vv in x.items() if kk not in ("mkt", "tstg", "board", "lb")}
    for x in det
]

raw = json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
pack = base64.b64encode(zlib.compress(raw, 9)).decode("ascii")

umd = re.sub(r"//[#@]\s*sourceMappingURL=.*$", "",
             open(PAKO, encoding="utf-8").read(), flags=re.M)

boot = (
    ";(function(){try{"
    "var P=" + json.dumps(pack) + ";"
    "var bin=atob(P),u=new Uint8Array(bin.length);"
    "for(var i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);"
    "var D=JSON.parse(new TextDecoder().decode(pako.inflate(u)));"
    "window.LT_DATA=D;"
    "if(window.__LT_READY)window.__LT_READY();"
    "}catch(e){document.title='LTDATA_ERR:'+e.message;throw e}})();"
)

out = os.path.join(BASE, "lt_data.js")
with open(out, "w", encoding="utf-8") as fp:
    fp.write(umd + boot)

ver = hashlib.md5((umd + boot).encode("utf-8")).hexdigest()[:10]
with open(os.path.join(BASE, "lt_data_ver.txt"), "w", encoding="utf-8") as fp:
    fp.write(ver)

print("lt_data.js: %.2f MB (raw %.2f MB, 压缩比 %.2f) ver=%s"
      % (os.path.getsize(out) / 1e6, len(raw) / 1e6, os.path.getsize(out) / len(raw), ver))
