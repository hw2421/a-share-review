# -*- coding: utf-8 -*-
"""生成复盘站风格的单页情绪温度 fear.html：顶端三日情绪分时 + 紧接历史情绪分时，深色配色。"""
import os

BASE = os.path.dirname(os.path.abspath(__file__))
HTML = r'''<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>情绪温度 · 山顶洞人复盘</title>
<style>
:root{--bg:#0a0e16;--card:#121826;--card2:#0e1420;--line:#1f2937;
      --text:#e3e9f2;--dim:#78849a;--dim2:#556072;--up:#f5455c;--down:#2ebd85;--gold:#f0b90b;--blue:#3d8bff}
*{box-sizing:border-box;margin:0;padding:0}
body{background:var(--bg);color:var(--text);font:14px/1.55 -apple-system,"PingFang SC","Microsoft YaHei",sans-serif;padding:0 0 40px}
.wrap{max-width:1240px;margin:0 auto;padding:12px 16px}
.brand{display:flex;align-items:center;justify-content:center;padding:6px 0 8px;border-bottom:1px solid rgba(240,185,11,.2);margin-bottom:12px;position:relative}
.brand h1{font-size:20px;letter-spacing:3px;font-weight:900;background:linear-gradient(90deg,#ffe08a,#ff9d5c 50%,#ffe08a);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 8px rgba(240,185,11,.5))}
.brand .back{position:absolute;left:0;top:6px;color:var(--dim);font-size:12px;text-decoration:none;border:1px solid var(--line);border-radius:6px;padding:3px 9px}
.brand .back:hover{color:var(--gold);border-color:var(--gold)}
.topbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:12px;background:var(--card2);border:1px solid var(--line);border-radius:8px;padding:7px 11px;margin-bottom:12px}
.dot{width:8px;height:8px;border-radius:50%;background:var(--dim2);display:inline-block}
.dot.on{background:var(--down);box-shadow:0 0 0 4px rgba(46,189,133,.16)}
.rfbtn{margin-left:auto;background:var(--card);border:1px solid var(--blue);color:#a8ccff;border-radius:6px;padding:3px 12px;font-size:12px;font-weight:700;cursor:pointer}
.rfbtn:hover{background:#1b4a90;color:#fff}.rfbtn:disabled{opacity:.5;cursor:wait}
.card{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:14px;margin-bottom:14px}
.card h2{font-size:15px;font-weight:800;color:var(--gold);margin-bottom:3px;letter-spacing:.5px}
.card h2 .idx{display:inline-block;background:rgba(240,185,11,.14);border:1px solid rgba(240,185,11,.35);border-radius:5px;padding:0 7px;margin-right:6px;font-size:12px}
.desc{color:var(--dim);font-size:12px;margin-bottom:11px;line-height:1.7}
.desc b{color:var(--text)}
.ctrl{display:flex;flex-wrap:wrap;gap:9px;align-items:center;margin-bottom:8px}
.ctrl .lb{font-weight:700;font-size:12.5px;color:var(--dim)}
select,button.th,button.navb{background:var(--card2);border:1px solid var(--line);color:var(--text);border-radius:6px;padding:4px 10px;font-size:12px;cursor:pointer}
button.th.on{background:#1b4a90;border-color:#78b0ff;color:#fff}
button.navb{font-weight:800;color:#9fe8f2;border-color:rgba(38,198,218,.42);background:rgba(38,198,218,.12)}
.chk{display:flex;align-items:center;gap:5px;font-size:12px;font-weight:700;cursor:pointer;user-select:none;color:var(--dim)}
.chk input{width:14px;height:14px;cursor:pointer}
.info{color:var(--dim2);font-size:11.5px}
.gauge{display:flex;align-items:center;gap:14px;padding:9px 12px;border-radius:9px;background:var(--card2);border:1px solid var(--line);margin:8px 0;flex-wrap:wrap}
.gauge .badge{font-size:19px;font-weight:900;padding:5px 14px;border-radius:9px;color:#fff;white-space:nowrap}
.gauge .txt{font-size:12.5px}.gauge .small{font-size:11.5px;color:var(--dim)}
.chart{width:100%;overflow-x:auto}svg{display:block}
.legend{display:flex;gap:16px;flex-wrap:wrap;font-size:11.5px;color:var(--dim);margin-top:7px}
.legend i{display:inline-block;width:20px;height:0;border-top:3px solid;margin-right:5px;vertical-align:3px}
.note{background:rgba(240,185,11,.06);border-left:3px solid var(--gold);padding:9px 12px;border-radius:0 7px 7px 0;font-size:12px;margin-top:11px;color:var(--dim);line-height:1.7}
.note b{color:var(--gold)}
table{width:100%;border-collapse:collapse;font-size:12px;margin-top:8px}
th,td{padding:6px 8px;text-align:center;border-bottom:1px solid var(--line)}
th{background:var(--card2);font-weight:700;color:var(--dim)}
tr:hover td{background:rgba(255,255,255,.02)}
.ctag{display:inline-block;padding:1px 8px;border-radius:5px;font-size:11px;font-weight:800;color:#fff}
.pos{color:var(--up)}.neg{color:var(--down)}
.histDetail{background:var(--card2);border:1px solid var(--line);border-radius:8px;padding:9px 12px;margin-top:9px;font-size:12.5px;min-height:50px;color:var(--text)}
.lg{display:inline-flex;align-items:center;gap:4px;margin-right:10px;font-size:11.5px;font-weight:700;color:var(--dim)}
.lg i{width:9px;height:9px;border-radius:2px;display:inline-block}
</style></head><body>
<div class="wrap">
<div class="brand"><a class="back" href="index.html">← 返回复盘站</a><h1>情绪温度</h1></div>
<div class="topbar"><span class="dot" id="liveDot"></span><span id="liveTag">加载中…</span><button class="rfbtn" id="refreshBtn">⟳ 刷新</button></div>

<div class="card">
  <h2><span class="idx">①</span>三日情绪分时 · 前日 / 昨日 / 今日</h2>
  <div class="desc">同一坐标系横向拼接连续三个交易日。<b style="color:var(--down)">绿实线=当日跌幅超阈值家数（左轴·只）</b>；<b style="color:var(--up)">红虚线=该日"昨日涨停股"当日盘中平均涨跌幅（右轴·%）</b>。<b style="color:var(--gold)">金色虚线=0%零轴</b>：红虚线在零轴上方=昨涨停股被资金承接，下方=整体翻绿承接弱。</div>
  <div class="ctrl">
    <span class="lb">今日锚点</span><button class="navb" id="prev">◀</button><select id="selAnchor"></select><button class="navb" id="next">▶</button>
    <span class="lb" style="margin-left:8px">阈值</span>
    <button class="th" data-th="3">跌超3%</button><button class="th on" data-th="5">跌超5%</button>
    <button class="th" data-th="7">跌超7%</button><button class="th" data-th="9">近跌停9%</button>
  </div>
  <div class="ctrl"><label class="chk"><input type="checkbox" id="showZt" checked> 显示"昨日涨停股表现"虚线</label><span class="info" id="anchorInfo"></span></div>
  <div id="gauge"></div>
  <div class="chart"><svg id="chart"></svg></div>
  <div class="legend">
    <span><i style="border-color:#2ebd85"></i>跌幅超阈值家数（左轴·只）</span>
    <span><i style="border-color:#f5455c;border-top-style:dashed"></i>昨日涨停股盘中均涨（右轴·%）</span>
    <span class="info">横轴=三日连续分时 09:35–15:00</span>
  </div>
  <table id="sumTbl"></table>
  <div class="note"><b>怎么用</b>：横向看"前日→昨日→今日"跌幅家数是扩张还是收敛，同时看红虚线（昨日涨停股当日承接）是走强还是走弱。绿线越往上、红虚线越往下，情绪越差，次日应谨慎；绿线收敛、红虚线由负转正，说明人气股被接住，次日可积极些。</div>
</div>

<div class="card">
  <h2><span class="idx">②</span>历史情绪走势 · 每日分时缩略连续展示</h2>
  <div class="desc">每个窄列是一个交易日 09:35–15:00 的<b>双轴分时缩略图</b>，按日期从左到右连续排列：<b style="color:var(--down)">绿实线=跌幅超5%家数（左轴·只）</b>，<b style="color:var(--up)">红虚线=该日昨日涨停股盘中均涨（右轴·%，含0%零轴）</b>。列下方色块=当日情绪档位；<b>悬停任意列查看当日详情与次日操作建议</b>，点击跳到上方三日对比页。</div>
  <div class="chart"><svg id="histChart"></svg></div>
  <div class="legend" style="margin-bottom:4px">
    <span><i style="border-color:#2ebd85"></i>跌幅超5%家数（左轴·只）</span>
    <span><i style="border-color:#f5455c;border-top-style:dashed"></i>昨日涨停股盘中均涨（右轴·%）</span>
  </div>
  <div class="histDetail" id="histDetail">将鼠标移到任意交易日，查看当日情绪档位与次日操作建议。</div>
  <div class="info" style="margin-top:8px">共 <b id="histCnt">0</b> 个交易日 · 横向滚动查看全部 · 档位配色：<span id="histLegend"></span></div>
</div>

</div>
<script src="fear_data.js"></script>
<script>
const $=id=>document.getElementById(id);
let MF={days:{},meta:{},slots:[]}, ZT={days:{}}, LIVE={};
let DAYS=[],SLOTS=[],NS=0,close5=[],curTh='5',LO=2,HI=0,anchorIdx=0,loaded=false;
const LABELS=['前日','昨日','今日'];
const COLORS=['#8fa3bf','#5b7aa6','#9fe8f2'];
const LINE_DN='#2ebd85', LINE_ZT='#f5455c', LINE_ZERO='#f0b90b';
const LVCOL=['#2ebd85','#5fd0a8','#f0b90b','#ff7a45','#f5455c'];
const LVNAME=['乐观','中性偏暖','中性偏冷','悲观','恐慌'];
function pctRank(val,arr){let c=0;for(const a of arr)if(a<=val)c++;return c/arr.length;}
function levelOf(d){
  const v=MF.days[d].dn['5'][NS-1];const p=pctRank(v,close5);
  if(p>=0.90)return {name:'恐慌',color:'#f5455c',p,desc:'大跌家数处于历史最高10%',act:'空仓观望，等次日大跌家数明显回落'};
  if(p>=0.75)return {name:'悲观',color:'#ff7a45',p,desc:'市场氛围差，亏钱效应明显',act:'原则不出手；如手痒只打最硬人气板、单票≤20%试错'};
  if(p>=0.50)return {name:'中性偏冷',color:'#f0b90b',p,desc:'分歧较大，情绪转弱',act:'降仓30-40%，只做最强主线，避免接力后排'};
  if(p>=0.25)return {name:'中性偏暖',color:'#5fd0a8',p,desc:'情绪尚可，赚钱效应一般',act:'聚焦最强主线核心，正常仓位40-60%'};
  return {name:'乐观',color:'#2ebd85',p,desc:'大跌家数少，氛围健康',act:'积极出手，可接人气龙头分歧做弱转强，仓位60-80%'};
}
function fmt(d){return d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6);}
function vlen(d){const rec=MF.days[d];return Math.max(1,Math.min(NS,rec.valid||NS));}

$('prev').onclick=()=>{if(anchorIdx>LO){anchorIdx--;$('selAnchor').value=anchorIdx;render();}};
$('next').onclick=()=>{if(anchorIdx<HI){anchorIdx++;$('selAnchor').value=anchorIdx;render();}};
document.querySelectorAll('button.th').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('button.th').forEach(x=>x.classList.remove('on'));b.classList.add('on');
  curTh=b.dataset.th;if(loaded){render();}
});
$('showZt').onchange=()=>{if(loaded)render();};
$('refreshBtn').onclick=async()=>{
  const btn=$('refreshBtn');btn.disabled=true;const t=btn.textContent;btn.textContent='刷新中…';
  await loadData();
  btn.disabled=false;btn.textContent=t;
};

function applyData(j){
  MF=j.mf; ZT=j.zt; LIVE=j.live||{};
  DAYS=Object.keys(MF.days).sort(); SLOTS=MF.slots; NS=SLOTS.length;
  close5=DAYS.map(d=>MF.days[d].dn['5'][NS-1]);
  LO=2; HI=DAYS.length-1;
  if(!loaded||anchorIdx>HI||anchorIdx<LO) anchorIdx=HI;
  loaded=true;
  $('selAnchor').innerHTML=DAYS.map((d,i)=>`<option value="${i}" ${(i<LO)?'disabled':''}>${fmt(d)}${i<LO?'（无前日）':''}</option>`).join('');
  $('selAnchor').value=anchorIdx;
  $('selAnchor').onchange=e=>{anchorIdx=Math.max(LO,Math.min(HI,+e.target.value));$('selAnchor').value=anchorIdx;render();};
  $('liveTag').textContent='数据截至 '+(MF.meta&&MF.meta.last?fmt(MF.meta.last):'-')+' · 共 '+DAYS.length+' 个交易日 · 点刷新键重新载入最新数据';
  $('liveDot').className='dot on';
  render(); renderHist();
}
async function loadData(){
  try{
    const r=await fetch('fear_data.js?ts='+Date.now(),{cache:'no-store'});
    if(!r.ok) throw 0;
    const txt=await r.text();
    const m=txt.match(/window\.FEAR\s*=\s*(\{[\s\S]*\})\s*;?\s*$/);
    if(m){ const j=JSON.parse(m[1]); applyData(j); return; }
  }catch(e){}
  if(window.FEAR){ applyData(window.FEAR); }
  else { $('liveTag').textContent='数据加载失败：请确认 fear_data.js 已部署'; }
}

function windowDays(){return [anchorIdx-2,anchorIdx-1,anchorIdx].map(i=>DAYS[i]);}
function render(){
  if(!loaded)return;
  const days=windowDays(), today=days[2], lv=levelOf(today);
  $('anchorInfo').textContent='窗口：'+days.map((d,i)=>LABELS[i]+' '+fmt(d)).join('　|　');
  const tv=vlen(today), tclose=MF.days[today].dn['5'][tv-1];
  $('gauge').innerHTML=`<div class="gauge"><div class="badge" style="background:${lv.color}">今日 ${lv.name}</div>
    <div class="txt"><b>${fmt(today)}</b> · ${lv.desc}。<br><span class="small">当前/收盘跌超5%家数 ${tclose} 只，处于历史 ${(lv.p*100).toFixed(0)}% 分位。建议：${lv.act}</span></div></div>`;
  drawChart(days); renderTable(days);
}
function drawChart(days){
  const W=1140,H=470,ml=56,mr=72,mt=52,mb=54;
  const iw=W-ml-mr, ih=H-mt-mb, gap=20, dayW=(iw-gap*2)/3;
  const x=(k,i)=>ml + k*(dayW+gap) + (i/(NS-1))*dayW;
  let maxDn=10;days.forEach(d=>{const a=MF.days[d].dn[curTh];const n=vlen(d);for(let i=0;i<n;i++){if(a[i]>maxDn)maxDn=a[i];}});
  maxDn=Math.ceil(maxDn*1.12/50)*50;
  const yL=v=>mt+ih-v/maxDn*ih;
  const showZt=$('showZt').checked;
  let zmin=0,zmax=0,hasZt=false;
  days.forEach(d=>{const z=ZT.days[d];if(z){const n=vlen(d);for(let i=0;i<n;i++){if(z.avg[i]<zmin)zmin=z.avg[i];if(z.avg[i]>zmax)zmax=z.avg[i];hasZt=true;}}});
  if(!hasZt){zmin=-2;zmax=4;}
  zmin=Math.floor(Math.min(zmin,-2));zmax=Math.ceil(Math.max(zmax,4));if(zmax-zmin<6)zmax=zmin+6;
  const yR=v=>mt+ih-(v-zmin)/(zmax-zmin)*ih;
  let g='';
  days.forEach((d,k)=>{const bx=ml+k*(dayW+gap);
    g+=`<rect x="${bx}" y="${mt}" width="${dayW}" height="${ih}" fill="${k===2?'#161f30':'#141b2b'}"/>`;
    g+=`<text x="${bx+dayW/2}" y="${mt-12}" text-anchor="middle" font-size="13" font-weight="800" fill="${COLORS[k]}">${LABELS[k]}　${fmt(d)}</text>`;});
  for(let k=0;k<=4;k++){const v=maxDn*k/4;g+=`<line x1="${ml}" y1="${yL(v)}" x2="${W-mr}" y2="${yL(v)}" stroke="#1f2937"/><text x="${ml-8}" y="${yL(v)+4}" text-anchor="end" font-size="11" fill="#78849a">${Math.round(v)}</text>`;}
  for(let k=0;k<=4;k++){const v=zmax-(zmax-zmin)*k/4;if(Math.abs(v)<0.05)continue;g+=`<text x="${W-mr+8}" y="${yL(maxDn*(4-k)/4)+4}" text-anchor="start" font-size="10.5" fill="${LINE_ZT}">${v.toFixed(1)}%</text>`;}
  const yZero=yR(0);
  g+=`<line x1="${ml}" y1="${yZero}" x2="${W-mr}" y2="${yZero}" stroke="${LINE_ZERO}" stroke-width="1.4" stroke-dasharray="6 4" opacity=".85"/>`;
  g+=`<text x="${W-mr+6}" y="${yZero-6}" text-anchor="start" font-size="11" fill="${LINE_ZERO}" font-weight="800">0%</text>`;
  const tm={'09:35':0,'10:30':10,'11:30':23,'14:00':32,'15:00':47};
  days.forEach((d,k)=>{for(const [t,i] of Object.entries(tm)){
    if(i>=NS)continue;
    g+=`<line x1="${x(k,i)}" y1="${mt}" x2="${x(k,i)}" y2="${mt+ih}" stroke="#182133"/>`;
    if(t==='09:35'&&k>0)continue;if(t==='15:00'&&k<2)continue;
    g+=`<text x="${x(k,i)}" y="${H-mb+18}" text-anchor="middle" font-size="10.5" fill="#78849a">${t}</text>`;}});
  for(let k=1;k<3;k++){const sx=ml+k*(dayW+gap)-gap/2;g+=`<line x1="${sx}" y1="${mt}" x2="${sx}" y2="${mt+ih}" stroke="#2b3a54" stroke-width="1.2" stroke-dasharray="4 4"/>`;}
  days.forEach((d,k)=>{
    const arr=MF.days[d].dn[curTh];const n=vlen(d);let p='';
    for(let i=0;i<n;i++)p+=(i?'L':'M')+x(k,i)+' '+yL(arr[i])+' ';
    g+=`<path d="${p}" fill="none" stroke="${LINE_DN}" stroke-width="2.4" stroke-linejoin="round"/>`;
    if(showZt){const z=ZT.days[d];if(z){let q='';const zn=Math.min(n,vlen(d));for(let i=0;i<zn;i++)q+=(i?'L':'M')+x(k,i)+' '+yR(z.avg[i])+' ';
      g+=`<path d="${q}" fill="none" stroke="${LINE_ZT}" stroke-width="2.2" stroke-dasharray="6 4" stroke-linejoin="round"/>`;}}
  });
  const step=dayW/(NS-1);
  days.forEach((d,k)=>{const n=vlen(d);for(let i=0;i<n;i++){
    const dn=MF.days[d].dn[curTh][i];const z=ZT.days[d];
    let tip=`${LABELS[k]} ${fmt(d)} ${SLOTS[i]}\n跌超${curTh}%：${dn}只`;
    if(z)tip+=`\n昨日涨停股均涨：${z.avg[i]}%（胜率${z.win[i]}%）`;
    g+=`<rect x="${x(k,i)-step/2}" y="${mt}" width="${step}" height="${ih}" fill="transparent"><title>${tip}</title></rect>`;}});
  g+=`<text x="${ml-8}" y="${mt-26}" font-size="10.5" fill="${LINE_DN}" font-weight="700">跌幅家数(只)</text>`;
  g+=`<text x="${W-mr+8}" y="${mt-26}" font-size="10.5" fill="${LINE_ZT}" font-weight="700">昨涨停均涨(%)</text>`;
  $('chart').setAttribute('viewBox',`0 0 ${W} ${H}`);$('chart').innerHTML=g;
}
function renderTable(days){
  let h='<thead><tr><th>位置</th><th>日期</th><th>收盘跌超'+curTh+'%</th><th>盘中峰值</th><th>情绪档</th><th>昨涨停收盘均涨</th><th>昨涨停收盘胜率</th></tr></thead><tbody>';
  days.forEach((d,k)=>{
    const rec=MF.days[d];const n=vlen(d);const dn=rec.dn[curTh].slice(0,n);
    const close=dn[n-1],peak=Math.max(...dn);const z=ZT.days[d];const zv=z?z.avg[n-1]:null,zw=z?z.win[n-1]:null;
    const cls=zv==null?'':(zv>0?'pos':'neg');
    h+=`<tr><td><span class="ctag" style="background:${COLORS[k]}">${LABELS[k]}</span></td><td>${fmt(d)}</td><td><b>${close}</b></td><td>${peak}</td><td>${levelOf(d).name}</td><td class="${cls}">${zv==null?'—':zv+'%'}</td><td>${zw==null?'—':zw+'%'}</td></tr>`;
  });
  h+='</tbody>';$('sumTbl').innerHTML=h;
}
function renderHist(){
  if(!loaded)return;
  const DAY_W=52,ml=54,mr=66,mt=30,chartH=230,mb=104;
  const H=mt+chartH+mb, W=ml+DAYS.length*DAY_W+mr, plotR=W-mr, baseY=mt+chartH;
  const allMax=Math.max(...DAYS.map(d=>Math.max(...MF.days[d].dn['5'])),10)*1.08;
  const yDn=v=>baseY-(v/allMax)*chartH;
  let zmin=0,zmax=0,hasZt=false;
  DAYS.forEach(d=>{const z=ZT.days[d];if(z){for(let i=0;i<z.avg.length;i++){const v=z.avg[i];if(v<zmin)zmin=v;if(v>zmax)zmax=v;hasZt=true;}}});
  if(!hasZt){zmin=-2;zmax=4;}
  zmin=Math.floor(Math.min(zmin,-2));zmax=Math.ceil(Math.max(zmax,4));if(zmax-zmin<6)zmax=zmin+6;
  const yZt=v=>baseY-(v-zmin)/(zmax-zmin)*chartH;
  let g='';
  for(let k=0;k<=4;k++){const v=allMax*k/4,y=yDn(v);
    g+=`<line x1="${ml}" y1="${y}" x2="${plotR}" y2="${y}" stroke="#1f2937"/>`;
    g+=`<text x="${ml-7}" y="${y+4}" text-anchor="end" font-size="10" fill="#78849a">${Math.round(v)}</text>`;
    const zv=zmax-(zmax-zmin)*k/4;if(Math.abs(zv)>=0.05)g+=`<text x="${plotR+7}" y="${y+4}" text-anchor="start" font-size="10" fill="${LINE_ZT}">${zv.toFixed(1)}%</text>`;}
  g+=`<text x="${ml-7}" y="${mt-10}" text-anchor="end" font-size="10.5" fill="${LINE_DN}" font-weight="700">跌幅家数(只)</text>`;
  g+=`<text x="${plotR+7}" y="${mt-10}" text-anchor="start" font-size="10.5" fill="${LINE_ZT}" font-weight="700">昨涨停均涨(%)</text>`;
  const yZero=yZt(0);
  g+=`<line x1="${ml}" y1="${yZero}" x2="${plotR}" y2="${yZero}" stroke="${LINE_ZERO}" stroke-width="1.1" stroke-dasharray="6 4" opacity=".7"/>`;
  g+=`<text x="${plotR+5}" y="${yZero-5}" text-anchor="start" font-size="10.5" fill="${LINE_ZERO}" font-weight="800">0%</text>`;
  DAYS.forEach((d,i)=>{
    const lv=levelOf(d),x0=ml+i*DAY_W,inner=DAY_W-8,arr=MF.days[d].dn['5'],n=vlen(d);
    let p='';for(let j=0;j<n;j++){const xx=x0+4+(j/(NS-1))*inner,yy=yDn(arr[j]);p+=(j?'L':'M')+xx.toFixed(1)+' '+yy.toFixed(1)+' ';}
    const area=p+`L ${(x0+4+inner).toFixed(1)} ${baseY} L ${(x0+4).toFixed(1)} ${baseY} Z`;
    g+=`<path d="${area}" fill="${lv.color}" opacity=".13"/>`;
    g+=`<path d="${p}" fill="none" stroke="${lv.color}" stroke-width="1.7" stroke-linejoin="round"/>`;
    const z=ZT.days[d];if(z){let q='';const zn=Math.min(n,z.avg.length);for(let j=0;j<zn;j++){const xx=x0+4+(j/(NS-1))*inner,yy=yZt(z.avg[j]);q+=(j?'L':'M')+xx.toFixed(1)+' '+yy.toFixed(1)+' ';}
      g+=`<path d="${q}" fill="none" stroke="${LINE_ZT}" stroke-width="1.5" stroke-dasharray="3 2.5" stroke-linejoin="round" opacity=".9"/>`;}
    const short=d.slice(4,6)+'-'+d.slice(6);
    g+=`<text x="${x0+DAY_W/2}" y="${baseY+13}" text-anchor="end" font-size="9" fill="#78849a" transform="rotate(-45 ${x0+DAY_W/2} ${baseY+13})">${short}</text>`;
    g+=`<rect x="${x0+3}" y="${baseY+40}" width="${DAY_W-6}" height="21" rx="4" fill="${lv.color}"/>`;
    g+=`<text x="${x0+DAY_W/2}" y="${baseY+55}" text-anchor="middle" font-size="10" font-weight="800" fill="#fff">${lv.name}</text>`;
    const zv=z?z.avg[n-1]:null,zw=z?z.win[n-1]:null;
    const ztip=zv==null?'':`｜昨涨停收盘均涨 ${zv}%（胜率${zw}%）`;
    const tip=`${fmt(d)}｜收盘跌超5% ${arr[n-1]}只｜峰值 ${Math.max(...arr)}只｜${lv.name}（${(lv.p*100).toFixed(0)}%分位）${ztip}｜次日：${lv.act}`;
    g+=`<rect x="${x0}" y="${mt}" width="${DAY_W}" height="${chartH+64}" fill="transparent" style="cursor:pointer" onmouseenter="showHistDetail(${i})" onclick="jump(${i})"><title>${tip}</title></rect>`;
  });
  const hc=$('histChart');hc.setAttribute('viewBox',`0 0 ${W} ${H}`);hc.setAttribute('width',W);hc.setAttribute('height',H);hc.innerHTML=g;
  $('histCnt').textContent=DAYS.length;
  $('histLegend').innerHTML=LVNAME.map((n,i)=>`<span class="lg"><i style="background:${LVCOL[i]}"></i>${n}</span>`).join('');
  if(!window._histShown){showHistDetail(DAYS.length-1);window._histShown=true;}
}
function showHistDetail(i){
  if(!DAYS[i])return;
  const d=DAYS[i],lv=levelOf(d),arr=MF.days[d].dn['5'],n=vlen(d),z=ZT.days[d],zv=z?z.avg[n-1]:null,zw=z?z.win[n-1]:null;
  const cls=zv==null?'':(zv>0?'pos':'neg');
  $('histDetail').innerHTML=`<b>${fmt(d)}</b> · 收盘跌超5% <b>${arr[n-1]}</b> 只 · 盘中峰值 <b>${Math.max(...arr)}</b> 只 · 情绪档 <span class="ctag" style="background:${lv.color}">${lv.name}</span>（历史 ${(lv.p*100).toFixed(0)}% 分位） · 昨涨停股收盘均涨 <b class="${cls}">${zv==null?'—':zv+'%'}</b>（胜率${zw==null?'—':zw+'%'}）<br><span style="color:var(--dim)">次日操作建议：</span><b>${lv.act}</b>`;
}
function jump(i){anchorIdx=Math.max(LO,Math.min(HI,i));$('selAnchor').value=anchorIdx;render();window.scrollTo({top:0,behavior:'smooth'});}

loadData();
</script></body></html>
'''
open(os.path.join(BASE,'fear.html'),'w',encoding='utf-8').write(HTML)
print('fear.html %.1fKB'%(len(HTML.encode())/1024))