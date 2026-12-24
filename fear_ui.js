/* 情绪温度 UI —— 山顶洞人复盘首页内嵌（非跳转）。
   独立于 fear.html；数据复用 fear_data.js 的 window.FEAR。
   IIFE 隔离变量，避免与 app.js 全局符号冲突。 */
(function(){
'use strict';
var $=function(id){return document.getElementById(id);};
var MF={days:{},meta:{},slots:[]},ZT={days:{}},LIVE={};
var DAYS=[],SLOTS=[],NS=0,close5=[],neutral={},loaded=false;
var curTh='5',nDays=2,anchorIdx=0,LO=0,HI=0,showZt=true,showAuction=true;
var LINE_DN='#2ebd85',LINE_ZT='#f5455c',LINE_ZERO='#f0b90b';
/* 市场阶段配色，与空间情绪模块一致（突破红/主升紫/补涨黄/节点青） */
var STAGE_SOLID={'节点':'#9fe3e0','补涨':'#ffd24a','突破':'#f5455c','主升':'#a55eea'};
var STAGE_TXT={'节点':'#1f4f4c','补涨':'#5a4300','突破':'#fff','主升':'#fff'};
var STAGE_IDX={};   // date -> stage 记录（来自 window.REVIEW.stages）
var LVCOL=['#2ebd85','#5fd0a8','#f0b90b','#ff7a45','#f5455c'];
var LVNAME=['乐观','中性偏暖','中性偏冷','悲观','恐慌'];
var DAYLAB={1:['锚定日'],2:['前一日','锚定日'],3:['前一日','锚定日','后一日'],5:['前2日','前一日','锚定日','后一日','后2日']};
var DAYCOL={1:['#9fe8f2'],2:['#5b7aa6','#9fe8f2'],3:['#8fa3bf','#f0b90b','#9fe8f2'],5:['#6b7c95','#8fa3bf','#f0b90b','#8fa3bf','#9fe8f2']};
/* v271：日期标签按锚定日实际相对位置生成（贴边平移时不会把「锚定日」标错到相邻日） */
function dayLabel(d,anchorDay){
  if(d===anchorDay)return '锚定日';
  var diff=DAYS.indexOf(d)-DAYS.indexOf(anchorDay),a=Math.abs(diff);
  return (diff<0?'前':'后')+(a===1?'一':a)+'日';
}
function dayColor(d,anchorDay){
  if(d===anchorDay)return '#f0b90b';
  var dist=Math.abs(DAYS.indexOf(d)-DAYS.indexOf(anchorDay));
  return dist<=1?'#9fe8f2':'#8fa3bf';
}
/* v271：手机模式（大图）/电脑模式（小图）——同一页可切换，持久化到 localStorage。
   手机模式用更窄 viewBox + 更高画布 + 更大字号，在窄屏上等比放大可读；电脑模式保持紧凑。 */
var VIEW_MODE='desktop';
try{var _vm=localStorage.getItem('fear_view_mode');if(_vm==='mobile'||_vm==='desktop')VIEW_MODE=_vm;}catch(e){}
function chartCfg(){
  return VIEW_MODE==='mobile'
    ? {W:760,H:560,ml:48,mr:56,mt:72,mb:46,gap:14,fs:13,fsDay:22,fsAxis:13,fsTime:13,fsSafe:14}
    : {W:1240,H:380,ml:60,mr:74,mt:58,mb:42,gap:20,fs:11,fsDay:18,fsAxis:11,fsTime:11,fsSafe:11};
}
function setMode(m){
  if(m!=='mobile'&&m!=='desktop')return;
  VIEW_MODE=m;
  try{localStorage.setItem('fear_view_mode',m);}catch(e){}
  document.querySelectorAll('.fearth .vmod').forEach(function(b){b.classList.toggle('on',b.dataset.mode===m);});
  if(loaded)render();
}

function pctRank(val,arr){var c=0;for(var i=0;i<arr.length;i++)if(arr[i]<=val)c++;return c/arr.length;}
function levelOf(d){
  /* 取最后「有效」时点：历史收盘日=NS-1，盘中日=valid-1（收盘后 Actions 数据为全48点） */
  var v=lastValid(MF.days[d].dn['5'].slice(0,Math.max(1,Math.min(NS,vlen(d))))),p=pctRank(v,close5);
  if(p>=0.90)return {name:'恐慌',color:LVCOL[4],p:p,desc:'大跌家数处于历史最高10%',act:'空仓观望，等次日大跌家数明显回落'};
  if(p>=0.75)return {name:'悲观',color:LVCOL[3],p:p,desc:'市场氛围差，亏钱效应明显',act:'原则不出手；如手痒只打最硬人气板、单票≤20%试错'};
  if(p>=0.50)return {name:'中性偏冷',color:LVCOL[2],p:p,desc:'分歧较大，情绪转弱',act:'降仓30-40%，只做最强主线，避免接力后排'};
  if(p>=0.25)return {name:'中性偏暖',color:LVCOL[1],p:p,desc:'情绪尚可，赚钱效应一般',act:'聚焦最强主线核心，正常仓位40-60%'};
  return {name:'乐观',color:LVCOL[0],p:p,desc:'大跌家数少，氛围健康',act:'积极出手，可接人气龙头分歧做弱转强，仓位60-80%'};
}
function fmt(d){return d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6);}
function vlen(d){var rec=MF.days[d];return Math.max(1,Math.min(NS,rec.valid||NS));}
/* v238：取数组最后一个非 null 值（盘中新建日未抓取的时点为 null）。 */
function lastValid(a){for(var i=a.length-1;i>=0;i--)if(a[i]!=null)return a[i];return null;}
/* 窗口计算：3日/5日以锚定日居中（贴边时自动平移补位），2日锚定日在右，1日仅锚定日 */
function windowDays(){
  if(!DAYS.length)return [];
  var start,end,half=Math.floor(nDays/2);
  if(nDays===2){start=anchorIdx-1;end=anchorIdx;}
  else{start=anchorIdx-half;end=anchorIdx+half;}
  if(end>=DAYS.length){var sh=end-(DAYS.length-1);start-=sh;end-=sh;}
  if(start<0){var sl=-start;start+=sl;end+=sl;}
  var out=[];for(var i=Math.max(0,start);i<=Math.min(DAYS.length-1,end);i++)out.push(DAYS[i]);
  return out;
}
function minAnchor(){return 0;}
function setAnchor(idx){
  if(!DAYS.length)return;
  anchorIdx=Math.max(0,Math.min(DAYS.length-1,+idx||0));
  syncYMD();
  if(loaded)render();
}
/* v272：年 / 月 / 日 三项联动选择锚定日期（替代单个下拉） */
function pad2(v){return ('0'+(+v)).slice(-2);}
function syncYMD(){
  var d=DAYS[anchorIdx];if(!d)return;
  var y=d.slice(0,4),m=+d.slice(4,6),day=+d.slice(6,8);
  var sy=$('selYear'),sm=$('selMonth'),sd=$('selDay');
  if(sy&&sy.value!==y){sy.value=y;fillMonths();}
  if(sm&&sm.value!==String(m)){sm.value=String(m);fillDays();}
  if(sd)sd.value=String(day);
}
function fillMonths(){
  var sy=$('selYear'),sm=$('selMonth');if(!sy||!sm)return;
  var y=sy.value,ms=[];
  DAYS.forEach(function(d){if(d.slice(0,4)===y&&ms.indexOf(+d.slice(4,6))<0)ms.push(+d.slice(4,6));});
  ms.sort(function(a,b){return a-b;});
  sm.innerHTML=ms.map(function(v){return '<option value="'+v+'">'+v+'</option>';}).join('');
}
function fillDays(){
  var sy=$('selYear'),sm=$('selMonth'),sd=$('selDay');if(!sy||!sm||!sd)return;
  var ym=sy.value+pad2(sm.value),ds=[];
  DAYS.forEach(function(d){if(d.slice(0,6)===ym&&ds.indexOf(+d.slice(6,8))<0)ds.push(+d.slice(6,8));});
  ds.sort(function(a,b){return a-b;});
  sd.innerHTML=ds.map(function(v){return '<option value="'+v+'">'+v+'</option>';}).join('');
}
function anchorFromYMD(){
  var sy=$('selYear'),sm=$('selMonth'),sd=$('selDay');
  if(!sy||!sm||!sd||!sm.value||!sd.value)return;
  var target=sy.value+pad2(sm.value)+pad2(sd.value),idx=DAYS.indexOf(target);
  if(idx>=0)setAnchor(idx);
}

/* ---------------- 盘中手动抓取·本地持久化（localStorage，按日期隔离） ----------------
   每次 ⟳ 抓到的时点存本地，刷新页面后合并回图，使手动抓取的数据累积成连续曲线；
   盘后 Actions 用K线回填 fear_data.js 为权威：服务端已有值的时点不覆盖。 */
var LS_PRE='fear_live_';
function bjToday(){
  var _bj=new Date(Date.now()+(new Date().getTimezoneOffset()+480)*60000);
  return _bj.getFullYear()+('0'+(_bj.getMonth()+1)).slice(-2)+('0'+_bj.getDate()).slice(-2);
}
function lsGet(d){try{var s=localStorage.getItem(LS_PRE+d);return s?JSON.parse(s):null;}catch(e){return null;}}
function lsPut(d,o){
  try{
    localStorage.setItem(LS_PRE+d,JSON.stringify(o));
    var ks=[],i;
    for(i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf(LS_PRE)===0)ks.push(k);}
    ks.sort();for(i=0;i<ks.length-7;i++)localStorage.removeItem(ks[i]); // 只留最近7天
  }catch(e){}
}
/* 把本地已存时点合并进内存今日记录（服务端已有K线值的时点保持权威） */
function restoreLive(){
  var d=bjToday(),L=lsGet(d);
  if(!L||!L.slots||!MF.days[d]||!SLOTS.length)return;
  var n=SLOTS.length,rec=MF.days[d],zr=ZT.days[d],s,i,mx=-1;
  for(s in L.slots){
    if(!L.slots[s])continue;
    i=+s;if(i<0||i>=n)continue;
    if(i>mx)mx=i;
    if(!((rec.dn&&rec.dn['5']&&rec.dn['5'][i])||0)&&L.dn){ // 服务端该点为空才用本地
      ['3','5','7','9'].forEach(function(t){
        if(L.dn[t]&&rec.dn[t])rec.dn[t][i]=L.dn[t][i];
        if(L.up&&L.up[t]&&rec.up[t])rec.up[t][i]=L.up[t][i];
      });
    }
    if(zr&&zr.avg&&L.zt&&!((zr.avg[i])||0)){
      zr.avg[i]=L.zt.avg[i]||0;zr.win[i]=L.zt.win[i]||0;
    }
  }
  /* v226关键修复：本地盘中缓存只应「补空洞」，绝不能反过来缩短服务端已完整的日数据。
     服务端完整日没有 valid 字段（=全48槽权威）；若此处写 rec.valid=mx+1（如盘中11点≈21），
     会把完整曲线砍到11点——这正是「手机只到11点、网页是全的」的根因（手机 localStorage 
     存过盘中时点，电脑没存）。故：服务端完整日(!rec.valid)一律不写 valid。 */
  var serverFull=!rec.valid; // 服务端已完整（无valid字段=48槽满）
  if(mx>=0 && !serverFull){
    rec.valid=Math.max(rec.valid||0,mx+1);
    if(zr)zr.valid=Math.max(zr.valid||0,mx+1);
  }
}
/* 存一个手动抓取时点 */
function saveLive(slot,rec,zr){
  var d=bjToday(),L=lsGet(d)||{slots:{},dn:{},up:{},zt:{}};
  ['3','5','7','9'].forEach(function(t){
    if(!L.dn[t])L.dn[t]=[];if(!L.up[t])L.up[t]=[];
    L.dn[t][slot]=rec.dn[t][slot];L.up[t][slot]=rec.up[t][slot];
  });
  L.slots[slot]=true;
  if(zr){
    if(!L.zt.avg)L.zt.avg=[];if(!L.zt.win)L.zt.win=[];
    L.zt.avg[slot]=zr.avg[slot]||0;L.zt.win[slot]=zr.win[slot]||0;
  }
  L.saved=Date.now();
  lsPut(d,L);
}
function applyData(j){
  /* v238：重载兜底（enforceFreshData/forceReloadData）会再次调用 applyData，
     若服务端数据 last 落后于「盘中已实时新建的当天」，直接 MF=j.mf 会把当天
     实时数据冲掉。这里在重置前保留内存中所有 valid<NS 的盘中实时日，重置后
     重新挂回（服务端同名日若已完整=无valid，则以服务端为准，不挂回）。 */
  var liveSnap={};
  if(MF&&MF.days)for(var dk in MF.days){var rr=MF.days[dk];
    if(rr&&rr.valid&&rr.valid<NS)liveSnap[dk]={rec:rr,zt:ZT.days&&ZT.days[dk]};}
  MF=j.mf;ZT=j.zt||{days:{}};LIVE=j.live||{};
  for(var dk2 in liveSnap){if(!MF.days[dk2]){ // 服务端还没有这天 → 挂回盘中实时日
      MF.days[dk2]=liveSnap[dk2].rec;
      if(liveSnap[dk2].zt&&ZT.days)ZT.days[dk2]=liveSnap[dk2].zt;
    }}
  DAYS=Object.keys(MF.days).sort();SLOTS=MF.slots||[];NS=SLOTS.length;
  restoreLive();  // 合并盘中手动抓取的本地时点（盘后K线数据优先）
  /* 收盘口径基准只取「完整日」：盘中日(valid<NS)不混入分位基准 */
  var fullDays=DAYS.filter(function(d){var r=MF.days[d];return !r.valid||r.valid>=NS;});
  close5=fullDays.map(function(d){return MF.days[d].dn['5'][NS-1];});
  LO=minAnchor();HI=DAYS.length-1;
  if(!loaded||anchorIdx>HI||anchorIdx<LO)anchorIdx=HI;
  loaded=true;
  buildStageIdx();
  renderAnchorOptions();
  if($('liveTag'))$('liveTag').textContent='数据截至 '+(MF.meta&&MF.meta.last?fmt(MF.meta.last):'-')+' · 共 '+DAYS.length+' 个交易日';
  render();
}
/* 构建 date->市场阶段记录索引；REVIEW 可能比 fear_data 晚就绪，故 render 时也会重试 */
function buildStageIdx(){
  var R=window.REVIEW;
  if(R&&R.stages&&R.stages.length){
    STAGE_IDX={};
    for(var i=0;i<R.stages.length;i++){var s=R.stages[i];if(s&&s.date)STAGE_IDX[s.date]=s;}
  }
}
/* 顶端·昨日市场阶段 + 空间压制 提示条。昨日 = 当前选中「今日」的前一交易日 */
function prevDayOf(d){
  var i=DAYS.indexOf(d);
  for(i=i-1;i>=0;i--)if(DAYS[i])return DAYS[i];
  return null;
}
function renderPrevMarket(today){
  var el=$('prevMarket');if(!el)return;
  if(!Object.keys(STAGE_IDX).length){
    buildStageIdx();
    // REVIEW 可能晚于 fear_data 就绪：短暂延时重试一次，不反复轮询
    if(!Object.keys(STAGE_IDX).length&&window.REVIEW)setTimeout(function(){buildStageIdx();if(loaded)renderPrevMarket(today);},400);
  }
  var pd=prevDayOf(today),rec=pd?STAGE_IDX[pd]:null;
  /* stages 可能滞后（如缺最新交易日）：回溯到最近一个有记录的交易日，最多5日 */
  var back=0;
  while(pd&&(!rec||!rec.stage)&&back<5){pd=prevDayOf(pd);rec=pd?STAGE_IDX[pd]:null;back++;}
  if(!rec){el.innerHTML='';return;}
  var st=rec.stage||'',col=STAGE_SOLID[st]||'#5b7aa6',txt=STAGE_TXT[st]||'#fff';
  var sup=rec.suppress;
  var supHtml=sup!=null
    ? '<span class="psup">空间压制 <b>'+sup+'</b> 板</span>'
    : '<span class="psup free">无空间压制 · 已突破至 '+rec.spaceTop+' 板</span>';
  var lead=(rec.spaceStocks&&rec.spaceStocks.length)
    ? '<span class="plead">空间龙头 <b>'+rec.spaceStocks.join('、')+'</b>（'+rec.spaceTop+'板）</span>' : '';
  el.innerHTML='<div class="prevbar"><span class="ptitle">昨日市场</span><span class="pdate">'+fmt(pd)+'</span>'+
    '<span class="psep"></span><span class="psuplbl">市场阶段</span>'+
    '<span class="pstage" style="background:'+col+';color:'+txt+'">'+st+'</span>'+
    '<span class="psep"></span>'+supHtml+lead+'</div>';
}
function renderAnchorOptions(){
  var sy=$('selYear'),sm=$('selMonth'),sd=$('selDay');
  if(!sy||!sm||!sd)return;
  var ys=[];DAYS.forEach(function(d){if(ys.indexOf(d.slice(0,4))<0)ys.push(d.slice(0,4));});
  sy.innerHTML=ys.map(function(v){return '<option value="'+v+'">'+v+'</option>';}).join('');
  sy.value=DAYS[anchorIdx].slice(0,4);
  fillMonths();
  sm.value=String(+DAYS[anchorIdx].slice(4,6));
  fillDays();
  sd.value=String(+DAYS[anchorIdx].slice(6,8));
}
function loadData(){
  var j=window.FEAR;
  if(j){
    applyData(j);
    /* v224：数据陈旧自愈——手机/微信浏览器可能缓存了旧的 fear_data.js（本文件无指纹校验），
       出现「同一链接电脑能更新、手机停在旧日期」。检测到数据最后日期明显落后于北京时间今日，
       即从权威 Pages 源用全新随机参数强制重载一次，拿到新数据后原地重绘。
       周末/节假日/CI延迟等误判只是多一次请求，无害。 */
    enforceFreshData();
    /* v222b：盘中实时抓取已启用——点「↻ 刷新情绪」或盘中每5分钟自动对齐时点抓取，
       服务端盘后K线数据为权威，实时仅补当日最新时点，两者不再互相砍断。 */
  }
  else if($('liveTag')){$('liveTag').textContent='数据加载失败：fear_data.js 未载入';}
}

