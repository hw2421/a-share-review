/* 寻龙诀 v2：节点次日新龙头体系（测试版，未推送） */
(function(){
  var $=function(id){return document.getElementById(id);};
  var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
  var fmt=function(v,d){return v==null||v===''?'—':Number(v).toFixed(d==null?2:d);};
  var pct=function(v){return v==null||v===''?'—':(Number(v)>0?'+':'')+Number(v).toFixed(2)+'%';};
  var cls=function(v){return v==null||v===''?'dim':(Number(v)>0?'r':Number(v)<0?'g':'dim');};
  var avg=function(a){return a.length?a.reduce(function(x,y){return x+y;},0)/a.length:0;};
  var CALIB={
    default:{name:'连板持有至断板不止损 · 不连板次日尾盘卖',hint:'默认口径：次日收盘封涨停则继续持有，首个收盘未涨停日尾盘按收盘价卖出；不设 -7% 止损。'},
    orig:{name:'体系原卖出（含 -7% 止损）',hint:'逐日先判盘中 -7% 止损，再看收盘是否封涨停，首个未涨停日尾盘卖。'},
    nextSell:{name:'次日无条件尾盘卖',hint:'不论次日是否连板，一律按次日收盘价卖出，口径最干净。'}
  };
  var state={calib:'default',stage:'ALL',boards:'ALL',theme:'ALL',burst:'ALL',card:'ALL',kw:''};
  var ROWS=[];
  function retOf(r,c){return c==='default'?r.ret:(c==='orig'?r.retOrig:r.retNext);}
  function stat(list,c){
    var arr=[];list.forEach(function(r){var v=retOf(r,c);if(v!=null&&isFinite(v))arr.push(v);});
    var w=arr.filter(function(v){return v>0;}),l=arr.filter(function(v){return v<0;});
    var aw=avg(w),al=avg(l);
    return {n:arr.length,winN:w.length,loseN:l.length,flatN:arr.length-w.length-l.length,
      winPct:arr.length?w.length/arr.length*100:0,avg:avg(arr),aw:aw,al:al,
      pf:al<0?aw/Math.abs(al):0,sum:arr.reduce(function(x,y){return x+y;},0)};
  }
  function boardKey(b){return b>=5?'5板及以上':(b+'板');}
  function sealKey(t){var v=parseInt(String(t||'99:99').slice(0,2),10)*60+parseInt(String(t||'99:99').slice(3,5),10);
    if(!isFinite(v))return '未知';if(v<=575)return '≤09:35';if(v<=630)return '09:36-10:30';if(v<=810)return '10:31-13:30';return '13:31之后';}
  function cardKey(r){return !r.card?'无评分卡':(r.card.score>=5?'≥5分（可打）':(r.card.score>=3?'3–4分（减半仓）':'≤2分（放弃）'));}
  function filtered(){
    return ROWS.filter(function(r){
      if(state.stage!=='ALL'&&r.stage!==state.stage)return false;
      if(state.boards!=='ALL'&&boardKey(r.boards)!==state.boards)return false;
      if(state.theme!=='ALL'&&r.theme!==state.theme)return false;
      if(state.burst==='0'&&r.burst)return false;
      if(state.burst==='1'&&!r.burst)return false;
      if(state.card!=='ALL'&&cardKey(r)!==state.card)return false;
      if(state.kw){var s=(r.date+' '+r.code+' '+r.name+' '+r.theme+' '+r.stage+' '+r.node).toLowerCase();
        if(s.indexOf(state.kw.toLowerCase())<0)return false;}
      return true;});
  }
  function kpiHtml(s,list){
    var burst=list.filter(function(r){return r.burst;}).length;
    var cards=[
      ['体系个股',s.n+' 笔','封板 '+(s.n-burst)+' / 炸板 '+burst,''],
      ['胜率（成功率）',fmt(s.winPct,1)+'%','盈利笔数 '+s.winN+' ÷ 总笔数 '+s.n,'r'],
      ['盈亏比',fmt(s.pf,2),'平均盈利 '+fmt(s.aw,2)+'% ÷ 平均亏损 '+fmt(Math.abs(s.al),2)+'%',s.pf>=1?'r':'g'],
      ['盈利比例（笔均幅度）',pct(s.avg),'平均盈利 '+pct(s.aw)+' / 平均亏损 '+pct(s.al),cls(s.avg)],
      ['炸板率',fmt(s.n?burst/s.n*100:0,1)+'%','符合要求但收盘炸板 '+burst+' 笔','g'],
      ['累计收益',pct(s.sum),'逐笔单利累加（不含滑点/手续费）',cls(s.sum)]
    ];
    return cards.map(function(c){return '<div class="dg-kpi"><div class="lab">'+c[0]+'</div><div class="val '+c[3]+'">'+c[1]+'</div><div class="hint">'+c[2]+'</div></div>';}).join('');
  }
  function groupHtml(list,title,keyFn,order){
    var map={};list.forEach(function(r){var k=keyFn(r)||'—';if(!map[k])map[k]=[];map[k].push(r);});
    var keys=Object.keys(map);
    if(order)keys.sort(function(a,b){return order.indexOf(a)<0?99:order.indexOf(b)<0?99:order.indexOf(a)-order.indexOf(b);});
    else if(title==='按年份')keys.sort(function(a,b){return b.localeCompare(a);});
    else keys.sort(function(a,b){return stat(map[b],state.calib).n-stat(map[a],state.calib).n;});
    var tr=keys.map(function(k){
      var s=stat(map[k],state.calib),bs=map[k].filter(function(r){return r.burst;}).length;
      return '<tr><td class="l"><b>'+esc(k)+'</b></td><td>'+s.n+'</td><td>'+bs+'</td><td class="r">'+fmt(s.winPct,1)+'%</td>'+
        '<td class="'+cls(s.avg)+'">'+pct(s.avg)+'</td><td>'+(s.al<0?fmt(s.pf,2):'—')+'</td><td>'+pct(s.aw)+' / '+pct(s.al)+'</td></tr>';}).join('');
    return '<div class="dg-panel"><h3>'+title+'</h3><table><thead><tr><th class="l">分组</th><th>笔数</th><th>炸板</th><th>胜率</th><th>笔均幅度</th><th>盈亏比</th><th>均盈/均亏</th></tr></thead><tbody>'+tr+'</tbody></table></div>';
  }
  function cardHtml(r){
    var c=r.card;if(!c)return '<span class="dim">—<div class="dg-sm">'+(r.burst?'炸板无封单':(r.d<'20260101'?'2025无数据':'涨停池无数据'))+'</div></span>';
    var col=c.score>=5?'r':(c.score<=2?'g':'y');
    return '<span class="'+col+'"><b>'+c.score+'分</b></span><div class="dg-sm">封'+fmt(c.fund/1e8,2)+'亿 · 换'+fmt(c.hs,1)+'% · 开'+c.open+'次</div>';
  }
  function evHtml(r){
    var e=r.ev;
    return '助攻'+(e.condA?'≥2板':'')+(e.condB?'／昨2板红盘':'')+
      ' · 红盘'+fmt(e.red*100,0)+'% · 均值'+fmt(e.mean,2)+'%';
  }
  function ladderHtml(r){
    var arr=(window.DRAGON_LADDER||{})[r.d+'|'+r.theme]||[];
    var sp=arr.map(function(x){var isLead=x.code===r.code;
      return '<span class="dg-lstk'+(isLead?' lead':'')+'"><b>'+esc(x.name)+'</b> '+x.boards+'b'+(x.t?' · '+esc(x.t):'')+(isLead?' ★':'')+'</span>';}).join('');
    return '<div class="dg-lad"><b>'+esc(r.theme)+' · 梯队 '+esc(r.lad||'—')+'</b>（当日涨停 '+(r.cnt||0)+' 只 / 最高 '+(r.maxB||0)+' 板）：'+sp+
      '<div class="dg-sm">赚钱效应样本：'+arr.filter(function(x){return x.code!==r.code;}).slice(0,8).map(function(x){return esc(x.name)+' '+(x.chg!=null?fmt(x.chg,2)+'%':'—');}).join('、')+
      ' ｜ 红盘率 '+fmt(r.ev.red*100,0)+'%，均值 '+fmt(r.ev.mean,2)+'%</div></div>';
  }
  function rowHtml(r,i){
    var emo=[r.stage,'涨停 '+r.ztCur+' vs '+(r.ztPrev==null?'—':r.ztPrev),r.dn5!=null?('跌超5% '+r.dn5):'',
      r.ztAvg!=null?('昨涨停均涨 '+fmt(r.ztAvg,2)+'%'):'',r.spaceTop!=null?('空间 '+r.spaceTop+'板'):''].filter(Boolean).join(' · ');
    var ret=retOf(r,state.calib);
    return '<tr class="dg-row" data-i="'+i+'">'+
      '<td class="dim">'+esc(r.date)+'<div class="dg-sm">节点 '+esc((r.node||'').slice(4,6)+'-'+(r.node||'').slice(6,8))+' · +'+r.wait+'日</div></td>'+
      '<td class="l" title="'+esc(emo)+'"><b>'+esc(r.stage)+'</b><span class="dg-sm">'+esc(emo.replace(r.stage,'').trim())+'</span></td>'+
      '<td class="l"><b class="y">'+esc(r.theme)+'</b><br><span class="dg-sm">'+esc(r.lad||'—')+' · '+esc(evHtml(r))+'</span></td>'+
      '<td class="l"><b class="atk-name" data-k="'+esc(r.code)+'">'+esc(r.name)+'</b><div class="dg-sm dim">'+esc(r.code)+'</div></td>'+
      '<td><b>'+r.boards+'板</b><div class="dg-sm">'+esc(r.t||'—')+' · '+esc(r.shape)+'</div></td>'+
      '<td class="dim">'+fmt(r.buy,2)+'</td>'+
      '<td>'+cardHtml(r)+'</td>'+
      '<td>'+(r.burst?'<span class="g"><b>炸板</b></span>':'<span class="r"><b>封板</b></span>')+'</td>'+
      '<td class="'+cls(ret)+'"><b>'+pct(ret)+'</b><div class="dg-sm dim">'+esc(r.reason||'')+' · 持'+r.hold+'日</div></td>'+
      '<td class="'+cls(r.retOrig)+'">'+pct(r.retOrig)+'</td>'+
      '<td class="'+cls(r.retNext)+'">'+pct(r.retNext)+'</td>'+
      '<td class="l"><button class="dg-ladbtn" data-i="'+i+'">梯队</button></td>'+
      '</tr><tr class="dg-ladrow" data-i="'+i+'" style="display:none"><td colspan="12">'+ladderHtml(r)+'</td></tr>';
  }
  function render(){
    if(!$('dgKpis'))return;
    var list=filtered(),s=stat(list,state.calib);
    $('dgKpis').innerHTML=kpiHtml(s,list);
    $('dgCalibHint').textContent=CALIB[state.calib].hint;
    $('dgSub').textContent='· 节点次日新龙头体系 · 近两年 '+ROWS.length+' 笔 · 按日期降序 · 当前筛选 '+list.length+' 笔 · '+CALIB[state.calib].name;
    $('dgStats').innerHTML=
      groupHtml(list,'按市场阶段',function(r){return r.stage;},['突破','主升','节点','补涨'])+
      groupHtml(list,'按连板高度',function(r){return boardKey(r.boards);},['3板','4板','5板及以上'])+
      groupHtml(list,'按盘口评分卡',cardKey,['≥5分（可打）','3–4分（减半仓）','≤2分（放弃）','无评分卡'])+
      groupHtml(list,'按首封时段',function(r){return sealKey(r.t);},['≤09:35','09:36-10:30','10:31-13:30','13:31之后'])+
      groupHtml(list,'按题材',function(r){return r.theme;})+
      groupHtml(list,'按年份',function(r){return (r.d||'').slice(0,4);});
    var tb=$('dgTbody');
    tb.innerHTML=list.length?list.map(rowHtml).join(''):'<tr><td colspan="12" class="dim" style="padding:20px">无符合筛选条件的个股</td></tr>';
    $('dgCnt').textContent='显示 '+list.length+' / '+ROWS.length+' 笔 · 日期降序';
    Array.from(tb.querySelectorAll('.dg-ladbtn')).forEach(function(b){b.onclick=function(e){e.stopPropagation();
      var tr=tb.querySelector('.dg-ladrow[data-i="'+b.dataset.i+'"]');if(tr)tr.style.display=tr.style.display==='none'?'':'none';};});
    Array.from(tb.querySelectorAll('.atk-name')).forEach(function(el){el.onclick=function(e){e.stopPropagation();if(window.showK)window.showK(el.dataset.k);};});
  }
  function bind(){
    Array.from($('dgCalib').children).forEach(function(b){b.onclick=function(){state.calib=b.dataset.c;
      Array.from($('dgCalib').children).forEach(function(x){x.classList.toggle('on',x.dataset.c===state.calib);});render();};});
    [['dgFStage','stage'],['dgFBoard','boards'],['dgFTheme','theme'],['dgFBurst','burst'],['dgFCard','card']].forEach(function(p){
      var el=$(p[0]);if(el)el.onchange=function(){state[p[1]]=el.value;render();};});
    var kw=$('dgFkw');if(kw)kw.oninput=function(){state.kw=kw.value.trim();render();};
    var cp=$('dgCopy');if(cp)cp.onclick=function(){var list=filtered();
      var txt=list.map(function(r){return [r.date,r.node,r.stage,r.theme,r.name,r.code,r.boards+'板',r.burst?'炸板':'封板',
        r.card?r.card.score+'分':'—','打板'+fmt(r.buy,2),'当前口径'+pct(retOf(r,state.calib)),'原卖出'+pct(r.retOrig)].join('\t');}).join('\n');
      if(navigator.clipboard)navigator.clipboard.writeText(txt);
      cp.textContent='已复制 '+list.length+' 笔';setTimeout(function(){cp.textContent='复制明细';},1500);};
  }
  function init(){
    if(!$('dgKpis'))return;
    if(!window.DRAGON_DATA){setTimeout(init,300);return;}
    ROWS=window.DRAGON_DATA.rows||[];
    var themes={};ROWS.forEach(function(r){if(r.theme)themes[r.theme]=1;});
    var ft=$('dgFTheme');if(ft)ft.innerHTML='<option value="ALL">全部题材</option>'+Object.keys(themes).sort().map(function(t){return '<option value="'+esc(t)+'">'+esc(t)+'</option>';}).join('');
    $('dgMeta').textContent=window.DRAGON_DATA.meta.range+' · '+window.DRAGON_DATA.meta.n+' 笔 · 节点 '+window.DRAGON_DATA.meta.nodes+' 次';
    bind();render();
  }
  window.DragonUI={init:init,render:render};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);
  else setTimeout(init,400);
})();
