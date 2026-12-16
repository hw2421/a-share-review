/* 情绪温度 UI —— 山顶洞人复盘首页内嵌（非跳转）。
   独立于 fear.html；数据复用 fear_data.js 的 window.FEAR。
   IIFE 隔离变量，避免与 app.js 全局符号冲突。 */
(function(){
'use strict';
var $=function(id){return document.getElementById(id);};
var MF={days:{},meta:{},slots:[]},ZT={days:{}},LIVE={};
var DAYS=[],SLOTS=[],NS=0,close5=[],neutral={},loaded=false;
var curTh='5',nDays=2,anchorIdx=0,LO=0,HI=0,showZt=true;
var LINE_DN='#2ebd85',LINE_ZT='#f5455c',LINE_ZERO='#f0b90b';
/* 市场阶段配色，与空间情绪模块一致（突破红/主升紫/补涨黄/节点青） */
var STAGE_SOLID={'节点':'#9fe3e0','补涨':'#ffd24a','突破':'#f5455c','主升':'#a55eea'};
var STAGE_TXT={'节点':'#1f4f4c','补涨':'#5a4300','突破':'#fff','主升':'#fff'};
var STAGE_IDX={};   // date -> stage 记录（来自 window.REVIEW.stages）
var LVCOL=['#2ebd85','#5fd0a8','#f0b90b','#ff7a45','#f5455c'];
var LVNAME=['乐观','中性偏暖','中性偏冷','悲观','恐慌'];
var DAYLAB={2:['昨日','今日'],3:['前日','昨日','今日'],5:['前4日','前3日','前日','昨日','今日']};
var DAYCOL={2:['#5b7aa6','#9fe8f2'],3:['#8fa3bf','#5b7aa6','#9fe8f2'],5:['#6b7c95','#7f93b0','#8fa3bf','#5b7aa6','#9fe8f2']};

function pctRank(val,arr){var c=0;for(var i=0;i<arr.length;i++)if(arr[i]<=val)c++;return c/arr.length;}
function levelOf(d){
  /* 取最后「有效」时点：历史收盘日=NS-1，盘中日=valid-1（收盘后 Actions 数据为全48点） */
  var v=MF.days[d].dn['5'][Math.max(0,Math.min(NS,vlen(d))-1)],p=pctRank(v,close5);
  if(p>=0.90)return {name:'恐慌',color:LVCOL[4],p:p,desc:'大跌家数处于历史最高10%',act:'空仓观望，等次日大跌家数明显回落'};
  if(p>=0.75)return {name:'悲观',color:LVCOL[3],p:p,desc:'市场氛围差，亏钱效应明显',act:'原则不出手；如手痒只打最硬人气板、单票≤20%试错'};
  if(p>=0.50)return {name:'中性偏冷',color:LVCOL[2],p:p,desc:'分歧较大，情绪转弱',act:'降仓30-40%，只做最强主线，避免接力后排'};
  if(p>=0.25)return {name:'中性偏暖',color:LVCOL[1],p:p,desc:'情绪尚可，赚钱效应一般',act:'聚焦最强主线核心，正常仓位40-60%'};
  return {name:'乐观',color:LVCOL[0],p:p,desc:'大跌家数少，氛围健康',act:'积极出手，可接人气龙头分歧做弱转强，仓位60-80%'};
}
function fmt(d){return d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6);}
function vlen(d){var rec=MF.days[d];return Math.max(1,Math.min(NS,rec.valid||NS));}
/* ---------------- 情绪双向锚点（口径同 sentiment_anchor.py 回测，229个收盘日） ----------------
   基于每日收盘跌超5%家数的滚动分位（只用当日之前完整日，无前视），四阶段周期：
   D1 情绪退潮：跌超5%家数单日骤增（≥昨日1.5倍）且升破75%分位 → 次日76%概率继续恶化（升12/降37），
                涨停胜率降至53.4%（基准66.3%）→ 收手防守
   D2 情绪恶劣：家数连续2日上升 且 处于≥75%分位高位 → 恐慌见顶，次日83%概率家数回落（升5/降25），
                但涨停胜率仍仅54.3% → 不抄底
   R3 情绪好转：昨日≥75%分位 且 今日回落≥30% → 涨停胜率69.6%、均溢+0.36% → 可试错最强人气板
   R2 情绪修复：近5日曾≥75%分位 且 今日回落至中位线以下(<50%) → 涨停胜率69.8%，
                次日80%概率情绪继续好转（升39/降10）→ 恢复仓位
   周期：退潮 → 恶劣 → 好转 → 修复。仅对「完整收盘日」标记；今日盘中不标（收盘后更新再判定）。 */
var ANCOL={D1:'#ff8f4d',D2:'#f5455c',R3:'#2ebd85',R2:'#39c5bb'};
var ANTXT={D1:'情绪退潮',D2:'情绪恶劣',R3:'情绪好转',R2:'情绪修复'};
var ANMARK={};   // date -> 'D1'|'D2'|'R3'|'R2'
var anSeqFull=[]; // 完整收盘日序列
function computeAnchors(){
  ANMARK={};
  var full=DAYS.filter(function(d){var r=MF.days[d];return !r.valid||r.valid>=NS;});
  anSeqFull=full;
  if(full.length<35)return;
  var vs=full.map(function(d){return MF.days[d].dn['5'][NS-1];});
  var ps=[];
  var i,j;
  for(i=0;i<full.length;i++){
    if(i>=30){
      var h=vs.slice(0,i).sort(function(a,b){return a-b;});
      var c=0;for(j=0;j<h.length;j++)if(h[j]<=vs[i])c++;
      ps[i]=c/h.length;
    }else ps[i]=null;
  }
  for(i=2;i<full.length;i++){
    var v=vs[i];
    if(ps[i]!=null&&ps[i]>=0.75&&vs[i]>vs[i-1]&&vs[i-1]>vs[i-2]){ANMARK[full[i]]='D2';continue;}
    if(ps[i]!=null&&ps[i]>=0.75&&vs[i-1]>0&&v>=vs[i-1]*1.5){ANMARK[full[i]]='D1';continue;}
    if(ps[i-1]!=null&&ps[i-1]>=0.75&&vs[i-1]>0&&v<=vs[i-1]*0.70){ANMARK[full[i]]='R3';continue;}
    if(ps[i]!=null&&ps[i]<0.50){
      var hi=false;
      for(j=Math.max(0,i-4);j<=i;j++)if(ps[j]!=null&&ps[j]>=0.75){hi=true;break;}
      if(hi)ANMARK[full[i]]='R2';
    }
  }
}
function anBadge(d){
  var m=ANMARK[d];
  if(!m)return '';
  return '<span class="anbadge" style="color:'+ANCOL[m]+';border-color:'+ANCOL[m]+'" title="情绪锚点：'+ANTXT[m]+'">'+ANTXT[m]+'</span>';
}
function windowDays(){var out=[],i;for(i=anchorIdx-nDays+1;i<=anchorIdx;i++)if(DAYS[i])out.push(DAYS[i]);return out;}
function minAnchor(){return Math.max(0,nDays-1);}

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
  if(mx>=0){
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
  MF=j.mf;ZT=j.zt||{days:{}};LIVE=j.live||{};
  DAYS=Object.keys(MF.days).sort();SLOTS=MF.slots||[];NS=SLOTS.length;
  restoreLive();  // 合并盘中手动抓取的本地时点（盘后K线数据优先）
  /* 收盘口径基准只取「完整日」：盘中日(valid<NS)不混入分位基准 */
  var fullDays=DAYS.filter(function(d){var r=MF.days[d];return !r.valid||r.valid>=NS;});
  close5=fullDays.map(function(d){return MF.days[d].dn['5'][NS-1];});
  /* 情绪中性线：各阈值口径下「全历史收盘家数」的中位数(p=0.5)，与 levelOf 分档的 0.5 边界一致 */
  neutral={};
  ['3','5','7','9'].forEach(function(t){
    var a=fullDays.map(function(d){return MF.days[d].dn[t][NS-1];}).sort(function(x,y){return x-y;});
    neutral[t]=a.length?a[Math.floor(a.length/2)]:0;
  });
  LO=minAnchor();HI=DAYS.length-1;
  if(!loaded||anchorIdx>HI||anchorIdx<LO)anchorIdx=HI;
  loaded=true;
  computeAnchors();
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
  /* 最近情绪锚点：从「今日」往前找最近一个带标记的收盘日 */
  var anD=null,anM=null,i0=DAYS.indexOf(today),i;
  for(i=i0;i>=0&&i>i0-8;i--){if(ANMARK[DAYS[i]]){anD=DAYS[i];anM=ANMARK[DAYS[i]];break;}}
  var anHtml='';
  if(anD){
    var fresh=(anD===today)?'今日':'距'+Math.abs(i0-i)+'日';
    anHtml='<span class="psep"></span><span class="panch" style="color:'+ANCOL[anM]+'">锚点 <b>'+ANTXT[anM]+'</b>（'+fmt(anD)+'·'+fresh+'）</span>';
  }
  el.innerHTML='<div class="prevbar"><span class="ptitle">昨日市场</span><span class="pdate">'+fmt(pd)+'</span>'+
    '<span class="psep"></span><span class="psuplbl">市场阶段</span>'+
    '<span class="pstage" style="background:'+col+';color:'+txt+'">'+st+'</span>'+
    '<span class="psep"></span>'+supHtml+lead+anHtml+'</div>';
}
function renderAnchorOptions(){
  var sel=$('selAnchor');if(!sel)return;
  sel.innerHTML=DAYS.map(function(d,i){return '<option value="'+i+'"'+(i<LO?' disabled':'')+'>'+fmt(d)+(i<LO?'（无前序）':'')+'</option>';}).join('');
  sel.value=anchorIdx;
}
function loadData(){
  var j=window.FEAR;
  if(j){
    applyData(j);
    /* 打开/刷新页面后自动抓一次实时行情：数据缺"今天"时自动新建今天交易日并写入实时数据 */
    setTimeout(function(){if(loaded)refreshFear();},2000);
  }
  else if($('liveTag')){$('liveTag').textContent='数据加载失败：fear_data.js 未载入';}
}

/* ---------------- 主分时图（N日横向拼接，双轴） ---------------- */
function drawChart(days){
  var W=1240,H=520,ml=60,mr=74,mt=64,mb=52;
  var iw=W-ml-mr,ih=H-mt-mb,n=days.length,gap=20,dayW=(iw-gap*(n-1))/n;
  var LABELS=DAYLAB[n]||DAYLAB[3],COLORS=DAYCOL[n]||DAYCOL[3];
  var x=function(k,i){return ml+k*(dayW+gap)+(i/(NS-1))*dayW;};
  var maxDn=10;
  days.forEach(function(d){var a=MF.days[d].dn[curTh],nn=vlen(d),i;for(i=0;i<nn;i++)if(a[i]>maxDn)maxDn=a[i];});
  maxDn=Math.ceil(maxDn*1.12/50)*50;
  var yL=function(v){return mt+ih-v/maxDn*ih;};
  var zmin=0,zmax=0,hasZt=false;
  days.forEach(function(d){var z=ZT.days[d];if(z){var nn=vlen(d),i;for(i=0;i<nn;i++){if(z.avg[i]<zmin)zmin=z.avg[i];if(z.avg[i]>zmax)zmax=z.avg[i];hasZt=true;}}});
  if(!hasZt){zmin=-2;zmax=4;}
  zmin=Math.floor(Math.min(zmin,-2));zmax=Math.ceil(Math.max(zmax,4));if(zmax-zmin<6)zmax=zmin+6;
  var yR=function(v){return mt+ih-(v-zmin)/(zmax-zmin)*ih;};
  var g='',k,j;
  days.forEach(function(d,k){var bx=ml+k*(dayW+gap);
    g+='<rect x="'+bx+'" y="'+mt+'" width="'+dayW+'" height="'+ih+'" fill="'+(k===n-1?'#161f30':'#141b2b')+'"/>';
    var dailyOnly=!!MF.days[d].daily;
    var m=ANMARK[d];
    var sub='';
    if(dailyOnly)sub+='<text x="'+(bx+dayW/2-(m?34:0))+'" y="'+(mt+7)+'" text-anchor="middle" font-size="11" font-weight="700" fill="#c9a227">收盘口径</text>';
    if(m)sub+='<text x="'+(bx+dayW/2+(dailyOnly?34:0))+'" y="'+(mt+7)+'" text-anchor="middle" font-size="12.5" font-weight="800" fill="'+ANCOL[m]+'">●'+ANTXT[m]+'</text>';
    g+='<text x="'+(bx+dayW/2)+'" y="'+(mt-10)+'" text-anchor="middle" font-size="20" font-weight="800" fill="'+COLORS[k]+'">'+LABELS[k]+'　'+fmt(d)+'</text>'+sub;});
  for(k=0;k<=4;k++){var v=maxDn*k/4;g+='<line x1="'+ml+'" y1="'+yL(v)+'" x2="'+(W-mr)+'" y2="'+yL(v)+'" stroke="#1f2937"/><text x="'+(ml-8)+'" y="'+(yL(v)+4)+'" text-anchor="end" font-size="11" fill="#78849a">'+Math.round(v)+'</text>';}
  for(k=0;k<=4;k++){var zv=zmax-(zmax-zmin)*k/4;if(Math.abs(zv)<0.05)continue;g+='<text x="'+(W-mr+8)+'" y="'+(yL(maxDn*(4-k)/4)+4)+'" text-anchor="start" font-size="10.5" fill="'+LINE_ZT+'">'+zv.toFixed(1)+'%</text>';}
  /* 情绪中性线：当前阈值口径的历史收盘家数中位数（p=0.5），白色，左轴家数坐标。线上=偏恐慌、线下=偏乐观 */
  var nv=neutral[curTh]||0, yNeu=yL(nv);
  if(nv>0&&yNeu>=mt&&yNeu<=mt+ih){
    g+='<line x1="'+ml+'" y1="'+yNeu+'" x2="'+(W-mr)+'" y2="'+yNeu+'" stroke="#ffffff" stroke-width="1.5" stroke-dasharray="8 5" opacity=".78"/>';
    g+='<text x="'+(ml+6)+'" y="'+(yNeu-5)+'" font-size="11" fill="#ffffff" font-weight="700" opacity=".9">情绪中性线 '+nv+'</text>';
  }
  var yZero=yR(0);
  g+='<line x1="'+ml+'" y1="'+yZero+'" x2="'+(W-mr)+'" y2="'+yZero+'" stroke="'+LINE_ZERO+'" stroke-width="1.4" stroke-dasharray="6 4" opacity=".85"/>';
  g+='<text x="'+(W-mr+6)+'" y="'+(yZero-6)+'" text-anchor="start" font-size="11" fill="'+LINE_ZERO+'" font-weight="800">0%</text>';
  var tm=[['09:35',0],['10:30',10],['11:30',23],['14:00',32],['15:00',47]];
  days.forEach(function(d,k){tm.forEach(function(pair){var t=pair[0],idx=pair[1];if(idx>=NS)return;
    g+='<line x1="'+x(k,idx)+'" y1="'+mt+'" x2="'+x(k,idx)+'" y2="'+(mt+ih)+'" stroke="#182133"/>';
    if((t==='09:35'&&k>0)||(t==='15:00'&&k<n-1))return;
    g+='<text x="'+x(k,idx)+'" y="'+(H-mb+20)+'" text-anchor="middle" font-size="11" fill="#78849a">'+t+'</text>';});});
  for(k=1;k<n;k++){var sx=ml+k*(dayW+gap)-gap/2;g+='<line x1="'+sx+'" y1="'+mt+'" x2="'+sx+'" y2="'+(mt+ih)+'" stroke="#2b3a54" stroke-width="1.2" stroke-dasharray="4 4"/>';}
  days.forEach(function(d,k){var arr=MF.days[d].dn[curTh],nn=vlen(d),p='',i;
    for(i=0;i<nn;i++)p+=(i?'L':'M')+x(k,i).toFixed(1)+' '+yL(arr[i]).toFixed(1)+' ';
    g+='<path d="'+p+'" fill="none" stroke="'+LINE_DN+'" stroke-width="2.6" stroke-linejoin="round"/>';
    if(showZt){var z=ZT.days[d];if(z){var q='',zn=Math.min(nn,z.avg.length);for(i=0;i<zn;i++)q+=(i?'L':'M')+x(k,i).toFixed(1)+' '+yR(z.avg[i]).toFixed(1)+' ';g+='<path d="'+q+'" fill="none" stroke="'+LINE_ZT+'" stroke-width="2.4" stroke-dasharray="6 4" stroke-linejoin="round"/>';}}});
  var step=dayW/(NS-1);
  days.forEach(function(d,k){var nn=vlen(d),i;for(i=0;i<nn;i++){
    var dn=MF.days[d].dn[curTh][i],z=ZT.days[d];
    var tip=LABELS[k]+' '+fmt(d)+' '+SLOTS[i]+(MF.days[d].daily?'（收盘口径）':'')+'\n跌超'+curTh+'%：'+dn+'只';
    if(z)tip+='\n昨涨停股均涨：'+z.avg[i]+'%（胜率'+z.win[i]+'%）';
    g+='<rect x="'+(x(k,i)-step/2)+'" y="'+mt+'" width="'+step+'" height="'+ih+'" fill="transparent"><title>'+tip+'</title></rect>';}});
  g+='<text x="'+(ml-8)+'" y="'+(mt-26)+'" font-size="10.5" fill="'+LINE_DN+'" font-weight="700">跌幅家数(只)</text>';
  g+='<text x="'+(W-mr+8)+'" y="'+(mt-26)+'" font-size="10.5" fill="'+LINE_ZT+'" font-weight="700">昨涨停均涨(%)</text>';
  var svg=$('fearChart');if(!svg)return;
  svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.innerHTML=g;
}

function lvBadge(d){
  var lv=levelOf(d);
  return '<span class="lvbadge" style="background:'+lv.color+'" title="历史 '+(lv.p*100).toFixed(0)+'% 分位">'+lv.name+'</span>';
}
function renderTable(days){
  var LABELS=DAYLAB[days.length]||DAYLAB[3];
  var h='<thead><tr><th>位置</th><th>日期</th><th>收盘跌超'+curTh+'%</th><th>盘中峰值</th><th>情绪档</th><th>昨涨停收盘均涨</th><th>昨涨停收盘胜率</th></tr></thead><tbody>';
  days.forEach(function(d,k){var rec=MF.days[d],nn=vlen(d),dn=rec.dn[curTh].slice(0,nn);
    var close=dn[nn-1],peak=Math.max.apply(null,dn),z=ZT.days[d],zv=z?z.avg[nn-1]:null,zw=z?z.win[nn-1]:null;
    var cls=zv==null?'':(zv>0?'pos':'neg');
    h+='<tr><td><span class="ctag" style="background:'+DAYCOL[days.length][k]+'">'+LABELS[k]+'</span></td><td>'+fmt(d)+'</td><td><b>'+close+'</b></td><td>'+peak+'</td><td>'+lvBadge(d)+'</td><td class="'+cls+'">'+(zv==null?'—':zv+'%')+'</td><td>'+(zw==null?'—':zw+'%')+'</td></tr>';});
  h+='</tbody>';if($('sumTbl'))$('sumTbl').innerHTML=h;
}

function render(){
  if(!loaded)return;
  var days=windowDays(),today=days[days.length-1],lv=levelOf(today);
  renderPrevMarket(today);
  var tv=vlen(today),tclose=MF.days[today].dn['5'][tv-1];
  if($('gauge'))$('gauge').innerHTML='<div class="gauge"><div class="lvbadge" style="font-size:19px;padding:5px 14px;background:'+lv.color+'">今日 '+lv.name+'</div><div class="txt"><b>'+fmt(today)+'</b> · '+lv.desc+'。<br><span class="small">收盘跌超5%家数 '+tclose+' 只，历史 '+(lv.p*100).toFixed(0)+'% 分位。</span></div></div>';
  if($('adviceBox'))$('adviceBox').innerHTML='<b class="k">次日操作建议：</b>'+lv.act+'　<span class="info">（依据今日情绪档位「'+lv.name+'」，历史 '+(lv.p*100).toFixed(0)+'% 分位）</span>';
  drawChart(days);renderTable(days);
}

/* ---------------- 事件绑定（页内按钮，非跳转） ---------------- */
function bind(){
  var prev=$('prev'),next=$('next'),sel=$('selAnchor');
  if(prev)prev.onclick=function(){if(anchorIdx>LO){anchorIdx--;sel.value=anchorIdx;render();}};
  if(next)next.onclick=function(){if(anchorIdx<HI){anchorIdx++;sel.value=anchorIdx;render();}};
  if(sel){
    sel.innerHTML=DAYS.map(function(d,i){return '<option value="'+i+'"'+(i<LO?' disabled':'')+'>'+fmt(d)+(i<LO?'（无前序）':'')+'</option>';}).join('');sel.value=anchorIdx;
    sel.onchange=function(e){anchorIdx=Math.max(LO,Math.min(HI,+e.target.value));sel.value=anchorIdx;render();};
  }
  document.querySelectorAll('.fearth .th').forEach(function(b){b.onclick=function(){
    document.querySelectorAll('.fearth .th').forEach(function(x){x.classList.remove('on');});b.classList.add('on');
    curTh=b.dataset.th;if(loaded)render();};});
  document.querySelectorAll('.fearth .nday').forEach(function(b){b.onclick=function(){
    document.querySelectorAll('.fearth .nday').forEach(function(x){x.classList.remove('on');});b.classList.add('on');
    nDays=+b.dataset.n;LO=minAnchor();anchorIdx=Math.max(LO,Math.min(HI,anchorIdx));renderAnchorOptions();if(loaded)render();};});
  var showZtEl=$('showZt');if(showZtEl)showZtEl.onchange=function(){showZt=showZtEl.checked;if(loaded)render();};
  var rf=$('refreshBtn');if(rf)rf.onclick=refreshFear;
}

/* ============ 真·实时刷新：浏览器直连腾讯行情(JSONP式<script>) ============
   腾讯 qt.gtimg.cn 无 Referer 限制，返回 v_代码="字段~..." 全局变量，
   可用<script charset=GBK>跨域加载，绕开 CORS。抓全市场现价涨跌幅 → 实时统计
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
  if($('liveTag'))$('liveTag').textContent='正在抓取全市场实时行情…';
  var codes=(window.FEAR&&window.FEAR.codes)||[];
  if(!codes.length){if(rf){rf.disabled=false;rf.textContent=old;}if($('liveTag'))$('liveTag').textContent='实时抓取失败：本地无代码表';return;}
  var vals={},BATCH=120,groups=[],i,quoteDay='';
  for(i=0;i<codes.length;i+=BATCH)groups.push(codes.slice(i,i+BATCH));
  var left=groups.length,done=0,failed=0,finished=false;
  function finish(){
    if(finished)return; finished=true;
    var n=Object.keys(vals).length;
    if(n<3000){ // 覆盖不足视为失败，不污染数据
      if(rf){rf.disabled=false;rf.textContent=old;}
      if($('liveTag'))$('liveTag').textContent='实时抓取失败：仅取到 '+n+' 只行情';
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
      var zero=[];for(i=0;i<NS;i++)zero.push(0);
      var rec={n:n,dn:{},up:{}};
      ['3','5','7','9'].forEach(function(tt){rec.dn[tt]=zero.slice();rec.up[tt]=zero.slice();});
      MF.days[todayStr]=rec;
      var pool0=window.FEAR.ztpool||{},pd0=DAYS[DAYS.length-1],pl0=pool0[pd0]||[];
      var z0=[];for(i=0;i<NS;i++){z0.push(0);}
      ZT.days[todayStr]={n:pl0.length,avg:z0.slice(),win:z0.slice(),up5:z0.slice(),valid:0};
      DAYS=Object.keys(MF.days).sort();
      LO=minAnchor();HI=DAYS.length-1;anchorIdx=HI;
      renderAnchorOptions();
      restoreLive(); // 新建今天后，先把本地已存时点合并回来
      if($('liveTag'))$('liveTag').textContent='已新建交易日 '+fmt(todayStr)+'，写入实时数据…';
    }
    // 定位"今日"（最新交易日）并写入最新时点；若与已有 valid 之间有空洞，用当前读数补齐（Actions 每5分钟会用K线数据覆盖为准）
    var today=DAYS[DAYS.length-1],idx=slotOfNow(),slot=(idx>=0?idx:(MF.days[today].valid||NS)-1);
    if(slot<0)slot=NS-1;
    var rec=MF.days[today],v0=Math.min(rec.valid||0,slot);
    [3,5,7,9].forEach(function(t){var a=rec.dn[String(t)],b=rec.up[String(t)];
      for(var s2=v0;s2<=slot;s2++){a[s2]=dn[t];b[s2]=up[t];}});
    rec.valid=slot+1;
    // 昨涨停股盘中表现：从涨停池取前一日名单算实时均涨/胜率
    var pool=window.FEAR.ztpool||{},pd=DAYS[DAYS.length-2],pl=pool[pd]||[],pv=[];
    for(var k=0;k<pl.length;k++)if(vals[pl[k]]!=null)pv.push(vals[pl[k]]);
    if(pv.length&&ZT.days[today]){
      var avg=pv.reduce(function(a,b){return a+b;},0)/pv.length;
      var win=pv.filter(function(v){return v>0;}).length/pv.length*100;
      var zr=ZT.days[today],zv0=Math.min(zr.valid||0,slot);
      for(var s2=zv0;s2<=slot;s2++){zr.avg[s2]=+avg.toFixed(2);zr.win[s2]=+win.toFixed(1);}
      zr.valid=slot+1;
    }
    saveLive(slot,rec,ZT.days[today]); // 持久化本次抓取时点，刷新页面后仍在
    loaded=true;
    render(); // 原地重绘，不影响其它模块
    var tm=new Date().toLocaleTimeString('zh-CN',{hour12:false});
    var lsN=Object.keys((lsGet(today)||{}).slots||{}).length;
    if($('liveTag'))$('liveTag').textContent='● 实时 '+tm+' · 全市场'+n+'只 · 今日已存 '+lsN+' 个时点（刷新不丢）';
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
  setTimeout(finish,12000); // 超时兜底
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
      daily:!!rec.daily,valid:nn,close:dn[nn-1],level:lv.name,color:lv.color});
  }
  return {slots:SLOTS.slice(),NS:NS,days:out};
}
window.FearUI={init:function(){loadData();bind();},brief:fearBrief,triple:fearTriple,ready:function(){return loaded;}};
})();
