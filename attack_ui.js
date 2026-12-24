/* 资金攻击图（v271）：涨停个股攻击点直接叠加在原「情绪分时图」(#fearChart) 上，不另起主图。
   锚定日期为唯一口径：题材列表、个股明细、攻击点只展示锚定日情况；
   个股分时副图只有一张，情绪分时显示 N 日即对应显示 N 日（日期逐一对应，3/5日中位=锚定日）；
   明细表勾选与点击个股名称（含主图圆点/标签）统一进入同一张个股分时副图；
   支持「手机模式（大图）/电脑模式（小图）」切换；无悬浮提示框。 */
(function(){
  var C={bg:'#0d1320',up:'#f5455c',down:'#2ebd85',gold:'#f0b90b',blue:'#3d8bff',purple:'#a78bfa',cyan:'#22d3ee',dim2:'#6b7a92',dim:'#8b97ab',txt:'#e6ecf5'};
  var PAL=['#3d8bff','#f0b90b','#a78bfa','#22d3ee','#fb923c','#f472b6','#4ade80','#facc15','#818cf8','#2dd4bf'];
  var SHAPE_COL={'一字':'#f0b90b','赚钱':'#f5455c','长腿':'#fb923c','普通':'#3d8bff','低开':'#2ebd85','地天':'#a78bfa'};
  var DAYLAB={1:['锚定日'],2:['前一日','锚定日'],3:['前一日','锚定日','后一日'],5:['前2日','前一日','锚定日','后一日','后2日']};
  var $=function(id){return document.getElementById(id);};
  var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
  var fmtDate=function(d){return d&&String(d).length>=8?String(d).slice(0,4)+'-'+String(d).slice(4,6)+'-'+String(d).slice(6):'—';};
  var pct=function(v){return v==null||v===''?'—':(Number(v)>0?'+':'')+Number(v).toFixed(2)+'%';};
  var col=function(v){return v==null||v===''?'dim':(Number(v)>0?'r':Number(v)<0?'g':'dim');};
  /* 交易时间 → 0..240 分钟（剔除午休），与 fear_data.js 的 48 个 5 分钟槽位精确对齐 */
  var mins=function(t){if(!t)return 0;var a=t.split(':').map(Number),v=a[0]*60+a[1];if(v>=780)v-=90;return Math.max(0,Math.min(240,v-570));};
  var fmtMin=function(v){var m=v<=120?(570+v):(780+(v-120));return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');};
  var lastValid=function(arr){for(var i=arr.length-1;i>=0;i--)if(arr[i]!=null&&isFinite(arr[i]))return arr[i];return null;};

  var state={end:'',days:1,th:'5',theme:'ALL',labels:true,sort:'time',picked:new Set()};
  var ROWS=[],THEMES=[],ANCHOR='',LABELS={},DB=null,ZT_HIST={},FULL_DATES=[];
  var LIVE_ND=window.ATTACK_ND_LIVE=window.ATTACK_ND_LIVE||{};
  var ndQueue=[],ndKnown={},ndRunning=0,ndSeq=0;

  /* 彻底移除攻击点悬浮提示框（保留旧节点时一并清理） */
  try{var oldTip=document.getElementById('atk-tip');if(oldTip)oldTip.remove();}catch(e){}

  /* 只构建锚定日当天数据：题材列表/明细/KPI/攻击点口径完全一致，绝不混入窗口内其它日期 */
  function buildRows(anchor){
    var D=DB.data,F=DB.fear,ND=DB.nextDay,IN=DB.intraday;
    ANCHOR=anchor||'';
    ROWS=[];THEMES=[];LABELS={};
    if(!ANCHOR)return;
    var all=DB.dates,di=all.indexOf(ANCHOR),prev=di>0?all[di-1]:null;
    var td=D.themeDetail[ANCHOR]||[];
    var hot={};td.forEach(function(t){if((t.maxB||0)>=2)hot[t.name]=1;});
    var maxBByTheme={};
    td.forEach(function(t){if(hot[t.name])maxBByTheme[t.name]=Math.max(maxBByTheme[t.name]||0,t.maxB||0);});
    var zt=D.dayZT[ANCHOR]||{},zb=D.dayZB[ANCHOR]||{},ta=D.themeAt[ANCHOR]||{};
    var shapeAll=D.shapeAll[ANCHOR]||{},lf={};
    Object.values(D.ladderFull[ANCHOR]||{}).forEach(function(list){
      (list||[]).forEach(function(x){if(x&&x.s)lf[x.code]=x.s;});
    });
    var shapeOf=function(code){return (zt[code]&&zt[code][2])||lf[code]||shapeAll[code]||'';};
    var prevZT=prev?(D.dayZT[prev]||{}):{};
    var arr=[];
    Object.keys(zt).forEach(function(code){
      var v=zt[code],name=v[0],time=v[1],boards=v[3],th=v[4];
      var theme=ta[code]||th||'';
      if(!hot[theme])return;
      arr.push({key:ANCHOR+'|'+code,dt:ANCHOR,code:code,name:name,time:time,m:mins(time),kind:'zt',theme:theme,
        boards:+boards||1,attempt:+boards||1,shape:shapeOf(code),close:null,
        nd:ND[code]&&ND[code][ANCHOR]?ND[code][ANCHOR]:null,intra:(IN[code]&&IN[code][ANCHOR])||null});
    });
    Object.keys(zb).forEach(function(code){
      var v=zb[code],name=v[0],time=v[1],close=v[2];
      var theme=ta[code]||D.stockTheme[code]||'';
      if(!hot[theme])return;
      var attempt=(prevZT[code]?(+prevZT[code][3]||1):0)+1;
      arr.push({key:ANCHOR+'|'+code,dt:ANCHOR,code:code,name:name,time:time,m:mins(time),kind:'zb',theme:theme,
        boards:0,attempt:attempt,shape:'',close:+close,
        nd:ND[code]&&ND[code][ANCHOR]?ND[code][ANCHOR]:null,intra:(IN[code]&&IN[code][ANCHOR])||null});
    });
    arr.forEach(function(s){
      s.isTop=s.kind==='zt'&&s.boards>=(maxBByTheme[s.theme]||0);
      s.earn=s.kind==='zt'&&s.boards>=2&&s.shape!=='一字';
      s.isAnchor=true;
      s.note=s.kind==='zt'?boardNote(s.code,s.dt,s.boards):'';
    });
    arr.sort(function(a,b){return a.m-b.m;});
    ROWS=arr;
    var tm={};
    ROWS.forEach(function(s){
      if(!tm[s.theme])tm[s.theme]={name:s.theme,all:0,zt:0,zb:0,lb:0,maxB:0,first:999};
      var o=tm[s.theme];o.all++;if(s.kind==='zt')o.zt++;else o.zb++;
      o.maxB=Math.max(o.maxB,s.boards);o.first=Math.min(o.first,s.m);
      if(s.boards>=2)o.lb++;
    });
    THEMES=Object.keys(tm).map(function(k){return tm[k];}).sort(function(a,b){return b.maxB-a.maxB||b.all-a.all;});
    THEMES.forEach(function(t){
      var cand=ROWS.filter(function(s){return s.theme===t.name&&s.kind==='zt'&&s.boards===t.maxB;});
      t.top=cand[0]||null;
    });
    ROWS.forEach(function(s){LABELS[s.key]=(s.kind==='zt'?s.attempt:s.attempt+'炸');});
  }
  /* N天M板备注：回溯最近10个交易日涨停记录，非纯连续涨停（含首板但近期有过涨停）标注 span+'天'+m+'板' */
  function boardNote(code,dt,boards){
    var hist=ZT_HIST[code];if(!hist)return '';
    var idx=FULL_DATES.indexOf(dt);if(idx<0)return '';
    var back=Math.min(10,idx),m=0,first=-1,run=0;
    for(var k=idx;k>=idx-back;k--){
      if(hist[FULL_DATES[k]]){m++;first=k;if(k===idx-run)run++;}
      else if(k===idx-run)break;
    }
    if(m<2)return '';
    var span=idx-first+1;
    if(span<=1||run>=span)return '';
    return span+'天'+m+'板';
  }
  var pickedRows=function(){return ROWS.filter(function(s){return state.picked.has(s.key);});};
  var active=function(){return state.theme!=='ALL'||state.picked.size>0;};
  function toggleStock(key){
    if(state.picked.has(key))state.picked.delete(key);else state.picked.add(key);
    renderPanel();
  }
  function chartSub(){
    if(!ANCHOR)return '等待情绪分时同步…';
    return '锚定 '+fmtDate(ANCHOR)+'（与上方情绪分时锚点同步）';
  }

  /* ============ 次日开收三级兜底 ============ */
  function ndOf(s){
    var a=(DB.nextDay[s.code]&&DB.nextDay[s.code][s.dt])
       ||(window.ATTACK_NEXTDAY&&window.ATTACK_NEXTDAY[s.code]&&window.ATTACK_NEXTDAY[s.code][s.dt])
       ||(LIVE_ND[s.code]&&LIVE_ND[s.code][s.dt]);
    return a&&a.length>=2?a:null;
  }
  function fetchOneND(code,cb){
    var sym=(code[0]==='6'?'sh':(code[0]==='0'||code[0]==='3'||code[0]==='1'?'sz':'bj'))+code;
    var vn='__atkND_'+(++ndSeq),sc=document.createElement('script'),done=false;
    var finish=function(ok){
      if(done)return;done=true;
      try{sc.parentNode.removeChild(sc);}catch(e){}
      var arr=ok?window[vn]:null;
      try{delete window[vn];}catch(e){}
      cb(arr);
    };
    window[vn]=null;
    sc.src='https://quotes.sina.cn/cn/api/jsonp_v2.php/var%20'+vn+'=/CN_MarketDataService.getKLineData?symbol='+sym+'&scale=240&ma=no&datalen=400';
    sc.onload=function(){finish(true);};
    sc.onerror=function(){finish(false);};
    document.head.appendChild(sc);
    setTimeout(function(){finish(false);},9000);
  }
  function pumpND(){
    while(ndRunning<5&&ndQueue.length){
      var code=ndQueue.shift();ndRunning++;
      fetchOneND(code,function(arr){
        ndRunning--;
        if(arr&&arr.length){
          var by={};
          arr.forEach(function(x){var d=String(x.day||'').replace(/-/g,'');if(d.length===8)by[d]=[+x.open,+x.close];});
          var ds=Object.keys(by).sort();
          if(!LIVE_ND[code])LIVE_ND[code]={};
          for(var i=0;i<ds.length-1;i++){
            var c0=by[ds[i]][1];if(!(c0>0))continue;
            var op=(by[ds[i+1]][0]-c0)/c0*100,cl=(by[ds[i+1]][1]-c0)/c0*100;
            if(isFinite(op)&&isFinite(cl)&&Math.abs(op)<30&&Math.abs(cl)<30)
              LIVE_ND[code][ds[i]]=[+op.toFixed(2),+cl.toFixed(2)];
          }
          if($('atkTbody'))renderTable();
        }
        pumpND();
      });
    }
  }
  function scheduleND(){
    if(!DB||!ANCHOR)return;
    ROWS.forEach(function(s){
      if(ndOf(s)||ndKnown[s.code])return;
      ndKnown[s.code]=1;ndQueue.push(s.code);
    });
    pumpND();
  }

  /* 每个分时图下面的锚定日期选择器（可反向设置上方情绪分时的锚定日期） */
  function anchorSelSvg(y,label,mode){
    var all=window.FearUI&&window.FearUI.getDays?window.FearUI.getDays():FULL_DATES;
    var idx=all.indexOf(ANCHOR),opts=all.map(function(d,i){
      return '<option value="'+i+'"'+(d===ANCHOR?' selected':'')+'>'+fmtDate(d)+'</option>';
    }).join('');
    var ml=(window.FearUI&&window.FearUI.geom&&window.FearUI.geom.ml)||60;
    var fs=mode==='mobile'?13:11,w=mode==='mobile'?146:126;
    return '<foreignObject x="'+(ml+6)+'" y="'+y+'" width="270" height="28">'+
      '<div xmlns="http://www.w3.org/1999/xhtml" style="display:flex;align-items:center;gap:6px;font:'+fs+'px/1.3 sans-serif;color:#f0b90b">'+
      '<span style="white-space:nowrap;font-weight:700">'+label+'</span>'+
      '<select class="atk-anchor-sel" style="background:#0e131d;color:#e6ecf5;border:1px solid rgba(240,185,11,.5);border-radius:4px;padding:1px 4px;font-size:'+fs+'px;width:'+w+'px">'+opts+'</select>'+
      '</div></foreignObject>';
  }

  /* ============ 叠加层：直接画进原 #fearChart SVG ============ */
  function stockLim(code,name){
    if(/ST/i.test(name||''))return 5;
    if(/^(300|301|688|689)/.test(code))return 20;
    if(/^(8|4|92)/.test(code))return 30;
    return 10;
  }
  function drawOverlay(geom){
    var svg=$('fearChart');if(!svg||!geom||!DB||!geom.days||!geom.days.length)return;
    var old=svg.querySelector('#atkOverlay');if(old)old.parentNode.removeChild(old);
    var MOBILE=geom.mode==='mobile';
    var W=geom.W,H=geom.H,ml=geom.ml,mr=geom.mr,mt=geom.mt,ih=geom.ih;
    var x=geom.x,NS=geom.NS,days=geom.days,n=geom.n,dayW=geom.dayW,gap=geom.gap;
    var spanW=n*dayW+(n-1)*gap;
    var anchorK=geom.anchorK>=0?geom.anchorK:days.indexOf(ANCHOR);
    var g='<g id="atkOverlay">';
    /* 即使未激活，也在情绪分时图下方提供锚定日期选择器（随时可切换上方锚点） */
    g+=anchorSelSvg(H+4,'锚定日期',geom.mode);
    if(!active()||!ROWS.length){
      svg.setAttribute('viewBox','0 0 '+W+' '+(H+30));
      g+='</g>';svg.insertAdjacentHTML('beforeend',g);
      bindSvg(svg);
      return;
    }
    var slotOf=function(m){return (m-5)/5;};
    /* 攻击点只落在锚定日对应那一栏（3/5日即中位） */
    var rowH=ih/Math.max(THEMES.length,1);
    var yOf=function(i){return mt+i*rowH+rowH/2;};
    THEMES.forEach(function(t,i){
      var sel=state.theme===t.name;
      if(sel)g+='<rect x="'+(ml+anchorK*(dayW+gap))+'" y="'+(mt+i*rowH)+'" width="'+dayW+'" height="'+rowH+'" fill="rgba(240,185,11,.075)"/>';
      else if(i%2===0)g+='<rect x="'+(ml+anchorK*(dayW+gap))+'" y="'+(mt+i*rowH)+'" width="'+dayW+'" height="'+rowH+'" fill="#ffffff" opacity="0.022"/>';
      g+='<line x1="'+(ml+anchorK*(dayW+gap))+'" y1="'+(mt+(i+1)*rowH)+'" x2="'+(ml+anchorK*(dayW+gap)+dayW)+'" y2="'+(mt+(i+1)*rowH)+'" stroke="#1b2331" opacity=".7"/>';
    });
    var used={},labelCand=[],ptsSvg=[];
    ROWS.forEach(function(s,ri){
      var ti=THEMES.findIndex(function(t){return t.name===s.theme;});
      var ss=slotOf(s.m);if(ss<0||ss>NS-1||ti<0)return;
      var xx=x(anchorK,ss);
      var dim=state.theme!=='ALL'&&state.theme!==s.theme;
      var key=anchorK+'|'+ti+'|'+s.m;used[key]=(used[key]||0)+1;
      var c=used[key]-1,yy=yOf(ti)+((c%2===0?1:-1)*Math.ceil(c/2)*Math.min(10,rowH*0.28));
      var rr=s.attempt>=3?7:s.attempt>=2?6:5,op=dim?.14:1;
      var el=s.kind==='zt'
        ?'<circle cx="'+xx.toFixed(1)+'" cy="'+yy.toFixed(1)+'" r="'+rr+'" fill="'+C.up+'" stroke="#fff" stroke-width="1" opacity="'+op+'"/>'
        :'<circle cx="'+xx.toFixed(1)+'" cy="'+yy.toFixed(1)+'" r="'+rr+'" fill="'+C.bg+'" stroke="'+C.down+'" stroke-width="2" opacity="'+op+'"/>';
      ptsSvg.push('<g class="pt" data-row="'+ri+'" style="cursor:pointer">'+
        (s.earn&&!dim?'<circle cx="'+xx.toFixed(1)+'" cy="'+yy.toFixed(1)+'" r="'+(rr+3)+'" fill="rgba(240,185,11,.24)" stroke="rgba(240,185,11,.75)" stroke-width="1" opacity=".9"/>':'')+
        (s.isTop&&!dim?'<circle cx="'+xx.toFixed(1)+'" cy="'+yy.toFixed(1)+'" r="'+(rr+6)+'" fill="none" stroke="'+C.gold+'" stroke-width="1.4" opacity=".9"/>':'')+
        (state.picked.has(s.key)?'<circle cx="'+xx.toFixed(1)+'" cy="'+yy.toFixed(1)+'" r="'+(rr+9)+'" fill="none" stroke="'+C.cyan+'" stroke-width="2"/>':'')+
        el+'</g>');
      if(state.labels&&!dim){
        var txt=s.name+' '+LABELS[s.key]+(s.shape?' '+s.shape:'')+(s.note?'·'+s.note:'');
        var fs=(s.isTop?10:8.8)*(MOBILE?1.25:1);
        labelCand.push({lx:xx+rr+3,lw:txt.length*fs*0.94+5,yy:yy,txt:txt,fs:fs,s:s,row:ri,k:anchorK});
      }
    });
    /* 标签布局：严格限定锚定日，按邻近 x 归簇，簇内 x 对齐逐行竖排 + 全局矩形碰撞检测 */
    var placed=[],labelSvg=[],LH=MOBILE?15:12,gapX=4;
    labelCand.sort(function(a,b){return a.lx-b.lx||a.yy-b.yy;});
    var clusters=[];
    labelCand.forEach(function(o){
      var c=clusters[clusters.length-1];
      if(c&&o.lx-c.lastLx<=(MOBILE?44:56)){c.items.push(o);c.lastLx=o.lx;}
      else clusters.push({items:[o],lastLx:o.lx});
    });
    var dayL=ml+anchorK*(dayW+gap),dayR=dayL+dayW;
    clusters.forEach(function(cl){
      var minLx=Math.min.apply(null,cl.items.map(function(o){return o.lx;}));
      cl.items.sort(function(a,b){return a.yy-b.yy||((b.s.isTop||b.s.earn?1:0)-(a.s.isTop||a.s.earn?1:0));});
      cl.items.forEach(function(o){
        var w=o.lw+4;
        var baseX=Math.max(dayL+2,Math.min(minLx,dayR-w-2));
        var hits=function(y){
          return placed.some(function(p){
            return !(baseX+w+gapX<p.x||p.x+p.w+gapX<baseX||y+LH+2<p.y||p.y+p.h+2<y);
          });
        };
        var y=null,steps=[0];
        for(var k=1;k<=45;k++)steps.push(k*LH,-k*LH);
        for(var si=0;si<steps.length;si++){
          var yy=o.yy-9+steps[si];
          if(yy<mt+3||yy+LH>mt+ih-3)continue;
          if(!hits(yy)){y=yy;break;}
        }
        if(y==null)return;
        placed.push({x:baseX,y:y,w:w,h:LH});
        var lcol=o.s.isTop||o.s.earn?C.gold:(o.s.kind==='zt'?'#ffd7dd':'#a7e3da');
        labelSvg.push('<rect class="pt" data-row="'+o.row+'" x="'+(baseX-2)+'" y="'+y+'" width="'+(w+2)+'" height="'+(LH)+'" rx="2" '+
          (o.s.earn?'fill="rgba(240,185,11,.24)" stroke="rgba(240,185,11,.65)" stroke-width=".7"':'fill="#0e131d" opacity=".82"')+' style="cursor:pointer"/>');
        labelSvg.push('<text class="pt" data-row="'+o.row+'" x="'+baseX+'" y="'+(y+LH*0.75)+'" font-size="'+o.fs+'" font-weight="'+((o.s.isTop||o.s.earn)?'700':'400')+'" fill="'+lcol+'" style="cursor:pointer">'+esc(o.txt)+'</text>');
      });
    });
    g+=ptsSvg.join('')+labelSvg.join('');

    /* ============ 唯一一张个股分时副图：情绪分时 N 日 → 逐一对应 N 日 ============ */
    var pk=pickedRows(),codeColor={};
    pk.forEach(function(s){if(!(s.code in codeColor))codeColor[s.code]=PAL[Object.keys(codeColor).length%PAL.length];});
    function trackLimit(list){
      var base=10,maxAbs=0;
      list.forEach(function(s){
        base=Math.max(base,stockLim(s.code,s.name));
        days.forEach(function(d){
          var arr=DB.intraday[s.code]&&DB.intraday[s.code][d];
          if(arr)arr.forEach(function(v){if(v!=null&&isFinite(v))maxAbs=Math.max(maxAbs,Math.abs(v));});
        });
      });
      return Math.ceil(Math.max(base,Math.ceil(maxAbs/2.5)*2.5)/2.5)*2.5;
    }
    var lim=trackLimit(pk);
    var trackH=MOBILE?260:180,footH=32,anchorRow=30,tGap=12;
    var yTrack=H+anchorRow+tGap;
    var totalH=yTrack+trackH+footH+8;
    svg.setAttribute('viewBox','0 0 '+W+' '+totalH);

    /* 副图总标题 + 已选个股彩色名称清单 */
    var titleFs=MOBILE?14:11;
    var tx0=ml+6,title='个股分时（勾选/点击同图叠加）';
    var out='<text x="'+tx0+'" y="'+(yTrack-6)+'" font-size="'+titleFs+'" font-weight="700" fill="'+C.txt+'">'+title+'</text>';
    var cx=tx0+title.length*titleFs*0.95+16;
    pk.slice(0,8).forEach(function(st){
      var nm=st.name+' '+LABELS[st.key]+(st.shape?' '+st.shape:'');
      var w=nm.length*(MOBILE?9:7.4)+18,clr=codeColor[st.code];
      if(cx+w>ml+spanW-4)return;
      out+='<circle cx="'+cx+'" cy="'+(yTrack-10)+'" r="3.5" fill="'+clr+'"/>'+
           '<text x="'+(cx+7)+'" y="'+(yTrack-6)+'" font-size="'+(MOBILE?12:10)+'" font-weight="700" fill="'+clr+'">'+esc(nm)+'</text>';
      cx+=w+10;
    });
    if(pk.length>8)out+='<text x="'+(cx+4)+'" y="'+(yTrack-6)+'" font-size="'+(MOBILE?12:10)+'" fill="'+C.dim2+'">等 '+pk.length+' 只</text>';
    g+=out;

    var lbls=geom.labels||days.map(function(d){return d===ANCHOR?'锚定日':fmtDate(d);});
    var fsXml=MOBILE?11:9.5,fsTick=MOBILE?11:9,dayFs=MOBILE?15:11.5;
    var tickIdx=[];
    for(var ti2=0;ti2<NS;ti2+=12)tickIdx.push(ti2);
    if(tickIdx[tickIdx.length-1]!==NS-1)tickIdx.push(NS-1);
    var narrow=dayW<170,plotTop0=yTrack+(narrow?36:26),plotBot0=yTrack+trackH-22;
    for(var k2=0;k2<n;k2++){
      var dk=days[k2],isAnc=(k2===anchorK);
      var bx=ml+k2*(dayW+gap);
      var yTop=yTrack;
      var plotTop=plotTop0,plotBot=plotBot0,plotH=plotBot-plotTop;
      var tx=function(i){return bx+(i/(NS-1))*dayW;};
      var yPf=function(v){return plotBot-((v+lim)/(2*lim))*plotH;};
      var po='<rect x="'+bx+'" y="'+yTop+'" width="'+dayW+'" height="'+trackH+'" fill="#0e131d" stroke="'+
        (isAnc?'rgba(240,185,11,.75)':'#1d2635')+'" stroke-width="'+(isAnc?'1.4':'1')+'"/>';
      var hcol=isAnc?C.gold:'#9fe8f2';
      if(narrow){
        po+='<text x="'+(bx+dayW/2)+'" y="'+(yTop+14)+'" text-anchor="middle" font-size="'+Math.max(10,dayFs*0.78)+'" font-weight="800" fill="'+hcol+'">'+(isAnc?'★ ':'')+esc(lbls[k2])+'</text>';
        po+='<text x="'+(bx+dayW/2)+'" y="'+(yTop+27)+'" text-anchor="middle" font-size="'+Math.max(9.5,dayFs*0.72)+'" font-weight="800" fill="'+hcol+'">'+fmtDate(dk)+'</text>';
      }else{
        po+='<text x="'+(bx+dayW/2)+'" y="'+(yTop+17)+'" text-anchor="middle" font-size="'+Math.min(dayFs,dayW/8.2).toFixed(1)+'" font-weight="800" fill="'+hcol+'">'+(isAnc?'★ ':'')+esc(lbls[k2])+'　'+fmtDate(dk)+'</text>';
      }
      var localTicks=narrow?[0,24,47]:(dayW<260?[0,12,24,36,47]:tickIdx);
      localTicks.forEach(function(si,ti3){
        var xx=tx(si);
        po+='<line x1="'+xx.toFixed(1)+'" y1="'+plotTop+'" x2="'+xx.toFixed(1)+'" y2="'+plotBot+'" stroke="#1b2432"/>';
        if((ti3===0&&k2>0)||(ti3===localTicks.length-1&&k2<n-1))return;
        po+='<text x="'+xx.toFixed(1)+'" y="'+(yTop+trackH-5)+'" text-anchor="middle" font-size="'+(narrow?9:fsTick)+'" fill="'+C.dim2+'">'+(geom.SLOTS[si]||'')+'</text>';
      });
      /* 主板 ±10% 上下限（创业板/科创板 ±20%、北交所 ±30%、ST ±5%），特殊超限动态扩展；每 2.5% 一道副横线 */
      for(var v=-lim;v<=lim+0.001;v+=2.5){
        var yy=yPf(v),isZero=Math.abs(v)<0.001,isEdge=Math.abs(Math.abs(v)-lim)<0.001;
        po+='<line x1="'+bx+'" y1="'+yy.toFixed(1)+'" x2="'+(bx+dayW)+'" y2="'+yy.toFixed(1)+'" stroke="'+
          (isZero?C.gold:(isEdge?(v>0?'#7a2a34':'#1e5a48'):'#1b2432'))+'" stroke-width="'+(isZero?1.3:0.8)+'"'+
          (isZero?' stroke-dasharray="5 4"':'')+' opacity="'+(isZero?'.9':'.8')+'"/>';
      }
      var hasCurve=false;
      pk.forEach(function(s){
        var color=codeColor[s.code],arr=DB.intraday[s.code]&&DB.intraday[s.code][dk];
        if(!arr||!arr.length)return;
        var pts=[],pen=false;
        arr.forEach(function(val,i){
          if(val==null||!isFinite(val)){pen=false;return;}
          pts.push((pen?'L':'M')+tx(Math.min(NS-1,i)).toFixed(1)+' '+yPf(val).toFixed(1));pen=true;
        });
        if(pts.length){po+='<path d="'+pts.join(' ')+'" fill="none" stroke="'+color+'" stroke-width="'+(MOBILE?2.2:1.9)+'" opacity=".95"/>';hasCurve=true;}
        if(isAnc&&s.intra&&s.intra.length){
          var ai=Math.max(0,Math.min(s.intra.length-1,Math.floor(slotOf(s.m))));
          if(s.intra[ai]!=null)po+='<circle cx="'+tx(Math.min(NS-1,Math.max(0,slotOf(s.m)))).toFixed(1)+'" cy="'+yPf(s.intra[ai]).toFixed(1)+'" r="4.5" fill="'+color+'" stroke="#fff" stroke-width="1"/>';
        }
      });
      if(!hasCurve)po+='<text x="'+(bx+dayW/2)+'" y="'+((plotTop+plotBot)/2+4)+'" text-anchor="middle" font-size="'+fsXml+'" fill="'+C.dim2+'">该日无分时数据</text>';
      /* 曲线末端标注个股名称（按 y 竖排避让） */
      var tags=[];
      pk.forEach(function(s){
        var arr=DB.intraday[s.code]&&DB.intraday[s.code][dk];
        var val=arr&&lastValid(arr);
        if(val!=null)tags.push({y:yPf(val),name:s.name,color:codeColor[s.code]});
      });
      tags.sort(function(a,b){return a.y-b.y;});
      var lastY=-999,ax=bx+dayW-6,tagW=MOBILE?78:70;
      tags.forEach(function(t){
        var yy=Math.max(plotTop+10,Math.min(plotBot-2,Math.max(t.y,lastY+(MOBILE?14:12))));
        lastY=yy;
        po+='<rect x="'+(ax-tagW)+'" y="'+(yy-9)+'" width="'+tagW+'" height="12" rx="2" fill="#0e131d" opacity=".86"/>';
        po+='<text x="'+(ax-4)+'" y="'+yy+'" text-anchor="end" font-size="'+fsXml+'" font-weight="700" fill="'+t.color+'">'+esc(t.name)+'</text>';
      });
      g+=po;
    }
    /* 每 2.5% 刻度统一标在最右侧，避免与相邻日面板重叠 */
    var yPfAll=function(v){return plotBot0-((v+lim)/(2*lim))*(plotBot0-plotTop0);};
    for(var vv=-lim;vv<=lim+0.001;vv+=2.5){
      var vy=yPfAll(vv),z0=Math.abs(vv)<0.001;
      g+='<text x="'+(ml+spanW+6)+'" y="'+(vy+3).toFixed(1)+'" font-size="'+fsTick+'" fill="'+(z0?C.gold:(vv>0?C.up:C.down))+'">'+
        (z0?'0%':(vv>0?'+':'')+(+vv.toFixed(1))+'%')+'</text>';
    }
    g+=anchorSelSvg(yTrack+trackH+3,'锚定日期',geom.mode);
    g+='<text x="'+(ml+(MOBILE?240:300))+'" y="'+(yTrack+trackH+15)+'" font-size="'+fsXml+'" fill="'+C.dim2+'">'+
      '情绪分时 '+n+' 日 ⇔ 个股分时 '+n+' 日逐一对应'+(n%2===1&&anchorK===Math.floor(n/2)?'（中位＝锚定日）':'（★＝锚定日）')+' · 涨跌停 ±'+lim+'%（每 2.5% 一道横线）</text>';
    g+='</g>';
    svg.insertAdjacentHTML('beforeend',g);
    bindSvg(svg);
  }
  function bindSvg(svg){
    /* 仅绑定点击切换分时与锚定日期选择，不绑定任何悬浮提示 */
    Array.from(svg.querySelectorAll('#atkOverlay .pt')).forEach(function(el){
      var s=ROWS[+el.dataset.row];if(!s)return;
      el.addEventListener('click',function(){toggleStock(s.key);});
    });
    Array.from(svg.querySelectorAll('#atkOverlay .atk-anchor-sel')).forEach(function(sel){
      sel.addEventListener('change',function(){
        if(window.FearUI&&window.FearUI.setAnchor)window.FearUI.setAnchor(+sel.value);
      });
    });
  }

  function renderThemes(){
    var sub=$('atkThemesSub');if(sub)sub.textContent='（仅 '+fmtDate(ANCHOR)+' 板块内有连板的题材 · 点击聚焦进攻情况）';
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
    list.sort(function(a,b){return state.sort==='time'?(a.m-b.m):(b.attempt-a.attempt)||(a.m-b.m);});
    $('atkTbody').innerHTML=list.map(function(s){
      var nd=ndOf(s);
      var ndo=nd?'<span class="'+col(nd[0])+'">'+pct(nd[0])+'</span>':'<span class="dim">待次日</span>';
      var ndc=nd?'<span class="'+col(nd[1])+'">'+pct(nd[1])+'</span>':'<span class="dim">待次日</span>';
      return '<tr'+(s.earn?' class="earn"':'')+'><td><input type="checkbox" data-key="'+esc(s.key)+'" '+(state.picked.has(s.key)?'checked':'')+'></td>'+
        '<td class="dim">'+fmtDate(s.dt)+'</td><td class="dim">'+s.code+'</td>'+
        '<td'+(s.isTop?' class="y"':'')+'><b class="atk-name" data-key="'+esc(s.key)+'" style="cursor:pointer'+(s.isTop?';font-size:13px':'')+'" title="点击叠加/取消该股分时">'+esc(s.name)+'</b>'+
        (s.earn?'<span class="earn-tag" title="赚钱效应股：≥2板非一字涨停">赚</span>':'')+'</td>'+
        '<td>'+(s.shape?'<b style="color:'+(SHAPE_COL[s.shape]||C.txt)+'">'+esc(s.shape)+'</b>':'<span class="dim">—</span>')+'</td>'+
        '<td>'+esc(s.theme)+'</td><td>'+s.time+'</td>'+
        '<td><span class="tag '+(s.kind==='zt'?'zt':'zb')+'">'+(s.kind==='zt'?'涨停':'炸板')+'</span></td>'+
        '<td class="y"><b'+(s.isTop?' style="font-size:13px"':'')+'>'+esc(LABELS[s.key])+(s.isTop?' ★':'')+'</b>'+
        (s.note?'<span class="nb-note" title="非连续涨停备注">'+esc(s.note)+'</span>':'')+'</td>'+
        '<td class="'+(s.kind==='zt'?'r':col(s.close))+'">'+(s.kind==='zt'?'涨停':pct(s.close))+'</td>'+
        '<td>'+ndo+'</td><td>'+ndc+'</td></tr>';
    }).join('');
    Array.from($('atkTbody').querySelectorAll('input[type=checkbox]')).forEach(function(cb){
      cb.addEventListener('change',function(){
        if(cb.checked)state.picked.add(cb.dataset.key);else state.picked.delete(cb.dataset.key);
        renderPanel();
      });
    });
    Array.from($('atkTbody').querySelectorAll('.atk-name')).forEach(function(el){
      el.addEventListener('click',function(){toggleStock(el.dataset.key);});
    });
    $('atkTblSub').textContent='仅 '+fmtDate(ANCHOR)+' · 当前显示 '+list.length+' 只'+(state.theme!=='ALL'?' · '+state.theme:'');
    scheduleND();
  }
  function renderPanel(){
    var zt=ROWS.filter(function(s){return s.kind==='zt';}).length,zb=ROWS.length-zt,lb=ROWS.filter(function(s){return s.boards>=2;}).length;
    $('atkChartSub').textContent='· '+chartSub();
    var sync=$('atkSync');
    if(sync)sync.textContent='锚定 '+fmtDate(ANCHOR)+' · 显示 '+state.days+'日（日期逐一对应）';
    $('atkKpi').innerHTML='<span>冲击涨停 <b class="r">'+ROWS.length+'</b></span>'+
      '<span>封住 <b>'+zt+'</b></span><span>炸板 <b class="g">'+zb+'</b></span>'+
      '<span>炸板率 <b class="y">'+(ROWS.length?(zb/ROWS.length*100).toFixed(1):0)+'%</b></span>'+
      '<span>连板股 <b class="y">'+lb+'</b></span><span>有连板题材 <b>'+THEMES.length+'</b></span>';
    var show=active();
    $('atkFocus').style.display=show?'':'none';
    $('atkEmpty').style.display=show?'none':'';
    renderThemes();renderTable();
    drawOverlay(window.FearUI&&window.FearUI.geom);
    var pk=pickedRows(),codeColor={};
    pk.forEach(function(s){if(!(s.code in codeColor))codeColor[s.code]=PAL[Object.keys(codeColor).length%PAL.length];});
    var legend=pk.length?'<span class="chip">'+pk.map(function(s){return '<i style="background:'+codeColor[s.code]+'"></i>'+esc(s.name)+' '+esc(LABELS[s.key])+(s.shape?' '+esc(s.shape):'')+(s.note?'·'+esc(s.note):'');}).join('</span> <span class="chip">')+'</span> ':'';
    $('atkSelbar').innerHTML=legend||'<span class="dim">勾选明细表或点击个股名称，均在同一张个股分时副图叠加显示</span>';
  }
  /* fear_ui.js 每次重绘原情绪分时图后回调，保证叠加层坐标/锚点/模式完全同步 */
  function onFearDraw(geom){
    if(!DB||!geom||!geom.days||!geom.days.length)return;
    var newAnchor=geom.anchor||geom.days[geom.days.length-1];
    /* 切换锚定日期：清空上一日的题材聚焦与勾选，避免旧口径残留 */
    if(newAnchor!==state.end){state.theme='ALL';state.picked.clear();}
    state.end=newAnchor;
    state.days=geom.n;state.th=geom.curTh;
    buildRows(state.end);
    Array.from(document.querySelectorAll('.fearth .nday')).forEach(function(b){b.classList.toggle('on',+b.dataset.n===geom.n);});
    renderPanel();
  }
  function bind(){
    $('atkLabel').onclick=function(){state.labels=!state.labels;$('atkLabel').classList.toggle('on',state.labels);drawOverlay(window.FearUI&&window.FearUI.geom);};
    $('atkAll').onclick=function(){state.theme='ALL';renderPanel();};
    $('atkClear').onclick=function(){state.picked.clear();renderPanel();};
    /* 勾选连板：仅当前所选题材内的连板梯队（≥2板涨停），非当天全部个股 */
    $('atkTop').onclick=function(){
      var pool=ROWS.filter(function(s){return state.theme==='ALL'||s.theme===state.theme;});
      state.picked=new Set(pool.filter(function(s){return s.kind==='zt'&&s.boards>=2;}).map(function(s){return s.key;}));
      renderPanel();
    };
    /* 勾选赚钱效应股：仅当前所选题材内的 ≥2 板非一字涨停 */
    $('atkEarn').onclick=function(){
      var pool=ROWS.filter(function(s){return state.theme==='ALL'||s.theme===state.theme;});
      state.picked=new Set(pool.filter(function(s){return s.earn;}).map(function(s){return s.key;}));
      renderPanel();
    };
    $('atkSortTime').onclick=function(){state.sort='time';$('atkSortTime').classList.add('on');$('atkSortBoard').classList.remove('on');renderTable();};
    $('atkSortBoard').onclick=function(){state.sort='board';$('atkSortBoard').classList.add('on');$('atkSortTime').classList.remove('on');renderTable();};
  }
  function init(){
    var host=$('attackPanel');if(!host)return;
    var D=window.REVIEW;
    var F=window.FEAR,ND=window.NEXTDAY,IN=window.ATTACK_INTRA;
    if(!D||!F||!ND||!IN){setTimeout(init,300);return;}
    var dates=D.dates.slice(-7);
    FULL_DATES=D.dates.slice();
    ZT_HIST={};
    FULL_DATES.forEach(function(d){
      var zt=D.dayZT[d]||{};
      Object.keys(zt).forEach(function(c){if(!ZT_HIST[c])ZT_HIST[c]={};ZT_HIST[c][d]=1;});
    });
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
      '    <span id="atkSync" class="dim" style="font-size:11px"></span>'+
      '    <button id="atkLabel" class="on">名称标记</button><button id="atkAll">全部题材</button>'+
      '   </div>'+
      '  </div>'+
      '  <div class="kpi" id="atkKpi"></div>'+
      '  <div id="atkEmpty" class="note" style="padding:10px 4px">默认展示原情绪分时图；选择下方题材、勾选明细表个股或点击个股名称后，涨停个股资金攻击点直接叠加在上方情绪分时图上，并在同一张个股分时副图按情绪分时日数逐一对应展示个股分时。</div>'+
      '  <div id="atkFocus">'+
      '   <div class="legend" style="margin-bottom:6px">'+
      '    <span><i class="dot zt"></i>涨停</span><span><i class="dot zb"></i>炸板</span>'+
      '    <span><i class="line"></i>跌超阈值家数（左轴，原情绪分时）</span><span><i class="line2"></i>昨涨停均涨%（右轴，0上红/0下绿）</span>'+
      '    <span><i class="hl"></i>高亮=赚钱效应股（≥2板非一字）</span>'+
      '    <span style="color:var(--gold);font-weight:700">金色加粗=板块最高连板</span>'+
      '    <span>名称后：板数 + 涨停形态 / N炸=冲击N板炸板 · 非连续涨停备注 N天M板</span>'+
      '   </div>'+
      '   <div class="selbar" id="atkSelbar" style="margin-bottom:6px"></div>'+
      '  </div>'+
      ' </div>'+
      ' <div class="card atk-card">'+
      '  <div class="card-h"><h2>题材列表 <span id="atkThemesSub" style="font-weight:400;color:var(--dim);font-size:12px"></span></h2></div>'+
      '  <div class="theme-grid" id="atkThemes"></div>'+
      ' </div>'+
      ' <div class="card atk-card">'+
      '  <div class="card-h"><h2>个股明细 <span id="atkTblSub" style="font-weight:400;color:var(--dim);font-size:12px"></span></h2>'+
      '   <div class="ctrls">'+
      '    <button id="atkTop" title="仅勾选当前所选题材内的连板梯队（≥2板涨停）">勾选连板</button><button id="atkEarn" title="仅勾选当前所选题材内的赚钱效应梯队">勾选赚钱效应股</button><button id="atkClear">清空勾选</button>'+
      '    <button id="atkSortTime" class="on">按进攻时间</button><button id="atkSortBoard">按板数</button>'+
      '   </div>'+
      '  </div>'+
      '  <div class="scroll"><table><thead><tr>'+
      '   <th style="width:28px">图</th><th>日期</th><th>代码</th><th>名称</th><th>涨停形态</th><th>题材</th><th>进攻时间</th><th>结果</th><th>标记/备注</th>'+
      '   <th>当日收盘</th><th>次日开盘</th><th>次日收盘</th>'+
      '  </tr></thead><tbody id="atkTbody"></tbody></table></div>'+
      ' </div>'+
      '</div>';
    bind();
    if(window.FearUI){
      window.FearUI.onDraw=onFearDraw;
      if(window.FearUI.geom)onFearDraw(window.FearUI.geom);else renderPanel();
    }else renderPanel();
  }
  window.AttackUI={init:init,render:renderPanel,onFearDraw:onFearDraw};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);
  else setTimeout(init,500);
})();
