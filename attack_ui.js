/* 资金攻击图（v267）：攻击点直接叠加在原「情绪分时图」(#fearChart) 上，不另起一副主图。
   坐标系完全复用 fear_ui.js 暴露的 window.FearUI.geom（日期窗口/阈值/双轴/安全线均与原图一致）；
   切换日期、阈值、1/2/3日、实时刷新时，FearUI 重绘后自动回调本模块同步叠加层。
   数据来源：REVIEW / FEAR / NEXTDAY / ATTACK_INTRA */
(function(){
  var C={bg:'#0d1320',up:'#f5455c',down:'#2ebd85',gold:'#f0b90b',blue:'#3d8bff',purple:'#a78bfa',cyan:'#22d3ee',dim2:'#6b7a92',dim:'#8b97ab',txt:'#e6ecf5'};
  var PAL=['#3d8bff','#f0b90b','#a78bfa','#22d3ee','#fb923c','#f472b6','#4ade80','#facc15','#818cf8','#2dd4bf'];
  var SHAPE_COL={'一字':'#f0b90b','赚钱':'#f5455c','长腿':'#fb923c','普通':'#3d8bff','低开':'#2ebd85','地天':'#a78bfa'};
  var $=function(id){return document.getElementById(id);};
  var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
  var fmtDate=function(d){return d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6);};
  var pct=function(v){return v==null||v===''?'—':(Number(v)>0?'+':'')+Number(v).toFixed(2)+'%';};
  var col=function(v){return v==null||v===''?'dim':(Number(v)>0?'r':Number(v)<0?'g':'dim');};
  /* 交易时间 → 0..240 分钟（剔除午休），与 fear_data.js 的 48 个 5 分钟槽位精确对齐 */
  var mins=function(t){if(!t)return 0;var a=t.split(':').map(Number),v=a[0]*60+a[1];if(v>=780)v-=90;return Math.max(0,Math.min(240,v-570));};
  var fmtMin=function(v){var m=v<=120?(570+v):(780+(v-120));return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');};

  var state={end:'',days:1,th:'5',theme:'ALL',labels:true,sort:'time',picked:new Set(),clicked:null};
  var ROWS=[],DAYMAP={},THEMES=[],DAYKEYS=[],LABELS={},DB=null;
  var tt=null;

  function ensureTip(){
    if(tt)return tt;
    tt=document.createElement('div');tt.id='atk-tip';
    tt.style.cssText='position:fixed;pointer-events:none;z-index:150;background:#0f1420;border:1px solid #3a4862;border-radius:7px;padding:9px 11px;font-size:12px;box-shadow:0 8px 24px rgba(0,0,0,.55);display:none;min-width:190px;line-height:1.7';
    document.body.appendChild(tt);return tt;
  }
  function showTip(e,html){
    var t=ensureTip();
    if(!html){t.style.display='none';return;}
    t.innerHTML=html;t.style.display='block';
    t.style.left=Math.min(window.innerWidth-230,e.clientX+14)+'px';
    t.style.top=Math.min(window.innerHeight-190,e.clientY+14)+'px';
  }
  function bindTip(el,fn){el.addEventListener('mousemove',function(e){showTip(e,fn());});el.addEventListener('mouseleave',function(){showTip(e,null);});}

  function buildRows(days){
    var D=DB.data,F=DB.fear,ND=DB.nextDay,IN=DB.intraday;
    DAYKEYS=(days||[]).slice();
    if(!DAYKEYS.length)return;
    ROWS=[];DAYMAP={};
    var all=DB.dates;
    DAYKEYS.forEach(function(dt){
      var di=all.indexOf(dt),prev=di>0?all[di-1]:null;
      var td=D.themeDetail[dt]||[];
      var hot={};td.forEach(function(t){if((t.maxB||0)>=2)hot[t.name]=1;});
      var maxBByTheme={};
      td.forEach(function(t){if(hot[t.name])maxBByTheme[t.name]=Math.max(maxBByTheme[t.name]||0,t.maxB||0);});
      var zt=D.dayZT[dt]||{},zb=D.dayZB[dt]||{},ta=D.themeAt[dt]||{};
      var shapeAll=D.shapeAll[dt]||{},lf={};
      Object.values(D.ladderFull[dt]||{}).forEach(function(list){
        (list||[]).forEach(function(x){if(x&&x.s)lf[x.code]=x.s;});
      });
      var shapeOf=function(code){return (zt[code]&&zt[code][2])||lf[code]||shapeAll[code]||'';};
      var prevZT=prev?(D.dayZT[prev]||{}):{};
      var arr=[];
      Object.keys(zt).forEach(function(code){
        var v=zt[code],name=v[0],time=v[1],boards=v[3],th=v[4];
        var theme=ta[code]||th||'';
        if(!hot[theme])return;
        arr.push({key:dt+'|'+code,dt:dt,code:code,name:name,time:time,m:mins(time),kind:'zt',theme:theme,
          boards:+boards||1,attempt:+boards||1,shape:shapeOf(code),close:null,
          nd:ND[code]&&ND[code][dt]?ND[code][dt]:null,intra:(IN[code]&&IN[code][dt])||null});
      });
      Object.keys(zb).forEach(function(code){
        var v=zb[code],name=v[0],time=v[1],close=v[2];
        var theme=ta[code]||D.stockTheme[code]||'';
        if(!hot[theme])return;
        var attempt=(prevZT[code]?(+prevZT[code][3]||1):0)+1;
        arr.push({key:dt+'|'+code,dt:dt,code:code,name:name,time:time,m:mins(time),kind:'zb',theme:theme,
          boards:0,attempt:attempt,shape:'',close:+close,
          nd:ND[code]&&ND[code][dt]?ND[code][dt]:null,intra:(IN[code]&&IN[code][dt])||null});
      });
      arr.forEach(function(s){
        s.isTop=s.kind==='zt'&&s.boards>=(maxBByTheme[s.theme]||0);
        s.earn=s.kind==='zt'&&s.boards>=2&&s.shape!=='一字';
        s.isAnchor=(s.dt===state.end);
      });
      arr.sort(function(a,b){return a.m-b.m;});
      DAYMAP[dt]={dt:dt,hot:hot,maxBByTheme:maxBByTheme,rows:arr,
        mf:F.mf.days[dt]||{dn:{'3':[],'5':[],'7':[],'9':[]}},z:F.zt.days[dt]||{avg:[]}};
      ROWS.push.apply(ROWS,arr);
    });
    var tm={};
    ROWS.forEach(function(s){
      if(!tm[s.theme])tm[s.theme]={name:s.theme,all:0,zt:0,zb:0,lb:0,maxB:0,first:999};
      var o=tm[s.theme];o.all++;if(s.kind==='zt')o.zt++;else o.zb++;
      o.maxB=Math.max(o.maxB,s.boards);o.first=Math.min(o.first,s.m);
      if(s.boards>=2)o.lb++;
    });
    THEMES=Object.keys(tm).map(function(k){return tm[k];}).sort(function(a,b){return b.maxB-a.maxB||b.all-a.all;});
    THEMES.forEach(function(t){
      var cand=ROWS.filter(function(s){return s.theme===t.name&&s.kind==='zt'&&s.boards===t.maxB;})
        .sort(function(a,b){return DAYKEYS.indexOf(b.dt)-DAYKEYS.indexOf(a.dt);});
      t.top=cand[0]||null;
    });
    LABELS={};
    ROWS.forEach(function(s){LABELS[s.key]=(s.kind==='zt'?s.attempt:s.attempt+'炸');});
  }
  var pickedRows=function(){return ROWS.filter(function(s){return state.picked.has(s.key);});};
  var clickedRow=function(){return state.clicked?ROWS.filter(function(s){return s.key===state.clicked;})[0]:null;};
  var active=function(){return state.theme!=='ALL'||!!state.clicked||state.picked.size>0;};

  function tipHtml(s){
    return '<b>'+esc(s.name)+'</b> <span class="dim">'+s.code+'</span> · '+fmtDate(s.dt)+'<br>'+
      '题材：'+esc(s.theme)+' · 进攻 '+s.time+' · <span class="y">'+esc(LABELS[s.key])+'</span>'+
      (s.shape?' <b style="color:'+(SHAPE_COL[s.shape]||C.txt)+'">'+esc(s.shape)+'</b>':'')+
      (s.isTop?' <b class="y">★板块最高连板</b>':'')+(s.earn?' <b class="y">[赚钱效应]</b>':'')+'<br>'+
      '当日收盘：'+(s.kind==='zt'?'<span class="r">涨停</span>':'<span class="g">'+pct(s.close)+'</span>')+
      '<br>次日开/收：'+(s.nd?pct(s.nd[0])+' / '+pct(s.nd[1]):'<span class="dim">待次日</span>')+
      '<br><span class="dim">点击名称/圆点 → 在下方叠加该股分时</span>';
  }
  function chartSub(){
    var span=DAYKEYS.length===1?fmtDate(DAYKEYS[0]):fmtDate(DAYKEYS[0])+' ~ '+fmtDate(DAYKEYS[DAYKEYS.length-1]);
    return span+'（'+DAYKEYS.length+'日 · 与情绪分时同步）';
  }

  /* ============ 叠加层：直接画进原 #fearChart SVG ============ */
  function drawOverlay(geom){
    var svg=$('fearChart');if(!svg||!geom||!DB)return;
    var old=svg.querySelector('#atkOverlay');if(old)old.parentNode.removeChild(old);
    var W=geom.W,H=geom.H,ml=geom.ml,mr=geom.mr,mt=geom.mt,ih=geom.ih;
    var x=geom.x,NS=geom.NS,days=geom.days,n=geom.n,dayW=geom.dayW,gap=geom.gap;
    var spanW=n*dayW+(n-1)*gap;
    if(!active()||!ROWS.length){svg.setAttribute('viewBox','0 0 '+W+' '+H);return;}
    /* 槽位映射：09:35(m=5)→0，15:00(m=240)→NS-1=47 */
    var slotOf=function(m){return (m-5)/5;};
    var xTime=function(dt,m){var k=days.indexOf(dt);if(k<0)return null;var s=slotOf(m);if(s<0||s>NS-1)return null;return x(k,s);};
    var trackH=112,tGap=14,totalH=H+tGap+trackH+tGap+trackH+12;
    svg.setAttribute('viewBox','0 0 '+W+' '+totalH);
    var g='<g id="atkOverlay">';
    /* 题材泳道（极低透明度，不遮挡原情绪曲线） */
    var rowH=ih/Math.max(THEMES.length,1);
    var yOf=function(i){return mt+i*rowH+rowH/2;};
    THEMES.forEach(function(t,i){
      var sel=state.theme===t.name;
      if(sel)g+='<rect x="'+ml+'" y="'+(mt+i*rowH)+'" width="'+spanW+'" height="'+rowH+'" fill="rgba(240,185,11,.075)"/>';
      else if(i%2===0)g+='<rect x="'+ml+'" y="'+(mt+i*rowH)+'" width="'+spanW+'" height="'+rowH+'" fill="#ffffff" opacity="0.022"/>';
      g+='<line x1="'+ml+'" y1="'+(mt+(i+1)*rowH)+'" x2="'+(ml+spanW)+'" y2="'+(mt+(i+1)*rowH)+'" stroke="#1b2331" opacity=".7"/>';
    });
    /* 攻击点与标签避让 */
    var used={},labelCand=[],ptsSvg=[];
    ROWS.forEach(function(s,ri){
      var ti=THEMES.findIndex(function(t){return t.name===s.theme;});
      var xx=xTime(s.dt,s.m);
      if(xx==null||ti<0)return;
      var dim=state.theme!=='ALL'&&state.theme!==s.theme;
      var key=s.dt+'|'+ti+'|'+s.m;used[key]=(used[key]||0)+1;
      var k=used[key]-1,yy=yOf(ti)+((k%2===0?1:-1)*Math.ceil(k/2)*Math.min(10,rowH*0.28));
      var rr=s.attempt>=3?7:s.attempt>=2?6:5,op=dim?.14:1;
      var el=s.kind==='zt'
        ?'<circle cx="'+xx.toFixed(1)+'" cy="'+yy.toFixed(1)+'" r="'+rr+'" fill="'+C.up+'" stroke="#fff" stroke-width="1" opacity="'+op+'"/>'
        :'<circle cx="'+xx.toFixed(1)+'" cy="'+yy.toFixed(1)+'" r="'+rr+'" fill="'+C.bg+'" stroke="'+C.down+'" stroke-width="2" opacity="'+op+'"/>';
      ptsSvg.push('<g class="pt" data-row="'+ri+'" style="cursor:pointer">'+
        (s.earn&&!dim?'<circle cx="'+xx.toFixed(1)+'" cy="'+yy.toFixed(1)+'" r="'+(rr+3)+'" fill="rgba(240,185,11,.24)" stroke="rgba(240,185,11,.75)" stroke-width="1" opacity=".9"/>':'')+
        (s.isTop&&!dim?'<circle cx="'+xx.toFixed(1)+'" cy="'+yy.toFixed(1)+'" r="'+(rr+6)+'" fill="none" stroke="'+C.gold+'" stroke-width="1.4" opacity=".9"/>':'')+
        (state.clicked===s.key?'<circle cx="'+xx.toFixed(1)+'" cy="'+yy.toFixed(1)+'" r="'+(rr+9)+'" fill="none" stroke="'+C.cyan+'" stroke-width="2"/>':'')+
        el+'</g>');
      if(state.labels&&!dim){
        var txt=s.name+' '+LABELS[s.key]+(s.shape?' '+s.shape:''),fs=s.isTop?10:8.8;
        labelCand.push({ti:ti,lx:xx+rr+3,lw:txt.length*fs*0.95+5,yy:yy,txt:txt,fs:fs,s:s});
      }
    });
    var labelUsed={};
    labelCand.sort(function(a,b){return a.ti-b.ti||a.lx-b.lx||(b.s.isTop-a.s.isTop);});
    var labelSvg=[];
    labelCand.forEach(function(o){
      var gk=o.ti;
      if(!labelUsed[gk])labelUsed[gk]=[];
      var band=0;
      while(labelUsed[gk].some(function(b){return b.band===band&&o.lx<b.x+b.w+4&&b.x<o.lx+o.lw+4;}))band++;
      labelUsed[gk].push({x:o.lx,w:o.lw,band:band});
      var ly=o.yy+3+(band===0?0:(band%2===1?1:-1)*Math.ceil(band/2)*13);
      var lcol=o.s.isTop||o.s.earn?C.gold:(o.s.kind==='zt'?'#ffd7dd':'#a7e3da');
      var row=ROWS.indexOf(o.s);
      labelSvg.push('<rect class="pt" data-row="'+row+'" x="'+(o.lx-2)+'" y="'+(ly-9)+'" width="'+(o.lw+2)+'" height="12" rx="2" '+
        (o.s.earn?'fill="rgba(240,185,11,.24)" stroke="rgba(240,185,11,.65)" stroke-width=".7"':'fill="#0e131d" opacity=".82"')+' style="cursor:pointer"/>');
      labelSvg.push('<text class="pt" data-row="'+row+'" x="'+o.lx+'" y="'+ly+'" font-size="'+o.fs+'" font-weight="'+((o.s.isTop||o.s.earn)?'700':'400')+'" fill="'+lcol+'" style="cursor:pointer">'+esc(o.txt)+'</text>');
    });
    g+=ptsSvg.join('')+labelSvg.join('');
    /* 两张个股分时轨道：与上方情绪分时逐日横向对齐 */
    var pk=pickedRows(),ck=clickedRow(),codeColor={};
    pk.forEach(function(s){if(!(s.code in codeColor))codeColor[s.code]=PAL[Object.keys(codeColor).length%PAL.length];});
    var allIntra=Object.keys(codeColor).flatMap(function(c){return days.flatMap(function(dt){return (DB.intraday[c]&&DB.intraday[c][dt])||[];});});
    if(ck&&ck.intra)allIntra=allIntra.concat(ck.intra);
    var lim=Math.max(10,Math.ceil(Math.max(0,allIntra.map(function(v){return Math.abs(v);}).concat([0]).reduce(function(a,b){return Math.max(a,b);}))/5)*5);
    function drawTrack(yTop,title,list,colorOf,emptyTxt){
      var yBase=yTop+trackH-10;
      var yPf=function(v){return yBase-((v+lim)/(2*lim))*(trackH-28);};
      var out='<rect x="'+ml+'" y="'+yTop+'" width="'+spanW+'" height="'+trackH+'" fill="#0e131d" stroke="#1d2635"/>';
      out+='<text x="'+(ml+6)+'" y="'+(yTop-5)+'" font-size="11" font-weight="700" fill="'+C.txt+'">'+title+'</text>';
      days.forEach(function(dt,k){
        var bx=ml+k*(dayW+gap);
        out+='<text x="'+(bx+dayW/2)+'" y="'+(yTop+13)+'" text-anchor="middle" font-size="10" font-weight="700" fill="'+(dt===state.end?C.gold:C.dim)+'">'+fmtDate(dt)+(days.length===3&&dt===state.end?'【当日】':'')+'</text>';
        if(k>0)out+='<line x1="'+(bx-gap/2)+'" y1="'+yTop+'" x2="'+(bx-gap/2)+'" y2="'+(yTop+trackH)+'" stroke="#2b3a54" stroke-dasharray="4 4"/>';
        for(var si=0;si<NS;si+=12){
          var xx=x(k,si);
          out+='<line x1="'+xx+'" y1="'+(yTop+18)+'" x2="'+xx+'" y2="'+(yTop+trackH)+'" stroke="#1b2432"/>';
          out+='<text x="'+xx+'" y="'+(yTop+trackH-2)+'" text-anchor="middle" font-size="9" fill="'+C.dim2+'">'+(geom.SLOTS[si]||'')+'</text>';
        }
      });
      out+='<line x1="'+ml+'" y1="'+yPf(0)+'" x2="'+(ml+spanW)+'" y2="'+yPf(0)+'" stroke="#4a5973" stroke-dasharray="3 3"/>';
      out+='<text x="'+(ml+spanW+8)+'" y="'+(yPf(lim)+4)+'" text-anchor="start" font-size="9" fill="'+C.up+'">+'+lim+'%</text>';
      out+='<text x="'+(ml+spanW+8)+'" y="'+(yPf(0)+4)+'" text-anchor="start" font-size="9" fill="'+C.dim+'">0%</text>';
      out+='<text x="'+(ml+spanW+8)+'" y="'+(yPf(-lim)+4)+'" text-anchor="start" font-size="9" fill="'+C.down+'">-'+lim+'%</text>';
      if(!list.length)return out+'<text x="'+(ml+spanW/2)+'" y="'+(yTop+trackH/2+12)+'" text-anchor="middle" font-size="11" fill="'+C.dim2+'">'+emptyTxt+'</text>';
      list.forEach(function(s){
        var color=colorOf(s.code);
        days.forEach(function(dt,k){
          var arr=DB.intraday[s.code]&&DB.intraday[s.code][dt];
          if(!arr||!arr.length)return;
          var pts=arr.map(function(v,i){return [x(k,Math.min(NS-1,i)),yPf(v)];});
          out+='<path d="M '+pts.map(function(p){return p[0].toFixed(1)+' '+p[1].toFixed(1);}).join(' L ')+'" fill="none" stroke="'+color+'" stroke-width="1.8" opacity=".92"/>';
        });
        var k=days.indexOf(s.dt);
        if(k>=0&&s.intra&&s.intra.length){
          var ai=Math.max(0,Math.min(s.intra.length-1,Math.floor(slotOf(s.m))));
          out+='<circle cx="'+x(k,Math.min(NS-1,Math.max(0,slotOf(s.m))))+'" cy="'+yPf(s.intra[ai])+'" r="4.5" fill="'+color+'" stroke="#fff" stroke-width="1"/>';
        }
      });
      return out;
    }
    var yTrack1=H+tGap,yTrack2=yTrack1+trackH+tGap;
    g+=drawTrack(yTrack1,'① 明细表勾选个股分时（与上方情绪分时横向对齐）',pk,function(c){return codeColor[c];},'在明细表勾选个股，分时叠加在此');
    g+=drawTrack(yTrack2,'② 点击个股名称分时（与上方情绪分时横向对齐）',ck?[ck]:[],function(){return C.cyan;},'点击上方圆点或明细表个股名称，在此展示该股分时');
    g+='</g>';
    svg.insertAdjacentHTML('beforeend',g);
    Array.from(svg.querySelectorAll('#atkOverlay .pt')).forEach(function(el){
      var s=ROWS[+el.dataset.row];if(!s)return;
      bindTip(el,function(){return tipHtml(s);});
      el.addEventListener('click',function(){
        state.clicked=(state.clicked===s.key)?null:s.key;
        renderPanel();
      });
    });
  }

  function renderThemes(){
    var max=Math.max.apply(null,THEMES.map(function(t){return t.all;}).concat([1]));
    $('atkThemes').innerHTML=THEMES.map(function(t){
      return '<div class="theme-card '+(state.theme===t.name?'sel':'')+'" data-name="'+esc(t.name)+'">'+
        '<div class="tn">'+esc(t.name)+'<span class="badge">有连板</span></div>'+
        '<div class="meta"><span>冲击 '+t.all+' 只</span><span class="r">涨停 '+t.zt+'</span><span class="g">炸板 '+t.zb+'</span>'+
        '<span class="y">最高 '+t.maxB+'板</span><span>首攻 '+fmtMin(t.first)+'</span></div>'+
        (t.top?'<div style="color:var(--gold);font-weight:700;font-size:11px;margin-top:4px">★ 板块最高连板：'+esc(t.top.name)+' '+t.top.boards+'板</div>':'')+
        '<div class="bar"><i style="width:'+(t.all/max*100).toFixed(0)+'%"></i></div></div>';
    }).join('');
    Array.from($('atkThemes').children).forEach(function(el){
      el.addEventListener('click',function(){
        state.theme=(state.theme===el.dataset.name)?'ALL':el.dataset.name;
        renderPanel();
      });
    });
  }
  function renderTable(){
    var list=ROWS.filter(function(s){return state.theme==='ALL'||s.theme===state.theme;});
    list.sort(function(a,b){return state.sort==='time'
      ?(DAYKEYS.indexOf(a.dt)-DAYKEYS.indexOf(b.dt))||(a.m-b.m)
      :(b.attempt-a.attempt)||(DAYKEYS.indexOf(a.dt)-DAYKEYS.indexOf(b.dt))||(a.m-b.m);});
    $('atkTbody').innerHTML=list.map(function(s){
      var nd=s.nd?'<span class="'+col(s.nd[0])+'">'+pct(s.nd[0])+'</span>':'<span class="dim">待次日</span>';
      var nc=s.nd?'<span class="'+col(s.nd[1])+'">'+pct(s.nd[1])+'</span>':'<span class="dim">待次日</span>';
      return '<tr'+(s.earn?' class="earn"':'')+'><td><input type="checkbox" data-key="'+esc(s.key)+'" '+(state.picked.has(s.key)?'checked':'')+'></td>'+
        '<td class="dim">'+fmtDate(s.dt)+(s.isAnchor?' <b class="y">当日</b>':'')+'</td><td class="dim">'+s.code+'</td>'+
        '<td'+(s.isTop?' class="y"':'')+'><b class="atk-name" data-key="'+esc(s.key)+'" style="cursor:pointer'+(s.isTop?';font-size:13px':'')+'" title="点击叠加该股分时">'+esc(s.name)+'</b>'+
        (s.earn?'<span class="earn-tag" title="赚钱效应股：≥2板非一字涨停">赚</span>':'')+'</td>'+
        '<td>'+(s.shape?'<b style="color:'+(SHAPE_COL[s.shape]||C.txt)+'">'+esc(s.shape)+'</b>':'<span class="dim">—</span>')+'</td>'+
        '<td>'+esc(s.theme)+'</td><td>'+s.time+'</td>'+
        '<td><span class="tag '+(s.kind==='zt'?'zt':'zb')+'">'+(s.kind==='zt'?'涨停':'炸板')+'</span></td>'+
        '<td class="y"><b'+(s.isTop?' style="font-size:13px"':'')+'>'+esc(LABELS[s.key])+(s.isTop?' ★':'')+'</b></td>'+
        '<td class="'+(s.kind==='zt'?'r':'g')+'">'+(s.kind==='zt'?'涨停':pct(s.close))+'</td>'+
        '<td>'+nd+'</td><td>'+nc+'</td></tr>';
    }).join('');
    Array.from($('atkTbody').querySelectorAll('input[type=checkbox]')).forEach(function(cb){
      cb.addEventListener('change',function(){
        if(cb.checked)state.picked.add(cb.dataset.key);else state.picked.delete(cb.dataset.key);
        renderPanel();
      });
    });
    Array.from($('atkTbody').querySelectorAll('.atk-name')).forEach(function(el){
      el.addEventListener('click',function(){
        state.clicked=(state.clicked===el.dataset.key)?null:el.dataset.key;renderPanel();
      });
    });
    $('atkTblSub').textContent='当前显示 '+list.length+' 只'+(state.theme!=='ALL'?' · '+state.theme:'');
  }
  function renderPanel(){
    var zt=ROWS.filter(function(s){return s.kind==='zt';}).length,zb=ROWS.length-zt,lb=ROWS.filter(function(s){return s.boards>=2;}).length;
    $('atkChartSub').textContent='· '+chartSub();
    $('atkKpi').innerHTML='<span>冲击涨停 <b class="r">'+ROWS.length+'</b></span>'+
      '<span>封住 <b>'+zt+'</b></span><span>炸板 <b class="g">'+zb+'</b></span>'+
      '<span>炸板率 <b class="y">'+(ROWS.length?(zb/ROWS.length*100).toFixed(1):0)+'%</b></span>'+
      '<span>连板股 <b class="y">'+lb+'</b></span><span>有连板题材 <b>'+THEMES.length+'</b></span>';
    var show=active();
    $('atkFocus').style.display=show?'':'none';
    $('atkEmpty').style.display=show?'none':'';
    renderThemes();renderTable();
    /* 叠加到原情绪分时图 */
    drawOverlay(window.FearUI&&window.FearUI.geom);
    var pk=pickedRows(),ck=clickedRow(),codeColor={};
    pk.forEach(function(s){if(!(s.code in codeColor))codeColor[s.code]=PAL[Object.keys(codeColor).length%PAL.length];});
    var legend='';
    if(pk.length)legend+='<span class="chip">勾选：'+pk.map(function(s){return '<i style="background:'+codeColor[s.code]+'"></i>'+esc(s.name)+' '+esc(LABELS[s.key])+(s.shape?' '+esc(s.shape):'');}).join('</span> <span class="chip">')+'</span> ';
    if(ck)legend+='<span class="chip"><i style="background:'+C.cyan+'"></i>点击：'+esc(ck.name)+' '+esc(LABELS[ck.key])+(ck.shape?' '+esc(ck.shape):'')+'</span>';
    $('atkSelbar').innerHTML=legend||'<span class="dim">勾选明细表或点击个股名称，分别展示两张分时叠加轨道</span>';
  }
  /* fear_ui.js 每次重绘原情绪分时图后回调，保证叠加层坐标/日期/阈值完全同步 */
  function onFearDraw(geom){
    if(!DB||!geom||!geom.days||!geom.days.length)return;
    state.end=geom.days[geom.days.length-1];
    state.days=geom.n;state.th=geom.curTh;
    buildRows(geom.days);
    var sel=$('atkDateSel');if(sel)sel.value=state.end;
    Array.from(document.querySelectorAll('#attackPanel button.nd')).forEach(function(b){b.classList.toggle('on',+b.dataset.n===geom.n);});
    renderPanel();
  }
  function bind(){
    var sel=$('atkDateSel');
    if(sel){
      sel.innerHTML=DB.dates.slice(-30).reverse().map(function(d){return '<option value="'+d+'">'+fmtDate(d)+'</option>';}).join('');
      sel.value=state.end;
      sel.onchange=function(e){
        state.end=e.target.value;state.theme='ALL';state.picked.clear();state.clicked=null;
        var as=$('selAnchor');
        if(as&&DB.dates.indexOf(state.end)>=0){as.value=DB.dates.indexOf(state.end);as.dispatchEvent(new Event('change'));}
        else onFearDraw(window.FearUI&&window.FearUI.geom);
      };
    }
    Array.from(document.querySelectorAll('#attackPanel button.nd')).forEach(function(b){
      b.addEventListener('click',function(){
        var fb=document.querySelector('.fearth .nday[data-n="'+b.dataset.n+'"]');
        if(fb){fb.click();}
        else{state.days=+b.dataset.n;Array.from(document.querySelectorAll('#attackPanel button.nd')).forEach(function(x){x.classList.toggle('on',x===b);});onFearDraw(window.FearUI&&window.FearUI.geom);}
      });
    });
    $('atkLabel').onclick=function(){state.labels=!state.labels;$('atkLabel').classList.toggle('on',state.labels);drawOverlay(window.FearUI&&window.FearUI.geom);};
    $('atkAll').onclick=function(){state.theme='ALL';renderPanel();};
    $('atkClear').onclick=function(){state.picked.clear();state.clicked=null;renderPanel();};
    $('atkTop').onclick=function(){
      state.picked.clear();
      var top=ROWS.filter(function(s){return s.boards>=2;}).sort(function(a,b){return b.attempt-a.attempt;}).slice(0,3);
      var zb=ROWS.find(function(s){return s.kind==='zb';});
      top.concat(zb?[zb]:[]).forEach(function(s){state.picked.add(s.key);});
      renderPanel();
    };
    $('atkSortTime').onclick=function(){state.sort='time';$('atkSortTime').classList.add('on');$('atkSortBoard').classList.remove('on');renderTable();};
    $('atkSortBoard').onclick=function(){state.sort='board';$('atkSortBoard').classList.add('on');$('atkSortTime').classList.remove('on');renderTable();};
    /* FearUI 已重绘但如未触发回调（极端竞速），兜底同步一次 */
    ['selAnchor','prev','next'].forEach(function(id){
      var el=$(id);if(el)el.addEventListener('click',function(){setTimeout(function(){onFearDraw(window.FearUI&&window.FearUI.geom);},40);});
      if(el)el.addEventListener('change',function(){setTimeout(function(){onFearDraw(window.FearUI&&window.FearUI.geom);},40);});
    });
    document.querySelectorAll('.fearth .th,.fearth .nday').forEach(function(b){
      b.addEventListener('click',function(){setTimeout(function(){onFearDraw(window.FearUI&&window.FearUI.geom);},40);});
    });
  }
  function init(){
    var host=$('attackPanel');if(!host)return;
    var D=window.REVIEW;
    var F=window.FEAR,ND=window.NEXTDAY,IN=window.ATTACK_INTRA;
    if(!D||!F||!ND||!IN){setTimeout(init,300);return;}
    var dates=D.dates.slice(-7);
    DB={dates:dates,defaultDate:D.today,data:{
      dayZT:{},dayZB:{},themeDetail:{},themeAt:{},shapeAll:{},ladderFull:{},stockTheme:D.stockTheme||{}
    },fear:{slots:F.mf.slots,mf:{days:{}},zt:{days:{}}},nextDay:{},intraday:IN};
    dates.forEach(function(d){
      DB.data.dayZT[d]=D.dayZT[d]||{};DB.data.dayZB[d]=D.dayZB[d]||{};
      DB.data.themeDetail[d]=D.themeDetail[d]||[];DB.data.themeAt[d]=D.themeAt[d]||{};
      DB.data.shapeAll[d]=D.shapeAll[d]||{};DB.data.ladderFull[d]=D.ladderFull[d]||{};
      if(F.mf.days[d])DB.fear.mf.days[d]=F.mf.days[d];
      if(F.zt.days[d])DB.fear.zt.days[d]=F.zt.days[d];
    });
    var codes={};dates.forEach(function(d){Object.keys(DB.data.dayZT[d]).forEach(function(c){codes[c]=1;});Object.keys(DB.data.dayZB[d]).forEach(function(c){codes[c]=1;});});
    Object.keys(codes).forEach(function(c){if(ND[c])DB.nextDay[c]=ND[c];});
    state.end=D.today;
    host.innerHTML=''+
      '<div class="atk-wrap" id="atkWrap">'+
      ' <div class="card atk-card">'+
      '  <div class="card-h"><h2>资金攻击叠加 <span id="atkChartSub" style="font-weight:400;color:var(--dim);font-size:12px"></span></h2>'+
      '   <div class="ctrls">'+
      '    <span class="dim" style="font-size:11px">当日</span><select id="atkDateSel" title="选择当日（与原情绪分时同步）"></select>'+
      '    <span class="dim" style="font-size:11px">日数</span>'+
      '    <button class="nd on" data-n="1">1日</button><button class="nd" data-n="2">2日</button><button class="nd" data-n="3">3日</button>'+
      '    <button id="atkLabel" class="on">名称标记</button><button id="atkAll">全部题材</button>'+
      '   </div>'+
      '  </div>'+
      '  <div class="kpi" id="atkKpi"></div>'+
      '  <div id="atkEmpty" class="note" style="padding:10px 4px">默认展示原情绪分时图；选择下方题材、勾选明细表个股或点击个股名称后，涨停个股资金攻击点直接叠加在上方情绪分时图上，并展示所选个股分时。</div>'+
      '  <div id="atkFocus">'+
      '   <div class="legend" style="margin-bottom:6px">'+
      '    <span><i class="dot zt"></i>涨停</span><span><i class="dot zb"></i>炸板</span>'+
      '    <span><i class="line"></i>跌超阈值家数（左轴，原情绪分时）</span><span><i class="line2"></i>昨涨停均涨%（右轴，0上红/0下绿）</span>'+
      '    <span><i class="hl"></i>高亮=赚钱效应股（≥2板非一字）</span>'+
      '    <span style="color:var(--gold);font-weight:700">金色加粗=板块最高连板</span>'+
      '    <span>名称后：板数 + 涨停形态 / N炸=冲击N板炸板</span>'+
      '   </div>'+
      '   <div class="selbar" id="atkSelbar" style="margin-bottom:6px"></div>'+
      '  </div>'+
      ' </div>'+
      ' <div class="card atk-card">'+
      '  <div class="card-h"><h2>题材列表 <span style="font-weight:400;color:var(--dim);font-size:12px">（仅当日板块内有连板的题材 · 点击聚焦进攻情况）</span></h2></div>'+
      '  <div class="theme-grid" id="atkThemes"></div>'+
      ' </div>'+
      ' <div class="card atk-card">'+
      '  <div class="card-h"><h2>个股明细 <span id="atkTblSub" style="font-weight:400;color:var(--dim);font-size:12px"></span></h2>'+
      '   <div class="ctrls">'+
      '    <button id="atkTop">勾选最高板</button><button id="atkClear">清空勾选</button>'+
      '    <button id="atkSortTime" class="on">按进攻时间</button><button id="atkSortBoard">按板数</button>'+
      '   </div>'+
      '  </div>'+
      '  <div class="scroll"><table><thead><tr>'+
      '   <th style="width:28px">图</th><th>日期</th><th>代码</th><th>名称</th><th>涨停形态</th><th>题材</th><th>进攻时间</th><th>结果</th><th>标记</th>'+
      '   <th>当日收盘</th><th>次日开盘</th><th>次日收盘</th>'+
      '  </tr></thead><tbody id="atkTbody"></tbody></table></div>'+
      ' </div>'+
      '</div>';
    bind();
    /* 注册 FearUI 重绘回调并立即按现有坐标同步 */
    if(window.FearUI){
      window.FearUI.onDraw=onFearDraw;
      if(window.FearUI.geom)onFearDraw(window.FearUI.geom);else renderPanel();
    }else renderPanel();
  }
  window.AttackUI={init:init,render:renderPanel,onFearDraw:onFearDraw};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);
  else setTimeout(init,500);
})();