/* ============ v224 数据陈旧自愈（根治手机端 fear_data.js 缓存旧数据） ============
   计算「数据最后交易日」落后北京时间今天多少个自然日；落后≥1 天则用权威源强制重载。 */
var FEAR_FORCE_RELOADED=false;
function daysBehindToday(last){
  if(!/^\d{8}$/.test(last||'')) return -1;
  var t=bjToday();
  var a=Date.UTC(+t.slice(0,4),+t.slice(4,6)-1,+t.slice(6,8));
  var b=Date.UTC(+last.slice(0,4),+last.slice(4,6)-1,+last.slice(6,8));
  return Math.round((a-b)/86400000);
}
/* v237：判断「最新交易日」数据是否为平线/残缺（只有收盘、没有盘中波动）。
   平线特征：daily=1（收盘口径整行同值）或 dn['5'] 各槽位几乎相同（无分时波动）。 */
function latestIsFlat(){
  var mf=window.FEAR&&window.FEAR.mf;if(!mf||!mf.days)return false;
  var meta=mf.meta||{},last=meta.last||'',rec=mf.days[last];if(!rec)return false;
  if(rec.daily)return true;
  var a=(rec.dn&&rec.dn['5'])||[];if(a.length<8)return true;
  var first=a[0],diff=0;
  for(var i=1;i<a.length;i++)if(a[i]!==first)diff++;
  return diff < 4; // 48槽里不足4个与首槽不同 → 视为平线
}
function enforceFreshData(){
  if(FEAR_FORCE_RELOADED) return;
  /* v238：盘中已有实时建立的当天数据（valid<NS）时，服务端必然还没有当天分时，
     强制重载只会拿回昨天的旧数据并可能冲掉实时日（虽有 applyData 保护，仍徒增竞态）。
     此时数据日期"落后1天"是正常的盘中介态，直接跳过换源重载。 */
  var _today=bjToday();
  if(MF&&MF.days&&MF.days[_today]&&MF.days[_today].valid&&MF.days[_today].valid<NS)return;
  var meta=(window.FEAR&&window.FEAR.mf&&window.FEAR.mf.meta)||{};
  var last=meta.last||'';
  var behind=daysBehindToday(last);
  var flat=latestIsFlat(); // v237：平线/残缺也要换源重载，不只比日期
  if(behind<1 && !flat) return; // 数据已是今日且非平线，不重载
  FEAR_FORCE_RELOADED=true;
  var base=/^(127\.0\.0\.1|localhost)$/.test(location.hostname)
    ? '' : 'https://hw2421.github.io/a-share-review/';
  var s=document.createElement('script');
  s.charset='utf-8'; s.async=true;
  s.src=base+'fear_data.js?v='+Date.now()+'_'+Math.floor(Math.random()*1000000);
  s.onload=function(){ if(window.FEAR) applyData(window.FEAR); };
  document.head.appendChild(s);
}

