/* 市场监控模块 · 山顶洞人复盘（页内子模块，自包含作用域） */
(function(){
  var READY=false;
  function init(){
    if(READY || !window.MONITOR) return;
    READY=true;
    var host=document.getElementById('page-monitor');
    if(!host) return;
    var css="#page-monitor .wrap{\nmax-width:100%;padding:10px 12px 30px\n}\n#page-monitor .sub{\ncolor:var(--dim);font-size:10.5px;margin-bottom:8px\n}\n#page-monitor .sub b{\ncolor:var(--gold)\n}\n#page-monitor .bar{\ndisplay:flex;flex-wrap:wrap;gap:6px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:7px;padding:7px 10px;margin-bottom:7px\n}\n#page-monitor .bar button, #page-monitor .bar select, #page-monitor .bar input{\nbackground:var(--card2);color:var(--text);border:1px solid var(--line);border-radius:4px;padding:4px 9px;font-size:10.5px;outline:none\n}\n#page-monitor .bar button.on{\nbackground:#2a4d82;border-color:#4d84cc;color:#fff;font-weight:700\n}\n#page-monitor .bar input{\nwidth:130px\n}\n#page-monitor .bar label{\ndisplay:flex;align-items:center;gap:3px;color:var(--dim);font-size:10.5px;cursor:pointer\n}\n#page-monitor .bar .spacer{\nflex:1\n}\n#page-monitor .legend{\nbackground:var(--card);border:1px solid var(--line);border-radius:7px;padding:6px 10px;margin-bottom:7px;max-height:82px;overflow:auto\n}\n#page-monitor .legend .lh{\ncolor:var(--dim);font-size:10px;margin-bottom:4px\n}\n#page-monitor .legend button{\nbackground:transparent;border:1px solid var(--line);border-radius:3px;color:var(--text);padding:1px 6px;margin:0 4px 4px 0;font-size:9.5px;cursor:pointer\n}\n#page-monitor .legend button.on{\nborder-color:var(--gold);background:rgba(240,185,11,.14)\n}\n#page-monitor .legend i{\ndisplay:inline-block;width:8px;height:8px;border-radius:2px;margin-right:4px;vertical-align:middle\n}\n#page-monitor .note{\ncolor:var(--dim2);font-size:9.5px;margin-bottom:7px;line-height:1.6\n}\n#page-monitor .tblbox{\noverflow:auto;border:1px solid var(--line);border-radius:7px;background:var(--card);max-height:82vh\n}\n#page-monitor .mtable{\nwidth:1654px;border-collapse:separate;border-spacing:0;table-layout:fixed;font-size:9.5px\n}\n#page-monitor .mtable th{\nposition:sticky;top:0;z-index:20;color:var(--dim);font-weight:600;text-align:left;padding:5px 4px;\n  border:1px solid var(--line);border-bottom:2px solid #35507a;background:var(--card2);white-space:nowrap\n}\n#page-monitor .mtable td{\npadding:3px 4px;border:1px solid rgba(120,140,170,.22);white-space:normal;word-break:break-word;\n  overflow-wrap:anywhere;line-height:1.45;vertical-align:top\n}\n#page-monitor .mtable td.num, #page-monitor .mtable td.stk-cell{\nwhite-space:nowrap\n}\n#page-monitor .mtable .num{\nfont-variant-numeric:tabular-nums\n}\n#page-monitor tr:nth-child(even) td{\nbackground:rgba(255,255,255,.01)\n}\n#page-monitor tr:hover td{\nbackground:rgba(61,139,255,.05)\n}\n#page-monitor .mtable thead th.fcol, #page-monitor .mtable tbody td.fcol{\nposition:sticky;left:0;z-index:5;background:var(--card)\n}\n#page-monitor .mtable thead th.fcol{\nz-index:25\n}\n#page-monitor .mtable td.fcol{\ntext-align:center\n}\n#page-monitor .mtable .dt{\ncolor:var(--text);font-weight:800;font-size:10.5px;font-variant-numeric:tabular-nums\n}\n#page-monitor .mtable .stg2{\ndisplay:inline-block;margin-left:3px;border-radius:3px;padding:0 3px;font-size:8.5px;font-weight:700;white-space:nowrap\n}\n#page-monitor .mtable .stg2.hot{\ncolor:#fff\n}\n#page-monitor .mtable .stg2.cold{\nbackground:transparent;border:1px solid var(--line);color:var(--dim)\n}\n#page-monitor .tdate .dfear, #page-monitor .dt-cell .dfear{\ndisplay:block;font-size:8px;line-height:1.2;margin-top:1px;font-weight:800;white-space:nowrap;cursor:pointer\n}\n#page-monitor .tdate .dfear:hover{\ntext-decoration:underline;filter:brightness(1.2)\n}\n#page-monitor .mtable .sup-cell{\ncursor:pointer\n}\n#page-monitor .mtable td.sup-cell:hover{\nbackground:rgba(240,185,11,.10)\n}\n#page-monitor .mtable .sup-compress{\ndisplay:inline-block;margin-left:3px;padding:0 3px;border:1px solid rgba(46,189,133,.5);border-radius:3px;color:#2ebd85;font-size:8.5px;font-weight:800\n}\n#page-monitor .mtable td.stk-cell{\ncursor:pointer\n}\n#page-monitor .mtable td.stk-cell:hover{\nbackground:rgba(61,139,255,.12)\n}\n#page-monitor .mtable td.stat-cell{\nfont-size:9px;line-height:1.5\n}\n#page-monitor .mtable .stat-lg{\ncolor:var(--dim2);margin-right:2px\n}\n#page-monitor .mtable .stat-v{\ncursor:pointer;border-bottom:1px dotted transparent;padding:0 1px;border-radius:2px\n}\n#page-monitor .mtable .stat-v:hover{\nborder-bottom-color:currentColor;background:rgba(255,255,255,.08)\n}\n#page-monitor .mtable .stat-sep{\ncolor:var(--dim2);margin:0 2px\n}\n#page-monitor .mtable .stat-row{\ndisplay:inline-block\n}\n#page-monitor .mtable .pe-v{\ncursor:pointer;border-bottom:1px dotted transparent\n}\n#page-monitor .mtable .pe-v:hover{\nborder-bottom-color:currentColor\n}\n#page-monitor .c-up{\ncolor:var(--up)\n}\n#page-monitor .c-down{\ncolor:var(--down)\n}\n#page-monitor .c-gold{\ncolor:var(--gold)\n}\n#page-monitor .lead-name{\ncolor:#f5455c!important;font-weight:800\n}\n#page-monitor em.sp{\nfont-style:normal;font-size:8.5px;margin-left:2px;border-radius:2px;padding:0 3px;font-weight:700;white-space:nowrap;display:inline-block\n}\n#page-monitor .sp.sp-yz{\nbackground:rgba(245,69,92,.24);color:#ff9aa8\n}\n#page-monitor .sp.sp-yz-star{\nbackground:rgba(245,69,92,.34);color:#ffc2cc;border:1px solid var(--gold);font-weight:800\n}\n#page-monitor .sp.sp-dt{\nbackground:rgba(165,94,234,.24);color:#d9b8ff\n}\n#page-monitor .sp.sp-pt{\nbackground:rgba(61,139,255,.2);color:#9fc6ff\n}\n#page-monitor .sp.sp-lt{\nbackground:rgba(46,189,133,.22);color:#8ce3bf\n}\n#page-monitor .sp.sp-zq{\nbackground:rgba(255,122,69,.22);color:#ffbd9e\n}\n#page-monitor .sp.sp-dk{\nbackground:#26303f;color:#9aa6b8\n}\n#page-monitor .sp.sp-zt{\nbackground:rgba(240,185,11,.22);color:#f6db86\n}\n#page-monitor .sp.sp-zb{\nbackground:rgba(245,69,92,.18);color:#ff8b9a;border:1px solid rgba(245,69,92,.45)\n}\n#page-monitor .nmlist{\ndisplay:flex;flex-wrap:wrap;gap:2px 6px;align-items:baseline\n}\n#page-monitor .nm{\ndisplay:inline-block;cursor:pointer;white-space:nowrap;line-height:1.45\n}\n#page-monitor .nm.bold{\nfont-weight:800;text-decoration:underline;text-decoration-color:var(--gold);text-underline-offset:2px\n}\n#page-monitor .nm.hit{\nbackground:rgba(240,185,11,.18);border-radius:3px;padding:0 2px\n}\n#page-monitor .nm .hb{\nfont-style:normal;font-size:8px;font-weight:700;margin-left:2px;opacity:.85;color:var(--gold)\n}\n#page-monitor .nm .zb{\nfont-style:normal;font-size:8px;font-weight:800;margin-left:2px;color:#ff8b9a\n}\n#page-monitor .empty{\ncolor:var(--dim2);font-size:9px\n}\n#page-monitor .eg{\ndisplay:block;margin:0 0 3px 0;line-height:1.55\n}\n#page-monitor .eg .gt{\nfont-weight:800;font-size:9px;display:inline-block;margin-right:2px;cursor:pointer;text-decoration:underline dotted rgba(255,255,255,.35)\n}\n#page-monitor .eg .ztc{\nfont-weight:700;font-size:8.5px;opacity:.9;margin-left:3px;padding:0 3px;border-radius:2px;background:rgba(0,0,0,.28);color:#fff;white-space:nowrap\n}\n#page-monitor .lim-cell{\ntext-align:center;font-size:9.5px;white-space:nowrap\n}\n#page-monitor .lim-cell b{\nfont-size:10.5px;color:var(--text)\n}\n#page-monitor .lim-cell span{\nfont-size:8.5px\n}\n#page-monitor .eg .es{\ndisplay:inline-block;margin:0 5px 1px 0;font-size:9.5px;cursor:pointer;white-space:nowrap\n}\n#page-monitor .eg .es.bold{\nfont-weight:800\n}\n#page-monitor .sep{\ncolor:var(--dim2);margin:0 1px\n}\n#page-monitor .tcards{\ndisplay:flex;flex-wrap:nowrap;gap:3px;overflow-x:auto;padding:1px 0;cursor:grab\n}\n#page-monitor .tcards::-webkit-scrollbar{\nheight:4px\n}\n#page-monitor .tcards::-webkit-scrollbar-thumb{\nbackground:#26314a;border-radius:2px\n}\n#page-monitor .tcards.dragging{\ncursor:grabbing;user-select:none\n}\n#page-monitor .tcard{\ndisplay:inline-flex;flex-direction:column;align-items:flex-start;flex:0 0 auto;box-sizing:border-box;width:66px;\n  border-radius:4px;padding:2px 4px;cursor:pointer;border:1px solid rgba(255,255,255,.14);\n  font-size:8.5px;line-height:1.2;color:#151a21;transition:opacity .15s\n}\n#page-monitor .tcard.earn{\nbox-shadow:inset 0 0 0 2px #f0b90b,0 0 8px rgba(240,185,11,.35)\n}\n#page-monitor .tcard.full{\nborder-color:var(--gold)!important;box-shadow:0 0 0 1px var(--gold),0 0 8px rgba(240,185,11,.45)\n}\n#page-monitor .tcard.dim{\nopacity:.14\n}\n#page-monitor .tcard .r1, #page-monitor .tcard .r2, #page-monitor .tcard .r3, #page-monitor .tcard .r4{\ndisplay:flex;align-items:center;gap:2px;max-width:100%;line-height:1.25;flex-wrap:wrap\n}\n#page-monitor .tcard .nm{\nfont-weight:700;font-size:9px;max-width:100%;white-space:normal;word-break:break-all;line-height:1.25;\n  letter-spacing:.2px;border-bottom:1px solid rgba(21,26,33,.26);padding-bottom:1px\n}\n#page-monitor .tcard .ct{\nfont-weight:600;font-size:8px;opacity:.82;white-space:nowrap\n}\n#page-monitor .tcard .stt{\ndisplay:inline-block;background:rgba(0,0,0,.28);color:#fff;border-radius:3px;padding:0 3px;font-size:7.5px;white-space:nowrap\n}\n#page-monitor .tcard .brkt{\ndisplay:inline-block;background:rgba(46,189,133,.9);color:#06281c;border-radius:3px;padding:0 3px;font-size:7.5px;font-weight:800;white-space:nowrap;margin-left:2px\n}\n#page-monitor .tcard .ld{\nfont-weight:800;font-size:8px;max-width:100%;white-space:normal;word-break:break-all;line-height:1.25\n}\n#page-monitor .tcard .ld em{\nfont-style:normal;font-weight:500;font-size:7.5px;opacity:.75;margin-left:1px\n}\n#page-monitor .tcard .lad{\nfont-variant-numeric:tabular-nums;font-weight:700;font-size:7.5px;opacity:.75;white-space:normal;word-break:break-all;\n  cursor:pointer;text-decoration:underline dotted rgba(255,255,255,.45);text-underline-offset:2px\n}\n#page-monitor .tcard .lad:hover{\nopacity:1;color:#fff\n}\n#page-monitor .tcard .src-ths{\nfont-size:7px;opacity:.75\n}\n#page-monitor .mmask{\ndisplay:none;position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:98\n}\n#page-monitor .mpop{\ndisplay:none;position:fixed;z-index:99;background:#131c2c;border:1px solid #46629a;border-radius:9px;\n  box-shadow:0 18px 52px rgba(0,0,0,.72);width:min(720px,95vw);max-height:84vh;overflow:auto;padding:12px 14px;font-size:11px\n}\n#page-monitor .bw-close{\nposition:absolute;top:8px;right:10px;z-index:5;background:#8a2233;border:1px solid #f5455c;color:#fff;\n  font-size:11px;font-weight:800;padding:2px 8px;border-radius:4px;cursor:pointer\n}\n#page-monitor .mpop h4{\nmargin:0 0 6px;font-size:14px;color:#fff;padding-right:70px\n}\n#page-monitor .mpop .ph{\ncolor:var(--dim);font-size:10px;margin-bottom:8px;line-height:1.65\n}\n#page-monitor .mpop .ph b{\ncolor:var(--text)\n}\n#page-monitor .kv{\ndisplay:flex;flex-wrap:wrap;gap:5px;margin:6px 0 9px\n}\n#page-monitor .kv span{\nbackground:var(--card2);border:1px solid var(--line);border-radius:4px;padding:2px 6px;font-size:10px\n}\n#page-monitor .kv span b{\ncolor:#fff\n}\n#page-monitor .lrow{\ndisplay:flex;align-items:flex-start;gap:8px;border-top:1px solid #25334d;padding:5px 0\n}\n#page-monitor .lbd{\nwidth:78px;flex:none;color:var(--gold);font-weight:700;font-size:10.5px\n}\n#page-monitor .lbd em{\ndisplay:inline-block;font-style:normal;font-size:9px;color:var(--dim);margin-left:3px\n}\n#page-monitor .lbd em.lead{\ncolor:var(--up)\n}\n#page-monitor .lstk{\nflex:1;display:flex;flex-wrap:wrap;gap:4px\n}\n#page-monitor .lstk .s{\npadding:2px 6px;border-radius:4px;background:rgba(255,255,255,.04);border:1px solid currentColor;font-size:10.5px;cursor:pointer;white-space:nowrap\n}\n#page-monitor .lstk .s.zb{\nborder-style:dashed;background:rgba(245,69,92,.09)\n}\n#page-monitor .lstk .s.hit{\nbox-shadow:0 0 0 2px rgba(240,185,11,.8);background:rgba(240,185,11,.12)\n}\n#page-monitor .lstk .s b{\nfont-weight:400\n}\n#page-monitor .lstk .s b.bold{\nfont-weight:800\n}\n#page-monitor .lfoot{\nmargin-top:8px;padding-top:6px;border-top:1px solid #25334d;color:var(--dim);font-size:9.5px;line-height:1.6\n}\n#page-monitor .tline{\nwidth:100%;border-collapse:collapse;font-size:10px;margin-top:6px\n}\n#page-monitor .tline th, #page-monitor .tline td{\nborder-bottom:1px solid #25334d;padding:4px 6px;text-align:left\n}\n#page-monitor .tline th{\ncolor:var(--dim);background:var(--card2)\n}\n#page-monitor .stg4{\ndisplay:inline-block;border-radius:3px;padding:0 4px;font-size:9.5px;font-weight:700;white-space:nowrap\n}\n#page-monitor .stg-启动{\ncolor:#f2f6ff\n}\n#page-monitor .stg-加强{\ncolor:#f5455c\n}\n#page-monitor .stg-转弱{\ncolor:#2ebd85\n}\n#page-monitor .stg-反复{\ncolor:#f0b90b\n}";
    var st=document.createElement('style'); st.id='monitor-ui-css'; st.textContent=css;
    document.head.appendChild(st);
    host.innerHTML="<div class=\"mwrap\">\n<h1>市场监控明细表 <small>接力情绪 × 题材炒作合并 · 涨跌停统计</small></h1>\n<div class=\"sub\">日期右侧为同花顺涨跌停板统计（括号为较上一交易日增减）· 覆盖 <b id=\"mrng\"></b> · 个股名称以顿号分隔，开收涨幅按新浪不复权日K全量校准，点击任意个股浮窗显示开收涨幅/形态/题材梯队（含炸板股）</div>\n<div class=\"bar\">\n  <span id=\"mrngbtns\"></span>\n  <select id=\"mthemeSel\"><option value=\"\">全部题材</option></select>\n  <input id=\"mq\" placeholder=\"搜索个股/代码\">\n  <label><input type=\"checkbox\" id=\"monlyBold\"> 只看次日连板加粗</label>\n  <span class=\"spacer\"></span>\n  <span id=\"mcnt\" style=\"color:var(--dim);font-size:10.5px\"></span>\n</div>\n<div class=\"legend\"><div class=\"lh\">题材固定色图例（点击只看该题材，再点取消）</div><div id=\"mlg\"></div></div>\n<div class=\"note\">日期右侧 <b>2 列</b>为同花顺当日涨停/跌停家数（括号为较上一交易日增减）；其后复制山顶洞人接力情绪明细表（阶段/情绪温度、空间压制、空间龙头、当日板数、昨板晋级率、昨板均溢价、昨赚钱均涨）；再后为 2板 / 3板 / 4板及以上 / 每日赚钱效应股，个股以<b>顿号</b>隔开、先按高度再按涨停时间升序，<b>4板及以上与赚钱效应股名称后标连板高度</b>，赚钱效应题材后仅写该题材涨停数，次日继续连板加粗并往前追溯；最后一列为题材炒作横向卡片（一个题材一个单元格，★赚=有赚钱效应题材，金框=梯队完整）。<b>炸板股在题材梯队列表中展示</b>（点击个股/梯队查看，带「炸板」标记与开收涨幅）。所有个股颜色跟随题材固定色。</div>\n<div class=\"tblbox\"><table class=\"mtable\" id=\"mT\">\n<colgroup>\n<col style=\"width:74px\"><col style=\"width:76px\"><col style=\"width:76px\"><col style=\"width:66px\"><col style=\"width:112px\"><col style=\"width:94px\">\n<col style=\"width:110px\"><col style=\"width:110px\"><col style=\"width:66px\"><col style=\"width:108px\">\n<col style=\"width:108px\"><col style=\"width:128px\"><col style=\"width:190px\"><col style=\"width:430px\">\n</colgroup>\n<thead><tr>\n<th class=\"fcol\">日期</th><th>涨停（较昨）</th><th>跌停（较昨）</th><th>空间压制</th><th>空间龙头（连板）</th><th>当日板数</th>\n<th>昨板晋级率</th><th>昨板均溢价</th><th>昨赚钱均涨</th>\n<th>2板</th><th>3板</th><th>4板及以上</th><th>每日赚钱效应股</th><th>题材炒作（横向 · 一题材一格）</th>\n</tr></thead><tbody id=\"mtb\"></tbody></table></div>\n</div>\n<div class=\"mmask\" id=\"mmask\"></div>\n<div class=\"mpop\" id=\"mpop\"><button class=\"bw-close\" id=\"mpopx\">✕ 关闭</button><div id=\"popc\"></div></div>";
    
var MON=window.MONITOR;;
var DAYS=MON.days,COLORS=MON.colors,RANKS=MON.ranks,C=MON.color;
var STAGE_SOLID={'节点':'#9fe3e0','补涨':'#ffd24a','突破':'#f5455c','主升':'#a55eea'};
var STAGE_TXT={'节点':'#1f4f4c','补涨':'#5a4300','突破':'#fff','主升':'#fff'};
var RELAY_LB_COLOR={'2':C.blue,'3':C.gold,'4p':C.up};
var RANGE=30,THEME='',QUERY='',ONLYBOLD=false;
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function col(th){return th&&th!=='未归类'?(COLORS[th]||'#8ba0c0'):'#7c8aa3';}
function pct(v){if(v==null||isNaN(v))return '<span style="color:var(--dim2)">—</span>';var c=v>0?'c-up':(v<0?'c-down':'');return '<span class="'+c+'">'+(v>0?'+':'')+Number(v).toFixed(2)+'%</span>';}
function limCell(n,diff){if(n==null)return '<td class="lim-cell num" style="color:var(--dim2)">—</td>';var dd=(diff==null?'':'(<span class="'+(diff>0?'c-up':(diff<0?'c-down':''))+'">'+(diff>0?'+':'')+diff+'</span>)');return '<td class="lim-cell num" title="同花顺口径 · 较上一交易日 '+(diff==null?'无对比':(diff>0?'+':'')+diff)+' 家"><b>'+n+'</b> '+dd+'</td>';}
var SP_CLS={'一字':'sp-yz-star','赚T':'sp-zq','赚钱':'sp-zq','地天':'sp-dt','普通':'sp-pt','长腿':'sp-lt','低开':'sp-dk','炸板':'sp-zb'};
function shCls(s){return SP_CLS[s]||'sp-pt';}
function shName(s){return s==='赚T'?'赚钱':(s||'');}
function fmtDate(d){return d.slice(5);}
function initBar(){
  document.getElementById('mrng').textContent=DAYS[0].f+' ~ '+DAYS[DAYS.length-1].f+'（'+DAYS.length+'个交易日）';
  var bs=[[30,'近30日'],[60,'近60日'],[90,'近90日'],[9999,'2026全年']];
  document.getElementById('mrngbtns').innerHTML=bs.map(function(x){return '<button data-n="'+x[0]+'" class="'+(RANGE===x[0]?'on':'')+'">'+x[1]+'</button>';}).join('');
  document.querySelectorAll('#mrngbtns button').forEach(function(b){b.onclick=function(){RANGE=+b.dataset.n;render();};});
  var sel=document.getElementById('mthemeSel');
  sel.innerHTML='<option value="">全部题材</option>'+Object.keys(RANKS).sort(function(a,b){return RANKS[a]-RANKS[b];}).map(function(k){return '<option value="'+esc(k)+'">'+esc(k)+'</option>';}).join('');
  sel.onchange=function(){THEME=sel.value;render();};
  document.getElementById('mq').oninput=function(){QUERY=this.value.trim();render();};
  document.getElementById('monlyBold').onchange=function(){ONLYBOLD=this.checked;render();};
  document.getElementById('mpopx').onclick=closePop;document.getElementById('mmask').onclick=closePop;
}
function mkLegend(list){
  var m={};list.forEach(function(d){d.tcards.forEach(function(t){m[t.n]=(m[t.n]||0)+1;});});
  var keys=Object.keys(m).sort(function(a,b){return m[b]-m[a]||RANKS[a]-RANKS[b];}).slice(0,60);
  document.getElementById('mlg').innerHTML=keys.map(function(k){
    return '<button data-th="'+esc(k)+'" class="'+(THEME===k?'on':'')+'"><i style="background:'+col(k)+'"></i>'+esc(k)+' <span style="color:var(--dim2)">'+m[k]+'</span></button>';
  }).join('');
  document.querySelectorAll('#mlg button').forEach(function(b){b.onclick=function(){
    THEME=(THEME===b.dataset.th?'':b.dataset.th);document.getElementById('mthemeSel').value=THEME;render();};});
}
function match(r){
  if(THEME&&r.th!==THEME)return false;
  if(ONLYBOLD&&!r.bold)return false;
  if(QUERY&&r.n.indexOf(QUERY)<0&&r.c.indexOf(QUERY)<0)return false;
  return true;
}
/* 列表个股：只显示名称（4板及以上、赚钱效应股附连板高度标记） */
function nmHtml(r,d,extra,allHb){
  var c=col(r.th),b=r.bold?' bold':'';
  var tip=r.n+' · '+r.b+'板 · '+r.th+(r.t?' · '+r.t:'')+' · 形态 '+(r.sh||'—')+
          ' · 开'+(r.op==null?'—':r.op+'%')+' 收'+(r.cl==null?'—':r.cl+'%')+(r.bold?' · 次日继续连板':'')+'｜点击查看个股详情与当日题材梯队';
  return '<span class="nm'+b+(extra||'')+'" style="color:'+c+'" data-c="'+r.c+'" data-n="'+esc(r.n)+'" data-d="'+d+'" data-th="'+esc(r.th)+'" title="'+esc(tip)+'">'+
    esc(r.n)+((allHb||r.b>=4)?'<em class="hb">'+r.b+'板</em>':'')+(r.zb?'<em class="zb">炸</em>':'')+'</span>';
}
function joinNm(arr,d,allHb){
  return arr.map(function(r){return nmHtml(r,d,'',allHb);}).join('<span class="sep">、</span>')||'<span class="empty">—</span>';
}
function statCells(d){
  if(!d.cur)return '<td>—</td><td>—</td><td>—</td>';
  var f=(obj,cls,k)=>['2','3','4p'].map(function(g,i){
    var lb=['2板','3板','4+'][i],v=obj[g],c=cls?(cls[g]||''):'';
    return '<span class="stat-row">'+(i?'<span class="stat-sep">·</span>':'')+
      '<span class="stat-lg" style="color:'+RELAY_LB_COLOR[g]+'">'+lb+'</span>'+
      '<span class="stat-v '+c+'" data-t="'+d.d+'" data-g="'+g+'" data-k="'+k+'" title="点击看个股明细">'+esc(v)+'</span></span>';
  }).join('');
  return '<td class="stat-cell">'+f(d.cur,'','cur')+'</td>'+
         '<td class="stat-cell">'+f(d.promo,d.promoC,'promo')+'</td>'+
         '<td class="stat-cell">'+f(d.avg,d.avgC,'avg')+'</td>';
}
function fearTag(d){
  var f=d.fear; if(!f)return '';
  return '<span class="dfear" data-d="'+d.d+'" style="color:'+f.color+'" title="'+fmtDate(d.d)+' 当日情绪：'+f.name+'（历史'+f.p+'%分位）· 收盘涨停 '+f.close+' 只 · 次日：'+f.act+'｜点击查看情绪说明">'+f.short+' '+f.close+'</span>';
}
function tcardHtml(t,d){
  var full=t.full?' full':'',earn=t.earn?' earn':'';
  var lead=t.leader?'<span class="r3"><span class="ld lad" data-lad="1" data-th="'+esc(t.n)+'" data-d="'+d.d+'" title="点击查看 '+fmtDate(d.d)+'「'+esc(t.n)+'」当日板块梯队">'+esc(t.leader.n)+(t.leader.b>=2?'<em>'+t.leader.b+'板</em>':'<em>首板</em>')+(t.leader.s?'<em class="sp '+shCls(t.leader.s)+'">'+esc(t.leader.s)+'</em>':'')+'</span></span>':'';
  return '<div class="tcard'+earn+full+(THEME&&THEME!==t.n?' dim':'')+'" data-th="'+esc(t.n)+'" data-d="'+d.d+'" style="background:'+t.col+'" title="【'+esc(t.n)+'】'+(t.earn?'★赚钱效应题材 · ':'')+'点击查看连续炒作线路图 · '+(t.lad||'—')+(t.full?'（龙头+中位+首板齐全）':'')+'">'+
    '<span class="r1"><span class="nm">'+esc(t.n)+'</span>'+(t.earn?'<em style="color:#ffd24a;font-weight:800;font-size:9px">★赚</em>':'')+'</span>'+
    '<span class="r2"><span class="ct">'+t.cnt+'只</span>'+(t.st?'<span class="stt">'+esc(t.st)+'</span>':'')+(t.brkN?'<span class="brkt">断'+t.brkN+'</span>':'')+'</span>'+
    lead+(t.lad?'<span class="r4"><span class="lad" data-lad="1" data-th="'+esc(t.n)+'" data-d="'+d.d+'">'+(t.full?'★':'')+esc(t.lad)+'</span></span>':'')+
    (t.src==='ths'?'<span class="src-ths">※同花顺</span>':'')+'</div>';
}
function render(){
  var list=RANGE>=9999?DAYS:DAYS.slice(-RANGE);
  mkLegend(list);
  var html='',shown=0;
  list.slice().reverse().forEach(function(d){
    var r2=d.rows.filter(function(x){return x.b===2&&match(x);});
    var r3=d.rows.filter(function(x){return x.b===3&&match(x);});
    var r4=d.rows.filter(function(x){return x.b>=4&&match(x);});
    var earn=d.earn.filter(match);
    var tc=THEME?d.tcards.filter(function(t){return t.n===THEME;}):d.tcards;
    if(!r2.length&&!r3.length&&!r4.length&&!earn.length&&!tc.length)return;
    shown++;
    var hot=d.stage==='突破'||d.stage==='主升';
    var stg=d.stage?'<span class="stg2 '+(hot?'hot':'cold')+'" style="background:'+(STAGE_SOLID[d.stage]||C.blue)+';color:'+(STAGE_TXT[d.stage]||'#fff')+'">'+(d.stage==='突破'?'🔥':'')+esc(d.stage)+'</span>':'';
    var sup;
    if(hot) sup='<span style="color:'+(d.stage==='突破'?C.up:'#b07cf0')+';font-weight:bold">'+esc(d.stage)+' '+(d.space||0)+'板</span>';
    else if(d.sup!=null) sup='<span class="c-gold">'+d.sup+'板 ▾</span>'+(d.supTrend==='compress'?'<span class="sup-compress">压缩</span>':'');
    else sup='<span style="color:var(--dim2)">—</span>';
    var sf=d.sf.map(function(s){
      var sh=s.s?(s.s==='一字'?'<em class="sp sp-yz-star">一字</em>':'<em class="sp '+shCls(s.s)+'">'+esc(s.s)+'</em>'):'';
      return '<span class="nm" style="color:'+(s.th?col(s.th):'#fff')+'" data-c="'+s.c+'" data-n="'+esc(s.n)+'" data-d="'+d.d+'" data-th="'+esc(s.th||'未归类')+'"><b>'+esc(s.n)+'</b><em class="hb" style="color:'+C.up+'">'+s.b+'板</em></span>'+sh;
    }).join(' ') || '<span class="empty">—</span>';
    var eg={};earn.forEach(function(r){(eg[r.th]||(eg[r.th]=[])).push(r);});
    var earnHtml=Object.keys(eg).sort(function(a,b){return RANKS[a]-RANKS[b];}).map(function(th){
      var arr=eg[th].sort(function(a,b){return b.b-a.b||(a.t||'99:99').localeCompare(b.t||'99:99');});
      var ztCnt=(d.lad[th]&&d.lad[th].cnt)||arr.length;
      return '<div class="eg" style="color:'+col(th)+'"><span class="gt" data-th="'+esc(th)+'" data-d="'+d.d+'">'+esc(th)+'</span><em class="ztc">'+ztCnt+'</em>：'+
        joinNm(arr,d.d,true)+'</div>';
    }).join('')||'<span class="empty">—</span>';
    html+='<tr data-dt="'+d.d+'">'+
      '<td class="fcol dt-cell"><div class="dt">'+fmtDate(d.f)+'</div>'+stg+fearTag(d)+'</td>'+
      limCell(d.ztN,d.ztDiff)+limCell(d.dtN,d.dtDiff)+
      '<td class="sup-cell num" data-di="'+d.d+'">'+sup+'</td>'+
      '<td class="stk-cell">'+sf+'</td>'+
      statCells(d)+
      '<td class="stat-cell">'+(d.pe&&d.pe.n?'<span class="pe-v '+d.pe.cls+'" data-d="'+d.d+'" title="点击看昨日('+fmtDate(d.pe.prev)+')赚钱效应股明细">'+esc(d.pe.txt)+'</span>':'<span style="color:var(--dim2)">—</span>')+'</td>'+
      '<td>'+joinNm(r2,d.d)+'</td>'+
      '<td>'+joinNm(r3,d.d)+'</td>'+
      '<td>'+joinNm(r4,d.d)+'</td>'+
      '<td>'+earnHtml+'</td>'+
      '<td>'+(tc.length?'<div class="tcards">'+tc.map(function(t){return tcardHtml(t,d);}).join('')+'</div>':'<span class="empty">无</span>')+'</td>'+
      '</tr>';
  });
  document.getElementById('mtb').innerHTML=html||'<tr><td colspan="14" style="text-align:center;padding:30px;color:var(--dim2)">当前筛选无数据</td></tr>';
  document.getElementById('mcnt').textContent='显示 '+shown+' / '+list.length+' 个交易日';
  bind();
}
function bind(){
  document.querySelectorAll('.nm[data-c],.eg .gt').forEach(function(el){el.onclick=function(ev){ev.stopPropagation();
    if(el.dataset.c){openStock(ev,el.dataset.d,el.dataset.c,el.dataset.n,el.dataset.th);}
    else{THEME=(THEME===el.dataset.th?'':el.dataset.th);document.getElementById('mthemeSel').value=THEME;render();}};});
  document.querySelectorAll('.tcard').forEach(function(el){el.onclick=function(ev){ev.stopPropagation();
    if(el.closest('.tcards')&&el.closest('.tcards')._moved)return;
    if(el.dataset.lad){openLad(el.dataset.d,el.dataset.th,'',ev);return;}
    openThPop(el.dataset.th,ev);};});
  document.querySelectorAll('.tcard .lad').forEach(function(el){el.onclick=function(ev){ev.stopPropagation();ev.preventDefault();
    if(el.closest('.tcards')&&el.closest('.tcards')._moved)return;
    openLad(el.dataset.d,el.dataset.th,'',ev);};});
  document.querySelectorAll('.stat-v').forEach(function(el){el.onclick=function(ev){ev.stopPropagation();openStat(ev,el.dataset.t,el.dataset.g,el.dataset.k);};});
  document.querySelectorAll('.pe-v').forEach(function(el){el.onclick=function(ev){ev.stopPropagation();openPrevEarn(ev,el.dataset.d);};});
  document.querySelectorAll('.dfear').forEach(function(el){el.onclick=function(ev){ev.stopPropagation();openFear(ev,el.dataset.d);};});
  document.querySelectorAll('.sup-cell').forEach(function(el){el.onclick=function(ev){ev.stopPropagation();openSup(ev,el.dataset.di);};});
  // 题材卡横向拖动
  document.querySelectorAll('.tcards').forEach(function(box){
    var sx=0,sl=0,moved=false;
    box.onpointerdown=function(e){sx=e.clientX;sl=box.scrollLeft;moved=false;};
    box.onpointermove=function(e){if(e.buttons!==1)return;var dx=e.clientX-sx;if(Math.abs(dx)>5)moved=true;box.scrollLeft=sl-dx;};
    box.onpointerup=function(){box._moved=moved;setTimeout(function(){box._moved=false;},80);};
  });
}
function getDay(d){return DAYS.find(function(x){return x.d===d;});}
function showPop(html,ev){
  var pop=document.getElementById('mpop');pop.innerHTML='<button class="bw-close" id="mpopx">✕ 关闭</button>'+html;pop.style.display='block';
  document.getElementById('mmask').style.display='block';
  document.getElementById('mpopx').onclick=closePop;
  var W=window.innerWidth,H=window.innerHeight;
  var x=(ev&&ev.clientX?ev.clientX:W/2)+12,y=(ev&&ev.clientY?ev.clientY:H/2)-30;
  pop.style.left=Math.max(8,Math.min(x,W-pop.offsetWidth-10))+'px';
  pop.style.top=Math.max(8,Math.min(y,H-pop.offsetHeight-10))+'px';
}
function closePop(){document.getElementById('mpop').style.display='none';document.getElementById('mmask').style.display='none';}
/* 个股详情 + 所属题材当日梯队 */
function openStock(ev,d,code,name,th){
  var day=getDay(d);if(!day)return;
  var rec=null;
  ['rows','zbs','earn'].forEach(function(k){day[k].forEach(function(r){if(r.c===code&&!rec)rec=r;});});
  if(!rec)rec={c:code,n:name,b:0,t:'',th:th||'未归类',sh:'',op:null,cl:null,bold:0,zb:0};
  var c=col(rec.th),info='<h4>'+esc(rec.n)+' <span style="font-size:10px;color:var(--dim)">'+esc(code)+'</span></h4>'+
    '<div class="ph">'+fmtDate(d)+' · 所属题材：<b style="color:'+c+'">'+esc(rec.th)+'</b>'+(day.stage?' · 市场阶段 <b>'+esc(day.stage)+'</b>':'')+' · 空间高度 <b>'+(day.space||'—')+'板</b>'+(day.note?' · '+esc(day.note):'')+'</div>'+
    '<div class="kv"><span>冲击板位 <b>'+rec.b+'板</b></span><span>涨停时间 <b>'+esc(rec.t||'—')+'</b></span>'+
    '<span>涨停形态 <b>'+esc(rec.sh||'—')+(rec.zb?'（炸板）':'')+'</b></span>'+
    '<span>开盘涨幅 <b>'+pct(rec.op)+'</b></span><span>收盘涨幅 <b>'+pct(rec.cl)+'</b></span>'+
    '<span>次日继续连板 <b>'+(rec.bold?'是（已往前追溯加粗）':'否')+'</b></span></div>';
  var lad=day.lad[rec.th];
  if(!lad){
    var fb=day.rows.filter(function(r){return r.th===rec.th;}).map(function(r){return {c:r.c,n:r.n,b:r.b,t:r.t,sh:r.sh,op:r.op,cl:r.cl,bold:r.bold,zb:0};})
      .concat(day.zbs.filter(function(r){return r.th===rec.th;}).map(function(r){return {c:r.c,n:r.n,b:r.b,t:r.t,sh:'炸板',op:r.op,cl:r.cl,bold:r.bold,zb:1};}));
    if(fb.length){
      fb.sort(function(a,b){return b.b-a.b||(a.t||'99:99').localeCompare(b.t||'99:99');});
      lad={stg:'',col:c,cnt:fb.filter(function(x){return !x.zb;}).length,zbCnt:fb.filter(function(x){return x.zb;}).length,lst:fb};
    }
  }
  if(lad){
    var boards={},mx=0;
    lad.lst.forEach(function(s){var b=s.b||1;(boards[b]||(boards[b]=[])).push(s);if(b>mx&&!s.zb)mx=b;});
    var bs=Object.keys(boards).map(Number).sort(function(a,b){return b-a;});
    info+='<div class="ph" style="margin-top:4px">当日「<b style="color:'+c+'">'+esc(rec.th)+'</b>」题材梯队 · 阶段 <b class="stg-'+esc(lad.stg||'')+'">'+esc(lad.stg||'—')+'</b> · 涨停 <b>'+(lad.cnt||0)+'</b> 只'+(lad.zbCnt?' · 炸板 <b style="color:var(--up)">'+lad.zbCnt+'</b> 只':'')+' · 梯队 '+bs.join('-')+'</div>';
    info+=bs.map(function(b){
      var arr=boards[b],role=b===mx?'龙头':(b>=2?'助攻':'跟风');
      return '<div class="lrow"><span class="lbd">'+b+'板<em class="'+(b===mx?'lead':'')+'">'+role+'</em></span><span class="lstk">'+
        arr.map(function(s){return '<span class="s'+(s.c===code?' hit':'')+(s.zb?' zb':'')+'" style="color:'+c+'" data-c="'+s.c+'" data-n="'+esc(s.n)+'" data-d="'+d+'" data-th="'+esc(rec.th)+'" title="'+esc(s.n)+' '+s.b+'板 '+esc(s.sh||'—')+' · 开'+s.op+'% 收'+s.cl+'%">'+
          '<b class="'+(s.bold?'bold':'')+'">'+esc(s.n)+'</b>'+(s.sh?'<em class="sp '+shCls(s.sh)+'">'+esc(s.sh)+'</em>':'')+
          (s.t?'<span style="color:var(--dim2);font-size:9px;margin-left:3px">'+esc(s.t)+'</span>':'')+
          '<span style="font-size:9px;color:var(--dim);margin-left:3px">开'+pct(s.op)+' 收'+pct(s.cl)+'</span></span>';}).join('')+'</span></div>';
    }).join('');
    info+='<div class="lfoot">按板位降序、同板位按涨停时间升序；虚线红框＝<b>炸板股</b>；<b>加粗+金下划线</b>＝次日继续连板并往前追溯；一字标注买不进。</div>';
  }else{
    info+='<div class="lfoot">该股当日无复盘题材梯队记录（可能未达入链门槛或未归类）。</div>';
  }
  showPop(info,ev);
  document.querySelectorAll('#mpop .lstk .s').forEach(function(el){el.onclick=function(e){openStock(e,el.dataset.d,el.dataset.c,el.dataset.n,el.dataset.th);};});
}
/* 点击题材卡 → 连续炒作线路图 */
function openThPop(th,ev){
  var rows=DAYS.filter(function(d){return d.tcards.some(function(t){return t.n===th;});}).slice().reverse();
  var c=col(th);
  var html='<h4><span style="color:'+c+'">■ '+esc(th)+'</span> · 连续炒作线路图</h4>'+
    '<div class="ph">共炒作 <b>'+rows.length+'</b> 个交易日 · 点任意当日「梯队」看板块梯队与个股详情</div>'+
    '<table class="tline"><thead><tr><th>日期</th><th>涨停</th><th>阶段</th><th>梯队</th><th>龙头</th><th>赚钱效应</th></tr></thead><tbody>'+
    rows.map(function(d){var t=d.tcards.find(function(x){return x.n===th;});
      return '<tr><td>'+fmtDate(d.f)+'</td><td>'+t.cnt+'只</td><td><span class="stg4 stg-'+esc(t.st||'')+'">'+esc(t.st||'—')+'</span></td>'+
      '<td><span style="color:'+c+';cursor:pointer;text-decoration:underline dotted" data-lad="'+d.d+'">'+esc(t.lad||'—')+'</span></td>'+
      '<td>'+(t.leader?'<span style="cursor:pointer" data-c="'+t.leader.c+'" data-n="'+esc(t.leader.n)+'" data-d="'+d.d+'">'+esc(t.leader.n)+' '+t.leader.b+'板</span>':'—')+'</td>'+
      '<td>'+(t.earn?'<b style="color:var(--gold)">★赚</b>':'—')+'</td></tr>';}).join('')+'</tbody></table>';
  showPop(html,ev);
  document.querySelectorAll('#mpop [data-lad]').forEach(function(el){el.onclick=function(e){openLad(el.dataset.lad,th,'',e);};});
  document.querySelectorAll('#mpop [data-c]').forEach(function(el){el.onclick=function(e){openStock(e,el.dataset.d,el.dataset.c,el.dataset.n,th);};});
}
/* 当日板块梯队浮窗 */
function openLad(d,th,code,ev){
  var day=getDay(d);if(!day)return;
  var lad=day.lad[th],c=col(th);
  if(!lad){showPop('<h4>'+fmtDate(day.f)+' · '+esc(th)+'</h4><div class="ph">当日无复盘梯队记录。</div>',ev);return;}
  var boards={},mx=0;
  lad.lst.forEach(function(s){var b=s.b||1;(boards[b]||(boards[b]=[])).push(s);if(b>mx&&!s.zb)mx=b;});
  var bs=Object.keys(boards).map(Number).sort(function(a,b){return b-a;});
  var html='<h4>'+fmtDate(day.f)+' · <span style="color:'+c+'">'+esc(th)+'</span> · 当日板块梯队</h4>'+
    '<div class="ph">阶段 <b class="stg-'+esc(lad.stg||'')+'">'+esc(lad.stg||'—')+'</b> · 当日涨停 <b>'+(lad.cnt||0)+'</b> 只'+(lad.zbCnt?' · 炸板 <b style="color:var(--up)">'+lad.zbCnt+'</b> 只':'')+' · 最高 <b>'+mx+'</b> 板 · 梯队 '+bs.join('-')+
    '<br>市场阶段 <b>'+esc(day.stage||'—')+'</b> · 空间高度 <b>'+(day.space||'—')+'板</b> · '+esc(day.note||'')+'</div>'+
    bs.map(function(b){
      var arr=boards[b],role=b===mx?'龙头':(b>=2?'助攻':'跟风');
      return '<div class="lrow"><span class="lbd">'+b+'板<em class="'+(b===mx?'lead':'')+'">'+role+'</em></span><span class="lstk">'+
        arr.map(function(s){return '<span class="s'+(s.c===code?' hit':'')+(s.zb?' zb':'')+'" style="color:'+c+'" data-c="'+s.c+'" data-n="'+esc(s.n)+'" data-d="'+d+'" data-th="'+esc(th)+'">'+
          '<b class="'+(s.bold?'bold':'')+'">'+esc(s.n)+'</b>'+(s.sh?'<em class="sp '+shCls(s.sh)+'">'+esc(s.sh)+'</em>':'')+
          (s.t?'<span style="color:var(--dim2);font-size:9px;margin-left:3px">'+esc(s.t)+'</span>':'')+
          '<span style="font-size:9px;color:var(--dim);margin-left:3px">开'+pct(s.op)+' 收'+pct(s.cl)+'</span></span>';}).join('')+'</span></div>';
    }).join('')+'<div class="lfoot">按板位降序、同板位按涨停时间升序；虚线红框＝<b>炸板股</b>；<b>加粗</b>＝次日继续连板并往前追溯；点击个股看详情。</div>';
  showPop(html,ev);
  document.querySelectorAll('#mpop .lstk .s').forEach(function(el){el.onclick=function(e){openStock(e,el.dataset.d,el.dataset.c,el.dataset.n,el.dataset.th);};});
}
/* 统计列点击 */
function openStat(ev,T,g,k){
  var day=getDay(T);if(!day)return;
  var lb={'2':'2板','3':'3板','4p':'4板及以上'}[g];
  var html='<h4>'+fmtDate(day.f)+' · '+lb+(k==='cur'?' 当日板数':(k==='promo'?' 昨板晋级率':' 昨板均溢价'))+'</h4>';
  if(k==='cur'){
    var arr=day.rows.filter(function(r){return (g==='4p'?r.b>=4:r.b===Number(g));});
    html+='<div class="ph">共 <b>'+arr.length+'</b> 只（按板位降序、涨停时间升序）：</div><div class="lstk">'+
      arr.map(function(r){return '<span class="s" style="color:'+col(r.th)+'" data-c="'+r.c+'" data-n="'+esc(r.n)+'" data-d="'+T+'" data-th="'+esc(r.th)+'"><b class="'+(r.bold?'bold':'')+'">'+esc(r.n)+'</b> '+r.b+'板</span>';}).join('')+'</div>';
  }else{
    var st=(day.statNames||{})[g]||{};
    html+='<div class="ph">昨日（'+fmtDate(day.d)+' 的前一交易日）'+lb+'共 <b>'+(st.n||0)+'</b> 只，今日继续涨停 <b>'+(st.promo||0)+'</b> 只，晋级率 <b>'+(st.promoPct==null?'—':Math.round(st.promoPct)+'%')+'</b>，平均溢价 <b>'+(st.avg==null?'—':(st.avg>=0?'+':'')+st.avg.toFixed(1)+'%')+'</b></div><div class="lstk">'+
      (st.names||[]).map(function(x){return '<span class="s" style="color:'+col(x.th)+'" data-c="'+x.c+'" data-n="'+esc(x.n)+'" data-d="'+T+'" data-th="'+esc(x.th||'未归类')+'"><b class="'+(st.names.find(function(y){return y.c===x.c&&y.p})?'':'')+'">'+esc(x.n)+'</b> '+x.b+'板 · 今收'+pct(x.chg)+' · '+(x.p?'晋级':'断板')+'</span>';}).join('')+'</div>';
  }
  showPop(html,ev);
  document.querySelectorAll('#mpop .lstk .s').forEach(function(el){el.onclick=function(e){openStock(e,el.dataset.d,el.dataset.c,el.dataset.n,el.dataset.th);};});
}
function openPrevEarn(ev,d){
  var day=getDay(d),pe=day.pe;if(!pe||!pe.n)return;
  var html='<h4>'+fmtDate(day.f)+' · 昨日（'+fmtDate(pe.prev)+'）赚钱效应股今日表现</h4>'+
    '<div class="ph">共 <b>'+pe.n+'</b> 只 · 平均涨幅 <b>'+esc(pe.txt)+'</b></div><div class="lstk">'+
    (pe.list||[]).map(function(x){return '<span class="s" style="color:'+col(x.theme)+'" data-c="'+x.code+'" data-n="'+esc(x.name)+'" data-d="'+d+'" data-th="'+esc(x.theme||'未归类')+'"><b>'+esc(x.name)+'</b> '+x.boards+'板 · '+pct(x.chg)+'</span>';}).join('')+'</div>';
  showPop(html,ev);
  document.querySelectorAll('#mpop .lstk .s').forEach(function(el){el.onclick=function(e){openStock(e,el.dataset.d,el.dataset.c,el.dataset.n,el.dataset.th);};});
}
function openFear(ev,d){
  var day=getDay(d),f=day.fear;if(!f)return;
  showPop('<h4>'+fmtDate(day.f)+' · 当日情绪温度</h4>'+
    '<div class="ph">档位：<b style="color:'+f.color+'">'+esc(f.name)+'</b> · 涨停家数历史 <b>'+f.p+'%</b> 分位 · 收盘涨停 <b>'+f.close+'</b> 只</div>'+
    '<div class="ph"><b>次日操作建议：</b>'+esc(f.act)+'</div>'+
    '<div class="lfoot">情绪温度＝当日沪深主板收盘涨停家数在历史完整交易日中的分位；乐观≥90%、偏暖≥75%、偏冷≥50%、悲观≥25%、其余恐慌。</div>',ev);
}
function openSup(ev,d){
  var day=getDay(d);
  showPop('<h4>'+fmtDate(day.f)+' · 空间压制</h4><div class="ph">压制高度：<b style="color:var(--gold)">'+(day.sup==null?'—':day.sup+'板')+'</b>'+
    (day.supTrend==='compress'?' <span class="sup-compress">压缩</span>':'')+' · 当日空间高度 <b>'+(day.space||'—')+'板</b> · 市场阶段 <b>'+esc(day.stage||'—')+'</b></div>'+
    '<div class="ph">'+esc(day.note||'')+'</div><div class="lfoot">空间压制＝截至目前断板空间龙头的最高高度；压缩＝最新断板高度低于上一个压制高度（突破的反向）。</div>',ev);
}
initBar();render();

  }
  window.MonitorUI={init:init,get ready(){return READY;}};
})();
