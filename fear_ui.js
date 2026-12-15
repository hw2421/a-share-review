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

/* ---------------- 恐慌缓解锚点（打板窗口）v2 ----------------
   跌超5%口径回测（见 recalc_anchor_v2.py / build_anchor_stocks.py）：
     近期峰值 = max(当日峰值, 昨日峰值)；今日当前值相对该峰值回落≥20% 即触发。
     不局限"今日自己见顶"——昨日恐慌、今日回落的情形也能捕捉。
     历史触发 49 天 / 587 笔，次日上涨占比 67.6%，平均溢价 +3.27%（基准 64.6%）。
   返回 {state:'on'|'wait'|'off',peak,cur,drop,pi,ci,fromPrev,prev,daily}。 */
var AN_PEAK=200, AN_DROP=20;
function anchorOf(d){
  var rec=MF.days[d];if(!rec)return null;
  var nn=vlen(d),a=rec.dn['5'].slice(0,nn);
  var pt=Math.max.apply(null,a),pti=a.indexOf(pt),cur=a[nn-1];
  var i=DAYS.indexOf(d),pk=0,pki=-1,prev=null;
  if(i>0){prev=DAYS[i-1];var py=MF.days[prev].dn['5'];pk=Math.max.apply(null,py);pki=py.indexOf(pk);}
  var peak=Math.max(pt,pk),fromPrev=pk>pt,pi=fromPrev?pki:pti;
  var drop=peak>0?(peak-cur)/peak*100:0;
  var state='off';
  if(peak>=AN_PEAK){
    state=(cur<peak&&drop>=AN_DROP)?'on':'wait';
  }
  return {state:state,peak:peak,cur:cur,drop:drop,pi:pi,ci:nn-1,
          fromPrev:fromPrev,prev:prev,peakToday:pt,peakPrev:pk,daily:!!rec.daily};
}
function anchorStocksTable(d){
  var A=window.ANCHOR_STOCKS;if(!A||!A[d])return '';
  var v=A[d],h='';
  h+='<table class="atbl"><thead><tr><th>股票</th><th>代码</th><th>打板成本</th><th>次日开</th><th>次日高</th><th>次日低</th><th>次日收</th><th>卖出中位</th><th>次日溢价</th><th>结果</th></tr></thead><tbody>';
  v.stocks.forEach(function(s){
    var cls=s.up?'up':'dn';
    h+='<tr><td class="nm">'+s.name+'</td><td>'+s.code+'</td><td>'+s.cost+'</td><td>'+s.o+'</td><td>'+s.h+'</td><td>'+s.l+'</td><td>'+s.c+'</td><td>'+s.med+'</td>'+
       '<td class="'+cls+'">'+(s.prem>0?'+':'')+s.prem+'%</td><td class="'+cls+'">'+(s.up?'涨':'跌')+'</td></tr>';
  });
  h+='<tr class="sum"><td colspan="2">当日打板汇总</td><td colspan="5">'+v.up+' / '+v.n+' 只上涨</td><td>上涨占比</td><td class="up">'+v.ratio+'%</td><td>均溢 +'+v.avg+'%</td></tr>';
  h+='</tbody></table>';
  h+='<div class="atip">口径：打板成本=当日封板收盘价，次日卖出价=开/高/低/收四价取中位，溢价=(卖出中位/成本−1)。次日='+fmt(v.next)+'。此为复盘记录，非预测。</div>';
  return h;
}
function anchorStatLine(){
  var T=window.ANCHOR_STATS;
  if(!T)return '历史回测数据加载中…';
  return '历史回测：该锚点 '+T.days+' 天 / '+T.n+' 笔涨停股，次日上涨占比 <b>'+T.ratio+'%</b>（'+T.up+'/'+T.n+'）、平均溢价 <b>+'+T.avg+'%</b>，高于「天天打板」基准 '+T.base_ratio+'%。卖出价取次日开/高/低/收中位。';
}
function peakSrc(s){
  return s.fromPrev?('昨日峰值 '+s.peakPrev+' 只（'+fmt(s.prev)+'）'):('今日盘中峰值 '+s.peakToday+' 只'+(s.pi>=0&&SLOTS[s.pi]?'（'+SLOTS[s.pi]+'）':''));
}
function renderAnchor(d){
  var el=$('anchorBox');if(!el)return;
  var s=anchorOf(d);if(!s){el.innerHTML='';return;}
  var h='';
  if(s.state==='on'){
    h='<div class="anchor on"><div class="ah"><span class="sig">● 打板窗口开启</span><span class="ab">'+
      peakSrc(s)+'，今日回落至 <b>'+s.cur+'</b> 只，相对近期峰值回落 <b>'+s.drop.toFixed(0)+'%</b>，恐慌缓解 → <b>此刻打板当日涨停股</b></span></div>'+
      '<div class="ad">'+anchorStatLine()+'</div>'+anchorStocksTable(d)+'</div>';
  }else if(s.state==='wait'){
    h='<div class="anchor wait"><div class="ah"><span class="sig">◐ 恐慌待缓解</span><span class="ab">'+
      peakSrc(s)+'，当前 <b>'+s.cur+'</b> 只，回落 <b>'+s.drop.toFixed(0)+'%</b>（需 ≥'+AN_DROP+'%）→ 继续观察，暂不打板</span></div>'+
      '<div class="ad">触发条件：近期峰值（昨日或今日取高者）≥'+AN_PEAK+' 只，今日相对该峰值回落 ≥'+AN_DROP+'%。'+(s.daily?'<b>收盘口径日</b>（全天平值）不参与实时锚点。':'')+'</div></div>';
  }else{
    h='<div class="anchor off"><div class="ah"><span class="sig">○ 无打板信号</span><span class="ab">'+
      peakSrc(s)+'，今日当前 '+s.cur+' 只，回落 '+s.drop.toFixed(0)+'%，未达恐慌缓解锚点（近期峰值≥'+AN_PEAK+' 且回落≥'+AN_DROP+'%）</span></div></div>';
  }
  el.innerHTML=h;
}

