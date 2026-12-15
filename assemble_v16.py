# -*- coding: utf-8 -*-
"""v16 拼装：模板已是纯外壳（数据走外部 lt_data.js），直接输出成品并同步 relay.html。"""
import os
import shutil

BASE = os.path.dirname(os.path.abspath(__file__))
src = os.path.join(BASE, "trading_system_v16_template.html")
out = "/workspace/龙头捕手_v16.html"
shutil.copyfile(src, out)
shutil.copyfile(src, os.path.join(BASE, "relay.html"))
print("已生成:", out, "%.1f KB" % (os.path.getsize(out) / 1024))
print("已同步:", os.path.join(BASE, "relay.html"))
print("数据包: lt_data.js %.2f MB" % (os.path.getsize(os.path.join(BASE, "lt_data.js")) / 1e6))
