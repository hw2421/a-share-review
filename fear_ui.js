/* 情绪温度 UI —— 山顶洞人复盘首页内嵌（非跳转）。
   独立于 fear.html；数据复用 fear_data.js 的 window.FEAR。
   IIFE 隔离变量，避免与 app.js 全局符号冲突。 */
(function(){
'use strict';
var $=function(id){return document.getElementById(id);};
var MF={days:{},meta:{},slots:[]},ZT={days:{}},LIVE={};
var DAYS=[],SLOTS=[],NS=0,close5=[],loaded=false;
var curTh='5',nDays=2,anchorIdx=0,LO=0,HI=0,showZt=true;
var LINE_DN='#2ebd85',LINE_ZT='#f5455c',LINE_ZERO='#f0b90b';
var LVCOL=['#2ebd85','#5fd0a8','#f0b90b','#ff7a45','#f5455c'];
var LVNAME=['乐观','中性偏暖','中性偏冷','悲观','恐慌'];
var DAYLAB={2:['昨日','今日'],3:['前日','昨日','今日'],5:['前4日','前3日','前日','昨日','今日']};
var DAYCOL={2:['#5b7aa6','#9fe8f2'],3:['#8fa3bf','#5b7aa6','#9fe8f2'],5:['#6b7c95','#7f93b0','#8fa3bf','#5b7aa6','#9fe8f2']};

function pctRank(val,arr){var c=0;for(var i=0;i<arr.length;i++)if(arr[i]<=val)c++;return c/arr.length;}
function levelOf(d){
  var v=MF.days[d].dn['5'][NS-1],p=pctRank(v,close5);
  if(p>=0.90)return {name:'恐慌',color:LVCOL[4],p:p,desc:'大跌家数处于历史最高10%',act:'空仓观望，等次日大跌家数明显回落'};
  if(p>=0.75)return {name:'悲观',color:LVCOL[3],p:p,desc:'市场氛围差，亏钱效应明显',act:'原则不出手；如手痒只打最硬人气板、单票≤20%试错'};
  if(p>=0.50)return {name:'中性偏冷',color:LVCOL[2],p:p,desc:'分歧较大，情绪转弱',act:'降仓30-40%，只做最强主线，避免接力后排'};
  if(p>=0.25)return {name:'中性偏暖',color:LVCOL[1],p:p,desc:'情绪尚可，赚钱效应一般',act:'聚焦最强主线核心，正常仓位40-60%'};
  return {name:'乐观',color:LVCOL[0],p:p,desc:'大跌家数少，氛围健康',act:'积极出手，可接人气龙头分歧做弱转强，仓位60-80%'};
}
function fmt(d){return d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6);}
function vlen(d){var rec=MF.days[d];return Math.max(1,Math.min(NS,rec.valid||NS));}
function windowDays(){var out=[],i;for(i=anchorIdx-nDays+1;i<=anchorIdx;i++)if(DAYS[i])out.push(DAYS[i]);return out;}
function minAnchor(){return Math.max(0,nDays-1);}

function applyData(j){
  MF=j.mf;ZT=j.zt||{days:{}};LIVE=j.live||{};
  DAYS=Object.keys(MF.days).sort();SLOTS=MF.slots||[];NS=SLOTS.length;
  close5=DAYS.map(function(d){return MF.days[d].dn['5'][NS-1];});
  LO=minAnchor();HI=DAYS.length-1;
  if(!loaded||anchorIdx>HI||anchorIdx<LO)anchorIdx=HI;
  loaded=true;
  renderAnchorOptions();
  if($('liveTag'))$('liveTag').textContent='数据截至 '+(MF.meta&&MF.meta.last?fmt(MF.meta.last):'-')+' · 共 '+DAYS.length+' 个交易日';
  render();
}
function renderAnchorOptions(){
  var sel=$('selAnchor');if(!sel)return;
  sel.innerHTML=DAYS.map(function(d,i){return '<option value="'+i+'"'+(i<LO?' disabled':'')+'>'+fmt(d)+(i<LO?'（无前序）':'')+'</option>';}).join('');
  sel.value=anchorIdx;
}
function loadData(){
  var j=window.FEAR;
  if(j){applyData(j);}
  else if($('liveTag')){$('liveTag').textContent='数据加载失败：fear_data.js 未载入';}
}

/* ---------------- 主分时图（N日横向拼接，双轴） ---------------- */
function drawChart(days){
  var W=1240,H=520,ml=60,mr=74,mt=54,mb=52;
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
    g+='<text x="'+(bx+dayW/2)+'" y="'+(mt-14)+'" text-anchor="middle" font-size="14" font-weight="800" fill="'+COLORS[k]+'">'+LABELS[k]+'　'+fmt(d)+'</text>';});
  for(k=0;k<=4;k++){var v=maxDn*k/4;g+='<line x1="'+ml+'" y1="'+yL(v)+'" x2="'+(W-mr)+'" y2="'+yL(v)+'" stroke="#1f2937"/><text x="'+(ml-8)+'" y="'+(yL(v)+4)+'" text-anchor="end" font-size="11" fill="#78849a">'+Math.round(v)+'</text>';}
  for(k=0;k<=4;k++){var zv=zmax-(zmax-zmin)*k/4;if(Math.abs(zv)<0.05)continue;g+='<text x="'+(W-mr+8)+'" y="'+(yL(maxDn*(4-k)/4)+4)+'" text-anchor="start" font-size="10.5" fill="'+LINE_ZT+'">'+zv.toFixed(1)+'%</text>';}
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
    var tip=LABELS[k]+' '+fmt(d)+' '+SLOTS[i]+'\n跌超'+curTh+'%：'+dn+'只';
    if(z)tip+='\n昨涨停股均涨：'+z.avg[i]+'%（胜率'+z.win[i]+'%）';
    g+='<rect x="'+(x(k,i)-step/2)+'" y="'+mt+'" width="'+step+'" height="'+ih+'" fill="transparent"><title>'+tip+'</title></rect>';}});
  g+='<text x="'+(ml-8)+'" y="'+(mt-26)+'" font-size="10.5" fill="'+LINE_DN+'" font-weight="700">跌幅家数(只)</text>';
  g+='<text x="'+(W-mr+8)+'" y="'+(mt-26)+'" font-size="10.5" fill="'+LINE_ZT+'" font-weight="700">昨涨停均涨(%)</text>';
  var svg=$('fearChart');if(!svg)return;
  svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.innerHTML=g;
}

