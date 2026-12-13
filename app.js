
/* 带超时的全局 fetch（分时兜底 / 新浪日K兜底等直连用；刷新闭包内有同名局部版） */
async function fetchT(url, ms){
  const ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
  const tm = setTimeout(()=>{ try{ if(ctl) ctl.abort(); }catch(e){} }, ms||7000);
  try{ return await fetch(url, {cache:'no-store', signal: ctl? ctl.signal : undefined}); }
  finally{ clearTimeout(tm); }
}
const C = {up:'#f5455c', down:'#2ebd85', gold:'#f0b90b', blue:'#3d8bff',
           dim:'#78849a', dim2:'#556072', line:'#1f2937', text:'#e3e9f2'};
/* 阶段：实色用于顶部色条+图例，半透明用于背景带 */
const STAGE_SOLID = {'节点':'#9fe3e0','补涨':'#ffd24a','突破':'#f5455c','主升':'#a55eea'};
const STAGE_BG = {'节点':'rgba(159,227,224,.85)','补涨':'rgba(255,210,74,.75)',
                  '突破':'rgba(248,80,100,.58)','主升':'rgba(176,106,244,.62)',
                  null:'rgba(40,50,66,.35)'};
/* 阶段色块上的文字色（浅底用深字） */
const STAGE_TXT = {'节点':'#1f4f4c','补涨':'#5a4300','突破':'#fff','主升':'#fff'};

function fmtDate(d){ return d.slice(4,6)+'-'+d.slice(6,8); }

/* v158：板块领涨股标记——对象=最高板>=3的个股在2板及之后的领涨日。
   数据 leadMark[code] = [{d,th,t,n,boards,name}]（gen_lead_mark.py 生成）。
   领涨=同题材(reason拆分)中最先封板(first_seal) 且 封板后30分钟内同题材跟风涨停>=3只。
   leadFlagHtml(code, date)：返回该股在 date 当日若为领涨的「领」标记 HTML；
   支持 date 为空时用该股全部领涨记录取最近一次（用于跨日展示兜底）。
   个股名由调用方包红字（.lead-name），本函数只出「领」徽标。 */
function leadEventOn(code, date){
  const M=(window.REVIEW||{}).leadMark||{};
  const evs=M[String(code)];
  if(!evs || !evs.length) return null;
  if(date){
    // v161：只在该股「领涨当日及之后的连续涨停段」span 内标记；领涨日之前（n-1）不标。
    for(let i=0;i<evs.length;i++){
      const sp=evs[i].span;
      if(sp && sp.indexOf(date)>=0) return evs[i];
      if(!sp && evs[i].d===date) return evs[i];  // 兼容旧数据
    }
    return null;
  }
  return evs[evs.length-1];   // 无日期：最近一次
}
function leadFlagHtml(code, date){
  const e=leadEventOn(code, date);
  if(!e) return '';
  const tip='板块领涨：'+fmtDate(e.d)+' '+e.t+' 首封（'+e.boards+'板）·「'+e.th+
    '」题材，封板后30分钟内同题材再有 '+e.n+' 只涨停｜点看领涨详情';
  return '<i class="lead-flag" data-lead="1" data-c="'+escHtml(String(code))+'" data-d="'+e.d+'" title="'+escHtml(tip)+'">领</i>';
}
/* 个股名 + 领涨标记：领涨则整名红字并附「领」徽标 */
function leadName(name, code, date){
  const e=leadEventOn(code, date);
  return e ? '<span class="lead-name">'+escHtml(name)+'</span>'+leadFlagHtml(code, date) : escHtml(name);
}
/* 全局点击委托：点「领」→ 弹出领涨详情浮层（不触发个股日K） */
document.addEventListener('click', ev=>{
  const f=ev.target && ev.target.closest && ev.target.closest('.lead-flag');
  if(!f) return;
  ev.preventDefault(); ev.stopPropagation();
  const M=(window.REVIEW||{}).leadMark||{}, evs=M[String(f.dataset.c)]||[];
  const e=evs.find(x=>x.d===f.dataset.d);
  if(!e) return;
  const P=document.getElementById('leaddpop');
  if(!P) return;
  P.innerHTML='<div class="ped-hd">板块领涨 · '+escHtml(e.name||'')+' <span style="font-size:11px;color:var(--dim)">'+escHtml(String(f.dataset.c))+'</span></div>'+
    '<button class="bw-close" id="lead-x">✕ 关闭</button>'+
    '<div class="lead-body">'+
      '<div class="lead-row"><span>领涨日</span><b>'+fmtDate(e.d)+'</b></div>'+
      '<div class="lead-row"><span>首次封板</span><b>'+escHtml(e.t)+'</b></div>'+
      '<div class="lead-row"><span>当日板位</span><b>'+e.boards+'板</b></div>'+
      '<div class="lead-row"><span>领涨题材</span><b>'+escHtml(e.th)+'</b></div>'+
      '<div class="lead-row"><span>跟风涨停</span><b>封板后30分钟内同题材再有 '+e.n+' 只涨停</b></div>'+
      '<div class="lead-note">口径：三板+个股在2板及之后，时间上为当日同题材涨停股中<b>最先涨停</b>'+
      '（近似分时最先拉升3-5%），且其涨停后30分钟内同题材有<b>3只以上</b>涨停，判为板块领涨。'+
      '历史无分时数据，拉升先后以首封时间近似。</div>'+
    '</div>';
  P.style.display='block';
  const W=window.innerWidth,H=window.innerHeight;
  P.style.left=Math.max(8,Math.min((W-P.offsetWidth)/2,W-P.offsetWidth-8))+'px';
  P.style.top =Math.max(8,Math.min((H-P.offsetHeight)/2,H-P.offsetHeight-8))+'px';
  P.querySelector('#lead-x').onclick=()=>{ P.style.display='none'; };
}, true);
/* v45：全站「口径」说明统一折叠展示（默认收起，点开才看规则细节） */
function kjNote(body, title){
  return '<details class="kj"><summary>'+(title||'口径说明')+' ▾</summary>'+
         '<div class="kjb">'+body+'</div></details>';
}
/* v82：删除 v78~v80「搜索个股」功能（用户决定：交易核心是找龙头并参与，非按名字搜个股）。
   保留 v81 通用页面查找（查找任意文字）。数据侧 nameMap 保留不影响。 */
/* v81：Office 风格通用查找——遍历当前页文本节点，全部匹配高亮，逐处跳转。
   优先用 CSS Custom Highlight API（不改 DOM、不影响个股点击）；不支持时回退 mark 包裹。 */
(function initOfficeFind(){
  const btn=document.getElementById('find-open'), panel=document.getElementById('ofind'),
        inp=document.getElementById('of-q'), cnt=document.getElementById('of-cnt');
  if(!btn||!panel||!inp) return;
  const HAS_HL=!!(window.CSS && CSS.highlights && window.Highlight);
  let ranges=[], idx=-1;
  const HI=HAS_HL?new Highlight():null, CUR=HAS_HL?new Highlight():null;
  if(HAS_HL){ CSS.highlights.set('ofhit',HI); CSS.highlights.set('ofcur',CUR); }

  function clearHl(){
    if(HAS_HL){ HI.clear&&HI.clear(); CUR.clear&&CUR.clear(); }
    else if(ranges.length){
      ranges.forEach(r=>{ const m=r._m; if(m&&m.parentNode) m.replaceWith(document.createTextNode(m.textContent)); });
      document.normalize();
    }
    ranges=[]; idx=-1; if(cnt) cnt.textContent='0 / 0';
  }
  function textNodes(root){
    const out=[], w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{
      acceptNode(n){
        if(!n.nodeValue||!n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        const p=n.parentElement;
        if(!p||p.closest('script,style,#ofind,nav')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let cur; while(cur=w.nextNode()) out.push(cur);
    return out;
  }
  function build(){
    clearHl();
    const q=(inp.value||'').trim();
    if(!q) return;
    const page=[...document.querySelectorAll('.page')].find(p=>p.classList.contains('on'));
    if(!page) return;
    const lq=q.toLowerCase();
    textNodes(page).forEach(n=>{
      const s=n.nodeValue, ls=s.toLowerCase();
      let from=0, at;
      while((at=ls.indexOf(lq,from))!==-1){
        const r=document.createRange();
        try{ r.setStart(n,at); r.setEnd(n,at+q.length); ranges.push(r); }catch(e){}
        from=at+q.length;
      }
    });
    if(!ranges.length){ if(cnt)cnt.textContent='0 / 0'; return; }
    if(HAS_HL){ ranges.forEach(r=>HI.add(r)); }
    else{
      // 回退：从后往前用 mark 包裹，避免偏移错位
      [...ranges].reverse().forEach(r=>{
        try{ const m=document.createElement('mark'); m.className='of-m'; r.surroundContents(m); r._m=m; }catch(e){}
      });
      ranges=ranges.filter(r=>r._m&&r._m.parentNode);
    }
    go(0);
  }
  function go(i){
    if(!ranges.length) return;
    idx=((i%ranges.length)+ranges.length)%ranges.length;
    if(HAS_HL){ CUR.clear&&CUR.clear(); CUR.add(ranges[idx]); }
    else{
      ranges.forEach(r=>r._m&&r._m.classList.remove('of-cur'));
      ranges[idx]._m&&ranges[idx]._m.classList.add('of-cur');
    }
    if(cnt) cnt.textContent=(idx+1)+' / '+ranges.length;
    const r=ranges[idx];
    try{
      const box=r.getBoundingClientRect();
      window.scrollTo(0,Math.max(0,box.top+window.scrollY-104));
    }catch(e){}
  }
  function open(){ panel.classList.add('on'); btn.classList.add('on'); inp.focus(); inp.select(); }
  function close(){ panel.classList.remove('on'); btn.classList.remove('on'); clearHl(); inp.blur(); }
  btn.onclick=()=>panel.classList.contains('on')?close():open();
  inp.oninput=build;
  inp.onkeydown=ev=>{
    if(ev.key==='Enter'){ ev.preventDefault(); go(ev.shiftKey?idx-1:idx+1); }
    else if(ev.key==='Escape'){ ev.preventDefault(); close(); }
    else if(ev.key==='ArrowDown'){ ev.preventDefault(); go(idx+1); }
    else if(ev.key==='ArrowUp'){ ev.preventDefault(); go(idx-1); }
  };
  document.getElementById('of-prev').onclick=()=>go(idx-1);
  document.getElementById('of-next').onclick=()=>go(idx+1);
  document.getElementById('of-x').onclick=close;
  document.addEventListener('keydown',ev=>{
    if((ev.ctrlKey||ev.metaKey)&&(ev.key==='f'||ev.key==='F')){ ev.preventDefault(); open(); }
  });
  // 切换模块 / 重绘时清除查找高亮（文本节点会失效）
  document.getElementById('nav').addEventListener('click',clearHl,true);
})();
function chgSpan(v){
  if(v==null) return '<span class="c-gold">?</span>';
  return '<span class="'+(v>0?'c-up':'c-down')+'">'+(v>0?'+':'')+v+'%</span>';
}
/* v105 数据来源：优先「本次点击刷新」记下的来源（sessionStorage），
   否则按最新交易日题材来源推导；静态托管与单端口应用都能显示。 */
function dataSourceText(){
  const R = window.REVIEW || {};
  try{ const s = sessionStorage.getItem('sd_dsrc'); if(s) return s; }catch(e){}
  const ds = (R.dates||[]).slice().sort();
  const last = ds[ds.length-1];
  const code = (R.themeSource||{})[last] || '';
  const SRC = {tgb:'湖南人复盘·淘股吧', weibo:'湖南人复盘·微博',
               excel:'历史复盘长图'};
  if(SRC[code]) return SRC[code]+' + 同花顺涨停池';
  return '同花顺公开数据（涨停池）';
}
function renderHeader(){
  const R = window.REVIEW;
  document.getElementById('upd').textContent = '更新 '+(R.updated||'').slice(0,10);
  const de = document.getElementById('dsrc');
  if(de) de.innerHTML = '数据来源 <b>'+dataSourceText()+'</b>';
  // 顶栏固定：nav 吸附在 header 下方
  const hd = document.querySelector('header');
  document.documentElement.style.setProperty('--hdr', (hd? hd.offsetHeight : 29)+'px');
  // 导航已并入 header 首行，header 高度已包含它 → --navh 归零
  document.documentElement.style.setProperty('--navh', '0px');
  const al = document.getElementById('alert');
  if(R.alert){
    al.textContent = '⚠ '+R.alert;
    al.style.display = 'inline-block';
    al.onclick = ()=>{ alert(R.alert); };
  }
}

/* ================= 空间情绪图 ================= */
let mktChart=null, kChart=null;   // kChart 显式声明：此前隐式全局，读取时抛 ReferenceError

function renderMarket(){
  const R = window.REVIEW;
  const days = R.stages;
  const labels = days.map(d=>fmtDate(d.date));
  const el = document.getElementById('chart-market');
  if(mktChart) mktChart.dispose();
  mktChart = echarts.init(el, null, {renderer:'canvas'});
  /* 浅色底图配色 */
  const LC = {bg:'#e9edf4', axis:'#c3cdda', text:'#52627a',
              up:'#e0243a', gold:'#b8860b',
              band:'rgba(21,101,192,.16)', strip:'#a8c6ee'};

  // 色柱：只显示"当天"（最新交易日）一根，柱内标注当天空间龙头
  const lastIdx = days.length-1;
  const sfTxt = (d)=>{
    const sf = d.spaceFull||[];
    if(!sf.length) return '';
    return sf.slice(0,3).map(s=>s.name+'·'+s.boards+'板').join('、') +
           (sf.length>3 ? ' 等'+sf.length+'只' : '');
  };
  const band = days.map((d,i)=> i!==lastIdx ? null :
    {value:1, itemStyle:{color:LC.band},
     label:{show:!!sfTxt(d), position:'insideTop', distance:4,
       formatter:sfTxt(d), color:'#14406e', fontSize:10.5, fontWeight:'bold',
       width:150, overflow:'break', lineHeight:14}});
  const strip = days.map((d,i)=> i!==lastIdx ? null :
    {value:1, itemStyle:{color:LC.strip}});

  const YTOP = 12;                 // 空间高度 12 连板封顶（超出者钳到 12，tooltip 显示真实板数）
  // 空间压制数值：仅在数值变化处标一次，避免连续横线重复标注
  const supShow = days.map((d,i)=> d.suppress!=null && d.suppress!==(i>0?days[i-1].suppress:null));
  const supData = days.map(d=> d.suppress==null?null:d.suppress);

  // 断板菱形（标在断板日、该龙头的高度上）
  const broke = days.map((d,i)=> d.note && d.note.includes('断板') ?
      {coord:[i, Math.min(12, d.suppress!=null? d.suppress : d.spaceTop)], symbol:'diamond', symbolSize:10,
       itemStyle:{color:LC.gold}} : null).filter(Boolean);

  // 空间突破：在折线该日上方用「火焰」图标标注（SVG 内联，避免 emoji 字体缺失）
  const FIRE_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="26" viewBox="0 0 22 26">'+
    '<path d="M11 1 C12.5 5.5 17 7 17 12.5 A6 6 0 0 1 5 12.5 C5 8.7 7.4 7.2 8.7 4.5 '+
    'C9.1 7 10.4 7.6 10.9 5.8 C11.4 4 11 2.3 11 1 Z" fill="#ff5a1f"/>'+
    '<path d="M11 11 C12.2 13.2 13.4 14.2 13.4 16.2 A2.4 2.4 0 0 1 8.6 16.2 '+
    'C8.6 14.5 9.9 13.4 11 11 Z" fill="#ffd24a"/></svg>';
  const FIRE_IMG = 'image://data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(FIRE_SVG);
  const fires = days.map((d,i)=> d.stage==='突破' ?
      {coord:[i, Math.min(12, d.spaceTop||0)], symbol:FIRE_IMG,
       symbolSize:[19,23], symbolOffset:[0,-24], label:{show:false}} : null).filter(Boolean);

  // 默认比例：按容器宽度自适应，一屏铺满可见交易日（可手动缩放/拖动）
  const visN = Math.max(6, Math.min(days.length, Math.floor((el.clientWidth||1200)/34)));
  const winStart = Math.max(0, 100 - visN/days.length*100);
  // 悬停信息框已移除（空间情绪图不再弹悬停图）：
  // 每日详情改为「点击主图 / 明细表日期」→ 顶部信息条 + 明细表行高亮
  mktChart.setOption({
    backgroundColor:LC.bg,                       // 浅色底
    tooltip:{show:false},
    grid:[{left:46,right:18,top:48,bottom:86},
          {left:46,right:18,top:24,height:14},
          {left:46,right:18,top:48,bottom:86}],
    xAxis:[
      {type:'category',data:labels,gridIndex:0,
       axisLine:{lineStyle:{color:LC.axis}},axisTick:{show:false},
       axisLabel:{color:LC.text,fontSize:9,interval:0,rotate:50,margin:9,
                  hideOverlap:false,show:true},
       splitLine:{show:true, interval:0,
                  lineStyle:{color:'rgba(21,101,192,.18)', type:'dashed', width:1}}},
      {type:'category',data:labels,gridIndex:1,axisLine:{show:false},
       axisTick:{show:false},axisLabel:{show:false},boundaryGap:true},
      {type:'category',data:labels,gridIndex:2,axisLine:{show:false},
       axisTick:{show:false},axisLabel:{show:false},boundaryGap:true}
    ],
    yAxis:[
      {type:'value',min:0,max:YTOP,name:'空间高度',gridIndex:0,
       nameTextStyle:{color:LC.text,fontSize:10},
       axisLabel:{color:LC.text,fontSize:10},splitLine:{show:false}},
      {type:'value',min:0,max:1,gridIndex:1,axisLine:{show:false},
       axisTick:{show:false},axisLabel:{show:false},splitLine:{show:false}},
      {type:'value',min:0,max:1,gridIndex:2,axisLine:{show:false},
       axisTick:{show:false},axisLabel:{show:false},splitLine:{show:false}}
    ],
    dataZoom:[
      {type:'inside', moveOnMouseWheel:true, xAxisIndex:[0,1,2],
       filterMode:'none', start:winStart, end:100},
      {type:'slider', xAxisIndex:[0,1,2], height:16, bottom:8,
       filterMode:'none',
       borderColor:LC.axis, backgroundColor:'#f3f6fb', fillerColor:'rgba(21,101,192,.18)',
       handleStyle:{color:'#1565c0'}, textStyle:{color:LC.text,fontSize:10},
       start:winStart, end:100}
    ],
    series:[
      { type:'bar', xAxisIndex:2, yAxisIndex:2, data:band,       // 有空间龙头的日柱
        barWidth:'100%', silent:true, z:1, animation:false,
        itemStyle:{borderWidth:0} },
      { type:'bar', xAxisIndex:1, yAxisIndex:1, data:strip,      // 顶部同义色条
        barWidth:'100%', silent:true, z:1, animation:false,
        itemStyle:{borderWidth:0} },
      { type:'line', symbol:'circle', symbolSize:5,              // 空间高度折线 + 板数
        data:days.map(d=>Math.min(12, d.spaceTop||0)),
        lineStyle:{color:LC.up,width:2.4},
        itemStyle:{color:LC.up},
        label:{show:true, position:'top', distance:5, color:LC.up, fontSize:10.5,
               fontWeight:'bold', textBorderColor:'#ffffff', textBorderWidth:2.5,
               formatter:p=>(days[p.dataIndex].spaceTop||0)||''},
        markPoint:{silent:true, data:broke.concat(fires)}, z:4 },
      { type:'line', name:'空间压制',                             // 压制虚线 + 压制数（可点击）
        data:supData,
        connectNulls:false, symbol:'circle', symbolSize:3.5, showSymbol:true,
        lineStyle:{color:LC.gold,type:'dashed',width:1.6,opacity:.95},
        itemStyle:{color:LC.gold}, emphasis:{disabled:true}, silent:false, z:3,
        label:{show:true, position:'bottom', distance:5, color:LC.gold, fontSize:10.5,
               fontWeight:'bold', textBorderColor:'#ffffff', textBorderWidth:2.5,
               formatter:p=> supShow[p.dataIndex] ? (p.value||'') : ''} }
    ]
  });

  /* X 轴「逐日显示日期」：默认 interval:0 每个交易日都标注 MM-DD；
     缩放放大到容器物理宽度排不下时才按可见天数降采样（并加大旋转角），避免标签糊成一片 */
  function updateMarketXAxis(){
    if(!mktChart) return;
    const dz = (mktChart.getOption().dataZoom||[])[0] || {start:0,end:100};
    const vis = Math.max(1, Math.round((dz.end-dz.start)/100*days.length));
    const w = Math.max(280, (el.clientWidth||1200)-64);
    const rot = vis>90 ? 90 : (vis>45 ? 70 : 50);
    const fs  = vis>150 ? 7.5 : (vis>90 ? 8 : 9.5);
    const per = rot===90 ? fs+2 : (rot===70 ? fs*1.7 : fs*2.6);
    const fit = Math.max(6, Math.floor(w/per));
    const interval = vis>fit ? Math.ceil(vis/fit)-1 : 0;
    mktChart.setOption({xAxis:[{axisLabel:{
      interval:interval, rotate:rot, fontSize:fs, margin:9,
      color:LC.text, hideOverlap:false, show:true}}]});
  }
  let _xAxisTick = 0;
  mktChart.on('datazoom', ()=>{
    cancelAnimationFrame(_xAxisTick);
    _xAxisTick = requestAnimationFrame(updateMarketXAxis);
  });
  updateMarketXAxis();

  // 点击压制虚线 → 弹出形成压制的断板空间龙头（按系列名匹配，避免序号漂移）
  mktChart.on('click', p=>{
    if(p.seriesName==='空间压制' && p.dataIndex!=null){
      const d = days[p.dataIndex];
      if(d.suppress!=null) showSupPop(d, null, false);
    }
  });

  // 复原比例：恢复默认一屏铺满
  document.getElementById('reset-zoom').onclick = ()=>{
    mktChart.dispatchAction({type:'dataZoom', start:winStart, end:100});
  };

  // 当日空间龙头（含题材）常显
  const last = days[days.length-1];
  const sf = last.spaceFull||[];
  document.getElementById('mkt-info').innerHTML =
    '<span class="lb">'+fmtDate(last.date)+' 空间龙头：</span>'+
    (sf.length? sf.map(s=>
      '<span class="schip"><b>'+leadName(s.name, s.code, last.date)+'</b><em style="color:'+C.up+'">'+s.boards+'板</em>'+
      shapeTag(last.date, s.code, s.s)+
      (s.theme? '<span class="th">'+s.theme+'</span>':'')+'</span>').join('')
     : '<span style="color:'+C.dim+'">无（当日无空间龙头）</span>');

  // 空间龙头明细表（日期倒序；同日多股合并日期/压制列；含空间压制高度 + 题材梯队）
  // 梯队口径：只用「当日」ladders（当日涨停池 × 个股题材映射），绝不回看历史日，
  // 否则会出现「4 板龙头配 3-1 梯队」的错配（2026-11-16 北纬科技 / 11-17 广百股份）
  const LAD = R.ladders||{};
  if(!Object.keys(T_COLOR).length){ try{ buildThemeColors(); }catch(e){} }
  const ladOf = (dt, theme)=>{
    if(!theme) return null;
    return (LAD[dt]||{})[tName(theme)] || null;
  };
  const themeInfo = (dt, theme)=>{
    if(!theme) return '<span style="color:'+C.dim2+'">—</span>';
    const e = ladOf(dt, theme);
    if(!e) return '<span style="color:'+C.dim2+'">—</span>';
    const col = T_COLOR[tName(theme)] || C.blue;
    const st = themeStage(tName(theme), dt);          // 当日阶段（同一天算，不再借历史日）
    // 家数 = 当日真实涨停池内该题材的涨停只数（准确值，不再有「约等于」估算）
    return '<b title="当日真实涨停只数（必须涨停才计入）">'+e.count+'</b>只'+
      (e.ladder? ' <span class="ld-lad" style="color:'+col+'">'+e.ladder+'</span>':'')+
      (st? ' '+stage4Chip(st) : '');
  };
  let th = '<table class="mtable">'+
    '<colgroup><col class="c1"><col class="c2"><col class="c3"><col class="c4"></colgroup>'+
    '<thead><tr><th>日期</th><th>空间压制</th><th>空间龙头（连板）</th><th>题材·梯队·阶段</th></tr></thead><tbody>';
  // 个股一色：同一只股全表固定一种颜色（名字哈希取色）
  const STK_COL = ['#1565c0','#c62828','#2e7d32','#6a1b9a','#e65100','#00838f',
    '#ad1457','#33691e','#d84315','#4527a0','#8d6e00','#00695c','#283593',
    '#b71c1c','#ef6c00','#558b2f'];
  const stkColor = n=>{ let h=0; for(let i=0;i<n.length;i++) h=(h*31+n.charCodeAt(i))>>>0;
                       return STK_COL[h%STK_COL.length]; };
  for(let i=days.length-1;i>=0;i--){
    const d = days[i];
    const sf = d.spaceFull||[];
    const rows = sf.length ? sf : [null];
    const n = rows.length;
    const broke = d.suppress!=null && d.spaceTop>d.suppress;   // 空间高度突破前期压制
    rows.forEach((s,j)=>{
      th += '<tr data-dt="'+d.date+'">';
      const hotDay = d.stage==='突破' || d.stage==='主升';
      if(j===0){    // 同一天的个股合并日期列与压制高度列（点击查看压制龙头+炒作概念）
        const stg = d.stage;
        const hot = hotDay;
        const stgHtml = stg?
          '<div class="stg2 '+(hot?'hot':'cold')+'" style="background:'+
          (STAGE_SOLID[stg]||C.blue)+';color:'+(STAGE_TXT[stg]||'#fff')+'">'+
          (stg==='突破'?'🔥':'')+stg+'</div>' : '';
        // 空间压制列：突破/主升阶段显示当日空间高度；其余显示压制高度
        let supHtml;
        if(hot){
          supHtml = '<span style="color:'+(stg==='突破'?C.up:'#b07cf0')+';font-weight:bold">'+
                    stg+' '+(d.spaceTop||0)+'板</span>';
        } else if(d.suppress!=null){
          supHtml = '<span class="c-gold">'+d.suppress+'板 ▾</span>';
        } else if(broke){
          supHtml = '<span style="color:'+C.up+';font-weight:bold">突破 '+(d.spaceTop||0)+'板</span>';
        } else {
          supHtml = '<span style="color:'+C.dim2+'">—</span>';
        }
        th += '<td class="num dt-cell" data-dt="'+d.date+'" title="点击 → 空间情绪图定位到该日" '+
          'rowspan="'+n+'">'+fmtDate(d.date)+stgHtml+'</td>'+
          '<td class="num sup-cell" data-di="'+i+'" rowspan="'+n+'"'+
          (d.suppress!=null? ' title="点击查看形成空间压制的断板空间龙头"':'')+'>'+supHtml+'</td>';
      }
      if(!s){
        th += '<td colspan="2" style="color:'+C.dim2+'">无空间龙头（当日最高换手板均为一字连板或无连板）</td></tr>';
        return;
      }
      // 龙头股名：同题材同色；突破/主升当日加粗 + 底色
      const tcol = s.theme ? (T_COLOR[tName(s.theme)]||C.blue) : stkColor(s.name);
      const hotBg = hotDay ? (d.stage==='突破'
          ? 'background:rgba(245,69,92,.20);color:#ffb3bd;'
          : 'background:rgba(165,94,234,.24);color:#dcc0ff;') : ('color:'+tcol+';');
      // 一行显示全部信息：龙头+连板 | 题材·梯队·阶段
      th += '<td class="stk-cell" data-code="'+s.code+'" data-name="'+s.name+'" data-date="'+d.date+'" '+
        'title="点击查看该股日K（箭头指当日）">'+
        '<b class="'+(hotDay?'lead-hot':'')+'" style="'+hotBg+'">'+leadName(s.name, s.code, d.date)+'</b>'+
        '<em style="font-style:normal;color:'+C.up+';margin-left:3px">'+s.boards+'板</em>'+
        shapeTag(d.date, s.code, s.s)+'</td>'+
        '<td class="'+(s.theme?'th-cell':'')+'" data-th="'+(s.theme||'')+'" data-dt="'+d.date+'"'+
        (s.theme? ' title="点击 → 题材炒作页「'+s.theme+'」'+fmtDate(d.date)+'（闪动提示）"':'')+'>'+
        (s.theme? '<b style="color:'+tcol+'">'+s.theme+'</b> ':'<span style="color:'+C.dim2+'">—</span>')+
        themeInfo(d.date, s.theme)+'</td></tr>';
    });
  }
  th += '</tbody></table>';
  document.getElementById('mkt-table').innerHTML = th;
  // 表格填充会改变容器高度 → 重算画布，否则 Y 轴下半段被裁、低板数日看不到
  requestAnimationFrame(()=>{ if(mktChart) mktChart.resize(); });
  setTimeout(()=>{ if(mktChart) mktChart.resize(); }, 120);
  // 压制列点击 → 弹出形成压制的断板空间龙头及炒作概念
  document.querySelectorAll('#mkt-table .sup-cell').forEach(td=>{
    td.onclick = (ev)=>{
      const d = days[+td.dataset.di];
      if(d && d.suppress!=null) showSupPop(d, ev);
    };
  });
  // 空间龙头点击 → 该股日K（箭头指当日）
  document.querySelectorAll('#mkt-table .stk-cell').forEach(td=>{
    td.onclick = (ev)=>{
      ev.stopPropagation();
      showK(td.dataset.code, td.dataset.name, ev, td.dataset.date);
    };
  });
  // 日期点击 → 空间情绪图联动跳转（缩放窗口对准该日 + 金色竖线 + 高亮该行）
  document.querySelectorAll('#mkt-table .dt-cell').forEach(td=>{
    td.onclick = (ev)=>{
      ev.stopPropagation();
      focusChartDate(td.dataset.dt);
      jumpTableTo(td.dataset.dt);
    };
  });
  // v49：题材点击 → 就地显示该股当日题材梯队（不再跳转题材炒作模块）
  document.querySelectorAll('#mkt-table .th-cell').forEach(td=>{
    td.onclick = (ev)=>{
      ev.stopPropagation();
      if(td.dataset.th) openLadPop(td.dataset.th, td.dataset.dt, ev);
    };
  });
  // 点击主图任意位置 → 明细表跳转到对应日期（对应悬停内容那日），高亮 1.6 秒
  mktChart.getZr().on('click', e=>{
    const v = mktChart.convertFromPixel({gridIndex:0}, [e.offsetX, e.offsetY]);
    if(!Array.isArray(v)) return;
    const i = Math.round(v[0]);
    if(i==null || isNaN(i)) return;
    const ii = Math.max(0, Math.min(i, days.length-1));
    jumpTableTo(days[ii].date);
  });
}
/* 空间情绪图定位到指定日期：窗口居中 + 金色竖线 + 当日 tooltip */
function focusChartDate(date){
  const days = window.REVIEW.stages;
  if(!mktChart) return;
  const idx = days.findIndex(x=>x.date===date);
  if(idx < 0) return;
  const dz = (mktChart.getOption().dataZoom||[])[0] || {start:0,end:100};
  let cnt = Math.max(5, Math.round((dz.end-dz.start)/100*days.length));
  cnt = Math.min(cnt, days.length);
  let s = 100*(idx - cnt/2)/days.length, e = s + 100*cnt/days.length;
  if(s < 0){ s = 0; e = 100*cnt/days.length; }
  if(e > 100){ e = 100; s = 100 - 100*cnt/days.length; }
  mktChart.dispatchAction({type:'dataZoom', start:Math.max(0,s), end:Math.min(100,e)});
  mktChart.setOption({series:[{},{},{markLine:{
    symbol:'none', silent:true, animation:false,
    label:{show:false},
    lineStyle:{color:'#b8860b', width:1.4, type:'dashed', opacity:.85},
    data:[{xAxis:fmtDate(date)}]}}]});
  setTimeout(()=>{
    const d = days[idx], info = document.getElementById('hsel-info');
    if(info && d) info.textContent = fmtDate(d.date)+' 空间高度'+(d.spaceTop||0)+'板 '+
      d.ztCount+'家涨停'+(d.suppress!=null? ' · 空间压制'+d.suppress+'板':'')+
      (d.stage? ' · '+d.stage:'');
  }, 60);
}
/* 轻提示（跳转后题材不可见时说明原因） */
function toast(msg){
  let el = document.getElementById('toast');
  if(!el){
    el = document.createElement('div');
    el.id = 'toast';
    el.style.cssText = 'position:fixed;left:50%;top:74px;transform:translateX(-50%);z-index:200;'+
      'background:#1c2740;border:1px solid #3d8bff;color:#e3e9f2;border-radius:8px;'+
      'padding:6px 14px;font-size:12.5px;box-shadow:0 6px 22px rgba(0,0,0,.5);'+
      'max-width:86vw;text-align:center;transition:opacity .25s';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.style.opacity = '1';
  clearTimeout(el._t);
  el._t = setTimeout(()=>{ el.style.opacity = '0'; }, 2600);
}
/* 跳转题材炒作页：定位到「日期行 + 该题材卡」并闪动 */
function gotoTheme(date, theme){
  if(!date || !theme) return;
  const all = (window.REVIEW.dates||[]).slice().sort();
  const back = all.length - all.indexOf(date);
  if(back > THEME_RANGE) THEME_RANGE = back <= 90 ? 90 : 9999;   // 该日不在当前范围 → 自动放宽
  THEME_FOCUS = null;
  switchTab('theme');
  renderTheme();
  setTimeout(()=>{
    const row = document.querySelector('#theme-list .trow[data-d="'+date+'"]');
    if(!row){ toast('题材页未收录 '+fmtDate(date)); return; }
    row.scrollIntoView({block:'center'});
    let card = null;
    row.querySelectorAll('.tcard').forEach(c=>{ if(c.dataset.th === tName(theme)) card = c; });
    if(card){
      card.classList.add('flash');
      setTimeout(()=>card.classList.remove('flash'), 2400);
      card.scrollIntoView({block:'nearest', inline:'center'});
    } else {
      row.classList.add('flash');
      setTimeout(()=>row.classList.remove('flash'), 2400);
      toast('「'+tName(theme)+'」'+fmtDate(date)+' 未达题材入链门槛（需板块有连板且涨停≥3只），当日梯队见空间情绪明细表');
    }
  }, 70);
}
/* 明细表跳转到指定日期行并短暂高亮（滚动位置避开 sticky 主图遮挡） */
function jumpTableTo(date){  const row = document.querySelector('#mkt-table tr[data-dt="'+date+'"]');
  if(!row) return;
  const st = document.getElementById('mkt-sticky');
  const targetTop = (st? st.getBoundingClientRect().bottom : 110) + 12;   // sticky 主图底边 + 间距
  const y = row.getBoundingClientRect().top + window.scrollY - targetTop;
  window.scrollTo({top: Math.max(0, y), behavior:'auto'});
  row.querySelectorAll('td').forEach(td=>td.classList.add('hl-day'));
  setTimeout(()=>document.querySelectorAll('#mkt-table td.hl-day')
    .forEach(td=>td.classList.remove('hl-day')), 1600);
}
/* 某日「当日涨跌幅」= 该日收盘 / 前一交易日收盘 - 1（bars 为 [日期,开,收,低,高]） */
function supChg(bars, date){
  if(!bars || bars.length < 2) return null;
  let i = -1;
  for(let k=0;k<bars.length;k++){ if(bars[k][0] <= date) i = k; else break; }
  if(i < 1 || !bars[i-1][2]) return null;
  return {pct:(bars[i][2]/bars[i-1][2]-1)*100, date:bars[i][0]};
}
function chgTag(v){
  if(!v) return '';
  return '<b style="margin-left:4px;color:'+(v.pct>=0?C.up:C.down)+'">'+
         (v.pct>=0?'+':'')+v.pct.toFixed(2)+'%</b>';
}
function showSupPop(d, e, withK){
  if(withK===undefined) withK = true;
  const pop = document.getElementById('sup-pop');
  const ss = d.suppressStocks||[];
  const SK = window.REVIEW.supKlines||{};
  pop.innerHTML = '<span class="popx">✕</span><h4>'+fmtDate(d.date)+' 空间压制 '+d.suppress+'板（由以下断板空间龙头形成）</h4>'+
    (ss.length? ss.map((s,i)=>{
      const bars = SK[s.code+'_'+s.breakDate]||[];
      const cBreak = supChg(bars, s.breakDate);      // 断板当日涨跌幅
      const cDay = supChg(bars, d.date);             // 点击当日涨跌幅
      const cLast = supChg(bars, '99999999');       // 窗口末端（最新交易日）当日涨跌幅
      const showDay = cDay && cDay.date === d.date && d.date !== s.breakDate;
      const showLast = cLast && cLast.date !== s.breakDate &&
                       (!showDay || cLast.date !== d.date);
      return '<div class="row"><b>'+leadName(s.name, s.code, s.breakDate)+'</b> '+s.boards+'板 · '+fmtDate(s.breakDate)+'断板'+
      (s.theme? '<span class="th">'+s.theme+'</span>':'')+
      (s.reason? '<span class="rs">'+s.reason+'</span>':'')+'</div>'+
      '<div class="row" style="font-size:11.5px;color:'+C.dim+'">断板当日'+
        (cBreak? chgTag(cBreak):' <span>—</span>')+
        (showDay? '　当日('+fmtDate(d.date)+')'+chgTag(cDay):'')+
        (showLast? '　最新('+fmtDate(cLast.date)+')'+chgTag(cLast):'')+'</div>'+
      (withK && bars.length? '<div class="skhd" id="skhd'+i+'"></div><div class="skbox" id="skbox'+i+'"></div>':'');
    }).join('')
     : '<div class="row" style="color:'+C.dim+'">无记录</div>');
  pop.querySelector('.popx').onclick = ()=>{ clearTimeout(pop._t); pop.style.display='none'; };
  pop.style.display = 'block';
  const [W, H] = landWH();
  if(e && e.currentTarget){          // 明细表内点击：弹窗定位于点击单元格下方
    const r = e.currentTarget.getBoundingClientRect();
    const [px, py] = landXY({clientX:r.left+r.width/2, clientY:r.bottom});
    pop.style.left = Math.max(8, Math.min(px-60, W-Math.min(pop.offsetWidth, W-16)-8))+'px';
    pop.style.top = Math.max(8, Math.min(py+6, H-pop.offsetHeight-8))+'px';
  } else {
    const rect = mktChart.getDom().getBoundingClientRect();
    const [px, py] = landXY({clientX: rect.left+20, clientY: rect.top+56});
    pop.style.left = Math.max(8, Math.min(px, W-Math.min(pop.offsetWidth, W-16)-8))+'px';
    pop.style.top = Math.max(8, Math.min(py, H-pop.offsetHeight-8))+'px';
  }
  // 绘制各压制股断板日附近日K（箭头指示断板日；空间图弹窗不画K）
  if(pop._charts) pop._charts.forEach(c=>c.dispose());
  pop._charts = [];
  if(withK) ss.forEach((s,i)=>{
    const bars = SK[s.code+'_'+s.breakDate]||[];
    const box = document.getElementById('skbox'+i);
    if(bars.length && box)
      pop._charts.push(drawSupK(box, bars, s.breakDate, s.name, document.getElementById('skhd'+i), s.code));
  });
  // 弹窗常驻（可拖动到任意位置查看），点 ✕ 或点空白处关闭
  clearTimeout(pop._t);
  if(pop._charts && pop._charts.length) setTimeout(()=>pop._charts.forEach(c=>c.resize()), 40);
}
// 压制龙头断板日附近日K：断板前8根~后30根，金色箭头指向断板日K线
function drawSupK(box, bars, breakDate, name, hd, code){
  const chart = echarts.init(box);
  const ds = bars.map(b=>b[0]);
  let bi = -1;                                // 断板日索引（缺失时取断板日前最近一根）
  bars.forEach((b,i)=>{ if(b[0]<=breakDate) bi=i; });
  const bd = bi>=0? bars[bi][0] : bars[0][0];
  if(hd){
    let st = '';
    if(bi>=0 && bi<bars.length-1){
      const base = bars[bi][2];
      let lo=1e9,loD='',hi=0,hiD='';
      bars.slice(bi+1).forEach(b=>{ if(b[3]<lo){lo=b[3];loD=b[0];} if(b[4]>hi){hi=b[4];hiD=b[0];} });
      const p = v=>((v/base-1)*100).toFixed(1);
      const cl = v=>'<span style="color:'+(p(v)>=0?C.up:C.down)+'">'+p(v)+'%</span>';
      st = '断板后'+(bars.length-1-bi)+'日：最低 '+cl(lo)+'（'+fmtDate(loD)+
           '）· 最高 '+cl(hi)+'（'+fmtDate(hiD)+'）· 最新 '+cl(bars[bars.length-1][2]);
    }
    hd.innerHTML = '<span class="bd">▼ '+fmtDate(bd)+' 断板</span> '+name+' 附近日K'+
      (st? '<div class="st">'+st+'</div>':'');
  }
  chart.setOption({
    grid:{left:4,right:40,top:10,bottom:16,containLabel:true},
    // 用户口径：日K浮窗不显示开收最高低价，只保留日期与涨跌幅；点蜡烛看当日分时
    tooltip:{trigger:'axis',enterable:true,confine:true,axisPointer:{type:'cross'},textStyle:{fontSize:11},
      formatter(ps){
        const i = ps[0].dataIndex, b = bars[i];
        const chg = i>0 && bars[i-1][2] ? (b[2]/bars[i-1][2]-1)*100 : null;
        return fmtDate(b[0])+
          (chg!=null? '<br/><span style="color:'+(chg>=0?C.up:C.down)+'">当日涨跌 '+
            (chg>=0?'+':'')+chg.toFixed(2)+'%</span>':'');
      }},
    xAxis:{type:'category',data:ds,axisLine:{lineStyle:{color:'#3a465c'}},axisTick:{show:false},
      axisLabel:{color:'#7e8ea6',fontSize:10,interval:Math.max(0,Math.floor(ds.length/4)-1),
                 formatter:v=>v.slice(4,6)+'/'+v.slice(6)}},
    yAxis:{scale:true,position:'right',axisLabel:{color:'#7e8ea6',fontSize:10},
      splitLine:{lineStyle:{color:'rgba(120,140,170,.15)'}}},
    series:[{type:'candlestick',data:bars.map(b=>[b[1],b[2],b[3],b[4]]),
      itemStyle:{color:C.up,color0:C.down,borderColor:C.up,borderColor0:C.down},
      markPoint:{symbol:'arrow',symbolRotate:180,symbolSize:13,symbolOffset:[0,-9],
        itemStyle:{color:C.gold},label:{show:false},
        data: bi>=0? [{coord:[bi,bars[bi][4]],name:'断板日'}] : []},
      markLine:{silent:true,symbol:'none',label:{show:false},
        lineStyle:{type:'dashed',color:C.gold,opacity:.5,width:1},
        data: bi>=0? [{xAxis:bi}] : []}
    }]
  });
  /* v54：点日K任一蜡烛 → 弹出该日分时（价格线/均价线/成交量，无开收浮窗），与全站同口径 */
  if(code){
    chart.on('click', p=>{
      if(p && p.seriesType==='candlestick' && p.dataIndex!=null){
        const dd=ds[p.dataIndex];
        if(dd) showMinute(code, name, dd, p.event && p.event.event);
      }
    });
  }
  tipDrag(chart);
  return chart;
}

/* ================= 题材炒作图（每日行内卡片） ================= */
/* 同一题材跨日同名不同写法 → 统一（与 fetch_data.py 的 THEME_ALIAS 一致） */
const THEME_ALIAS = {'短剧传媒':'短剧','机器人+物理AI':'机器人',
                     '“华”字辈':'华字辈','"华"字辈':'华字辈'};
const tName = n => THEME_ALIAS[n] || n;
/* v108：当日各题材的「赚钱效应股」计数 = earnStreak.eventsAll 中当日达标个股
   （口径：≥3板 + t-1、t 连续两日换手涨停 + 今低>昨涨停价，昨日买入者全获利）。
   同一题材 ≥2 只时题材名加粗显示。结果按日期建索引缓存一次。 */
let _earnCntMap=null;
function earnThemeCount(d, theme){
  const R=window.REVIEW||{};
  if(!_earnCntMap){
    _earnCntMap=Object.create(null);
    const evs=(R.earnStreak||{}).eventsAll||[];
    for(const e of evs){
      const th=tName(e.theme||''); if(!th) continue;
      const k=e.d+'|'+th; _earnCntMap[k]=(_earnCntMap[k]||0)+1;
    }
  }
  return _earnCntMap[d+'|'+tName(theme||'')]||0;
}
/* 题材 → 固定色（同一题材永远同色） */
let T_COLOR = {}, THEME_FOCUS = null, THEME_RANGE = 30, LEGEND_ALL = false;
function themeColor(i){
  const h = (205 + i*137.508) % 360;                   // 黄金角分布，题材多时不挤在同一色区
  const l = i < 16 ? 63 : (i % 2 ? 55 : 69);
  const sat = i < 16 ? 70 : 55;
  return 'hsl('+h+','+sat+'%,'+l+'%)';
}
/* 题材炒作阶段（四分类，按字色区分）：
   启动=白字（最近5日首次出现，即前4个交易日无此题材）
   加强=红字（相邻交易日，板块涨停数较前一日增加）
   转弱=绿字（相邻交易日，板块涨停数较前一日减少）
   反复=黄字（断了1~3日后重新出现；相邻日数量持平） */
const STAGE4_COL = {'启动':'#f2f6ff','加强':'#f5455c','转弱':'#2ebd85','反复':'#f0b90b'};
let _TSTAGE = null;
/* 全站题材块已统一为「当日真实涨停池」口径（必须涨停才统计），
   所有块都参与阶段判定，不再区分文章块 / 池推估算块 */
const isArt = t => !!t;
function TStages(){
  if(_TSTAGE) return _TSTAGE;
  const R = window.REVIEW, TD = R.themeDetail;
  const all = R.themeDates.slice().sort();
  // 阶段间隔按「交易日」算（不是按有题材的日子算），否则中间的无题材交易会被漏计
  const DALL = (R.dates && R.dates.length ? R.dates : all).slice().sort();
  const idx = {}; DALL.forEach((d,i)=>idx[d]=i);
  const blk = (d,n)=> (TD[d]||[]).find(x=>tName(x.name)===n && isArt(x)) || null;
  const occ = {};                                  // name -> [出现日期]
  all.forEach(d=>(TD[d]||[]).forEach(t=>{
    if(!isArt(t)) return;
    const n = tName(t.name);
    const arr = occ[n] || (occ[n]=[]);
    if(arr[arr.length-1] !== d) arr.push(d);
  }));
  const res = {};
  Object.keys(occ).forEach(n=>{
    const ds = occ[n];                             // 已按时间升序
    const st = {};
    ds.forEach((d,k)=>{
      const c = (blk(d,n)||{}).count;
      if(k===0){ st[d]='启动'; return; }           // 全期首次出现
      const gap = idx[d] - idx[ds[k-1]];
      if(gap >= 5){ st[d]='启动'; return; }        // 最近5日首次出现
      if(gap >= 2){ st[d]='反复'; return; }        // 断了1~3日后重新出现
      // 连续出现（相邻交易日）：按涨停数增减区分加强/转弱
      const pc = (blk(ds[k-1],n)||{}).count;
      st[d] = c > pc ? '加强' : (c < pc ? '转弱' : '反复');
    });
    res[n] = st;
  });
  _TSTAGE = res;
  return res;
}
function themeStage(nm, date){
  const s = TStages()[tName(nm)];
  return (s && s[date]) || '';
}
function stage4Chip(st){
  if(!st) return '';
  return '<span class="stg4" style="color:'+STAGE4_COL[st]+'">'+st+'</span>';
}
function buildThemeColors(){
  const TD = window.REVIEW.themeDetail;
  const LAD = window.REVIEW.ladders || {};
  const stat = {};
  Object.keys(TD).forEach(d=>{
    TD[d].forEach(t=>{
      const n = tName(t.name);
      const s = stat[n] || (stat[n]={days:0, total:0});
      s.days += 1; s.total += t.count;
    });
  });
  // 只在梯队里出现（复盘未覆盖）的题材也要有稳定颜色，保证「同题材同色」跨页一致
  Object.keys(LAD).forEach(d=>{
    Object.keys(LAD[d]).forEach(nm=>{
      const n = tName(nm);
      if(!stat[n]) stat[n] = {days:1, total:LAD[d][nm].count||1};
    });
  });
  const order = Object.keys(stat).sort((a,b)=>
    (stat[b].days-stat[a].days) || (stat[b].total-stat[a].total));
  T_COLOR = {};
  order.forEach((n,i)=>{ T_COLOR[n] = themeColor(i); });
  return order.map(n=>n);
}
function renderTheme(){
  const R = window.REVIEW;
  const TD = R.themeDetail;
  // 日期轴用全部交易日：无达标题材的交易日也要显示一行提示，避免看起来像"缺数据"
  const all = (R.dates && R.dates.length ? R.dates : R.themeDates).slice().sort();
  const startIdx = Math.max(0, all.length - THEME_RANGE);
  const dts = all.slice(startIdx);
  const srcMap = R.themeSource||{};
  const order = buildThemeColors();          // 颜色按全年活跃度固定，不随筛选变化
  const get = (t,d)=> (TD[d]||[]).find(x=>tName(x.name)===t) || null;

  // 时间范围
  document.getElementById('theme-range').innerHTML =
    [[30,'近1月'],[90,'近3月'],[9999,'全年']].map(([n,tx])=>
      '<button data-n="'+n+'"'+(THEME_RANGE===n?' class="on"':'')+'>'+tx+'</button>').join('')+
    '<span class="co">'+dts.length+' 个交易日 · 共 '+R.themeDates.length+' 日有题材</span>';
  document.getElementById('theme-range').querySelectorAll('button').forEach(b=>{
    b.onclick = ()=>{ THEME_RANGE = +b.dataset.n; renderTheme(); };
  });
  paintDpStage('theme', MOD_DATE['theme'] || dts[dts.length-1] || '');   // v71：跟随模块已选日期

  /* v51：图例 = 「时间段内题材炒作次数统计」。旧版按全期 order 排、默认只列 top18、
     横滚且隐藏滚动条 → 用户看不到「哪个题材炒作多少次」。改为：按当前时间段内出现次数
     降序，全部题材一次铺开（限高容器 + 可见滚动条），每个都显示次数。 */
  const inRange = order.filter(n=> dts.some(d=>get(n,d)));
  const cntList = inRange.map(n=>({n:n, c:dts.filter(d=>get(n,d)).length}))
                         .sort((a,b)=> b.c-a.c || a.n.localeCompare(b.n));
  const totalOcc = cntList.reduce((s,x)=>s+x.c,0);
  document.getElementById('theme-legend').innerHTML =
    '<div class="lg-hd">当前时间段（'+dts.length+' 个交易日）题材炒作次数统计：'+
      '<b>'+cntList.length+'</b> 个题材 · 合计 <b>'+totalOcc+'</b> 次 · 按次数降序 · 点题材只看该题材</div>'+
    cntList.map(x=>{
      return '<button data-th="'+x.n+'" title="【'+x.n+'】在当前时间段内炒作 '+x.c+
        ' 次（点击只看该题材）"'+(THEME_FOCUS&&THEME_FOCUS!==x.n?' class="off"':'')+'>'+
        '<i style="background:'+T_COLOR[x.n]+'"></i>'+x.n+' <em>'+x.c+'次</em></button>';
    }).join('');
  document.getElementById('theme-legend').querySelectorAll('button[data-th]').forEach(b=>{
    b.onclick = ()=>{ THEME_FOCUS = (THEME_FOCUS===b.dataset.th)?null:b.dataset.th; renderTheme(); };
  });

  let html = '';
  const idxOf = {}; all.forEach((d,i)=>idxOf[d]=i);
  const STG = stageMap();                       // v72：日期旁当日市场阶段
  dts.slice().reverse().forEach(d=>{          // 按时间降序：最新日期排最上
    const di = idxOf[d];
    const themes = (TD[d]||[]).slice().sort((a,b)=>b.count-a.count);
    html += '<div class="trow" data-d="'+d+'"><div class="tdate num">'+fmtDate(d)+
      (STG[d]? '<span class="dstg" style="color:'+STAGE_SOLID[STG[d]]+
        '" title="当日市场阶段（空间龙头四阶段）">'+STG[d]+'</span>':'')+
      (srcMap[d]==='ths'?'<span class="src-ths">※同花顺</span>':'')+'</div><div class="tcards">';
    if(!themes.length){
      // v70：用户口径「没有符合的题材，显示一个『无』字就行」
      html += '<span style="color:'+C.dim2+';font-size:12px;padding:2px 0">无</span>';
    }
    const earnSet = {};
    ((R.money||{})[d]||[]).forEach(g=>{ if(g.theme) earnSet[tName(g.theme)]=1; });
    themes.forEach(b=>{
      const nm = tName(b.name);
      const earn = !!earnSet[nm];              // v38：有赚钱效应的题材金色高亮
      const st = themeStage(nm, d);              // 启动/加强/转弱/反复（四分类）
      const brkN = brkOf(d, nm).length;          // v68：该题材当日高位断板股数
      const stocks = b.stocks||[];
      const leader = stocks.length ? stocks.slice().sort((a,b)=>b.boards-a.boards)[0] : null;
      // 板块梯队：优先用当日 ladders（与空间情绪明细表同一数据源），无则按块内个股算
      const le = (R.ladders&&R.ladders[d]) ? R.ladders[d][nm] : null;
      const boards = le && le.boards ? le.boards
        : [...new Set(stocks.map(s=>s.boards))].sort((a,b)=>b-a);
      const lad = boards.length>1 ? boards.join('-')+'梯队' :
                  (boards.length ? boards[0]+'板梯队' : '');
      const cnt = le && le.count ? le.count : b.count;
      // 龙头（≥2板） + 中位股（2板~龙头下一板） + 首板 三者齐全 = 梯队完整，高亮
      const top = boards.length? boards[0] : 0;
      const hasLeader = top >= 2;
      const hasMid = boards.some(x=>x>=2 && x<top);
      const hasFirst = boards.some(x=>x===1);
      const full = hasLeader && hasMid && hasFirst;
      const col = T_COLOR[nm]||'#9aa6b8';
      html += '<div class="tcard'+(earn?' earn':'')+(THEME_FOCUS&&THEME_FOCUS!==nm?' dim':'')+(full?' full':'')+
        '" data-th="'+nm+'" data-d="'+d+'" '+
        'data-code="'+(leader?leader.code:'')+'" data-name="'+(leader?leader.name:'')+'" data-date="'+d+'" '+
        'title="【'+nm+'】'+(earn?'★赚钱效应题材 · ':'')+'点击查看连续炒作线路图 · '+
        (lad||'—')+(full?'（龙头+中位+首板齐全）':'')+
        ' ｜ 梯队文字可点看当日板块梯队" '+
        'style="background:'+col+'">'+
        '<span class="r1"><span class="nm">'+nm+'</span>'+
        (earn?'<em style="color:#ffd24a;font-weight:800;font-size:9px" title="有赚钱效应">★赚</em>':'')+'</span>'+
        '<span class="r2"><span class="ct">'+cnt+'只</span>'+
        (st? '<span class="stt" style="color:'+STAGE4_COL[st]+'">'+st+'</span>':'')+
        (brkN? '<span class="brkt" title="该题材当日有 '+brkN+
          ' 只昨日 ≥3 板个股断板（点梯队可见断板跟踪）">断'+brkN+'</span>':'')+'</span>'+
        (leader? '<span class="r3"><span class="ld lad" data-lad="1" data-th="'+nm+'" data-d="'+d+'" '+
          'title="点击「'+leader.name+'」查看 '+fmtDate(d)+'「'+nm+'」当日板块梯队（含个股涨停形态）">'+
          leadName(leader.name, leader.code, d)+
          (leader.boards>=2? '<em>'+leader.boards+'板</em>':'<em>首板</em>')+
          shapeTag(d, leader.code, leader.s)+'</span></span>':'')+
        (lad? '<span class="r4"><span class="lad" data-lad="1" data-th="'+nm+'" data-d="'+d+'" '+
              'title="点击查看 '+fmtDate(d)+'「'+nm+'」当日板块梯队">'+
              (full?'★':'')+lad+'</span></span>':'')+
        '</div>';
    });
    // v72：断板后无梯队的题材卡不再单独展示（用户口径「无梯队的不用显示了」）；
    // 主流题材卡上的「断N」绿标与题材浮层内的断板跟踪仍保留。
    html += '</div></div>';
  });
  const list = document.getElementById('theme-list');
  list.innerHTML = html;
  list.scrollTop = 0;                   // 降序排列后最新日期在最上方
  // 点击题材卡 → 弹出该题材连续炒作线路图（每日块均已按「≥3板且非孤股」入链，龙头可再点看日K）
  /* v74：题材卡行横向拖动 + 拖动后抑制点击 */
  list.querySelectorAll('.tcards').forEach(dragScrollX);
  const dragBlocked = ev=>{ const t = ev.target.closest('.tcards'); return t && t._moved; };
  list.querySelectorAll('.tcard').forEach(el=>{
    el.onclick = ev=>{
      ev.stopPropagation();
      if(dragBlocked(ev)) return;
      if(el.dataset.brk){ openLadPop(el.dataset.th, el.dataset.d, ev); return; }  // v68 断板卡
      openThPop(el.dataset.th, ev, el.dataset.date);
    };
  });
  // 点击卡片里的「梯队」→ 浮层显示当日板块梯队（阻止冒泡，不触发线路图）
  list.querySelectorAll('.tcard .lad').forEach(el=>{
    el.onclick = ev=>{
      ev.stopPropagation();
      ev.preventDefault();
      if(dragBlocked(ev)) return;
      openLadPop(el.dataset.th, el.dataset.d, ev);
    };
  });
  /* v74：点日期旁市场阶段徽标 → 跳空间情绪明细表对应日期 */
  list.querySelectorAll('.trow .dstg').forEach(el=>{
    el.onclick = ev=>{ ev.stopPropagation(); gotoMarket(el.closest('.trow').dataset.d); };
  });
}

/* ---- 题材卡点「梯队」→ 浮层显示当日板块梯队（各板数 + 完整涨停个股） ---- */
/* 涨停时间：梯队完整清单用 t 字段、题材块个股用 time 字段（数据层同源为 HH:MM） */
function sealOf(s){ return (s && (s.t || s.time)) || ''; }
/* v110 涨停形态配色（六类）：一字 / 地天 / 赚钱 / 普通 / 长腿 / 低开
   ——「赚T」并入「赚钱」：赚钱＝有缺口（今日最低价＞昨日涨停价）的换手涨停。 */
const SP_CLS = {'一字':'sp-yz','赚T':'sp-zq','地天':'sp-dt','普通':'sp-pt',
                '长腿':'sp-lt','赚钱':'sp-zq','低开':'sp-dk'};
function shapeCls(s){ return SP_CLS[s] || 'sp-pt'; }
/* v110 形态显示名：历史缓存里的「赚T」一律显示为「赚钱」 */
function shapeName(s){ return s==='赚T' ? '赚钱' : (s||''); }
const SP_TIP = '形态（六类）：一字＝涨停开盘全天未开板（特别标记·买不进） · '+
  '赚钱＝有缺口（今日最低价＞昨日涨停价）的换手涨停，含原「赚T」 · '+
  '普通＝无缺口振幅8%~12% · 长腿＝无缺口振幅>12% · 地天＝跌停开盘涨停收盘 · 低开＝低开涨停';
function lateSeal(t){ return !!(t && t >= '14:00'); }
/* ---- v68：高位断板跟踪索引（昨日 ≥3 板 → 统计日断板，自断板日起跟踪 3 日）
   数据 brkTrack.days[展示日] = [{code,name,b,bd,n,chg,cum,th}]，按题材归组；
   在「题材炒作」页该题材的当日梯队最下一行展示（连板梯队页不再展示）。 */
let BRK_MAP = null;
function brkIndex(){
  if(BRK_MAP) return BRK_MAP;
  const m = {}, D = (((window.REVIEW||{}).brkTrack||{}).days) || {};
  Object.keys(D).forEach(d=>{
    const g = {};
    (D[d]||[]).forEach(x=>{
      const k = x.th ? tName(x.th) : '·无题材';
      (g[k] || (g[k]=[])).push(x);
    });
    Object.keys(g).forEach(k=> g[k].sort((a,b)=> b.b-a.b || a.code.localeCompare(b.code)));
    m[d] = g;
  });
  BRK_MAP = m;
  return m;
}
function brkOf(d, nm){ return ((brkIndex()[d]||{})[tName(nm)]) || []; }

function openLadPop(nm, d, ev){
  const R = window.REVIEW;
  const LD = (R.ladders||{})[d] || {};
  const LF = (R.ladderFull||{})[d] || {};
  const e = LD[nm] || null;
  const full = LF[nm] || [];
  const blk = (R.themeDetail[d]||[]).find(x=>tName(x.name)===tName(nm)) || null;
  let stocks = full.length ? full : ((blk&&blk.stocks)||[]);
  const brk = brkOf(d, nm);                    // v68：该题材当日断板（昨日≥3板）跟踪
  // v49：当日确实无该题材收盘涨停梯队时不再「无反应」，给出说明浮层（就地展示，不跳转）
  if(!stocks.length && !e && !brk.length){
    const p0=document.getElementById('ladpop');
    if(p0){
      p0.innerHTML='<span class="popx">✕</span><h4>'+fmtDate(d)+' · '+nm+' · 当日梯队</h4>'+
        '<div style="color:'+C.dim+';font-size:12px;padding:10px 2px;line-height:1.7">'+
        '当日复盘清单中该题材无收盘涨停梯队记录'+
        '<br><span style="color:'+C.dim2+';font-size:11px">'+
        '可能仅为涨停原因归类、或当日该题材无 2 板及以上个股；此处就地展示当日梯队，不跳转题材炒作模块。</span></div>';
      p0.style.display='block';
      const W0=window.innerWidth,H0=window.innerHeight;
      p0.style.left=Math.max(8,Math.min((ev&&ev.clientX||W0/2)+14,W0-p0.offsetWidth-8))+'px';
      p0.style.top =Math.max(8,Math.min((ev&&ev.clientY||H0/2)-40,H0-p0.offsetHeight-8))+'px';
      p0.querySelector('.popx').onclick=()=>{ p0.style.display='none'; };
    }
    return;
  }
  const by = {};
  stocks.forEach(s=>{ const b=s.boards||1; (by[b]||(by[b]=[])).push(s); });
  const boards = Object.keys(by).map(Number).sort((a,b)=>b-a);
  const maxCnt = Math.max(1, ...boards.map(b=>by[b].length));
  const topB = boards.length ? boards[0] : (e?e.maxB:0);
  const rows = boards.map(bd=>{
    const arr = by[bd];
    const w = Math.max(8, Math.round(arr.length/maxCnt*100));
    // v69 角色：最高板＝龙头，低于龙头的连板＝助攻，首板＝跟风
    const role = (bd===topB) ? '龙头' : (bd>=2 ? '助攻' : '跟风');
    return '<div class="lrow">'+
      '<span class="lbd">'+bd+'板<em class="role'+(bd===topB?' lead':'')+'">'+role+'</em></span>'+
      '<span class="lbar" title="'+arr.length+' 只"><i style="width:'+w+'%"></i></span>'+
      '<span class="lstk">'+arr.map(s=>{
        const tm = sealOf(s), sp = s.s || '';
        return '<span class="s'+(bd===topB?' lead':'')+'" data-c="'+(s.code||'')+'" '+
        'data-n="'+s.name+'" data-d="'+d+'" title="'+s.name+' · '+(sp? sp+'板':'—')+
        ' · 涨停时间 '+(tm||'—')+' ｜ 点击查看日K（箭头指 '+fmtDate(d)+'）">'+
        '<b>'+leadName(s.name, (s.code||''), d)+'</b>'+shapeTag(d, (s.code||''), sp)+
        (tm? '<em class="st'+(lateSeal(tm)?' late':'')+'">'+tm+'</em>':'')+
        '</span>';
      }).join('')+'</span></div>';
  }).join('');
  // v68：断板跟踪——昨日 ≥3 板个股当日断板，作为「当日梯队最下一行」展示，跟踪 3 日
  const CHG2 = v => v==null ? '<span style="color:'+C.dim2+'">—</span>'
    : '<span style="color:'+(v>=0?C.up:C.down)+';font-weight:700">'+(v>0?'+':'')+v.toFixed(2)+'%</span>';
  const brkRow = brk.length ? '<div class="lrow brkrow">'+
    '<span class="lbd" style="color:'+C.down+'">断板</span>'+
    '<span class="lbar" style="background:none;border:1px dashed #6e3742"></span>'+
    '<span class="lstk">'+brk.map(x=>{
      const dayTag = x.n===0 ? '断板日' : '断板后第'+(x.n+1)+'日';
      return '<span class="s brk" data-c="'+x.code+'" data-n="'+x.name+'" data-d="'+d+'" '+
        'title="'+x.name+'：'+x.b+'板 → '+fmtDate(x.bd)+' 断板，'+dayTag+
        '（自断板日起跟踪 3 个交易日）｜点看日K（箭头指 '+fmtDate(d)+'）">'+
        '<b>'+leadName(x.name, x.code, x.bd)+'</b>'+
        '<em class="sp brkb">'+x.b+'板→断板</em>'+
        '<em class="st">'+dayTag+'</em>'+
        '<em class="st" style="color:'+C.dim2+'">当'+CHG2(x.chg)+' 累'+CHG2(x.cum)+'</em>'+
        '</span>';
    }).join('')+'</span></div>' : '';
  const st = themeStage(tName(nm), d);
  const cnt = e ? e.count : stocks.length;
  const pop = document.getElementById('ladpop');
  pop.innerHTML = '<span class="popx">✕</span>'+
    '<h4>'+fmtDate(d)+' · '+nm+' · 当日板块梯队 '+
      (e ? e.ladder : (boards.length ? boards.join('-') : '无'))+'</h4>'+
    (rows || '<div style="color:'+C.dim+'">'+
      (brk.length? '当日无涨停梯队（仅高位断板跟踪）' : '当日无梯队个股')+'</div>')+
    brkRow+
    '<div class="lfoot">当日涨停 <b>'+cnt+'</b> 只 · 最高 <b>'+topB+'</b> 板 · 共 '+boards.length+' 个板级'+
    (brk.length? ' · 断板跟踪 <b style="color:'+C.down+'">'+brk.length+'</b> 只':'')+
    (st? ' · 阶段 <b style="color:'+STAGE4_COL[st]+'">'+st+'</b>':'')+
    '<br>横条＝该板级个股数 · <b style="color:'+C.gold+'">HH:MM</b>＝首次封板时间 · 点个股名看日K'+
    (brk.length? ' · <b style="color:'+C.down+'">断板</b>行：昨日≥3板当日断板，跟踪3日（「当」＝当日涨跌幅，「累」＝断板以来累计）':'')+
    ' <button class="lad-exp-btn" id="lad-exp-btn" title="导出该题材当日梯队图片（含个股名称+代码，文件名以题材命名）">⬇ 导出梯队</button>'+
    ' <button class="lad-exp-btn" id="bw-open-btn" title="题材实况：按连板高度降序、同高度涨停时间升序，展示该题材当日涨停股分时图（最近约30个交易日可得）">题材实况</button>'+
    (((window.REVIEW.transmit||{})[d]||{})[nm] ?
      ' <button class="hd-open" id="lad-tr-btn" title="传导路径图：昨日梯队分层→今日传导效果，看钱到第几层断了">⚡ 传导</button>' : '')+'</div>';
  pop.style.display = 'block';
  const W = window.innerWidth, H = window.innerHeight;
  const x = Math.min((ev&&ev.clientX||W/2)+14, W-pop.offsetWidth-8);
  const y = Math.min((ev&&ev.clientY||H/2)-40, H-pop.offsetHeight-8);
  pop.style.left = Math.max(8,x)+'px';
  pop.style.top = Math.max(8,y)+'px';
  pop.querySelector('.popx').onclick = ()=>{ pop.style.display='none'; };
  const trb=document.getElementById('lad-tr-btn');
  if(trb) trb.onclick=e2=>{ e2.stopPropagation(); openTransPop(nm, d, e2); };
  // v118：导出该题材当日梯队图片（闭包携带当前数据）
  const exb=document.getElementById('lad-exp-btn');
  if(exb) exb.onclick=e2=>{ e2.stopPropagation(); ladExportPng(nm, d, stocks, brk, e, topB, boards, cnt, st); };
  // v148：题材实况——该题材当日涨停股分时图墙
  const bwb=document.getElementById('bw-open-btn');
  if(bwb) bwb.onclick=e2=>{ e2.stopPropagation(); openBoardLive(nm, d, stocks, e2); };
  pop.querySelectorAll('.s').forEach(el=>{
    el.onclick = e2=>{
      e2.stopPropagation();
      if(el.dataset.c) showK(el.dataset.c, el.dataset.n, e2, el.dataset.d);
    };
  });
}

/* ===== v118：导出题材「当日梯队」图片（文件名以题材命名，含名称+代码） =====
   复用 openLadPop 的现成数据（stocks 按板位、brk 断板跟踪），口径与浮层完全一致。 */
function ladExportPng(nm, d, stocks, brk, e, topB, boards, cnt, st){
  nm=nm||'未命名题材';
  const W=880, PAD=34, ROW_GAP=14, CHIP_H=48, CHIP_GAP=8;
  const dpr=2, COLS=3;
  const by={}; (stocks||[]).forEach(s=>{ const b=s.boards||1; (by[b]||(by[b]=[])).push(s); });
  const bds=Object.keys(by).map(Number).sort((a,b)=>b-a);
  const maxCnt=Math.max(1,...bds.map(b=>by[b].length));
  // 量算高度
  const rows=bds.map(b=>{
    const arr=by[b], cols=Math.min(COLS,Math.max(1,arr.length));
    return {b,arr,cols,lines:Math.ceil(arr.length/cols)};
  });
  let totalH=PAD+76+14;
  rows.forEach(r=>{ totalH+=38+r.lines*(CHIP_H+CHIP_GAP)+12+ROW_GAP; });
  if(brk&&brk.length){ totalH+=38+Math.ceil(brk.length/COLS)*(CHIP_H+CHIP_GAP)+12+ROW_GAP; }
  totalH+=58+PAD;
  const canvas=document.createElement('canvas');
  canvas.width=W*dpr; canvas.height=totalH*dpr;
  const ctx=canvas.getContext('2d'); ctx.scale(dpr,dpr);
  const FONT='"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
  ctx.fillStyle='#f5f6f8'; ctx.fillRect(0,0,W,totalH);
  const IN=W-PAD*2;
  // 顶栏
  ctx.fillStyle='#1f2733'; ctx.font='bold 28px '+FONT; ctx.textBaseline='top';
  ctx.fillText(nm+' · 当日板块梯队',PAD,PAD-2,W-160);
  ctx.fillStyle='#5b6573'; ctx.font='14px '+FONT;
  const ladder=(e&&e.ladder)?e.ladder:(bds.length?bds.join('-'):'无');
  ctx.fillText(elrnDstr(d)+' · 梯队 '+ladder+' · 当日涨停 '+(cnt||stocks.length)+' 只 · 最高 '+(topB||0)+' 板 / '+(bds.length||0)+' 个板级',PAD,PAD+38);
  if(st){
    ctx.font='bold 13px '+FONT;
    const tw=ctx.measureText(st).width+22;
    ctx.fillStyle=(STAGE4_COL&&STAGE4_COL[st])||'#2d6ac0';
    ewRoundRect(ctx,W-PAD-tw,PAD-2,tw,26,13); ctx.fill();
    ctx.fillStyle='#fff'; ctx.fillText(st,W-PAD-tw+11,PAD+4);
  }
  let y=PAD+76+14;
  const drawChips=(list,cols,baseColor)=>{
    const cw=(IN-PAD/2-(cols-1)*CHIP_GAP)/cols;
    list.forEach((s,j)=>{
      const col=j%cols, row=Math.floor(j/cols);
      const x=PAD+PAD/2+col*(cw+CHIP_GAP), cy=y+38+row*(CHIP_H+CHIP_GAP);
      ctx.fillStyle='#fbfcfe'; ewRoundRect(ctx,x,cy,cw,CHIP_H,8); ctx.fill();
      ctx.strokeStyle='#e3e8ef'; ctx.lineWidth=1; ctx.stroke();
      ctx.fillStyle=baseColor; ctx.fillRect(x,cy+7,3,CHIP_H-14);
      ctx.fillStyle='#1f2733'; ctx.font='bold 17px '+FONT; ctx.textBaseline='top';
      ctx.fillText(s.name||'',x+12,cy+7,Math.max(50,cw-90));
      ctx.fillStyle='#8a94a3'; ctx.font='12px '+FONT;
      ctx.fillText(s.code||'',x+12,cy+29);
      ctx.textAlign='right';
      const sp=shapeName(s.s||s.shape||'');
      ctx.fillStyle='#5b6573'; ctx.font='11px '+FONT;
      const tm=sealOf(s);
      ctx.fillText((sp&&sp!=='普通'?sp+' · ':'')+(tm||''),x+cw-10,cy+9);
      ctx.textAlign='left';
    });
  };
  rows.forEach(r=>{
    const isTop=r.b===topB;
    const role=isTop?'龙头':(r.b>=2?'助攻':'跟风');
    const color=isTop?'#c8912a':(r.b>=2?'#2d6ac0':'#7a8492');
    // 板位标题条
    ctx.fillStyle=isTop?'#fff7e6':'#eef2f8'; ewRoundRect(ctx,PAD,y,IN,34,8); ctx.fill();
    ctx.fillStyle=color; ctx.fillRect(PAD,y+5,4,24);
    ctx.fillStyle=color; ctx.font='bold 17px '+FONT; ctx.textBaseline='middle';
    ctx.fillText(r.b+'板',PAD+16,y+17);
    ctx.fillStyle='#8a94a3'; ctx.font='12px '+FONT;
    ctx.fillText(role+' · '+r.arr.length+' 只',PAD+70,y+18);
    const py=y; drawChips(r.arr,r.cols,color); y=py+38+r.lines*(CHIP_H+CHIP_GAP)+12+ROW_GAP;
  });
  if(brk&&brk.length){
    ctx.fillStyle='#fff0f0'; ewRoundRect(ctx,PAD,y,IN,34,8); ctx.fill();
    ctx.fillStyle='#c0392b'; ctx.font='bold 17px '+FONT; ctx.textBaseline='middle';
    ctx.fillText('断板跟踪',PAD+16,y+17);
    ctx.fillStyle='#8a94a3'; ctx.font='12px '+FONT;
    ctx.fillText('昨日≥3板当日断板 · 跟踪3日 · '+brk.length+' 只',PAD+110,y+18);
    const cols=Math.min(COLS,Math.max(1,brk.length));
    const cw=(IN-PAD/2-(cols-1)*CHIP_GAP)/cols;
    brk.forEach((x,j)=>{
      const col=j%cols, row=Math.floor(j/cols);
      const bx=PAD+PAD/2+col*(cw+CHIP_GAP), by=y+38+row*(CHIP_H+CHIP_GAP);
      ctx.fillStyle='#fff7f7'; ewRoundRect(ctx,bx,by,cw,CHIP_H,8); ctx.fill();
      ctx.strokeStyle='#f0c8c8'; ctx.lineWidth=1; ctx.stroke();
      ctx.fillStyle='#c0392b'; ctx.fillRect(bx,by+7,3,CHIP_H-14);
      ctx.fillStyle='#1f2733'; ctx.font='bold 16px '+FONT; ctx.textBaseline='top';
      ctx.fillText(x.name||'',bx+12,by+6,Math.max(50,cw-90));
      ctx.fillStyle='#8a94a3'; ctx.font='12px '+FONT;
      ctx.fillText(x.code||'',bx+12,by+28);
      ctx.textAlign='right'; ctx.fillStyle='#c0392b'; ctx.font='11px '+FONT;
      const tag=(x.n===0?'断板日':'断板后'+(x.n+1)+'日');
      ctx.fillText((x.b||0)+'板→断 · '+tag,bx+cw-10,by+9);
      ctx.fillStyle='#7a8492'; ctx.font='11px '+FONT;
      const pc=v=>v==null?'—':((v>0?'+':'')+Number(v).toFixed(2)+'%');
      ctx.fillText('当'+pc(x.chg)+' 累'+pc(x.cum),bx+cw-10,by+29);
      ctx.textAlign='left';
    });
    y+=38+Math.ceil(brk.length/cols)*(CHIP_H+CHIP_GAP)+12+ROW_GAP;
  }
  ctx.fillStyle='#8a94a3'; ctx.font='12px '+FONT; ctx.textBaseline='top';
  ctx.fillText('梯队＝当日涨停池按板位分组（龙头/助攻/跟风）· 名称下方为个股代码 · 断板行为昨日≥3板当日断板',PAD,y-2);
  ctx.fillText('生成时间：'+new Date().toLocaleString('zh-CN')+' · 数据来源：本地复盘',PAD,y+20);
  try{
    canvas.toBlob(blob=>{
      if(!blob){ toast('导出失败：图片生成异常'); return; }
      const url=URL.createObjectURL(blob);
      const a=document.createElement('a'); a.href=url;
      a.download=nm+'_当日梯队_'+d+'.png';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(()=>URL.revokeObjectURL(url),1500);
      toast('已导出「'+nm+'」当日梯队图片');
    },'image/png');
  }catch(e){ toast('导出失败：'+e.message); }
}

/* ================= v148：题材实况——题材当日涨停股分时图墙 =================
   需求：某题材当日涨停个股，按「连板高度降序、同高度涨停时间升序」排列，
        每只画一张迷你分时图（价格线 + 均价线），网格铺开成一堵「分时墙」。
   数据：腾讯 appstock/app/day/query 多日分时（每只一次，覆盖最近约5个交易日，含价+量）；
        本功能只对「最新交易日」开放（历史日分时不可得，给出明确提示）。
   渲染：canvas 轻量手绘（几十张小图用 canvas 比几十个 echarts 实例快几个数量级）。 */
const BW_LATEST = ()=> ((window.REVIEW||{}).dates||[]).slice().sort().slice(-1)[0] || '';

function bwParseHM(t){                       /* 'HHMM' → 分钟数（9:30=570） */
  const s=String(t||'').padStart(4,'0');
  return (+s.slice(0,2))*60 + (+s.slice(2,4));
}

/* 在 canvas 上画一张迷你分时：价格线（红涨绿跌按当日涨幅）+ 均价线 + 昨收基准零轴 */
function bwDrawSpark(cv, pts, prevClose){
  const dpr = window.devicePixelRatio || 1;
  const W = cv.clientWidth || 150, H = cv.clientHeight || 56;
  cv.width = Math.round(W*dpr); cv.height = Math.round(H*dpr);
  const g = cv.getContext('2d'); g.setTransform(dpr,0,0,dpr,0,0);
  g.clearRect(0,0,W,H);
  if(!pts || pts.length<2) return;
  const PAD_T=4, PAD_B=4, PAD_L=2, PAD_R=2;
  const iw=W-PAD_L-PAD_R, ih=H-PAD_T-PAD_B;
  // x 轴：上午 9:30-11:30、下午 13:00-15:00 各占一半宽度（午休不平移，直接接续）
  const X=t=>{ const m=bwParseHM(t); let frac;
    if(m<=690) frac=(m-570)/120*0.5;             // 上午 570~690 → 0~0.5
    else frac=0.5+Math.min(1,(m-780)/120)*0.5;   // 下午 780~900 → 0.5~1（11:30~13:00 归并到 0.5）
    return PAD_L + Math.max(0,Math.min(1,frac))*iw; };
  // 价格范围：以昨收为中心对称，保证 0 轴居中（分时惯例）
  const prices=pts.map(p=>p.price).filter(x=>x>0);
  let lo=Math.min(...prices), hi=Math.max(...prices);
  const base = prevClose>0?prevClose:(lo+hi)/2;
  const dev = Math.max(Math.abs(hi-base), Math.abs(lo-base), (hi-lo)*0.15, base*0.002);
  lo = base-dev; hi = base+dev;
  const Y=p=>PAD_T + (1-(p-lo)/(hi-lo))*ih;
  // 昨收零轴（虚线）
  if(prevClose>0){
    g.strokeStyle='rgba(150,162,180,.35)'; g.setLineDash([2,2]); g.lineWidth=1;
    g.beginPath(); g.moveTo(PAD_L,Y(base)); g.lineTo(W-PAD_R,Y(base)); g.stroke();
    g.setLineDash([]);
  }
  // 均价线（先画，压在下层）
  let cv2=0, ca=0; const avgs=pts.map(p=>{ const v=+p.vol||0; cv2+=v; ca+=p.price*v; return cv2>0?ca/cv2:p.price; });
  g.strokeStyle='rgba(240,185,11,.85)'; g.lineWidth=1; g.beginPath();
  pts.forEach((p,i)=>{ const x=X(p.t), y=Y(avgs[i]); i?g.lineTo(x,y):g.moveTo(x,y); }); g.stroke();
  // 价格线：按「末价 vs 昨收」上色（A股红涨绿跌）
  const last=pts[pts.length-1].price;
  const up = prevClose>0 ? last>=prevClose : true;
  const col = up ? '#f5455c' : '#2ebd85';
  g.strokeStyle=col; g.lineWidth=1.4; g.lineJoin='round'; g.beginPath();
  pts.forEach((p,i)=>{ const x=X(p.t), y=Y(p.price); i?g.lineTo(x,y):g.moveTo(x,y); }); g.stroke();
  // 末端高亮圆点
  g.fillStyle=col; g.beginPath();
  g.arc(X(pts[pts.length-1].t), Y(last), 2.2, 0, Math.PI*2); g.fill();
}

/* 取一只股票在指定日期的分时点 + 昨收。
   v150：三级兜底——① 腾讯多日分时（近约5日，分钟级最准）→ ② 东财5分钟K线
   （近约30日，覆盖历史）→ 都拿不到返回 null。用户端东财若被网络拦截会自动跳过，
   不会抛错；这样「题材实况」能覆盖最近约30个交易日，更早才提示无分时。 */
async function bwFetchMinute(code, date){
  // ① 腾讯多日分时（约5日）：days[i] 命中 date → pts；前一交易日末点 = 昨收
  try{
    const days = await thsDayMinute(code, 8000);
    if(days && days.length){
      const hit = days.find(x=>String(x.date)===String(date));
      if(hit && hit.pts && hit.pts.length){
        // 腾讯多日分时数组是【降序】（最新在前），「前一交易日」= 日期小于 date 的最大者，
        // 不能简单取 days[i-1]（那是更晚的一天，会把明日盘中价误当昨收 → 涨幅算错）。
        let prevDay = null;
        for(const x of days){
          if(String(x.date) < String(date) && x.pts && x.pts.length){
            if(!prevDay || String(x.date) > String(prevDay.date)) prevDay = x;
          }
        }
        const pc = prevDay ? prevDay.pts[prevDay.pts.length-1].price : null;
        // 只保留标准连续竞价 9:30–15:00（过滤盘后固定价格点，避免尾端拉伸）
        const pts = hit.pts.filter(x=>{ const m=bwParseHM(x.t); return m>=570 && m<=900; });
        return {pts:(pts.length?pts:hit.pts), prevClose:pc, src:'腾讯分时'};
      }
    }
  }catch(e){}
  // ② 东财5分钟K线（约30日）：整段一次请求，按 date 取当日、按日期取前一交易日末价
  try{
    const days = await emMinuteK(code, 5, 8000);
    if(days && days.length){
      const idx = days.findIndex(x=>String(x.date)===String(date));
      if(idx>=0){
        const hit = days[idx];
        // emMinuteK 返回按日期【升序】（见其 Object.keys(days).sort()），故前一交易日 = idx-1
        const prev = idx-1>=0 ? days[idx-1] : null;
        const pc = prev && prev.pts && prev.pts.length ? prev.pts[prev.pts.length-1].price : null;
        const pts = (hit.pts||[]).filter(x=>{ const m=bwParseHM(x.t); return m>=570 && m<=900; });
        if(pts.length) return {pts:pts, prevClose:pc, src:'东财5分钟'};
      }
    }
  }catch(e){}
  return null;
}

/* 打开「题材实况」浮层：nm=题材，d=日期，stocks=当日该题材涨停股清单
   v150：覆盖最近约30个交易日（腾讯近5日 + 东财5分钟K线近30日滚动，无需本地存储） */
async function openBoardLive(nm, d, stocks, ev){
  const pop = document.getElementById('bwpop');
  if(!pop) return;
  const dates = ((window.REVIEW||{}).dates||[]).slice().sort();
  const latest = dates.slice(-1)[0] || '';
  const dIdx = dates.indexOf(d);
  // 最近约30个交易日可看分时；更早日期数据源（腾讯5日/东财30日）都够不到
  const inRange = dIdx>=0 && dIdx >= dates.length-30;
  // 头部（v154：关闭按钮改为醒目样式，用户反馈原 ✕ 太不明显）
  const head = '<button class="bw-close" type="button">✕ 关闭</button>'+
    '<div class="bw-hd"><h4>'+fmtDate(d)+' · '+nm+' · 题材实况 '+
    '<span style="font-size:11px;color:var(--dim);font-weight:400">'+
    '按连板高度降序 · 同高度涨停时间升序 · 迷你分时（价格线/均价线/昨收）</span></h4></div>';
  const place=(hh)=>{
    pop.style.display='block';
    const W=window.innerWidth,H=window.innerHeight;
    pop.style.left=Math.max(8,Math.min((W-pop.offsetWidth)/2,W-pop.offsetWidth-8))+'px';
    pop.style.top =Math.max(8,Math.min((H-pop.offsetHeight)/2,H-pop.offsetHeight-8))+'px';
    const x=pop.querySelector('.bw-close'); if(x) x.onclick=()=>{ pop.style.display='none'; };
    return hh;
  };
  if(!inRange){
    pop.innerHTML = head+'<div class="bw-empty">题材实况的分时数据只覆盖<strong>最近约 30 个交易日</strong>（腾讯分时近5日 + 东财5分钟K线近30日，均随日期滚动，无需存储）。<br>'+
      '当前查看的 <b>'+fmtDate(d)+'</b> 超出该范围，无分时数据。<br>'+
      '<span style="color:var(--dim2);font-size:11px">最近可看区间：'+fmtDate(dates[Math.max(0,dates.length-30)])+' ~ '+fmtDate(latest)+'。更早日期请用「⬇ 导出梯队」看梯队结构。</span></div>';
    place();
    return;
  }
  // 排序：连板高度降序、同高度涨停时间升序、再按代码
  let arr = (stocks||[]).slice();
  if(!arr.length){
    pop.innerHTML = head+'<div class="bw-empty">该题材当日无涨停个股。</div>'; place(); return;
  }
  arr.forEach(s=>{ s._b=s.boards||1; s._t=s.t||s.time||''; });
  arr.sort((a,b)=> (b._b-a._b) || (String(a._t||'99:99').localeCompare(String(b._t||'99:99'))) || String(a.code).localeCompare(String(b.code)));
  // 分组：按板数分段（降序），组内已是时间升序
  const by={}; arr.forEach(s=>{ (by[s._b]||(by[s._b]=[])).push(s); });
  const bds=Object.keys(by).map(Number).sort((a,b)=>b-a);
  const maxB = bds[0];
  // 骨架
  let grid='';
  bds.forEach(bd=>{
    const role = (bd===maxB)?'龙头':(bd>=2?'助攻':'跟风');
    grid += '<div class="bw-row"><span class="bw-bd">'+bd+'板<em class="'+(bd===maxB?'lead':'')+'">'+role+'</em></span><div class="bw-grid">';
    by[bd].forEach(s=>{
      const tm = s._t||'';
      const late = tm && tm>='14:00';
      grid += '<div class="bw-c'+(bd===maxB?' lead':'')+'" data-c="'+s.code+'" data-n="'+s.name+'" data-d="'+d+'" '+
        'title="'+s.name+' · '+bd+'板 · 涨停 '+(tm||'—')+' ｜ 点看日K">'+
        '<div class="bw-top"><span class="bw-nm">'+leadName(s.name, s.code, d)+'</span>'+
        '<span class="bw-tm'+(late?' late':'')+'">'+(tm||'—')+'</span></div>'+
        '<canvas class="bw-cv"></canvas>'+
        '<div class="bw-foot"><span class="bw-chg" style="color:var(--dim2)">加载中…</span>'+
        shapeTag(d, s.code, s.s)+'</div></div>';
    });
    grid += '</div></div>';
  });
  pop.innerHTML = head+
    '<div class="bw-note">共 <b style="color:var(--text)">'+arr.length+'</b> 只 · 最高 <b style="color:var(--text)">'+maxB+
    '</b> 板 · '+bds.length+' 个板级 · 数据源：腾讯分时（近5日）/ 东财5分钟K线（近30日）· 只统计当日收盘涨停</div>'+
    grid;
  place();
  // 点个股看日K
  pop.querySelectorAll('.bw-c').forEach(el=>{
    el.onclick=e2=>{ e2.stopPropagation(); if(el.dataset.c) showK(el.dataset.c, el.dataset.n, e2, el.dataset.d); };
  });
  // 并发取分时（限流 6 并发），逐张回填
  const cards=[...pop.querySelectorAll('.bw-c')];
  const prevCloseMap = {};
  // 昨收：从当日日K的前一根收盘近似——前端主包 K 线只有尾部，这里改用分时首价兜底；
  // 更准的昨收由分时「当日第一分钟 vs 前日末点」自然体现，故直接用分时数据画即可。
  let qi=0;
  const CONC=6;
  async function worker(){
    while(qi<cards.length){
      const idx=qi++; const el=cards[idx];
      const code=el.dataset.c; const cv=el.querySelector('.bw-cv'); const chg=el.querySelector('.bw-chg');
      let got=null;
      try{ got = await bwFetchMinute(code, d); }catch(e){}
      if(got && got.pts && got.pts.length){
        const pts=got.pts;
        const first=pts[0].price, last=pts[pts.length-1].price;
        const pc = (got.prevClose>0)? got.prevClose : first;  // 昨收兜底：首分钟
        bwDrawSpark(cv, pts, pc);
        const pct= pc>0? (last/pc-1)*100 : 0;
        chg.textContent=(pct>0?'+':'')+pct.toFixed(2)+'%';
        chg.style.color = pct>0? 'var(--up)' : (pct<0? 'var(--down)':'var(--dim)');
      }else{
        chg.textContent='无分时'; chg.style.color='var(--dim2)';
        // 空图占位
        const g=cv.getContext('2d'); cv.width=cv.clientWidth||150; cv.height=56;
        g.clearRect(0,0,cv.width,cv.height);
      }
    }
  }
  await Promise.all(Array.from({length:Math.min(CONC,cards.length)},worker));
}

/* v152：题材炒作图标题栏「📈 题材实况」入口——弹出当日题材选择器，点题材直接看分时墙。
   日期取题材炒作模块当前选中日（MOD_DATE['theme']），无则最新交易日。 */
function openBwSelector(ev){
  const sel=document.getElementById('bwsel'); if(!sel) return;
  const R=window.REVIEW||{};
  const dates=(R.dates||[]).slice().sort();
  const latest=dates.slice(-1)[0]||'';
  const d=(typeof MOD_DATE!=='undefined' && MOD_DATE['theme']) || latest;
  const LF=(R.ladderFull||{})[d]||{};
  const head='<button class="bw-close" type="button">✕ 关闭</button><h4>'+fmtDate(d)+' · 题材实况</h4>'+
    '<div class="bwsel-hint">选当日题材 → 按连板高度降序 · 同高度涨停时间升序，看该题材涨停股分时图（最近约30个交易日）</div>';
  const names=Object.keys(LF).filter(nm=>(LF[nm]||[]).length)
    .sort((a,b)=> (LF[b].length-LF[a].length) || a.localeCompare(b));
  if(!names.length){
    sel.innerHTML=head+'<div class="bwsel-empty">'+fmtDate(d)+' 当日无可看梯队的题材。<br>'+
      '<span style="font-size:10px">可切到有连板的交易日再看。</span></div>';
  }else{
    sel.innerHTML=head+'<div class="bwsel-g">'+names.map(nm=>{
      const arr=LF[nm]||[];
      const maxB=Math.max.apply(null,arr.map(s=>s.boards||1));
      return '<div class="bwsel-it" data-nm="'+nm+'" data-d="'+d+'">'+
        '<div class="nm">'+nm+'</div><div class="meta">最高 <b>'+maxB+'</b> 板 · '+arr.length+' 只涨停</div></div>';
    }).join('')+'</div>';
  }
  sel.style.display='block';
  const W=innerWidth,H=innerHeight;
  sel.style.left=Math.max(8,Math.min((W-sel.offsetWidth)/2,W-sel.offsetWidth-8))+'px';
  sel.style.top=Math.max(8,Math.min((H-sel.offsetHeight)/2,H-sel.offsetHeight-8))+'px';
  const x=sel.querySelector('.bw-close'); if(x) x.onclick=()=>{sel.style.display='none';};
  sel.querySelectorAll('.bwsel-it').forEach(el=>{
    el.onclick=e2=>{
      e2.stopPropagation(); sel.style.display='none';
      const nm=el.dataset.nm, dd=el.dataset.d;
      const stocks=(LF[nm]||[]);
      openBoardLive(nm, dd, stocks, e2);
    };
  });
}
/* 绑定顶部按钮（DOMContentLoaded 后，按钮由静态骨架渲染，通常已存在） */
(function bindBwTop(){
  function go(){
    const b=document.getElementById('bw-top-open');
    if(b && !b._bwBound){ b._bwBound=true; b.onclick=e=>{e.stopPropagation(); openBwSelector(e);}; }
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',go); else go();
})();

/* ---- 题材连续炒作线路图弹窗：从最近一次出现往前，逐日显示（当日达标题材才入链） ---- */
function openThPop(nm, ev, fromD){
  const R = window.REVIEW, TD = R.themeDetail;
  const all = R.themeDates.slice().sort();
  const idx = {}; all.forEach((d,i)=>idx[d]=i);
  const get = d=>(TD[d]||[]).find(x=>tName(x.name)===nm)||null;
  const occ = all.filter(d=>get(d));
  if(!occ.length) return;
  const pop = document.getElementById('thpop');
  // 从 fromD（默认最新出现日）往前，列出全部入链日。
  // themeDetail 在后端已按「板块有 ≥3 板个股且不止一只涨停股」过滤，
  // 这里不能再按家数二次剔除（否则最新日的题材卡点了却看不到当天）。
  let start = occ.length-1;
  if(fromD){
    const fi = occ.indexOf(fromD);
    if(fi >= 0) start = fi;
  }
  const chain = [];
  for(let k=start; k>=0; k--){
    const d = occ[k], b = get(d);
    chain.push({d:d, b:b});
  }
  const stages = TStages()[nm]||{};
  // 「炒了多少次」完整统计：全期入链次数、本次展示次数、首炒/最近日期、四阶段分布。
  // 旧版把次数挤在 h4 标题里（且只算点击日往前的次数），窄屏/长题材名时显示不全。
  const cnt = {'启动':0,'加强':0,'转弱':0,'反复':0};
  chain.forEach(c=>{ const s=stages[c.d]; if(s in cnt) cnt[s] += 1; });
  const sw = Object.keys(cnt).map(k=>
    '<span class="sw"><i style="background:'+STAGE4_COL[k]+'"></i>'+k+
    ' <b>'+cnt[k]+'</b></span>').join('');
  const stat = '<div class="tstat">'+
    '<span>全期炒作 <b class="big">'+occ.length+'</b> 次</span>'+
    '<span>本次展示 <b>'+chain.length+'</b> 次</span>'+
    '<span>首炒 <b>'+fmtDate(occ[0])+'</b></span>'+
    '<span>最近 <b>'+fmtDate(occ[occ.length-1])+'</b></span>'+
    '<span class="row2">阶段分布：'+sw+'</span>'+
    '<span class="note">每次入链 = 当日板块有 ≥3 板个股且不止一只涨停股；'+
      '本次展示自 '+fmtDate(chain.length?chain[0].d:occ[0])+' 往前回溯</span>'+
    '</div>';
  /* v70：改为「连板梯队」格式——每天一列（左→右按时间升序），列内按板位分行，
     个股带首封时间与涨停形态；整块可左右拖动横向查看。 */
  const LF = (R.ladderFull||{});
  const colsArr = chain.slice().reverse();
  // v88：数据源改用 ladderFull 完整涨停清单（100% 命中线路图题材，含形态 s/首封 t），
  // 并把每只涨停个股的涨停形态按六色徽标标记；早年日K缺失算不出形态的显示「?」占位。
  let missShape = 0, fullStk = 0, slimStk = 0;
  const cols = colsArr.map((c, ci)=>{
    const b = c.b;
    const full = LF[c.d] && LF[c.d][nm];       // 完整清单（所有涨停个股）
    const stocks = (full && full.length ? full : (b.stocks||[])).slice();
    if(full && full.length) fullStk += full.length; else slimStk += (b.stocks||[]).length;
    const byB = {};
    stocks.forEach(s=>{ const bd = s.boards||1; (byB[bd] || (byB[bd]=[])).push(s); });
    const boards = Object.keys(byB).map(Number).sort((a,b)=>b-a);
    const st = stages[c.d]||'';
    const lv = boards.map(bd=>'<div class="thlv"><span class="lbd">'+bd+'板</span><span class="stks">'+
      byB[bd].sort((a,b)=> String(sealOf(a)||'99').localeCompare(String(sealOf(b)||'99')))
        .map(s=>{
          const seal = sealOf(s), sp = s.s || '';
          if(!sp) missShape++;
          const tip = s.name+'：'+bd+'板 · 首封 '+(seal||'—')+
            ' · 涨停形态 '+(sp||'无日K数据')+
            '（'+fmtDate(c.d)+'）｜点看日K';
          return '<span class="thstk" data-c="'+s.code+'" data-n="'+s.name+'" data-d="'+c.d+'" '+
            'title="'+tip+'">'+leadName(s.name, s.code, c.d)+
            (seal? '<span class="tt">'+seal+'</span>':'')+
            (sp? '<em class="sp '+shapeCls(sp)+'">'+sp+'</em>'
               : '<em class="sp sp-na" title="早年日K缺失，无法判定形态">?</em>')+'</span>';
        }).join('')+
      '</span></div>').join('');
    return '<div class="thcol'+(ci===colsArr.length-1? ' newest':'')+'">'+
      '<div class="thcol-hd"><span>'+fmtDate(c.d)+' · '+b.count+'只</span>'+
      (st? '<span class="stg4" style="color:'+STAGE4_COL[st]+'">'+st+'</span>':'')+'</div>'+
      (lv || '<div style="color:'+C.dim2+';font-size:10px">当日无梯队个股</div>')+'</div>';
  }).join('');
  const HO=(window.REVIEW.handover||{}).theme||{};
  const hoBtn = HO[nm] && HO[nm].length
    ? '<button class="hd-open" data-kind="theme" data-th="'+nm+'" title="新旧龙头交接：最近断板龙头 vs 最新龙头 K线叠加">🔀 新旧交接</button>' : '';
  const legend = ['一字','地天','赚钱','普通','长腿','低开'].map(s=>
    '<span class="sp-legend"><em class="sp '+shapeCls(s)+(s==='一字'?' sp-yz-star':'')+'">'+shapeName(s)+'</em></span>').join('');
  const covNote = missShape
    ? ' · <span style="color:#ffb38a">'+missShape+' 只早年日K缺失标「?」</span>' : '';
  pop.innerHTML = '<span class="popx">✕</span><h4>'+nm+' · 连续炒作线路图'+hoBtn+'</h4>'+
    stat +
    '<div class="thscroll" id="thscroll">'+
    (cols || '<div style="color:'+C.dim+'">该题材近期无入链记录</div>')+'</div>'+
    '<div class="seal-note">每日一列（左→右按时间升序）· 列内按板位分行（板位从高到低）· '+
    '每只涨停个股后为<strong style="color:#ffd24a">首次封板时间</strong> + '+
    '<strong style="color:#ffd24a">涨停形态</strong>：'+legend+' · '+
    '按住图内左右拖动查看更早炒作 · 点个股看日K'+covNote+'</div>';
  pop.style.display = 'block';
  const hob=pop.querySelector('.hd-open');
  if(hob) hob.onclick=e=>{ e.stopPropagation(); openHandover('theme',nm,e,fromD||chain[0]&&chain[0].d); };
  // 定位到点击处（防裁切）
  const W = window.innerWidth, H = window.innerHeight;
  let x = Math.min((ev&&ev.clientX||W/2)+14, W-pop.offsetWidth-8);
  let y = Math.min((ev&&ev.clientY||H/2)-40, H-pop.offsetHeight-8);
  pop.style.left = Math.max(8,x)+'px'; pop.style.top = Math.max(8,y)+'px';
  pop.querySelector('.popx').onclick = ()=>{ pop.style.display='none'; };
  // v70：横向拖动（左右拉看更早的炒作）
  const sc = pop.querySelector('#thscroll');
  if(sc){
    let dg = null;
    sc.addEventListener('mousedown', e=>{
      if(e.target.closest('.thstk')) return;         // 点个股不触发拖动
      dg = {x:e.clientX, l:sc.scrollLeft}; sc.classList.add('dragging'); e.preventDefault();
    });
    sc.addEventListener('mousemove', e=>{ if(dg) sc.scrollLeft = dg.l - (e.clientX - dg.x); });
    const stop = ()=>{ dg = null; sc.classList.remove('dragging'); };
    sc.addEventListener('mouseleave', stop);
    window.addEventListener('mouseup', stop);
    sc.scrollLeft = sc.scrollWidth;                  // 默认停在最新（最右）
  }
  // 个股点击 → 日K
  pop.querySelectorAll('.thstk').forEach(el=>{
    el.onclick = e=>{
      e.stopPropagation();
      showK(el.dataset.c, el.dataset.n, e, el.dataset.d);
    };
  });
}

/* ================= v56 新旧龙头交接叠加图 =================
   kind='theme'(题材板块龙头) / 'space'(全市场空间龙头)。
   按交接日对齐各龙头日K，以窗口首日收盘归一化成涨幅%后叠加：
   默认蜡烛K线(开/高/低/收全归一)，可切折线(仅收盘)；每只个股唯一颜色+末端标注+可点图例看日K。 */
let HD_STATE = null, HD_CHART = null;
// 新旧各自独立调色板，按组内序号取色（同组不重色），用于小图标题个股名标识
const HD_COLORS_NEW = ['#f5455c','#f0b90b','#ff8c42','#ff5fa2','#e04343','#ffa726','#f76b8a','#ffcf5c'];
const HD_COLORS_OLD = ['#5a9fe0','#7a6fa8','#4fb3a6','#c9a24a','#8a7ad0','#4aa08a','#6a8fd0','#b08a5a'];
async function openHandover(kind, themeName, ev, anchorDate){
  const R=window.REVIEW, HO=R.handover||{};
  let evs = kind==='theme' ? ((HO.theme||{})[themeName]||[]) : (HO.space||[]);
  if(!evs.length){ toast('「'+(themeName||'全市场')+'」暂无新旧龙头交接记录'); return; }
  // 定位到 <= 锚点日的最近一次交接；无锚点则最新
  let cur = evs.length-1;
  if(anchorDate){
    for(let i=evs.length-1;i>=0;i--){ if(evs[i].date<=anchorDate){ cur=i; break; } }
  }
  HD_STATE = {kind, themeName, evs, cur};
  const pop=document.getElementById('hdpop');
  pop.style.display='flex';
  // 定位（点击处附近 / 屏幕中央）
  const W=window.innerWidth,H=window.innerHeight;
  let x=Math.min((ev&&ev.clientX||W/2)-300, W-pop.offsetWidth-8);
  let y=Math.min((ev&&ev.clientY||H/2)-120, H-pop.offsetHeight-8);
  pop.style.left=Math.max(8,x)+'px'; pop.style.top=Math.max(8,y)+'px';
  document.getElementById('hdpop-x').onclick=()=>{ pop.style.display='none'; };
  document.getElementById('hd-prev').onclick=()=>{ if(HD_STATE.cur>0){HD_STATE.cur--;renderHandover();} };
  document.getElementById('hd-next').onclick=()=>{ if(HD_STATE.cur<HD_STATE.evs.length-1){HD_STATE.cur++;renderHandover();} };
  hdBuildYmd();
  // 标题拖动（就地实现，避免依赖）
  const hd=document.getElementById('hdpop-t');
  if(!hd.__drag){ hd.__drag=1;
    let ds=null;
    hd.addEventListener('mousedown',e=>{ ds={x:e.clientX,y:e.clientY,l:pop.offsetLeft,t:pop.offsetTop}; });
    window.addEventListener('mousemove',e=>{ if(!ds)return;
      pop.style.left=Math.max(0,ds.l+e.clientX-ds.x)+'px';
      pop.style.top=Math.max(0,ds.t+e.clientY-ds.y)+'px'; });
    window.addEventListener('mouseup',()=>{ ds=null; });
  }
  renderHandover();
}
/* v58：交接弹窗「年 / 月 / 日」三段选择 → 跳转对应日期的交接情况。
   跳转规则：优先精确命中该日；否则取 < 该日的最近一次交接；再无则取 > 该日的最近一次。 */
function hdBuildYmd(){
  const host=document.getElementById('hd-ymd');
  if(!host || !HD_STATE) return;
  const ds=(window.REVIEW.dates||[]).slice().sort();
  const years=[...new Set(ds.map(x=>x.slice(0,4)))].sort();
  const cur=HD_STATE.evs[HD_STATE.cur] ? HD_STATE.evs[HD_STATE.cur].date : ds[ds.length-1];
  host.innerHTML='跳转 <select class="hy" title="年">'+years.map(v=>'<option value="'+v+'"'+
    (cur.slice(0,4)===v?' selected':'')+'>'+v+'</option>').join('')+'</select>'+
    '<select class="hm" title="月"></select><select class="hd" title="日"></select>'+
    '<button>跳转</button>';
  const y=host.querySelector('.hy'), m=host.querySelector('.hm'), d=host.querySelector('.hd');
  const fillM=keep=>{
    const ms=[...new Set(ds.filter(x=>x.startsWith(y.value)).map(x=>x.slice(4,6)))].sort();
    m.innerHTML=ms.map(v=>'<option value="'+v+'"'+(keep===v?' selected':'')+'>'+(+v)+'月</option>').join('');
    fillD();
  };
  const fillD=keep=>{
    const list=ds.filter(x=>x.startsWith(y.value+m.value));
    d.innerHTML=list.map(v=>'<option value="'+v+'"'+(keep===v?' selected':'')+'>'+(+v.slice(6))+'日</option>').join('');
  };
  y.onchange=()=>fillM(); m.onchange=()=>fillD();
  fillM(cur.slice(4,6)); fillD(cur);
  host.querySelector('button').onclick=()=>{
    const v=d.value;
    if(!v) return;
    const evs=HD_STATE.evs;
    let idx=-1;
    for(let i=0;i<evs.length;i++){ if(evs[i].date===v){ idx=i; break; } }
    if(idx<0){ for(let i=0;i<evs.length;i++){ if(evs[i].date<v && (idx<0||evs[i].date>evs[idx].date)) idx=i; } }
    if(idx<0){ idx=0; for(let i=1;i<evs.length;i++){ if(evs[i].date<evs[idx].date) idx=i; } }
    HD_STATE.cur=idx; renderHandover();
  };
}
async function renderHandover(){
  if(!HD_STATE) return;
  const S=HD_STATE, e=S.evs[S.cur], R=window.REVIEW;
  const dates=R.dates||[];
  const title=document.getElementById('hdpop-t');
  title.innerHTML=(S.kind==='theme'? '【'+S.themeName+'】板块龙头交接' : '全市场空间龙头交接')+
    ' · 交接日 '+fmtDate(e.date)+' <small>上=新龙头 · 下=旧龙头 · 真实价格日K · 时间对齐</small>';
  document.getElementById('hd-idx').textContent='第 '+(S.cur+1)+' / '+S.evs.length+' 次（'+fmtDate(e.date)+'）';
  document.getElementById('hdpop-lg').innerHTML='';
  document.getElementById('hdpop-note').textContent='加载龙头日K…';
  const di=dates.indexOf(e.date);
  const PRE=8, POST=6;
  const lo=Math.max(0,di-PRE), hi=Math.min(dates.length-1,di+POST);
  const winDates=dates.slice(lo,hi+1);
  const HI=di-lo;                       // 交接日在窗口内的索引
  const news=e.new||[], olds=e.old||[];
  // 异步取每只龙头完整日K（新旧各按组内序号取唯一标识色）
  const fetched=[];
  await Promise.all([
    ...news.map((x,gi)=>({x,gi,grp:'new'})),
    ...olds.map((x,gi)=>({x,gi,grp:'old'}))
  ].map(async o=>{
    let bars=[];
    try{ bars=await stockKBars(o.x.code); }catch(err){ bars=[]; }   // 取全量最新日K，覆盖交接日之后窗口
    // v58：实时口径下合并最新日K（补交接窗口右端的当日实时 bar）
    if(LIVE_K){
      try{ const lb=await liveK(o.x.code); if(lb&&lb.length){
        const mm={}; (bars||[]).forEach(b=>mm[b[0]]=b); lb.forEach(b=>mm[b[0]]=b);
        bars=Object.keys(mm).sort().map(k=>mm[k]); } }catch(err){}
    }
    const bmap={}; (bars||[]).forEach(b=>{ if(b&&b[0]) bmap[b[0]]=b; });
    o.bmap=bmap;
    fetched.push(o);
  }));
  // v58：剔除「幽灵列」——窗口内某交易日所有龙头都无K线（日历错日/全市场停牌）
  // 且又不是交接日本身 → 该列不展示，避免整列空白导致「K线显示不全」的观感
  const keepIdx=[];
  winDates.forEach((wd,wi)=>{
    if(wd===e.date || fetched.some(o=>o.bmap[wd])) keepIdx.push(wi);
  });
  if(!keepIdx.includes(HI)) keepIdx.push(HI);
  keepIdx.sort((a,b)=>a-b);
  const winDates2=keepIdx.map(wi=>winDates[wi]);
  const HI2=keepIdx.indexOf(HI);                     // 交接日在过滤后窗口内的索引
  // 上排新龙头、下排旧龙头（保持原顺序；无日K的跳过）
  const ordered=[...news.map(x=>fetched.find(o=>o.x===x)).filter(Boolean),
                 ...olds.map(x=>fetched.find(o=>o.x===x)).filter(Boolean)];
  const nG=ordered.length;
  ordered.forEach(o=>{
    o.row=keepIdx.map(wi=>{ const wd=winDates[wi], b=o.bmap[wd];
      return b&&b[2] ? [b[1],b[2],b[3],b[4]] : ['-','-','-','-']; });
  });
  const c=document.getElementById('hdpop-c');
  if(!HD_CHART) HD_CHART=echarts.init(c,null,{renderer:'canvas'});
  HD_CHART.clear();
  // 清掉旧的自定义标题层
  c.querySelectorAll('.hdhead').forEach(el=>el.remove());
  if(!nG){
    document.getElementById('hdpop-note').textContent='该次交接的龙头日K数据不可用（历史K线源缺失）';
    return;
  }
  const GH=128, TOPPAD=18, AXH=24;      // 每小图高 / 标题条高 / 底部日期轴高
  c.style.height=(nG*GH+AXH)+'px';
  HD_CHART.resize();
  const grids=[],xAxes=[],yAxes=[],series=[];
  ordered.forEach((o,i)=>{
    const last=i===nG-1;
    const pal=o.grp==='new'?HD_COLORS_NEW:HD_COLORS_OLD;
    const col=pal[o.gi%pal.length];
    o.col=col;
    grids.push({left:64,right:16,top:i*GH+TOPPAD,height:GH-TOPPAD-6});
    xAxes.push({type:'category',gridIndex:i,data:winDates2,boundaryGap:true,
      axisLabel:{show:last,color:'#9aa7bd',fontSize:9.5,formatter:v=>v.slice(4,6)+'-'+v.slice(6)},
      axisLine:{lineStyle:{color:'#2b3a56'}},axisTick:{show:false}});
    yAxes.push({type:'value',gridIndex:i,scale:true,
      axisLabel:{color:'#9aa7bd',fontSize:9,formatter:v=>v>=10000?(v/10000).toFixed(1)+'万':(v>=1000?(v/1000).toFixed(1)+'k':v)},
      splitLine:{lineStyle:{color:'#1c2436'}},axisLine:{show:false}});
    const ser={name:o.x.name,type:'candlestick',data:o.row,barMaxWidth:9,
      xAxisIndex:i,yAxisIndex:i,               // v57修复：绑定各自网格（否则全部画进第0格）
      itemStyle:{color:'#f5455c',color0:'#2ebd85',borderColor:'#f5455c',borderColor0:'#2ebd85'},
      markLine:{silent:true,symbol:'none',animation:false,
        data:[{xAxis:HI2}],lineStyle:{color:'#f0b90b',type:'dashed',width:1.2},
        label:{show:i===0,formatter:'交接日',color:'#f0b90b',fontSize:9.5,position:'insideEndTop'}}};
    series.push(ser);
    // 每小图上方的个股标题层（HTML，点击弹完整日K）
    const hd=document.createElement('div');
    hd.className='hdhead';
    hd.style.top=(i*GH+2)+'px';
    hd.style.width='calc(100% - 84px)';
    hd.title='点看 '+o.x.name+' 完整日K';
    hd.innerHTML='<i class="sw" style="width:9px;height:9px;border-radius:2px;display:inline-block;background:'+col+'"></i>'+
      (o.grp==='new'?'🆕':'🔻')+'<b style="color:'+col+'">'+o.x.name+'</b>'+
      '<span class="bd">'+o.x.boards+'板</span>'+shapeTag(o.x.date||e.date, o.x.code)+
      (o.grp==='old'&&o.x.lastDate? '<span class="brk">'+fmtDate(o.x.lastDate)+'断板</span>':'')+
      '<span class="brk">'+(o.x.date?' '+fmtDate(o.x.date):'')+'</span>';
    hd.onclick=()=>showK(o.x.code,o.x.name,null,o.grp==='old'?(o.x.lastDate||e.date):e.date);
    c.appendChild(hd);
  });
  HD_CHART.setOption({
    animation:false,
    axisPointer:{link:[{xAxisIndex:'all'}]},          // 上下时间轴联动十字线
    tooltip:{trigger:'axis',confine:true,formatter:ps=>{
      if(!ps||!ps.length) return '';
      const p=ps.find(z=>z.seriesType==='candlestick'); if(!p) return '';
      const o=ordered[p.seriesIndex]; if(!o) return '';
      const j=p.dataIndex, wd=winDates2[j];
      const d=p.data&&p.data.length? p.data : null;   // [idx,开,收,低,高]
      if(!d||d[1]==='-'||d[1]==null) return fmtDate(wd)+'（'+o.x.name+'）<br/>当日无K线数据';
      const wdIdx=dates.indexOf(wd);
      const prev=wdIdx>0? (o.bmap[dates[wdIdx-1]]||[])[2] : null;
      const chg=prev? (d[2]/prev-1)*100 : null;
      return '<b>'+o.x.name+'</b> '+fmtDate(wd)+'<br/>'+
        '开 '+d[1]+'　收 <b style="color:'+(d[2]>=d[1]?'#f5455c':'#2ebd85')+'">'+d[2]+'</b><br/>'+
        '低 '+d[3]+'　高 '+d[4]+
        (chg!=null? '<br/>涨跌 <b style="color:'+(chg>=0?'#f5455c':'#2ebd85')+'">'+(chg>=0?'+':'')+chg.toFixed(2)+'%</b>':'');
    }},
    legend:{show:false},
    grid:grids,
    xAxis:xAxes,
    yAxis:yAxes,
    series:series
  },true);
  // 底部说明 + 新旧龙头名（可点弹完整日K）
  document.getElementById('hdpop-lg').innerHTML=
    '<span class="hd-grp"><b>🆕 新龙头(上位)：</b>'+
    (news.length?news.map((x,gi)=>'<a data-c="'+x.code+'" data-n="'+x.name+'" data-d="'+e.date+
      '" style="color:'+(HD_COLORS_NEW[gi%HD_COLORS_NEW.length])+'">'+leadName(x.name, x.code, x.date||e.date)+' '+x.boards+'板'+shapeTag(x.date||e.date, x.code)+'</a>').join('、'):'—')+
    '　｜　<b>🔻 旧龙头(断板)：</b>'+
    (olds.length?olds.map((x,gi)=>'<a data-c="'+x.code+'" data-n="'+x.name+'" data-d="'+(x.lastDate||e.date)+
      '" style="color:'+(HD_COLORS_OLD[gi%HD_COLORS_OLD.length])+'">'+leadName(x.name, x.code, x.lastDate||e.date)+' '+x.boards+'板'+shapeTag(x.date||e.date, x.code)+'</a>').join('、'):'—')+
    '</span>';
  document.querySelectorAll('#hdpop-lg a[data-c]').forEach(a=>{
    a.onclick=()=>showK(a.dataset.c,a.dataset.n,null,a.dataset.d);
  });
  document.getElementById('hdpop-note').textContent='横轴=真实交易日（底部），上下小图时间对齐；'+
    '黄虚线=交接日 '+fmtDate(e.date)+'；K线为真实价格（红涨绿跌）；窗口 前'+PRE+'/后'+POST+' 交易日；点个股名看完整日K';
}
/* 日K实时化：LIVE_K=下次打开强制拉最新；lastK=当前打开的K图（半小时自动刷新它） */
let LIVE_K=false, lastK=null, KVER=0;
const stageOf = {};              // 日期 -> 市场阶段
function stageChipHtml(st){
  if(!st) return '<span style="color:'+C.dim2+'">—</span>';
  return '<span class="stgchip" style="background:'+(STAGE_SOLID[st]||C.blue)+
    ';color:'+(STAGE_TXT[st]||'#fff')+'">'+st+'</span>';
}

/* ================= 连板梯队（当日 2 板及以上，题材穿透） =================
   v46 恢复：数据仍取 R.lb[日期]（build_merged 生成、刷新 applyDayPool 同源）。 */
let LADDER_DATE = null;
function renderLadder(date){
  const R = window.REVIEW, LB = R.lb||{};
  const all = (R.dates||[]).slice().sort();
  // v78：日期选择改 年/月/日 三级下拉（仅列有数据日），与历史复盘一致
  fillLadDPick(date);
  if(!date || !all.includes(date)) date = LADDER_DATE && all.includes(LADDER_DATE) ? LADDER_DATE : all[all.length-1];
  LADDER_DATE = date;
  const list = document.getElementById('ladder-list');
  if(!date){
    list.innerHTML = '<div style="color:'+C.dim+'">暂无连板数据</div>';
    return;
  }
  const rows = LB[date]||[];
  const st = (R.stages||[]).find(x=>x.date===date) || {};
  const sf = (st.spaceFull||[]).map(s=>s.name+'·'+s.boards+'板').join('、');
  let html = '<div class="lbday"><b>'+fmtDate(date)+'</b>'+
    '<span class="st">涨停 '+(st.ztCount||0)+' 家 · 连板 '+rows.length+' 只'+
    (st.ztCount? '（首板 '+(st.ztCount-rows.length)+' 只）':'')+
    ' · 空间高度 '+(st.spaceTop||0)+' 板'+
    (sf? '（'+sf+'）':'')+'</span>'+
    stageChipHtml(st.stage)+'</div>';
  if(!rows.length){
    html += '<div style="color:'+C.dim2+';font-size:12px;padding:6px 0">当日无 2 板及以上连板股</div>';
  }
  const by = {};
  rows.forEach(r=>{ (by[r[1]] = by[r[1]]||[]).push(r); });
  Object.keys(by).map(Number).sort((a,b)=>b-a).forEach(lv=>{
    // 同身位个股按「当日题材强度」排列：板块涨停家数 > 板块最高板 > 首封时间早 > 代码
    const strength = th=>{
      const n = th ? tName(th) : '';
      const e = ((R.ladders||{})[date]||{})[n] || {};
      return (e.count||0)*100 + (e.maxB||0)*10;
    };
    const arr = by[lv].slice().sort((x,y)=>
      (strength(y[2]) - strength(x[2])) ||
      String(x[4]||'99:99').localeCompare(String(y[4]||'99:99')) ||
      String(x[3]||'').localeCompare(String(y[3]||'')));
    const tone = lv>=4 ? C.gold : (lv===3 ? C.up : C.text);
    html += '<div class="lblevel"><div class="lv" style="color:'+tone+'">'+lv+'板'+
      '<small>'+arr.length+'只</small></div><div class="items">'+
      arr.map(r=>{
        const nm = r[0], th = r[2]||'', code = r[3]||'', tm = r[4]||'';
        const col = th ? (T_COLOR[tName(th)]||C.blue) : C.dim2;
        return '<span class="lbstk'+(th?'':' noth')+'" data-c="'+code+'" data-n="'+nm+
          '" data-d="'+date+'" title="'+nm+' · 涨停时间 '+(tm||'—')+
          ' ｜ 点击看日K（箭头指 '+fmtDate(date)+'）">'+
          '<span class="nm">'+leadName(nm, code, date)+'</span>'+shapeTag(date, code)+
          '<span class="lbstk-r">'+
          (tm? '<span class="stime'+(tm>='14:00'?' late':'')+'" title="首次封板 '+tm+'">'+tm+'</span>':'')+
          '<span class="th" data-th="'+th+'" data-d="'+date+'" title="'+
          (th? '点击 → 题材炒作页「'+th+'」'+fmtDate(date)+'（闪动提示）' : '当日无题材归属')+
          '" style="color:'+(th? col : C.dim2)+';'+(th?'border-color:'+col+'55':'')+'">'+
          (th||'—')+'</span></span></span>';
      }).join('')+'</div></div>';
  });
  // 当日题材分布（v102：只有首板的题材不显示，仅保留当日有连板 maxB≥2 的题材；点标签 → 题材炒作页闪动定位）
  // v120：题材名后加「x赚」= 该题材当日赚钱效应股个数（口径同「赚钱效应在哪」ewPicks：≥2板+缺口+非一字）。
  const lad = (R.ladders||{})[date] || {};
  const earnGroups = ewPicks(date).groups;   // theme(经 tName) -> picks[]
  const earnCnt = nm => {
    const g = earnGroups.get(tName(nm)||nm) || earnGroups.get(nm);
    return g ? g.length : 0;
  };
  const tnames = Object.keys(lad).filter(nm=>(lad[nm].maxB||0)>=2)
    .sort((a,b)=>
    (lad[b].count-lad[a].count) || (lad[b].maxB-lad[a].maxB));
  if(tnames.length){
    html += '<div class="lblevel lbdist">'+
      '<div class="lv">题材<br>分布</div>'+
      '<div class="items">'+
      tnames.map(nm=>{
        const col = T_COLOR[tName(nm)]||C.blue;
        const lab = lad[nm].maxB>=2 ? lad[nm].ladder+' · '+lad[nm].count+'只'
                                    : '首板×'+lad[nm].count;
        const ec = earnCnt(nm);
        return '<span class="lbstk" data-th="'+nm+'" data-d="'+date+'" '+
          'title="'+nm+'：当日涨停 '+lad[nm].count+' 只，梯队 '+lad[nm].ladder+
          '，赚钱效应股 '+ec+' 只'+
          ' ｜ 点击 → 题材炒作页闪动定位" style="border-color:'+col+'66">'+
          '<span class="nm" style="color:'+col+'">'+nm+'</span>'+
          '<span class="earn-n'+(ec>0?'':' zero')+'" title="'+nm+'：当日赚钱效应股 '+ec+' 只（≥2板 · 有缺口 · 非一字）">'+ec+'赚</span>'+
          '<span class="th" style="color:'+col+';border-color:'+col+'66">'+lab+'</span></span>';
      }).join('')+'</div></div>';
  }
  // v68：断板跟踪已移入「题材炒作」页对应题材的当日梯队（见 openLadPop）
  list.innerHTML = html;
  list.scrollTop = 0;
  list.querySelectorAll('.lbstk').forEach(el=>{
    el.onclick = ev=>{
      if(el.dataset.th){                       // 题材分布标签（v49：就地弹当日梯队，不跳转）
        ev.stopPropagation();
        openLadPop(el.dataset.th, el.dataset.d, ev);
        return;
      }
      const tg = ev.target.closest ? ev.target.closest('.th') : null;
      if(tg && tg.dataset.th){                 // 个股上的题材标签（v49：就地弹当日梯队）
        ev.stopPropagation();
        openLadPop(tg.dataset.th, tg.dataset.d, ev);
        return;
      }
      if(el.dataset.c) showK(el.dataset.c, el.dataset.n, ev, el.dataset.d);
    };
  });
}

/* ================= 交易复盘：单一战法「山顶洞人」回测（v42） =================
   全期逐笔由 strategies.py 预计算（R.review[method]），前端按手动输入的起止日期筛选、
   统计，并支持「参与模拟」：同日只取第一个符合条件个股 + 固定仓位 + 累积盈利。 */
let RV_FROM = '', RV_TO = '', RV_ROWS = [], RV_NOTE_OPEN = false;
function rvDateStr(d){ return d ? d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6,8) : ''; }
/* 年 / 月 / 日 三个条件选择：日下拉只列该月真实交易日，选完自动同步 date input */
function buildRvYmd(input, hostId){
  const host = document.getElementById(hostId);
  if(!host || !input) return;
  const ds = (window.REVIEW.dates||[]).slice().sort();
  const years = [...new Set(ds.map(x=>x.slice(0,4)))].sort();
  host.innerHTML = '<select class="rv-y" title="年">'+years.map(v=>'<option value="'+v+'">'+v+'年</option>').join('')+'</select>'+
    '<select class="rv-m" title="月"></select><select class="rv-d" title="日"></select>';
  const y=host.querySelector('.rv-y'), m=host.querySelector('.rv-m'), d=host.querySelector('.rv-d');
  const sync = ()=>{
    // v17 修复：日下拉 value 本身就是完整 8 位交易日（如 20240102），
    // 不能再用 y.value+m.value+d.value 拼接（会变 14 位，导致 input 从不回写、
    // 「日期三段选完点确定」无效）。直接取 d.value，缺失时退回当月首个交易日。
    let v = d.value || '';
    if(v.length!==8) v = ds.find(x=>x.startsWith(y.value+m.value)) || '';
    if(v.length===8) input.value=v.slice(0,4)+'-'+v.slice(4,6)+'-'+v.slice(6,8);
  };
  const fillD = keep=>{
    const list=ds.filter(x=>x.startsWith(y.value+m.value));
    d.innerHTML=list.map(v=>'<option value="'+v+'">'+(+v.slice(6))+'日</option>').join('');
    if(keep && list.includes(keep)) d.value=keep;
    sync();
  };
  const fillM = keep=>{
    const ms=[...new Set(ds.filter(x=>x.startsWith(y.value)).map(x=>x.slice(4,6)))].sort();
    m.innerHTML=ms.map(v=>'<option value="'+v+'">'+(+v)+'月</option>').join('');
    if(keep && ms.includes(keep)) m.value=keep;
    fillD();
  };
  const fromInput = ()=>{
    const v=(input.value||'').replace(/-/g,'');
    if(v.length!==8 || !ds.includes(v)) return;
    y.value=v.slice(0,4); fillM(v.slice(4,6)); fillD(v);
  };
  y.onchange=()=>fillM(); m.onchange=()=>fillD(); d.onchange=sync;
  input.addEventListener('change', fromInput);
  host.__fromInput = fromInput;
  host.__sync = sync;          // v17：「确定区间」时以三段下拉所选为准写回 input
  fromInput();
  if(!y.value){ y.value=years[years.length-1]; fillM(); }
}
function applyRvNote(){
  const box=document.getElementById('rv-note'), tg=document.getElementById('rv-note-tg');
  if(box) box.style.display = RV_NOTE_OPEN ? 'block' : 'none';
  if(tg) tg.textContent = RV_NOTE_OPEN ? '战法口径说明 · 点击收起 ▴' :
                                       '战法口径说明 · 点击展开 ▾';
}
function rvMeta(m){
  const meta = (window.REVIEW.reviewMeta||{})[m];
  return meta || {name:'战法 '+(RV_MSHORT[m]||m),
    buy:'按该战法定义的买入条件，盘中冲击涨停、按涨停价打板。',
    sell:'次日仍涨停持仓，首个收盘未涨停日尾盘卖出，盘中 -7% 止损。', note:''};
}
function rvAll(m){
  const r = window.REVIEW.review;
  if(!r) return [];
  return Array.isArray(r) ? (m==='summit' ? r : []) : (r[m]||[]);
}
function rvInit(){
  const ds = window.REVIEW.dates || [];
  const first = ds[0] || '', last = ds[ds.length-1] || '';
  const fi = document.getElementById('rv-from'), ti = document.getElementById('rv-to');
  if(!fi || !ti) return;
  fi.min = ti.min = rvDateStr(first); fi.max = ti.max = rvDateStr(last);
  const cut = ds[Math.max(0, ds.length-250)] || first;   // 默认最近约一年
  fi.value = rvDateStr(cut); ti.value = rvDateStr(last);
  RV_FROM = cut; RV_TO = last;
  buildRvYmd(fi, 'rv-f-ymd'); buildRvYmd(ti, 'rv-t-ymd');
  const syncYmd = ()=>{
    const fy=document.getElementById('rv-f-ymd'), ty=document.getElementById('rv-t-ymd');
    if(fy && fy.__fromInput) fy.__fromInput();
    if(ty && ty.__fromInput) ty.__fromInput();
  };
  // v17：日期三段（年/月/日）输入后点「确定区间」或「开始回测」→ 应用统计区间。
  // 三段下拉的 onChange 已通过 sync() 实时回写 input.value（见 buildRvYmd），
  // 也兼容直接手填 #rv-from/#rv-to，故此处只读 input，不再反向覆盖。
  const applyRvRange = ()=>{
    RV_FROM = (fi.value||'').replace(/-/g,'') || first;
    RV_TO = (ti.value||'').replace(/-/g,'') || last;
    if(RV_FROM > RV_TO){ const x=RV_FROM; RV_FROM=RV_TO; RV_TO=x;
      fi.value=rvDateStr(RV_FROM); ti.value=rvDateStr(RV_TO); }
    syncYmd(); renderReview();
  };
  const go=document.getElementById('rv-go'); if(go) go.onclick=applyRvRange;
  const ok=document.getElementById('rv-ok'); if(ok) ok.onclick=applyRvRange;
  document.getElementById('rv-all').onclick = ()=>{
    fi.value = rvDateStr(first); ti.value = rvDateStr(last);
    RV_FROM = first; RV_TO = last; syncYmd(); renderReview();
  };
  document.getElementById('rv-method').onchange = renderReview;
  const sim = document.getElementById('rv-sim'), pos = document.getElementById('rv-pos');
  if(sim) sim.onchange = renderReview;
  if(pos) pos.onchange = renderReview;
  const ntg=document.getElementById('rv-note-tg');
  if(ntg) ntg.onclick=()=>{ RV_NOTE_OPEN=!RV_NOTE_OPEN; applyRvNote(); };
  rrInit();
  renderReview();
}
// v17：解析「该股当日所属题材 + 该题材当日完整梯队」。
// 优先用 code 反查（最准确，避免历史归属题材串到不相关题材）；其余用题材名归一化兜底。
function themeLadderOf(d, th, code){
  const R=window.REVIEW, LF=(R.ladderFull||{})[d]||{}, TD=(R.themeDetail||{})[d]||[];
  const norm=x=>String(x).replace(/(概念|板块|题材)$/g,'');
  let nm='', arr=[], byCode=false;
  for(const k of Object.keys(LF)){
    if((LF[k]||[]).some(s=>s.code===code)){ nm=k; arr=LF[k]; byCode=true; break; }
  }
  if(!arr.length){
    for(const b of TD){
      if((b.stocks||[]).some(s=>s.code===code)){ nm=b.name; arr=LF[b.name]||b.stocks||[]; byCode=true; break; }
    }
  }
  if(!arr.length && th && th!=='—'){
    let k=th;
    if(!LF[k]){ const kk=Object.keys(LF).find(x=>x===th || norm(x)===norm(th)); if(kk) k=kk; }
    if(LF[k] && LF[k].length){ nm=k; arr=LF[k]; }
    else { const b=TD.find(x=>tName(x.name)===tName(th)); if(b){ nm=b.name; arr=LF[b.name]||b.stocks||[]; } }
  }
  return {nm:nm||th||'', arr:arr||[], byCode:byCode};
}
function renderReview(){
  const mEl = document.getElementById('rv-method');
  const m = (mEl && mEl.value) || 'summit';
  const meta = rvMeta(m), all = rvAll(m);
  const a = RV_FROM || '00000000', b = RV_TO || '99999999';
  const simEl = document.getElementById('rv-sim');
  const sim = !!(simEl && simEl.checked);
  const posEl = document.getElementById('rv-pos');
  const pos = Math.max(1, Math.min(100, +(posEl && posEl.value) || 100));
  let rows = all.filter(t=>t.d >= a && t.d <= b);
  const nAll = rows.length;
  // 参与模拟：① 同一天多个符合条件个股只取第一个；② 同一只股票在持仓周期内不加仓
  //   （交易口径：同股上一笔未结束则不再参与；非战法定义）
  if(sim){
    const seenDay = new Set();
    const held = {};                 // code -> 该股最后一笔参与的买入日索引
    const dayIdx = {};               // 日期 -> 序号
    let di = 0;
    rows.slice().sort((x,y)=>x.d.localeCompare(y.d)).forEach(t=>{
      if(dayIdx[t.d]===undefined) dayIdx[t.d]=di++;
    });
    rows = rows.filter(t=>{
      if(seenDay.has(t.d)) return false;
      seenDay.add(t.d);
      const h = held[t.code];
      if(h!==undefined && dayIdx[t.d] <= h) return false;   // 同股持仓周期内不加仓
      held[t.code] = dayIdx[t.d] + (t.hold||1);              // 持仓至卖出日
      return true;
    });
  }
  // 累积盈利比例 = 期末资金 / 初始资金（初始按 100% 起始）。
  // 每笔以「当前总资金的 pos%」参与，按日期升序逐笔复利累计：
  // 例：第一笔 100% 仓位盈利 5% → 100 × 1.05 = 105.00%
  const cum = {}; let capital = 100;
  rows.slice().sort((x,y)=>x.d.localeCompare(y.d)||x.code.localeCompare(y.code))
    .forEach(t=>{ capital *= (1 + (t.pnl/100) * (pos/100));
                   cum[t.d+'|'+t.code] = capital; });
  const finalCum = capital - 100;      // 汇总仍展示累计盈亏百分点
  const note = document.getElementById('rv-note');
  // v17：统一口径优先读后端 reviewMeta[m].uni —— 明确「所有买点都是涨停价打板、
  // 炸板也统计」与「除空间突破外，买点须距当日空间压制 ≥2 个涨停」两条新口径。
  const uniTxt = (meta.uni || (
    '符合买入条件即以涨停价买入（收盘炸板也按涨停价模拟）；'+
    '当日一字涨停实际买不进，不纳入统计；遇一字跌停无换手卖不出，顺延至首个可成交交易日。'
  )).replace(/^【统一口径】/, '');
  // 后端 buy 文案自带「【买入】」前缀，避免再拼一次「买入：【买入】」
  const buyTxt = /^【买入】/.test(meta.buy||'') ? meta.buy : '【买入】'+(meta.buy||'');
  if(note) note.innerHTML = '<b style="color:'+C.gold+'">'+meta.name+'</b><br>'+buyTxt+
    '<br><b>卖出</b>：'+meta.sell+
    (meta.note ? '<br><span style="opacity:.82">'+meta.note+'</span>' : '')+
    '<br><span style="color:#ffe08a">统一口径</span>：'+uniTxt+
    '<br>累积盈利比例：初始资金按 100%，每笔以仓位的 '+pos+'% 复利累计（首笔满仓 +5% → 105%）。'+
    '明细表「买入日炸板」指模拟买入当日是否炸板，而非卖出当日。';
  const scope = document.getElementById('rv-scope');
  if(scope) scope.textContent = '全期 '+all.length+' 笔 · 本次 '+nAll+' 笔'+
    (sim ? '（参与模拟：同日首笔 + 同股不加仓 → '+rows.length+' 笔）' : '')+
    '（'+rvDateStr(a)+' ~ '+rvDateStr(b)+'）';
  const n = rows.length;
  const wins = rows.filter(t=>t.pnl>0), loses = rows.filter(t=>t.pnl<0);
  const sumPnl = arr=>arr.reduce((s,t)=>s+t.pnl,0);
  const avgWin = wins.length ? sumPnl(wins)/wins.length : 0;      // 笔均盈利（盈利累加/盈利笔数）
  const avgLose = loses.length ? sumPnl(loses)/loses.length : 0;  // 笔均亏损（亏损累加/亏钱笔数，为负）
  const winRate = n ? wins.length/n*100 : 0;
  const plRatio = avgLose ? Math.abs(avgWin/avgLose) : 0;
  const col = v => v>=0 ? C.up : '#2ebd85';
  const kv = (k,v,c)=>'<div class="kv"><span class="k">'+k+'</span>'+
    '<span class="v" style="color:'+(c||C.text)+'">'+v+'</span></div>';
  const sum = document.getElementById('rv-sum');
  if(sum) sum.innerHTML =
    kv('交易笔数', n) +
    kv('成功率', winRate.toFixed(1)+'%', col(winRate-50)) +
    kv('笔均盈利', (avgWin>0?'+':'')+avgWin.toFixed(2)+'%', C.up) +
    kv('笔均亏损', avgLose.toFixed(2)+'%', '#2ebd85') +
    kv('盈亏比', plRatio ? plRatio.toFixed(2) : '—', plRatio ? col(plRatio-1) : C.dim2) +
    kv('最大单笔盈利', n ? '+'+Math.max.apply(null, rows.map(t=>t.pnl)).toFixed(2)+'%' : '—', C.up) +
    kv('最大单笔亏损', n ? Math.min.apply(null, rows.map(t=>t.pnl)).toFixed(2)+'%' : '—', '#2ebd85') +
    kv('模拟累积盈利', capital.toFixed(2)+'%（'+(finalCum>=0?'+':'')+finalCum.toFixed(2)+'%）', col(finalCum));
  const f2 = v => (v==null ? '—' : (+v).toFixed(2));
  // v43 列顺序：盈亏比例 → 市场情绪阶段 → 当日题材（阶段紧跟盈亏，其后对应题材）；
  // 买入日 / 个股 两列 sticky 固定，左右滚动不受影响。
  let html = '<table class="rv-tbl"><thead><tr>'+
    '<th class="l rv-fz rv-fz1">买入日</th><th class="l rv-fz rv-fz2">个股</th><th>连板</th>'+
    '<th>盈亏比例</th><th>市场情绪阶段</th><th class="l">当日题材</th>'+
    '<th>累积盈利比例</th><th class="l">买入逻辑</th><th class="l">卖出原因</th>'+
    '<th>买入日炸板</th><th>买入价</th><th>卖出日</th><th>持仓</th><th>卖出价</th>'+
    '</tr></thead><tbody>';
  RV_ROWS = rows;
  const STGC = {'节点':'#9fe3e0','补涨':'#ffd24a','突破':'#f5455c','主升':'#a55eea'};
  // 用户口径：明细按时间升序排列（最早一笔在最上），不复利倒序展示
  rows.forEach((t,i)=>{
    const cls = t.pnl>0 ? 'rv-up' : (t.pnl<0 ? 'rv-down' : '');
    const c = cum[t.d+'|'+t.code] || 100;
    const burst = (t.burst!=null ? t.burst : !t.sealed);
    html += '<tr>'+
      '<td class="l rv-fz rv-fz1">'+rvDateStr(t.d)+'</td>'+
      '<td class="l rv-fz rv-fz2"><span class="rv-stk" data-i="'+i+
        '" title="点击查看日K及模拟买卖点（B 买 / S 卖）'+
        (t.why? '&#10;买入理由：'+t.why : '')+'" style="cursor:pointer;color:'+C.blue+'">'+t.name+'</span>'+
        shapeTag(t.d, t.code)+
        (String(t.why||'').includes('近100日最大量') ?
          '<span class="rv-vmax" title="买入当日成交量为近 100 个交易日最大量（放量最佳形态）">量</span>' : '')+
        (burst ? '<span class="rv-burst" title="买入当日炸板，仍按涨停价模拟买入">炸</span>' : '')+'</td>'+
      '<td>'+(t.boards!=null ? t.boards+'板' : '—')+'</td>'+
      '<td class="'+cls+'">'+(t.pnl>0?'+':'')+f2(t.pnl)+'%</td>'+
      '<td class="rv-stg" style="color:'+(STGC[t.stage]||'#78849a')+'">'+(t.stage||'—')+'</td>'+
      '<td class="rv-thm" data-th="'+(t.theme||'')+'" data-d="'+t.d+'" data-row="'+i+'"'+
        ' title="点击查看 '+rvDateStr(t.d)+' 该题材当日梯队">'+(t.theme||'—')+'</td>'+
      '<td class="rv-cum'+(c<100?' rv-down':'')+'">'+f2(c)+'%</td>'+
      '<td class="l rv-lg" title="'+(t.why||'')+'">'+(t.logic||'赚钱效应龙头')+'</td>'+
      '<td class="l rsn">'+t.reason+'</td>'+
      '<td>'+(burst ? '<span class="rv-brs">是</span>' : '<span class="rv-no">否</span>')+'</td>'+
      '<td>'+f2(t.buy)+'</td>'+
      '<td>'+rvDateStr(t.sellD)+'</td>'+
      '<td>'+t.hold+'日</td>'+
      '<td>'+f2(t.sell)+'</td></tr>';
  });
  if(!n) html += '<tr><td colspan="14" style="text-align:center;color:'+C.dim2+
    ';padding:16px">该时间段内无符合条件的交易，请调整起止日期或点「全部区间」</td></tr>';
  html += '</tbody></table>';
  document.getElementById('rv-table').innerHTML = html;
  rvFreezeCols();
  document.querySelectorAll('#rv-table .rv-stk').forEach(el=>{
    el.onclick = ev=>{ ev.stopPropagation(); const t = RV_ROWS[+el.dataset.i];
      showK(t.code, t.name, ev, t.d, t); };
  });
  // 「当日题材」列点击 → 弹出该题材当日板块梯队（复用题材炒作页浮层）
  // 「当日题材」列点击 → 显示该笔交易当日所属题材的完整板块梯队
  document.querySelectorAll('#rv-table .rv-thm[data-th]').forEach(el=>{
    el.onclick = ev=>{ ev.stopPropagation();
      const th=el.dataset.th, d=el.dataset.d, lp=document.getElementById('ladpop');
      if(!lp) return;
      lp.style.display='none';
      const t=RV_ROWS[+el.dataset.row]||{};
      const R=window.REVIEW, LF=(R.ladderFull||{})[d]||{};
      const res=themeLadderOf(d, th, t.code);
      // 只要该题材当日有收盘涨停梯队，就用题材炒作页同款浮层完整展示
      if(res.nm && LF[res.nm] && LF[res.nm].length){
        openLadPop(res.nm, d, ev);
        if(!(LF[res.nm]||[]).some(sx=>sx.code===t.code) && lp.querySelector('.lfoot')){
          lp.querySelector('.lfoot').innerHTML +=
            '<br><span style="color:#ffd23f">本笔「'+(t.name||'—')+'」盘中冲击 '+
            (t.boards||1)+' 板'+(t.burst?'后炸板回落':'')+
            '，按「必须涨停才统计」不计入上方收盘涨停梯队；上方为该题材当日真实梯队。</span>';
        }
        return;
      }
      if(!th || th==='—'){ toast('该笔交易无题材记录'); return; }
      // 该题材当日确无收盘涨停个股：弹说明浮层并列出该笔冲击板位，避免点击无反应
      const bd=(t.boards||1);
      const W=window.innerWidth, H=window.innerHeight;
      lp.innerHTML='<span class="popx">✕</span>'+
        '<h4>'+rvDateStr(d)+' · '+th+' · 当日题材梯队</h4>'+
        '<div class="lrow"><span class="lbd">'+bd+'板</span>'+
        '<span class="lbar" title="模拟买入冲击板位"><i style="width:100%"></i></span>'+
        '<span class="lstk"><span class="s lead" data-c="'+(t.code||'')+'" '+
        'data-n="'+(t.name||'')+'" data-d="'+d+'"><b>'+leadName(t.name||'', (t.code||''), d)+'</b>'+
        (t.burst?'<em class="st late">炸板</em>':'')+'</span></span></div>'+
        '<div class="lfoot">按全站「<b>必须涨停才统计</b>」口径，题材「'+th+'」在 '+
        rvDateStr(d)+' 无收盘涨停个股，真实梯队为空。该笔为<b>盘中冲击 '+bd+' 板'+
        (t.burst?'后炸板回落':'')+'</b>的模拟买入。点个股名看日K。</div>';
      lp.style.display='block';
      lp.style.left=Math.max(8,Math.min((ev&&ev.clientX||W/2)+14, W-lp.offsetWidth-8))+'px';
      lp.style.top =Math.max(8,Math.min((ev&&ev.clientY||H/2)-40, H-lp.offsetHeight-8))+'px';
      const px=lp.querySelector('.popx'); if(px) px.onclick=()=>{ lp.style.display='none'; };
      lp.querySelectorAll('.s').forEach(s2=>{ s2.onclick=e2=>{
        e2.stopPropagation(); if(s2.dataset.c) showK(s2.dataset.c, s2.dataset.n, e2, d);
      };});
    };
  });
  applyRvNote();
  renderLogic();            // v45：买入逻辑共性（全期统计，不随区间变化）
  renderCompare();          // 同区间两战法对比随明细一起刷新
}

/* v45：买入逻辑（赚钱效应）共性——市场阶段 / 题材情况 / 个股形态 / 涨停时机四维拆解，
   结论由后端按全期逐笔真实统计生成（reviewStat.read），不在前端写死观点。*/
function renderLogic(){
  const host=document.getElementById('rv-logic'); if(!host) return;
  const S=(window.REVIEW||{}).reviewStat;
  if(!S || !S.total){ host.innerHTML=''; return; }
  const t=S.total, hit=v=> v>=0? C.up : '#2ebd85';
  const tbl=arr=>{
    if(!arr || !arr.length) return '<div class="sub">—</div>';
    return '<table class="lg-tbl"><thead><tr><th>分组</th><th>笔数</th><th>胜率</th>'+
      '<th>笔均</th><th>盈亏比</th></tr></thead><tbody>'+
      arr.map(r=>'<tr><td>'+r.k+'</td><td>'+r.n+'</td>'+
        '<td style="color:'+(r.win>=50?C.up:'#2ebd85')+'">'+r.win.toFixed(1)+'%</td>'+
        '<td style="color:'+hit(r.avg)+'">'+(r.avg>0?'+':'')+r.avg.toFixed(2)+'%</td>'+
        '<td>'+(r.pf? r.pf.toFixed(2):'—')+'</td></tr>').join('')+
      '</tbody></table>';
  };
  const box=(title,arr)=>'<div class="lg-box"><b class="t">'+title+'</b>'+tbl(arr)+'</div>';
  host.innerHTML='<div class="lg-card"><h4>买入逻辑 · 赚钱效应共性 '+
    '<span class="sub">全期 '+t.n+' 笔 · 胜率 '+t.win.toFixed(1)+'% · 笔均 '+
    (t.avg>0?'+':'')+t.avg.toFixed(2)+'% · 盈亏比 '+(t.pf?t.pf.toFixed(2):'—')+
    '（全期统计、不随上方区间变化；只统计实际买到的笔，分四维看哪一类最容易赚钱）</span></h4>'+
    '<div class="lg-grid">'+
      box('① 市场阶段',S.stage)+
      box('② 题材热度 · 板块当日涨停家数',S.cnt)+
      box('③ 题材梯队 · 首板家数',S.b1)+
      box('④ 龙头板位（题材最高连板）',S.boards)+
      box('⑤ 个股涨停形态',S.shape)+
      box('⑥ 涨停时机 · 首次封板时间',S.seal)+
      box('⑦ 量能（较前一交易日）',S.vol)+
    '</div>'+
    '<div class="lg-read">'+(S.read||[]).map(x=>'· '+x).join('<br>')+'</div>'+
    '</div>';
}

/* v43：明细表冻结列偏移——「买入日」列实际宽度写入 CSS 变量，供「个股」列 left 吸附 */
function rvFreezeCols(){
  const tbl=document.querySelector('#rv-table table');
  if(!tbl) return;
  const th=tbl.querySelector('thead th');
  if(!th) return;
  const w=Math.round(th.getBoundingClientRect().width);
  if(w>0) tbl.style.setProperty('--fz1', w+'px');   // 隐藏页签下宽度为 0，跳过
}
window.addEventListener('resize', ()=>{ rvFreezeCols(); });

/* ================= v58：明日交易机会复盘 =================
   统计复盘决策「明日交易机会推荐」的全部推荐个股，模拟次日涨停买入后的盈亏：
   封住=收盘价买入 / 盘中触板=涨停价买入 / 一字买不进 / 未涨停不计；
   卖出与山顶洞人战法同规则（续板持有、-7%止损、未涨停尾盘卖、一字跌停顺延）。
   前端按 年/月/日 三段起止筛选统计。 */
let NR_FROM='', NR_TO='';
function nrDateStr(d){ return d?d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6,8):''; }
function nrRecords(){ return (window.REVIEW.nextRecsBacktest||{}).records||[]; }
function nrInit(){
  const ds=(window.REVIEW.dates||[]).slice().sort();
  const first=ds[0]||'', last=ds[ds.length-1]||'';
  const fi=document.getElementById('nr-from'), ti=document.getElementById('nr-to');
  if(!fi||!ti) return;
  fi.min=ti.min=nrDateStr(first); fi.max=ti.max=nrDateStr(last);
  const cut=ds[Math.max(0,ds.length-250)]||first;
  fi.value=nrDateStr(cut); ti.value=nrDateStr(last);
  NR_FROM=cut; NR_TO=last;
  buildRvYmd(fi,'nr-f-ymd'); buildRvYmd(ti,'nr-t-ymd');
  const syncYmd=()=>{ ['nr-f-ymd','nr-t-ymd'].forEach(id=>{
    const h=document.getElementById(id); if(h&&h.__fromInput) h.__fromInput(); }); };
  const apply=()=>{
    NR_FROM=(fi.value||'').replace(/-/g,'')||first;
    NR_TO=(ti.value||'').replace(/-/g,'')||last;
    if(NR_FROM>NR_TO){ const x=NR_FROM; NR_FROM=NR_TO; NR_TO=x;
      fi.value=nrDateStr(NR_FROM); ti.value=nrDateStr(NR_TO); }
    syncYmd(); renderNextRecsBt();
  };
  const ok=document.getElementById('nr-ok'); if(ok) ok.onclick=apply;
  const al=document.getElementById('nr-all'); if(al) al.onclick=()=>{
    fi.value=nrDateStr(first); ti.value=nrDateStr(last);
    NR_FROM=first; NR_TO=last; syncYmd(); renderNextRecsBt(); };
  const ntg=document.getElementById('nr-note-tg');
  if(ntg) ntg.onclick=()=>{ const box=document.getElementById('nr-note');
    if(!box) return;
    const open=box.style.display==='none';
    box.style.display=open?'block':'none';
    ntg.textContent=open?'口径说明 · 点击收起 ▴':'口径说明 · 点击展开 ▾';
    if(open) box.innerHTML='<div class="sub" style="font-size:11.5px;line-height:1.8">'+
      ((window.REVIEW.nextRecsBacktest||{}).rule||'')+'</div>'; };
  renderNextRecsBt();
}
function renderNextRecsBt(){
  const recs=nrRecords().filter(x=>x.d>=NR_FROM&&x.d<=NR_TO);
  const sc=document.getElementById('nr-scope');
  if(sc) sc.textContent=rvDateStr(NR_FROM)+' ~ '+rvDateStr(NR_TO);
  const deals=recs.filter(x=>x.status==='成交'&&x.pnl!=null);
  const yiziN=recs.filter(x=>x.status==='一字买不进').length;
  const nolimN=recs.filter(x=>x.status==='未涨停').length;
  const wins=deals.filter(x=>x.pnl>0), loses=deals.filter(x=>x.pnl<0);
  const avg=a=>a.length?+(a.reduce((s,x)=>s+x.pnl,0)/a.length).toFixed(2):null;
  const avgAll=avg(deals), avgWin=avg(wins), avgLose=avg(loses);
  const winRate=deals.length?+(wins.length/deals.length*100).toFixed(1):null;
  const cumPct=deals.length?+(deals.reduce((s,x)=>s+x.pnl,0)).toFixed(1):null;   // 等权加总（复利在长区间会溢出无意义）
  const kpi=(k,v,col)=>'<div class="wn-kpi"><span class="k">'+k+'</span><span class="v" style="'+
    (col?'color:'+col:'')+'">'+v+'</span></div>';
  document.getElementById('nr-sum').innerHTML='<div class="wn-sum">'+
    kpi('推荐笔数',recs.length)+
    kpi('次日涨停成交',deals.length)+
    kpi('一字买不进',yiziN,'#e0b070')+
    kpi('次日未涨停',nolimN,'var(--dim2)')+
    (winRate!=null?kpi('成交胜率',winRate+'%',winRate>=50?C.up:C.down):'')+
    (avgAll!=null?kpi('笔均盈亏',(avgAll>0?'+':'')+avgAll+'%',avgAll>=0?C.up:C.down):'')+
    (avgWin!=null?kpi('笔均盈利','+'+avgWin+'%',C.up):'')+
    (avgLose!=null?kpi('笔均亏损',avgLose+'%',C.down):'')+
    (avgWin!=null&&avgLose?kpi('盈亏比',Math.abs(avgWin/avgLose).toFixed(2)):'')+
    (cumPct!=null?kpi('累计盈亏·等权加总',(cumPct>0?'+':'')+cumPct+'%',cumPct>=0?C.up:C.down):'')+
    '</div>';
  const LV=['三维精确','二维(市场+题材)','一维(市场情绪)','一维(题材阶段)','一维(个股情况)','全样本'];
  const lvRows=LV.map(lv=>{
    const ds2=deals.filter(x=>(x.level||'').indexOf(lv)>=0);
    if(!ds2.length) return null;
    const w=ds2.filter(x=>x.pnl>0).length;
    return {lv,n:ds2.length,win:+(w/ds2.length*100).toFixed(1),avg:avg(ds2)};
  }).filter(Boolean);
  const sorted=recs.slice().sort((x,y)=>
    y.d.localeCompare(x.d)||y.B.localeCompare(x.B)||
    ((y.pnl!=null&&x.pnl!=null)?y.pnl-x.pnl:0));
  const MAX=400;
  let html='<div class="sub" style="margin:8px 0 4px">逐笔明细（显示最近 '+Math.min(MAX,sorted.length)+
    ' / '+sorted.length+' 笔 · 点个股看日K并标注模拟 B/S 买卖点）</div>'+
    '<div class="scroll" style="max-height:520px;overflow:auto"><table class="wn-tab"><thead><tr>'+
    '<th class="l wn-date">推荐日</th><th class="l wn-stk">个股</th><th class="l">题材</th><th>板位</th>'+
    '<th class="l">匹配级别</th><th>匹配胜率</th><th>次日</th><th>买入价</th><th>卖出日</th>'+
    '<th>卖出价</th><th>持仓</th><th class="l">卖出原因</th><th>盈亏%</th>'+
    '</tr></thead><tbody>';
  sorted.slice(0,MAX).forEach(x=>{
    const trade={d:x.B, buy:x.buy, sell:x.sell, sellD:x.sellD};
    html+='<tr><td class="l wn-date">'+fmtDate(x.d)+'</td>'+
      '<td class="l wn-stk"><b data-c="'+x.code+'" data-n="'+x.name+'" data-d="'+x.B+'" '+
      'data-tr="'+encodeURIComponent(JSON.stringify(trade))+'" '+
      'style="cursor:pointer;color:'+C.blue+'" title="点看日K（标注模拟 B/S）">'+x.name+'</b>'+shapeTag(x.B, x.code)+'</td>'+
      '<td class="l">'+(x.theme||'—')+'</td>'+
      '<td>'+x.boards+'板</td>'+
      '<td class="l" style="font-size:10.5px">'+(x.level||'—')+'</td>'+
      '<td>'+(x.win!=null?x.win+'%':'—')+'</td>'+
      '<td>'+fmtDate(x.B).slice(5)+'</td>'+
      '<td>'+(x.status==='成交'?x.buy:'')+
        (x.status==='一字买不进'?'<span style="font-size:9.5px;color:#e0b070">一字</span>':'')+
        (x.status==='未涨停'?'<span style="font-size:9.5px;color:var(--dim2)">未板</span>':'')+'</td>'+
      '<td>'+(x.sellD?fmtDate(x.sellD).slice(5):'—')+'</td>'+
      '<td>'+(x.sell!=null?x.sell:'—')+'</td>'+
      '<td>'+(x.hold||'—')+'</td>'+
      '<td class="l" style="font-size:10.5px">'+(x.reason||'—')+'</td>'+
      '<td style="font-weight:700;color:'+(x.pnl==null?'var(--dim2)':(x.pnl>=0?C.up:C.down))+'">'+
      (x.pnl==null?'—':(x.pnl>0?'+':'')+x.pnl)+'</td></tr>';
  });
  html+='</tbody></table></div>';
  if(lvRows.length){
    html+='<div class="sub" style="margin:10px 0 4px">按推荐匹配级别统计（成交口径）</div>'+
      '<table class="wn-ov"><thead><tr><th class="l">匹配级别</th><th>成交笔数</th><th>胜率</th>'+
      '<th>笔均盈亏</th></tr></thead><tbody>'+
      lvRows.map(r=>'<tr><td class="l">'+r.lv+'</td><td>'+r.n+'</td>'+
        '<td style="color:'+(r.win>=50?C.up:C.down)+'">'+r.win+'%</td>'+
        '<td style="color:'+(r.avg>=0?C.up:C.down)+';font-weight:700">'+(r.avg>0?'+':'')+r.avg+'%</td></tr>').join('')+
      '</tbody></table>';
  }
  document.getElementById('nr-table').innerHTML=html;
  document.querySelectorAll('#nr-table b[data-c]').forEach(el=>{
    el.onclick=ev=>{ ev.stopPropagation();
      let tr=null;
      try{ tr=JSON.parse(decodeURIComponent(el.dataset.tr||'')); }catch(e){}
      showK(el.dataset.c, el.dataset.n, ev, el.dataset.d, tr&&tr.buy?tr:null);
    };
  });
}

/* v18：同一时期各战法对比。区间、参与模拟（同日首笔）、仓位比例与上方明细表完全同源，
   指标口径也与单战法汇总一致：笔均盈利=盈利累加/盈利笔数、笔均亏损=亏损累加/亏钱笔数、
   盈亏比=|笔均盈利/笔均亏损|、模拟累积盈利=100% 起始资金按仓位复利后的盈亏百分点。*/
function renderCompare(){
  const host=document.getElementById('rv-cmp-box'); if(!host) return;
  const R=window.REVIEW, rv=R.review||{};
  const a=RV_FROM||'00000000', b=RV_TO||'99999999';
  const simEl=document.getElementById('rv-sim'), sim=!!(simEl&&simEl.checked);
  const posEl=document.getElementById('rv-pos');
  const pos=Math.max(1,Math.min(100,+(posEl&&posEl.value)||100));
  const sc=document.getElementById('rv-cmp-scope');
  if(sc) sc.textContent=rvDateStr(a)+' ~ '+rvDateStr(b)+
      (sim?' · 参与模拟（同日首笔 · 同股不加仓 · 仓位 '+pos+'%）':' · 全部逐笔');
  const MS=['summit'];
  const stat=m=>{
    let rows=(rv[m]||[]).filter(t=>t.d>=a&&t.d<=b);
    if(sim){ const seenDay=new Set(), held={}, dayIdx={}; let di=0;
      rows.slice().sort((x,y)=>x.d.localeCompare(y.d)).forEach(t=>{
        if(dayIdx[t.d]===undefined) dayIdx[t.d]=di++; });
      rows=rows.filter(t=>{ if(seenDay.has(t.d))return false; seenDay.add(t.d);
        const h=held[t.code];
        if(h!==undefined && dayIdx[t.d]<=h) return false;
        held[t.code]=dayIdx[t.d]+(t.hold||1); return true; }); }
    rows=rows.slice().sort((x,y)=>x.d.localeCompare(y.d)||x.code.localeCompare(y.code));
    const n=rows.length, wins=rows.filter(t=>t.pnl>0), loses=rows.filter(t=>t.pnl<0);
    const sum=arr=>arr.reduce((z,t)=>z+t.pnl,0);
    const avgWin=wins.length?sum(wins)/wins.length:0;
    const avgLose=loses.length?sum(loses)/loses.length:0;
    const winRate=n?wins.length/n*100:0;
    const pl=avgLose?Math.abs(avgWin/avgLose):0;
    let cap=100; rows.forEach(t=>cap*=(1+(t.pnl/100)*(pos/100)));
    return {m:m,n:n,winRate:winRate,avgWin:avgWin,avgLose:avgLose,
            pl:pl,cum:cap-100,cap:cap};
  };
  const S=MS.map(stat);
  const best=(key)=>{
    const vals=S.map(x=>x[key]).filter(v=>isFinite(v)&&v!==0);
    return vals.length?Math.max.apply(null,vals):null;
  };
  const bWR=best('winRate'), bAW=best('avgWin'), bPL=best('pl'), bCum=best('cum');
  const mk=(v,bv,dig,suf,plus)=>{
    const txt=(plus&&v>0?'+':'')+v.toFixed(dig)+(suf||'');
    return (bv!=null&&v===bv)?'<b style="color:'+C.gold+'">'+txt+'</b>':txt;
  };
  const cur=(document.getElementById('rv-method')||{}).value;
  let h='<table class="rv-tbl rv-cmp-tbl"><thead><tr>'+
    '<th class="l">战法</th><th>笔数</th><th>成功率</th><th>笔均盈利</th>'+
    '<th>笔均亏损</th><th>盈亏比</th><th>模拟累积盈利</th><th>期末净值</th>'+
    '</tr></thead><tbody>';
  S.forEach(x=>{
    h+='<tr'+(x.m===cur?' class="rv-cmp-cur"':'')+'>'+
      '<td class="l">'+(RV_MSHORT[x.m]||x.m)+'</td>'+
      '<td>'+x.n+'</td>'+
      '<td>'+mk(x.winRate,bWR,1,'%')+'</td>'+
      '<td style="color:'+C.up+'">'+mk(x.avgWin,bAW,2,'%',true)+'</td>'+
      '<td style="color:#2ebd85">'+x.avgLose.toFixed(2)+'%</td>'+
      '<td>'+(x.pl?mk(x.pl,bPL,2):'—')+'</td>'+
      '<td style="color:'+(x.cum>=0?C.up:'#2ebd85')+'">'+mk(x.cum,bCum,2,'%',true)+'</td>'+
      '<td>'+x.cap.toFixed(2)+'%</td></tr>';
  });
  h+='</tbody></table>'+
    '<div class="rv-cmp-tip">同一区间横向对比 · 金色为该项最优 · 紫色底为当前查看的战法。</div>'+
    kjNote('指标口径与上方明细完全一致（盈亏比 = 笔均盈利 / |笔均亏损|；模拟累积盈利按 100% 起始资金、'+
    '每笔 '+pos+'% 仓位复利）。切换起止日期 / 战法 / 参与模拟 / 仓位后自动刷新。', '口径 · 对比指标');
  host.innerHTML=h;
}

/* ================= v15：实盘导入 / 日K题材梯队 ================= */
const RV_MSHORT = {'summit':'山顶洞人'};
/* ---- 导入实盘数据 → 匹配各战法，分析平均实盘交易合理性 ---- */
function rrParse(text){
  const out=[];
  (text||'').split(/\r?\n/).forEach(line=>{
    line=line.trim();
    if(!line || /^(日期|date|#|\/\/)/i.test(line)) return;
    const parts=line.split(/[,，\t;；]+|\s{1,}/).map(x=>x.trim()).filter(Boolean);
    if(parts.length<2) return;
    let raw=parts[0].replace(/[\/\.]/g,'-'), d='';
    if(/^\d{8}$/.test(raw)) d=raw;
    else { const m=raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
           if(m) d=m[1]+String(m[2]).padStart(2,'0')+String(m[3]).padStart(2,'0'); }
    if(!d) return;
    const pctEl=parts.find(x=>/^[+-]?\d+(\.\d+)?%$/.test(x));
    let pnl=null;
    if(pctEl!=null) pnl=parseFloat(pctEl);
    else{
      const nums=parts.slice(1).filter(x=>/^\d+(\.\d+)?$/.test(x) && !/^\d{6}$/.test(x))
        .map(Number).filter(x=>isFinite(x)&&x>0);
      if(nums.length>=2) pnl=(nums[1]-nums[0])/nums[0]*100;
    }
    if(pnl==null || !isFinite(pnl)) return;
    const code=parts.find(x=>/^\d{6}$/.test(x))||'';
    const name=parts.find(x=>/[\u4e00-\u9fa5A-Za-z]/.test(x) && !/^\d/.test(x) && !/%$/.test(x))||'';
    out.push({d, code, name, pnl:Math.round(pnl*100)/100});
  });
  return out;
}
function rrAnalyze(trades){
  const R=window.REVIEW, rv=R.review||{}, ds=R.dates||[];
  const byKey={}, byCode={};
  Object.keys(rv).forEach(m=>(rv[m]||[]).forEach(t=>{
    (byKey[t.d+'|'+t.code]=byKey[t.d+'|'+t.code]||[]).push({m,t});
    (byCode[t.code]=byCode[t.code]||[]).push({m,t});
  }));
  const rows=trades.map(t=>{
    let hit=byKey[t.d+'|'+t.code]||[];
    const exact=hit.length>0;
    if(!exact && t.code){
      const i=ds.indexOf(t.d);
      hit=(byCode[t.code]||[]).filter(h=>{
        const j=ds.indexOf(h.t.d);
        return i>=0 && j>=0 && Math.abs(j-i)<=3;
      });
    }
    const sims=hit.map(h=>h.t.pnl);
    const avgSim=sims.length? sims.reduce((a,b)=>a+b,0)/sims.length : null;
    return {d:t.d, name:t.name||t.code||'—', pnl:t.pnl, exact,
            ms:[...new Set(hit.map(h=>h.m))], avgSim,
            dev: avgSim==null?null:t.pnl-avgSim};
  });
  const n=rows.length;
  const avg=n? rows.reduce((a,r)=>a+r.pnl,0)/n : 0;
  const wins=rows.filter(r=>r.pnl>0).length;
  const exactN=rows.filter(r=>r.exact).length;
  const cmp=rows.filter(r=>r.avgSim!=null);
  const avgDev=cmp.length? cmp.reduce((a,r)=>a+r.dev,0)/cmp.length : null;
  const rate=n? exactN/n*100 : 0;
  const kv2=(k,v,c)=>'<div class="kv"><span class="k">'+k+'</span>'+
    '<span class="v" style="color:'+(c||C.text)+'">'+v+'</span></div>';
  let html='<div class="rv-sum" style="margin-top:9px">'+
    kv2('实盘笔数',n)+kv2('平均盈亏',(avg>=0?'+':'')+avg.toFixed(2)+'%',avg>=0?C.up:'#2ebd85')+
    kv2('实盘胜率',(n?wins/n*100:0).toFixed(1)+'%')+
    kv2('符合战法比例',rate.toFixed(1)+'%',rate>=60?C.up:'#ffbd9e')+
    kv2('平均执行偏离',avgDev==null?'—':((avgDev>=0?'+':'')+avgDev.toFixed(2)+'%'),
        avgDev==null?C.dim2:(avgDev>=0?C.up:'#2ebd85'))+'</div>';
  let concl='共 '+n+' 笔实盘，其中 '+exactN+' 笔（'+rate.toFixed(1)+'%）在当日确实符合某战法买入条件；'+
    '实盘平均 '+(avg>=0?'+':'')+avg.toFixed(2)+'%。';
  if(avgDev==null) concl += ' 无可对照的模拟交易，建议补充代码或日期。';
  else{
    concl += '与对应战法模拟结果相比平均'+(avgDev>=0?'跑赢 ':'跑输 ')+
             Math.abs(avgDev).toFixed(2)+' 个百分点，';
    concl += (avgDev< -2?'卖点 / 买点执行明显偏弱，建议对照日K上的 B / S 点复盘。':'执行与模拟基本接近。');
  }
  concl += (rate<50?' 过半交易不在战法候选内，属于计划外交易，建议先收窄到战法内再谈优化。':
                    ' 多数交易在战法框架内，属于可复盘的执行差异。');
  html += '<div style="font-size:11px;line-height:1.8;color:#ffe08a;margin:6px 0">'+
    '合理性结论：'+(n===0?'暂无实盘记录。':concl)+'</div>';
  const grp={};
  cmp.forEach(r=>r.ms.forEach(m=>{
    const g=grp[m]=grp[m]||{n:0,real:0,sim:0};
    g.n++; g.real+=r.pnl; g.sim+=r.avgSim;
  }));
  if(Object.keys(grp).length){
    html += '<table><thead><tr><th class="l">战法</th><th>对照笔数</th><th>实盘均盈亏</th>'+
      '<th>模拟均盈亏</th><th>偏离</th></tr></thead><tbody>';
    Object.keys(grp).forEach(m=>{
      const g=grp[m], r=g.real/g.n, sm=g.sim/g.n;
      html += '<tr><td class="l">'+(RV_MSHORT[m]||m)+'</td><td>'+g.n+'</td>'+
        '<td>'+(r>=0?'+':'')+r.toFixed(2)+'%</td><td>'+(sm>=0?'+':'')+sm.toFixed(2)+'%</td>'+
        '<td>'+((r-sm)>=0?'+':'')+(r-sm).toFixed(2)+'%</td></tr>';
    });
    html += '</tbody></table>';
  }
  html += '<table><thead><tr><th class="l">日期</th><th class="l">个股</th><th>实盘盈亏</th>'+
    '<th class="l">匹配战法</th><th>模拟均盈亏</th><th>偏离</th><th class="l">判定</th></tr></thead><tbody>';
  rows.forEach(r=>{
    html += '<tr><td class="l">'+rvDateStr(r.d)+'</td><td class="l">'+r.name+'</td>'+
      '<td>'+(r.pnl>=0?'+':'')+r.pnl.toFixed(2)+'%</td>'+
      '<td class="l">'+(r.ms.length? r.ms.map(m=>RV_MSHORT[m]||m).join('、'):'—')+'</td>'+
      '<td>'+(r.avgSim==null?'—':((r.avgSim>=0?'+':'')+r.avgSim.toFixed(2)+'%'))+'</td>'+
      '<td>'+(r.dev==null?'—':((r.dev>=0?'+':'')+r.dev.toFixed(2)+'%'))+'</td>'+
      '<td class="l">'+(r.exact?'✓ 战法内':(r.avgSim!=null?'△ 同股邻近日':'✕ 计划外'))+'</td></tr>';
  });
  html += '</tbody></table>';
  return html;
}
function rrInit(){
  const tg=document.getElementById('rr-toggle'), body=document.getElementById('rr-body');
  if(tg && body) tg.onclick=()=>{ body.style.display = body.style.display==='none'?'block':'none'; };
  const run=document.getElementById('rr-run'), clr=document.getElementById('rr-clear'),
        ta=document.getElementById('rr-text'), out=document.getElementById('rr-out'),
        st=document.getElementById('rr-state'), file=document.getElementById('rr-file');
  const doRun=txt=>{
    const trades=rrParse(txt);
    if(!trades.length){
      if(out) out.innerHTML='<div style="color:#ffbd9e;font-size:11px;padding:8px">未解析出有效记录，请检查格式。</div>';
      return;
    }
    try{ localStorage.setItem('sd_real', txt); }catch(e){}
    if(out) out.innerHTML=rrAnalyze(trades);
    if(st) st.textContent='已导入 '+trades.length+' 笔';
  };
  if(run) run.onclick=()=>doRun(ta?ta.value:'');
  if(clr) clr.onclick=()=>{ try{ localStorage.removeItem('sd_real'); }catch(e){}
    if(ta) ta.value=''; if(out) out.innerHTML=''; if(st) st.textContent='已清空'; };
  if(file) file.onchange=e=>{
    const f=e.target.files && e.target.files[0]; if(!f) return;
    const rd=new FileReader();
    rd.onload=()=>{ if(ta) ta.value=String(rd.result||''); doRun(ta.value); };
    rd.readAsText(f,'utf-8');
  };
  try{
    const cached=localStorage.getItem('sd_real');
    if(cached && ta){ ta.value=cached; doRun(cached); }
  }catch(e){}
}

/* ---- 日K弹窗底部：该股当日所属题材的完整梯队，点个股切换日K ---- */
function renderKLad(code, date, themeHint, trade){
  const host=document.getElementById('kpop-klad'); if(!host) return;
  const R=window.REVIEW, LF=(R.ladderFull||{})[date]||{};
  const res=themeLadderOf(date, themeHint||'', code);
  const bind=()=>{
    host.querySelectorAll('.kl-s').forEach(el=>{
      el.onclick=ev=>{ ev.stopPropagation(); showK(el.dataset.c, el.dataset.n, null, el.dataset.d); };
    });
  };
  // 该笔为盘中冲击/炸板、不在收盘涨停梯队里：把该股作为「冲击板位」补在梯队条最前
  const selfChip = (trade && !(res.arr||[]).some(s=>s.code===code))
    ? '<span class="kl-s" data-c="'+trade.code+'" data-n="'+trade.name+'" data-d="'+date+'" '+
      'title="本笔模拟买入（盘中冲击板位）">'+trade.name+' <b>'+(trade.boards||1)+'板</b>'+shapeTag(date, trade.code)+
      (trade.burst?'<span style="color:#ffd23f;font-weight:800;margin-left:3px">炸</span>':'')+'</span>'
    : '';
  if(!res.arr.length){
    host.innerHTML='<span class="kl-h">当日题材梯队</span> '+
      (res.nm?'「<span style="color:#a8ccff">'+res.nm+'</span>」 ':'')+
      '<span style="opacity:.7">'+rvDateStr(date)+' · 该题材当日无收盘涨停个股（真实梯队为空）'+
      (trade? '；本笔为盘中冲击 '+(trade.boards||1)+' 板'+(trade.burst?'后炸板回落':'')+'的模拟买入':'')+
      '</span>'+selfChip;
    bind(); return;
  }
  const sorted=res.arr.slice().sort((a,b)=>(b.boards||0)-(a.boards||0));
  let maxB=0; sorted.forEach(s=>{ if((s.boards||0)>maxB) maxB=s.boards||0; });
  host.innerHTML='<span class="kl-h">'+rvDateStr(date)+' 「'+res.nm+'」'+maxB+'板梯队 · '+
    sorted.length+' 只（点击切换日K）</span>'+selfChip+
    sorted.map(s=>'<span class="kl-s" data-c="'+s.code+'" data-n="'+s.name+'" data-d="'+date+'" '+
      'title="'+((s.t||s.time)||'')+' 封板">'+s.name+' <b>'+(s.boards||1)+'板</b>'+shapeTag(date, s.code, s.s)+
      ((s.t||s.time)?'<span class="kl-t"> '+(s.t||s.time)+'</span>':'')+'</span>').join('');
  bind();
}

/* ---- 悬停日K ---- */
function bindKPop(){
  const pop = document.getElementById('kpop');
  document.querySelectorAll('#money-list .chip').forEach(ch=>{
    ch.addEventListener('mouseenter', e=>{
      kPinned = false;                    // 换股悬停恢复跟随
      showK(ch.dataset.c, ch.dataset.n, e);
    });
    ch.addEventListener('mouseleave', e=>{
      if(kPinned) return;
      // 鼠标移入弹窗（含标题栏）→ 不隐藏，保持可拖动/查看
      if(e.relatedTarget && pop.contains(e.relatedTarget)) return;
      hideK();
    });
  });
}
/* ---- 个股日K：优先用「抓取的全窗口分片」klines/klines_N.json ---- */
/* 分片窗口覆盖到断板后至少 5 个交易日，比内嵌主包（仅近 60 根）更完整；
   主包只在分片加载失败时兜底，避免默认可视窗口被主包尾部截断。 */
const SK_BUCKET = {}, SK_BARS = {};
function skBucket(code){ let s=0; for(const c of code){ const n=+c; if(!isNaN(n)) s+=n; } return s%8; }
function stockKBars(code, atDate){
  /* v115：若已有分片数据，先用它；但分片可能被早前的「近期日期」点击缓存成主包数据
     （见下方 __frag 判定），故这里要求：带 atDate 时缓存数据必须覆盖该日，否则重新取。 */
  const cached = SK_BARS[code];
  const covers = bars => bars && bars.length && (!atDate ||
    (bars[0] && bars[bars.length-1] && atDate >= bars[0][0] && atDate <= bars[bars.length-1][0]));
  if(cached && cached.__frag && covers(cached)) return Promise.resolve(cached);
  const local = (window.REVIEW.klines||{})[code] || [];
  /* v65：主包已内嵌近 130 根活跃股尾部 —— 非空且覆盖 atDate 时用，点击秒开。
     v115 修复：历史日期（如 2017/2018 连板梯队）若该股内嵌数据只有近 130 根，
     当日 bar 根本不在其中，直接沿用会让日K窗口定位到末尾、形态判定也失效；
     此时必须走完整分片 klines_N.json。 */
  if(local.length && covers(local)){ SK_BARS[code] = local; return Promise.resolve(local); }
  if(cached && covers(cached)) return Promise.resolve(cached);
  const b = skBucket(code);
  const take = o=>{
    const frag = o && o[code];
    if(frag && frag.length){
      frag.__frag = true;                 // 标记来自分片（数组自定义属性不影响遍历/序列化）
      SK_BARS[code] = frag;
      return frag;
    }
    SK_BARS[code] = local;
    return local;
  };
  if(SK_BUCKET[b]) return Promise.resolve(take(SK_BUCKET[b]));
  /* v132 GitHub 优先：第三方托管（workbuddy 等）本地 .json 会 403 成 HTML，
     故统一先走 raw.githubusercontent（CORS 允许跨域），失败再回落本地分片；
     仅本地调试（127.0.0.1/localhost）保持先走本地。 */
  var RAW_KL = 'https://raw.githubusercontent.com/hw2421/a-share-review/main/klines/klines_'+b+'.json?v='+KVER;
  var localFirst = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
  var first = localFirst
    ? fetch('klines/klines_'+b+'.json?v='+KVER).then(r=> r.ok ? r.json() : Promise.reject(0))
    : fetch(RAW_KL).then(r=> r.ok ? r.json() : Promise.reject(0));
  return first
    .catch(()=> fetch(localFirst ? RAW_KL : 'klines/klines_'+b+'.json?v='+KVER)
                     .then(r=> r.ok ? r.json() : {}))
    .then(o=>{ SK_BUCKET[b] = o; return take(o); })
    .catch(()=>{ SK_BARS[code] = local; return local; });
}
/* ---- 实时日K：新浪日K经 CORS 代理直取（最近 120 根），与缓存按日期合并 ---- */
function sinaSym(code){
  if(code.startsWith('92')) return 'bj'+code;          // 北交所新代码
  if(/^[689]/.test(code))  return 'sh'+code;           // 沪市 / 科创 / B股
  if(/^[48]/.test(code))   return 'bj'+code;           // 北交所
  return 'sz'+code;                                    // 深市 / 创业板
}
let K_PROXIES = null;                                  // 由刷新逻辑注入（复用同一组代理）
/* ---- 实时日K①：同花顺 v6 接口 JSONP 直连（无需代理、不受跨域限制）----
   接口返回固定回调名 quotebridge_v6_line_hs_<code>_01_last({...})，
   提前注册同名全局函数即可接住数据；盘中含当日实时未收盘 K 线。 */
function thsJsonp(code, timeout){
  return new Promise(res=>{
    const sym = /^[4892]/.test(code) ? null : 'hs_'+code;   // 北交所无 v6 日K，走新浪兜底
    if(!sym){ res(null); return; }
    const CB = 'quotebridge_v6_line_'+sym+'_01_last';
    const done = v=>{ try{ delete window[CB]; }catch(e){ window[CB]=undefined; }
                      s.remove(); clearTimeout(t); res(v); };
    const s = document.createElement('script');
    const t = setTimeout(()=>done(null), timeout||8000);
    window[CB] = obj=>{
      try{
        const out = [];
        String(obj.data||'').split(';').forEach(row=>{
          const p = row.split(',');
          if(p.length<7) return;
          const b=[p[0], +p[1], +p[4], +p[3], +p[2], +p[5]];   // 日期,开,收,低,高,量
          if(/^\d{8}$/.test(b[0]) && b[1]>0) out.push(b);
        });
        done(out.length>=2 ? out : null);
      }catch(e){ done(null); }
    };
    s.onerror = ()=>done(null);
    s.src = 'https://d.10jqka.com.cn/v6/line/'+sym+'/01/last.js?r='+Date.now();
    document.head.appendChild(s);
  });
}
/* ---- 同花顺实时快照 today.js（JSONP）：只取当日 OHLC，不取涨跌幅 ----
   回调名 quotebridge_v6_line_hs_<code>_01_today；实测字段 1=日期 7=今开 8=最高
   9=最低 11=现价 13=累计量（v45 修正：旧版把 7 当昨收、8 当今开，实际 7 是今开、
   8 是最高价，导致 20261119 华东重机 +4.07% 被算成 −5.43%）。
   本接口没有昨收，涨跌幅一律用日K分片里「上一根收盘价」现算。 */
function thsTodayJsonp(code, timeout){
  return new Promise(res=>{
    const sym = /^[4892]/.test(code) ? null : 'hs_'+code;
    if(!sym){ res(null); return; }
    const CB = 'quotebridge_v6_line_'+sym+'_01_today';
    const done = v=>{ try{ delete window[CB]; }catch(e){ window[CB]=undefined; }
                      s.remove(); clearTimeout(t); res(v); };
    const s = document.createElement('script');
    const t = setTimeout(()=>done(null), timeout||7000);
    window[CB] = obj=>{
      try{
        const o = (obj||{})[sym];
        if(!o) return done(null);
        const op=+o['7'], high=+o['8'], low=+o['9'], last=+o['11'], vol=+o['13'];
        if(!(last>0)) return done(null);
        done({date:String(o['1']||''), open:op, high, low, last, vol});
      }catch(e){ done(null); }
    };
    s.onerror = ()=>done(null);
    s.src = 'https://d.10jqka.com.cn/v6/line/'+sym+'/01/today.js?r='+Date.now();
    document.head.appendChild(s);
  });
}
async function liveK(code){
  /* 优先同花顺 JSONP 直连（快且稳）；失败回落新浪经代理（北交所只有这条路） */
  const ths = await thsJsonp(code, 7000);
  if(ths && ths.length) return ths;
  const px = K_PROXIES || [
    {wrap:u=>'https://api.allorigins.win/get?url='+encodeURIComponent(u), pick:j=>(j.contents||'')},
    {wrap:u=>'https://api.allorigins.win/raw?url='+encodeURIComponent(u), pick:j=>j},
    {wrap:u=>'https://api.codetabs.com/v1/proxy?quest='+encodeURIComponent(u), pick:j=>j}
  ];
  const u = 'https://money.finance.sina.com.cn/quotes_service/api/json_v2.php/'+
    'CN_MarketData.getKLineData?symbol='+sinaSym(code)+'&scale=240&ma=no&datalen=120';
  for(let round=0; round<2; round++){
    for(const p of px){
      try{
        const r = await fetchT(p.wrap(u), 7000);
        if(!r.ok) continue;
        const j = await r.json();
        let txt = p.pick(j);
        if(typeof txt !== 'string') txt = JSON.stringify(txt);
        if(!txt || txt[0] !== '[') continue;
        const arr = JSON.parse(txt);
        if(!Array.isArray(arr) || !arr.length) continue;
        const out = arr.map(o=>[String(o.day).replace(/-/g,''), +o.open, +o.close,
                                +o.low, +o.high, +(o.volume||0)])
                       .filter(b=>b[0].length===8);
        if(out.length) return out;
      }catch(e){}
      await new Promise(rs=>setTimeout(rs, 300));
    }
  }
  return [];
}
function mergeK(old, add){
  const m = {};
  (old||[]).forEach(b=>m[b[0]]=b);
  (add||[]).forEach(b=>m[b[0]]=b);
  return Object.keys(m).sort().map(k=>m[k]);
}
/* ---- 任意悬停提示框（ECharts tooltip）可拖动：拖住提示框移到任意位置 ---- */
function tipDrag(chart){
  if(!chart || chart.__tipBound) return;
  chart.__tipBound = true;
  const off = chart.__tipOff || (chart.__tipOff = {x:0, y:0});
  const dom = chart.getDom();
  const findTip = ()=>{
    const kids = dom.children || [];
    for(let i=kids.length-1;i>=0;i--){
      const el = kids[i];
      if(el.tagName==='DIV' && el.style && el.style.position==='absolute'
         && el.style.display!=='none' && el.offsetWidth>10) return el;
    }
    return null;
  };
  let drag = null;
  dom.addEventListener('mousedown', e=>{
    const tip = findTip();
    if(!tip || !tip.contains(e.target)) return;
    drag = {x:e.clientX, y:e.clientY};
    e.preventDefault(); e.stopPropagation();
  });
  window.addEventListener('mousemove', e=>{
    if(!drag) return;
    const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
    drag.x = e.clientX; drag.y = e.clientY;
    off.x += dx; off.y += dy;
    const tip = findTip();
    if(tip){
      tip.style.left = (parseFloat(tip.style.left||0)+dx)+'px';
      tip.style.top  = (parseFloat(tip.style.top||0)+dy)+'px';
      tip.style.cursor = 'move';
    }
  });
  window.addEventListener('mouseup', ()=>{ drag=null; });
  dom.addEventListener('dblclick', ()=>{ off.x=0; off.y=0; });   // 双击复位
}
/* ---- 弹窗可拖动到任意位置（点空白/✕ 关闭）：压制弹窗 + 题材路线弹窗 ---- */
(function initPopDrag(){
  ['sup-pop','thpop'].forEach(id=>{
    const pop = document.getElementById(id);
    if(!pop) return;
    let d = null;
    pop.addEventListener('mousedown', e=>{
      if(e.target.classList.contains('popx')) return;
      if(e.target.closest && e.target.closest('.skbox,canvas')) return;   // 图内手势留给图表
      d = {x:e.clientX, y:e.clientY, l:pop.offsetLeft, t:pop.offsetTop};
      e.preventDefault();
    });
    window.addEventListener('mousemove', e=>{
      if(!d) return;
      pop.style.left = Math.max(0, Math.min(d.l + e.clientX-d.x, window.innerWidth - pop.offsetWidth))+'px';
      pop.style.top  = Math.max(0, Math.min(d.t + e.clientY-d.y, window.innerHeight - pop.offsetHeight))+'px';
    });
    window.addEventListener('mouseup', ()=>{ d = null; });
    document.addEventListener('mousedown', e=>{
      if(pop.style.display !== 'block') return;
      if(pop.contains(e.target)) return;
      /* v92 层级返回：日K(kpop)及其上层画面(分时mppop/交接hdpop)是叠加在第二层浮层之上的子画面，
         点它们内部（含关闭✕与拖动）不算点击第二层外部，避免关日K时把第二层一起关掉跨级跳回第一层。 */
      if(['kpop','mppop','hdpop'].some(cid=>{
        const cp=document.getElementById(cid);
        return cp && cp.style.display==='block' && cp.contains(e.target);
      })) return;
      if(id==='sup-pop' && e.target.closest && e.target.closest('.sup-cell')) return;  // 交给单元格点击重新打开
      if(id==='thpop' && e.target.closest && e.target.closest('.tcard')) return;       // 交给题材卡点击重新打开
      pop.style.display = 'none';
    });
  });
})();
/* ---- 叠加前龙：把「最近一个空间压制股」的日K按日期对齐叠到当前空间龙头日K上 ----
   前龙用独立右轴（各自价格刻度）+ 半透明紫色蜡烛，避免不同价格量级互相压扁；
   金色虚线标出前龙断板日，tooltip 同时给出两条 K 的当日涨跌幅。 */
let K_OVERLAY = null;                 // {owner, code, name, breakDate, bars}
let _SPACE_CODES = null;
function isSpaceLeader(code){
  if(!_SPACE_CODES){
    _SPACE_CODES = new Set();
    (window.REVIEW.stages||[]).forEach(d=>
      (d.spaceFull||[]).forEach(s=>_SPACE_CODES.add(s.code)));
  }
  return _SPACE_CODES.has(code);
}
function prevLeaderOf(code, atDate){
  if(!isSpaceLeader(code)) return null;
  const R = window.REVIEW, at = atDate || R.today;
  let pick = null;
  for(const d of R.stages){
    if(d.date > at) break;
    const ss = (d.suppressStocks||[]).filter(s=>s.code && s.code!==code)
                 .sort((a,b)=>(b.boards||0)-(a.boards||0));
    if(ss.length) pick = {code:ss[0].code, name:ss[0].name,
                          boards:ss[0].boards, breakDate:ss[0].breakDate, date:d.date};
  }
  return pick;
}
async function togglePrevLeader(code, name, atDate, prev){
  if(K_OVERLAY){ K_OVERLAY = null; }
  else{
    let bars = [];
    try{ bars = await stockKBars(prev.code, atDate) || []; }catch(e){}
    if(!bars.length) bars = (window.REVIEW.supKlines||{})[prev.code+'_'+prev.breakDate] || [];
    const cur = await stockKBars(code, atDate) || [];
    const cd = new Set(cur.map(b=>b[0]));
    if(!bars.some(b=>cd.has(b[0]))){
      toast('前龙「'+prev.name+'」的日K与当前窗口无重叠交易日，无法叠加');
      return;
    }
    K_OVERLAY = {owner:code, code:prev.code, name:prev.name,
                 breakDate:prev.breakDate, bars:bars};
  }
  // e=null 保持弹窗原位置重绘
  showK(code, name, null, atDate);
}
/* ================= v51：点日K蜡烛 → 该日分时走势 =================
   数据源：腾讯 day/query（JSONP 全局回调，覆盖最近约5个交易日，含每日分时价+累计量+累计额）；
   更早日期回退新浪 1分钟K线（经代理，覆盖最近约4日）；两者都无则给出明确提示。
   分时图只画「价格线 + 均价线 + 成交量」，tooltip 仅时间/价格/涨幅——不展示开收价浮窗。 */
let MP_CHART=null, MP_LAST={code:'',name:'',date:''};
function thsDayMinute(code, timeout){
  /* 腾讯多日分时：_var=NAME 是「赋值式」JSONP（NAME={...} 直接覆盖全局变量），
     不是函数名回调——故用轮询检测 window[NAME] 从 null 变为数据对象。
     返回 [{date:'20261119', data:['HHMM price cumVol cumAmt',...]},...] */
  return new Promise(res=>{
    const CB='winMinCB_'+code+'_'+Math.floor(Math.random()*1e6);
    const sym=(/^[689]/.test(code)?'sh':/^[48]/.test(code)?'bj':'sz')+code;
    window[CB]=null;
    const s=document.createElement('script');
    let finished=false;
    const cleanup=()=>{ try{ delete window[CB]; }catch(e){ window[CB]=undefined; } s.remove(); };
    const done=v=>{ if(finished) return; finished=true; clearTimeout(timer); clearInterval(poll);
                    cleanup(); res(v); };
    const parse=obj=>{
      try{
        const d=(obj&&obj.data&&obj.data[sym]&&obj.data[sym].data)||[];
        if(!d.length) return done(null);
        const out=d.map(day=>{
          const pts=(day.data||[]).map(line=>{
            const p=String(line).trim().split(/\s+/);
            return {t:p[0], price:+p[1], vol:+(p[2]||0), amt:+(p[3]||0)};
          }).filter(x=>/^\d{4}$/.test(x.t)&&x.price>0);
          return {date:String(day.date), pts:pts};
        }).filter(x=>x.pts.length);
        done(out.length?out:null);
      }catch(err){ done(null); }
    };
    const poll=setInterval(()=>{ if(window[CB] && typeof window[CB]==='object') parse(window[CB]); },60);
    const timer=setTimeout(()=>done(null), timeout||8000);
    s.onerror=()=>done(null);
    s.src='https://web.ifzq.gtimg.cn/appstock/app/day/query?code='+sym+'&_var='+CB+'&r='+Date.now();
    document.head.appendChild(s);
  });
}
async function sinaMinute(code, date, timeout){
  /* 新浪 1分钟K线兜底：近约4个交易日；按 date 过滤聚合成分时点 */
  const days=await (async()=>{
    const px=K_PROXIES||[
      {wrap:u=>'https://api.allorigins.win/get?url='+encodeURIComponent(u),pick:j=>(j.contents||'')},
      {wrap:u=>'https://api.allorigins.win/raw?url='+encodeURIComponent(u),pick:j=>j},
      {wrap:u=>'https://api.codetabs.com/v1/proxy?quest='+encodeURIComponent(u),pick:j=>j}
    ];
    const u='https://quotes.sina.cn/cn/api/json_v2.php/CN_MarketDataService.getKLineData?symbol='+
      sinaSym(code)+'&scale=1&datalen=1023';
    for(const p of px){
      try{
        const r=await fetchT(p.wrap(u),timeout||7000); if(!r.ok) continue;
        let txt=p.pick(await r.json()); if(typeof txt!=='string') txt=JSON.stringify(txt);
        if(!txt||txt[0]!=='[') continue;
        const arr=JSON.parse(txt); if(!Array.isArray(arr)||!arr.length) continue;
        return arr;
      }catch(e){}
    }
    return [];
  })();
  const key=date.slice(0,4)+'-'+date.slice(4,6)+'-'+date.slice(6,8);
  const rows=days.filter(o=>String(o.day||'').slice(0,10)===key);
  if(!rows.length) return null;
  let cv=0,ca=0;
  const pts=rows.map(o=>{
    const t=String(o.day).slice(11,16).replace(':','');
    const price=+o.close, vol=+(o.volume||0);
    cv+=vol; ca+=price*vol;
    return {t:t, price:price, vol:cv, amt:ca};
  }).filter(x=>/^\d{4}$/.test(x.t)&&x.price>0);
  return pts.length?{date:date,pts:pts}:null;
}
/* v58：东方财富分钟K线兜底（CORS 直连、无需代理）。
   klt=1 仅当日最近 120 根；klt=5 覆盖最近约 31 个交易日 —— 超出腾讯(~5日)/
   新浪(~4日)范围的历史日期用 5 分钟K线聚合成「近似分时」（价格线+均价线+量）。 */
async function emMinuteK(code, klt, timeout){
  const sec=/^[689]/.test(code)?'1.'+code:'0.'+code;
  const u='https://push2his.eastmoney.com/api/qt/stock/kline/get?secid='+sec+
    '&klt='+klt+'&fqt=0&beg=0&end=20500101&fields1=f1,f2,f3,f4,f5&fields2=f51,f52,f53,f54,f55,f56,f57&lmt=1000000';
  try{
    const r=await fetchT(u, timeout||8000);
    if(!r.ok) return null;
    const j=await r.json();
    const ks=(j&&j.data&&j.data.klines)||[];
    if(!ks.length) return null;
    const days={};
    ks.forEach(row=>{
      const p=row.split(',');
      if(p.length<7) return;
      const d=p[0].slice(0,10).replace(/-/g,'');
      const t=p[0].slice(11,13)+p[0].slice(14,16);
      const price=+p[3];
      if(!(/^\d{8}$/.test(d))||!/^\d{4}$/.test(t)||!(price>0)) return;
      (days[d]||(days[d]=[])).push({t:t, price:price, vol:+p[5]||0, amt:(+p[6]||0)});
    });
    return Object.keys(days).sort().map(d=>{
      let cv=0, ca=0;
      const pts=days[d].map(p=>{
        cv+=p.vol; ca+=p.amt;
        return {t:p.t, price:p.price, vol:cv, amt:ca};
      });
      return {date:d, pts:pts};
    });
  }catch(e){ return null; }
}
async function showMinute(code, name, date, ev){
  MP_LAST={code:code,name:name,date:date};
  const pop=document.getElementById('mppop');
  document.getElementById('mppop-t').innerHTML='<b>'+name+'</b> '+
    '<small>'+fmtDate(date)+' 分时走势 · 价格线 / 均价线 / 成交量（点日K蜡烛切换）</small>';
  document.getElementById('mppop-note').textContent='加载分时数据…';
  pop.style.display='block';
  // 定位：偏右下，避开日K弹窗
  const W=window.innerWidth,H=window.innerHeight;
  let x=(ev&&ev.clientX!=null?ev.clientX:W*0.42)+20, y=(ev&&ev.clientY!=null?ev.clientY:H*0.3)-30;
  x=Math.max(8,Math.min(x,W-pop.offsetWidth-8)); y=Math.max(8,Math.min(y,H-pop.offsetHeight-8));
  pop.style.left=x+'px'; pop.style.top=y+'px';
  if(!MP_CHART) MP_CHART=echarts.init(document.getElementById('mppop-c'),null,{renderer:'canvas'});
  else MP_CHART.resize();
  // 腾讯多日分时命中该日
  let dayData=null, src='腾讯分时', prevFromMulti=null;
  const multi=await thsDayMinute(code, 8000);
  if(multi){
    const mi=multi.findIndex(x=>x.date===date);
    if(mi>=0){ dayData=multi[mi];
      // 多日分时里前一交易日的「收盘分价」= 本日昨收（比分时首价更准）
      if(mi+1<multi.length && multi[mi+1].pts.length)
        prevFromMulti=multi[mi+1].pts[multi[mi+1].pts.length-1].price;
    }
  }
  if(!dayData){ dayData=await sinaMinute(code,date,7000); src='新浪1分钟K线'; }
  if(!dayData || !dayData.pts.length){
    const em1=await emMinuteK(code,1,8000);
    const h1=em1&&em1.find(x=>x.date===date);
    if(h1&&h1.pts.length){ dayData=h1; src='东财1分钟K线'; }
  }
  if(!dayData || !dayData.pts.length){
    const em5=await emMinuteK(code,5,8000);
    const h5=em5&&em5.find(x=>x.date===date);
    if(h5&&h5.pts.length){ dayData=h5; src='东财5分钟K线（近似分时 · 约31个交易日内）'; }
  }
  if(!dayData || !dayData.pts.length){
    document.getElementById('mppop-note').textContent=
      '该日（'+fmtDate(date)+'）超出分时数据源范围（腾讯约5日 / 新浪约4日 / 东财1分钟当日 / '+
      '东财5分钟约31个交易日；更早历史分时无公开免费接口，同花顺不提供历史分时下载），请以日K为准。';
    MP_CHART.clear();
    return;
  }
  const pts=dayData.pts;
  // 昨收优先级：多日分时的前一日收盘 > 日K上一根收盘 > 分时首价
  let prevClose=prevFromMulti;
  if(!prevClose){
    const kb=(window.REVIEW.klines||{})[code]||[];
    for(let i=0;i<kb.length;i++){ if(kb[i][0]===date && i>0){ prevClose=kb[i-1][2]; break; } }
  }
  const base=prevClose||pts[0].price;
  const labels=pts.map(p=>p.t.slice(0,2)+':'+p.t.slice(2));
  const price=pts.map(p=>p.price);
  // 均价 = 累计成交额 / 累计成交量（腾讯量单位为手，额为元；新浪量*价为元，统一按比例）——用相对值即可
  const avg=pts.map(p=> p.vol>0 ? +(p.amt/p.vol/100).toFixed(3) : p.price);
  // 分时成交量：相邻累计量之差
  const volBar=pts.map((p,i)=> i===0?p.vol:Math.max(0,p.vol-pts[i-1].vol));
  const upC='#f5455c', dnC='#2ebd85';
  const priceColor=price[price.length-1]>=base?upC:dnC;
  // 注意：tooltip 只显示 时间/价格/涨幅，绝不含开收价（用户口径）
  MP_CHART.setOption({
    backgroundColor:'transparent',
    animation:false,
    tooltip:{trigger:'axis',axisPointer:{type:'line',lineStyle:{color:'#7f8ea6',type:'dashed'}},
      backgroundColor:'#1c2740',borderColor:'#33456a',textStyle:{color:'#e6eef8',fontSize:11},
      formatter:p=>{
        if(!p||!p.length) return '';
        const i=p[0].dataIndex, pr=price[i];
        const chg=(pr/base-1)*100;
        return labels[i]+'<br/>价格 <b style="color:'+(chg>=0?upC:dnC)+'">'+pr.toFixed(2)+
          '</b> <span style="color:'+(chg>=0?upC:dnC)+'">'+(chg>=0?'+':'')+chg.toFixed(2)+'%</span>';
      }},
    axisPointer:{link:[{xAxisIndex:'all'}]},
    grid:[{left:46,right:46,top:16,height:'58%'},{left:46,right:46,top:'76%',height:'16%'}],
    xAxis:[
      {type:'category',data:labels,gridIndex:0,axisLabel:{show:false},axisTick:{show:false},
       axisLine:{lineStyle:{color:'#2b3a56'}}},
      {type:'category',data:labels,gridIndex:1,
       axisLabel:{color:'#78849a',fontSize:9,interval:Math.max(0,Math.floor(labels.length/6))},
       axisTick:{show:false},axisLine:{lineStyle:{color:'#2b3a56'}}}
    ],
    yAxis:[
      {scale:true,gridIndex:0,splitNumber:4,axisLabel:{color:'#78849a',fontSize:9,
        formatter:v=>v.toFixed(2)},splitLine:{lineStyle:{color:'#18202f'}}},
      {scale:true,gridIndex:1,splitNumber:2,axisLabel:{show:false},splitLine:{show:false}}
    ],
    series:[
      {name:'价格',type:'line',xAxisIndex:0,yAxisIndex:0,data:price,showSymbol:false,
       lineStyle:{color:priceColor,width:1.6},areaStyle:{color:priceColor,opacity:0.08},
       markLine:{silent:true,symbol:'none',label:{show:true,formatter:'昨收 '+base.toFixed(2),
         position:'end',color:'#78849a',fontSize:9},
         lineStyle:{color:'#7f8ea6',type:'dashed',width:1},data:[{yAxis:base}]}},
      {name:'均价',type:'line',xAxisIndex:0,yAxisIndex:0,data:avg,showSymbol:false,
       lineStyle:{color:'#f0b90b',width:1.1}},
      {name:'成交量',type:'bar',xAxisIndex:1,yAxisIndex:1,data:volBar,
       itemStyle:{color:p=>i_color(p.dataIndex,price,base)}}
    ]
  },{notMerge:true});
  function i_color(i,pr,base){ return pr[i]>=base?upC:dnC; }
  document.getElementById('mppop-note').textContent=
    '数据源：'+src+' · 昨收基准 '+(prevClose?prevClose.toFixed(2):'取分时首价')+
    ' · 均价线=累计成交额÷累计成交量 · 点日K其他蜡烛切换日期';
}
(async function initMpPop(){
  const pop=document.getElementById('mppop'), bar=document.getElementById('mppop-t');
  document.getElementById('mppop-x').onclick=()=>{ pop.style.display='none'; };
  let drag=null;
  const down=(x,y)=>{ drag={dx:x-pop.offsetLeft,dy:y-pop.offsetTop}; };
  bar.addEventListener('mousedown',e=>{ down(e.clientX,e.clientY); e.preventDefault(); });
  bar.addEventListener('touchstart',e=>{ const t=e.touches[0]; down(t.clientX,t.clientY); },{passive:true});
  window.addEventListener('mousemove',e=>{
    if(!drag) return;
    const W=window.innerWidth,H=window.innerHeight;
    pop.style.left=Math.max(0,Math.min(e.clientX-drag.dx,W-pop.offsetWidth))+'px';
    pop.style.top=Math.max(0,Math.min(e.clientY-drag.dy,H-pop.offsetHeight))+'px';
  });
  window.addEventListener('mouseup',()=>{ drag=null; });
})();
async function showK(code, name, e, atDate, trade){
  // 切换到别的个股时清空叠加（前龙是相对当前龙头的）
  if(K_OVERLAY && K_OVERLAY.owner !== code) K_OVERLAY = null;
  let K = await stockKBars(code, atDate);
  lastK = {code, name, atDate};
  // 实时口径：用新浪最新日K覆盖缓存尾部（刷新键 / 每半小时自动）
  if(LIVE_K){
    const lb = await liveK(code);
    if(lb.length) K = mergeK(K, lb);
  }
  const pop = document.getElementById('kpop');
  if(!K || !K.length){
    toast('「'+name+'」暂无日K数据（可能退市 / 新股上市不足 / 数据源缺失）');
    return;
  }
  const dates = K.map(r=>r[0]);
  const ohlc = K.map(r=>[r[1], r[2], r[3], r[4]]);
  const prev = prevLeaderOf(code, atDate);
  const ovBtn = document.getElementById('kov-btn');
  document.getElementById('kpop-t').innerHTML =
    '<b>'+name+'</b>'+shapeTag(atDate||'', code)+' <small>日K（不复权）· 共'+K.length+'根</small>'+
    '<span class="gaplegend" title="连板缺口：连续两日涨停（昨、今均封板）且当日最低价＞昨日收盘价（昨涨停价），黄色带为缺口区间"><i></i>缺口</span>'+
    (K_OVERLAY && K_OVERLAY.owner===code ?
      '<span class="ovnote">叠加：'+K_OVERLAY.name+'（紫色 · 右轴）</span>' : '');
  if(prev){
    ovBtn.style.display = 'block';
    ovBtn.textContent = K_OVERLAY ? '✕ 取消前龙' : '＋ 叠加前龙 '+prev.name;
    ovBtn.classList.toggle('on', !!K_OVERLAY);
    ovBtn.title = K_OVERLAY ? '取消叠加，只显示 '+name+' 日K' :
      '叠加最近一个空间压制股 '+prev.name+'（'+fmtDate(prev.breakDate)+' 断板）的日K';
    ovBtn.onmousedown = ev=>ev.stopPropagation();
    ovBtn.ontouchstart = ev=>ev.stopPropagation();
    ovBtn.onclick = ev=>{ ev.stopPropagation(); togglePrevLeader(code, name, atDate, prev); };
  } else {
    ovBtn.style.display = 'none';
    ovBtn.onclick = null;
  }
  pop.style.display='block';
  positionK(e);
  fitK();                               // v68：按视口收口，避免K线看不全
  if(!kChart){
    kChart = echarts.init(document.getElementById('kpop-c'), null, {renderer:'canvas'});
  } else {
    kChart.resize();
  }
  // 自动定位窗口到目标日期附近（默认当日，可再拖动查看前后区间）
  const target = atDate || window.REVIEW.today;
  let idx = K.length-1;
  if(target){
    if(target < dates[0]) idx = 0;   // 目标日早于该股日K起点：定位到最早一根，避免跳到末尾
    else{
      idx = 0;
      for(let i=0;i<K.length;i++){ if(dates[i] <= target) idx = i; else break; }
    }
  }
  // 用户口径：所有抓取的日K至少要显示到「断板后 5 个交易日」。
  // 按点击日找所属连板周期（start<=at<=last，否则取之前最近一次），把窗口右端
  // 拉到该周期最后涨停日之后第 6 个交易日（= 断板日 + 5 天）。
  let z1 = Math.min(K.length-1, idx+12);
  const runs = (window.REVIEW.stockBreak||{})[code] || [];
  const at = target || dates[idx];
  let pick = null;
  for(const r of runs){
    if(r[0] <= at && at <= r[1]){ pick = r; break; }
    if(r[1] < at && (!pick || r[1] > pick[1])) pick = r;
  }
  if(pick && pick[2] > at){
    let hit = -1;
    for(let i=idx; i<K.length; i++){ if(dates[i] >= pick[2]){ hit = i; break; } }
    z1 = Math.max(z1, hit >= 0 ? hit : K.length-1);
  }
  // v17：右端必须覆盖「模拟卖出日 S」+2，确保 B / S 两个买卖点都在可视窗口内
  // （此前只锚定断板后 5 天，长持仓交易的 S 会被切在窗口右侧，看起来「显示不全」）。
  const sellIdx = (trade && trade.sellD) ? dates.indexOf(trade.sellD) : -1;
  if(sellIdx >= 0) z1 = Math.min(K.length-1, Math.max(z1, sellIdx+2));
  // 窗口按正常比例显示，不把蜡烛压扁：约 50 根；跨度大时自适应放宽到覆盖 B→S 全过程，
  // 上限 90 根避免一次塞太多。底部另有可见缩放条，可任意拖动 / 缩放看全貌。
  const KSPAN = 50;
  let z0 = Math.max(0, z1 - KSPAN);
  if(z0 > idx-4) z0 = Math.max(0, idx-4);          // 买点前至少留 4 根上下文
  if(z1 - z0 > 90) z0 = Math.max(0, z1 - 90);      // 最多 90 根，蜡烛保持清晰
  // 前龙日K按日期对齐到当前 X 轴：缺失交易日填 '-'，ECharts 蜡烛图自动留空
  const OV = K_OVERLAY;
  const ovMap = {};
  if(OV) (OV.bars||[]).forEach(b=>{ if(b && b.length>=5) ovMap[b[0]] = b; });
  const ovOhlc = OV ? dates.map(dt=>{
    const b = ovMap[dt];
    return b ? [b[1], b[2], b[3], b[4]] : ['-','-','-','-'];
  }) : [];
  const ovHas = !!(OV && ovOhlc.some(x=>x[0]!=='-'));
  const rightPad = ovHas ? 54 : 10;
  // 成交量（第六列），无数据时只画K线
  const vols = K.map(r=> r.length>5 ? (r[5]||0) : 0);
  const hasVol = vols.some(v=>v>0);
  const grid = hasVol
    ? [{left:44,right:rightPad,top:26,height:'56%'},
       {left:44,right:rightPad,top:'72%',height:'15%'}]
    : [{left:40,right:ovHas?54:8,top:30,bottom:22}];
  /* 图标：骷髅头用内联 SVG（不依赖 emoji 字体）；1 个=跌停，2 个=天地板/炸板大跌 */
  const skullSvg = two =>
    'image://data:image/svg+xml;charset=utf8,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="'+(two?38:20)+'" height="20" viewBox="0 0 '+
      (two?38:20)+' 20">'+
      (two ? '<g>'+skullPath(0)+'</g><g transform="translate(18,0)">'+skullPath(0)+'</g>' : skullPath(0))+
      '</svg>');
  function skullPath(){
    return '<path fill="#e8eef8" d="M10 1C5.3 1 2 4.4 2 8.6c0 2.3 1.1 4.2 2.8 5.4V17'+
      'c0 .5.4.8.9.8h8.6c.5 0 .9-.3.9-.8v-3c1.7-1.2 2.8-3.1 2.8-5.4C18 4.4 14.7 1 10 1z"/>'+
      '<circle cx="7" cy="9" r="1.9" fill="#0a0e16"/><circle cx="13" cy="9" r="1.9" fill="#0a0e16"/>'+
      '<path fill="#0a0e16" d="M10 11.6l-1 2.1h2z"/>'+
      '<path stroke="#0a0e16" stroke-width="1.3" d="M7.6 15v2.4M10 15v2.4M12.4 15v2.4"/>';
  }
  /* markPoint：原有金色箭头 + 模拟买卖点 + 骷髅头 */
  const kMarks = [{coord:[dates[idx], K[idx][4]], symbol:'arrow', symbolRotate:180,
    symbolSize:13, symbolOffset:[0,'-90%'], itemStyle:{color:'#b8860b'}}];
  if(trade){
    if(dates.indexOf(trade.d) >= 0) kMarks.push({
      coord:[trade.d, trade.buy], symbol:'circle', symbolSize:9,
      itemStyle:{color:'#f5455c', borderColor:'#fff', borderWidth:1.2},
      label:{show:true, formatter:'B', position:'bottom', distance:4,
             color:'#fff', fontSize:12, fontWeight:'bold'}});
    if(trade.sellD && dates.indexOf(trade.sellD) >= 0) kMarks.push({
      coord:[trade.sellD, trade.sell], symbol:'circle', symbolSize:9,
      itemStyle:{color:'#2ebd85', borderColor:'#fff', borderWidth:1.2},
      label:{show:true, formatter:'S', position:'top', distance:4,
             color:'#fff', fontSize:12, fontWeight:'bold'}});
  }
  const KM = (window.REVIEW.kMarks||{})[code] || {};
  dates.forEach((dt,i)=>{
    const lv = KM[dt];
    if(!lv) return;
    kMarks.push({coord:[dt, K[i][3]], symbol:skullSvg(lv===2),
      symbolSize:lv===2?[30,15]:[15,15], symbolOffset:[0,11],
      itemStyle:{opacity:1}, label:{show:false}});
  });
  /* 任意个股日K：图上凡是「符合某模拟战法买入条件」的交易日，用半透明字体标出战法与逻辑 */
  const RV_BY_CODE = (window.__RVBYCODE || (window.__RVBYCODE = (()=>{
    const idx = {}, rv = window.REVIEW.review||{};
    Object.keys(rv).forEach(m=>(rv[m]||[]).forEach(t=>{
      (idx[t.code] = idx[t.code] || []).push({d:t.d, m, why:t.why||''});
    }));
    Object.keys(idx).forEach(c=>idx[c].sort((a,b)=>a.d.localeCompare(b.d)));
    return idx;
  })()));
  const rvHits = (RV_BY_CODE[code] || []).filter(h=>dates.indexOf(h.d)>=0);
  rvHits.forEach(h=>{
    const bi = dates.indexOf(h.d);
    kMarks.push({coord:[h.d, K[bi][4]], symbol:'circle', symbolSize:5,
      itemStyle:{color:'rgba(240,185,11,.45)'},
      label:{show:true, formatter:RV_MSHORT[h.m]||h.m, position:'top', distance:7,
             color:'rgba(255,224,138,.55)', fontSize:9, fontWeight:'bold'}});
  });
  const rvGraphic = rvHits.length ? [{
    type:'group', left:12, top:32,
    children: rvHits.slice(-3).map((h,i)=>({
      type:'text', left:0, top:i*16,
      style:{text:fmtDate(h.d)+' '+(RV_MSHORT[h.m]||h.m)+'｜'+(h.why||'符合买入条件'),
             fill:'rgba(255,255,255,.42)', font:'11px sans-serif'}}))
  }] : [];
  /* v70：日K上的赚钱效应标记（👛 买入日 / ✔ 赚钱日 / ✘ 亏钱日）已取消显示 */
  /* v142：跳空缺口标记——只在「连续涨停（连板）」时标：缺口当天与前一日均封涨停板。
     涨停口径对齐后端 _up_shape / _lim_of：收盘价 ≥ round(昨收*(1+lim),2) - 0.011，
     lim：ST 5% / 创业板科创板 20% / 北交所 30% / 其它 10%（按代码与名称判定）。
     缺口口径不变：今低 K[i][3] > 昨收 K[i-1][2] (=昨涨停价)，容差 1-0.0004。
     只标可视窗口 [z0,z1] 内、且连板的缺口，避免把普通高开/首板也标成缺口。 */
  const GAP_LIM = (()=>{
    const c = String(code), nm = String(name||'').toUpperCase();
    if(nm.indexOf('ST')>=0) return .05;
    if(c.indexOf('30')===0 || c.indexOf('688')===0) return .20;
    if(/^(8|4|92)/.test(c)) return .30;
    return .10;
  })();
  const isLimitUp = (bar, prevClose) => {
    if(!bar || !prevClose || !bar[2]) return false;
    const limPrice = Math.round(prevClose*(1+GAP_LIM)*100)/100;
    return bar[2] >= limPrice - 0.011;   // 收盘在涨停价（容差同后端 .011）
  };
  const gapAreas = [];
  for(let i=Math.max(2,z0); i<=z1 && i<K.length; i++){
    const prevClose = K[i-1][2], todayLow = K[i][3];
    // 连板：第 i-1、i 两日都封涨停（i-1 的涨停以其前收 K[i-2][2] 为基准）
    const upPrev = isLimitUp(K[i-1], K[i-2] && K[i-2][2]);
    const upToday = isLimitUp(K[i], prevClose);
    if(upPrev && upToday && prevClose>0 && todayLow > prevClose*(1-0.0004)){
      gapAreas.push([
        {xAxis:dates[i-1], yAxis:prevClose,
         itemStyle:{color:'rgba(255,214,64,.16)', borderColor:'rgba(255,214,64,.55)', borderWidth:1}},
        {xAxis:dates[i],   yAxis:todayLow}
      ]);
      // 缺口K线最低点加「缺」字标，窄区间下也能一眼看到
      kMarks.push({coord:[dates[i], todayLow], symbol:'triangle', symbolRotate:180,
        symbolSize:7, symbolOffset:[0,9],
        itemStyle:{color:'#f0c23c'},
        label:{show:true, formatter:'缺', position:'bottom', distance:2,
               color:'#ffd640', fontSize:9, fontWeight:'bold'}});
    }
  }
  const TIPOFF = kChart.__tipOff || (kChart.__tipOff = {x:0, y:0});
  kChart.setOption({
    backgroundColor:'transparent',
    graphic:rvGraphic,
    grid:grid,
    dataZoom:[
      /* v37：filterMode 必须是 weakFilter —— 之前是 'none'，数据不裁剪，
         全部 K 线按原始网格渲染，窗口选 50 根时每根蜡烛只占 ~1px，
         整图被压成细线（「不是原比例、看不清」的根因）。
         weakFilter 让窗口内蜡烛撑满图宽，宽度随缩放自适应，与同花顺一致。 */
      {type:'inside', xAxisIndex:[0,1], moveOnMouseWheel:true, moveOnMouseMove:true,
        zoomOnMouseWheel:true, filterMode:'weakFilter',
        startValue:dates[z0], endValue:dates[z1]},
      // v17：可见缩放条 —— 明确告知可拖动看全貌，解决「日K显示不全 / 被压缩」的困扰
      {type:'slider', xAxisIndex:[0,1], filterMode:'weakFilter',
        startValue:dates[z0], endValue:dates[z1],
        bottom:2, height:13, showDetail:false, showDataShadow:false, brushSelect:false,
        borderColor:'#2b3a56', backgroundColor:'rgba(16,24,42,.85)',
        fillerColor:'rgba(61,139,255,.18)', handleSize:'80%',
        handleStyle:{color:'#78b0ff',borderColor:'#78b0ff'},
        moveHandleStyle:{color:'#78b0ff'}, textStyle:{color:'#78849a',fontSize:9}}
    ],
    axisPointer:{link:[{xAxisIndex:'all'}], label:{backgroundColor:'#1c2740'}},
    xAxis:[
      {type:'category',data:dates,gridIndex:0,
       axisLabel:{show:false},axisTick:{show:false},
       axisLine:{lineStyle:{color:C.line}},
       axisPointer:{label:{show:false}}},
      {type:'category',data:dates,gridIndex:hasVol?1:0,
       axisLabel:{color:C.dim2,fontSize:9,
         interval:Math.max(0,Math.floor(dates.length/4)),
         formatter:v=>v.slice(4,6)+'-'+v.slice(6,8)},
       axisLine:{lineStyle:{color:C.line}},axisTick:{show:false}}
    ],
    yAxis:[
      {scale:true,gridIndex:0,axisLabel:{color:C.dim2,fontSize:9},
       splitLine:{lineStyle:{color:'#18202f'}}},
      {scale:true,gridIndex:1,splitNumber:2,axisLabel:{show:false},
       splitLine:{show:false},name:hasVol?'量':'',nameTextStyle:{color:C.dim2,fontSize:9}},
      // 前龙独立右轴：各自价格刻度，避免与当前龙头价格量级不同被压扁
      ...(ovHas ? [{scale:true,gridIndex:0,position:'right',
        axisLabel:{color:'#b07cf0',fontSize:9},splitLine:{show:false},
        axisLine:{lineStyle:{color:'#b07cf0'}},axisTick:{show:false}}] : [])
    ],
    // 用户口径：悬浮涨跌幅不再用浮窗显示（tooltip 关闭），改由下方 K 线 label
    // 以半透明小字直接标在每根蜡烛上方，重叠自动避让，不遮挡K线。
    tooltip:{show:false},
    series:[
      {type:'candlestick',xAxisIndex:0,yAxisIndex:0,data:ohlc,
       barMaxWidth:22, barMinWidth:5,   // v17：蜡烛宽度有下限，窗口内根数多也不压成细线
       itemStyle:{color:'#f5455c',color0:'#2ebd85',borderColor:'#f5455c',borderColor0:'#2ebd85'},
       // 涨跌幅：半透明字体直接标在K线上方（不再是悬浮浮窗），重叠自动避让
       label:{show:true, position:'top', distance:2, fontSize:9,
         color:'rgba(226,235,250,.5)',
         formatter:p=>{
           const i=p.dataIndex;
           if(i<=0 || !K[i] || !K[i-1] || !K[i-1][2]) return '';
           const ch=(K[i][2]/K[i-1][2]-1)*100;
           return (ch>0?'+':'')+ch.toFixed(1)+'%';
         }},
       labelLayout:{hideOverlap:true},
       // 当日标记：金色箭头指向该日K线高点 + 纵向虚线定位
       markPoint:{silent:true, data:kMarks},
       markLine:{silent:true, symbol:'none', label:{show:false},
         data:[{xAxis:dates[idx]}],
         lineStyle:{color:'rgba(184,134,11,.55)', type:'dashed', width:1}},
       // v142：连板跳空缺口色带（昨收→今低），仅连续涨停日标注
       markArea:{silent:true, animation:false,
         label:{show:false},
         data:gapAreas}},
      {type:'bar',xAxisIndex:1,yAxisIndex:1,data:hasVol?vols:[],
       barWidth:'62%',silent:true,
       itemStyle:{color:p=>{
         const i=p.dataIndex;
         return i>0 && K[i][2]<K[i-1][2] ? '#2ebd85' : '#f5455c';
       }}},
      // 前龙：半透明紫色蜡烛（窄于主股，套在同一类目位置）+ 断板日紫色虚线
      ...(ovHas ? [{type:'candlestick',name:'前龙 '+OV.name,
        xAxisIndex:0,yAxisIndex:2,data:ovOhlc,barWidth:'40%',
        itemStyle:{color:'rgba(176,124,240,.34)',color0:'rgba(176,124,240,.34)',
                   borderColor:'#c9a6ff',borderColor0:'#c9a6ff',borderWidth:1.2},
        markLine:{silent:true,symbol:'none',
          label:{show:true,formatter:'前龙断板',position:'start',distance:4,
                 color:'#c9a6ff',fontSize:9},
          lineStyle:{color:'rgba(176,124,240,.65)',type:'dashed',width:1},
          data: dates.indexOf(OV.breakDate)>=0 ? [{xAxis:OV.breakDate}] : []}
      }] : [])
    ]
  }, {notMerge:true});
  renderKLad(code, target || dates[idx], trade && trade.theme, trade);
  tipDrag(kChart);
  /* v51：点日K任一蜡烛 → 弹该日分时走势（只显示时间/价格/涨幅，无开收价浮窗） */
  if(!kChart.__mpBound){
    kChart.__mpBound=true;
    kChart.on('click', p=>{
      if(p && p.seriesType==='candlestick' && p.dataIndex!=null){
        const dd=dates[p.dataIndex];
        if(dd) showMinute(code, name, dd, p.event && p.event.event);
      }
    });
  }
}
/* 视口坐标 / 尺寸（弹窗定位与拖动用） */
function landXY(e){ return [e.clientX, e.clientY]; }
function landWH(){ return [window.innerWidth, window.innerHeight]; }
function positionK(e){
  const pop = document.getElementById('kpop');
  // e=null 表示「重绘已打开的K图」（刷新 / 每半小时自动更新）：保持原来的位置，不重新定位
  if(!e || e.clientX==null || e.clientY==null) return;
  const [cx, cy] = landXY(e);
  const [W, H] = landWH();
  /* v79：弹窗向右靠齐（贴视口右缘），纵向跟随点击位置 */
  let x = W - pop.offsetWidth - 10;
  let y = cy-140;
  x = Math.max(8, Math.min(x, W-pop.offsetWidth-8));
  y = Math.max(8, Math.min(y, H-pop.offsetHeight-8));
  pop.style.left = x+'px'; pop.style.top = y+'px';
}
/* v68：日K浮层按视口收口——高度/宽度不超出可视区，位置夹回画面内，图表跟着重算尺寸。
   此前固定 760px/90vh，笔记本与小屏上底部日期轴、成交量被切在画面外「看不全」。 */
function fitK(){
  const pop = document.getElementById('kpop');
  if(!pop || pop.style.display === 'none') return;
  pop.style.width = ''; pop.style.height = '';      // 先清内联尺寸，按当前视口重新量
  const [W, H] = landWH();
  const maxW = Math.max(280, W - 16), maxH = Math.max(240, H - 16);
  if(pop.offsetWidth  > maxW) pop.style.width  = maxW + 'px';
  if(pop.offsetHeight > maxH) pop.style.height = maxH + 'px';
  const x = Math.max(6, Math.min(pop.offsetLeft, W - pop.offsetWidth  - 6));
  const y = Math.max(6, Math.min(pop.offsetTop,  H - pop.offsetHeight - 6));
  pop.style.left = x+'px'; pop.style.top = y+'px';
  if(kChart) kChart.resize();
}
function hideK(){
  document.getElementById('kpop').style.display='none';
  K_OVERLAY = null;                       // 关闭弹窗后不再保留叠加状态
  const b = document.getElementById('kov-btn');
  if(b){ b.style.display='none'; b.classList.remove('on'); }
}
/* ---- K线弹窗拖动（鼠标 + 触屏）---- */
let kPinned=false, kDrag=null;
(function initKDrag(){
  const pop = document.getElementById('kpop');
  const bar = document.getElementById('kpop-t');
  function down(x,y){
    kPinned = true;                       // 拖过后弹窗固定，不再随移出消失
    kDrag = {dx:x-pop.offsetLeft, dy:y-pop.offsetTop};
  }
  bar.addEventListener('mousedown', e=>{ const [cx,cy]=landXY(e); down(cx,cy); e.preventDefault(); });
  bar.addEventListener('touchstart', e=>{
    const t=e.touches[0]; const [cx,cy]=landXY(t); down(cx,cy); }, {passive:true});
  window.addEventListener('mousemove', e=>{
    if(!kDrag) return;
    const [cx,cy] = landXY(e); const [W,H] = landWH();
    pop.style.left = Math.max(0,Math.min(cx-kDrag.dx, W-pop.offsetWidth))+'px';
    pop.style.top  = Math.max(0,Math.min(cy-kDrag.dy, H-pop.offsetHeight))+'px';
  });
  window.addEventListener('touchmove', e=>{
    if(!kDrag) return;
    const t=e.touches[0]; const [cx,cy] = landXY(t); const [W,H] = landWH();
    pop.style.left = Math.max(0,Math.min(cx-kDrag.dx, W-pop.offsetWidth))+'px';
    pop.style.top  = Math.max(0,Math.min(cy-kDrag.dy, H-pop.offsetHeight))+'px';
  }, {passive:true});
  window.addEventListener('mouseup', ()=>{kDrag=null;});
  window.addEventListener('touchend', ()=>{kDrag=null;});
  document.getElementById('kpop-x').onclick = ()=>{kPinned=false; hideK();};
  // 鼠标移入弹窗 → 固定显示，不再随离开个股卡而消失（可拖动/查看）
  pop.addEventListener('mouseenter', ()=>{kPinned=true;});
})();
/* ---- 图表悬停信息框（tooltip 为 DOM）右上角 ✕ 点击关闭 ---- */
document.addEventListener('click', e=>{
  if(!e.target.classList || !e.target.classList.contains('tipx')) return;
  if(mktChart) mktChart.dispatchAction({type:'hideTip'});
  if(kChart)   kChart.dispatchAction({type:'hideTip'});
});

/* ================= v71：还原各模块历史时间选择（v70 全删，按用户要求恢复） =================
   空间情绪 / 题材炒作：年月日 + 确定 的独立日期控件；
   连板梯队：上一交易日 / 日期下拉 / 下一交易日 / 今日；
   今日复盘：回看截止日 ◀/下拉/▶/最新（下面三块跟随该日）。 */
let histDate = null;
const MODS = ['market','theme','ladder'];  // 拥有独立日期控件的模块
const MOD_DATE = {};               // 每个模块各自选定的日期，互不影响

/* 空间情绪模块：主图窗口对准该日 + 摘要 + 明细表跳转 */
function focusMarket(date){
  const R = window.REVIEW, days = R.stages;
  const idx = days.findIndex(x=>x.date===date);
  if(idx >= 0 && mktChart){
    const dz = (mktChart.getOption().dataZoom||[])[0] || {start:0,end:100};
    let cnt = Math.max(3, Math.round((dz.end-dz.start)/100*days.length));
    cnt = Math.min(cnt, days.length);
    let s = 100*(idx-cnt+1)/days.length, e = 100*(idx+1)/days.length;
    if(s < 0){ s = 0; e = 100*cnt/days.length; }
    mktChart.dispatchAction({type:'dataZoom', start:s, end:e});
  }
  jumpTableTo(date);
}
/* 目标日期不在当前「近1月/近3月」范围时自动放宽，保证该日一定有行可跳 */
function ensureRange(mod, date){
  const all = (window.REVIEW.dates||[]).slice().sort();
  const i = all.indexOf(date);
  if(i < 0) return;
  const need = all.length - i;
  if(mod==='theme' && THEME_RANGE < need) THEME_RANGE = need<=90 ? 90 : 9999;
}
/* v74：横向拖动滚动（题材卡行等）——拖动超过 6px 时抑制点击。
   move/up 挂 document 单例，避免重复渲染累积 window 监听器 */
(function initDragX(){
  let act = null;
  document.addEventListener('mousemove', e=>{
    if(!act) return;
    const dx = e.pageX - act.sx;
    if(Math.abs(dx) > 6) act.el._moved = true;
    if(act.el._moved) act.el.scrollLeft = act.sl - dx;
  });
  document.addEventListener('mouseup', ()=>{
    if(!act) return;
    const el = act.el;
    act = null;
    el.classList.remove('dragging');
    setTimeout(()=>{ el._moved = false; }, 0);   // click 在 mouseup 后触发，延迟复位
  });
  window._dsxBind = el=>{
    if(!el || el._dsx) return;
    el._dsx = true;
    el.addEventListener('mousedown', e=>{
      if(e.button !== 0) return;
      act = {el, sx: e.pageX, sl: el.scrollLeft};
      el._moved = false;
      el.classList.add('dragging');
    });
  };
})();
function dragScrollX(el){ if(window._dsxBind) window._dsxBind(el); }
/* v74：点市场阶段徽标 → 跳空间情绪页明细表对应日期 */
function gotoMarket(date){
  if(!date) return;
  const btn = document.querySelector('nav button[data-t=market]');
  if(btn && !btn.classList.contains('on')) btn.click();
  setTimeout(()=>{ focusMarket(date); highlightDate(date); }, 30);
}
/* 明细表跳转后高亮（保留：点空间情绪明细表行时仍用） */
function scrollFlash(selector){
  const el = document.querySelector(selector);
  if(!el) return;
  setTimeout(()=>{
    if(el.scrollIntoView) el.scrollIntoView({block:'center'});
    el.classList.remove('dp-flash');
    void el.offsetWidth;                 // 重启动画
    el.classList.add('dp-flash');
    setTimeout(()=>el.classList.remove('dp-flash'), 1700);
  }, 40);
}
function highlightDate(date){
  document.querySelectorAll('.dp-hl').forEach(el=>el.classList.remove('dp-hl'));
  if(!date) return;
  document.querySelectorAll('[data-d="'+date+'"]').forEach(el=>{
    if(el.tagName === 'BUTTON' || el.classList.contains('tdate')) return;
    el.classList.add('dp-hl');
  });
}
/* v67：题材炒作页显示当日市场阶段（空间龙头四阶段，与空间情绪图同源）。
   v71：跟随该模块已选日期（默认最新交易日）。 */
function paintDpStage(mod, dt){
  const el = document.getElementById('dp-stg-'+mod);
  if(!el) return;
  const st = ((window.REVIEW||{}).stages||[]).find(x=>x.date===dt) || {};
  const STG = {'节点':'#9fe3e0','补涨':'#ffd24a','突破':'#f5455c','主升':'#a55eea'};
  const s = st.stage || '';
  const col = STG[s] || '#78849a';
  el.innerHTML = s
    ? '<span style="display:inline-block;margin-left:8px;padding:1px 8px;border-radius:10px;font-size:11px;font-weight:700;'+
      'background:'+col+'22;border:1px solid '+col+'66;color:'+col+
      '" title="当日市场阶段（空间龙头四阶段，与空间情绪图同源）· 点击跳空间情绪明细表">市场阶段 · '+s+'</span>'
    : '';
  if(s) el.querySelector('span').onclick = ()=>gotoMarket(dt);   // v74：点击跳转
}
function latestDate(){ const ds=((window.REVIEW||{}).dates||[]).slice().sort(); return ds[ds.length-1]||''; }
/* v72：市场阶段日期映射（空间龙头四阶段，供题材明细行 / 热力表列头标注） */
let _STG_MAP = null;
function stageMap(){
  if(_STG_MAP) return _STG_MAP;
  const m = {};
  ((window.REVIEW||{}).stages||[]).forEach(x=>{ if(x && x.stage) m[x.date] = x.stage; });
  _STG_MAP = m;
  return m;
}

/* 生成一个模块独立的「年 / 月 / 日 + 确定」控件（v71 还原） */
function buildDPick(mod){
  const host = document.getElementById('dp-'+mod);
  if(!host) return;
  const ds = ((window.REVIEW||{}).dates||[]).slice().sort();
  if(!ds.length) return;
  const years = [...new Set(ds.map(x=>x.slice(0,4)))].sort();
  host.className = 'dpick dbar';
  host.innerHTML =
    '<div class="dbar-r">'+
      '<span class="dp-lb">本模块日期</span>'+
      '<select class="dp-y">'+years.map(v=>'<option value="'+v+'">'+v+'年</option>').join('')+'</select>'+
      '<select class="dp-m"></select><select class="dp-d"></select>'+
      '<button class="dp-go">确定</button><span class="dp-now"></span>'+
    '</div>'+
    '<div class="dbar-r dbar-r2">'+
      '<button class="dp-prev">◀ 上一个交易日</button>'+
      '<button class="dp-today">今日</button>'+
      '<button class="dp-next">下一个交易日 ▶</button>'+
      '<span class="dp-stg" id="dp-stg-'+mod+'"></span>'+
    '</div>';
  const y=host.querySelector('.dp-y'), m=host.querySelector('.dp-m'),
        d=host.querySelector('.dp-d'), go=host.querySelector('.dp-go'),
        now=host.querySelector('.dp-now');
  const fillM = keep=>{
    const ms=[...new Set(ds.filter(x=>x.startsWith(y.value)).map(x=>x.slice(4,6)))].sort();
    m.innerHTML=ms.map(v=>'<option value="'+v+'">'+(+v)+'月</option>').join('');
    if(keep && ms.includes(keep)) m.value=keep;
    fillD();
  };
  const fillD = keep=>{
    const list=ds.filter(x=>x.startsWith(y.value+m.value));
    d.innerHTML=list.map(v=>'<option value="'+v+'">'+(+v.slice(6))+'日</option>').join('');
    if(keep && list.includes(keep)) d.value=keep;
  };
  y.value = years[years.length-1];
  fillM(); fillD();
  y.onchange = ()=>fillM();
  m.onchange = ()=>fillD();
  host.__setDate = dt=>{
    if(!dt || !ds.includes(dt)) return;
    y.value=dt.slice(0,4); fillM(dt.slice(4,6)); fillD(dt);
    now.textContent='当前 '+fmtDate(dt);
    MOD_DATE[mod]=dt;
    paintDpStage(mod, dt);       // 题材页日期旁显示当日市场阶段
  };
  go.onclick = ()=>focusModule(mod, d.value);
  // v99：第二行 上一/今日/下一 三日快捷切换
  const step = n=>{
    const cur = MOD_DATE[mod];
    let i = ds.indexOf(cur);
    if(i<0) i = ds.length-1;
    const j = Math.max(0, Math.min(ds.length-1, i+n));
    focusModule(mod, ds[j]);
  };
  const pb = host.querySelector('.dp-prev'), tb = host.querySelector('.dp-today'), nb = host.querySelector('.dp-next');
  if(pb) pb.onclick = ()=>step(-1);
  if(tb) tb.onclick = ()=>focusModule(mod, ds[ds.length-1]);
  if(nb) nb.onclick = ()=>step(1);
  const initD = ds[ds.length-1];         // 模块默认最新交易日
  host.__setDate(initD);
}
/* 单个模块跳到指定日期（只影响该模块，其它模块保持各自已选日期） */
function focusModule(mod, date){
  if(!date || !((window.REVIEW.dates||[]).includes(date))) return;
  MOD_DATE[mod] = date;
  const host = document.getElementById('dp-'+mod);
  if(host && host.__setDate) host.__setDate(date);
  if(mod==='market')       focusMarket(date);
  else if(mod==='theme'){  ensureRange('theme', date); renderTheme(); scrollFlash('#theme-list .trow[data-d="'+date+'"]'); }
  else if(mod==='ladder'){ renderLadder(date); }
  highlightDate(date);          // 必须在重绘之后，否则新 DOM 上没有高亮
}
function initModuleDates(){ MODS.forEach(buildDPick); }

/* v99：模块介绍文字折叠——给标题加 has-intro，插 i 图标，点击展开/收起。
   幂等：innerHTML 被重绘覆盖掉 i 按钮后，重调用本函数会补回；open 状态保留在标题 class 上。 */
function initInfoFolds(){
  const sels='#page-market h3, #page-theme h3, #page-decision h3, #page-decision h4.ep-h, #dec-ladder-pane h3, #dec-hist-pane h3';
  document.querySelectorAll(sels).forEach(h=>{
    const sub = Array.prototype.find.call(h.children, c=>c.classList && c.classList.contains('sub'));
    if(!sub) return;
    h.classList.add('has-intro');
    if(!h.querySelector(':scope > .info-i')){
      const btn=document.createElement('button');
      btn.className='info-i'; btn.type='button'; btn.textContent='i';
      btn.title='点击展开/收起本模块介绍';
      btn.onclick=()=>{ h.classList.toggle('open'); btn.classList.toggle('on', h.classList.contains('open')); };
      h.insertBefore(btn, sub);
    }
    if(h.classList.contains('open')) h.querySelector(':scope > .info-i').classList.add('on');
  });
}

/* ================= 复盘决策页（v38 简化，v42 扩展） =================
   ① 今日市场阶段 + 交易机会判断：上一空间龙头断板后无大亏（跌停/连续杀跌）
      → 情绪较好；断板直接大亏 → 提示风险；默认内嵌展示该龙头断板后日K；
   ② 赚钱效应题材梯队（板块有 3 板龙头）：连板股给涨停时间 + 涨停形态
      （一字/T字/换手），首板只报数量；昨日次高板断板股给今日涨跌幅；
   ③（v41/v42）昨日涨停 → 今日赚钱效应：只列有具体题材的板块，每组给个股明细
      （今日连板高度 / 涨停时间 / 涨跌幅，可点日K），识别人气板块；
   ④（v42）活跃股池：近 10 日涨停 ≥5 次、近两日无跌停，按题材分组排列。 */
/* ================= v70 赚钱效应页（今日复盘） =================
   v70 用户口径改动：
   ① 个股显示涨停时间；炸板显示「炸板」（抓到首封时间也一起显示）
   ② 赚钱效应个股的题材后带当日该题材梯队（4-2-1 / 3-1-1）
   ③ 题材首封时间图左对齐、比例可缩放、可拖动（仅此图）
   ④ 多题材热力图改为「每题材每天涨停家数与梯队」表图，左对齐
   ⑤ 历史回看日期已删除，页面固定最新交易日 */
let EP_W = 1;                      // 统计窗口（1/3/5 日）
let EP_END = null;                 // v71：历史回看截止日（null＝最新交易日）
const EP_NUM = v => v==null ? '—' : (v>0?'+':'')+v.toFixed(2)+'%';

function epDays(){ return ((window.REVIEW||{}).dates||[]).slice().sort(); }
function epEndDate(){
  const ds = epDays(), last = ds[ds.length-1] || '';
  return (EP_END && ds.includes(EP_END)) ? EP_END : last;
}
/* v79：回看截止日 年/月/日 三级下拉（与历史复盘同思路，保留已选年/月不跳变） */
function epFillDPick(){
  const yEl = document.getElementById('ep-y'), mEl = document.getElementById('ep-m'),
        dEl = document.getElementById('ep-d');
  if(!yEl) return;
  const ds = epDays();
  const cur = EP_END || ds[ds.length-1] || '';
  const years = [...new Set(ds.map(x=>x.slice(0,4)))].sort().reverse();
  const cy = yEl.value && years.includes(yEl.value) ? yEl.value
    : (cur && years.includes(cur.slice(0,4)) ? cur.slice(0,4) : years[0]);
  const months = [...new Set(ds.filter(x=>x.slice(0,4)===cy).map(x=>x.slice(4,6)))].sort().reverse();
  const cm = mEl.value && months.includes(mEl.value) ? mEl.value
    : (cur && cur.slice(0,4)===cy && months.includes(cur.slice(4,6)) ? cur.slice(4,6) : months[0]);
  const days = ds.filter(x=>x.slice(0,6)===cy+cm).map(x=>x.slice(6,8)).sort().reverse();
  const cd = dEl.value && days.includes(dEl.value) ? dEl.value
    : (cur && cur.slice(0,6)===cy+cm && days.includes(cur.slice(6,8)) ? cur.slice(6,8) : days[0]);
  yEl.innerHTML = years.map(v=>'<option value="'+v+'"'+(v===cy?' selected':'')+'>'+v+'</option>').join('');
  mEl.innerHTML = months.map(v=>'<option value="'+v+'"'+(v===cm?' selected':'')+'>'+v+'</option>').join('');
  dEl.innerHTML = days.map(v=>'<option value="'+v+'"'+(v===cd?' selected':'')+'>'+v+'</option>').join('');
}
function epStepDate(n){
  const ds = epDays();
  if(!ds.length) return;
  const cur = epEndDate();
  const i = ds.indexOf(cur);
  EP_END = ds[Math.max(0, Math.min(ds.length-1, i+n))];
  paintEarn();
}

/* 当日涨停：dayZT[d][code] = [name, 首封 HH:MM, 涨停形态] */
function ztOf(d, code){
  const m = (((window.REVIEW||{}).dayZT||{})[d] || {});
  const v = m[String(code)];
  return v ? {t: v[1] || '', s: v[2] || ''} : null;
}
/* 当日炸板：dayZB[d][code] = [name, 首封 HH:MM, 当日涨幅] */
function zbOf(d, code){
  const m = (((window.REVIEW||{}).dayZB||{})[d] || {});
  const v = m[String(code)];
  return v ? {t: v[1] || '', chg: v[2]} : null;
}
/* 个股当日状态小标：涨停 → 首封时间；炸板 → 「炸板 + 首封时间」；都不是返回空 */
function stateTag(d, code){
  const z = ztOf(d, code);
  if(z) return '<i class="stk-zt" title="当日涨停 · 首封 '+(z.t||'—')+(z.s? ' · '+z.s : '')+'">'+
    (z.t || '涨停')+'</i>';
  const b = zbOf(d, code);
  if(b) return '<i class="stk-zb" title="当日炸板（盘中曾涨停、收盘未封住）'+
    (b.t? ' · 首封 '+b.t : '')+'">炸板'+(b.t? ' '+b.t : '')+'</i>';
  return '';
}
/* v76 个股涨停形式：gapMap[d][code] = 1 缺口 / 0 长腿（缺口＝当日最低价＞昨日涨停价（=昨收，涨停板昨高=昨收=昨涨停价），
   与历史复盘 gap_of 同口径）；梯队个股据此显示涨停形式小标 */
function gapOf(d, code){
  const v = ((((window.REVIEW||{}).gapMap||{})[d]) || {})[String(code)];
  return v == null ? null : v;
}
/* v110：今日复盘缺口标统一黄底黑字（gap-yb），长腿灰底，跨模块一致 */
function gapTag(d, code){
  const g = gapOf(d, code);
  return g == null ? '' : (g ? '<i class="gap-yb">缺口</i>' : '<i class="gap-yb ng">长腿</i>');
}
/* 题材当日梯队字符串：优先 ladders.ladder，缺失用 ladderFull 板位集合现算 */
function tierOf(d, nm){
  if(!nm) return '';
  const R = window.REVIEW || {};
  const le = ((R.ladders||{})[d]||{})[tName(nm)];
  if(le && le.ladder) return le.ladder;
  const arr = (((R.ladderFull||{})[d]||{})[tName(nm)]) || [];
  if(!arr.length) return '';
  return [...new Set(arr.map(s=>s.boards||1))].sort((a,b)=>b-a).join('-');
}
/* v111 题材名后的「当日题材梯队」小标 HTML：口径与题材炒作题材卡一致
   （多板位 X-Y-Z梯队 / 单板位 N板梯队）；无梯队返回空串；可点看当日题材梯队。 */
function thLadderTag(d, nm){
  const lad = tierOf(d, nm);
  if(!lad){
    // 无连板梯队（题材未入链/仅孤股归类）：显示灰色「无梯队」，保持每题材后面都有一致的位置
    return '<em class="thgrp-lad none" title="'+escHtml(nm)+' '+fmtDate(d)+' 当日无连板梯队（题材未入题材炒作链）">无梯队</em>';
  }
  const parts = String(lad).split('-').filter(Boolean);
  if(!parts.length) return '<em class="thgrp-lad none">无梯队</em>';
  const txt = parts.length>1 ? lad+'梯队' : lad+'板梯队';
  return '<em class="thgrp-lad" data-th="'+escHtml(nm)+'" data-d="'+escHtml(d)+'" '+
    'title="'+escHtml(nm)+' '+fmtDate(d)+' 当日题材梯队：'+txt+'（点看梯队明细）">'+txt+'</em>';
}
/* v89 题材效应判定：当日该股所属题材必须在「题材炒作」入链题材(themeDetail[d])内。
   题材标准与题材炒作页完全同源——themeDetail 即后端按「板块有连板且涨停>3只」过滤后的入链题材。
   ① 题材名归一化直接命中（含别名）；② 用 code 在当日 ladderFull 反查所属入链题材。 */
function hasThemeEffect(d, code, theme){
  const R = window.REVIEW || {};
  const TD = (R.themeDetail||{})[d] || [];
  const inchain = new Set(TD.map(t=>tName(t.name)));
  if(theme && inchain.has(tName(theme))) return true;
  const LF = (R.ladderFull||{})[d] || {};
  for(const th in LF){
    if(inchain.has(tName(th)) && (LF[th]||[]).some(s=>String(s.code)===String(code))) return true;
  }
  return false;
}
/* v89 涨停形态反查：优先事件自带 s；否则 dayZT（近25日全带形态）→ ladderFull（72%覆盖）。
   返回 {s, src} 或 null。各模块涨停股链接统一用它标注六色形态徽标。 */
function shapeOf(d, code, s0){
  if(s0) return {s:s0, src:'self'};
  const R = window.REVIEW || {};
  const z = ztOf(d, code);
  if(z && z.s) return {s:z.s, src:'dayZT'};
  const LF = (R.ladderFull||{})[d] || {};
  for(const th in LF){
    const hit = (LF[th]||[]).find(x=>String(x.code)===String(code));
    if(hit && hit.s) return {s:hit.s, src:'ladderFull'};
  }
  /* v115：全历史连板个股形态预计算兜底——dayZT 仅近25日、ladderFull 历史 s 多为空，
     早年（2017-2020）大量连板股形态缺失。shapeAll[date][code] 由 build_merged._up_shape
     同口径（六分类 v110）从完整分片日K预计算，覆盖 2114 日 / 22817 股次。 */
  const SA = (R.shapeAll||{})[d];
  if(SA && SA[String(code)]) return {s:SA[String(code)], src:'shapeAll'};
  return null;
}
/* v89 形态徽标 HTML：有形态→六色徽标；无形态→「?」灰虚线占位。 */
function shapeTag(d, code, s0){
  const o = shapeOf(d, code, s0);
  if(!o) return '<em class="sp sp-na" title="早年日K缺失，无法判定涨停形态">?</em>';
  /* v110 一字特别标记（金边加粗）/ v114 按用户要求去掉五角星图标，仅保留「一字」文字+金边 */
  if(o.s==='一字') return '<em class="sp sp-yz sp-yz-star" title="一字涨停：全天封死未换手，买不进（特别标记）">一字</em>';
  const nm = shapeName(o.s);
  return '<em class="sp '+shapeCls(o.s)+'" title="涨停形态：'+nm+'">'+nm+'</em>';
}
/* v93 换手/一字判定（连板梯队）：当日最高价≠最低价＝有换手的涨停板；最高＝最低＝一字板。
   ① 优先前端 klines 当日 bar（结构[日期,开,收,低,高,量]，bar[3]=低 bar[4]=高）直接比价，最贴合口径；
   ② 无当日 bar 时用形态 s 兜底（「一字」=无换手，其余=换手）；③ 都无返回 null。
   返回 {k:'hs'|'yz', src} 或 null。 */
function handoverOf(d, code, s0){
  const R = window.REVIEW || {};
  const rec = (R.klines||{})[code] || [];
  const bar = rec.find ? rec.find(b=>b && b[0]===d) : null;
  if(bar && bar.length>=5 && bar[3]!=null && bar[4]!=null){
    return Math.abs(bar[4]-bar[3]) < 0.001 ? {k:'yz', src:'OHLC'} : {k:'hs', src:'OHLC'};
  }
  const o = shapeOf(d, code, s0);
  if(o) return {k:(o.s==='一字'?'yz':'hs'), src:o.src};
  return null;
}
function handoverTag(d, code, s0){
  const o = handoverOf(d, code, s0);
  if(!o) return '<i class="ho na" title="当日日K未生成，暂无法判定换手/一字（收盘后补齐）">—</i>';
  return o.k==='yz'
    ? '<i class="ho yz" title="一字板：当日最高价＝最低价（全天封死未换手，通常买不进）">一字</i>'
    : '<i class="ho hs" title="换手板：当日最高价≠最低价（盘中有换手，可参与）">换手</i>';
}
/* v128 个股当日题材反查：严格按「对应日期的湖南人复盘」取，不再用全局最近题材串味。
   ① themeAt[d][code] 当日湖南人复盘权威映射（最全，含非入链个股）→
   ② themeDetail[d].stocks 当日题材卡 → ③ ladderFull[d] 当日梯队 → ④ 全局 stockTheme[code]
   （第 4 级仅作最后兜底：当日复盘确实无归类时，才用最近一次题材）。返回 {th, src} 或 null。 */
function themeOf(d, code){
  const R = window.REVIEW || {};
  const TA = (R.themeAt||{})[d];
  if(TA && TA[String(code)]) return {th:TA[String(code)], src:'themeAt'};
  const TD = (R.themeDetail||{})[d] || [];
  for(const t of TD){
    if((t.stocks||[]).some(s=>String(s.code)===String(code))) return {th:t.name, src:'themeDetail'};
  }
  const LF = (R.ladderFull||{})[d] || {};
  for(const th in LF){
    if((LF[th]||[]).some(s=>String(s.code)===String(code))) return {th, src:'ladderFull'};
  }
  const st = (R.stockTheme||{})[String(code)];
  if(st) return {th:st, src:'stockTheme'};
  return null;
}

/* ================= v97 赚钱效应学习子模块 ================= */
const ELRN_KEY = 'earn_learn_diary';   // 填报仅存本机浏览器 localStorage
const ELRN_TAGS = ['板块助攻≥2','龙头非一字','缩量回封','换手板','一字板','情绪冰点','主升期','补涨','题材入链','缺口高开','地天板','炸板反包','低位首板','高位加速','过分歧','其他'];
let ELRN_SEL = null;      // 当前导入的个股 {code,name,d}
let ELRN_WEEK = null;     // 当前周（周一日期 YYYY-MM-DD）
function elrnEsc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function elrnD8(s){ return String(s||'').replace(/-/g,''); }
function elrnDstr(d8){ d8=String(d8||''); return d8.length===8 ? d8.slice(0,4)+'-'+d8.slice(4,6)+'-'+d8.slice(6,8) : d8; }
function elrnDB(){ try{ return JSON.parse(localStorage.getItem(ELRN_KEY)||'{}'); }catch(e){ return {}; } }
function elrnToday(){ return elrnDstr((window.REVIEW||{}).today||''); }
function elrnSearch(q){
  q=(q||'').trim(); if(!q) return [];
  const nm=(window.REVIEW||{}).nameMap||{}, out=[];
  for(const code in nm){
    const name=nm[code];
    if(code.indexOf(q)===0 || name.indexOf(q)>=0){
      out.push({code, name});
      if(out.length>=12) break;
    }
  }
  return out;
}
function elrnDrawK(cv, bars, d8){
  const ctx=cv.getContext('2d');
  const W=cv.width=Math.max(300, cv.clientWidth||600), H=cv.height=120;
  ctx.clearRect(0,0,W,H);
  if(!bars || bars.length<2){ ctx.fillStyle='#556072'; ctx.font='12px sans-serif'; ctx.fillText('暂无日K数据（新股/退市/数据源缺失）',12,64); return; }
  // 截止所选日
  let arr=bars.filter(b=>b && b[0] && (!d8 || b[0]<=d8)).slice(-60);
  if(arr.length<2) arr=bars.slice(-60);
  const hi=Math.max(...arr.map(b=>b[4])), lo=Math.min(...arr.map(b=>b[3]));
  const pad=8, rg=(hi-lo)||1, top=pad, bot=H-pad;
  const y=v=> bot-((v-lo)/rg)*(bot-top);
  const step=(W-2*pad)/arr.length, bw=Math.max(1.5, Math.min(6, step*0.62));
  ctx.strokeStyle='#1f2937'; ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(pad,y(hi)); ctx.lineTo(W-pad,y(hi)); ctx.moveTo(pad,y(lo)); ctx.lineTo(W-pad,y(lo)); ctx.stroke();
  arr.forEach((b,i)=>{
    const x=pad+i*step+step/2, up=b[2]>=b[1], col=up?'#ff4d4f':'#22c55e';
    ctx.strokeStyle=col; ctx.fillStyle=col; ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(x,y(b[4])); ctx.lineTo(x,y(b[3])); ctx.stroke();
    const y1=y(Math.max(b[1],b[2])), y2=y(Math.min(b[1],b[2]));
    ctx.fillRect(x-bw/2, y1, bw, Math.max(1,y2-y1));
    if(b[0]===d8){ ctx.strokeStyle='#ffd24a'; ctx.lineWidth=1; ctx.strokeRect(x-bw/2-1,y1-1,bw+2,Math.max(1,y2-y1)+2); }
  });
  ctx.fillStyle='#78849a'; ctx.font='10px sans-serif';
  ctx.fillText('截止 '+(d8?elrnDstr(d8):'最新')+' · 共'+arr.length+'根 · 红涨绿跌',10,12);
}
/* v98 客观特征匹配：按历史赚钱效应股口径（市场阶段 / 题材情况 / 个股情况）自动带出标签。
   数据源：histReview.days（历史赚钱效应股全池，含 stage/spaceTop/themes/stks 状态）、
   themeDetail/ladderFull（题材入链与梯队）、dayZT（形态）、stages（全市场阶段序列）。 */
function elrnObjTags(d8, code, th, tier, ho, sh, zt){
  const R=window.REVIEW||{}, out=[];
  const day=(R.histReview||{}).days||{};
  // ① 市场阶段：当日赚钱效应池阶段；若当日无池则取最近一日阶段
  const st=day[d8]&&day[d8].stage;
  if(st) out.push({label:'市场阶段·'+st, cls:'st'});
  else{
    const ds=Object.keys(day).filter(x=>x<=d8).sort(), last=ds[ds.length-1];
    if(last&&day[last]&&day[last].stage) out.push({label:'阶段(近)·'+day[last].stage, cls:'st'});
  }
  // ② 题材情况：入链 / 助攻数 / 梯队高度
  if(th){
    out.push({label:'题材·'+th, cls:''});
    const LF=((R.ladderFull||{})[d8]||{})[th||'']||[];
    const assist=LF.filter(s=>String(s.code)!==String(code)).length;
    if(assist>=2) out.push({label:'助攻≥2('+assist+')', cls:'he'});
    if(tier){ const mx=Math.max(...String(tier).split('-').map(Number)); if(mx>=3) out.push({label:'高梯队('+mx+'板)', cls:'he'}); }
    if(typeof hasThemeEffect==='function' && hasThemeEffect(d8, code, th)) out.push({label:'题材入链', cls:'he'});
  }else out.push({label:'当日无入链题材', cls:''});
  // ③ 个股情况：板位 / 形态 / 换手 / 涨停 / 历史赚钱效应次数 / 空间龙头或断板
  const z=ztOf(d8, code);
  if(z&&z.b) out.push({label:(z.b)+'板', cls:''});
  if(sh&&sh.s) out.push({label:'形态·'+sh.s, cls:''});
  if(ho) out.push({label:(ho.k==='yz'?'一字板':'换手板'), cls:ho.k==='yz'?'':'he'});
  if(zt) out.push({label:'当日涨停', cls:'he'});
  // 历史赚钱效应股反查：该股在 histReview 全池出现过几次（曾达标赚钱效应）
  let hist=0;
  for(const dt in day){
    const D=day[dt];
    for(const t of (D.themes||[])) for(const s of (t.stks||[])) if(String(s.code)===String(code)){ hist++; }
    if(D.leader&&String(D.leader.code)===String(code)) hist++;
    if(D.prevBrk&&String(D.prevBrk.code)===String(code)) hist++;
  }
  if(hist) out.push({label:'历史赚钱效应股('+hist+')', cls:'he'});
  return out;
}
async function elrnImport(code, name, dstr){
  const d8=elrnD8(dstr||document.getElementById('elrn-date').value||elrnToday());
  const host=document.getElementById('elrn-detail');
  const R=window.REVIEW||{};
  const to=themeOf(d8, code), th=to&&to.th;
  const ho=handoverOf(d8, code), sh=shapeOf(d8, code);
  const tier=tierOf(d8, th);
  const LF=((R.ladderFull||{})[d8]||{})[th||'']||[];
  // 题材梯队同行个股
  const mates=LF.map(s=>'<span class="elrn-lt"><b>'+elrnEsc(s.name||s.code)+'</b> '+elrnEsc(s.boards||1)+'板 '+shapeTag(d8,s.code,s.s)+(String(s.code)===String(code)?' <i style="color:#ffd24a">←当前</i>':'')+'</span>').join('');
  // 当日涨停池信息
  const zt=ztOf(d8, code);
  const obj=elrnObjTags(d8, code, th, tier, ho, sh, zt);
  const objHtml='<div class="elrn-obj" title="按历史赚钱效应股口径自动匹配：市场阶段 / 题材情况 / 个股情况">'
    + obj.map(o=>'<span class="ot '+o.cls+'">'+elrnEsc(o.label)+'</span>').join('') + '</div>';
  const openTag='<span class="ep-ch" style="pointer-events:none">'+elrnEsc(name)+shapeTag(d8,code,sh&&sh.s)+' '+(ho?(ho.k==='yz'?'一字':'换手'):'—')+'</span>';
  host.innerHTML =
    '<div class="elrn-dh">'+openTag+
      '<span class="sub">'+elrnDstr(d8)+' · 代码 '+code+'</span>'+
      '<span class="sub">题材：<b style="color:#ffd24a">'+(th?elrnEsc(th):'无题材归类')+'</b>'+(tier?' · 梯队 '+elrnEsc(tier):'')+'</span>'+
      (zt?'<span class="sub">涨停 '+(zt.t||'')+' · 封板形态 '+(sh?elrnEsc(sh.s):'—')+'</span>':'<span class="sub">当日非涨停股（可学习其赚钱效应来源）</span>')+
    '</div>'+
    objHtml+
    '<canvas class="elrn-kchart" id="elrn-kc"></canvas>'+
    '<div class="elrn-lad">'+(mates||'<span class="sub">'+(th?'该题材当日无梯队明细':'当日无入链题材梯队')+'</span>')+'</div>'+
    '<div class="sub" style="font-size:10.5px;margin-top:4px">上方彩色标签＝按历史赚钱效应股口径自动匹配的客观特征（市场阶段/题材/个股）；下方由你勾选主观特征标签并填写心得。</div>';
  host.classList.add('on');
  document.getElementById('elrn-form').classList.add('on');
  document.getElementById('elrn-saved').textContent='';
  // 日K：优先现有缓存，必要时拉分片
  let bars=(R.klines||{})[code]||[];
  if(typeof stockKBars==='function'){
    try{ const kb=await stockKBars(code, d8); if(kb&&kb.length) bars=kb; }catch(e){}
  }
  elrnDrawK(document.getElementById('elrn-kc'), bars, d8);
  // 回填已有填报
  const rec=(elrnDB()[dstr+'|'+code+'|'+(ELRN_SEL&&ELRN_SEL.m||'learn')]||{});
  document.getElementById('elrn-note').value=rec.note||'';
  ELRN_SEL={code, name, d:dstr, th, tier, sh:sh&&sh.s, ho:ho&&ho.k, zt:!!zt, obj:obj.map(o=>o.label)};
  renderElrnTags(rec.tags||[]);
}
function renderElrnTags(sel){
  sel=sel||[];
  document.getElementById('elrn-tags').innerHTML=ELRN_TAGS.map(t=>'<button class="'+(sel.indexOf(t)>=0?'on':'')+'" data-t="'+t+'">'+t+'</button>').join('');
  document.querySelectorAll('#elrn-tags button').forEach(b=>b.onclick=()=>b.classList.toggle('on'));
}
function elrnSave(){
  if(!ELRN_SEL){ toast('请先检索并导入一只个股'); return; }
  const dstr=document.getElementById('elrn-date').value||elrnToday();
  const tags=[...document.querySelectorAll('#elrn-tags button.on')].map(b=>b.dataset.t);
  const note=(document.getElementById('elrn-note').value||'').trim();
  if(!tags.length && !note){ toast('请至少选一个特征标签或写一句心得'); return; }
  const db=elrnDB(), key=dstr+'|'+ELRN_SEL.code+'|learn';
  db[key]={
    d:dstr, code:ELRN_SEL.code, name:ELRN_SEL.name, th:ELRN_SEL.th||'', tier:ELRN_SEL.tier||'',
    sh:ELRN_SEL.sh||'', ho:ELRN_SEL.ho||'', zt:ELRN_SEL.zt?1:0, obj:ELRN_SEL.obj||[], tags, note, ts:Date.now()
  };
  try{ localStorage.setItem(ELRN_KEY, JSON.stringify(db)); document.getElementById('elrn-saved').textContent='✓ 已保存（'+fmtDate(elrnD8(dstr))+'）'; renderElrnWeek(); }
  catch(e){ toast('保存失败：本地存储不可用'); }
}
function elrnWeekKey(dstr){
  const dt=new Date(dstr+'T00:00:00Z'), day=dt.getUTCDay()||7;
  dt.setUTCDate(dt.getUTCDate()-day+1);
  return dt.toISOString().slice(0,10);
}
function elrnRenderWeekBody(){
  const host=document.getElementById('elrn-week-body'); if(!host) return;
  const db=elrnDB(), recs=Object.values(db).filter(r=>r&&r.d).sort((a,b)=>a.d.localeCompare(b.d)||((a.ts||0)-(b.ts||0)));
  if(!recs.length){ host.innerHTML='<div class="elrn-empty">暂无填报记录。上方导入赚钱个股并填写学习心得后，这里会按周汇总。</div>'; return; }
  const weeks=[...new Set(recs.map(r=>elrnWeekKey(r.d)))].sort();
  if(!ELRN_WEEK||weeks.indexOf(ELRN_WEEK)<0) ELRN_WEEK=weeks[weeks.length-1];
  const wk=ELRN_WEEK, end=new Date(wk+'T00:00:00Z'); end.setUTCDate(end.getUTCDate()+6);
  const cur=recs.filter(r=>elrnWeekKey(r.d)===wk);
  const sub=document.getElementById('elrn-week-sub');
  if(sub) sub.textContent=wk+' ~ '+end.toISOString().slice(0,10)+' · 本周 '+cur.length+' 笔';
  const tagCnt={}, thCnt={}, codes=new Set();
  cur.forEach(r=>{
    codes.add(r.code);
    (r.tags||[]).forEach(t=>tagCnt[t]=(tagCnt[t]||0)+1);
    if(r.th) thCnt[r.th]=(thCnt[r.th]||0)+1;
  });
  const rank=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]);
  const rows=cur.map(r=>'<div class="elrn-wkr">'+
    '<span>'+elrnDstr(r.d).slice(5)+'<i class="elrn-del" data-k="'+elrnDstr(r.d)+'|'+r.code+'|learn" title="删除这条">✕</i></span>'+
    '<span><b style="color:#fff">'+elrnEsc(r.name)+'</b> <span class="sub">'+r.code+'</span>'+
      '<span class="sub" style="display:block">题材 '+elrnEsc(r.th||'—')+(r.tier?' 梯队'+elrnEsc(r.tier):'')+
      (r.sh?' · '+elrnEsc(r.sh):'')+(r.ho?' · '+(r.ho==='yz'?'一字':'换手'):'')+'</span></span>'+
    '<span>'+(r.tags||[]).map(t=>'<span class="ch-tag" style="margin:1px 2px;display:inline-block">'+elrnEsc(t)+'</span>').join('')+'</span>'+
    '<span>'+elrnEsc(r.note||'—')+'</span></div>').join('');
  const topTags=rank(tagCnt).slice(0,5), topTh=rank(thCnt).slice(0,4);
  /* v98 周总结：按「我填写的心得内容」归类，不再用预设通用建议。
     归类主题按关键词匹配，统计每周各主题出现次数并给出该主题下我写过的代表原话。 */
  const CATS=[
    {k:'情绪周期', kw:['情绪','冰点','高潮','退潮','节点','主升','发酵','分歧','修复','氛围','赚钱效应','亏钱效应']},
    {k:'题材板块', kw:['题材','板块','助攻','梯队','入链','概念','主线','题材卡']},
    {k:'买点时机', kw:['买点','出手','参与','介入','上车','打板','回封','封板','排队','排板','低吸']},
    {k:'形态量能', kw:['形态','换手','一字','缩量','放量','长腿','地天','缺口','量能','T字','秒板']},
    {k:'龙头切换', kw:['龙头','空间','高度','卡位','补涨','接力','新旧','辨识度','龙头股']},
    {k:'风险控制', kw:['风险','止损','仓位','空仓','回避','不追','亏','回撤','控制','谨慎','卖点','兑现']},
    {k:'纪律执行', kw:['纪律','计划','执行','后悔','犹豫','没买','没盯','忘','运气','侥幸','模式','规则']}
  ];
  const notes=cur.filter(r=>(r.note||'').trim());
  const clsCnt={}, clsSamples={};
  notes.forEach(r=>{
    const t=r.note;
    // 每条心得按命中关键词数排序，只归入最匹配的前 2 个主题（避免所有主题都平均、失去区分度）
    const scored=CATS.map(c=>({k:c.k, n:c.kw.filter(w=>t.indexOf(w)>=0).length}))
                     .filter(x=>x.n>0).sort((a,b)=>b.n-a.n);
    const list=scored.length ? scored.slice(0,2).map(x=>x.k) : ['其他'];
    list.forEach(k=>{ clsCnt[k]=(clsCnt[k]||0)+1; (clsSamples[k]=clsSamples[k]||[]).push(r.name+'：'+t); });
  });
  const clsRank=Object.entries(clsCnt).sort((a,b)=>b[1]-a[1]);
  let summary='<div class="elrn-wsum"><b>本周学习归类（基于你填写的内容）：</b>填报 <b>'+cur.length+'</b> 笔 · 其中写了心得 <b>'+notes.length+'</b> 笔 · 涉及 <b>'+codes.size+'</b> 只个股';
  if(topTh.length) summary+=' · 集中题材 '+topTh.map(([t,n])=>elrnEsc(t)+' '+n).join('、');
  if(clsRank.length){
    summary+='<br><b>你关注的主题：</b>'+clsRank.map(([k,n])=>'<b>'+k+'</b> '+n+'次').join('、');
    const top=clsRank[0], samples=(clsSamples[top[0]]||[]).slice(0,2);
    summary+='<br><b>本周你最在意「'+top[0]+'」</b>（'+top[1]+'次）：'+samples.map(s=>elrnEsc(s)).join('；');
    if(clsRank.length>1 && top[1]-clsRank[1][1]>=1 && notes.length>=2)
      summary+='<br><b>对照提示：</b>你提到「'+top[0]+'」较多（'+top[1]+'次），而「'+clsRank[1][0]+'」只有 '+clsRank[1][1]+' 次——下周留意后者是否被忽略。';
  }else{
    summary+='<br><b>暂无心得内容</b>：本周填报都只选了标签没写文字，写一句「为什么赚/学到什么」才能归类出你的关注点。';
  }
  if(topTags.length) summary+='<br><span class="sub">主观标签频次（辅助）：'+topTags.map(([t,n])=>elrnEsc(t)+' '+n).join('、')+'</span>';
  summary+='</div>';
  host.innerHTML='<div class="elrn-wk"><div class="elrn-wkh"><span>日期</span><span>个股 / 客观特征</span><span>我总结的特征</span><span>学到的内容</span></div>'+rows+'</div>'+summary;
  host.querySelectorAll('.elrn-del').forEach(x=>x.onclick=()=>{
    const db=elrnDB(); if(confirm('删除这条学习记录？')){ delete db[x.dataset.k]; localStorage.setItem(ELRN_KEY,JSON.stringify(db)); renderElrnWeek(); }
  });
}
function elrnShiftWeek(n){
  if(!ELRN_WEEK) return;
  const dt=new Date(ELRN_WEEK+'T00:00:00Z'); dt.setUTCDate(dt.getUTCDate()+n*7);
  ELRN_WEEK=dt.toISOString().slice(0,10); elrnRenderWeekBody();
}
function elrnExport(){
  const recs=Object.values(elrnDB()).filter(r=>r&&r.d).sort((a,b)=>a.d.localeCompare(b.d));
  if(!recs.length){ toast('暂无填报记录可导出'); return; }
  const esc=s=>'"'+String(s==null?'':s).replace(/"/g,'""')+'"';
  const head=['日期','代码','名称','题材','梯队','形态','换手','涨停','特征标签','学习笔记'];
  const rows=recs.map(r=>[r.d,r.code,r.name,r.th,r.tier,r.sh,r.ho==='yz'?'一字':(r.ho==='hs'?'换手':''),r.zt?'是':'',(r.tags||[]).join('/'),r.note].map(esc).join(','));
  const blob=new Blob(['\ufeff'+head.map(esc).join(',')+'\n'+rows.join('\n')],{type:'text/csv;charset=utf-8'});
  const a=document.createElement('a'); a.href=URL.createObjectURL(blob);
  a.download='赚钱效应学习_'+new Date().toISOString().slice(0,10)+'.csv';
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  toast('已导出 '+recs.length+' 条记录');
}
function renderElrnWeek(){ elrnRenderWeekBody(); }
function initElrn(){
  const q=document.getElementById('elrn-q'); if(!q) return;
  const di=document.getElementById('elrn-date'); if(di) di.value=elrnToday();
  const doSearch=()=>{
    const list=elrnSearch(q.value), box=document.getElementById('elrn-sugg');
    if(!list.length){ box.innerHTML='<span class="sub">未找到匹配个股（可试试代码或名称关键字）</span>'; return; }
    box.innerHTML=list.map(x=>'<button data-c="'+x.code+'" data-n="'+elrnEsc(x.name)+'">'+elrnEsc(x.name)+' <span class="sub">'+x.code+'</span></button>').join('');
    box.querySelectorAll('button').forEach(b=>b.onclick=()=>{
      elrnImport(b.dataset.c, b.dataset.n, di.value);
      document.getElementById('elrn-hint').textContent='已导入 '+b.dataset.n+'，请填写下方特征';
    });
  };
  document.getElementById('elrn-search').onclick=doSearch;
  q.onkeydown=e=>{ if(e.key==='Enter') doSearch(); };
  if(di) di.onchange=()=>{ if(ELRN_SEL) elrnImport(ELRN_SEL.code, ELRN_SEL.name, di.value); };
  document.getElementById('elrn-save').onclick=elrnSave;
  document.getElementById('elrn-export').onclick=elrnExport;
  document.getElementById('elrn-wprev').onclick=()=>elrnShiftWeek(-1);
  document.getElementById('elrn-wnext').onclick=()=>elrnShiftWeek(1);
  document.getElementById('elrn-wlatest').onclick=()=>{ const db=elrnDB(), ws=Object.values(db).filter(r=>r&&r.d).map(r=>elrnWeekKey(r.d)); ELRN_WEEK=ws.length?ws.sort().pop():elrnWeekKey(elrnToday()); elrnRenderWeekBody(); };
  renderElrnTags([]); renderElrnWeek();
}

/* ================= v102 赚钱效应在哪（移植自上传复盘页，深色样式） =================
   数据口径与上传页 earn.html 完全一致：makeSnapshot 消费 REVIEW → 逐日快照；
   classifyCandidates 按空间龙头/题材龙头/补涨核心三类身份识别 + 证据分；
   只移植「赚钱效应在哪」单模块，其余（题材与个股/盈亏传导/断板跟踪）不移植。 */
const ewNormTheme = n => ({'短剧传媒':'短剧','机器人+物理AI':'机器人','"华"字辈':'华字辈','“华”字辈':'华字辈'})[n] || n || '';
const ewMean = a => a.length ? a.reduce((s,x)=>s+x,0)/a.length : null;
const ewIsNum = x => typeof x === 'number' && Number.isFinite(x);
const ewNumOrNull = x => ewIsNum(x) ? x : null;
const ewGain = (a,b) => ewIsNum(a) && a>0 && ewIsNum(b) && b>0 ? (b/a-1)*100 : null;
let EW_SNAP = null, ewRoleFilter = '全部', EW_CUR_END = '';
function ewMakeSnapshot(r){
  if(!Array.isArray(r.dates) || !Array.isArray(r.stages) || !Array.isArray(r.earnStreak?.eventsAll) || !r.themeDetail || !r.ladderFull || !r.brkTrack?.days) return null;
  const dates=[...new Set(r.dates.filter(d=>typeof d==='string' && /^\d{8}$/.test(d)))].sort();
  if(dates.length<3) return null;
  const byDate = a => a.reduce((map,x)=>{ (map[x.date || x.d] ||= []).push(x); return map; },Object.create(null));
  const stages=byDate(r.stages), earns=byDate(r.earnStreak.eventsAll), cycles=byDate(r.cycle?.days || []);
  const bmap=new Map(), ladders={}, rawThemes={};
  function bar(c,d){ if(!bmap.has(c)) bmap.set(c,new Map((r.klines?.[c] || []).map(k=>[k[0],k]))); return bmap.get(c).get(d); }
  const mark = k => !k || !k.slice(1,5).every(x=>ewIsNum(x)&&x>0) ? '缺行情' : k[3]===k[4] ? '一字' : ewIsNum(k[5]) && k[5]<=0 ? '缺成交' : '有价格区间';
  for(const d of dates){
    const rows=r.themeDetail[d] || [], present=new Map();
    for(const t of rows){ const n=ewNormTheme(t.name); if(!present.has(n) || present.get(n).count<t.count) present.set(n,t); }
    rawThemes[d]=present;
    const full=r.ladderFull[d] || {}, normalized=new Map();
    for(const [n,stocks] of Object.entries(full)) normalized.set(ewNormTheme(n),stocks);
    for(const [n,t] of present) if(!normalized.has(n)) normalized.set(n,t.stocks || []);
    ladders[d]=Object.fromEntries([...normalized].map(([n,stocks])=>[n,[...new Map(stocks.map(s=>[s.code,{code:s.code,name:s.name,b:ewNumOrNull(s.boards) || 1,t:s.t || s.time || '',shape:s.s || ''}])).values()]]));
  }
  const breaks=r.brkTrack.days;
  const history=dates.map((d,i)=>{
    const prev=dates[i-1], prev2=dates[i-2], m=stages[d]?.[0] || {}, cy=cycles[d]?.[0];
    const todayZt=new Map((r.lb?.[d] || []).map(s=>[s[3],s[1]]));
    for(const s of Object.values(ladders[d]).flat()) todayZt.set(s.code,Math.max(s.b,todayZt.get(s.code)||0));
    const lookup=new Map((cy?.det?.d2 || []).filter(s=>ewIsNum(s.chg)).map(s=>[s.c,s.chg]));
    const themes=[...rawThemes[d]].map(([n,t])=>{
      const last=dates.slice(Math.max(0,i-4),i).findLast(x=>rawThemes[x].has(n));
      const before=rawThemes[prev]?.get(n);
      const step=before ? (t.count>before.count?'加强':t.count<before.count?'转弱':'反复') : last?'反复':i>=4?'启动':'待判';
      return {n,count:ewNumOrNull(t.count),max:ewNumOrNull(t.maxB),step,prev:ewNumOrNull(before?.count)};
    }).sort((a,b)=>b.count-a.count);
    const evs=(earns[d] || []).map(e=>{
      const k0=bar(e.code,prev2||e.d0), k1=bar(e.code,prev||e.d1), k2=bar(e.code,d);
      const observed=[k0,k1,k2].map(mark);
      const p1=ewGain(k0?.[2],k1?.[2]), p2=ewGain(k1?.[2],k2?.[2]);
      const pass=observed.every(x=>x==='有价格区间') && p1>0 && p2>0;
      const theme=ewNormTheme(e.theme);
      return {code:e.code,name:e.name,b:ewNumOrNull(e.b),theme,gap:!!e.gapT,gap1:!!e.gap1,p1,p2,observed,pass,shape:e.s || ''};
    }).sort((a,b)=>Number(b.pass)-Number(a.pass)||b.b-a.b||Number(b.gap)-Number(a.gap));
    const boardMoney=(r.money?.[d] || []).map(x=>({n:ewNormTheme(x.theme),count:ewNumOrNull(x.count),max:ewNumOrNull(x.maxB),lead:x.lead,leadCode:x.leadCode}));
    const listed=r.lb?.[d] || [];
    const showStock=(x,n)=>({...x,chg:ewGain(bar(x.code,prev)?.[2],bar(x.code,d)?.[2]),gap:evs.some(e=>e.code===x.code&&e.gap),earn:evs.some(e=>e.code===x.code),continuation:n?ladders[prev]?.[n]?.some(y=>y.code===x.code&&y.b<x.b):undefined});
    const themeLadders=Object.fromEntries(Object.entries(ladders[d]).map(([n,ss])=>[n,ss.map(x=>showStock(x,n)).sort((a,b)=>b.b-a.b||a.t.localeCompare(b.t))]));
    const marketLadder=listed.map(([name,b,theme,code,t])=>showStock({code,name,b:ewNumOrNull(b),theme:ewNormTheme(theme),t})).sort((a,b)=>b.b-a.b);
    const transmissions=Object.create(null);
    for(const [n,stocks] of Object.entries(ladders[prev] || {})){
      const raw=r.transmit?.[d]?.[n] || Object.entries(r.transmit?.[d] || {}).find(([x])=>ewNormTheme(x)===n)?.[1];
      const byCode=new Map(stocks.map(s=>[s.code,s]));
      const value=s=>lookup.get(s.code) ?? ewGain(bar(s.code,prev)?.[2],bar(s.code,d)?.[2]);
      const layers=[s=>s.b>=3,s=>s.b===2,s=>s.b===1].map((test,j)=>{
        const s=[...byCode.values()].filter(test);
        const rows=s.map(x=>({...x,p:value(x),up:(todayZt.get(x.code)||0)>x.b}));
        const v=rows.filter(x=>ewIsNum(x.p));
        const q=raw?.L?.[j];
        return q ? {n:q.n,cn:q.cn,avg:q.avg,win:q.win,pr:q.pr,rows,raw:true}
          : {n:s.length,cn:v.length,avg:ewMean(v.map(x=>x.p)),win:v.length?100*v.filter(x=>x.p>0).length/v.length:null,pr:rows.filter(x=>x.up).length,rows};
      });
      const next=ladders[d][n];
      transmissions[n]={layers,new1:raw?.n1 ?? (next ? next.filter(x=>x.b===1).length : null),count:rawThemes[prev].get(n)?.count,listed:!!next};
    }
    const rotations=[];
    for(const [from, ss] of Object.entries(ladders[prev] || {})){
      const codes=new Set(ss.map(s=>s.code));
      for(const [to, nn] of Object.entries(ladders[d])){
        if(from===to) continue;
        const common=nn.filter(s=>codes.has(s.code) && !ladders[d][from]?.some(x=>x.code===s.code) && !ladders[prev]?.[to]?.some(x=>x.code===s.code));
        if(common.length) rotations.push({from,to,common});
      }
    }
    const instances=(breaks[d] || []).filter(x=>x.n>=0&&x.n<=2 && dates[i-x.n]===x.bd).map(x=>{
      const ix=i-x.n, pre=dates[ix-1];
      const then=Object.entries(ladders[pre] || {}).filter(([,s])=>s.some(a=>a.code===x.code)).map(([n])=>n);
      const today=(breaks[d] || []).find(y=>y.code===x.code && y.bd===x.bd);
      const path=[0,1,2].map(j=>{ if(ix+j>i) return null; const row=(breaks[dates[ix+j]] || []).find(y=>y.code===x.code && y.bd===x.bd); return row ? {d:dates[ix+j],chg:row.chg,cum:row.cum} : null; });
      const k=bar(x.code,d), p=bar(x.code,prev);
      return {...x,b:ewNumOrNull(x.b),theme:then.join(' / '),path,rebound:x.n>0 && !!p && !!k && k[2]>p[4],cum:today?.cum};
    }).sort((a,b)=>a.n-b.n || (a.cum??Infinity)-(b.cum??Infinity));
    return {d,stage:m.stage||'未知',height:m.spaceTop??null,zt:m.ztCount??null,ceiling:m.suppress??null,leader:m.spaceFull||[],feedback:cy?.neg??null,negNames:cy?.negNames||[],themes,themeLadders,marketLadder,boardMoney,evs,breaks:instances,transmissions,rotations,sentiment:{r1:cy?.r1??null,r2a:cy?.r2a??null,r2b:cy?.r2b??null,cnt12:cy?.cnt12??null,score:cy?.score??null},negBreaks:instances.filter(x=>ewIsNum(x.cum)&&x.cum<0).length};
  });
  return {schema:1,updated:String(r.updated||''),days:history};
}
function ewThemeRows(d){
  const names=[...new Set([...d.themes.map(t=>t.n),...Object.keys(d.themeLadders),...d.boardMoney.map(t=>t.n),...d.evs.map(e=>e.theme)].filter(Boolean))];
  return names.map(n=>{
    const theme=d.themes.find(x=>x.n===n), board=d.boardMoney.find(x=>x.n===n), earns=d.evs.filter(x=>x.theme===n);
    const ladder=d.themeLadders[n]||[];
    return {n,theme,board,earns,ladder,count:theme?.count??board?.count??null,max:theme?.max??board?.max??(ladder.length?Math.max(...ladder.map(s=>s.b)):null)};
  }).sort((a,b)=>b.earns.length-a.earns.length||Number(!!b.board)-Number(!!a.board)||(b.count??-1)-(a.count??-1));
}
function ewMergeCand(map, stock, theme=''){
  if(!stock?.code)return;
  const cur=map.get(stock.code)||{code:stock.code,name:stock.name,b:stock.b||0,t:stock.t||'',shape:stock.shape||'',chg:stock.chg,themes:new Set(),roles:new Set(),evidence:[],risks:[]};
  cur.name=cur.name||stock.name; cur.b=Math.max(cur.b||0,stock.b||0); cur.t=cur.t||stock.t||''; cur.shape=cur.shape||stock.shape||'';
  if(!ewIsNum(cur.chg)&&ewIsNum(stock.chg))cur.chg=stock.chg;
  if(theme)cur.themes.add(theme);
  map.set(stock.code,cur);
}
function ewClassify(d,rows){
  const map=new Map();
  d.marketLadder.forEach(s=>ewMergeCand(map,s,s.theme));
  for(const row of rows)row.ladder.forEach(s=>ewMergeCand(map,s,row.n));
  d.evs.forEach(s=>ewMergeCand(map,s,s.theme));
  const spaceTop=Math.max(0,...d.marketLadder.map(s=>s.b||0));
  const spaceCodes=new Set(d.marketLadder.filter(s=>spaceTop>=2&&s.b===spaceTop).map(s=>s.code));
  const earnByCode=new Map(d.evs.map(e=>[e.code,e]));
  for(const c of map.values()){
    const earn=earnByCode.get(c.code);
    if(spaceCodes.has(c.code))c.roles.add('空间龙头');
    for(const theme of c.themes){
      const row=rows.find(x=>x.n===theme); if(!row)continue;
      const highest=Math.max(0,...row.ladder.map(s=>s.b||0));
      const isLeader=c.b===highest&&highest>=2, boardConfirmed=!!row.board, broadEnough=(row.count||0)>=4;
      if(isLeader&&(boardConfirmed||broadEnough||earn))c.roles.add('题材龙头');
      const newTheme=['启动','加强'].includes(row.theme?.step), belowSpace=spaceTop===0||c.b<spaceTop;
      if(isLeader&&c.b>=2&&belowSpace&&newTheme&&['节点','补涨'].includes(d.stage))c.roles.add('补涨核心');
    }
    if(earn&&!c.roles.size)c.roles.add('题材龙头');
    if(!c.roles.size)continue;
    let score=28;
    if(c.roles.has('空间龙头')){score+=18;c.evidence.push('全市场最高可参与板位');}
    if(c.roles.has('题材龙头')){score+=15;c.evidence.push('题材内最高连板');}
    if(c.roles.has('补涨核心')){score+=12;c.evidence.push('节点/补涨阶段的新题材承接');}
    if(earn){score+=22;c.evidence.push('连续两日换手涨停');}
    if(earn?.gap){score+=4;c.evidence.push('当日向上跳空');}
    const themed=[...c.themes].map(n=>rows.find(x=>x.n===n)).filter(Boolean);
    if(themed.some(x=>x.board)){score+=10;c.evidence.push('进入题材赚钱效应榜');}
    if(themed.some(x=>['启动','加强'].includes(x.theme?.step))){score+=5;c.evidence.push('题材处于启动/加强');}
    const helpers=themed.reduce((best,x)=>Math.max(best,x.ladder.filter(s=>s.code!==c.code&&s.b>=2).length),0);
    if(helpers){score+=Math.min(8,helpers*4);c.evidence.push('连板助攻 '+helpers+' 只');}
    if(c.shape==='一字'){score-=15;c.risks.push('一字板，可参与性不足');}
    if(!helpers&&c.roles.has('题材龙头'))c.risks.push('缺少连板助攻');
    if(themed.some(x=>x.theme?.step==='转弱'))c.risks.push('题材涨停家数转弱');
    if(d.feedback)c.risks.push('市场出现高位集中负反馈');
    if(d.negBreaks>=2)c.risks.push('高位断板亏损正在扩散');
    c.score=Math.max(0,Math.min(99,score)); c.earn=earn; c.helpers=helpers;
  }
  return [...map.values()].filter(x=>x.roles.size).sort((a,b)=>b.score-a.score||b.b-a.b||a.code.localeCompare(b.code));
}
/* v117：抽公共 picks 计算——「赚钱效应在哪」展示与「导出图片」共用同一口径，
   避免两处逻辑漂移。返回 {picks, groups, themeKeys}。 */
function ewPicks(end){
  const R=window.REVIEW||{};
  const zt=(R.dayZT||{})[end]||{};
  const gm=((R.gapMap||{})[end])||{};
  const picks=[];
  for(const code in zt){
    const v=zt[code]; if(!v||v.length<5) continue;
    const b=Number(v[3])||0;
    if(b<2) continue;                                   // v110：至少连板股
    if(gm[code]!==1) continue;                          // v110：必须有缺口（今低>昨涨停价）
    const s=v[2]||''; if(s==='一字') continue;           // 一字买不进，不在赚钱效应名单
    picks.push({code,name:v[0]||'',t:v[1]||'',shape:s,b:b,theme:tName(v[4]||'')||'未归类'});
  }
  picks.sort((x,y)=>(y.b||0)-(x.b||0)||String(x.t).localeCompare(String(y.t))||String(x.code).localeCompare(String(y.code)));
  const groups=new Map();
  picks.forEach(p=>{ if(!groups.has(p.theme)) groups.set(p.theme,[]); groups.get(p.theme).push(p); });
  const themeKeys=[...groups.keys()].sort((a,b)=>{
    if(a==='未归类') return 1; if(b==='未归类') return -1;
    const le=((R.ladders||{})[end]||{})[a]||{}, lf=((R.ladders||{})[end]||{})[b]||{};
    return (((lf.count||0)*100+(lf.maxB||0)*10)-((le.count||0)*100+(le.maxB||0)*10))||a.localeCompare(b,'zh-CN');
  });
  return {picks,groups,themeKeys};
}
function ewRenderWhere(end){
  const host=document.getElementById('ew-root'); if(!host) return;
  EW_CUR_END=end;   // v117：记录当前展示日，供导出按钮取用
  const R=window.REVIEW||{};
  if(!EW_SNAP) EW_SNAP=ewMakeSnapshot(R);
  const d = EW_SNAP ? EW_SNAP.days.find(x=>x.d===end) : null;
  if(!d){ host.innerHTML='<div class="ew-empty">该交易日暂无赚钱效应复盘快照。</div>'; return; }
  const avg=(d.sentiment.r1!=null&&d.sentiment.r2b!=null)?Math.round((d.sentiment.r1*100+d.sentiment.r2b*100)/2):null;
  const status=d.feedback||d.negBreaks>=2?'风险扩散':avg!=null&&avg>=60?'赚钱扩散':'局部赚钱';
  const statColor=status==='风险扩散'?'var(--down)':status==='赚钱扩散'?'var(--up)':'var(--gold)';
  const ctx='<div class="ew-ctx"><span>赚钱效应状态 <b style="color:'+statColor+'">'+status+'</b></span>'+
    '<span>市场阶段 <b>'+escHtml(d.stage)+'</b></span><span>空间高度 <b>'+count2(d.height)+' 板</b></span>'+
    '<span>涨停 <b>'+count2(d.zt)+'</b> 只</span><span>昨涨停今红盘 <b>'+(d.sentiment.r2b==null?'—':Math.round(d.sentiment.r2b*100)+'%')+'</b></span></div>';
  /* v110：整理展示当日「有缺口的连板股」——赚钱效应股（缺口＝今日最低价＞昨日涨停价，硬条件）。
     筛选：①连板股 b≥2；②当日有缺口 gapMap[end][code]===1；③非一字（一字买不进，另行特别标记）。
     形态「赚T」「赚钱」已合并为「赚钱」；按题材分组（每题材一块底色）。v117：改用公共 ewPicks。 */
  const {picks,groups,themeKeys}=ewPicks(end);
  let grpHtml='';
  if(picks.length){
    grpHtml=themeKeys.map((th,idx)=>{
      const list=groups.get(th);
      const hue=(205+idx*137.508)%360;
      const bg='hsl('+hue.toFixed(0)+',62%,55%,.10)', bd='hsl('+hue.toFixed(0)+',62%,62%,.36)', fg='hsl('+hue.toFixed(0)+',72%,74%)';
      const isNone=(th==='未归类');
      const le=((R.ladders||{})[end]||{})[th]||{};
      const ztN=le.count||0;
      const headTh=isNone
        ? '<span class="thgrp-th" style="color:var(--dim)">未归类</span>'
        : '<span class="thgrp-th" style="color:'+fg+'" data-th="'+escHtml(th)+'" data-d="'+end+'" title="点看「'+escHtml(th)+'」当日题材梯队">'+escHtml(th)+'</span>'+
          thLadderTag(end, th)+
          (ztN?'<span class="thgrp-zt" title="该板块当日涨停家数">板块涨停 '+ztN+'</span>':'');
      const chips=list.map(p=>{
        const gap='<i class="gap-yb">缺口</i>';
        const hi=p.b>=3?' hi3':'';   // v121：≥3板赚钱效应股加粗加亮
        return '<span class="ep-ch nx nx-sm'+hi+'" data-c="'+escHtml(p.code)+'" data-n="'+escHtml(p.name)+'" data-d="'+end+'" '+
          'title="'+escHtml(p.name)+' · '+p.b+'板'+(p.b>=3?'（≥3板高亮）':'')+' · 形态 '+shapeName(p.shape)+(p.t?' · 首封 '+p.t:'')+' · 有缺口（今低&gt;昨涨停价）｜点看日K">'+
          '<b>'+leadName(p.name, p.code, end)+'</b><em class="b">'+p.b+'板</em>'+shapeTag(end,p.code,p.shape)+
          (p.t?'<i class="hi2">'+escHtml(p.t)+'</i>':'')+gap+'</span>';
      }).join('');
      return '<div class="thgrp" style="background:'+bg+';border-color:'+bd+'">'+
        '<div class="thgrp-h">'+headTh+'<span class="thgrp-zt">'+list.length+' 只有缺口的连板股</span></div>'+
        '<div class="thgrp-body">'+chips+'</div></div>';
    }).join('');
  }
  host.innerHTML=ctx+(picks.length
      ? grpHtml
      : '<div class="ew-empty">该交易日无「有缺口的连板股」（≥2板 且 今日最低价＞昨日涨停价）。</div>')+
    '<div class="ew-note">按题材展示当日<b style="color:var(--gold)">有缺口的连板股</b>（≥2板、今日最低价＞昨日涨停价＝昨日买入者全部获利，形态合并为「赚钱」）；'+
    '一字涨停全天封死买不进，另行特别标记、不在本名单。<b style="color:#ffe9a8">≥3 板个股名称加粗加亮</b>（赚钱效应强）。点个股看日K，点题材看当日梯队。</div>';
  host.querySelectorAll('.ep-ch').forEach(el=>{
    el.onclick=ev=>{ ev.stopPropagation(); showK(el.dataset.c, el.dataset.n, ev, el.dataset.d); };
  });
  host.querySelectorAll('.thgrp-th[data-th],.thgrp-lad[data-th]').forEach(el=>{
    el.onclick=ev=>{ ev.stopPropagation(); openLadPop(el.dataset.th, el.dataset.d, ev); };
  });
}
/* v117：一键导出「赚钱效应在哪」个股图片（按题材分类，含名称+代码）
   口径与展示完全一致（复用 ewPicks）；Canvas 绘制为浅色图片便于保存/分享。 */
function ewExportPng(end){
  end=end||((window.REVIEW||{}).today||'');
  const {picks,groups,themeKeys}=ewPicks(end);
  if(!picks.length){ toast('该交易日无「有缺口的连板股」可导出'); return; }
  const R=window.REVIEW||{};
  if(!EW_SNAP) EW_SNAP=ewMakeSnapshot(R);   // 未渲染模块时也能带出状态徽标
  const d=EW_SNAP?EW_SNAP.days.find(x=>x.d===end):null;
  const W=900, PAD=36, CARD_GAP=16, CHIP_H=54, CHIP_GAP=10;
  const dpr=2;
  const COLS=2;
  const cards=themeKeys.map((th,i)=>{
    const list=groups.get(th);
    const rows=Math.ceil(list.length/COLS);
    return {th,list,h:54+rows*(CHIP_H+CHIP_GAP)+14,hue:(205+i*137.508)%360};
  });
  let totalH=PAD+70+16;
  cards.forEach((c,i)=>{ totalH+=c.h+(i<cards.length-1?CARD_GAP:0); });
  totalH+=54+PAD;
  const canvas=document.createElement('canvas');
  canvas.width=W*dpr; canvas.height=totalH*dpr;
  const ctx=canvas.getContext('2d'); ctx.scale(dpr,dpr);
  const FONT='"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
  ctx.fillStyle='#f5f6f8'; ctx.fillRect(0,0,W,totalH);
  const IN=W-PAD*2;
  ctx.fillStyle='#1f2733'; ctx.font='bold 30px '+FONT; ctx.textBaseline='top';
  ctx.fillText('赚钱效应在哪 · 个股清单',PAD,PAD-2);
  ctx.fillStyle='#5b6573'; ctx.font='15px '+FONT;
  ctx.fillText(elrnDstr(end)+' · 有缺口的连板股（≥2板、今低＞昨涨停价）· 共 '+picks.length+' 只 / '+themeKeys.length+' 个题材',PAD,PAD+36);
  if(d){
    const avg=(d.sentiment.r1!=null&&d.sentiment.r2b!=null)?Math.round((d.sentiment.r1*100+d.sentiment.r2b*100)/2):null;
    const status=d.feedback||d.negBreaks>=2?'风险扩散':avg!=null&&avg>=60?'赚钱扩散':'局部赚钱';
    ctx.font='bold 14px '+FONT;
    const tw=ctx.measureText(status).width+24;
    ctx.fillStyle=status==='风险扩散'?'#d43b3b':status==='赚钱扩散'?'#c8912a':'#2d6ac0';
    ewRoundRect(ctx,W-PAD-tw,PAD-1,tw,28,14); ctx.fill();
    ctx.fillStyle='#fff'; ctx.fillText(status,W-PAD-tw+12,PAD+4);
  }
  let y=PAD+70+16;
  cards.forEach(c=>{
    const accent='hsl('+c.hue.toFixed(0)+',58%,46%)';
    const softBd='hsl('+c.hue.toFixed(0)+',45%,80%)';
    const softBg='hsl('+c.hue.toFixed(0)+',70%,96%)';
    ctx.fillStyle='#ffffff'; ewRoundRect(ctx,PAD,y,IN,c.h,12); ctx.fill();
    ctx.strokeStyle=softBd; ctx.lineWidth=1.5; ctx.stroke();
    ctx.fillStyle=softBg; ewRoundRect(ctx,PAD,y,IN,46,12); ctx.fill();
    ctx.fillStyle=accent; ctx.fillRect(PAD,y+8,5,30);
    ctx.fillStyle=accent; ctx.font='bold 21px '+FONT; ctx.textBaseline='middle';
    ctx.fillText(c.th,PAD+18,y+23);
    const ztN=((R.ladders||{})[end]||{})[c.th]||{};
    const tag=(c.th==='未归类'?'':(ztN.count?'板块涨停 '+ztN.count+' 家 · ':''))+c.list.length+' 只';
    ctx.fillStyle='#7a8492'; ctx.font='13px '+FONT;
    ctx.fillText(tag,W-PAD-14-ctx.measureText(tag).width,y+24);
    const cw=(IN-PAD-CHIP_GAP-(COLS-1)*CHIP_GAP)/COLS;
    c.list.forEach((p,j)=>{
      const col=j%COLS, row=Math.floor(j/COLS);
      const x=PAD+PAD/2+col*(cw+CHIP_GAP), cy=y+54+row*(CHIP_H+CHIP_GAP);
      const hi3=(p.b||0)>=3;   // v121：≥3板赚钱效应股加粗加亮（与页面展示同口径）
      ctx.fillStyle=hi3?'#fff8e4':'#fbfcfe'; ewRoundRect(ctx,x,cy,cw,CHIP_H,9); ctx.fill();
      ctx.strokeStyle=hi3?'#e0b53a':'#e3e8ef'; ctx.lineWidth=hi3?2:1; ctx.stroke();
      ctx.fillStyle=hi3?'#d19b12':accent; ctx.fillRect(x,cy+8,hi3?5:3,CHIP_H-16);
      ctx.fillStyle=hi3?'#9a6a06':'#1f2733'; ctx.font=(hi3?'bold 20px':'bold 18px')+' '+FONT; ctx.textBaseline='top';
      ctx.fillText(p.name,x+14,cy+8,Math.max(60,cw-110));
      ctx.fillStyle=hi3?'#a5823c':'#8a94a3'; ctx.font=(hi3?'bold 13px':'13px')+' '+FONT;
      ctx.fillText(p.code,x+14,cy+31);
      ctx.textAlign='right';
      ctx.fillStyle=hi3?'#b8860b':'#c8912a'; ctx.font=(hi3?'bold 16px':'bold 14px')+' '+FONT;
      ctx.fillText((p.b||0)+'板',x+cw-12,cy+8);
      ctx.fillStyle='#5b6573'; ctx.font='12px '+FONT;
      const shp=shapeName(p.shape);
      ctx.fillText((shp&&shp!=='普通'?shp+' · ':'')+(p.t||''),x+cw-12,cy+30);
      ctx.textAlign='left';
    });
    y+=c.h+CARD_GAP;
  });
  ctx.fillStyle='#8a94a3'; ctx.font='12px '+FONT; ctx.textBaseline='top';
  ctx.fillText('口径：当日涨停池 ≥2 连板 · 今低＞昨涨停价（有缺口）· 排除一字 · 按题材分类',PAD,y-2);
  ctx.fillText('生成时间：'+new Date().toLocaleString('zh-CN')+' · 数据来源：本地复盘',PAD,y+20);
  try{
    canvas.toBlob(blob=>{
      if(!blob){ toast('导出失败：图片生成异常'); return; }
      const url=URL.createObjectURL(blob);
      const a=document.createElement('a'); a.href=url;
      a.download='赚钱效应个股_'+end+'.png';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(()=>URL.revokeObjectURL(url),1500);
      toast('已导出 '+picks.length+' 只个股（按 '+themeKeys.length+' 个题材分类）');
    },'image/png');
  }catch(e){ toast('导出失败：'+e.message); }
}
function ewRoundRect(ctx,x,y,w,h,r){
  ctx.beginPath();
  ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath();
}
/* v104：点个股名称→日K弹窗（底部自动带题材梯队/涨停时间），标题补涨停形态徽标 */
async function ewOpenK(code, name, ev, end, shape){
  await showK(code, name, ev, end);
  const pop = document.getElementById('kpop');
  const t = document.getElementById('kpop-t');
  // v105：showK 标题已统一补形态徽标（.sp），此处仅在标题仍无形态徽标时兜底补充
  if(pop && pop.style.display==='block' && t && !t.querySelector('.sp')){
    const sh = shapeOf(end, code, shape);
    if(sh) t.insertAdjacentHTML('beforeend', ' <em class="sp ew-ksp '+shapeCls(sh.s)+'" style="margin-left:6px" title="涨停形态">形态 '+shapeName(sh.s)+'</em>');
  }
}
const escHtml=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const count2=x=>ewIsNum(x)?x:'—';
const ewPct=(x,d=1)=>ewIsNum(x)?(x>0?'+':'')+x.toFixed(d)+'%':'—';

/* ① 赚钱效应名单：个股（板位/缺口/当日状态） + 题材（当日梯队） */
/* v168：今日复盘顶部独立模块——当日空间龙头 + 昨日赚钱效应股今表现。
   数据源与历史复盘相同：空间龙头取 histReview.days[d].leader；昨日赚钱效应今表现取 earnToday[d]。
   从历史复盘每日 header 移入，跟随「回看截止日」联动。 */
function paintDTop(end){
  const root = document.getElementById('dtop-root');
  if(!root) return;
  const R = window.REVIEW||{}, H = R.histReview||{}, days = H.days||{};
  const y = days[end]||{};
  const hint = document.getElementById('dtop-hint');
  if(hint) hint.textContent = '回看截止日 '+fmtDate(end)+' · 点龙头看日K、点压制看断板龙头、点红盘率看个股明细';
  let h = '<div class="dtop-bar">';
  // 空间龙头
  if(y.leader){
    h += '<span class="hr-ld" data-c="'+y.leader.code+'" data-n="'+y.leader.name+'" data-d="'+end+'" '+
      'title="当日空间龙头 · 点看日K">空间龙头 <b>'+leadName(y.leader.name, y.leader.code, end)+'</b> '+
      y.leader.boards+'板 '+shapeTag(end, y.leader.code)+
      (y.leader.gap!=null? (y.leader.gap? '<i class="gp">缺口</i>':'<i class="gp ng">长腿</i>') : '')+'</span>';
  } else {
    h += '<span class="dtop-none">当日无空间龙头</span>';
  }
  h += '<span class="hr-top">空间高度 '+(y.spaceTop==null?'—':y.spaceTop)+' 板</span>';
  /* v173：当日空间龙头显示「空间压制情况」（与空间情绪明细表同口径：突破/主升显示阶段+高度；
     其余显示压制高度，可点击弹出形成压制的断板空间龙头）。数据源 R.stages 按 end 日索引。 */
  const sd = (R.stages||[]).find(x=>x.date===end) || {};
  const hot = sd.stage==='突破' || sd.stage==='主升';
  const broke = sd.suppress!=null && sd.spaceTop>sd.suppress;
  if(hot){
    h += '<span class="hr-sup" style="color:'+(sd.stage==='突破'?C.up:'#b07cf0')+';font-weight:bold">'+
         sd.stage+' '+(sd.spaceTop||0)+'板</span>';
  } else if(sd.suppress!=null){
    h += '<span class="hr-sup clickable" data-sup="1" title="点击查看形成空间压制的断板空间龙头">'+
         '空间压制 <b>'+sd.suppress+'板 ▾</b></span>';
  } else if(broke){
    h += '<span class="hr-sup" style="color:'+C.up+';font-weight:bold">突破 '+(sd.spaceTop||0)+'板</span>';
  } else {
    h += '<span class="hr-sup">空间压制 —</span>';
  }
  h += '<span class="dtop-sep">｜</span>';
  // 昨日赚钱效应股今表现
  const PE = (R.earnToday||{})[end];
  if(PE && PE.n){
    h += '<span class="hr-prevearn" data-pe="1" data-d="'+end+'" '+
      'title="点击查看明细：昨日（'+fmtDate(PE.prev)+'）的 '+PE.n+
      ' 只赚钱效应个股（连板+缺口+非一字），今日（'+fmtDate(end)+'）个股·题材·涨跌幅，按题材分组">'+
      '昨日赚钱效应股今表现 红盘率 <b class="'+((PE.redPct!=null?PE.redPct:0)>=50?'up':'dn')+'">'+
      (PE.redPct!=null?PE.redPct:'—')+'%</b> · 均涨 <b class="'+(PE.avg>0?'up':(PE.avg<0?'dn':''))+'">'+
      (PE.avg>0?'+':'')+PE.avg+'%</b> <i style="font-style:normal;opacity:.72;font-size:9.5px">▸明细</i></span>';
  } else {
    h += '<span class="dtop-none">昨日赚钱效应股今表现 —</span>';
  }
  h += '</div>';
  root.innerHTML = h;
  root.querySelectorAll('.hr-ld').forEach(el=>{
    el.onclick = ev=>{ ev.stopPropagation(); if(el.dataset.c) showK(el.dataset.c, el.dataset.n, ev, el.dataset.d); };
  });
  root.querySelectorAll('.hr-sup[data-sup]').forEach(el=>{
    el.onclick = ev=>{ ev.stopPropagation(); const d=(R.stages||[]).find(x=>x.date===end); if(d && d.suppress!=null) showSupPop(d, ev); };
  });
  root.querySelectorAll('.hr-prevearn[data-pe]').forEach(el=>{
    el.onclick = ev=>{ ev.stopPropagation(); openPrevEarnDetail(el.dataset.d, ev); };
  });
}

function paintEarn(){
  const root = document.getElementById('es-root');
  if(!root) return;
  const E = (window.REVIEW||{}).earnStreak || {};
  const evsAll = E.eventsAll || [];
  const ds = epDays(), last = ds[ds.length-1] || '';
  const end = epEndDate();
  const ei = ds.indexOf(end);
  const start = ds[Math.max(0, ei-EP_W+1)] || end;
  epFillDPick();
  document.querySelectorAll('.ep-w').forEach(b=>b.classList.toggle('on', +b.dataset.w===EP_W));
  const hd = document.getElementById('ep-hd'), rg = document.getElementById('ep-range');
  if(hd) hd.textContent = '近 '+EP_W+' 个交易日 · 赚钱效应股：3 板或以上 · 连续两日换手涨停 · 当日最低价＞昨日涨停价（昨日买入者全部获利）'+
    (end && end!==last ? ' · 回看 '+fmtDate(end) : '');
  if(rg) rg.textContent = fmtDate(start)+' ~ '+fmtDate(end)+(end!==last ? '（历史回看）' : '');
  /* v74：今日复盘显示市场阶段（点击跳空间情绪明细表） */
  paintDpStage('decision', end);
  /* v168：顶部独立模块——当日空间龙头 + 昨日赚钱效应股今表现（从历史复盘移入，跟随回看截止日） */
  paintDTop(end);

  const best = {};
  for(const e of evsAll){
    if(e.d < start || e.d > end) continue;
    if(!best[e.code] || e.d > best[e.code].d) best[e.code] = e;
  }
  const evs = Object.values(best)
    .sort((a,b)=> b.d.localeCompare(a.d) || b.b-a.b || a.code.localeCompare(b.code));
  let h = '';
  if(!evs.length){
    h = '<div class="sub" style="padding:10px 2px">'+fmtDate(start)+' ~ '+fmtDate(end)+' 暂无赚钱龙头。</div>';
  } else {
    const by = {};
    evs.forEach(e=>{ (by[e.d]||(by[e.d]=[])).push(e); });
    Object.keys(by).sort((a,b)=>b.localeCompare(a)).forEach(d=>{
      const arr = by[d];
      h += '<div class="ep-dayh">'+fmtDate(d)+' · 赚钱龙头 <b>'+arr.length+'</b> 个</div><div class="ep-rows">'+
        arr.map(e=>{
          const g = e.gapT ? '<i class="gap">缺口</i>' : (e.gap1 ? '<i class="gapi">前日缺口</i>' : '');
          const tier = e.theme ? tierOf(e.d, e.theme) : '';
          return '<span class="ep-ch" data-c="'+e.code+'" data-n="'+e.name+'" data-d="'+e.d+'" '+
            'title="'+e.name+' '+e.b+'板'+(e.s? ' · 形态 '+shapeName(e.s):'')+' · 点看日K（箭头指 '+fmtDate(e.d)+'）">'+
            '<b>'+leadName(e.name, e.code, e.d)+'</b><em class="b">'+e.b+'板</em>'+shapeTag(e.d, e.code, e.s)+g+stateTag(e.d, e.code)+
            '<span class="th" data-th="'+(e.theme||'')+'" data-d="'+e.d+'"'+
            (e.theme? ' title="点看 '+fmtDate(e.d)+'「'+e.theme+'」当日梯队"':' title="当日无复盘题材归类"')+'>'+
            (e.theme||'—')+(tier? '<em class="tier">'+tier+'</em>':'')+'</span></span>';
        }).join('')+'</div>';
    });
  }
  root.innerHTML = h;
  root.querySelectorAll('.ep-ch').forEach(el=>{
    el.onclick = ev=>{ ev.stopPropagation(); showK(el.dataset.c, el.dataset.n, ev, el.dataset.d); };
  });
  root.querySelectorAll('.ep-ch .th').forEach(el=>{
    el.onclick = ev=>{ ev.stopPropagation();
      if(!el.dataset.th){ toast('该股当日无复盘题材归类'); return; }
      openLadPop(el.dataset.th, el.dataset.d, ev);
    };
  });
  paintNextEarn(end);
  paintYesterdayRec(end);   // v102：内含「昨日梯队今日反馈」折叠 + 今日最新梯队
  paintHeat(end);
  ewRenderWhere(end);       // v102：赚钱效应在哪（移植自上传复盘页）
  elrnRenderWeekBody();   // v97 周总结随填报刷新（子模块只读 localStorage，不依赖回看日）
  try{ initInfoFolds(); }catch(e){}   // v99：补回被重绘覆盖的子模块介绍 i 按钮
}

/* v86 昨日推荐股 → 今日表现：站在今日 d，取昨日 dp 的「明日赚钱效应候选」，
   用候选自带 nx（次日＝今日表现，全量日K算）显示今日涨幅/开盘/最高/涨停/炸板/兑现。
   v87：盘中触及涨停但收盘未封（nx.sh 且非涨停）显示为「炸板」（原「触板」）。 */
function paintYesterdayRec(d){
  const host = document.getElementById('ep-yrec');
  if(!host) return;
  const N = ((window.REVIEW||{}).nextEarn)||{};
  const ds = epDays(), i = ds.indexOf(d), dp = i>0 ? ds[i-1] : '';
  const hd = document.getElementById('ep-yrec-h'), sub = document.getElementById('ep-yrec-sub');
  if(hd) hd.innerHTML = '昨日推荐股 → 今日表现 <span class="sub">'+
    (dp? fmtDate(dp)+' 推荐 → '+fmtDate(d)+' 实际表现' : '')+'</span>';
  const arr = dp ? ((N.byDate||{})[dp]||[]) : [];
  if(!arr.length){
    host.innerHTML = '<div class="sub" style="padding:6px 2px">'+
      (dp? '昨日无赚钱效应候选推荐。' : '无上一交易日')+'</div>';
    if(sub) sub.textContent='';
    return;
  }
  const fnum = v => (v==null? '—' : (v>0?'+':'')+v.toFixed(2)+'%');
  const col = v => (v==null? 'var(--dim2)' : (v>=0? C.up : C.down));
  let ztN=0, zbN=0, hitN=0, done=0, chgSum=0, chgN=0;
  /* v105：「昨日梯队今日反馈」是「题材级」信息（同一题材的昨日梯队→今日表现），
     原逻辑按个股逐只生成，同题材有多只推荐股（如 11-18 的 4 只国产算力）就会
     重复渲染 4 个完全相同的反馈块。按题材去重：同一题材只在其第一只个股后展示一次。 */
  const seenFold = new Set();
  const cards = arr.map(e=>{
    const nx = e.nx;
    if(nx){
      if(nx.zt || e.ok===1) ztN++; if(nx.sh && !(nx.zt||e.ok===1)) zbN++;
      if(nx.chg!=null){chgSum+=nx.chg; chgN++;}
    }
    if(e.ok!==null){ done++; if(e.ok===1) hitN++; }
    const bTag = e.b+'板';
    const mk = e.ok===1 ? '<i class="hit">✓兑现'+(e.b1?' '+e.b1+'板':'')+'</i>'
             : (e.ok===0 ? '<i class="miss">未兑现</i>' : '<i class="na">待验证</i>');
    const isZt = (nx&&nx.zt) || e.ok===1;   // 兑现必涨停（兼容涨停价四舍五入边界）
    const ztTag = isZt ? '<i class="zt">涨停</i>' : (nx&&nx.sh ? '<i class="zb">炸板</i>' : '');
    const cls = nx&&nx.chg!=null ? (nx.chg>=0?' up':' dn') : '';
    const tip = e.name+'：'+fmtDate(dp)+' 推荐（'+bTag+(e.theme?' · '+e.theme:'')+'）→ '+
      (nx ? (fmtDate(d)+' 开盘 '+fnum(nx.op)+' / 最高 '+fnum(nx.high)+' / 最低 '+fnum(nx.low)+
             ' / 收盘 '+fnum(nx.chg)+(nx.zt?' 收涨停':(nx.sh?' 盘中触及涨停后炸板未封':'')))
          : '今日无行情数据')+
      (e.ok===1?' · 兑现赚钱效应股':(e.ok===0?' · 未兑现':''))+' ｜点看日K';
    /* v102：个股名后 → ①「昨日梯队今日反馈」折叠（v105 题材级去重，同题材只显示一次）→ ② 题材梯队情况（今日最新梯队为准） */
    const fKey = e.theme ? tName(e.theme) : '';
    const fold = (fKey && !seenFold.has(fKey)) ? (seenFold.add(fKey), relayFoldHtml(d, e.theme)) : '';
    const tierToday = e.theme ? tierOf(d, e.theme) : '';
    const themeLine = e.theme
      ? '<div class="yr-thline"><span class="yr-c" data-th="'+e.theme+'" data-d="'+d+'" style="color:#dcbafb" '+
        'title="点看 '+fmtDate(d)+'「'+e.theme+'」当日梯队">'+e.theme+(tierToday?' · 梯队 '+tierToday:'')+'</span></div>'
      : '';
    return '<div class="yr-item">'+
      '<span class="yr-card'+cls+'" data-c="'+e.code+'" data-n="'+e.name+'" data-d="'+d+'" title="'+tip+'">'+
        '<b>'+leadName(e.name, e.code, dp)+'</b><span class="yr-c">'+bTag+'</span>'+shapeTag(dp, e.code, e.s)+
        '<span class="yr-chg" style="color:'+col(nx&&nx.chg)+'">'+fnum(nx&&nx.chg)+'</span>'+
        ztTag+mk+
      '</span>'+ fold + themeLine +
      '</div>';
  }).join('');
  const avg = chgN? (chgSum/chgN) : null;
  const sum = '<div class="yr-sum">昨日推荐 <b>'+arr.length+'</b> 只 → 今日：'+
    '平均涨幅 <b style="color:'+col(avg)+'">'+fnum(avg)+'</b>'+
    ' · 涨停 <b>'+ztN+'</b> · 盘中炸板 <b>'+zbN+'</b>'+
    ' · 兑现赚钱效应 <b>'+hitN+'/'+done+'</b>'+(done?'（'+Math.round(hitN/done*100)+'%）':'')+
    ' <span style="color:var(--dim2)">｜点个股看日K、展开看昨日梯队今日反馈、点题材看今日梯队</span></div>';
  host.innerHTML = sum + '<div class="yr-list">'+cards+'</div>';
  host.querySelectorAll('.yr-card').forEach(el=>{
    el.onclick = ev=>{ ev.stopPropagation(); showK(el.dataset.c, el.dataset.n, ev, el.dataset.d); };
  });
  host.querySelectorAll('.yr-thline [data-th]').forEach(el=>{
    el.onclick = ev=>{ ev.stopPropagation();
      if(!el.dataset.th) return;
      openLadPop(el.dataset.th, el.dataset.d, ev);
    };
  });
  host.querySelectorAll('.yrfb .fbst').forEach(el=>{
    el.onclick = ev=>{ ev.stopPropagation(); showK(el.dataset.c, el.dataset.n, ev, el.dataset.d); };
  });
}

/* v82 明日赚钱效应候选：今日换手涨停≥2板，明日高开涨停（换手+跳空+晋级≥3板）即兑现 */
function paintNextEarn(d){
  const host = document.getElementById('ep-nx');
  if(!host) return;
  const N = ((window.REVIEW||{}).nextEarn)||{};
  const head = document.getElementById('ep-nx-h'), sub = document.getElementById('ep-nx-sub');
  /* v89：今日必须有题材效应——候选所属题材须在当日「题材炒作」入链题材(themeDetail)内，
     口径与题材炒作页题材选择完全同源；无题材/题材未入链的孤股不推荐。 */
  const rawArr = (N.byDate||{})[d] || [];
  const arr = rawArr.filter(e=>hasThemeEffect(d, e.code, e.theme));
  const R0 = window.REVIEW||{};
  /* v109：按题材分组，每个题材一个底色模块；题材间仍按强度(涨停家数×100+最高板×10)→完整度 排序。
     题材名后附「板块今日涨停数」(该题材当日真实涨停家数，取题材炒作 ladders.count)。 */
  const thMeta = th=>{
    const n=tName(th||''), L=R0.ladders||{}, le=L[d]?.[n]||{}, b=le.boards||[];
    const strength=(le.count||0)*100+(le.maxB||0)*10;
    const top=b.length?Math.max(...b):0;
    const full=(top>=2 && b.some(x=>x>=2&&x<top) && b.some(x=>x===1))?1:0;
    return {strength,full,n,count:le.count||0};
  };
  const boardZt = th=>{
    const m=thMeta(th); if(m.count) return m.count;
    const zt=(R0.dayZT||{})[d]||{}; let n=0;
    for(const c in zt){ if(tName((zt[c][4]||''))===m.n) n++; }
    return n;
  };
  const earnCnt=v=>earnThemeCount(d, v);
  /* v109 组内排序：连板高度(降序) → 缺口(有缺口优先) → 涨停时间(早优先) → code 兜底 */
  const cmpIn=(x,y)=>{
    if((y.b||0)!==(x.b||0)) return (y.b||0)-(x.b||0);
    const gx=x.gap===1?1:0, gy=y.gap===1?1:0;
    if(gx!==gy) return gy-gx;
    const sa=String(x.t||'99:99'), sb=String(y.t||'99:99');
    if(sa!==sb) return sa.localeCompare(sb);
    return String(x.code||'').localeCompare(String(y.code||''));
  };
  // 按题材建组（无题材归入「未归类」，排最后）
  const groups=new Map();
  arr.forEach(e=>{
    const key=tName(e.theme||'')||'未归类';
    if(!groups.has(key)) groups.set(key,[]);
    groups.get(key).push(e);
  });
  const noTh=groups.get('未归类')||[]; if(noTh.length) noTh.sort(cmpIn);
  const themeKeys=[...groups.keys()].filter(k=>k!=='未归类').sort((a,b)=>{
    const ma=thMeta(a), mb=thMeta(b);
    if(mb.strength!==ma.strength) return mb.strength-ma.strength;
    if(mb.full!==ma.full) return mb.full-ma.full;
    return a.localeCompare(b,'zh-CN');
  });
  if(noTh.length) themeKeys.push('未归类');
  themeKeys.forEach(k=>groups.get(k).sort(cmpIn));
  const ds = epDays(), isToday = !d || d===ds[ds.length-1];
  if(sub) sub.textContent = isToday
    ? '今日换手涨停≥2板 且 有题材效应（题材入链题材炒作图） · 明日「换手涨停＋最低价＞今最高＋晋级≥3板」即成赚钱效应股'
    : fmtDate(d)+' 候选（仅有题材效应） · 历史兑现回看';
  if(!arr.length){
    host.innerHTML = '<div class="sub" style="padding:6px 2px">'+fmtDate(d)+
      ' 无「有题材效应」的换手涨停 ≥2 板候选（'+rawArr.length+' 只候选中题材均未入链题材炒作图）。</div>';
    return;
  }
  const done = arr.filter(e=>e.ok!==null), hit = done.filter(e=>e.ok===1).length;
  const sum = isToday
    ? '<div class="nx-sum">今日候选 <b>'+arr.length+'</b> 只（点个股看日K、点题材看当日梯队）</div>'
    : '<div class="nx-sum">候选 <b>'+arr.length+'</b> 只 · 明日兑现 <b>'+hit+'/'+done.length+'</b>'+
      (done.length? '（'+Math.round(hit/done.length*100)+'%）':'')+' · 灰显＝未兑现</div>';
  // 每个题材一块底色模块；题材名后跟板块今日涨停数
  const grpHtml = themeKeys.map((th,idx)=>{
    const list=groups.get(th);
    const hue=(205+idx*137.508)%360;
    const bg='hsl('+hue.toFixed(0)+',62%,55%,.10)', bd='hsl('+hue.toFixed(0)+',62%,62%,.36)', fg='hsl('+hue.toFixed(0)+',72%,74%)';
    const isNone=(th==='未归类');
    const ztBadge=isNone?'':('<span class="thgrp-zt" title="该板块今日涨停家数">板块涨停 '+boardZt(th)+'</span>');
    const headTh=isNone
      ? '<span class="thgrp-th" style="color:var(--dim)">未归类</span>'
      : '<span class="thgrp-th" style="color:'+fg+'" data-th="'+escHtml(th)+'" data-d="'+d+'" title="点看「'+escHtml(th)+'」当日题材梯队">'+escHtml(th)+'</span>'+
        thLadderTag(d, th)+ztBadge;
    const chips=list.map(e=>{
      const g = e.gap===1 ? '<i class="gap">缺口</i>' : '';
      const mk = e.ok===1 ? '<i class="ok2">✓兑现'+(e.b1?' '+e.b1+'板':'')+'</i>'
               : (e.ok===0 ? '<i class="no2">未兑现</i>' : '');   // v109：删「待验证」
      const cls = e.ok===1 ? ' nx-ok' : (e.ok===0 ? ' nx-no' : '');
      return '<span class="ep-ch nx nx-sm'+cls+'" data-c="'+e.code+'" data-n="'+e.name+'" data-d="'+d+'" '+
        'title="'+e.name+' 今日 '+e.b+'板'+(e.s? ' · 形态 '+shapeName(e.s):'')+' · 明日最低需＞今涨停价 '+(e.hi?e.hi.toFixed(2):'—')+
        ' 元且换手涨停晋级≥3板 → 兑现赚钱效应 ｜点看日K">'+
        '<b>'+leadName(e.name, e.code, d)+'</b><em class="b">'+e.b+'板</em>'+shapeTag(d, e.code, e.s)+g+
        (e.t?'<i class="hi2">'+e.t+'</i>':'')+mk+'</span>';
    }).join('');
    return '<div class="thgrp" style="background:'+bg+';border-color:'+bd+'">'+
      '<div class="thgrp-h">'+headTh+'</div><div class="thgrp-body">'+chips+'</div></div>';
  }).join('');
  host.innerHTML = sum+grpHtml;
  host.querySelectorAll('.ep-ch').forEach(el=>{
    el.onclick = ev=>{ ev.stopPropagation(); showK(el.dataset.c, el.dataset.n, ev, el.dataset.d); };
  });
  host.querySelectorAll('.thgrp-th[data-th],.thgrp-lad[data-th]').forEach(el=>{
    el.onclick = ev=>{ ev.stopPropagation(); openLadPop(el.dataset.th, el.dataset.d, ev); };
  });
}

/* v102 昨日梯队今日反馈（折叠块）：给定今日 d 与题材，返回该题材「昨日梯队 → 今日反馈」的 details HTML。
   供「昨日推荐股 → 今日表现」个股名称后折叠显示；无对应反馈返回空串。
   内容＝左栏昨日梯队三色反馈（龙头/助攻/跟风逐股涨幅+晋级）+ 右栏题材今日梯队。 */
function relayFoldHtml(d, theme){
  if(!theme) return '';
  const F = (window.REVIEW||{}).relayFb || {};
  const rows = (F.days||{})[d] || [];
  let r = rows.find(x=> tName(x.th)===tName(theme));
  if(!r) r = rows.find(x=> (x.th||'').indexOf(tName(theme))>=0 || tName(theme).indexOf(x.th||'')>=0);
  if(!r) return '';
  const ROLE_COL = {'龙头':'#f0b90b', '助攻':'#a55eea', '跟风':'#3d8bff'};
  const roleTxt = c=> c==='龙头' ? '#0b1220' : '#fff';
  const LF = ((window.REVIEW||{}).ladderFull||{})[d] || {};
  const todayLad = th=> LF[th] || LF[tName(th)] || [];
  const L = r.L.map(l=>{
    const rc = ROLE_COL[l.role] || '#7f8ea6';
    const chips = (l.st||[]).map(x=>{
      const mark = x[4]===1 ? '<i class="ok">晋级</i>' : (x[4]===0 ? '<i class="no">未晋级</i>' : '<i class="na">—</i>');
      const col = x[3]==null ? C.dim2 : (x[3]>=0 ? C.up : C.down);
      return '<span class="fbst" data-c="'+x[1]+'" data-n="'+x[0]+'" data-d="'+d+'" '+
        'title="'+x[0]+'：昨日 '+x[2]+' 板 → 今日 '+EP_NUM(x[3])+'（'+(x[4]===1?'晋级':(x[4]===0?'未晋级':'无数据'))+'）｜点看日K">'+
        leadName(x[0], x[1], d)+'<em class="y">'+x[2]+'板</em>'+shapeTag(d, x[1])+
        '<em class="c" style="color:'+col+'">'+EP_NUM(x[3])+'</em>'+mark+stateTag(d, x[1])+'</span>';
    }).join('');
    return '<div class="fbl"><span class="fbrole" style="background:'+rc+';color:'+roleTxt(l.role)+'">'+l.role+'</span>'+
      '<span class="fbb">'+l.b+'板</span>'+
      '<span class="fbstat">均 '+EP_NUM(l.avg)+' · 赚 '+(l.win==null?'—':l.win+'%')+
      ' · 晋级 '+l.pr+'/'+(l.st||[]).length+'</span>'+
      '<div class="fbsts">'+chips+'</div></div>';
  }).join('');
  const arr = (r.tl && r.tl.length) ? r.tl : todayLad(r.th);
  const byB = {};
  arr.forEach(s=>{ const bd=(s&&s.boards)||1; (byB[bd] || (byB[bd]=[])).push(s); });
  const boards = Object.keys(byB).map(Number).sort((a,b)=>b-a);
  const lad = boards.length ? boards.map(bd=>{
    const role = bd===boards[0] ? '龙头' : (bd>=2 ? '助攻' : '跟风');
    const rc = ROLE_COL[role] || '#7f8ea6';
    return '<div class="ladrow"><span class="ladb" style="color:'+rc+'">'+role+' '+bd+'板</span><span class="ladst">'+
      byB[bd].map(s=>'<span class="fbst" data-c="'+(s.code||'')+'" data-n="'+(s.name||'')+'" data-d="'+d+'" '+
        'title="'+(s.name||'')+'：今日 '+bd+'板（'+role+'）'+(s.t? ' · 首封 '+s.t:'')+
        (s.s? ' · '+s.s:'')+' ｜点看日K">'+leadName(s.name||'', (s.code||''), d)+
        '<em class="y">'+bd+'板</em>'+shapeTag(d, s.code, s.s)+gapTag(d, s.code)+stateTag(d, s.code)+'</span>').join('')+
      '</span></div>';
  }).join('') : '<span class="sub" style="padding:4px 0">今日该题材无梯队</span>';
  const body = '<div class="fbcard"><div class="fbhd"><b>'+r.th+'</b>'+
    '<span class="sub">昨日最高 '+r.top+' 板 · 梯队 '+r.cnt+' 只</span></div>'+
    '<div class="fbcols"><div class="fbL">'+L+'</div>'+
    '<div class="fbR"><div class="fbR-hd">题材今日梯队 · '+fmtDate(d)+'</div>'+lad+'</div></div></div>';
  return '<details class="yrfb"><summary>昨日梯队今日反馈 <span class="sub">'+r.th+' · 昨日最高 '+r.top+'板 ▾</span></summary>'+body+'</details>';
}

/* ②b 今日新增梯队（v75）：昨日无题材梯队、今日新形成梯队的板块。
   口径：题材炒作入链题材（themeDetail）中，昨日没有、今日新出现的题材；
   展示其今日完整梯队（按板位分行，龙头金/助攻紫/跟风蓝）。 */
function paintNewLad(d){
  const host = document.getElementById('ep-new');
  if(!host) return;
  const R = window.REVIEW || {};
  const ds = epDays(), i = ds.indexOf(d), dp = i>0 ? ds[i-1] : '';
  const TD = R.themeDetail || {}, LF = R.ladderFull || {};
  const prevNames = new Set((dp ? (TD[dp]||[]) : []).map(x=>x.name));
  const prevT = new Set([...prevNames].map(x=>tName(x)));
  const isNew = nm=> dp ? !(prevNames.has(nm) || prevT.has(tName(nm))) : true;
  const news = (TD[d]||[]).filter(x=>isNew(x.name))
    .sort((a,b)=> (b.count||0) - (a.count||0) || a.name.localeCompare(b.name));
  if(!news.length){
    host.innerHTML = '<div class="sub" style="padding:8px 2px">'+
      (dp? fmtDate(d)+' 无今日新增题材梯队' : '无上一交易日')+'</div>';
    return;
  }
  const ROLE_COL = {'龙头':'#f0b90b', '助攻':'#a55eea', '跟风':'#3d8bff'};
  host.innerHTML = news.map(x=>{
    const nm = x.name;
    const arr = (LF[d]||{})[nm] || (LF[d]||{})[tName(nm)] || [];
    const byB = {};
    arr.forEach(s=>{ const bd=(s&&s.boards)||1; (byB[bd] || (byB[bd]=[])).push(s); });
    const boards = Object.keys(byB).map(Number).sort((a,b)=>b-a);
    const lad = boards.length ? boards.map(bd=>{
      const role = bd===boards[0] ? '龙头' : (bd>=2 ? '助攻' : '跟风');
      const rc = ROLE_COL[role] || '#7f8ea6';
      return '<div class="ladrow"><span class="ladb" style="color:'+rc+'">'+role+' '+bd+'板</span><span class="ladst">'+
        byB[bd].map(s=>'<span class="fbst" data-c="'+(s.code||'')+'" data-n="'+(s.name||'')+'" data-d="'+d+'" '+
          'title="'+(s.name||'')+'：今日 '+bd+'板（'+role+'）'+(s.t? ' · 首封 '+s.t:'')+
          (s.s? ' · '+s.s:'')+' ｜点看日K">'+leadName(s.name||'', (s.code||''), d)+
          '<em class="y">'+bd+'板</em>'+shapeTag(d, s.code, s.s)+gapTag(d, s.code)+stateTag(d, s.code)+'</span>').join('')+
        '</span></div>';
    }).join('') : '<span class="sub" style="padding:4px 0">无梯队明细</span>';
    const col = T_COLOR[tName(nm)] || C.blue;
    return '<div class="fbcard"><div class="fbhd"><b style="color:'+col+'">'+nm+'</b>'+
      '<em class="sl-new">新</em>'+
      '<span class="sub">今日新形成梯队 · 涨停 '+x.count+' 只'+(boards.length? ' · 最高 '+boards[0]+'板':'')+'</span></div>'+
      lad+'</div>';
  }).join('');
  host.querySelectorAll('.fbst').forEach(el=>{
    el.onclick = ev=>{ ev.stopPropagation(); showK(el.dataset.c, el.dataset.n, ev, el.dataset.d); };
  });
}


/* ④ 多题材热力表（行＝题材，列＝交易日，格内＝涨停家数 + 梯队）+ 跨题材归类 */
function paintHeat(d){
  const host = document.getElementById('ep-heat'), cross = document.getElementById('ep-cross');
  if(!host) return;
  const R = window.REVIEW || {};
  const ds = epDays();
  const ei = ds.indexOf(d);
  if(ei < 0){ host.innerHTML = ''; return; }
  const LF = R.ladderFull || {};
  const HC = 12, CC = 20;
  const hd = ds.slice(Math.max(0, ei-HC+1), ei+1);
  const cd = ds.slice(Math.max(0, ei-CC+1), ei+1);
  const STGD = stageMap();                      // v72：列头日期下的当日市场阶段

  /* v71：题材「出现」口径 = 当日板块有连板（≥2板）且涨停 ≥3 家；
     热力表只统计窗口内出现 ≥3 次的题材 */
  const thCnt = {}, thDay = {}, thQ = {}, codeTh = {}, nameOf = {};
  hd.forEach(x=>{
    const day = LF[x] || {};
    Object.keys(day).forEach(nm=>{
      const arr = day[nm] || [];
      thCnt[nm] = (thCnt[nm] || 0) + arr.length;
      (thDay[nm] || (thDay[nm] = {}))[x] = arr.length;
      if(arr.length >= 3 && arr.some(s=>(s.boards||1) >= 2))
        thQ[nm] = (thQ[nm] || 0) + 1;
    });
  });
  cd.forEach(x=>{
    const day = LF[x] || {};
    Object.keys(day).forEach(nm=>(day[nm] || []).forEach(s=>{
      const c = String(s.code || '');
      if(!c) return;
      (codeTh[c] || (codeTh[c] = {}))[nm] = (codeTh[c][nm] || 0) + 1;
      nameOf[c] = s.name || c;
    }));
  });

  /* 跨题材归类：窗口内被 ≥2 个题材炒过的个股 */
  if(cross){
    const multi = Object.keys(codeTh).filter(c=>Object.keys(codeTh[c]).length>=2)
      .sort((a,b)=> Object.keys(codeTh[b]).length - Object.keys(codeTh[a]).length);
    const xsub=document.getElementById('ep-cross-sub');
    if(!multi.length){
      if(xsub) xsub.textContent='（近 '+cd.length+' 日无个股被 ≥2 题材炒过）';
      cross.innerHTML = '<div class="sub" style="padding:6px 2px">近 '+cd.length+
        ' 个交易日无个股被多个题材炒过。</div>';
    } else {
      const grp = {};
      multi.forEach(c=>{
        const k = Object.keys(codeTh[c]).sort((a,b)=> codeTh[c][b]-codeTh[c][a]).join(' + ');
        (grp[k] || (grp[k] = [])).push(nameOf[c]);
      });
      const keys = Object.keys(grp).sort((a,b)=> grp[b].length-grp[a].length || a.localeCompare(b));
      if(xsub) xsub.textContent='（近 '+cd.length+' 日 '+multi.length+' 只个股被 ≥2 题材炒过）';
      cross.innerHTML = '<div class="cross-hd">跨题材归类 · 近 '+cd.length+' 个交易日有 '+
        multi.length+' 只个股被 ≥2 个题材炒过</div>'+
        keys.map(k=>'<div class="cross-row"><span class="cth">'+k+'</span><span class="cst">'+
          grp[k].map(n=>'<i>'+n+'</i>').join('')+'</span></div>').join('');
    }
  }

  const rowTh = Object.keys(thCnt).filter(nm=> (thQ[nm]||0) >= 3)
    .sort((a,b)=> thCnt[b]-thCnt[a] || a.localeCompare(b)).slice(0, 14);
  if(!rowTh.length){
    host.style.height = 'auto';
    host.innerHTML = '<div class="sub" style="padding:8px 2px">'+fmtDate(d)+
      ' 近端无「出现 ≥3 次（板块有连板且涨停 ≥3 家）」的题材。</div>';
    return;
  }
  let mx = 1;
  rowTh.forEach(nm=> hd.forEach(day=>{ const v=(thDay[nm]||{})[day]||0; if(v>mx) mx=v; }));
  /* 每天全市场涨停家数（dayZT 覆盖近 25 日，足够 12 列） */
  const ztCnt = x=> Object.keys(((R.dayZT||{})[x])||{}).length;
  let html = '<div class="ht-tbl-wrap"><table class="ht-tbl"><thead><tr>'+
    '<th class="ht-th">题材＼日</th>'+
    hd.map(x=>{
      const st = STGD[x];
      return '<th class="ht-ch">'+fmtDate(x)+
        (st? '<i class="ht-stg" data-d="'+x+'" style="color:'+STAGE_SOLID[st]+
          '" title="当日市场阶段（空间龙头四阶段）· 点击跳空间情绪明细表">'+st+'</i>':'')+
        '</th>';
    }).join('')+'</tr></thead><tbody>';
  rowTh.forEach(nm=>{
    const col = T_COLOR[tName(nm)] || C.blue;
    html += '<tr><th class="ht-rh" style="color:'+col+'" title="'+nm+'：窗口内共涨停 '+thCnt[nm]+
      ' 只 · 出现 '+(thQ[nm]||0)+' 次">'+nm+'</th>';
    hd.forEach(day=>{
      const v = (thDay[nm]||{})[day] || 0;
      if(!v){ html += '<td class="ht-cell"></td>'; return; }
      const tier = tierOf(day, nm);
      const a = (0.18 + 0.72*v/mx).toFixed(2);
      html += '<td class="ht-cell" style="background:'+col+';opacity:'+a+
        '" title="'+nm+' · '+fmtDate(day)+'：涨停 '+v+' 只'+(tier? ' · 梯队 '+tier : '')+'">'+
        '<b>'+v+'</b>'+(tier? '<i>'+tier+'</i>':'')+'</td>';
    });
    html += '</tr>';
  });
  html += '<tr class="ht-sum"><th class="ht-rh">全市场涨停</th>'+
    hd.map(x=>'<td class="ht-cell ht-tot">'+(ztCnt(x)||'')+'</td>').join('')+'</tr>';
  html += '</tbody></table></div>'+
    '<div class="seal-note">行＝题材（仅统计窗口内出现 ≥3 次的题材：当日板块有连板且涨停 ≥3 家；'+
    '按窗口内涨停总数排序，top14）· 列＝最近 '+hd.length+
    ' 个交易日 · 格内上行为当日该题材涨停家数、下行为梯队（板位从高到低）· 底色越亮家数越多；'+
    '末行为当日全市场涨停家数。</div>';
  host.style.height = 'auto';
  host.innerHTML = html;
  /* v74：列头市场阶段点击 → 跳空间情绪明细表 */
  host.querySelectorAll('.ht-stg').forEach(el=>{
    el.onclick = ev=>{ ev.stopPropagation(); gotoMarket(el.dataset.d); };
  });
}

/* 首封时间图缩放控件（－/＋/适应宽度） */


document.querySelectorAll('.ep-w').forEach(b=>{
  b.onclick = ()=>{ EP_W = +b.dataset.w; paintEarn(); };
});
/* v79：回看截止日控件（◀ / 年月日 / 确定 / ▶ / 最新） */
(function initEpNav(){
  const p = document.getElementById('ep-prev'), n = document.getElementById('ep-next'),
        lt = document.getElementById('ep-latest'), go = document.getElementById('ep-go'),
        y = document.getElementById('ep-y'), m = document.getElementById('ep-m'),
        d = document.getElementById('ep-d');
  const sel = ()=> y && (y.value + (m? m.value:'') + (d? d.value:''));
  if(p) p.onclick = ()=>epStepDate(-1);
  if(n) n.onclick = ()=>epStepDate(1);
  if(lt) lt.onclick = ()=>{ EP_END = null; paintEarn(); };
  if(go) go.onclick = ()=>{ EP_END = sel(); paintEarn(); };
  if(y) y.onchange = ()=>epFillDPick();
  if(m) m.onchange = ()=>epFillDPick();
  if(d) d.onchange = ()=>{ EP_END = sel(); paintEarn(); };
})();
initElrn();   // v97 赚钱效应学习子模块（事件绑定 + 周总结初始化）

/* ================= v73 历史复盘 =================
   历史全部赚钱效应股（earnStreak 全量池＝连续两天可换手买入且涨停的 3 板或以上）
   按日期排列：日期带市场阶段 + 市场空间高度；同一日期按题材分组、题材内按板位（高度）降序；
   v76：个股逐日展示——涨停日（涨停X板）+ 断板日（断板第X天），断板后持续展示三日，
   三日均未涨停第四日起移除（按日控制可见性，不再整条删除）；
   叠加当日空间龙头 + 上一个仍存活的断板空间龙头辅助判断；点题材看当日梯队，点个股看日K。 */
function renderHist(){
  const root = document.getElementById('hist-list');
  if(!root) return;
  /* v78：模块介绍折叠（默认收起，点开看完整口径） */
  const intro = document.getElementById('hist-intro');
  if(intro && !intro.dataset.done){
    intro.innerHTML = kjNote(
      '历史赚钱效应股与今日复盘<b style="color:#ffd24a">同源</b>（earnStreak 全量池＝3 板以上 · 连续两日换手涨停 · 当日最低价＞昨日涨停价——昨日买入者全部获利）· '+
      '按日期排列（日期带市场阶段与空间高度）· 同日按题材分组、题材内按板位（高度）降序 · '+
      '题材归属与梯队一律以「题材炒作」数据为准——个股当日题材用题材炒作口径'+
      '（当日题材卡→当日梯队→全局题材归类，三级回退）反查后重新分组，与该页题材/梯队完全对齐；'+
      '个股一律正常显示（不再灰显）· 仅展示当日涨停达标的赚钱效应股，<b>不再展示断板后的跟踪情况</b> · '+
      '每只个股标注涨停形态（六色徽标：一字/地天/赚钱/普通/长腿/低开，赚T已并入赚钱）+ 缺口/长腿标。'+
      '「空间龙头」与「昨日赚钱效应股今表现」已移至<b style="color:#ffe29a">今日复盘</b>顶部模块，按回看截止日联动。',
      '模块介绍');
    intro.dataset.done = '1';
  }
  const R = window.REVIEW || {};
  const H = R.histReview || {};
  const days = H.days || {};
  /* v112：赚钱效应股以今日复盘为准——统一取 earnStreak.eventsAll（3板以上 ∩ 连续两日换手涨停 ∩ 缺口），
     按日期分组，日期也以 eventsAll 为准；日期卡片的市场阶段/空间高度/空间龙头等元信息仍取 histReview.days。 */
  const ea = (R.earnStreak||{}).eventsAll || [];
  const byDate = {};
  ea.forEach(e=>{ (byDate[e.d] || (byDate[e.d]=[])).push(e); });
  const ds = Object.keys(byDate).sort((a,b)=>b.localeCompare(a));
  if(!ds.length){
    root.innerHTML = '<div class="sub" style="padding:10px 2px">暂无历史复盘数据。</div>';
    return;
  }
  let h = '';
  ds.forEach(d=>{
    const y = days[d] || {};
    /* v168：空间龙头 / 昨日赚钱效应股今表现已移至今日复盘顶部独立模块，历史复盘不再显示 */
    const stg = y.stage
      ? '<span class="hr-stg" style="background:'+(STAGE_SOLID[y.stage]||'#78849a')+'22;'+
        'border:1px solid '+(STAGE_SOLID[y.stage]||'#78849a')+'66;color:'+(STAGE_SOLID[y.stage]||'#78849a')+
        '" title="当日市场阶段（空间龙头四阶段）· 点击跳空间情绪明细表">'+y.stage+'</span>' : '';
    /* v112：股池与今日复盘同源（eventsAll）；题材归属仍以题材炒作数据为准——themeOf() 三级反查
       （themeDetail 当日个股 → ladderFull 梯队 → 全局 stockTheme），与该页题材/梯队完全对齐。
       不再设「题材须入链」门槛（今日复盘 paintEarn 对 eventsAll 无此门槛，须保持一致）。
       个股字段由 eventsAll 映射：b→板位、s→形态、gap→缺口、theme→题材回退。 */
    const grp = {};
    (byDate[d]||[]).forEach(e=>{
      const to = themeOf(d, e.code);
      const th = to ? to.th : (e.theme || '');
      const key = tName(th) || '未归类';
      (grp[key] || (grp[key]={name:th||'未归类', src:to?to.src:'事件', list:[]})).list.push({
        code:e.code, name:e.name, boards:e.b, s:e.s, gap:e.gap, state:'涨停'+e.b+'板'
      });
    });
    const thRows = [];
    Object.keys(grp).sort((a,b)=> grp[b].list.length-grp[a].list.length).forEach(key=>{
      const g = grp[key];
      /* 题材内按板位（高度）降序 */
      g.list.sort((a,b)=>(b.boards||0)-(a.boards||0)||String(a.code).localeCompare(String(b.code)));
      const stks = g.list.map(s=>{
        const srcTag = (g.src==='stockTheme'||g.src==='事件') ? '<i class="thsrc">'+(g.src==='事件'?'事件':'归类')+'</i>' : '';
        return '<span class="hr-stk" data-c="'+s.code+'" data-n="'+s.name+'" data-d="'+d+'" '+
          'title="'+s.name+'：'+s.boards+'板 · 题材 '+g.name+'（题材炒作口径 · '+g.src+'）· 市场空间高度 '+
          (y.spaceTop==null?'—':y.spaceTop)+' · '+s.state+(s.s? ' · 形态 '+shapeName(s.s):'')+' ｜点看日K"><b>'+leadName(s.name, s.code, d)+'</b>'+
          '<em>'+s.boards+'板</em>'+shapeTag(d, s.code, s.s)+
          (s.gap!=null? (s.gap? '<i class="gp">缺口</i>':'<i class="gp ng">长腿</i>') : '')+
          stateTag(d, s.code)+srcTag+'</span>';
      }).join('');
      const tier = tierOf(d, g.name);
      thRows.push('<div class="hr-trow"><span class="hr-th" data-th="'+g.name+'" data-d="'+d+'" '+
        'title="'+fmtDate(d)+'「'+g.name+'」当日题材梯队'+(tier?' '+tier:'')+' · 涨停 '+g.list.length+
        ' 只（题材来源 '+g.src+'）· 点击查看梯队明细">'+
        g.name+(tier? '<em>'+tier+'</em>':'')+'</span>'+
        '<div class="hr-stks">'+stks+'</div></div>');
    });
    const ths = thRows.length ? thRows.join('') : '<div class="hr-trow"><span class="hr-th" style="border-style:dashed">—</span>'+
        '<span style="color:'+C.dim2+';font-size:11px;padding:3px 0">无有题材效应的赚钱效应股</span></div>';
    h += '<div class="hr-day" data-d="'+d+'"><div class="hr-hd"><span class="hr-date">'+fmtDate(d)+'</span>'+stg+
      '<span class="hr-top">空间高度 '+(y.spaceTop==null?'—':y.spaceTop)+' 板</span></div>'+
      '<div class="hr-ths">'+ths+'</div></div>';
  });
  root.innerHTML = h;
  root.querySelectorAll('.hr-stk').forEach(el=>{
    el.onclick = ev=>{ ev.stopPropagation();
      if(el.dataset.c) showK(el.dataset.c, el.dataset.n, ev, el.dataset.d); };
  });
  /* v168：昨日赚钱效应股今表现浮层已移至今日复盘顶部模块，历史复盘不再绑定 */
  root.querySelectorAll('.hr-th').forEach(el=>{
    el.onclick = ev=>{ ev.stopPropagation(); openLadPop(el.dataset.th, el.dataset.d, ev); };
  });
  /* v74：阶段徽标点击 → 跳空间情绪明细表 */
  root.querySelectorAll('.hr-stg').forEach(el=>{
    el.onclick = ev=>{ ev.stopPropagation(); gotoMarket(el.closest('.hr-day').dataset.d); };
  });
  /* v75：跳转日期 年/月/日 三级联动填充 */
  fillHistDPick();
  /* v114：数据统计模块（折叠）——首次进入时初始化区间选择并渲染 */
  initHistStat();
}

/* v155：昨日赚钱效应股今表现——点击弹出个股明细浮层
   汇总数字取 earnToday[d]（与日期头一致，权威）。
   v156：明细改「按题材分组」排列——题材按组内个股数降序（数量多优先），
   同题材内按昨日连板高度降序、同板按今日涨幅降序；个股/题材/昨日板/今日涨跌幅；点个股联动日K。
   v157：浮层标题栏可拖动（视口内限位）、加宽加高+滚动区放大（个股多可看全）；
   历史复盘日期头「红X/绿X(红盘占优)」改为只显示「红盘率 X%」（≥50 红 / <50 绿）。 */
function openPrevEarnDetail(d, ev){
  const R = window.REVIEW||{};
  const PE = (R.earnToday||{})[d] || {};
  const pop = document.getElementById('pedpop');
  if(!pop) return;
  const list = Array.isArray(PE.list) ? PE.list : [];
  const prev = PE.prev || '';
  const chgFmt = v => { const n=Number(v)||0; return '<span class="'+(n>0?'ped-up':(n<0?'ped-dn':'ped-flat'))+'">'+
    (n>0?'+':'')+n.toFixed(2)+'%</span>'; };
  let head = '<div class="ped-hd" id="ped-drag" title="按住标题栏可拖动浮层">'+fmtDate(prev)+' 赚钱效应股 → '+fmtDate(d)+' 今日表现</div>'+
    '<button class="bw-close" id="ped-x">✕ 关闭</button>'+
    '<div class="ped-sub">昨日（'+fmtDate(prev)+'）连板 b≥2、有缺口、非一字的赚钱效应个股，今日收盘表现。'+
    '按题材分组排列，<b style="color:#ffd24a">组内个股多者优先</b>；同题材内按<b style="color:#ffd24a">昨日连板高度降序</b>，同板按今日涨幅降序。</div>';
  const sum = '<div class="ped-sum">'+
    '<span>共 <b>'+(PE.n||0)+'</b> 只</span>'+
    '<span>红 <b class="ped-up">'+(PE.red||0)+'</b> / 绿 <b class="ped-dn">'+(PE.green||0)+'</b>'+(PE.flat?' / 平 '+PE.flat:'')+'</span>'+
    '<span>红盘率 <b>'+(PE.redPct!=null?PE.redPct:'—')+'%</b></span>'+
    '<span>均涨 <b class="'+((PE.avg||0)>0?'ped-up':((PE.avg||0)<0?'ped-dn':'ped-flat'))+'">'+
    ((PE.avg||0)>0?'+':'')+(PE.avg||0)+'%</b></span></div>';
  let body;
  if(!list.length){
    body = '<div class="ped-empty">该交易日无可追溯的个股明细（历史全量涨停池数据已归档）。</div>';
  } else {
    /* v156：按题材分组——题材按组内个股数降序（数量多优先），组内按昨日板高度降序、同板按今日涨幅降序。
       题材用完整题材名做键（与历史复盘题材对齐区 tName 口径一致），复合题材如「华为+算力」保持整串。 */
    const grp = {};
    list.forEach(x=>{
      const key = x.theme || '未归类';
      (grp[key] || (grp[key]={name:key, list:[]})).list.push(x);
    });
    const tkeys = Object.keys(grp).sort((a,b)=>{
      const la = grp[a].list.length, lb = grp[b].list.length;
      if(lb !== la) return lb - la;                                  // 题材数量多优先
      const ma = Math.max.apply(null, grp[a].list.map(x=>Number(x.boards)||0));
      const mb = Math.max.apply(null, grp[b].list.map(x=>Number(x.boards)||0));
      if(mb !== ma) return mb - ma;                                  // 数量同看题材最高板
      return a.localeCompare(b, 'zh-CN');
    });
    const blocks = tkeys.map((k, gi)=>{
      const g = grp[k];
      g.list.sort((a,b)=> (Number(b.boards)||0)-(Number(a.boards)||0) ||
                          ((Number(b.chg)||0)-(Number(a.chg)||0)) ||
                          String(a.code).localeCompare(String(b.code)));
      const maxB = Math.max.apply(null, g.list.map(x=>Number(x.boards)||0));
      const ghd = '<tr class="ped-grp"><td colspan="4"><span class="ped-gname">'+
        (gi+1)+'. '+escHtml(g.name)+'</span><span class="ped-gmeta">'+g.list.length+'只 · 最高'+maxB+'板</span></td></tr>';
      const rows = g.list.map(x=>{
        const bd = Number(x.boards)||0;
        return '<tr>'+
          '<td><span class="ped-stk" data-c="'+escHtml(x.code)+'" data-n="'+escHtml(x.name)+'" data-d="'+d+'" '+
          'title="'+escHtml(x.name)+' · 点击查看日K（箭头指 '+fmtDate(d)+'）">'+leadName(x.name, x.code, prev)+'</span></td>'+
          '<td class="ped-th">'+escHtml(g.name)+'</td>'+
          '<td><span class="ped-bd">'+bd+'板</span></td>'+
          '<td>'+chgFmt(x.chg)+'</td></tr>';
      }).join('');
      return ghd + rows;
    }).join('');
    body = '<div class="scroll" style="max-height:min(70vh,760px)"><table class="ped-tbl">'+
      '<thead><tr><th>个股</th><th>题材</th><th>昨日板</th><th>今日涨跌幅</th></tr></thead>'+
      '<tbody>'+blocks+'</tbody></table></div>';
  }
  pop.innerHTML = head + sum + body +
    '<div class="ped-note">口径：昨日赚钱效应个股＝连板 b≥2 + 有缺口（今低&gt;昨收）+ 非一字；'+
    '今日涨跌幅＝今日收盘相对昨日收盘。点个股名看日K图。</div>';
  pop.style.display='block';
  const W=window.innerWidth,H=window.innerHeight;
  pop.style.left=Math.max(8,Math.min((W-pop.offsetWidth)/2,W-pop.offsetWidth-8))+'px';
  pop.style.top =Math.max(8,Math.min((H-pop.offsetHeight)/2,H-pop.offsetHeight-8))+'px';
  pop.querySelector('#ped-x').onclick=()=>{ pop.style.display='none'; };
  /* v157：标题栏拖动——pop 上事件委托 + 全局监听只注册一次（innerHTML 每次重写，故不在标题元素上直接绑定） */
  if(!pop.__dragBound){
    pop.__dragBound = true;
    const st = {ds:null};
    pop.addEventListener('mousedown', e=>{
      if(!e.target.closest('#ped-drag') || e.target.closest('.bw-close')) return;
      st.ds = {x:e.clientX, y:e.clientY, l:pop.offsetLeft, t:pop.offsetTop};
      e.preventDefault();
    });
    window.addEventListener('mousemove', e=>{
      if(!st.ds || pop.style.display!=='block') return;
      const maxL = Math.max(0, window.innerWidth - pop.offsetWidth);
      const maxT = Math.max(0, window.innerHeight - pop.offsetHeight);
      pop.style.left = Math.max(0, Math.min(maxL, st.ds.l + e.clientX - st.ds.x))+'px';
      pop.style.top  = Math.max(0, Math.min(maxT, st.ds.t + e.clientY - st.ds.y))+'px';
    });
    window.addEventListener('mouseup', ()=>{ st.ds = null; });
  }
  pop.querySelectorAll('.ped-stk').forEach(el=>{
    el.onclick=ev2=>{ ev2.stopPropagation(); showK(el.dataset.c, el.dataset.n, ev2, el.dataset.d); };
  });
}

/* ============ v114 历史复盘数据统计：涨停价买入持仓模拟 ============
   数据源 earnStreak.histSim.trades（Python 全历史逐笔预计算）：[d, ret, ex, hold]
   ex: 0=断板收盘卖 1=盘中止损 2=开盘止损。按选定年/月区间即时汇总。 */
let HS_INIT = false;
function histStatAgg(trades){
  const n = trades.length;
  if(!n) return null;
  const rets = trades.map(t=>t[1]);
  const wins = rets.filter(r=>r>0), loss = rets.filter(r=>r<=0);
  const avgw = wins.length ? wins.reduce((a,b)=>a+b,0)/wins.length : 0;
  const avgl = loss.length ? Math.abs(loss.reduce((a,b)=>a+b,0)/loss.length) : 0;
  const avg = rets.reduce((a,b)=>a+b,0)/n;
  return {
    n, win: wins.length/n*100, plr: avgl ? avgw/avgl : (avgw? Infinity : 0),
    avg, avgw, avgl,
    med: (()=>{ const s=rets.slice().sort((a,b)=>a-b); return s.length%2? s[(s.length-1)/2] : (s[s.length/2-1]+s[s.length/2])/2; })(),
    best: Math.max.apply(null,rets), worst: Math.min.apply(null,rets),
    hold: trades.reduce((a,b)=>a+(b[3]||0),0)/n,
    exCnt: trades.reduce((m,t)=>{ const k=['close','stop','stop_open'][t[2]]||'close'; m[k]=(m[k]||0)+1; return m; },{})
  };
}
function renderHistStat(){
  const R = window.REVIEW||{};
  const sim = (R.earnStreak||{}).histSim || {};
  const trades = sim.trades || [];
  const y0=document.getElementById('hs-y0'), m0=document.getElementById('hs-m0'),
        y1=document.getElementById('hs-y1'), m1=document.getElementById('hs-m1');
  const out=document.getElementById('hs-out'), note=document.getElementById('hs-note');
  if(!out) return;
  if(!trades.length){ out.innerHTML='<div class="ew-empty">暂无逐笔回测数据。</div>'; return; }
  const lo = y0.value + m0.value, hi = y1.value + m1.value;
  const sel = trades.filter(t=> t[0].slice(0,6)>=lo && t[0].slice(0,6)<=hi);
  const a = histStatAgg(sel);
  if(!a){ out.innerHTML='<div class="ew-empty">所选区间内无涨停效应股样本。</div>'; if(note) note.textContent=''; return; }
  const fmtPct=(v,d)=> (v>0?'+':'')+v.toFixed(d==null?2:d)+'%';
  const card=(cls,k,v,x)=>'<div class="hs-card '+cls+'"><div class="k">'+k+'</div><div class="v">'+v+'</div><div class="x">'+(x||'&nbsp;')+'</div></div>';
  let html = '<div class="hs-kpi">'+
    card('', '样本笔数', a.n, '选定区间内涨停效应股') +
    card('win', '成功率', a.win.toFixed(1)+'%', '收益 > 0 的笔数占比') +
    card('pl', '盈亏比', (isFinite(a.plr)?a.plr.toFixed(2):'∞'), '平均盈利 '+a.avgw.toFixed(2)+'% ／ 平均亏损 '+a.avgl.toFixed(2)+'%') +
    card('avg', '平均盈利比例', fmtPct(a.avg), '中位 '+fmtPct(a.med)+' · 平均持仓 '+a.hold.toFixed(2)+' 日') +
    '</div>';
  /* 出口构成分布条：胜 / 止损 / 断板收盘（按收益>0、止损出口、其余） */
  const nStop=(a.exCnt.stop||0)+(a.exCnt.stop_open||0);
  const nWin=sel.filter(t=>t[1]>0).length, nLose=a.n-nWin;
  const seg=(cnt,color,label)=> cnt? '<span style="width:'+(cnt/a.n*100).toFixed(2)+'%;background:'+color+'" title="'+label+' '+cnt+'笔">'+label+' '+(cnt/a.n*100).toFixed(0)+'%</span>':'';
  html += '<div class="hs-dist"><div class="hd">收益 / 出口构成（共 '+a.n+' 笔）</div><div class="hs-bars">'+
    seg(nWin,'#7ee0a0','盈利')+seg(nLose-Math.min(nStop,nLose),'#f0b90b','断板')+seg(Math.min(nStop,nLose),'#c62828','止损')+
    '</div></div>';
  /* 逐年明细 */
  const yr={};
  sel.forEach(t=>{ const y=t[0].slice(0,4); (yr[y]||(yr[y]=[])).push(t[1]); });
  const yrHtml=Object.keys(yr).sort().map(y=>{
    const ag=histStatAgg(sel.filter(t=>t[0].slice(0,4)===y));
    return '<span style="display:inline-block;margin:0 10px 0 0;white-space:nowrap"><b>'+y+'</b> '+ag.n+'笔 胜'+ag.win.toFixed(0)+'% 均'+fmtPct(ag.avg,2)+'</span>';
  }).join('');
  html += '<div class="hs-year"><div class="hd" style="color:#9fc6ff;font-weight:700;margin-bottom:4px">逐年明细</div>'+yrHtml+'</div>';
  out.innerHTML = html;
  if(note){
    note.innerHTML = '最好 <b style="color:#7ee0a0">'+fmtPct(a.best)+'</b> · 最差 <b style="color:#ff9d8a">'+fmtPct(a.worst)+'</b> · '+
      '止损 '+nStop+' 笔（'+(nStop/a.n*100).toFixed(1)+'%）· 断板收盘卖 '+(a.exCnt.close||0)+' 笔 · '+
      '区间 '+y0.value+'-'+m0.value+' ~ '+y1.value+'-'+m1.value+'。'+
      '统计口径：涨停价买入→连板持仓→断板收盘卖→盘中−7%止损，未计手续费/冲击成本，不构成投资建议。';
  }
}
function initHistStat(){
  if(HS_INIT) { renderHistStat(); return; }
  const R=window.REVIEW||{}, trades=((R.earnStreak||{}).histSim||{}).trades||[];
  const y0=document.getElementById('hs-y0'), m0=document.getElementById('hs-m0'),
        y1=document.getElementById('hs-y1'), m1=document.getElementById('hs-m1');
  if(!y0||!trades.length) return;
  const years=[...new Set(trades.map(t=>t[0].slice(0,4)))].sort();
  const months=Array.from({length:12},(_,i)=>String(i+1).padStart(2,'0'));
  const opt=v=>'<option value="'+v+'">'+v+'</option>';
  y0.innerHTML=years.map(opt).join(''); y1.innerHTML=years.map(opt).join('');
  m0.innerHTML=months.map(opt).join(''); m1.innerHTML=months.map(opt).join('');
  y0.value=years[0]; m0.value='01'; y1.value=years[years.length-1]; m1.value='12';
  [y0,m0,y1,m1].forEach(el=> el.onchange=renderHistStat);
  const setRange=(yA,mA,yB,mB)=>{ y0.value=yA; m0.value=mA; y1.value=yB; m1.value=mB; renderHistStat(); };
  const qa=document.getElementById('hs-quick-all'), q3=document.getElementById('hs-quick-3y'), q1=document.getElementById('hs-quick-1y');
  if(qa) qa.onclick=()=>setRange(years[0],'01',years[years.length-1],'12');
  if(q3) q3.onclick=()=>setRange(String(+years[years.length-1]-3),'01',years[years.length-1],'12');
  if(q1) q1.onclick=()=>setRange(years[years.length-1],'01',years[years.length-1],'12');
  HS_INIT=true;
  renderHistStat();
}

/* v74：历史复盘日期跳转（明细表不变，滚动定位 + 高亮） */
function histJump(date){
  if(!date) return;
  HIST_CUR = date;
  const el = document.querySelector('#hist-list .hr-day[data-d="'+date+'"]');
  if(!el) return;
  /* sticky 头部会遮住对齐视口顶部的卡片，留出偏移 */
  const yy = el.getBoundingClientRect().top + window.scrollY - 92;
  window.scrollTo(0, Math.max(0, yy));
  el.classList.remove('dp-flash');
  void el.offsetWidth;
  el.classList.add('dp-flash');
  setTimeout(()=>el.classList.remove('dp-flash'), 1700);
  fillHistDPick();
}

/* v75：年/月/日 三级下拉（仅列出有数据的年/月/日），选中即定位 */
let HIST_CUR = null;                 // 当前定位日期
/* v114：日期源与 renderHist 统一取 earnStreak.eventsAll（全历史 2017-2026，1514 天），
   不再用仅覆盖 2026 年 140 天的 histReview.days，否则年/月/日下拉只列 2026 年。 */
function histDates(){
  const ea = (((window.REVIEW||{}).earnStreak||{}).eventsAll)||[];
  const set = {};
  ea.forEach(e=>{ if(e.d) set[e.d]=1; });
  return Object.keys(set).sort((a,b)=>b.localeCompare(a));
}
function fillHistDPick(){
  const yEl = document.getElementById('hist-y'), mEl = document.getElementById('hist-m'),
        dEl = document.getElementById('hist-d');
  if(!yEl) return;
  const ds = histDates();
  const years = [...new Set(ds.map(x=>x.slice(0,4)))].sort().reverse();
  /* 保留用户已选的年/月，即使该组合当下无定位日（三级联动不跳变） */
  const cy = yEl.value && years.includes(yEl.value) ? yEl.value
    : (HIST_CUR && years.includes(HIST_CUR.slice(0,4)) ? HIST_CUR.slice(0,4) : years[0]);
  const months = [...new Set(ds.filter(x=>x.slice(0,4)===cy).map(x=>x.slice(4,6)))].sort().reverse();
  const cm = mEl.value && months.includes(mEl.value) ? mEl.value
    : (HIST_CUR && HIST_CUR.slice(0,4)===cy && months.includes(HIST_CUR.slice(4,6)) ? HIST_CUR.slice(4,6) : months[0]);
  const days = ds.filter(x=>x.slice(0,6)===cy+cm).map(x=>x.slice(6,8)).sort().reverse();
  const cd = dEl.value && days.includes(dEl.value) ? dEl.value
    : (HIST_CUR && HIST_CUR.slice(0,6)===cy+cm && days.includes(HIST_CUR.slice(6,8)) ? HIST_CUR.slice(6,8) : days[0]);
  yEl.innerHTML = years.map(v=>'<option value="'+v+'"'+(v===cy?' selected':'')+'>'+v+'</option>').join('');
  mEl.innerHTML = months.map(v=>'<option value="'+v+'"'+(v===cm?' selected':'')+'>'+v+'</option>').join('');
  dEl.innerHTML = days.map(v=>'<option value="'+v+'"'+(v===cd?' selected':'')+'>'+v+'</option>').join('');
}
(function initHistNav(){
  const y = document.getElementById('hist-y'), m = document.getElementById('hist-m'),
        d = document.getElementById('hist-d'),
        p = document.getElementById('hist-prev'), n = document.getElementById('hist-next'),
        lt = document.getElementById('hist-latest'), go = document.getElementById('hist-go');
  const sel = ()=> y && (y.value + (m? m.value:'') + (d? d.value:''));
  const refill = ()=>{ fillHistDPick(); HIST_CUR = sel(); };
  if(y) y.onchange = refill;
  if(m) m.onchange = refill;
  if(d) d.onchange = ()=>{ HIST_CUR = sel(); histJump(HIST_CUR); };
  if(go) go.onclick = ()=>histJump(sel());
  if(p) p.onclick = ()=>{
    const ds = histDates();
    const cur = HIST_CUR && ds.includes(HIST_CUR) ? HIST_CUR : ds[0];
    const i = ds.indexOf(cur);
    if(i >= 0 && i < ds.length-1) histJump(ds[i+1]);
  };
  if(n) n.onclick = ()=>{
    const ds = histDates();
    const cur = HIST_CUR && ds.includes(HIST_CUR) ? HIST_CUR : ds[0];
    const i = ds.indexOf(cur);
    if(i > 0) histJump(ds[i-1]);
  };
  if(lt) lt.onclick = ()=>{ const ds = histDates(); if(ds.length) histJump(ds[0]); };
})();

/* v66：旧决策页死代码（renderDecision/paintDecision/paintCyclePanel/dcStep）已删除 */

/* v71：连板梯队日期导航（上一交易日 / 下一交易日 / 今日） */
function ldStep(n){
  const all = ((window.REVIEW||{}).dates||[]).slice().sort();
  if(!all.length) return;
  const cur = LADDER_DATE && all.includes(LADDER_DATE) ? LADDER_DATE : all[all.length-1];
  const i = all.indexOf(cur);
  renderLadder(all[Math.max(0, Math.min(all.length-1, i+n))]);
}
/* v78：年/月/日 三级联动（与历史复盘 fillHistDPick 同思路，保留已选年/月不跳变） */
let LD_CUR = null;
function fillLadDPick(curDate){
  const yEl = document.getElementById('ld-y'), mEl = document.getElementById('ld-m'),
        dEl = document.getElementById('ld-d');
  if(!yEl) return;
  const ds = ((window.REVIEW||{}).dates||[]).slice().sort();
  if(!ds.length) return;
  const base = (curDate && ds.includes(curDate)) ? curDate
    : (LD_CUR && ds.includes(LD_CUR) ? LD_CUR : ds[ds.length-1]);
  const years = [...new Set(ds.map(x=>x.slice(0,4)))].sort().reverse();
  const cy = yEl.value && years.includes(yEl.value) ? yEl.value
    : (base.slice(0,4));
  const months = [...new Set(ds.filter(x=>x.slice(0,4)===cy).map(x=>x.slice(4,6)))].sort().reverse();
  const cm = mEl.value && months.includes(mEl.value) ? mEl.value
    : (base.slice(0,4)===cy ? base.slice(4,6) : months[0]);
  const days = ds.filter(x=>x.slice(0,6)===cy+cm).map(x=>x.slice(6,8)).sort().reverse();
  const cd = dEl.value && days.includes(dEl.value) ? dEl.value
    : (base.slice(0,6)===cy+cm ? base.slice(6,8) : days[0]);
  yEl.innerHTML = years.map(v=>'<option value="'+v+'"'+(v===cy?' selected':'')+'>'+v+'</option>').join('');
  mEl.innerHTML = months.map(v=>'<option value="'+v+'"'+(v===cm?' selected':'')+'>'+v+'</option>').join('');
  dEl.innerHTML = days.map(v=>'<option value="'+v+'"'+(v===cd?' selected':'')+'>'+v+'</option>').join('');
}
(function initLadNav(){
  const y = document.getElementById('ld-y'), m = document.getElementById('ld-m'),
        d = document.getElementById('ld-d'),
        go = document.getElementById('ld-go'), today = document.getElementById('ld-today');
  const sel = ()=> y && (y.value + (m? m.value:'') + (d? d.value:''));
  const refill = ()=>{ fillLadDPick(sel()); LD_CUR = sel(); };
  if(y) y.onchange = refill;
  if(m) m.onchange = refill;
  if(d) d.onchange = ()=>{ LD_CUR = sel(); renderLadder(LD_CUR); };
  if(go) go.onclick = ()=>{ LD_CUR = sel(); renderLadder(LD_CUR); };
  if(today) today.onclick = ()=>{
    const all = ((window.REVIEW||{}).dates||[]).slice().sort();
    if(all.length){ LD_CUR = all[all.length-1]; renderLadder(LD_CUR); }
  };
})();
document.getElementById('ld-prev').onclick = ()=>ldStep(-1);
document.getElementById('ld-next').onclick = ()=>ldStep(1);

/* 传导路径图浮层：昨日梯队分层 → 今日传导效果（B1） */
function openTransPop(nm, d, ev){
  const R = window.REVIEW;
  const T = ((R.transmit||{})[d]||{})[nm];
  const pop = document.getElementById('ladpop');
  const col = T_COLOR[tName(nm)]||C.blue;
  let inner;
  if(!T){
    inner = '<span class="popx">✕</span><h4>'+fmtDate(d)+' · '+nm+' · 传导路径图</h4>'+
      '<div style="color:'+C.dim+';font-size:12px;padding:10px 2px;line-height:1.7">'+
      '该题材日无传导记录：需前一交易日该题材梯队里有涨停个股（传导以昨日梯队为基准）。</div>';
  } else {
    const LAYN = ['龙头（昨日≥3板）','2板助攻（昨日=2板）','首板跟风（昨日首板）'];
    const rows = T.L.map((L,k)=>{
      const broken = L.cn>0 && L.avg!=null && L.avg<0;
      const tag = !L.n ? '<span style="color:'+C.dim2+'">昨日该层无个股</span>'
        : (!L.cn ? '<span style="color:'+C.dim2+'">无可算个股（停牌/缺K线）</span>'
        : (broken ? '<span style="color:'+C.down+';font-weight:800">✂ 传导中断</span>'
                  : '<span style="color:'+C.up+';font-weight:800">✔ 传导畅通</span>'));
      return '<div style="display:flex;gap:10px;align-items:flex-start;margin:7px 0;padding:6px 8px;'+
        'background:#131d33;border:1px solid '+(broken?'rgba(46,189,133,.4)':'rgba(245,69,92,.28)')+';border-radius:8px">'+
        '<div style="flex:0 0 108px;font-weight:800;font-size:11.5px;color:var(--gold)">'+LAYN[k]+
        '<div style="font-size:10px;color:'+C.dim2+';font-weight:400">'+L.n+' 只</div></div>'+
        '<div style="flex:1 1 auto;min-width:0;font-size:11.5px;line-height:1.7">'+
        (L.cn? ('今日均涨 <b style="color:'+(L.avg>=0?C.up:C.down)+'">'+(L.avg>0?'+':'')+L.avg+'%</b>'+
          ' · 红盘率 <b style="color:'+(L.win>=50?C.up:C.down)+'">'+L.win+'%</b>') : '')+
        ' · 今日晋级 <b style="color:'+C.gold+'">'+L.pr+'</b> 只 '+tag+
        (L.nm.length? '<div style="margin-top:3px">'+L.nm.map(n=>
          '<span style="display:inline-block;background:#1a2745;border:1px solid #2b3a56;border-radius:4px;'+
          'padding:1px 6px;margin:1px 4px 1px 0;font-size:10.5px;color:var(--text)">'+n+'</span>').join('')+'</div>':'')+
        '</div></div>';
    }).join('');
    inner = '<span class="popx">✕</span>'+
      '<h4>'+fmtDate(d)+' · <span style="color:'+col+'">'+nm+'</span> · 传导路径图 '+(T.ladder||'')+'</h4>'+ rows+
      '<div style="margin-top:6px;font-size:11.5px">今日新增首板 <b style="color:'+C.gold+'">'+T.n1+
      '</b> 只（跟风资金是否还在进场）</div>'+
      '<div class="lfoot">口径：把<b>昨日</b>该题材梯队按板位分三层，看它们<b>今日</b>的表现——'+
      '均涨＝层内个股今日收盘涨幅均值（vs 昨收，缺K线不计）；晋级＝今日再板家数。'+
      '某层「传导中断」（均涨为负）＝钱到这一层断了，助攻越少、越不宜买龙头。</div>';
  }
  pop.innerHTML = inner;
  pop.style.display = 'block';
  const W = window.innerWidth, H = window.innerHeight;
  pop.style.left = Math.max(8, Math.min((ev&&ev.clientX||W/2)+14, W-pop.offsetWidth-8))+'px';
  pop.style.top = Math.max(8, Math.min((ev&&ev.clientY||H/2)-40, H-pop.offsetHeight-8))+'px';
  pop.querySelector('.popx').onclick = ()=>{ pop.style.display='none'; };
}
/* ================= v162/v163 投机总览·市场线路图（每日横截面） ================= */
const SPEC_TH_STAGE_COL = {'启动':'#f2f6ff','加强':'#f5455c','转弱':'#2ebd85','反复':'#f0b90b'};
/* v166：题材字体色统一取题材炒作页同题材底色（T_COLOR[tName()]），同题材跨栏目同色 */
function specThCol(nm){
  if(!Object.keys(T_COLOR).length){ try{ buildThemeColors(); }catch(e){} }
  return T_COLOR[tName(nm||'')] || '#9aa6b8';
}
function specDays(){ const S=(window.REVIEW||{}).specMap||{}; return Object.keys(S).sort(); }
function specTotal(){
  const S=(window.REVIEW||{}).specMap||{};
  const V=Object.values(S);
  return {
    days:V.length,
    theme:V.filter(o=>o.themes&&o.themes.length).length,
    earn:V.filter(o=>o.earns&&o.earns.length).length,
    aid:V.filter(o=>o.aids&&o.aids.length).length,
    lead:V.filter(o=>o.leads&&o.leads.length).length,
  };
}
function renderSpec(){
  const S=(window.REVIEW||{}).specMap||{};
  if(!Object.keys(S).length) return;
  const lg=document.getElementById('sp-legend');
  if(lg && !lg.dataset.done){
    const stageLg=['节点','补涨','突破','主升'].map(st=>
      '<span class="lg"><i class="dot" style="background:'+STAGE_SOLID[st]+'"></i>情绪'+st+'</span>').join('');
    const thLg=['启动','加强','转弱','反复'].map(st=>
      '<span class="lg"><i class="dot" style="background:'+SPEC_TH_STAGE_COL[st]+'"></i>题材'+st+'</span>').join('');
    lg.innerHTML='<span class="lg" style="color:var(--text);font-weight:700">市场情绪</span>'+stageLg+
      '<span class="lg" style="color:var(--text);font-weight:700;margin-left:6px">题材阶段</span>'+thLg;
    lg.dataset.done='1';
  }
  bindSpecTools();
  drawSpec();
}
function specFiltered(){
  const S=(window.REVIEW||{}).specMap||{};
  const yr=document.getElementById('sp-year').value, st=document.getElementById('sp-stage').value;
  const ev=document.getElementById('sp-ev').value;
  let days=specDays();
  if(yr!=='all') days=days.filter(d=>d.slice(0,4)===yr);
  if(st!=='all') days=days.filter(d=>(S[d].stage||'')===st);
  if(ev!=='all') days=days.filter(d=>{
    const o=S[d];
    if(ev==='theme') return o.themes&&o.themes.length;
    if(ev==='earn')  return o.earns&&o.earns.length;
    if(ev==='aid')   return o.aids&&o.aids.length;
    if(ev==='lead')  return o.leads&&o.leads.length;
    return true;
  });
  return days;
}
function drawSpec(){
  const S=(window.REVIEW||{}).specMap||{};
  const days=specFiltered();
  const list=days.slice().reverse();   // 最新在前
  const all=specDays();
  // 顶部情绪色带
  const band=document.getElementById('sp-band');
  band.innerHTML=all.map(d=>{
    const st=S[d].stage||'';
    return '<i data-d="'+d+'" style="background:'+(STAGE_SOLID[st]||'#2a3242')+'" title="'+fmtDate(d)+' '+st+'"></i>';
  }).join('');
  band.querySelectorAll('i').forEach(el=>el.onclick=()=>specLocate(el.dataset.d));
  // 统计
  const t=specTotal();
  const stat=document.getElementById('sp-stat');
  stat.innerHTML='<div class="box"><b>'+days.length+'</b><span>显示交易日</span></div>'+
    '<div class="box"><b>'+t.days+'</b><span>全期交易日</span></div>'+
    '<div class="box"><b style="color:#8fb4ff">'+t.theme+'</b><span>有题材板块</span></div>'+
    '<div class="box"><b style="color:#ffd24a">'+t.earn+'</b><span>有赚钱效应股</span></div>'+
    '<div class="box"><b style="color:#ff8fa8">'+t.aid+'</b><span>有赚钱助攻</span></div>'+
    '<div class="box"><b style="color:#f5455c">'+t.lead+'</b><span>有领涨股</span></div>';
  document.getElementById('sp-cnt').textContent='显示 '+days.length+' / '+all.length+' 个交易日';
  document.getElementById('sp-band-a').textContent=all.length?fmtDate(all[0]):'';
  document.getElementById('sp-band-b').textContent=all.length?fmtDate(all[all.length-1]):'';
  // v164 横向表格：顶部列标题 + 每交易日一行，四类内容横向排列
  const host=document.getElementById('sp-line');
  if(!list.length){ host.innerHTML='<div class="sp-empty" style="padding:14px">当前筛选无交易日</div>'; return; }
  if(!Object.keys(T_COLOR).length){ try{ buildThemeColors(); }catch(e){} }
  const WK=['日','一','二','三','四','五','六'];
  const head='<thead><tr>'+
    '<th class="c1">交易日 · 情绪</th><th class="c2">题材板块（涨停数·梯队）</th><th class="c3">赚钱效应股</th>'+
    '<th class="c4">赚钱助攻</th><th class="c5">领涨股</th></tr></thead>';
  const rows=list.map(d=>{
    const o=S[d], st=o.stage||'', dotc=STAGE_SOLID[st]||'#2a3242';
    const stbg=STAGE_BG[st]||STAGE_BG[null], stfg=STAGE_TXT[st]||'#c7d0e0';
    const wk=WK[new Date(+d.slice(0,4),+d.slice(4,6)-1,+d.slice(6,8)).getDay()];
    // 题材板块：题材名 - 涨停个数 - 阶段（第一行），梯队换行（第二行）
    const thTags=(o.themes||[]).map(g=>{
      const tc=specThCol(g.name), sc=SPEC_TH_STAGE_COL[g.stage]||'#78849a';
      const cnt=(g.count!=null? g.count+'只':'—');
      const lad=g.ladder? '<span class="sp-ladder" style="color:'+sc+'">'+escHtml(g.ladder)+'</span>':'';
      return '<span class="sp-th" style="--tc:'+tc+'"><span class="l1"><b>'+escHtml(g.name)+'</b>'+
        '<em>'+cnt+'</em><i style="color:'+sc+'">'+escHtml(g.stage||'—')+'</i></span>'+lad+'</span>';
    }).join('');
    // 赚钱效应股（按题材归类，题材名=统一题材色 + 只数）
    const earnCnt={}; (o.earns||[]).forEach(p=>{ earnCnt[p.theme]=(earnCnt[p.theme]||0)+1; });
    const earnHtml=Object.keys(earnCnt).map(th=>
      '<span class="sp-earn" style="--tc:'+specThCol(th)+'">'+escHtml(th)+' <b>'+earnCnt[th]+'</b></span>').join('');
    const leadHtml=(o.leads||[]).map(e=>
      '<span class="sp-lead" style="--tc:'+specThCol(e.th)+'">'+escHtml(e.name)+' <i>'+escHtml(e.th)+' '+e.boards+'板</i></span>').join('');
    const aidHtml=(o.aids||[]).map(a=>
      '<span class="sp-aid" style="--tc:'+specThCol(a.theme)+'">'+escHtml(a.theme)+' <i>+'+a.n+'</i></span>').join('');
    const dash='<span class="sp-empty">—</span>';
    const cell=html=>'<td class="sp-cell"><div class="chips">'+(html||dash)+'</div></td>';
    const dcell='<td class="sp-dcell" style="--dotc:'+dotc+'" title="'+d.slice(0,4)+'-'+fmtDate(d)+'">'+
      '<span class="dot"></span><span class="dt">'+d.slice(2,4)+'-'+fmtDate(d)+'</span><span class="wk">'+wk+'</span>'+
      '<span class="stg" style="background:'+stbg+';color:'+stfg+'">'+(st||'—')+'</span>'+
      '<div class="meta">'+(o.spaceTop?'<span class="sp-top">空间 '+o.spaceTop+'板</span> · ':'')+
      '涨停 '+(o.ztCount||'—')+'</div></td>';
    return '<tr class="sp-row" data-d="'+d+'">'+dcell+cell(thTags)+cell(earnHtml)+cell(aidHtml)+cell(leadHtml)+'</tr>';
  }).join('');
  host.innerHTML='<div class="sp-wrap"><table class="sp-tbl">'+head+'<tbody>'+rows+'</tbody></table></div>';
  host.querySelectorAll('.sp-row').forEach(el=>el.onclick=()=>openSpecPop(el.dataset.d));
}
function specLocate(d){
  let node=document.querySelector('.sp-row[data-d="'+d+'"]');
  if(!node){
    document.getElementById('sp-year').value='all';
    document.getElementById('sp-stage').value='all';
    document.getElementById('sp-ev').value='all';
    drawSpec();
    setTimeout(()=>specLocate(d),60);
    return;
  }
  node.scrollIntoView({behavior:'smooth',block:'center'});
  node.style.outline='2px solid #ff6eb4';
  setTimeout(()=>node.style.outline='',1200);
}
function bindSpecTools(){
  if(document.getElementById('sp-year').dataset.bound) return;
  ['sp-year','sp-stage','sp-ev'].forEach(id=>document.getElementById(id).addEventListener('change',drawSpec));
  document.getElementById('sp-reset').onclick=()=>{
    document.getElementById('sp-year').value='all';
    document.getElementById('sp-stage').value='all';
    document.getElementById('sp-ev').value='all';
    drawSpec();
  };
  document.getElementById('sp-year').dataset.bound='1';
}
function openSpecPop(d){
  const S=(window.REVIEW||{}).specMap||{}, o=S[d];
  if(!o) return;
  const P=document.getElementById('specpop'), B=document.getElementById('specpop-body');
  const st=o.stage||'—';
  let h='<h4>'+d.slice(0,4)+'-'+fmtDate(d)+' · 市场情绪 <span style="color:'+(STAGE_SOLID[o.stage]||'#fff')+'">'+st+'</span>'+
        ' <span style="color:var(--dim);font-size:10.5px;font-weight:400">空间 '+(o.spaceTop||'—')+'板 · 涨停 '+(o.ztCount||'—')+'</span></h4>';
  const nm=(code,name,evd)=>'<span class="nm" data-c="'+escHtml(code||'')+'" data-n="'+escHtml(name||'')+'" data-d="'+evd+'">'+escHtml(name||code)+'</span>';
  const themes=o.themes||[];
  if(themes.length) h+='<div class="sgrp"><div class="sgt" style="color:#8fb4ff">题材板块 · 阶段（'+themes.length+'）</div>'+
    themes.map(g=>'<div class="row"><b style="color:'+specThCol(g.name)+'">'+escHtml(g.name)+'</b> <span style="color:'+(SPEC_TH_STAGE_COL[g.stage]||'#78849a')+'">'+escHtml(g.stage||'—')+'</span>'+
      ' · '+escHtml(g.ladder||'')+' · '+g.count+'只涨停 · 龙头 '+escHtml(g.lead||'—')+'</div>').join('')+'</div>';
  const leads=o.leads||[];
  if(leads.length) h+='<div class="sgrp"><div class="sgt" style="color:#ff8fa8">领涨股（'+leads.length+'）</div>'+
    leads.map(e=>'<div class="row">'+nm(e.code,e.name,d)+' · '+escHtml(e.th)+' · '+e.boards+'板 · 首封 '+escHtml(e.t||'—')+
      (e.src==='min'?' <span style="color:var(--dim2)">(分钟级近似)</span>':'')+'</div>').join('')+'</div>';
  const earns=o.earns||[];
  if(earns.length){
    const g={}; earns.forEach(p=>{ (g[p.theme]=g[p.theme]||[]).push(p); });
    h+='<div class="sgrp"><div class="sgt" style="color:#ffd24a">赚钱效应股 · 按题材归类（'+earns.length+'）</div>'+
      Object.keys(g).map(th=>'<div class="row"><b style="min-width:76px">'+escHtml(th)+'</b>'+
        g[th].map(p=>'<span>'+nm(p.code,p.name,d)+' '+p.b+'板</span>').join('　')+'</div>').join('')+'</div>';
  }
  const aids=o.aids||[];
  if(aids.length) h+='<div class="sgrp"><div class="sgt" style="color:#ff8fa8">赚钱助攻板块（'+aids.length+'）</div>'+
    aids.map(a=>'<div class="row"><b>'+escHtml(a.theme)+'</b>：龙头 '+escHtml(a.leader)+' '+a.leaderB+'板 → 助攻 '+
      a.aids.map(p=>nm(p.code,p.name,d)+' '+p.b+'板').join('、')+'</div>').join('')+'</div>';
  h+='<div class="note">口径：市场情绪复用空间情绪四阶段（节点/补涨/突破/主升）；题材阶段=题材炒作页启动/加强/转弱/反复；'+
     '赚钱效应股=连续两日换手涨停且跳空高开（≥3板全期口径），按题材归类；赚钱助攻=同题材≥2只赚钱效应股（最高板为龙头，其余助攻）；'+
     '领涨股=2026秒级首封、2025分钟级近似。点个股名看日K。</div>';
  B.innerHTML=h;
  P.style.display='block';
  const W=window.innerWidth,H=window.innerHeight;
  P.style.left=Math.max(8,Math.min((W-P.offsetWidth)/2,W-P.offsetWidth-8))+'px';
  P.style.top =Math.max(8,Math.min((H-P.offsetHeight)/2,H-P.offsetHeight-8))+'px';
  B.querySelectorAll('.nm').forEach(el=>el.onclick=e=>{ e.stopPropagation(); if(el.dataset.c) showK(el.dataset.c,el.dataset.n,null,el.dataset.d); });
}
document.querySelector('#specpop .popx').onclick=()=>{ document.getElementById('specpop').style.display='none'; };

/* ================= tabs ================= */
function switchTab(t){
  /* v171/v172：投机总览已删；历史复盘、连板梯队已并入今日复盘子面板；今日复盘为首页 */
  if(t==='spec') t='decision';
  if(t==='hist'){ if(window.__decShowHist) window.__decShowHist(); t='decision'; }
  if(t==='ladder'){ if(window.__decShowLadder) window.__decShowLadder(); t='decision'; }
  if(!document.getElementById('page-'+t)) t='decision';   // v63/v171：已删页签兜底到今日复盘
  try{ sessionStorage.setItem('sd_tab', t); }catch(e){}   // v30：刷新重载后回到原页签
  document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));
  document.querySelectorAll('.page').forEach(p=>p.classList.toggle('on',p.id==='page-'+t));
  hideK();
  /* v82：切页关闭 v81 通用查找面板并清高亮（个股搜索已删除） */
  (function(){
    var p=document.getElementById('ofind'), b=document.getElementById('find-open');
    if(p) p.classList.remove('on'); if(b) b.classList.remove('on');
    try{ if(window.CSS&&CSS.highlights){CSS.highlights.delete('ofhit');CSS.highlights.delete('ofcur');} }catch(e){}
    document.querySelectorAll('mark.of-m').forEach(function(m){m.replaceWith(document.createTextNode(m.textContent));});
  })();
  document.getElementById('sup-pop').style.display='none';
  document.getElementById('thpop').style.display='none';
  document.getElementById('ladpop').style.display='none';
  // 切换页面后回到该页面最顶端
  window.scrollTo(0, 0);
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
  const tlist = document.getElementById('theme-list');
  if(tlist) tlist.scrollTop = 0;              // 题材按时间降序，最新在最上
  if(t==='decision') paintEarn();
  if(t==='market' && mktChart) setTimeout(()=>mktChart.resize(), 30);
}
/* v172：历史复盘 + 连板梯队作为今日复盘子模块，入口在标题栏 i 感叹号右侧（连板梯队在前） */
function initDecisionHist(){
  const stagePane = document.getElementById('dec-stage-pane');
  const histPane = document.getElementById('dec-hist-pane');
  const ladPane = document.getElementById('dec-ladder-pane');
  /* 迁移历史复盘 card */
  const histSec = document.getElementById('page-hist');
  if(histPane && histSec){
    const card = histSec.querySelector('.card');
    if(card){ histPane.appendChild(card); histSec.parentNode.removeChild(histSec); }
  }
  /* 迁移连板梯队 card（保留 ld-* 日期控件 id 与已绑定事件） */
  const ladSec = document.getElementById('page-ladder');
  if(ladPane && ladSec){
    const card = ladSec.querySelector('.card');
    if(card){ ladPane.appendChild(card); ladSec.parentNode.removeChild(ladSec); }
  }
  const histToggle = document.getElementById('hist-toggle');
  const ladToggle = document.getElementById('ladder-toggle');
  /* i 信息按钮由 initInfoFolds 稍后动态插入，重排延后：i → 连板梯队 → 历史复盘 */
  window.__decReorderToggle = function(){
    const h3 = histToggle ? histToggle.closest('h3') : null;
    if(!h3) return;
    const info = h3.querySelector(':scope > .info-i');
    const anchor = info ? info.nextSibling : null;
    if(anchor){
      /* 按 i → 连板梯队 → 历史复盘 顺序插入 */
      if(ladToggle && ladToggle !== anchor) h3.insertBefore(ladToggle, anchor);
      if(histToggle){
        const ref = ladToggle ? ladToggle.nextSibling : anchor;
        if(histToggle !== ref) h3.insertBefore(histToggle, ref);
      }
    }
  };
  /* 三态切换：stage（今日复盘主体） / ladder（连板梯队） / hist（历史复盘） */
  let cur = 'stage';
  function show(sub){
    cur = sub;
    const isHist = sub==='hist', isLad = sub==='ladder';
    if(histToggle){
      histToggle.classList.toggle('on', isHist);
      histToggle.innerHTML = isHist ? '◂ 今日复盘' : '历史复盘 ▸';
      histToggle.title = isHist ? '返回今日复盘' : '切换到历史复盘（赚钱效应股逐日归档）';
    }
    if(ladToggle){
      ladToggle.classList.toggle('on', isLad);
      ladToggle.innerHTML = isLad ? '◂ 今日复盘' : '连板梯队 ▸';
      ladToggle.title = isLad ? '返回今日复盘' : '切换到连板梯队（当日连板个股 + 题材穿透）';
    }
    if(stagePane) stagePane.style.display = (sub==='stage') ? '' : 'none';
    if(ladPane) ladPane.style.display = isLad ? '' : 'none';
    if(histPane) histPane.style.display = isHist ? '' : 'none';
    if(isHist){ try{ renderHist(); }catch(e){} try{ renderHistStat && renderHistStat(); }catch(e){} }
    else if(isLad){ try{ renderLadder(LADDER_DATE); }catch(e){} }
    else { try{ paintEarn(); }catch(e){} }
    window.scrollTo(0,0);
  }
  function toggleTo(sub){ show(cur===sub ? 'stage' : sub); }
  if(histToggle) histToggle.onclick = ()=>toggleTo('hist');
  if(ladToggle) ladToggle.onclick = ()=>toggleTo('ladder');
  window.__decShowHist = ()=>show('hist');
  window.__decShowLadder = ()=>show('ladder');
  window.__decSetSub = (s)=>show(s);
}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>switchTab(b.dataset.t));

/* v136：渲染入口由异步加载器回调。applyDayPool 保持全局（刷新逻辑在 7207 行调用）。 */
window.__renderAll = function(){
  var _bs = document.getElementById('boot-splash');
  if(_bs) _bs.parentNode.removeChild(_bs);   // v135/v136：数据就绪，移除骨架屏
  renderHeader();
  try{ initDecisionHist(); }catch(e){ document.title='HISTDOMERR:'+e.message; }  // v171：历史复盘并入今日复盘子面板
  try{ renderMarket(); }catch(e){ document.title='MKTERR:'+e.message; }
  try{ renderTheme(); }catch(e){ document.title='THMERR:'+e.message; }
  try{ renderLadder(); }catch(e){ document.title='LADERR:'+e.message; }
  try{ initModuleDates(); }catch(e){ document.title='DPERR:'+e.message; }   // v71：各模块独立日期控件
  try{ renderHist(); }catch(e){ document.title='HISTERR:'+e.message; }      // v73：历史复盘
  try{ initInfoFolds(); }catch(e){ document.title='FOLDERR:'+e.message; }   // v99：模块介绍 i 折叠
  try{ window.__decReorderToggle && window.__decReorderToggle(); }catch(e){}  // v171：切换按钮移到 i 右边
  const spHd=document.getElementById('sp-handover');
  if(spHd) spHd.onclick=e=>openHandover('space','全市场',e);
  try{ nrInit(); }catch(e){ document.title='NRERR:'+e.message; }
  let p = new URLSearchParams(location.search).get('tab');
  if(!p){ try{ p = sessionStorage.getItem('sd_tab'); }catch(e){} }
  if(p==='spec' || p==='hist' || p==='ladder') p='decision';   // v171/v172：已删/已并入页签兜底
  if(!p) p='decision';                          // v171：今日复盘为首页
  switchTab(p);
  /* v137：图表库迟到补绘——数据先到、echarts 后到时重跑图表渲染 */
  window.__RENDERED = true;
  window.__redrawCharts = function(){
    try{ renderMarket(); }catch(e){}
    try{ renderTheme(); }catch(e){}
    try{ renderLadder(); }catch(e){}
    try{ renderHist(); }catch(e){}
    try{ renderHistStat && renderHistStat(); }catch(e){}
    if(p) switchTab(p);
  };
};  /* v136：__renderAll 结束（渲染调用部分）；applyDayPool 保持全局定义 */

/* v138：等 defer 三件套加载完成（DOMContentLoaded）后启动渲染。
   不设超时——慢网就保持骨架屏"正在加载"，数据到了自然显示，绝不误判失败。 */
(function(){
  var booted = false;
  function boot(){
    if(booted) return;
    if(window.REVIEW && typeof window.__renderAll==='function'){
      booted = true;
      try{ window.__renderAll(); }catch(e){ document.title='BOOTERR:'+e.message; }
      return true;
    }
    return false;   /* 数据未到：保持骨架屏，继续等 */
  }
  /* 不设时限轮询：慢网就一直显示"正在加载"，数据到了立即渲染，绝不误判失败 */
  var t = setInterval(function(){ if(boot()) clearInterval(t); }, 150);
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', function(){ boot(); });
  boot();  /* 首次立即尝试（缓存场景） */
})();

  /* 刷新后同步派生数据：当日题材梯队 / 连板梯队 / 题材块（与 build_merged.py 完全同口径：
   当日涨停池 × 个股题材映射；不再用「历史题材块回看」，避免梯队错配） */
function applyDayPool(ds, stocks){
  const R = window.REVIEW;
  const grp = {};
  const TA = (R.themeAt||{})[ds] || {};
  stocks.forEach(s=>{
    // v128：当日题材严格按对应日期湖南人复盘（themeAt[ds]）取，避免全局最近题材串味
    const nm = TA[String(s.code)] || s.theme || (R.stockTheme||{})[s.code] || '';
    if(!nm) return;
    s.theme = nm;
    (grp[nm] = grp[nm]||[]).push(s);
  });
  const lad = {};
  Object.keys(grp).forEach(nm=>{
    const bl = [...new Set(grp[nm].map(s=>s.boards))].sort((a,b)=>b-a);
    lad[nm] = {count:grp[nm].length, boards:bl, ladder:bl.join('-'), maxB:bl[0]};
  });
  R.ladders = R.ladders||{}; R.ladders[ds] = lad;
  // 当日连板（≥2板），与「连板梯队」页同一格式
  const lbr = stocks.filter(s=>s.boards>=2)
    .map(s=>[s.name, s.boards, s.theme||'', s.code])
    .sort((a,b)=> b[1]-a[1] || String(a[2]||'zzz').localeCompare(String(b[2]||'zzz')));
  R.lb = R.lb||{}; R.lb[ds] = lbr;
  // 题材块：与后端同口径，全部由「当日真实涨停池」构成（必须涨停才统计）。
  // v43 入链门槛：板块有连板（≥2板）且板块涨停 >3 只；家数是准确值，不再做约等于估算。
  R.themeDetail = R.themeDetail||{};
  const old = (R.themeDetail[ds]||[]).filter(t=>t.src!=='pool');
  const byName = {};
  old.forEach(t=>{ byName[tName(t.name)] = t; });
  const blocks = Object.keys(lad)
    .filter(nm=>lad[nm].maxB>=2 && lad[nm].count>=5)
    .map(nm=>{
      const by = {};
      grp[nm].forEach(s=>(by[s.boards] = by[s.boards]||[]).push(s));
      const sts = [];
      Object.keys(by).map(Number).sort((a,b)=>b-a).slice(0,6).forEach(b=>{
        by[b].slice(0,2).forEach(s=>sts.push({code:s.code, name:s.name, boards:s.boards}));
      });
      const t = byName[tName(nm)] || {name:nm, amount:0};
      t.name = nm; t.count = lad[nm].count; t.maxB = lad[nm].maxB;
      t.stocks = sts; t.src = 'ztpool';
      return t;
    })
    .sort((a,b)=> b.maxB-a.maxB || b.count-a.count);
  R.themeDetail[ds] = blocks;
  const di = (R.themeDates||[]).indexOf(ds);
  if(blocks.length && di<0) R.themeDates = (R.themeDates||[]).concat([ds]).sort();
  if(!blocks.length && di>=0) R.themeDates.splice(di,1);
  if(!R.themeSource) R.themeSource = {};
  R.themeSource[ds] = blocks.length ? 'ztpool' : (R.themeSource[ds]||'tgb');
  R.stockTheme = R.stockTheme||{};
  blocks.forEach(t=>(t.stocks||[]).forEach(s=>{ if(s.code) R.stockTheme[s.code]=t.name; }));
  _TSTAGE = null;                       // 阶段重算
  _SPACE_CODES = null;                  // 空间龙头集合重算（刷新可能新增一日）
  return {lad, lbr};
}
/* ---- 刷新按钮：① 回源检查新数据包 ② 经 CORS 代理拉同花顺当日涨停池 ---- */
/* v30：数据版本指纹。静态站的「新数据」由后台重跑 build_merged.py 并发布，
   version.js 只有真实数据变化才换指纹（排除构建时间戳）。点「刷新」先比对，
   不一致就自动重载页面；托管对静态资源是 no-store，重载必取回最新 data.js，
   题材炒作图 / 当日机会 / 交易复盘一起同步到最新一份，无需手动清缓存。 */
async function checkNewData(){
  try{
    const r = await fetch('version.js?ts='+Date.now(), {cache:'no-store'});
    if(!r.ok) return false;                       // 旧包无 version.js：不重载
    const m = (await r.text()).match(/window\.DATA_VER\s*=\s*["']([^"']+)["']/);
    return !!(m && window.DATA_VER && m[1] !== window.DATA_VER);
  }catch(e){ return false; }
}
window.checkNewData = checkNewData;      // 暴露给自动化回归 / 控制台手动核验
  const THS_BASE = 'https://data.10jqka.com.cn/dataapi/limit_up/limit_up_pool'+
    '?page={p}&limit=100&field=199112,10,9001,330323,330324,330325,9002,330329,'+
    '133971,133970,1968584,3475914,9003,9004&filter=HS,GEM2STAR'+
    '&order_field=330324&order_type=0&date={d}';
  const PROXIES = [
    {wrap:u=>'https://api.allorigins.win/get?url='+encodeURIComponent(u),
     pick:j=>JSON.parse(j.contents)},
    {wrap:u=>'https://api.allorigins.win/raw?url='+encodeURIComponent(u),
     pick:j=>j},
    {wrap:u=>'https://api.codetabs.com/v1/proxy?quest='+encodeURIComponent(u),
     pick:j=>j}
  ];
  K_PROXIES = PROXIES.map(p=>({wrap:p.wrap, pick:j=>{
    try{ return typeof j==='string' ? j : (j.contents !== undefined ? j.contents : JSON.stringify(j)); }
    catch(e){ return ''; }
  }}));
  /* 带超时的 fetch：代理偶发挂起时不至于让"刷新"永远停在"拉取中" */
  async function fetchT(url, ms){
    const ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    const tm = setTimeout(()=>{ try{ if(ctl) ctl.abort(); }catch(e){} }, ms||7000);
    try{ return await fetch(url, {cache:'no-store', signal: ctl? ctl.signal : undefined}); }
    finally{ clearTimeout(tm); }
  }
  /* 全局 deadline：代理偶发挂起时不会让「刷新」永远停在「拉取中」，也不会
     阻塞题材炒作 / 赚钱效应等其他按钮的点击 */
  async function pjson(url, deadline){
    for(let round=0; round<2; round++){
      for(const px of PROXIES){
        if(deadline && Date.now()>deadline) return null;
        try{
          const r = await fetchT(px.wrap(url), 4000);
          if(!r.ok){ console.warn('pjson http', r.status); continue; }
          const j = await r.json();
          const d = px.pick(j);
          if(d && d.status_code===0 && d.data) return d;
          console.warn('pjson bad payload');
        }catch(e){ console.warn('pjson attempt fail'); }
      }
      if(round===0 && (!deadline || Date.now()<deadline))
        await new Promise(rs=>setTimeout(rs,400));
    }
    return null;
  }
  /* 连板数口径：由 recentPools 昨日涨停池递推（同花顺 high_days 为波段口径，弃用） */
  async function pullPool(dateStr, deadline){
    let items = [], total = 0, page = 1;
    while(page <= 4){
      if(deadline && Date.now()>deadline) break;
      const j = await pjson(THS_BASE.replace('{p}',page).replace('{d}',dateStr), deadline);
      if(!j) break;
      items = items.concat(j.data.info || []);
      total = (j.data.page || {}).total || 0;
      if(items.length >= total || !(j.data.info||[]).length) break;
      page++;
    }
    return items;
  }
  /* ---- v31：后端刷新（单端口应用才有 /api/*；纯静态托管自动回退） ---- */
  const sleep = ms => new Promise(r=>setTimeout(r,ms));
  async function apiStatus(){
    try{
      const r = await fetch('api/status?ts='+Date.now(), {cache:'no-store'});
      if(!r.ok) return null;
      const j = await r.json();
      return (j && j.server) ? j : null;
    }catch(e){ return null; }
  }
  async function apiRefresh(){
    try{
      const r = await fetch('api/refresh', {method:'POST', cache:'no-store'});
      if(!r.ok) return null;
      return await r.json();
    }catch(e){ return null; }
  }
  function reloadWithVersion(ver){
    try{ sessionStorage.setItem('sd_tab',
          (document.querySelector('nav button.on')||{}).dataset.t || 'market'); }catch(e){}
    try{
      const u = new URL(location.href);
      u.searchParams.set('v', ver || String(Date.now()));   // 换 URL 强制重新下载 data.js
      location.replace(u.toString());
    }catch(e){ location.reload(); }
  }
  /* ---- v133：手动云端更新（真·更新站点数据；静态站无后端，浏览器直连 GitHub dispatch API）----
     与「⟳ 刷新」（仅前端临时重算、不写回站点）不同，本按钮真正触发云端抓取+重建+发布。
     token 只存本机 localStorage，不写进网页源码、不上传任何服务器。 */
  const CK_TOKEN='sd_gh_token', CK_VER='sd_cloud_ver';
  const DISPATCH_URL='https://api.github.com/repos/hw2421/a-share-review/actions/workflows/daily.yml/dispatches';
  function cloudToken(){
    try{ return localStorage.getItem(CK_TOKEN)||''; }catch(e){ return ''; }
  }
  function askToken(){
    const t=prompt(
      '首次手动云端更新需要 GitHub token（只保存在你本机浏览器，不会上传服务器或写进网页源码）。\n\n'+
      '请用你配置 cron-job.org 时那个有效的 token（ghp_ 开头）。粘贴到下方：', cloudToken());
    if(t && t.trim()){ try{ localStorage.setItem(CK_TOKEN,t.trim()); }catch(e){} return t.trim(); }
    return '';
  }
  async function waitCloudUpdate(btn, oldVer){
    // 轮询线上 version.js 指纹变化：云端完成重建+发布后指纹会变，自动重载载入新数据
    const t0=Date.now(), LIMIT=6*60*1000;   // 最多等 6 分钟（云端抓数据+重建较慢）
    try{ localStorage.setItem(CK_VER, oldVer||''); }catch(e){}
    let lastTip=0;
    for(let i=0;i<120;i++){
      await sleep(3000);
      const sec=Math.round((Date.now()-t0)/1000);
      btn.textContent='☁ 云端 '+sec+'s';
      try{
        const r=await fetch('https://hw2421.github.io/a-share-review/version.js?t='+Date.now(),{cache:'no-store'});
        const txt=await r.text();
        const m=txt.match(/DATA_VER\s*=\s*["']([^"']+)["']/);
        const nv=m&&m[1];
        if(nv && nv!==oldVer){
          btn.disabled=false; btn.textContent='☁ 云端更新';
          try{ localStorage.removeItem(CK_VER); }catch(e){}
          toast('云端数据已更新（'+nv.slice(0,12)+'…），正在载入最新数据…');
          setTimeout(()=>reloadWithVersion(nv),500);
          return true;
        }
      }catch(e){}
      if(Date.now()-t0>LIMIT){
        btn.disabled=false; btn.textContent='☁ 云端更新';
        toast('云端已触发但数据未变化（可能非交易日/数据已最新），请稍后点「⟳ 刷新」查看');
        return false;
      }
    }
    btn.disabled=false; btn.textContent='☁ 云端更新';
    return false;
  }
  document.getElementById('cloud-btn').onclick = async function(){
    const btn=this;
    let tok=cloudToken();
    if(!tok){ tok=askToken(); if(!tok){ toast('已取消：未提供 token'); return; } }
    btn.disabled=true; btn.textContent='☁ 触发中…';
    const oldVer=window.DATA_VER||'';
    try{
      const r=await fetch(DISPATCH_URL,{
        method:'POST',
        headers:{
          'Authorization':'Bearer '+tok,
          'Accept':'application/vnd.github+json',
          'X-GitHub-Api-Version':'2022-11-28',
          'Content-Type':'application/json'
        },
        body:'{"ref":"main"}'
      });
      if(r.status===204){
        toast('已触发云端更新，正在等待数据发布（约 1-3 分钟，请勿关闭页面）…');
        await waitCloudUpdate(btn, oldVer);
      }else if(r.status===401){
        btn.disabled=false; btn.textContent='☁ 云端更新';
        try{ localStorage.removeItem(CK_TOKEN); }catch(e){}
        toast('token 无效或已失效，已清除，请重新点击并粘贴有效 token');
        askToken();
      }else{
        btn.disabled=false; btn.textContent='☁ 云端更新';
        toast('云端触发失败（HTTP '+r.status+'），请稍后重试或检查 token 权限');
      }
    }catch(e){
      btn.disabled=false; btn.textContent='☁ 云端更新';
      toast('网络错误，无法触发云端更新：'+(e&&e.message||'未知'));
    }
  };

  document.getElementById('refresh-btn').onclick = async function(){
    const btn = this;
    btn.disabled = true;
    // ① 有后端：让服务端真正去抓当日涨停池并重建全站数据（静态托管这里会失败→走②）
    const srv = await apiStatus();
    if(srv){
      const st0 = await apiRefresh();
      if(st0){
        toast(st0.running && st0.started===false ? '后台正在构建，请稍候…'
                                                 : '已开始抓取当日涨停池并重建，约 40 秒…');
        const t0 = Date.now();
        for(let i=0;i<300;i++){
          await sleep(2000);
          const st = await apiStatus();
          if(!st) continue;
          const job = st.job || {};
          const sec = Math.round((Date.now()-t0)/1000);
          btn.textContent = '⟳ ' + (st.running ? ((job.step||'重建中')+' '+sec+'s') : '完成');
          if(!st.running){
            if(job.ok === false){
              btn.disabled = false; btn.textContent = '⟳ 刷新失败';
              toast(job.msg || '刷新失败，请稍后重试');
              setTimeout(()=>{btn.textContent='⟳ 刷新';}, 2600);
              return;
            }
            // v105：把本次更新的数据来源写入 sessionStorage，重载后顶栏徽标显示
            try{ sessionStorage.setItem('sd_dsrc', st.source || (st.job&&st.job.source) || dataSourceText()); }catch(e){}
            toast('数据已更新（截至 '+fmtDate(st.latest)+'）'+(st.source?' · 来源 '+st.source:'')+'，正在载入…');
            setTimeout(()=>reloadWithVersion(st.ver), 400);
            return;
          }
        }
        toast('构建时间较长，先载入当前版本');
        reloadWithVersion(srv.ver);
        return;
      }
      toast('后端刷新接口无响应，改用前端实时数据');
    }
    // ② 无后端（纯静态托管）：回源比对版本 + 拉当日实时涨停池
    btn.textContent = '⟳ 拉取中…';
    try{
      if(await checkNewData()){
        btn.textContent = '⟳ 发现新数据';
        toast('检测到新数据，正在自动载入最新版本…');
        setTimeout(()=>reloadWithVersion(''), 350);
        return;
      }
      const now = new Date();
      const DEADLINE = Date.now()+10000;      // 10 秒总预算，超时立即恢复按钮
      const today = now.getFullYear() + String(now.getMonth()+1).padStart(2,'0') +
                    String(now.getDate()).padStart(2,'0');
      const R = window.REVIEW;
      const lastDate = R.stages[R.stages.length-1].date;
      // 先拉当日实时，非交易日/未开盘/盘前无数据时回退最近交易日
      let ds = today;
      let items = await pullPool(ds, DEADLINE);
      if(!items.length && lastDate !== ds && Date.now()<DEADLINE){
        ds = lastDate;
        items = await pullPool(ds, DEADLINE);
      }
      // 实时接口不可用（代理超时/被墙）时，用内嵌的「当日收盘涨停池」本地兜底重算：
      // 刷新一定能结束、按钮立刻可再点，且不会退回盘中快照把空间算错
      let local = false;
      if(!items.length && R.todayStocks && R.todayStocks.length){
        local = true;
        ds = R.today || lastDate;
      }
      if(!items.length && !local){
        console.warn('refresh: 无涨停池数据（可能非交易日或网络超时）');
        btn.disabled = false;
        btn.textContent = Date.now()>=DEADLINE ? '⟳ 网络超时' : '⟳ 暂无数据';
        toast(Date.now()>=DEADLINE ? '拉取超时，已保留当前数据（收盘后会自动更新）'
                                   : '当日暂无涨停池数据（非交易日或尚未开盘）');
        setTimeout(()=>{btn.textContent='⟳ 刷新';}, 2500);
        return;
      }
      // 连板数口径与主图一致：昨日涨停池递推（同花顺 high_days 是"N天M板"波段口径，不可用）
      const prevKey = (ds === lastDate) ? R.stages[R.stages.length-2].date : lastDate;
      const prevMap = {};
      ((R.recentPools||{})[prevKey]||[]).forEach(s=>{ prevMap[s.code]=s; });
      // 昨日池缺失 → 递推会把所有票算成首板（这是"刷新后空间是错的"的根因），直接放弃本次刷新
      if(!Object.keys(prevMap).length && prevKey){
        const lbp = ((R.lb||{})[prevKey]||[]);
        lbp.forEach(r=>{ prevMap[r[3]] = {boards:r[1]}; });   // 至少补回 2 板以上的板数
        if(!lbp.length){
          btn.disabled = false;
          btn.textContent = '⟳ 缺昨日涨停池';
          toast('缺少 '+fmtDate(prevKey)+' 的涨停池，连板数无法递推，已放弃本次刷新（请等 16:00 自动更新）');
          setTimeout(()=>{btn.textContent='⟳ 刷新';}, 3000);
          return;
        }
      }
      // v128：题材映射以「当日湖南人复盘」为准（themeAt[当日]），
      // 历史题材只用于构造合法题材名 allNames，不再用它覆盖当日归类（避免跨日期串味）。
      const thm = Object.assign({}, R.stockTheme||{}, (R.themeAt||{})[ds]||{});
      const allNames = new Set();
      Object.keys(R.themeDetail||{}).sort().forEach(d=>
        (R.themeDetail[d]||[]).forEach(t=>{
          allNames.add(tName(t.name));
          (t.stocks||[]).forEach(s=>{ if(s.code && !thm[s.code]) thm[s.code]=t.name; });
        }));
      // 当日新股无历史题材归属时，用同花顺真实涨停原因兜底（与后端同一套关键词），
      // 题材名只允许落到已有题材，避免刷新后凭空造题材 / 梯队错配
      const REASON_KW = [['GPU','半导体'],['芯片','半导体'],['半导体','半导体'],
        ['存储','半导体'],['光刻','半导体'],['靶材','半导体'],['MicroLED','半导体'],
        ['AI眼镜','消费电子'],['消费电子','消费电子'],['小家电','消费'],['家电','消费'],
        ['百货','消费'],['零售','消费'],['食品','消费'],['AI算力','算力'],['算力','算力'],
        ['液冷','算力'],['服务器','算力'],['数据中心','算力'],['机器人','机器人'],
        ['光伏','光伏'],['储能','光伏'],['固态电池','固态电池'],['锂电池','锂电池'],
        ['变压器','智能电网'],['电网','智能电网'],['核聚变','可控核聚变'],
        ['短剧','短剧'],['影视','短剧'],['创新药','医药'],['医药','医药'],
        ['航天','商业航天'],['军工','商业航天'],['深海','深海科技'],
        ['跨境电商','跨境电商'],['光模块','光通信'],['人工智能','AI应用']];
      const reasonTheme = rs=>{
        for(const tag of String(rs||'').replace(/＋/g,'+').split('+')){
          const t = tag.trim(); if(!t) continue;
          for(const [kw,nm] of REASON_KW) if(t.indexOf(kw)>=0 && allNames.has(nm)) return nm;
        }
        return '';
      };
      // 一字板判定：集合竞价封死（≤09:26）且全天未开板；当前连板段全程一字=无换手，不计空间
      /* v139：固定按北京时间(UTC+8)解析时间戳，与浏览器/运行环境时区无关，
         与后端 ts2str 同口径——避免 CI(UTC) 与本地(GMT+8) 算出差 8 小时的时间 */
      const tsHMS = ts => { ts = +ts; if(ts > 1e12) ts /= 1000;
        const t = new Date(ts*1000 + 8*3600*1000);
        return [t.getUTCHours(),t.getUTCMinutes(),t.getUTCSeconds()].map(v=>String(v).padStart(2,'0')).join(':'); };
      const codes = {};
      let stocks;
      if(local){                       // 本地收盘池：板数/一字/题材均由后端同口径算好
        stocks = R.todayStocks.map(s=>({
          code:String(s.code), name:s.name, boards:s.boards,
          theme: s.theme || thm[String(s.code)] || reasonTheme(s.reason) || '',
          ay: !!s.ay, chg: s.chg
        }));
      } else {
        stocks = items.map(it=>{
          const code = String(it.code);
          codes[code] = 1;
          const pv = prevMap[code];
          const boards = pv ? pv.boards + 1 : 1;
          const seal = it.first_limit_up_time ? tsHMS(it.first_limit_up_time) : '';
          const yz = !!seal && seal <= '09:26:00' && !(+it.open_num);
          return {code, name: it.name, boards,
                  theme: thm[code] || reasonTheme(it.reason_type) || '',
                  ay: yz && (!pv || pv.ay === 1)};
        });
      }
      stocks.forEach(s=>{ codes[s.code]=1; });
      stocks.sort((a,b)=>b.boards-a.boards);
      if(local){
        // 实时接口不可用：内嵌的「当日收盘涨停池」与页面上的梯队/题材/空间
        // 完全同源（后端一次算好），不做二次重算，避免刷新造成家数漂移或口径错配
        R.updated = '刷新 '+now.toTimeString().slice(0,5)+' · 收盘数据';
        try{ sessionStorage.setItem('sd_dsrc', '同花顺公开数据（收盘涨停池）'); }catch(e){}
        renderHeader();
        btn.disabled = false;
        btn.textContent = '⟳ 已是最新';
        toast('线上数据包已是最新；实时涨停池暂不可达（同花顺风控），已按当日收盘涨停池展示（涨停 '+
              stocks.length+' 家 · 空间高度 '+(R.stages[R.stages.length-1].spaceTop||0)+' 板）');
        setTimeout(()=>{btn.textContent='⟳ 刷新';}, 2500);
        return;
      }
      const maxBoard = stocks.length ? stocks[0].boards : 0;   // 全市场最高（含一字，仅参考）
      // 空间龙头 = 排除全程一字板后连板最高的个股（与主图同一口径）
      const elig = stocks.filter(s=>!s.ay);
      const eTop = elig.length ? Math.max.apply(null, elig.map(s=>s.boards)) : 0;  // 空间高度
      const spaceFull = elig.filter(s=>s.boards===eTop);
      const last = R.stages[R.stages.length-1];
      const prevDay = (last.date===ds) ? R.stages[R.stages.length-2] : last;
      const prevSF = (prevDay && prevDay.spaceFull) || [];
      const brokenAll = prevSF.filter(s=>!codes[s.code]);
      // 空间压制 = 上一个空间龙头的空间高度：仅「上一日空间龙头整批断板」才退位改写
      const brokeAll = prevSF.length>0 && brokenAll.length===prevSF.length;
      const bmax = brokenAll.length ? Math.max.apply(null, brokenAll.map(s=>s.boards)) : 0;
      const broken = brokeAll ? brokenAll.filter(s=>s.boards===bmax && s.boards>=2) : [];
      const suppress = (brokeAll && bmax>=2) ? bmax : (prevDay ? (prevDay.suppress!=null?prevDay.suppress:null) : null);
      let stage = null;
      if(prevDay){
        if(prevDay.suppress!=null && eTop > prevDay.suppress) stage = '突破';
        else if(brokeAll) stage = '节点';
        else stage = prevDay.stage || null;
      }
      const yzTop = stocks.filter(s=>s.ay && s.boards>eTop && s.boards>=2);
      const day = {date:ds, maxBoard, spaceTop:eTop, ztCount:stocks.length, suppress,
        spaceStocks:spaceFull.map(s=>s.name), spaceFull,
        suppressStocks: broken.length ? broken : (brokenAll.length? [] : ((prevDay&&prevDay.suppressStocks)||[])),
        stage,
        note: yzTop.length ? '一字连板不计空间:'+yzTop.map(s=>s.name+s.boards+'板').join('/') : ''};
      if(last.date===ds) R.stages[R.stages.length-1] = day;
      else if(ds > last.date) R.stages.push(day);
      R.today = ds;
      R.updated = '刷新 '+now.toTimeString().slice(0,5) + (ds!==today ? '·'+fmtDate(ds) : '');
      // v105：静态托管点击刷新全程用同花顺公开数据（盘中实时）；题材沿用当日派生的复盘归类
      try{ sessionStorage.setItem('sd_dsrc', '同花顺公开数据（实时涨停池）'); }catch(e){}
      // 全局重算派生数据：当日题材梯队 / 连板梯队 / 题材块，并重绘全部页面
      applyDayPool(ds, stocks);
      R.recentPools = R.recentPools || {};
      R.recentPools[ds] = stocks.map(s=>({code:s.code, name:s.name, boards:s.boards,
                                          ay:s.ay?1:0}));
      // 仅实时拉取成功时才把日K切到实时口径；本地收盘池兜底时沿用已构建的日K
      if(!local){
        LIVE_K = true; KVER++;
        Object.keys(SK_BARS).forEach(k=>delete SK_BARS[k]);
        Object.keys(SK_BUCKET).forEach(k=>delete SK_BUCKET[k]);
      }
      renderHeader();
      renderMarket();
      try{ renderTheme(); }catch(e){}
      try{ renderLadder(); }catch(e){}
      if(lastK && document.getElementById('kpop').style.display==='block')
        showK(lastK.code, lastK.name, null, lastK.atDate);
      btn.textContent = '⟳ 已更新';
      toast((local?'实时接口不可用，已按当日收盘涨停池重算（真实涨停口径）'
                  :'已按当日涨停池重算')+
            '：空间高度 '+(day.spaceTop||0)+' 板 · 涨停 '+stocks.length+' 家 · 梯队已同步');
    }catch(e){
      console.error('refresh error:', e);
      btn.textContent = '⟳ 刷新失败';
    }
    btn.disabled = false;               // 按钮立刻可再点，不再卡住其他交互
    setTimeout(()=>{btn.textContent='⟳ 刷新';}, 2500);
  };
  /* ---- 视口尺寸变化：重算顶栏高度并重绘图表 ---- */
  window.addEventListener('resize', ()=>{
    const hd = document.querySelector('header');
    document.documentElement.style.setProperty('--hdr', (hd? hd.offsetHeight : 29)+'px');
    const nv = document.getElementById('nav');
    if(nv) document.documentElement.style.setProperty('--navh', nv.offsetHeight+'px');
    if(mktChart) mktChart.resize(); if(kChart) kChart.resize();
    fitK();                       // v68：视口变化后日K浮层重新收口（含位置夹回）
  });

  /* ---- v117：赚钱效应在哪「导出图片」按钮（事件委托，避免依赖模块渲染时机） ---- */
  document.addEventListener('click', ev=>{
    const btn=ev.target && ev.target.closest && ev.target.closest('#ew-export');
    if(btn){ ev.preventDefault(); ewExportPng(EW_CUR_END || (window.REVIEW||{}).today || ''); }
  });
  /* ---- 历史定位下拉已取消（v70） ---- */
  /* ---- 右下角返回顶端（点击平滑滚回，顶部标题栏/导航固定可见） ---- */
  document.getElementById('backtop').onclick = ()=>{
    window.scrollTo({top:0, behavior:'smooth'});
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    const tl = document.getElementById('theme-list');
    if(tl) tl.scrollTop = 0;
    const mt = document.getElementById('mkt-table');
    if(mt) mt.scrollTop = 0;
  };
  /* ---- 日K：每半小时自动拉取最新（仅刷新已打开的K图，避免无谓请求） ---- */
  setInterval(()=>{
    LIVE_K = true;
    if(lastK && document.getElementById('kpop').style.display==='block')
      showK(lastK.code, lastK.name, null, lastK.atDate);
  }, 30*60*1000);

/* ---- v119 防复发：微信/Pages 链接打开后自动检测数据版本并自愈 ----
   背景：站点改「应用直服本地文件 + pages_sync 推 main」双入口后，偶发
   GitHub Pages 漏部署（如 11-25 整天没构建），用户从微信/Pages 打开看到旧日期。
   机制：定时（禁缓存）回源 version.js 比对指纹；线上更新了就自动 reload 到最新版，
   无需用户手动清缓存。只在页面可见、无弹窗遮挡、非构建中时重载，避免打断操作；
   用 sessionStorage 记住已重载到的版本，杜绝同一版本反复 reload 死循环。 */
(function(){
  const KEY = 'sd_auto_ver';                       // 上次已自动重载到的线上指纹
  let busy = false;
  async function autoCheck(){
    if(document.visibilityState !== 'visible' || busy) return;
    // 有弹窗正在看（日K/梯队/题材等）时不自动重载，避免打断阅读
    const openPop = Array.prototype.some.call(
      document.querySelectorAll('.pop,.modal,[id$="pop"]'),
      el => el && el.style && el.style.display === 'block');
    if(openPop) return;
    // 构建进行中（刷新按钮 disabled）时不重载
    const rbtn = document.getElementById('refresh-btn');
    if(rbtn && rbtn.disabled) return;
    busy = true;
    try{
      if(typeof checkNewData !== 'function') return;
      const stale = await checkNewData();          // 线上指纹 != 本地 DATA_VER
      if(!stale) return;
      // 取线上目标指纹，若本会话已为它重载过则跳过（防循环）
      let target = '';
      try{
        const r = await fetch('version.js?ts='+Date.now(), {cache:'no-store'});
        if(r.ok){ const m=(await r.text()).match(/window\.DATA_VER\s*=\s*["']([^"']+)["']/); if(m) target=m[1]; }
      }catch(e){}
      if(target){
        let done=''; try{ done = sessionStorage.getItem(KEY)||''; }catch(e){}
        if(done === target) return;                 // 已重载过这个版本
        try{ sessionStorage.setItem(KEY, target); }catch(e){}
      }
      toast('检测到数据已更新，正在载入最新…');
      setTimeout(()=>reloadWithVersion(target), 600);
    }catch(e){ /* 静默：自动检测失败不影响页面正常使用 */ }
    finally{ busy = false; }
  }
  // 启动后 3 秒首次检查；之后每 5 分钟；页面切回可见时再查一次（微信场景）
  setTimeout(autoCheck, 3000);
  setInterval(autoCheck, 5*60*1000);
  document.addEventListener('visibilitychange', ()=>{
    if(document.visibilityState === 'visible') setTimeout(autoCheck, 1200);
  });
  window.autoCheckVersion = autoCheck;             // 暴露给自动化回归核验
})();
