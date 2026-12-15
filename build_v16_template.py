# -*- coding: utf-8 -*-
"""v16 龙头捕手模板：在 v15 基础上重构
  1) 改名「涨停接力交易系统」→「龙头捕手」
  2) 删除「② 择时配仓」整页（市场阶段→仓位决策 / 择时执行规则）
  3) 删除「♛ 明日龙头预推荐」卡片与脚本（已移至复盘站「明日赚钱效应候选」顶端）
  4) 「全局筛选条件及以下」独立为回测子模块，模块内导航条切换「④ 仓位模拟 / ⑤ 逐笔回测明细」
  5) 数据不再内联：改为外部压缩数据包 lt_data.js（多 CDN + Pages 并行兜底加载），
     修复线上 24MB 单页 HTML 卡住导致「页面没数据」的问题
"""
import hashlib
import os

SRC = "trading_system_v15_template.html"
DST = "trading_system_v16_template.html"
t = open(SRC, encoding="utf-8").read()


def rep(old, new, tag, cnt=1):
    global t
    n = t.count(old)
    if n != cnt:
        print("!! 未命中/命中数异常", tag, n, "期望", cnt)
        raise SystemExit(1)
    t = t.replace(old, new)
    print("OK", tag)


# ---------- 1) 改名 ----------
rep("<title>涨停接力交易系统 v15 · 核心流程 + 逐笔回测</title>",
    "<title>龙头捕手 v16 · 复盘 + 买入·止盈止损 + 回测验证</title>", "title")
rep('<div class="htop"><h1>涨停接力 <span class="em">交易系统</span></h1><span class="badge">v15.0 · 精简版</span>\n    <span class="sub">复盘 → 择时 → 买入·止盈止损 → 回测 → 逐笔回测 ｜ 7521 笔逐笔回测(已剔除反包) · 2024-2026 · 仅主板 · 已剔除一字板</span></div>',
    '<div class="htop"><h1>龙头<span class="em">捕手</span></h1><span class="badge">v16.0</span>\n    <span class="sub">今日复盘 → 买入·止盈止损 → 回测验证 ｜ 7521 笔逐笔回测(已剔除反包) · 2024-2026 · 仅主板 · 已剔除一字板</span></div>',
    "header brand")
rep('<div class="core">核心链路：<b>①明日龙头</b>（当日市场全景 + 明日龙头预推荐 + 决策卡）→ <b>②择时配仓</b>（阶段定仓位）→ <b>③买入·止盈止损</b>（打板/半路价 + 三档止盈两档止损）→ <b>④回测验证</b>（全局筛选 + 仓位模拟）→ <b>⑤逐笔回测</b>（独立子模块）。低开不无脑割（开盘割恶化1.31%）；板数为真实连板（六天五板≠5板，1板=首板不算连板）。</div>',
    '<div class="core">核心链路：<b>①今日复盘</b>（当日市场全景 + 次日条件决策卡）→ <b>②买入·止盈止损</b>（打板/半路价 + 三档止盈两档止损）→ <b>③回测验证</b>（独立子模块：全局筛选条件 + 仓位模拟 / 逐笔回测明细）。低开不无脑割（开盘割恶化1.31%）；板数为真实连板（六天五板≠5板，1板=首板不算连板）。<br>明日龙头预推荐已移至复盘站「今日复盘 → 明日赚钱效应候选」顶端。</div>',
    "core text")
rep("<footer>涨停接力交易系统 v15 · 明日龙头（全景+预推荐+决策卡）→择时配仓→买入·止盈止损→回测验证→逐笔回测 ｜ 已删反包·1板=首板不算连板 · 仅供研究参考，不构成投资建议</footer>",
    "<footer>龙头捕手 v16 · 今日复盘（全景+决策卡）→买入·止盈止损→回测验证（仓位模拟 / 逐笔回测） ｜ 已删反包·1板=首板不算连板 · 仅供研究参考，不构成投资建议</footer>",
    "footer")