/* v225：手机端实时行情抓取失败时的兜底——强制换源重载 fear_data.js（带随机参数破缓存），
   拿到服务端 K 线权威数据后原地重绘。手机网络对 qt.gtimg.cn 的批量 <script> 常失败，
   这条兜底保证点「刷新情绪」至少能更新到 CI 已回填的最新交易日，而不是卡在旧数据。 */
var RELOADING=false;
function forceReloadData(reason){
  if(RELOADING)return; RELOADING=true;
  if($('liveTag'))$('liveTag').textContent='实时行情不可用，正在从数据源重载…';
  var base=/^(127\.0\.0\.1|localhost)$/.test(location.hostname)?'':'https://hw2421.github.io/a-share-review/';
  var s=document.createElement('script');s.charset='utf-8';s.async=true;
  s.src=base+'fear_data.js?r='+Date.now()+'_'+Math.floor(Math.random()*1000000);
  s.onload=function(){
    RELOADING=false;
    if(window.FEAR){applyData(window.FEAR);
      if($('liveTag'))$('liveTag').textContent='已从数据源刷新至 '+(MF.meta&&MF.meta.last?fmt(MF.meta.last):'?')+(reason?' · '+reason:'');}
  };
  s.onerror=function(){RELOADING=false;if($('liveTag'))$('liveTag').textContent='刷新失败：实时行情与数据源均不可用，请稍后重试';};
  document.head.appendChild(s);
  setTimeout(function(){if(RELOADING){RELOADING=false;}},12000);
}