function applyData(j){
  MF=j.mf;ZT=j.zt||{days:{}};LIVE=j.live||{};
  DAYS=Object.keys(MF.days).sort();SLOTS=MF.slots||[];NS=SLOTS.length;
  close5=DAYS.map(function(d){return MF.days[d].dn['5'][NS-1];});
  /* 情绪中性线：各阈值口径下「全历史收盘家数」的中位数(p=0.5)，与 levelOf 分档的 0.5 边界一致 */
  neutral={};
  ['3','5','7','9'].forEach(function(t){
    var a=DAYS.map(function(d){return MF.days[d].dn[t][NS-1];}).sort(function(x,y){return x-y;});
    neutral[t]=a.length?a[Math.floor(a.length/2)]:0;
  });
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
    g+='<text x="'+(bx+dayW/2)+'" y="'+(mt-10)+'" text-anchor="middle" font-size="20" font-weight="800" fill="'+COLORS[k]+'">'+LABELS[k]+'　'+fmt(d)+'</text>'+
       (dailyOnly?'<text x="'+(bx+dayW/2)+'" y="'+(mt+7)+'" text-anchor="middle" font-size="11" font-weight="700" fill="#c9a227">收盘口径</text>':'');});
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
  /* 恐慌缓解锚点标记：仅跌超5%口径、仅"今日"。峰值来自今日→画金色峰值点；来自昨日→画金色水平参考线。触发时当前点画红 */
  if(curTh==='5'){
    var ld=days[n-1],sa=anchorOf(ld);
    if(sa){
      var bx0=ml+(n-1)*(dayW+gap),bx1=bx0+dayW;
      var py=yL(sa.peak);
      if(py>=mt&&py<=mt+ih){
        if(sa.fromPrev){
          g+='<line x1="'+bx0+'" y1="'+py.toFixed(1)+'" x2="'+bx1+'" y2="'+py.toFixed(1)+'" stroke="#f0b90b" stroke-width="1.6" stroke-dasharray="6 4" opacity=".9"/>';
          g+='<text x="'+(bx1-4)+'" y="'+(py-6).toFixed(1)+'" text-anchor="end" font-size="10.5" fill="#f0b90b" font-weight="800">昨峰'+sa.peak+'</text>';
        }else if(sa.pi>=0){
          var px=x(n-1,sa.pi);
          g+='<circle cx="'+px.toFixed(1)+'" cy="'+py.toFixed(1)+'" r="5.5" fill="#f0b90b" stroke="#0b1220" stroke-width="1.5"/>';
          g+='<text x="'+px.toFixed(1)+'" y="'+(py-10).toFixed(1)+'" text-anchor="middle" font-size="11" fill="#f0b90b" font-weight="800">峰值'+sa.peak+'</text>';
        }
      }
      if(sa.state==='on'){
        var cx2=x(n-1,sa.ci),cy2=yL(sa.cur);
        g+='<circle cx="'+cx2.toFixed(1)+'" cy="'+cy2.toFixed(1)+'" r="5.5" fill="#f5455c" stroke="#fff" stroke-width="1.5"/>';
        g+='<text x="'+cx2.toFixed(1)+'" y="'+(cy2-10).toFixed(1)+'" text-anchor="middle" font-size="11" fill="#f5455c" font-weight="800">缓解 '+sa.drop.toFixed(0)+'%</text>';
      }
    }
  }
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
  var tv=vlen(today),tclose=MF.days[today].dn['5'][tv-1];
  if($('gauge'))$('gauge').innerHTML='<div class="gauge"><div class="lvbadge" style="font-size:19px;padding:5px 14px;background:'+lv.color+'">今日 '+lv.name+'</div><div class="txt"><b>'+fmt(today)+'</b> · '+lv.desc+'。<br><span class="small">收盘跌超5%家数 '+tclose+' 只，历史 '+(lv.p*100).toFixed(0)+'% 分位。</span></div></div>';
  if($('adviceBox'))$('adviceBox').innerHTML='<b class="k">次日操作建议：</b>'+lv.act+'　<span class="info">（依据今日情绪档位「'+lv.name+'」，历史 '+(lv.p*100).toFixed(0)+'% 分位）</span>';
  renderAnchor(today);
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
  if(mins>11*60+30&&mins<13*60+5) return SLOTS.length-2; // 午休：停在上半天末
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
  var vals={},BATCH=120,groups=[],i;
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
    // 定位"今日"（最新交易日）并写入最新时点
    var today=DAYS[DAYS.length-1],idx=slotOfNow(),slot=(idx>=0?idx:(MF.days[today].valid||NS)-1);
    if(slot<0)slot=NS-1;
    var rec=MF.days[today];
    [3,5,7,9].forEach(function(t){rec.dn[String(t)][slot]=dn[t];rec.up[String(t)][slot]=up[t];});
    rec.valid=slot+1;
    // 昨涨停股盘中表现：从涨停池取前一日名单算实时均涨/胜率
    var pool=window.FEAR.ztpool||{},pd=DAYS[DAYS.length-2],pl=pool[pd]||[],pv=[];
    for(var k=0;k<pl.length;k++)if(vals[pl[k]]!=null)pv.push(vals[pl[k]]);
    if(pv.length&&ZT.days[today]){
      var avg=pv.reduce(function(a,b){return a+b;},0)/pv.length;
      var win=pv.filter(function(v){return v>0;}).length/pv.length*100;
      ZT.days[today].avg[slot]=+avg.toFixed(2);
      ZT.days[today].win[slot]=+win.toFixed(1);
      ZT.days[today].valid=slot+1;
    }
    loaded=true;
    render(); // 原地重绘，不影响其它模块
    var tm=new Date().toLocaleTimeString('zh-CN',{hour12:false});
    if($('liveTag'))$('liveTag').textContent='● 实时 '+tm+' · 全市场'+n+'只 · 今日最新时点已更新';
    if(rf){rf.disabled=false;rf.textContent=old;}
  }
  function one(grp){
    var s=document.createElement('script');
    s.charset='gbk';
    s.src='https://qt.gtimg.cn/q='+grp.map(symOf).join(',')+'&_='+Date.now();
    s.onload=function(){
      for(var j=0;j<grp.length;j++){var g=window['v_'+symOf(grp[j])];
        if(g){var f=g.split('~');if(f.length>32){var v=parseFloat(f[32]);if(!isNaN(v))vals[grp[j]]=v;}}}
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