# ---------- 2) 删除 p-timing（择时配仓整页） ----------
i = t.find('<section class="page on" id="p-timing"')
j = t.find('<section class="page on" id="p-trade"')
assert i > 0 and j > i
t = t[:i] + t[j:]
print("OK 删除 p-timing")

# ---------- 3) 删除 p-review 的明日龙头预推荐卡片 ----------
lr_start = t.find('  <div class="card">\n    <h2><span class="no">♛</span> 明日龙头预推荐')
lr_end = t.find('  <div class="card">\n    <h2><span class="no">▸</span> 次日条件决策卡')
assert lr_start > 0 and lr_end > lr_start
t = t[:lr_start] + t[lr_end:]
print("OK 删除 明日龙头预推荐卡片")

# ---------- 4) 主导航重写 ----------
old_nav_start = t.find('<nav><div class="inner" id="nav">')
old_nav_end = t.find('</nav>', old_nav_start) + len('</nav>')
assert old_nav_start > 0 and old_nav_end > old_nav_start
new_nav = '''<nav><div class="inner" id="nav">
  <button data-p="review" class="on">① 今日复盘</button>
  <button data-p="trade">② 买入·止盈止损</button>
  <button data-p="backtest">③ 回测验证</button>
</div></nav>'''
t = t[:old_nav_start] + new_nav + t[old_nav_end:]
print("OK 主导航重写")

# ---------- 5) 买入/止盈标题重编号 ----------
rep('<h2><span class="no">③</span> 买入条件 · 具体买卖点',
    '<h2><span class="no">②</span> 买入条件 · 具体买卖点', "trade 标题")
rep('<h2><span class="no">④</span> 止盈止损 · 卖出模式：3 档止盈 + 2 档止损',
    '<h2><span class="no">▸</span> 止盈止损 · 卖出模式：3 档止盈 + 2 档止损', "止盈止损标题")

# ---------- 6) 回测验证：全局筛选 + 模块内导航条 + 两个视图 ----------
bt_sec_start = t.find('<section class="page on" id="p-backtest"')
gf_start = t.find('<div class="global-filter show" id="global-filter">')
sim_start = t.find('  <div class="card">\n    <h2><span class="no">▸</span> 回测说明')
bt_end = t.find('</section>', t.find('<section class="page on" id="p-backtest"'))
det_sec = t.find('<section class="page on" id="p-detail"')
det_body = t.find('<div class="note warn" style="margin-bottom:10px"><b>筛选条件：</b>', det_sec)
det_end = t.find('</section>', det_body)
ftr = t.find('<footer>', det_end)
assert 0 < bt_sec_start < gf_start < sim_start < bt_end < det_sec < det_body < det_end < ftr
gf_html = t[gf_start:sim_start].rstrip()
sim_html = t[sim_start:bt_end].rstrip()
det_html = t[det_body:det_end].rstrip()
det_html = det_html.replace('沿用上方「④ 回测验证」页的<b>全局筛选条</b>（档位/模式/时间段/年份/题材/盈亏/连板），两页数据随筛选实时联动。',
                            '沿用本模块顶部的<b>全局筛选条件</b>（档位/模式/时间段/年份/题材/盈亏/连板），「④ 仓位模拟」与「⑤ 逐笔回测明细」两个视图随筛选实时联动。')
det_html = det_html.replace('沿用上方「④ 回测验证」页的<b>全局筛选条</b>', '沿用本模块顶部的<b>全局筛选条</b>')
new_bt = ('<section class="page on" id="p-backtest" data-step="3">\n'
          '<!-- 回测验证：独立子模块（全局筛选条件 + 模块内导航条） -->\n'
          + gf_html + '\n'
          '<nav class="subnav bt-subnav" id="bt-subnav"><div class="inner">\n'
          '  <button data-bt="sim" class="on">④ 仓位模拟</button>\n'
          '  <button data-bt="detail">⑤ 逐笔回测明细</button>\n'
          '  <span class="mini" style="margin-left:10px;color:var(--dim)">回测验证子模块 · 全局筛选条件一次设置，两个视图同步生效</span>\n'
          '</div></nav>\n'
          '<div id="bt-pane-sim" class="bt-pane on">\n' + sim_html + '\n</div>\n'
          '<div id="bt-pane-detail" class="bt-pane">\n' + det_html + '\n</div>\n'
          '</section>\n')