/* ---------------- 主分时图（N日横向拼接，双轴） ---------------- */
function drawChart(days){
  var CF=chartCfg();
  var W=CF.W,H=CF.H,ml=CF.ml,mr=CF.mr,mt=CF.mt,mb=CF.mb;
  var iw=W-ml-mr,ih=H-mt-mb,n=days.length,gap=CF.gap,dayW=(iw-gap*(n-1))/n;
  var x=function(k,i){return ml+k*(dayW+gap)+(i/(NS-1))*dayW;};
  var maxDn=10;
  days.forEach(function(d){var a=MF.days[d].dn[curTh],nn=vlen(d),i;for(i=0;i<nn;i++)if(a[i]!=null&&a[i]>maxDn)maxDn=a[i];});
  maxDn=Math.ceil(maxDn*1.12/50)*50;
  var yL=function(v){return mt+ih-v/maxDn*ih;};
  var zmin=0,zmax=0,hasZt=false;
  days.forEach(function(d){var z=ZT.days[d];if(z){var nn=vlen(d),i;for(i=0;i<nn;i++){if(z.avg[i]==null)continue;if(z.avg[i]<zmin)zmin=z.avg[i];if(z.avg[i]>zmax)zmax=z.avg[i];hasZt=true;}}});
  if(!hasZt){zmin=-2;zmax=4;}
  zmin=Math.floor(Math.min(zmin,-2));zmax=Math.ceil(Math.max(zmax,4));if(zmax-zmin<6)zmax=zmin+6;
  var yR=function(v){return mt+ih-(v-zmin)/(zmax-zmin)*ih;};
  var g='',k,j;
  var anchorDay=DAYS[anchorIdx];
  var LABELS=days.map(function(d){return dayLabel(d,anchorDay);});
  var COLORS=days.map(function(d){return dayColor(d,anchorDay);});
  days.forEach(function(d,k){var bx=ml+k*(dayW+gap),isAnc=(d===anchorDay);
    g+='<rect x="'+bx+'" y="'+mt+'" width="'+dayW+'" height="'+ih+'" fill="'+(isAnc?'#192338':(k===n-1?'#161f30':'#141b2b'))+'"'+(isAnc?' stroke="rgba(240,185,11,.45)" stroke-width="1"':'')+'/>';
    var dailyOnly=!!MF.days[d].daily;
    var sub='';
    if(dailyOnly&&dayW>=170)sub+='<text x="'+(bx+dayW/2)+'" y="'+(mt+7)+'" text-anchor="middle" font-size="'+CF.fs+'" font-weight="700" fill="#c9a227">收盘口径</text>';
    if(dayW<170){
      g+='<text x="'+(bx+dayW/2)+'" y="'+(mt-24)+'" text-anchor="middle" font-size="'+Math.max(11,CF.fsDay*0.72)+'" font-weight="800" fill="'+COLORS[k]+'">'+(isAnc?'★ ':'')+LABELS[k]+'</text>';
      g+='<text x="'+(bx+dayW/2)+'" y="'+(mt-8)+'" text-anchor="middle" font-size="'+Math.max(10,CF.fsDay*0.62)+'" font-weight="800" fill="'+COLORS[k]+'">'+fmt(d)+'</text>';
    }else{
      var dfs=Math.min(isAnc?CF.fsDay+2:CF.fsDay,dayW/8.2);
      g+='<text x="'+(bx+dayW/2)+'" y="'+(mt-10)+'" text-anchor="middle" font-size="'+dfs.toFixed(1)+'" font-weight="800" fill="'+COLORS[k]+'">'+(isAnc?'★ ':'')+LABELS[k]+'　'+fmt(d)+'</text>'+sub;
    }});
  for(k=0;k<=4;k++){var v=maxDn*k/4;g+='<line x1="'+ml+'" y1="'+yL(v)+'" x2="'+(W-mr)+'" y2="'+yL(v)+'" stroke="#1f2937"/><text x="'+(ml-8)+'" y="'+(yL(v)+4)+'" text-anchor="end" font-size="'+CF.fsAxis+'" fill="#78849a">'+Math.round(v)+'</text>';}
  for(k=0;k<=4;k++){var zv=zmax-(zmax-zmin)*k/4;if(Math.abs(zv)<0.05)continue;g+='<text x="'+(W-mr+8)+'" y="'+(yL(maxDn*(4-k)/4)+4)+'" text-anchor="start" font-size="'+CF.fsAxis+'" fill="'+LINE_ZT+'">'+zv.toFixed(1)+'%</text>';}
  /* v220：安全线——固定左轴家数 30，白色实线。线下方＝跌幅家数少、情绪安全；线上方＝情绪转差。 */
  var sv=30, ySafe=yL(sv);
  if(sv>0&&ySafe>=mt&&ySafe<=mt+ih){
    g+='<line x1="'+ml+'" y1="'+ySafe+'" x2="'+(W-mr)+'" y2="'+ySafe+'" stroke="#ffffff" stroke-width="1.5" opacity=".9"/>';
    g+='<text x="'+(ml+6)+'" y="'+(ySafe-5)+'" font-size="'+CF.fsSafe+'" fill="#ffffff" font-weight="700" opacity=".95">安全线 '+sv+'</text>';
  }
  var yZero=yR(0);
  g+='<line x1="'+ml+'" y1="'+yZero+'" x2="'+(W-mr)+'" y2="'+yZero+'" stroke="'+LINE_ZERO+'" stroke-width="1.4" stroke-dasharray="6 4" opacity=".85"/>';
  g+='<text x="'+(W-mr+6)+'" y="'+(yZero-6)+'" text-anchor="start" font-size="'+CF.fs+'" fill="'+LINE_ZERO+'" font-weight="800">0%</text>';
  /* 每15分钟一个横坐标刻度并画纵向网格线；labelEvery 在多日拼接、刻度过密时自动降频显示文字，避免重叠 */
  var tm=[];for(var si=0;si<NS;si++){var mm=parseInt(SLOTS[si].split(':')[1],10);if(mm%15===0)tm.push([SLOTS[si],si]);}
  if(!tm.length)tm=[['09:35',0],['15:00',NS-1]];
  var labelEvery=Math.max(1,Math.ceil(44/(dayW/(NS-1)*3)));
  days.forEach(function(d,k){tm.forEach(function(pair,pi){var t=pair[0],idx=pair[1];if(idx>=NS)return;
    g+='<line x1="'+x(k,idx)+'" y1="'+mt+'" x2="'+x(k,idx)+'" y2="'+(mt+ih)+'" stroke="#263551"/>';
    if(pi%labelEvery)return;
    if((pi===0&&k>0)||(pi===tm.length-1&&k<n-1))return;
    g+='<text x="'+x(k,idx)+'" y="'+(H-mb+20)+'" text-anchor="middle" font-size="'+CF.fsTime+'" fill="#78849a">'+t+'</text>';});});
  for(k=1;k<n;k++){var sx=ml+k*(dayW+gap)-gap/2;g+='<line x1="'+sx+'" y1="'+mt+'" x2="'+sx+'" y2="'+(mt+ih)+'" stroke="#2b3a54" stroke-width="1.2" stroke-dasharray="4 4"/>';}
  /* v238：盘中新建日未抓取时点为 null，绘制时跳过（断笔），只连真实抓到的点。
     连续点用 L 相连、遇到 null 后下一个有效点用 M 重新起笔，避免 null 被当作
     数值 0 画到坐标轴顶部造成假尖刺/假平线。 */
  function polyPath(arr,nn,xf,yf){var p='',pen=false,i;
    for(i=0;i<nn;i++){var vv=arr[i];if(vv==null){pen=false;continue;}
      p+=(pen?'L':'M')+xf(i).toFixed(1)+' '+yf(vv).toFixed(1)+' ';pen=true;}
    return p;}
  days.forEach(function(d,k){var arr=MF.days[d].dn[curTh],nn=vlen(d);
    g+='<path d="'+polyPath(arr,nn,function(i){return x(k,i);},yL)+'" fill="none" stroke="'+LINE_DN+'" stroke-width="2.6" stroke-linejoin="round"/>';
    if(showZt){var z=ZT.days[d];if(z){var zn=Math.min(nn,z.avg.length);
      g+='<path d="'+polyPath(z.avg,zn,function(i){return x(k,i);},yR)+'" fill="none" stroke="'+LINE_ZT+'" stroke-width="2.4" stroke-dasharray="6 4" stroke-linejoin="round"/>';}}
    /* v239：盘中实时新建日存在未抓取的空时点(null)时，把每个真实抓到的点画成实心圆点。
       否则收盘后只抓到 15:00 一个点时，单点 path 画不出任何东西 → 用户看到"今日"一片空白。 */
    var sparse=false,i2;for(i2=0;i2<nn;i2++)if(arr[i2]==null){sparse=true;break;}
    if(sparse){
      for(i2=0;i2<nn;i2++)if(arr[i2]!=null)g+='<circle cx="'+x(k,i2).toFixed(1)+'" cy="'+yL(arr[i2]).toFixed(1)+'" r="3.4" fill="'+LINE_DN+'"/>';
      var zc=ZT.days[d];if(zc&&showZt)for(i2=0;i2<Math.min(nn,zc.avg.length);i2++)if(zc.avg[i2]!=null)g+='<circle cx="'+x(k,i2).toFixed(1)+'" cy="'+yR(zc.avg[i2]).toFixed(1)+'" r="2.6" fill="'+LINE_ZT+'"/>';
    }});
  var step=dayW/(NS-1);
  days.forEach(function(d,k){var nn=vlen(d),i;for(i=0;i<nn;i++){
    var dn=MF.days[d].dn[curTh][i],z=ZT.days[d];
    if(dn==null)return; // 盘中未抓取时点不画悬浮点
    var tip=LABELS[k]+' '+fmt(d)+' '+SLOTS[i]+(MF.days[d].daily?'（收盘口径）':'')+'\n跌超'+curTh+'%：'+dn+'只';
    if(z&&z.avg[i]!=null)tip+='\n昨涨停股均涨：'+z.avg[i]+'%（胜率'+z.win[i]+'%）';
    g+='<rect x="'+(x(k,i)-step/2)+'" y="'+mt+'" width="'+step+'" height="'+ih+'" fill="transparent"><title>'+tip+'</title></rect>';}});
  g+='<text x="'+(ml-8)+'" y="'+(mt-26)+'" font-size="'+CF.fs+'" fill="'+LINE_DN+'" font-weight="700">全市场跌幅家数(只)</text>';
  g+='<text x="'+(W-mr+8)+'" y="'+(mt-26)+'" font-size="'+CF.fs+'" fill="'+LINE_ZT+'" font-weight="700">昨涨停均涨(%)</text>';
  var svg=$('fearChart');if(!svg)return;
  svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.innerHTML=g;
  /* v267：暴露原情绪分时图坐标系，供「资金攻击」把涨停个股攻击图直接叠加到本图上，
     不另起一副主图。每次重绘（切日期/阈值/日数/实时刷新）后自动通知叠加层同步。 */
  var geom={W:W,H:H,ml:ml,mr:mr,mt:mt,mb:mb,ih:ih,dayW:dayW,gap:gap,n:n,mode:VIEW_MODE,CF:CF,
    days:days.slice(),labels:LABELS,colors:COLORS,SLOTS:SLOTS.slice(),NS:NS,x:x,yL:yL,yR:yR,curTh:curTh,
    showAuction:showAuction,anchor:anchorDay,anchorK:days.indexOf(anchorDay),anchorIdx:anchorIdx};
  window.FearUI.geom=geom;
  if(window.FearUI.onDraw)window.FearUI.onDraw(geom);
}

