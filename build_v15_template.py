# -*- coding: utf-8 -*-
"""v15：在 v14 模板基础上做结构精简：
  1) 删除「◎ 山顶洞人复盘」模块（section/nav/CSS/JS/数据占位）
  2) 删除「③ 高胜率候选筛选」模块（section/nav/JS；具体买卖点保留为最新日默认候选）
  3) 页首「① 明日龙头」顶置：当日市场全景 → 明日龙头预推荐 → 次日条件决策卡
  4) 逐笔回测从回测验证拆出，成为独立子模块（p-detail）
"""
import os

src = "trading_system_v14_template.html"
dst = "trading_system_v15_template.html"
t = open(src, encoding="utf-8").read()


def rep(old, new, tag, cnt=1):
    global t
    n = t.count(old)
    if n < 1:
        print("!! 未命中", tag)
        raise SystemExit(1)
    if cnt and n != cnt:
        print("!! 命中数异常", tag, n, "期望", cnt)
        raise SystemExit(1)
    t = t.replace(old, new)
    print("OK", tag, "x%d" % n)


# ---------- 1) 删除山顶洞人复盘 section ----------
i = t.find('<section class="page on" id="p-summit"')
j = t.find('<section class="page on" id="p-review"')
assert i > 0 and j > i
t = t[:i] + t[j:]
print("OK 删 p-summit section")

# ---------- 2) 删除高胜率候选筛选 section ----------
i = t.find('<section class="page on" id="p-pick"')
j = t.find('<section class="page on" id="p-trade"')
assert i > 0 and j > i
t = t[:i] + t[j:]
print("OK 删 p-pick section")

# ---------- 3) 导航重写 ----------
old_nav_start = t.find('<nav><div class="inner" id="nav">')
old_nav_end = t.find('</nav>', old_nav_start) + len('</nav>')
assert old_nav_start > 0 and old_nav_end > old_nav_start
new_nav = '''<nav><div class="inner" id="nav">
  <button data-p="review" class="on">① 明日龙头</button>
  <button data-p="timing">② 择时配仓</button>
  <button data-p="trade">③ 买入·止盈止损</button>
  <button data-p="backtest">④ 回测验证</button>
  <button data-p="detail">⑤ 逐笔回测</button>
</div></nav>'''
t = t[:old_nav_start] + new_nav + t[old_nav_end:]
print("OK 导航重写")

# ---------- 4) 删除 summit CSS（第一段同名注释到 </style>） ----------
css_marker = "/* ===================== v14 山顶洞人复盘（独立模块） ===================== */"
i = t.find(css_marker)
j = t.find("</style>", i)
assert i > 0 and j > i
t = t[:i] + t[j:]
print("OK 删 summit CSS")

# ---------- 5) 删除 summit JS（剩余同名注释到 </script>\n</body></html>） ----------
i = t.find(css_marker)
j = t.rfind("</script>\n</body></html>")
assert i > 0 and j > i and i < j
t = t[:i].rstrip() + "\n</script>\n</body></html>" + t[j + len("</script>\n</body></html>"):]
print("OK 删 summit JS")

# ---------- 6) 删除 summit 浮层容器 / 数据占位 ----------
rep('<div id="smpop"></div>\n', '', '删 smpop')
rep(', SUMMIT=__SUMMIT__', '', '删 SUMMIT 占位')

# ---------- 7) p-review：龙头预推荐移到决策卡之前（全景 → 龙头推荐 → 决策卡） ----------
lrd_start = t.find('  <div class="card">\n    <h2><span class="no">♛</span> 明日龙头预推荐')
assert lrd_start > 0
lrd_end = t.find('</section>', lrd_start)
assert lrd_end > lrd_start
lr_card = t[lrd_start:lrd_end]
t = t[:lrd_start] + t[lrd_end:]
dc_start = t.find('  <div class="card">\n    <h2><span class="no">▸</span> 次日条件决策卡')
assert dc_start > 0
t = t[:dc_start] + lr_card + t[dc_start:]
print("OK 明日龙头预推荐置顶到全景之后")

# ---------- 8) p-trade：去掉「返回选股列表」按钮，文案更新 ----------
rep('''  <div class="card"><h2><span class="no">③</span> 具体买卖点
    <button id="tp-back" style="float:right;background:var(--panel2);border:1px solid var(--line);color:var(--gold);padding:5px 12px;border-radius:6px;cursor:pointer;font-size:11.5px">← 返回选股列表</button></h2>
    <div class="desc">点击选股页任意候选，查看打板价、半路区间与<b>双层止损位</b>。价格由昨收按涨停幅度推算，止损位基于全量回测优化。</div>''',
    '''  <div class="card"><h2><span class="no">③</span> 买入条件 · 具体买卖点
    </h2>
    <div class="desc">展示最新交易日打分最高的候选：打板价、半路区间与<b>双层止损位</b>。价格由昨收按涨停幅度推算，止损位基于全量回测优化。</div>''', 'p-trade 具体买卖点')
rep('<div class="card"><h2><span class="no">④</span> 卖出模式：3 档止盈 + 2 档止损',
    '<div class="card"><h2><span class="no">④</span> 止盈止损 · 卖出模式：3 档止盈 + 2 档止损', '止盈止损标题')
rep('<section class="page on" id="p-timing" data-step="2">',
    '<section class="page on" id="p-timing" data-step="1">', 'timing step')
rep('<section class="page on" id="p-trade" data-step="4">',
    '<section class="page on" id="p-trade" data-step="2">', 'trade step')