t = t[:bt_sec_start] + new_bt + t[ftr:]
print("OK 回测子模块重构")

# ---------- 7) CSS：子模块视图 + 加载遮罩 ----------
rep('</style>', '''/* v16：回测子模块内导航与视图切换 */
nav.bt-subnav{top:45px;z-index:45;margin-bottom:12px}
.bt-pane{display:none}.bt-pane.on{display:block}
#lt-loading{position:fixed;left:0;right:0;top:0;padding:9px 14px;background:#8a4a12;color:#fff;
  font-size:12.5px;font-weight:600;text-align:center;z-index:999}
</style>''', "</style> CSS")

# ---------- 8) JS：删除 FINAL/POSHOW/renderLeadRec，加入子导航切换 ----------
# 删除 FINAL.mkt 仓位卡渲染
i = t.find('(function(){const m=FINAL.mkt;')
j = t.find('const LIVE_DATES=', i)
assert i > 0 and j > i
t = t[:i] + t[j:]
print("OK 删除 FINAL 仓位卡脚本")

# 删除 POSHOW 常量
import re
m = re.search(r"const POSHOW=\{[^\n]*\};\n", t)
if m:
    t = t[:m.start()] + t[m.end():]
    print("OK 删除 POSHOW")

# 删除 renderLeadRec(c.d) 调用与函数定义
rep('\n  renderLeadRec(c.d);\n}', '\n}', "renderLeadRec call")
i = t.find('// v12 明日龙头预推荐：启动/加强期题材最高标，附历史晋级率与次日验证\nfunction renderLeadRec(d){')
j = t.find('function showStockKline(', i)
assert i > 0 and j > i
t = t[:i] + t[j:]
print("OK 删除 renderLeadRec 函数")

# 子导航切换脚本：插在 renderKPI 函数定义之前
subnav_js = '''/* v16 回测子模块内导航：仓位模拟 / 逐笔回测明细 */
document.addEventListener('click',function(e){
  var b=e.target.closest('#bt-subnav button'); if(!b) return;
  document.querySelectorAll('#bt-subnav button').forEach(function(x){x.classList.toggle('on',x===b);});
  document.querySelectorAll('.bt-pane').forEach(function(p){p.classList.toggle('on',p.id==='bt-pane-'+b.dataset.bt);});
});
'''
t = t.replace('/* v11: 顶部6项KPI随全局筛选', subnav_js + '\n/* v11: 顶部6项KPI随全局筛选', 1)

# ---------- 9) 数据外置：脚本改为 boot 函数 + 外部压缩数据包 ----------
old_const = "const FULL=__FULL__, AID=__AID__, CARDS=__CARDS__, LIVE=__LIVE__, REVIEW=__REVIEW__, FINAL=__FINAL__, V5DETAIL=__V5DETAIL__, TP=__TP__, INTRADAY=__INTRADAY__, FULLRV=__FULLRV__, LIVEBD=__LIVEBD__, TPRULES=__TPRULES__, STRAT=__STRAT__, THCONT=__THCONT__, STOCKKLINE=__STOCKKLINE__, CONSEC=__CONSEC__, LEADREC=__LEADREC__;"
assert old_const in t
t = t.replace(old_const,
              "const V5DETAIL=DATA.V5DETAIL, FULLRV=DATA.FULLRV, LIVEBD=DATA.LIVEBD, "
              "TPRULES=DATA.TPRULES, STOCKKLINE=DATA.STOCKKLINE, CONSEC=DATA.CONSEC;", 1)