function lvBadge(d){
  var lv=levelOf(d);
  return '<span class="lvbadge" style="background:'+lv.color+'" title="历史 '+(lv.p*100).toFixed(0)+'% 分位">'+lv.name+'</span>';
}
function renderTable(days){
  var h='<thead><tr><th>位置</th><th>日期</th><th>收盘跌超'+curTh+'%</th><th>盘中峰值</th><th>昨涨停收盘均涨</th><th>昨涨停收盘胜率</th></tr></thead><tbody>';
  days.forEach(function(d,k){var rec=MF.days[d],nn=vlen(d),dn=rec.dn[curTh].slice(0,nn);
    var close=lastValid(dn),peak=Math.max.apply(null,dn.filter(function(v){return v!=null;}).concat([0])),z=ZT.days[d],zv=z?lastValid(z.avg.slice(0,nn)):null,zw=z?lastValid(z.win.slice(0,nn)):null;
    var cls=zv==null?'':(zv>0?'pos':'neg');
    h+='<tr><td><span class="ctag" style="background:'+dayColor(d,DAYS[anchorIdx])+'">'+dayLabel(d,DAYS[anchorIdx])+'</span></td><td>'+fmt(d)+'</td><td><b>'+close+'</b></td><td>'+peak+'</td><td class="'+cls+'">'+(zv==null?'—':zv+'%')+'</td><td>'+(zw==null?'—':zw+'%')+'</td></tr>';});
  h+='</tbody>';if($('sumTbl'))$('sumTbl').innerHTML=h;
}