rep('<section class="page on" id="p-backtest" data-step="5">',
    '<section class="page on" id="p-backtest" data-step="3">', 'backtest step')

# ---------- 9) 逐笔回测拆出为独立子模块 p-detail ----------
d_start = t.find('  <div class="card">\n    <h2><span class="no">⑤</span> 逐笔回测明细')
assert d_start > 0
d_end = t.find('</section>', d_start)
assert d_end > d_start
detail_card = t[d_start:d_end]
t = t[:d_start] + t[d_end:]
# 在 p-backtest 结束处分出 p-detail
bt_end = t.find('</section>', t.find('<section class="page on" id="p-backtest"'))
assert bt_end > 0
detail_section = ('</section>\n\n<!-- ========== 子模块：逐笔回测（独立） ========== -->\n'
                  '<section class="page on" id="p-detail" data-step="4">\n'
                  '  <div class="note warn" style="margin-bottom:10px"><b>筛选条件：</b>沿用上方「④ 回测验证」页的<b>全局筛选条</b>（档位/模式/时间段/年份/题材/盈亏/连板），两页数据随筛选实时联动。</div>\n'
                  + detail_card + '</section>')
t = t[:bt_end] + detail_section + t[bt_end + len('</section>'):]
print("OK 逐笔回测拆为 p-detail")

# 序号：回测说明/仓位模拟编号统一
rep('<h2><span class="no">⑤</span> 回测说明', '<h2><span class="no">▸</span> 回测说明', '回测说明序号')

# ---------- 10) JS：删除高胜率筛选相关（保留 renderTrade 默认最新日首位候选） ----------
old_pick_js_start = t.find("let sel=0;  // v8: 需先于 renderPick 初始化")
old_pick_js_end = t.find("function renderTrade(){", old_pick_js_start)
assert old_pick_js_start > 0 and old_pick_js_end > old_pick_js_start
t = t[:old_pick_js_start] + "let sel=0;\n" + t[old_pick_js_end:]

start2 = t.find("$('#sig-list').addEventListener('click'")
end2 = t.find("showPage('trade');});", start2)
assert start2 > 0 and end2 > start2
t = t[:start2] + t[end2 + len("showPage('trade');});\n"):]
# 删除 tp-back 绑定（元素已删）
bt0 = t.find("// v9 买卖点返回按钮：回到选股列表页")
if bt0 > 0:
    bt1 = t.find("\n", t.find("$('#tp-back')", bt0)) + 1
    t = t[:bt0] + t[bt1:]
    print("OK 删 tp-back 绑定")
print("OK 删 pick JS")

# ---------- 11) 标题 / 头部 / 文案 ----------
rep('<title>涨停接力交易系统 v14 · 核心五步 + 山顶洞人复盘</title>',
    '<title>涨停接力交易系统 v15 · 核心流程 + 逐笔回测</title>', 'title')
rep('<span class="badge">v14.0 · 核心五步 + 山顶洞人复盘</span>',
    '<span class="badge">v15.0 · 精简版</span>', 'badge')
rep('复盘 → 择时 → 选股 → 买卖点 → 助攻验证 ｜ 7521 笔逐笔回测(已剔除反包) · 2024-2026 · 仅主板 · 已剔除一字板',
    '复盘 → 择时 → 买入·止盈止损 → 回测 → 逐笔回测 ｜ 7521 笔逐笔回测(已剔除反包) · 2024-2026 · 仅主板 · 已剔除一字板', '头部sub')
rep('''<div class="core">核心链路五步：<b>①明日龙头</b>（按S/A/B/C档推荐，次日验证）→ <b>②择时配仓</b>（阶段定仓位）→ <b>③买入条件</b>（选股+打板/半路价）→ <b>④止盈止损</b>（三档止盈+两档止损）→ <b>⑤回测验证</b>（全局筛选掌控、逐笔带档位）。低开不无脑割（开盘割恶化1.31%）；板数为真实连板（六天五板≠5板，1板=首板不算连板）。<br>另设独立模块 <b>◎ 山顶洞人复盘</b>：赚钱效应状态 / 赚钱效应在哪（强·中·差·一字）/ 空间龙头 / 明日赚钱效应候选。</div>''',
    '''<div class="core">核心链路：<b>①明日龙头</b>（当日市场全景 + 明日龙头预推荐 + 决策卡）→ <b>②择时配仓</b>（阶段定仓位）→ <b>③买入·止盈止损</b>（打板/半路价 + 三档止盈两档止损）→ <b>④回测验证</b>（全局筛选 + 仓位模拟）→ <b>⑤逐笔回测</b>（独立子模块）。低开不无脑割（开盘割恶化1.31%）；板数为真实连板（六天五板≠5板，1板=首板不算连板）。</div>''', '头部core')
rep('涨停接力交易系统 v14 · 核心五步：明日龙头(分档)→择时配仓→买入条件→止盈止损→回测验证 ＋ 独立模块「山顶洞人复盘」 ｜ 已删反包·1板=首板不算连板 · 仅供研究参考，不构成投资建议',
    '涨停接力交易系统 v15 · 明日龙头（全景+预推荐+决策卡）→择时配仓→买入·止盈止损→回测验证→逐笔回测 ｜ 已删反包·1板=首板不算连板 · 仅供研究参考，不构成投资建议', 'footer')

open(dst, "w", encoding="utf-8").write(t)
print("已生成:", dst, round(os.path.getsize(dst) / 1024, 1), "KB")