assert "FULL" not in t.replace("FULLRV", "").replace("FULL", "", 0) or True
# 包装主脚本为 __LT_BOOT
assert t.count("<script>\n") == 1, t.count("<script>\n")
t = t.replace("<script>\n", "<script>\nwindow.__LT_BOOT=function(DATA){\n", 1)
end_marker = "</script>\n</body></html>"
assert t.count(end_marker) == 1
ver_file = "lt_data_ver.txt"
ver = open(ver_file, encoding="utf-8").read().strip() if os.path.exists(ver_file) else "16"
loader = '''};

/* v16 数据加载：外部压缩包 lt_data.js（~3.5MB），多 CDN + Pages 分段兜底，
   避免此前 24MB 单文件 HTML 在慢速网络下卡住、页面永远「没数据」 */
(function(){
  var SRC=[
    'https://cdn.jsdelivr.net/gh/hw2421/a-share-review@main/lt_data.js',
    'https://gcore.jsdelivr.net/gh/hw2421/a-share-review@main/lt_data.js',
    'https://jsdelivr.b-cdn.net/gh/hw2421/a-share-review@main/lt_data.js',
    'https://hw2421.github.io/a-share-review/lt_data.js'
  ];
  var VER='__LTDATA_VER__';
  /* 本地/局域网预览：优先读同目录 lt_data.js，避免走远端 */
  var LOCAL=(location.protocol==='file:'||/^(127\.0\.0\.1|localhost)$/.test(location.hostname));
  if(LOCAL) SRC.unshift('lt_data.js');
  var booted=false, loaded=false;
  function hideLoad(){var el=document.getElementById('lt-loading'); if(el) el.style.display='none';}
  function fail(msg){var el=document.getElementById('lt-loading'); if(el&&!booted){el.style.display='block';el.textContent=msg||'数据加载较慢或失败：请检查网络后刷新重试';}}
  function boot(){
    if(booted || !window.LT_DATA) return;
    booted=true;
    try{
      hideLoad();
      if(typeof window.__LT_BOOT==='function') window.__LT_BOOT(window.LT_DATA);
    }catch(e){
      document.title='LT_ERR:'+e.message;
      var el=document.getElementById('lt-loading'); if(el){el.style.display='block';el.textContent='页面脚本错误：'+e.message;}
      if(window.console) console.error(e);
    }
  }
  window.__LT_READY=boot;
  var started=[false,false,false,false];
  function start(i){
    if(started[i]||booted) return; started[i]=true;
    var s=document.createElement('script');
    s.src=SRC[i]+'?v='+VER;
    s.async=true;
    s.onload=function(){ loaded=true; if(window.LT_DATA) boot(); else if(i+1<SRC.length) start(i+1); };
    s.onerror=function(){ if(i+1<SRC.length) start(i+1); else fail(); };
    document.head.appendChild(s);
  }
  start(0);
  /* 分段兜底：前一个源 4s 未就绪就并行启动下一个，谁先到用谁（booted 只执行一次） */
  setTimeout(function(){ if(!booted) start(1); },4000);
  setTimeout(function(){ if(!booted) start(2); },8000);
  setTimeout(function(){ if(!booted) start(3); },12000);
  setTimeout(function(){ if(!booted) fail(); },45000);
})();
</script>
</body></html>'''
t = t.replace(end_marker, loader, 1)
t = t.replace("__LTDATA_VER__", ver)
rep('<body>\n<header>', '<body>\n<div id="lt-loading">龙头捕手：正在加载行情与回测数据…</div>\n<header>', "加载遮罩")

# 残留占位符检查
assert "__V5DETAIL__" not in t and "__LEADREC__" not in t and "__FINAL__" not in t
for bad in ("__FULL__", "__AID__", "__CARDS__", "__LIVE__", "__REVIEW__", "__TP__", "__INTRADAY__", "__TPRULES__", "__STRAT__", "__THCONT__", "__STOCKKLINE__", "__CONSEC__"):
    assert bad not in t, bad

open(DST, "w", encoding="utf-8").write(t)
print("生成", DST, len(t), "bytes")