function render(){
  if(!loaded)return;
  var days=windowDays(),today=DAYS[anchorIdx]||days[days.length-1];
  renderPrevMarket(today);
  var tv=vlen(today),t5=MF.days[today].dn['5'].slice(0,tv),tclose=lastValid(t5),tpeak=Math.max.apply(null,t5.filter(function(v){return v!=null;}).concat([0]));
  if($('gauge'))$('gauge').innerHTML='<div class="gauge"><div class="txt"><b>今日 '+fmt(today)+'</b> · 全市场（沪深主板非ST）收盘跌超5% <b>'+tclose+'</b> 只 · 盘中峰值 '+tpeak+' 只。</div></div>';
  drawChart(days);renderTable(days);
}

/* ---------------- 事件绑定（页内按钮，非跳转） ---------------- */
function bind(){
  var prev=$('prev'),next=$('next');
  if(prev)prev.onclick=function(){if(anchorIdx>LO){anchorIdx--;syncYMD();render();}};
  if(next)next.onclick=function(){if(anchorIdx<HI){anchorIdx++;syncYMD();render();}};
  ['selYear','selMonth','selDay'].forEach(function(id){
    var el=$(id);if(el)el.onchange=function(){
      if(id==='selYear'){fillMonths();fillDays();}
      else if(id==='selMonth'){fillDays();}
      anchorFromYMD();
    };
  });
  document.querySelectorAll('.fearth .th').forEach(function(b){b.onclick=function(){
    document.querySelectorAll('.fearth .th').forEach(function(x){x.classList.remove('on');});b.classList.add('on');
    curTh=b.dataset.th;if(loaded)render();};});
  document.querySelectorAll('.fearth .nday').forEach(function(b){b.onclick=function(){
    document.querySelectorAll('.fearth .nday').forEach(function(x){x.classList.remove('on');});b.classList.add('on');
    nDays=+b.dataset.n;LO=minAnchor();anchorIdx=Math.max(LO,Math.min(HI,anchorIdx));renderAnchorOptions();if(loaded)render();};});
  document.querySelectorAll('.fearth .vmod').forEach(function(b){b.onclick=function(){setMode(b.dataset.mode);};});
  var showZtEl=$('showZt');if(showZtEl)showZtEl.onchange=function(){showZt=showZtEl.checked;if(loaded)render();};
  var showAucEl=$('showAuction');if(showAucEl)showAucEl.onchange=function(){showAuction=showAucEl.checked;if(loaded)render();};
  /* v221：刷新按钮只单独刷新情绪分时（浏览器直连腾讯行情 → 原地重绘 + localStorage 持久化），
     不再整页 reload，避免影响复盘站其它模块、也不丢失其它模块的临时状态。 */
  var rf=$('refreshBtn');if(rf){rf.title='仅刷新情绪分时（沪深主板实时行情 → 原地重绘，不影响其它模块）';rf.onclick=function(){refreshFear();};}
}

/* ============ 真·实时刷新：浏览器直连腾讯行情(JSONP式<script>) ============
   腾讯 qt.gtimg.cn 无 Referer 限制，返回 v_代码="字段~..." 全局变量，
   可用<script charset=GBK>跨域加载，绕开 CORS。抓沪深主板(剔除ST)现价涨跌幅 → 实时统计
   跌超阈值家数 + 昨涨停股盘中均涨/胜率，覆盖"今日"最新时点后原地重绘。
   仅更新情绪温度模块，不触碰复盘站其它模块。 */
