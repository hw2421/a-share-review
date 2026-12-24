/* 资金攻击图（v266）：嵌入「资金攻击」模块，替换原情绪温度模块内容。
   默认展示情绪分时图（fear_ui.js 渲染，含左轴30安全线与汇总表）；
   当选择题材或个股时，展示资金攻击主图与个股分时。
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

  function syncFromFear(){
    var fear=window.FearUI&&window.FearUI.data?window.FearUI.data():null;
    if(fear&&fear.anchor){state.end=String(fear.anchor).replace(/-/g,'');state.th=fear.th||'5';}
    var sel=$('selAnchor');
    if(sel&&sel.selectedOptions&&sel.selectedOptions[0]){
      var txt=sel.selectedOptions[0].textContent.slice(0,10).replace(/-/g,'');
      if(/^\d{8}$/.test(txt))state.end=txt;
    }
    var thBtn=document.querySelector('.fearth .th.on');
    if(thBtn&&thBtn.dataset.th)state.th=thBtn.dataset.th;
  }
  function dayWindow(){
    var all=DB.dates,i=all.indexOf(state.end);
    if(i<0){i=all.length-1;state.end=all[i];}
    if(state.days===1)return [state.end];
    if(state.days===2)return i>0?[all[i-1],state.end]:[state.end];
    // 3日：所选日期居中（前一日 / 当日 / 后一日）；若所选日无后一日则向左补齐
    if(i+1<all.length&&i>0)return [all[i-1],state.end,all[i+1]];
    return all.slice(Math.max(0,i-2),i+1);
  }
  function buildRows(){
    var D=DB.data,F=DB.fear,ND=DB.nextDay,IN=DB.intraday;
    var all=DB.dates;
    DAYKEYS=dayWindow();
    ROWS=[];DAYMAP={};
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
      '<br><span class="dim">点击名称/圆点 → 在主图叠加个股分时</span>';
  }
  function chartSub(){
    var span=DAYKEYS.length===1?fmtDate(DAYKEYS[0]):fmtDate(DAYKEYS[0])+' ~ '+fmtDate(DAYKEYS[DAYKEYS.length-1]);
    return span+'（'+DAYKEYS.length+'日 · 当日 '+fmtDate(state.end)+'）';
  }
  function renderChart(){
    var host=$('atkChart');if(!host)return;
    var ml=58,mr=66,mt=56,mb=48,topH=356,gap=34,botH=148;
    var segW=820,W=ml+segW*DAYKEYS.length+mr;
    var H=mt+topH+gap+botH*2+gap+mb;
    var yBot=mt+topH,yTrack1=mt+topH+gap,yTrack2=yTrack1+botH+gap;
    var segX=function(i){return ml+i*segW;},x=function(di,m){return segX(di)+(m/240)*segW;};
    host.setAttribute('viewBox','0 0 '+W+' '+H);
    host.setAttribute('width',W);host.setAttribute('height',H);
    var g='';
    DAYKEYS.forEach(function(dt,di){
      var sx=segX(di),isAnchor=dt===state.end;
      g+='<rect x="'+sx+'" y="'+mt+'" width="'+segW+'" height="'+topH+'" fill="#0e131d" stroke="#1d2635"/>';
      g+='<rect x="'+sx+'" y="'+yTrack1+'" width="'+segW+'" height="'+botH+'" fill="#0e131d" stroke="#1d2635"/>';
      g+='<rect x="'+sx+'" y="'+yTrack2+'" width="'+segW+'" height="'+botH+'" fill="#0e131d" stroke="#1d2635"/>';
      g+='<text x="'+(sx+8)+'" y="'+(mt-8)+'" font-size="12" font-weight="700" fill="'+(isAnchor?C.gold:C.dim)+'">'+
        fmtDate(dt)+(DAYKEYS.length===3&&isAnchor?'【当日】':'')+'</text>';
      [0,30,60,90,120,150,180,210,240].forEach(function(m){
        var xx=x(di,m);
        [mt,yTrack1,yTrack2].forEach(function(yy0){
          g+='<line x1="'+xx+'" y1="'+yy0+'" x2="'+xx+'" y2="'+(yy0+(yy0===mt?topH:botH))+'" stroke="'+(m===120?'#39465d':'#1b2432')+'" '+(m===120?'stroke-dasharray="4 4"':'')+'/>';
        });
        g+='<text x="'+xx+'" y="'+(yTrack2+botH+18)+'" text-anchor="middle" font-size="10" fill="'+C.dim+'">'+(m===120?'13:00':fmtMin(m))+'</text>';
      });
      if(di===0)g+='<text x="'+(x(0,120)+5)+'" y="'+(mt+12)+'" font-size="9" fill="'+C.dim2+'">11:30 午休 13:00</text>';
    });
    // 左轴：跌超阈值家数；右轴：昨涨停均涨%（动态范围）
    var th=state.th||'5';
    var maxDn=10;
    DAYKEYS.forEach(function(dt){
      var a=(DAYMAP[dt].mf.dn&&DAYMAP[dt].mf.dn[th])||[];
      a.forEach(function(v){if(v!=null&&v>maxDn)maxDn=v;});
    });
    maxDn=Math.ceil(maxDn*1.12/50)*50;
    var Y5=function(v){return yBot-(Math.max(0,Math.min(maxDn,v))/maxDn)*topH;};
    var avgs=[];DAYKEYS.forEach(function(dt){var a=DAYMAP[dt].z.avg||[];a.forEach(function(v){if(typeof v==='number'&&isFinite(v)&&v!==0)avgs.push(v);});});
    var aMin=Math.min(0,avgs.length?Math.min.apply(null,avgs):0),aMax=Math.max(0,avgs.length?Math.max.apply(null,avgs):0);
    var aSpan=Math.max(0.6,aMax-aMin),aPad=aSpan*0.16;
    aMin=Math.floor((aMin-aPad)*10)/10;aMax=Math.ceil((aMax+aPad)*10)/10;
    if(aMax-aMin<0.8){var mid=(aMax+aMin)/2;aMin=mid-0.4;aMax=mid+0.4;}
    var YA=function(v){return yBot-((v-aMin)/(aMax-aMin))*topH;};
    var yZero=YA(0);
    [0,0.25,0.5,0.75,1].forEach(function(f){
      var v=Math.round(maxDn*f);
      g+='<text x="48" y="'+(Y5(v)+4)+'" text-anchor="end" font-size="10" fill="'+C.down+'">'+v+'</text>';
    });
    for(var i=0;i<=4;i++){
      var v=aMin+(aMax-aMin)*i/4,cv=v>0.005?C.up:(v<-0.005?C.down:C.dim);
      g+='<text x="'+(ml+segW*DAYKEYS.length+8)+'" y="'+(YA(v)+4)+'" font-size="10" fill="'+cv+'">'+(v>0.005?'+':'')+v.toFixed(1)+'%</text>';
    }
    g+='<text x="2" y="'+(mt-8)+'" font-size="10" fill="'+C.down+'">跌超'+th+'%</text>';
    g+='<text x="'+(ml+segW*DAYKEYS.length+4)+'" y="'+(mt-8)+'" font-size="10" fill="'+C.up+'">昨涨停均涨</text>';
    // 30 安全线（以左纵坐标为准，参照情绪温度设置）
    var ySafe=Y5(30);
    if(ySafe>=mt&&ySafe<=yBot){
      g+='<line x1="'+ml+'" y1="'+ySafe+'" x2="'+(ml+segW*DAYKEYS.length)+'" y2="'+ySafe+'" stroke="#ffffff" stroke-width="1.5" opacity=".9"/>';
      g+='<text x="'+(ml+6)+'" y="'+(ySafe-5)+'" font-size="11" fill="#ffffff" font-weight="700" opacity=".95">安全线 30</text>';
    }
    g+='<line x1="'+ml+'" y1="'+yZero+'" x2="'+(ml+segW*DAYKEYS.length)+'" y2="'+yZero+'" stroke="#4a5973" stroke-width="1" stroke-dasharray="4 4" opacity=".8"/>';
    // 情绪分时双轴曲线
    DAYKEYS.forEach(function(dt,di){
      var D=DAYMAP[dt],dn5=(D.mf.dn&&D.mf.dn[th])||[],avg=D.z.avg||[];
      var p5=[],pa=[];
      dn5.forEach(function(v,i){if(v!=null)p5.push([x(di,(i+1)*5),Y5(v)]);});
      avg.forEach(function(v,i){if(typeof v==='number'&&isFinite(v)&&v!==0)pa.push([x(di,(i+1)*5),YA(v),v]);});
      if(p5.length)g+='<path d="M '+p5.map(function(p){return p[0].toFixed(1)+' '+p[1].toFixed(1);}).join(' L ')+'" fill="none" stroke="'+C.down+'" stroke-width="2" opacity=".8"/>';
      var seg=[],curC=null;
      var flush=function(){if(seg.length>1)g+='<path d="M '+seg.map(function(p){return p[0].toFixed(1)+' '+p[1].toFixed(1);}).join(' L ')+'" fill="none" stroke="'+curC+'" stroke-width="2.2" stroke-dasharray="6 4" opacity=".95"/>';seg=[];};
      pa.forEach(function(p,i){
        var c=p[2]>=0?C.up:C.down;
        if(c!==curC){if(seg.length){seg.push(p);flush();}curC=c;seg=[i>0?pa[i-1]:p,p];}
        else seg.push(p);
      });
      flush();
    });
    // 题材泳道（左侧不显示题材名）
    var rowH=Math.min(54,Math.max(28,topH/Math.max(THEMES.length,1)));
    var y0=mt+(topH-rowH*THEMES.length)/2;
    var yOf=function(i){return y0+i*rowH+rowH/2;};
    THEMES.forEach(function(t,i){
      var yy=yOf(i),sel=state.theme===t.name;
      if(sel)g+='<rect x="'+ml+'" y="'+(yy-rowH/2)+'" width="'+(segW*DAYKEYS.length)+'" height="'+rowH+'" fill="rgba(240,185,11,.07)"/>';
      else if(i%2===0)g+='<rect x="'+ml+'" y="'+(yy-rowH/2)+'" width="'+(segW*DAYKEYS.length)+'" height="'+rowH+'" fill="#ffffff" opacity="0.022"/>';
      g+='<line x1="'+ml+'" y1="'+(yy+rowH/2)+'" x2="'+(ml+segW*DAYKEYS.length)+'" y2="'+(yy+rowH/2)+'" stroke="#1b2331"/>';
    });
    // 攻击点与标签避让
    var used={},labelCand=[],ptsSvg=[];
    ROWS.forEach(function(s,ri){
      var di=DAYKEYS.indexOf(s.dt),ti=THEMES.findIndex(function(t){return t.name===s.theme;});
      if(di<0||ti<0)return;
      var dim=state.theme!=='ALL'&&state.theme!==s.theme;
      var key=di+'|'+ti+'|'+s.m;used[key]=(used[key]||0)+1;
      var k=used[key]-1,yy=yOf(ti)+((k%2===0?1:-1)*Math.ceil(k/2)*10);
      var xx=x(di,s.m),rr=s.attempt>=3?7:s.attempt>=2?6:5,op=dim?.14:1;
      var el=s.kind==='zt'
        ?'<circle cx="'+xx+'" cy="'+yy+'" r="'+rr+'" fill="'+C.up+'" stroke="#fff" stroke-width="1" opacity="'+op+'"/>'
        :'<circle cx="'+xx+'" cy="'+yy+'" r="'+rr+'" fill="'+C.bg+'" stroke="'+C.down+'" stroke-width="2" opacity="'+op+'"/>';
      ptsSvg.push('<g class="pt" data-row="'+ri+'" style="cursor:pointer">'+
        (s.earn&&!dim?'<circle cx="'+xx+'" cy="'+yy+'" r="'+(rr+3)+'" fill="rgba(240,185,11,.24)" stroke="rgba(240,185,11,.75)" stroke-width="1" opacity=".9"/>':'')+
        (s.isTop&&!dim?'<circle cx="'+xx+'" cy="'+yy+'" r="'+(rr+6)+'" fill="none" stroke="'+C.gold+'" stroke-width="1.4" opacity=".9"/>':'')+
        (state.clicked===s.key?'<circle cx="'+xx+'" cy="'+yy+'" r="'+(rr+9)+'" fill="none" stroke="'+C.cyan+'" stroke-width="2"/>':'')+
        el+'</g>');
      if(state.labels&&!dim){
        var txt=s.name+' '+LABELS[s.key]+(s.shape?' '+s.shape:''),fs=s.isTop?10:8.8;
        labelCand.push({di:di,ti:ti,lx:xx+rr+3,lw:txt.length*fs*0.95+5,yy:yy,txt:txt,fs:fs,s:s});
      }
    });
    var labelUsed={};
    labelCand.sort(function(a,b){return a.di-b.di||a.ti-b.ti||a.lx-b.lx||(b.s.isTop-a.s.isTop);});
    var labelSvg=[];
    labelCand.forEach(function(o){
      var gk=o.di+'|'+o.ti;
      if(!labelUsed[gk])labelUsed[gk]=[];
      var band=0;
      while(labelUsed[gk].some(function(b){return b.band===band&&o.lx<b.x+b.w+4&&b.x<o.lx+o.lw+4;}))band++;
      labelUsed[gk].push({x:o.lx,w:o.lw,band:band});
      var ly=o.yy+3+(band===0?0:(band%2===1?1:-1)*Math.ceil(band/2)*13);
      var lcol=o.s.isTop||o.s.earn?C.gold:(o.s.kind==='zt'?'#ffd7dd':'#a7e3da');
      labelSvg.push('<rect class="pt" data-row="'+ROWS.indexOf(o.s)+'" x="'+(o.lx-2)+'" y="'+(ly-9)+'" width="'+(o.lw+2)+'" height="12" rx="2" '+
        (o.s.earn?'fill="rgba(240,185,11,.24)" stroke="rgba(240,185,11,.65)" stroke-width=".7"':'fill="#0e131d" opacity=".8"')+' style="cursor:pointer"/>');
      labelSvg.push('<text class="pt" data-row="'+ROWS.indexOf(o.s)+'" x="'+o.lx+'" y="'+ly+'" font-size="'+o.fs+'" font-weight="'+((o.s.isTop||o.s.earn)?'700':'400')+'" fill="'+lcol+'" style="cursor:pointer">'+esc(o.txt)+'</text>');
    });
    g+=ptsSvg.join('')+labelSvg.join('');
    // 两张分时轨道
    var pk=pickedRows(),ck=clickedRow(),codeColor={};
    pk.forEach(function(s){if(!(s.code in codeColor))codeColor[s.code]=PAL[Object.keys(codeColor).length%PAL.length];});
    var codes=Object.keys(codeColor);
    var allIntra=codes.flatMap(function(c){return DAYKEYS.flatMap(function(dt){return (DB.intraday[c]&&DB.intraday[c][dt])||[];});});
    if(ck&&ck.intra)allIntra=allIntra.concat(ck.intra);
    var lim=Math.max(10,Math.ceil(Math.max(0,allIntra.map(function(v){return Math.abs(v);}).concat([0]).reduce(function(a,b){return Math.max(a,b);}))/5)*5);
    var yP=function(v){return 0-((v+lim)/(2*lim))*(botH-26);};
    function drawTrack(yTop,title,list,colorOf,emptyTxt){
      var yBase=yTop+botH-8;
      var yPf=function(v){return yBase-((v+lim)/(2*lim))*(botH-26);};
      var out='<text x="'+(ml+6)+'" y="'+(yTop-10)+'" font-size="11" font-weight="700" fill="'+C.txt+'">'+title+'</text>';
      out+='<line x1="'+ml+'" y1="'+yPf(0)+'" x2="'+(ml+segW*DAYKEYS.length)+'" y2="'+yPf(0)+'" stroke="#4a5973" stroke-dasharray="3 3"/>';
      out+='<text x="'+(ml-8)+'" y="'+(yPf(lim)+4)+'" text-anchor="end" font-size="9" fill="'+C.up+'">+'+lim+'%</text>';
      out+='<text x="'+(ml-8)+'" y="'+(yPf(0)+4)+'" text-anchor="end" font-size="9" fill="'+C.dim+'">0%</text>';
      out+='<text x="'+(ml-8)+'" y="'+(yPf(-lim)+4)+'" text-anchor="end" font-size="9" fill="'+C.down+'">-'+lim+'%</text>';
      if(!list.length)return out+'<text x="'+(ml+segW*DAYKEYS.length/2)+'" y="'+(yTop+botH/2+8)+'" text-anchor="middle" font-size="11" fill="'+C.dim2+'">'+emptyTxt+'</text>';
      list.forEach(function(s){
        var color=colorOf(s.code);
        DAYKEYS.forEach(function(dt,di){
          var arr=DB.intraday[s.code]&&DB.intraday[s.code][dt];
          if(!arr||!arr.length)return;
          var pts=[[x(di,0),yPf(arr[0])]].concat(arr.map(function(v,i){return [x(di,Math.min(240,(i+1)*5)),yPf(v)];}));
          out+='<path d="M '+pts.map(function(p){return p[0].toFixed(1)+' '+p[1].toFixed(1);}).join(' L ')+'" fill="none" stroke="'+color+'" stroke-width="1.8" opacity=".92"/>';
        });
        var di=DAYKEYS.indexOf(s.dt);if(di>=0&&s.intra&&s.intra.length){
          var ai=Math.max(0,Math.min(s.intra.length-1,Math.floor(s.m/5)));
          out+='<circle cx="'+x(di,s.m)+'" cy="'+yPf(s.intra[ai])+'" r="4.5" fill="'+color+'" stroke="#fff" stroke-width="1"/>';
        }
      });
      return out;
    }
    g+=drawTrack(yTrack1,'① 明细表勾选个股分时（按所选日期横向全幅）',pk,function(c){return codeColor[c];},'在明细表勾选个股，分时按所选日期全幅叠加在此');
    g+=drawTrack(yTrack2,'② 主图点击个股名称分时（按所选日期横向全幅）',ck?[ck]:[],function(){return C.cyan;},'点击主图中的个股名称或圆点，在此展示该股分时');
    host.innerHTML=g;
    Array.from(host.querySelectorAll('.pt')).forEach(function(el){
      var s=ROWS[+el.dataset.row];if(!s)return;
      bindTip(el,function(){return tipHtml(s);});
      el.addEventListener('click',function(){
        state.clicked=(state.clicked===s.key)?null:s.key;
        render();
      });
    });
    var legend='';
    if(pk.length)legend+='<span class="chip">勾选：'+pk.map(function(s){return '<i style="background:'+codeColor[s.code]+'"></i>'+esc(s.name)+' '+esc(LABELS[s.key])+(s.shape?' '+esc(s.shape):'');}).join('</span> <span class="chip">')+'</span> ';
    if(ck)legend+='<span class="chip"><i style="background:'+C.cyan+'"></i>点击：'+esc(ck.name)+' '+esc(LABELS[ck.key])+(ck.shape?' '+esc(ck.shape):'')+'</span>';
    $('atkSelbar').innerHTML=legend||'<span class="dim">勾选明细表或点击主图个股名称，分别展示两张分时图</span>';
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
        state.theme=(state.theme===el.dataset.name)?'ALL':el.dataset.name;render();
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
        '<td'+(s.isTop?' class="y"':'')+'><b class="atk-name" data-key="'+esc(s.key)+'" style="cursor:pointer'+(s.isTop?';font-size:13px':'')+'" title="点击在主图叠加该股分时">'+esc(s.name)+'</b>'+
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
        render();
      });
    });
    Array.from($('atkTbody').querySelectorAll('.atk-name')).forEach(function(el){
      el.addEventListener('click',function(){
        state.clicked=(state.clicked===el.dataset.key)?null:el.dataset.key;render();
      });
    });
    $('atkTblSub').textContent='当前显示 '+list.length+' 只'+(state.theme!=='ALL'?' · '+state.theme:'');
  }
  function render(){
    syncFromFear();
    buildRows();
    var zt=ROWS.filter(function(s){return s.kind==='zt';}).length,zb=ROWS.length-zt,lb=ROWS.filter(function(s){return s.boards>=2;}).length;
    $('atkChartSub').textContent='· '+chartSub();
    $('atkKpi').innerHTML='<span>冲击涨停 <b class="r">'+ROWS.length+'</b></span>'+
      '<span>封住 <b>'+zt+'</b></span><span>炸板 <b class="g">'+zb+'</b></span>'+
      '<span>炸板率 <b class="y">'+(ROWS.length?(zb/ROWS.length*100).toFixed(1):0)+'%</b></span>'+
      '<span>连板股 <b class="y">'+lb+'</b></span><span>有连板题材 <b>'+THEMES.length+'</b></span>';
    var show=active();
    $('atkFocus').style.display=show?'':'none';
    $('atkEmpty').style.display=show?'none':'';
    if(show){renderChart();renderThemes();renderTable();}
    else{renderThemes();renderTable();}
  }
  function bind(){
    var sel=$('atkDateSel');
    if(sel){
      sel.innerHTML=DB.dates.slice(-30).reverse().map(function(d){return '<option value="'+d+'">'+fmtDate(d)+'</option>';}).join('');
      sel.value=state.end;
      sel.onchange=function(e){state.end=e.target.value;state.theme='ALL';state.picked.clear();state.clicked=null;render();};
    }
    Array.from(document.querySelectorAll('#attackPanel button.nd')).forEach(function(b){
      b.addEventListener('click',function(){
        state.days=+b.dataset.n;
        Array.from(document.querySelectorAll('#attackPanel button.nd')).forEach(function(x){x.classList.toggle('on',x===b);});
        render();
      });
    });
    $('atkLabel').onclick=function(){state.labels=!state.labels;$('atkLabel').classList.toggle('on',state.labels);renderChart();};
    $('atkAll').onclick=function(){state.theme='ALL';render();};
    $('atkClear').onclick=function(){state.picked.clear();state.clicked=null;render();};
    $('atkTop').onclick=function(){
      state.picked.clear();
      var top=ROWS.filter(function(s){return s.boards>=2;}).sort(function(a,b){return b.attempt-a.attempt;}).slice(0,3);
      var zb=ROWS.find(function(s){return s.kind==='zb';});
      top.concat(zb?[zb]:[]).forEach(function(s){state.picked.add(s.key);});
      render();
    };
    $('atkSortTime').onclick=function(){state.sort='time';$('atkSortTime').classList.add('on');$('atkSortBoard').classList.remove('on');renderTable();};
    $('atkSortBoard').onclick=function(){state.sort='board';$('atkSortBoard').classList.add('on');$('atkSortTime').classList.remove('on');renderTable();};
    // 情绪温度锚点/阈值变化时同步
    ['selAnchor','prev','next'].forEach(function(id){
      var el=$(id);if(el)el.addEventListener('click',function(){setTimeout(render,30);});
      if(el)el.addEventListener('change',function(){setTimeout(render,30);});
    });
    document.querySelectorAll('.fearth .th,.fearth .nday').forEach(function(b){
      b.addEventListener('click',function(){setTimeout(render,30);});
    });
  }
  function init(){
    var host=$('attackPanel');if(!host)return;
    D=window.REVIEW;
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
      '  <div class="card-h"><h2>资金攻击 <span id="atkChartSub" style="font-weight:400;color:var(--dim);font-size:12px"></span></h2>'+
      '   <div class="ctrls">'+
      '    <span class="dim" style="font-size:11px">当日</span><select id="atkDateSel" title="选择当日"></select>'+
      '    <span class="dim" style="font-size:11px">主图</span>'+
      '    <button class="nd on" data-n="1">1日</button><button class="nd" data-n="2">2日</button><button class="nd" data-n="3">3日</button>'+
      '    <button id="atkLabel" class="on">名称标记</button><button id="atkAll">全部题材</button>'+
      '   </div>'+
      '  </div>'+
      '  <div class="kpi" id="atkKpi"></div>'+
      '  <div id="atkEmpty" class="note" style="padding:10px 4px">默认展示情绪分时图；选择下方题材、勾选明细表个股或点击个股名称后，展示资金攻击主图与所选个股分时。</div>'+
      '  <div id="atkFocus">'+
      '   <div class="legend" style="margin-bottom:6px">'+
      '    <span><i class="dot zt"></i>涨停</span><span><i class="dot zb"></i>炸板</span>'+
      '    <span><i class="line"></i>跌超阈值家数（左轴）</span><span><i class="line2"></i>昨涨停均涨%（右轴，0上红/0下绿）</span>'+
      '    <span><i class="hl"></i>高亮=赚钱效应股（≥2板非一字）</span>'+
      '    <span style="color:var(--gold);font-weight:700">金色加粗=板块最高连板</span>'+
      '    <span>名称后：板数 + 涨停形态 / N炸=冲击N板炸板</span>'+
      '   </div>'+
      '   <div class="chart-scroll"><svg id="atkChart" xmlns="http://www.w3.org/2000/svg"></svg></div>'+
      '   <div class="selbar" id="atkSelbar" style="margin-top:8px"></div>'+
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
    bind();render();
  }
  window.AttackUI={init:init,render:render};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);
  else setTimeout(init,500);
})();