function renderTable(days){
  var LABELS=DAYLAB[days.length]||DAYLAB[3];
  var h='<thead><tr><th>位置</th><th>日期</th><th>收盘跌超'+curTh+'%</th><th>盘中峰值</th><th>情绪档</th><th>昨涨停收盘均涨</th><th>昨涨停收盘胜率</th></tr></thead><tbody>';
  days.forEach(function(d,k){var rec=MF.days[d],nn=vlen(d),dn=rec.dn[curTh].slice(0,nn);
    var close=dn[nn-1],peak=Math.max.apply(null,dn),z=ZT.days[d],zv=z?z.avg[nn-1]:null,zw=z?z.win[nn-1]:null;
    var cls=zv==null?'':(zv>0?'pos':'neg');
    h+='<tr><td><span class="ctag" style="background:'+DAYCOL[days.length][k]+'">'+LABELS[k]+'</span></td><td>'+fmt(d)+'</td><td><b>'+close+'</b></td><td>'+peak+'</td><td>'+levelOf(d).name+'</td><td class="'+cls+'">'+(zv==null?'—':zv+'%')+'</td><td>'+(zw==null?'—':zw+'%')+'</td></tr>';});
  h+='</tbody>';if($('sumTbl'))$('sumTbl').innerHTML=h;
}

function render(){
  if(!loaded)return;
  var days=windowDays(),today=days[days.length-1],lv=levelOf(today);
  if($('anchorInfo'))$('anchorInfo').textContent='窗口：'+days.map(function(d,i){return (DAYLAB[days.length]||DAYLAB[3])[i]+' '+fmt(d);}).join('　|　');
  var tv=vlen(today),tclose=MF.days[today].dn['5'][tv-1];
  if($('gauge'))$('gauge').innerHTML='<div class="gauge"><div class="badge" style="background:'+lv.color+'">今日 '+lv.name+'</div><div class="txt"><b>'+fmt(today)+'</b> · '+lv.desc+'。<br><span class="small">收盘跌超5%家数 '+tclose+' 只，历史 '+(lv.p*100).toFixed(0)+'% 分位。</span></div></div>';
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
  var rf=$('refreshBtn');if(rf)rf.onclick=function(){rf.disabled=true;var t=rf.textContent;rf.textContent='刷新中…';loadData();rf.disabled=false;rf.textContent=t;};
  var land=$('landBtn'),exit=$('exitLand');
  if(land)land.onclick=function(){
    var card=$('fearCard');if(card)card.classList.add('landscape');
    if(document.body)document.body.classList.add('fear-land-on');
    /* 请求浏览器全屏（手机横屏看盘）；失败也不影响 CSS 铺满方案 */
    var host=card||document.documentElement;
    if(host&&host.requestFullscreen){try{host.requestFullscreen().catch(function(){});}catch(e){}}
    setTimeout(function(){if(loaded)drawChart(windowDays());},80);
  };
  if(exit)exit.onclick=function(){exitLandscape();};
  if(document.addEventListener)document.addEventListener('fullscreenchange',function(){
    if(!document.fullscreenElement){
      var card=$('fearCard');if(card)card.classList.remove('landscape');
      if(document.body)document.body.classList.remove('fear-land-on');
      if(loaded)drawChart(windowDays());
    }
  });
}
function exitLandscape(){
  var card=$('fearCard');if(card)card.classList.remove('landscape');
  if(document.body)document.body.classList.remove('fear-land-on');
  if(document.exitFullscreen&&document.fullscreenElement){try{document.exitFullscreen().catch(function(){});}catch(e){}}
  if(loaded)drawChart(windowDays());
}

/* 对外暴露：题材明细表市场阶段下叠加当日情绪温度 */
function fearBrief(d){
  if(!loaded){if(window.FEAR)applyData(window.FEAR);else return null;}
  if(!MF.days[d])return null;
  var lv=levelOf(d),nn=vlen(d),v=MF.days[d].dn['5'][nn-1],z=ZT.days[d],zv=z?z.avg[nn-1]:null,zw=z?z.win[nn-1]:null;
  return {name:lv.name,color:lv.color,close:v,p:lv.p,zt:zv,win:zw,act:lv.act};
}
window.FearUI={init:function(){loadData();bind();},brief:fearBrief,ready:function(){return loaded;}};
})();