function symOf(c){return (c.charAt(0)==='6'?'sh':(c.charAt(0)==='0'||c.charAt(0)==='3'||c.charAt(0)==='1'?'sz':'bj'))+c;}
function slotOfNow(){
  // A股交易时段映射到 48 个 5 分钟时点索引；非交易时段返回 -1（用最后有效时点）
  var d=new Date(),hm=d.getHours()*60+d.getMinutes(),mins=hm;
  if(mins<9*60+35||mins>15*60) return -1;
  if(mins>11*60+30&&mins<13*60+5){ // 午休：停在上半天末（11:30 时点），不能指向尾盘槽位
    for(var i2=0;i2<SLOTS.length;i2++)if(SLOTS[i2]==='11:30')return i2;
    return Math.floor(SLOTS.length/2)-1;
  }
  var idx=-1;
  for(var i=0;i<SLOTS.length;i++){var p=SLOTS[i].split(':'),m=(+p[0])*60+(+p[1]);if(m<=mins)idx=i;}
  return idx;
}
function refreshFear(){
  var rf=$('refreshBtn'),old=rf?rf.textContent:'';
  if(rf){rf.disabled=true;rf.textContent='抓取中…';}
  if($('liveTag'))$('liveTag').textContent='正在抓取沪深主板实时行情…';
  var codes=(window.FEAR&&window.FEAR.codes)||[];
  if(!codes.length){if(rf){rf.disabled=false;rf.textContent=old;}if($('liveTag'))$('liveTag').textContent='实时抓取失败：本地无代码表';return;}
  var vals={},BATCH=120,groups=[],i,quoteDay='';
  for(i=0;i<codes.length;i+=BATCH)groups.push(codes.slice(i,i+BATCH));
  var left=groups.length,done=0,failed=0,finished=false;
  function finish(){
    if(finished)return; finished=true;
    var n=Object.keys(vals).length;
    if(n<3000){ // 覆盖不足视为失败，不污染数据；v225：手机端回退强制重载数据源兜底
      if(rf){rf.disabled=false;rf.textContent=old;}
      if($('liveTag'))$('liveTag').textContent='实时抓取仅取到 '+n+' 只行情，正在回退数据源…';
      forceReloadData('实时覆盖不足');
      return;
    }
    // 统计各阈值跌超/涨超家数
    var dn={},up={},t;
    [3,5,7,9].forEach(function(t){dn[t]=0;up[t]=0;});
    for(var c in vals){var v=vals[c];
      [3,5,7,9].forEach(function(t){if(v<=-t)dn[t]++;if(v>=t)up[t]++;});
    }
    // 「今天」=北京时间；数据最后一天若不是今天且行情日期确为今天 → 自动新建今天交易日
    var _bj=new Date(Date.now()+(new Date().getTimezoneOffset()+480)*60000);
    var todayStr=_bj.getFullYear()+('0'+(_bj.getMonth()+1)).slice(-2)+('0'+_bj.getDate()).slice(-2);
    var lastDay=DAYS[DAYS.length-1];
    if(lastDay!==todayStr){
      if(quoteDay!==todayStr){ // 行情非今日（节假日/休市/盘前）：不新建，避免造出假交易日
        if($('liveTag'))$('liveTag').textContent='实时抓取完成 '+n+' 只 · 行情日期 '+quoteDay+'（今日休市或盘前，不新建交易日）';
        if(rf){rf.disabled=false;rf.textContent=old;}
        return;
      }
      /* v238：新建日全天时点初始化为 null（=尚未抓取），不再用 0 铺底。
         0 铺底会让未抓取时段画成贴地直线、且 restoreLive 用「值为0」判断空洞时
         会把这些伪0当成有效值，掩盖真实盘中数据。null 表示"无数据"，绘制时跳过。 */
      var nil=[];for(i=0;i<NS;i++)nil.push(null);
      var rec={n:n,dn:{},up:{},valid:0};
      ['3','5','7','9'].forEach(function(tt){rec.dn[tt]=nil.slice();rec.up[tt]=nil.slice();});
      // v222b修复：昨涨停池必须取"更新DAYS之前"的最后一个交易日(=昨天)，
      // 否则 DAYS 尚未加入今天时虽恰好是昨天，逻辑也写死明确，避免歧义。
      var pool0=window.FEAR.ztpool||{},pd0=DAYS[DAYS.length-1],pl0=pool0[pd0]||[];
      ZT.days[todayStr]={n:pl0.length,avg:nil.slice(),win:nil.slice(),up5:nil.slice(),valid:0};
      MF.days[todayStr]=rec;
      var wasNew=true;
      DAYS=Object.keys(MF.days).sort();
      LO=minAnchor();HI=DAYS.length-1;anchorIdx=HI;
      renderAnchorOptions();
      restoreLive(); // 新建今天后，先把本地已存时点合并回来
      if($('liveTag'))$('liveTag').textContent='已新建交易日 '+fmt(todayStr)+'，写入实时数据…';
    }
    // 定位"今日"（最新交易日）并写入最新时点。
    // v222b关键修复：服务端盘后K线数据(valid字段缺失=按NS满槽处理)是权威且完整的，
    //   盘中实时刷新只应覆盖"最后一个时点"的即时读数，绝不能把 valid 砍短、更不能
    //   把 0..slot 全部抹成同一个当前值——这正是之前分时曲线"断开/变短"的根因。
    //   只有当天是"实时新建"(wasNew, 无服务端数据)时，才逐时点累积推进 valid。
    var today=DAYS[DAYS.length-1],idx=slotOfNow(),slot=(idx>=0?idx:(MF.days[today].valid||NS)-1);
    if(slot<0)slot=NS-1;
    var rec=MF.days[today],hasServer=(!wasNew && !rec.valid); // 服务端完整日：无valid字段=满槽权威
    if(hasServer){
      // 服务端已完整：只覆盖尾点(15:00)为当前读数，valid 保持缺失(=48槽全显)，历史时点一律不动
      var tail=NS-1;
      [3,5,7,9].forEach(function(t){var a=rec.dn[String(t)],b=rec.up[String(t)];
        a[tail]=dn[t];b[tail]=up[t];});
    }else{
      /* v238 关键修复：盘中实时只写「当前这一个时点」，绝不回填历史槽位。
         旧逻辑 for(s2=v0..slot) a[s2]=当前快照，把开盘到当前整段铺成同一值 →
         每次刷新整段永远是同一个数（平线），历史真值被覆盖。现在：每次抓取
         只更新当前 slot 一个点，其余时点保持 null 或上次抓到的真实值，
         曲线由逐次抓取的真实点自然连成；localStorage(saveLive)逐点持久化，
         刷新页面后 restoreLive 把这些离散真实点合并回来，不会退化成平线。 */
      [3,5,7,9].forEach(function(t){var a=rec.dn[String(t)],b=rec.up[String(t)];
        a[slot]=dn[t];b[slot]=up[t];});
      rec.valid=Math.max(rec.valid||0,slot+1);
    }
    // 昨涨停股盘中表现：从涨停池取前一日名单算实时均涨/胜率
    var pool=window.FEAR.ztpool||{},pd=DAYS[DAYS.length-2],pl=pool[pd]||[],pv=[];
    for(var k=0;k<pl.length;k++)if(vals[pl[k]]!=null)pv.push(vals[pl[k]]);
    if(pv.length&&ZT.days[today]){
      var avg=pv.reduce(function(a,b){return a+b;},0)/pv.length;
      var win=pv.filter(function(v){return v>0;}).length/pv.length*100;
      var zr=ZT.days[today];
      if(hasServer){
        // 服务端完整日：只更新尾点，不动 valid
        zr.avg[NS-1]=+avg.toFixed(2);zr.win[NS-1]=+win.toFixed(1);
      }else{
        // v238：同样只写当前 slot，不回填历史（与跌幅家数口径一致，避免红虚线平线）
        zr.avg[slot]=+avg.toFixed(2);zr.win[slot]=+win.toFixed(1);
        zr.valid=Math.max(zr.valid||0,slot+1);
      }
    }
    saveLive(slot,rec,ZT.days[today]); // 持久化本次抓取时点，刷新页面后仍在
    loaded=true;
    render(); // 原地重绘，不影响其它模块
    var tm=new Date().toLocaleTimeString('zh-CN',{hour12:false});
    var lsN=Object.keys((lsGet(today)||{}).slots||{}).length;
    /* v239：非盘中(收盘后/午休)只能抓到"当前这一个时点"的快照，无法回溯开盘以来的
       走势；全天分时由盘后 CI 用K线回填。明确告知用户，避免误以为"抓不到/空白"。 */
    var liveN=0,r5=MF.days[today].dn['5'];for(var q=0;q<r5.length;q++)if(r5[q]!=null)liveN++;
    var hint=(slotOfNow()<0&&liveN<NS)?' · 非盘中只能抓到当前 1 个时点，全天分时待盘后回填':'';
    if($('liveTag'))$('liveTag').textContent='● 实时 '+tm+' · 沪深主板'+n+'只 · 今日已存 '+lsN+' 个时点（刷新不丢）'+hint;
    if(rf){rf.disabled=false;rf.textContent=old;}
  }
  function one(grp){
    var s=document.createElement('script');
    s.charset='gbk';
    s.src='https://qt.gtimg.cn/q='+grp.map(symOf).join(',')+'&_='+Date.now();
    s.onload=function(){
      for(var j=0;j<grp.length;j++){var g=window['v_'+symOf(grp[j])];
        if(g){var f=g.split('~');if(f.length>32){
          var v=parseFloat(f[32]);if(!isNaN(v))vals[grp[j]]=v;
          if(!quoteDay&&f.length>30)quoteDay=String(f[30]).slice(0,8); // 行情日期 yyyymmdd
        }}}
      cleanup();};
    s.onerror=function(){failed++;cleanup();};
    function cleanup(){if(s.parentNode)s.parentNode.removeChild(s);done++;if(done>=left)finish();}
    (document.head||document.body).appendChild(s);
  }
  groups.forEach(one);
  setTimeout(finish,18000); // v225：超时兜底延长到18秒，手机慢网给批量请求更多时间
}

/* ============ 盘中定时自动抓取：每5分钟抓一次并本地保存，避免数据缺失 ============
   浏览器端直连腾讯行情稳定（不受服务端限流），页面打开期间每隔5分钟对齐交易时点自动抓取；
   refreshFear 内部已 saveLive 持久化到 localStorage（刷新不丢，盘后服务端K线数据优先）。 */
var AUTO_TIMER=null,LAST_AUTO_SLOT=-2;
function autoTick(){
  if(!loaded)return;
  var rf=$('refreshBtn');if(rf&&rf.disabled)return; // 上一次还在抓，跳过
  var idx=slotOfNow();
  if(idx<0||idx===LAST_AUTO_SLOT)return;            // 非盘中 或 该时点已自动抓过
  LAST_AUTO_SLOT=idx;
  refreshFear();
}
function startAutoRefresh(){
  if(AUTO_TIMER)clearInterval(AUTO_TIMER);
  var idx0=slotOfNow();
  if(idx0>=0){LAST_AUTO_SLOT=idx0;refreshFear();}   // 仅盘中：打开页面立即抓一次
  AUTO_TIMER=setInterval(autoTick,60000);           // 每分钟检查，对齐到新的5分钟时点才抓
}

/* 对外暴露：题材明细表市场阶段下叠加当日情绪温度 */
function fearBrief(d){
  if(!loaded){if(window.FEAR)applyData(window.FEAR);else return null;}
  if(!MF.days[d])return null;
  var lv=levelOf(d),nn=vlen(d),v=MF.days[d].dn['5'][nn-1],z=ZT.days[d],zv=z?z.avg[nn-1]:null,zw=z?z.win[nn-1]:null;
  return {name:lv.name,color:lv.color,close:v,p:lv.p,zt:zv,win:zw,act:lv.act};
}
/* 对外暴露：以 d 为「今日」的昨/今/明三日情绪分时数据，供题材梯队浮层拼接三日图。
   返回 [昨日,今日,明日]，每项 {day,label,dn,avg,win,daily,valid,close,level,color}；缺失为 null。 */
function fearTriple(d){
  if(!loaded){if(window.FEAR)applyData(window.FEAR);else return null;}
  var i=DAYS.indexOf(d);if(i<0)return null;
  var out=[],lbl=['昨日','今日','明日'],off=[-1,0,1];
  for(var k=0;k<3;k++){
    var day=DAYS[i+off[k]];
    if(!day||!MF.days[day]){out.push(null);continue;}
    var rec=MF.days[day],nn=vlen(day),z=ZT.days[day];
    var dn=rec.dn['5'].slice(0,nn);
    var lv=levelOf(day);
    out.push({day:day,label:lbl[k],dn:dn,
      avg:z?z.avg.slice(0,nn):null,win:z?z.win.slice(0,nn):null,
      daily:!!rec.daily,valid:nn,close:lastValid(dn),level:lv.name,color:lv.color});
  }
  return {slots:SLOTS.slice(),NS:NS,days:out};
}
window.FearUI={init:function(){loadData();bind();startAutoRefresh();},brief:fearBrief,triple:fearTriple,ready:function(){return loaded;},
  setAnchor:setAnchor,getAnchor:function(){return DAYS[anchorIdx];},getAnchorIdx:function(){return anchorIdx;},getDays:function(){return DAYS.slice();},
  setMode:setMode,getMode:function(){return VIEW_MODE;}};
})();
