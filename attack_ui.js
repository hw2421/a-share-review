/* 资金攻击图（v269）：涨停个股攻击点直接叠加在原「情绪分时图」(#fearChart) 上，不另起主图。
   坐标系完全复用 fear_ui.js 暴露的 window.FearUI.geom（日期窗口/阈值/双轴/安全线均与原图一致）；
   分时轨道日期与情绪分时锚点严格同步、不单独设置；个股分时默认 ±10%（特殊板动态调整），每 2.5% 一道副横线；
   标签按日+时间邻近竖排避让，不跨日串位、不对任何攻击点显示悬浮提示框。 */
(function(){
  var C={bg:'#0d1320',up:'#f5455c',down:'#2ebd85',gold:'#f0b90b',blue:'#3d8bff',purple:'#a78bfa',cyan:'#22d3ee',dim2:'#6b7a92',dim:'#8b97ab',txt:'#e6ecf5'};
  var PAL=['#3d8bff','#f0b90b','#a78bfa','#22d3ee','#fb923c','#f472b6','#4ade80','#facc15','#818cf8','#2dd4bf'];
  var SHAPE_COL={'一字':'#f0b90b','赚钱':'#f5455c','长腿':'#fb923c','普通':'#3d8bff','低开':'#2ebd85','地天':'#a78bfa'};
  var $=function(id){return document.getElementById(id);};
  var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
  var fmtDate=function(d){return d&&String(d).length>=8?String(d).slice(0,4)+'-'+String(d).slice(4,6)+'-'+String(d).slice(6):'—';};
  var pct=function(v){return v==null||v===''?'—':(Number(v)>0?'+':'')+Number(v).toFixed(2)+'%';};
  var col=function(v){return v==null||v===''?'dim':(Number(v)>0?'r':Number(v)<0?'g':'dim');};
  /* 交易时间 → 0..240 分钟（剔除午休），与 fear_data.js 的 48 个 5 分钟槽位精确对齐 */
  var mins=function(t){if(!t)return 0;var a=t.split(':').map(Number),v=a[0]*60+a[1];if(v>=780)v-=90;return Math.max(0,Math.min(240,v-570));};
  var fmtMin=function(v){var m=v<=120?(570+v):(780+(v-120));return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');};
  var lastValid=function(arr){for(var i=arr.length-1;i>=0;i--)if(arr[i]!=null&&isFinite(arr[i]))return arr[i];return null;};

  var state={end:'',days:1,th:'5',theme:'ALL',labels:true,sort:'time',picked:new Set(),clicked:null};
  var ROWS=[],DAYMAP={},THEMES=[],DAYKEYS=[],LABELS={},DB=null,ZT_HIST={},FULL_DATES=[];
  var LIVE_ND=window.ATTACK_ND_LIVE=window.ATTACK_ND_LIVE||{};
  var ndQueue=[],ndKnown={},ndRunning=0,ndSeq=0;

  /* 彻底移除攻击点悬浮提示框（保留旧节点时一并清理） */
  try{var oldTip=document.getElementById('atk-tip');if(oldTip)oldTip.remove();}catch(e){}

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
        s.note=s.kind==='zt'?boardNote(s.code,s.dt,s.boards):'';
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
  /* N天M板备注：回溯最近10个交易日涨停记录，非纯连续涨停（含首板但近期有过涨停）标注 span+'天'+m+'板' */
  function boardNote(code,dt,boards){
    var hist=ZT_HIST[code];if(!hist)return '';
    var idx=FULL_DATES.indexOf(dt);if(idx<0)return '';
    var back=Math.min(10,idx),m=0,first=-1,run=0;
    for(var k=idx;k>=idx-back;k--){
      if(hist[FULL_DATES[k]]){m++;first=k;if(k===idx-run)run++;}
      else if(k===idx-run)break; /* 连续板到此中断 */
    }
    if(m<2)return '';
    var span=idx-first+1;
    if(span<=1||run>=span)return ''; /* 纯连续涨停不备注；首板/断板后反包的非连续涨停备注 N天M板 */
    return span+'天'+m+'板';
  }
  var pickedRows=function(){return ROWS.filter(function(s){return state.picked.has(s.key);});};
  var clickedRow=function(){return state.clicked?ROWS.filter(function(s){return s.key===state.clicked;})[0]:null;};
  var active=function(){return state.theme!=='ALL'||!!state.clicked||state.picked.size>0;};
  function chartSub(){
    if(!DAYKEYS.length)return '等待情绪分时同步…';
    var span=DAYKEYS.length===1?fmtDate(DAYKEYS[0]):fmtDate(DAYKEYS[0])+' ~ '+fmtDate(DAYKEYS[DAYKEYS.length-1]);
    return span+'（'+DAYKEYS.length+'日 · 与情绪分时同步）';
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
    if(!DB)return;
    var last=DB.dates[DB.dates.length-1];
    ROWS.forEach(function(s){
      if(s.dt===last||ndOf(s)||ndKnown[s.code])return;
      ndKnown[s.code]=1;ndQueue.push(s.code);
    });
    pumpND();
  }

  /* ============ 叠加层：直接画进原 #fearChart SVG ============ */
  function stockLim(code,name){
    if(/ST/i.test(name||''))return 5;
    if(/^(300|301|688|689)/.test(code))return 20;
    if(/^(8|4|92)/.test(code))return 30;
    return 10;
  }
  function drawOverlay(geom){
    var svg=$('fearChart');if(!svg||!geom||!DB)return;
    var old=svg.querySelector('#atkOverlay');if(old)old.parentNode.removeChild(old);
    var W=geom.W,H=geom.H,ml=geom.ml,mr=geom.mr,mt=geom.mt,ih=geom.ih;
    var x=geom.x,NS=geom.NS,days=geom.days,n=geom.n,dayW=geom.dayW,gap=geom.gap;
    var spanW=n*dayW+(n-1)*gap;
    if(!active()||!ROWS.length){svg.setAttribute('viewBox','0 0 '+W+' '+H);return;}
    var slotOf=function(m){return (m-5)/5;};
    var xTime=function(dt,m){var k=days.indexOf(dt);if(k<0)return null;var s=slotOf(m);if(s<0||s>NS-1)return null;return x(k,s);};
    var trackH=196,footH=22,tGap=16,totalH=H+tGap+trackH+footH+tGap+trackH+footH+8;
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
    /* 攻击点与标签候选 */
    var used={},labelCand=[],ptsSvg=[];
    ROWS.forEach(function(s,ri){
      var ti=THEMES.findIndex(function(t){return t.name===s.theme;});
      var xx=xTime(s.dt,s.m);
      if(xx==null||ti<0)return;
      var k=days.indexOf(s.dt);
      var dim=state.theme!=='ALL'&&state.theme!==s.theme;
      var key=s.dt+'|'+ti+'|'+s.m;used[key]=(used[key]||0)+1;
      var c=used[key]-1,yy=yOf(ti)+((c%2===0?1:-1)*Math.ceil(c/2)*Math.min(10,rowH*0.28));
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
        var txt=s.name+' '+LABELS[s.key]+(s.shape?' '+s.shape:'')+(s.note?'·'+s.note:'');
        var fs=s.isTop?10:8.8;
        labelCand.push({lx:xx+rr+3,lw:txt.length*fs*0.94+5,yy:yy,txt:txt,fs:fs,s:s,row:ri,dt:s.dt,k:k});
      }
    });
    /* 标签布局：严格限定同一交易日，按邻近 x 归簇（用前一项 lx 而非累积右边界，杜绝跨日串簇），
       簇内 x 对齐逐行竖排 + 全局矩形碰撞检测，且限制在所属交易日内不越界 */
    var placed=[],labelSvg=[],LH=12,gapX=4;
    labelCand.sort(function(a,b){return a.k-b.k||a.lx-b.lx||a.yy-b.yy;});
    var clusters=[];
    labelCand.forEach(function(o){
      var c=clusters[clusters.length-1];
      if(c&&c.dt===o.dt&&o.lx-c.lastLx<=56){c.items.push(o);c.lastLx=o.lx;}
      else clusters.push({dt:o.dt,k:o.k,items:[o],lastLx:o.lx});
    });
    clusters.forEach(function(cl){
      var dayL=ml+cl.k*(dayW+gap),dayR=dayL+dayW;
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
        labelSvg.push('<rect class="pt" data-row="'+o.row+'" x="'+(baseX-2)+'" y="'+y+'" width="'+(w+2)+'" height="12" rx="2" '+
          (o.s.earn?'fill="rgba(240,185,11,.24)" stroke="rgba(240,185,11,.65)" stroke-width=".7"':'fill="#0e131d" opacity=".82"')+' style="cursor:pointer"/>');
        labelSvg.push('<text class="pt" data-row="'+o.row+'" x="'+baseX+'" y="'+(y+9)+'" font-size="'+o.fs+'" font-weight="'+((o.s.isTop||o.s.earn)?'700':'400')+'" fill="'+lcol+'" style="cursor:pointer">'+esc(o.txt)+'</text>');
      });
    });
    g+=ptsSvg.join('')+labelSvg.join('');
    /* 两张个股分时轨道：与上方情绪分时逐日横向对齐，日期锚点严格一致不单独设置 */
    var pk=pickedRows(),ck=clickedRow(),codeColor={};
    pk.forEach(function(s){if(!(s.code in codeColor))codeColor[s.code]=PAL[Object.keys(codeColor).length%PAL.length];});
    function trackLimit(list){
      var base=10,maxAbs=0;
      list.forEach(function(s){
        base=Math.max(base,stockLim(s.code,s.name));
        days.forEach(function(dt){
          var arr=DB.intraday[s.code]&&DB.intraday[s.code][dt];
          if(arr)arr.forEach(function(v){if(v!=null&&isFinite(v))maxAbs=Math.max(maxAbs,Math.abs(v));});
        });
      });
      return Math.ceil(Math.max(base,Math.ceil(maxAbs/2.5)*2.5)/2.5)*2.5;
    }
    function trackTitle(yTop,title,list,colorOf){
      var out='<text x="'+(ml+6)+'" y="'+(yTop-5)+'" font-size="11" font-weight="700" fill="'+C.txt+'">'+title+'</text>';
      if(!list.length)return out;
      var cx=ml+title.length*10.5+20;
      var shown=list.slice(0,5);
      shown.forEach(function(st){
        var nm=st.name+' '+LABELS[st.key]+(st.shape?' '+st.shape:'');
        var w=nm.length*7.4+18,clr=colorOf(st.code);
        if(cx+w>ml+spanW-4)return;
        out+='<circle cx="'+cx+'" cy="'+(yTop-9)+'" r="3.5" fill="'+clr+'"/>'+
             '<text x="'+(cx+7)+'" y="'+(yTop-5)+'" font-size="10" font-weight="700" fill="'+clr+'">'+esc(nm)+'</text>';
        cx+=w+10;
      });
      if(list.length>5)out+='<text x="'+(cx+4)+'" y="'+(yTop-5)+'" font-size="10" fill="'+C.dim2+'">等 '+list.length+' 只</text>';
      return out;
    }
    function drawTrack(yTop,title,list,colorOf,emptyTxt){
      var lim=trackLimit(list);
      var plotTop=yTop+26,plotBot=yTop+trackH-22,plotH=plotBot-plotTop;
      var yPf=function(v){return plotBot-((v+lim)/(2*lim))*plotH;};
      var out='<rect x="'+ml+'" y="'+yTop+'" width="'+spanW+'" height="'+trackH+'" fill="#0e131d" stroke="#1d2635"/>';
      out+=trackTitle(yTop,title,list,colorOf);
      days.forEach(function(dt,k){
        var bx=ml+k*(dayW+gap);
        out+='<text x="'+(bx+dayW/2)+'" y="'+(yTop+16)+'" text-anchor="middle" font-size="11" font-weight="700" fill="'+(dt===state.end?C.gold:C.dim)+'">'+fmtDate(dt)+(dt===state.end?'【当下日期】':'')+'</text>';
        if(k>0)out+='<line x1="'+(bx-gap/2)+'" y1="'+yTop+'" x2="'+(bx-gap/2)+'" y2="'+(yTop+trackH)+'" stroke="#2b3a54" stroke-dasharray="4 4"/>';
        for(var si=0;si<NS;si+=12){
          var xx=x(k,si);
          out+='<line x1="'+xx+'" y1="'+plotTop+'" x2="'+xx+'" y2="'+plotBot+'" stroke="#1b2432"/>';
          out+='<text x="'+xx+'" y="'+(yTop+trackH-5)+'" text-anchor="middle" font-size="9.5" fill="'+C.dim2+'">'+(geom.SLOTS[si]||'')+'</text>';
        }
      });
      /* 主板 ±10% 上下限（创业板/科创板 ±20%、北交所 ±30%、ST ±5%），特殊超限动态扩展；
         每 2.5% 一道副横坐标线，0 轴金色虚线，上红下绿 */
      for(var v=-lim;v<=lim+0.001;v+=2.5){
        var yy=yPf(v),isZero=Math.abs(v)<0.001,isEdge=Math.abs(Math.abs(v)-lim)<0.001;
        out+='<line x1="'+ml+'" y1="'+yy.toFixed(1)+'" x2="'+(ml+spanW)+'" y2="'+yy.toFixed(1)+'" stroke="'+
          (isZero?C.gold:(isEdge?(v>0?'#7a2a34':'#1e5a48'):'#1b2432'))+'" stroke-width="'+(isZero?1.3:0.8)+'"'+
          (isZero?' stroke-dasharray="5 4"':'')+' opacity="'+(isZero?'.9':'.8')+'"/>';
        out+='<text x="'+(ml+spanW+6)+'" y="'+(yy+3).toFixed(1)+'" font-size="9" fill="'+(isZero?C.gold:(v>0?C.up:C.down))+'">'+
          (isZero?'0%':(v>0?'+':'')+(+v.toFixed(1))+'%')+'</text>';
      }
      if(!list.length)return out+'<text x="'+(ml+spanW/2)+'" y="'+((plotTop+plotBot)/2+4)+'" text-anchor="middle" font-size="11" fill="'+C.dim2+'">'+emptyTxt+'</text>';
      list.forEach(function(s){
        var color=colorOf(s.code);
        days.forEach(function(dt,k){
          var arr=DB.intraday[s.code]&&DB.intraday[s.code][dt];
          if(!arr||!arr.length)return;
          var pts=[],pen=false;
          arr.forEach(function(v,i){
            if(v==null||!isFinite(v)){pen=false;return;}
            pts.push((pen?'L':'M')+x(k,Math.min(NS-1,i)).toFixed(1)+' '+yPf(v).toFixed(1));pen=true;
          });
          if(pts.length)out+='<path d="'+pts.join(' ')+'" fill="none" stroke="'+color+'" stroke-width="1.9" opacity=".95"/>';
        });
        var k=days.indexOf(s.dt);
        if(k>=0&&s.intra&&s.intra.length){
          var ai=Math.max(0,Math.min(s.intra.length-1,Math.floor(slotOf(s.m))));
          if(s.intra[ai]!=null)out+='<circle cx="'+x(k,Math.min(NS-1,Math.max(0,slotOf(s.m))))+'" cy="'+yPf(s.intra[ai]).toFixed(1)+'" r="4.5" fill="'+color+'" stroke="#fff" stroke-width="1"/>';
        }
      });
      /* 曲线末端直接标注个股名称（按 y 竖排避让）；锚点日暂无数据时回落到最近有曲线的交易日，
         保证「点击个股名称分时」轨道内始终清晰显示个股名称 */
      var tags=[];
      list.forEach(function(s){
        var ak=days.indexOf(state.end);if(ak<0)ak=days.length-1;
        var v=null,useK=-1;
        for(var kk=ak;kk>=0;kk--){
          var arr=DB.intraday[s.code]&&DB.intraday[s.code][days[kk]];
          var vv=arr&&lastValid(arr);
          if(vv!=null){v=vv;useK=kk;break;}
        }
        if(v==null)return;
        tags.push({y:yPf(v),name:s.name,color:colorOf(s.code),k:useK});
      });
      tags.sort(function(a,b){return a.k-b.k||a.y-b.y;});
      var lastY=-999,lastK=-999;
      tags.forEach(function(t){
        var ax=ml+t.k*(dayW+gap)+dayW-6;
        if(t.k!==lastK){lastY=-999;lastK=t.k;}
        var yy=Math.max(plotTop+10,Math.min(plotBot-2,Math.max(t.y,lastY+12)));
        lastY=yy;
        out+='<rect x="'+(ax-70)+'" y="'+(yy-9)+'" width="70" height="12" rx="2" fill="#0e131d" opacity=".86"/>';
        out+='<text x="'+(ax-4)+'" y="'+yy+'" text-anchor="end" font-size="9.5" font-weight="700" fill="'+t.color+'">'+esc(t.name)+'</text>';
      });
      /* 每个分时图下方的「当下日期」选择标识（对应上方情绪分时锚点） */
      out+='<rect x="'+(ml+4)+'" y="'+(yTop+trackH+3)+'" width="146" height="16" rx="3" fill="rgba(240,185,11,.12)" stroke="rgba(240,185,11,.45)"/>';
      out+='<text x="'+(ml+12)+'" y="'+(yTop+trackH+14)+'" font-size="10" font-weight="700" fill="'+C.gold+'">当下日期 '+fmtDate(state.end)+'</text>';
      out+='<text x="'+(ml+158)+'" y="'+(yTop+trackH+14)+'" font-size="9.5" fill="'+C.dim2+'">与情绪分时锚点同步 · 涨跌停 ±'+lim+'%（每 2.5% 一道横线）</text>';
      return out;
    }
    var yTrack1=H+tGap,yTrack2=yTrack1+trackH+footH+tGap;
    g+=drawTrack(yTrack1,'① 明细表勾选个股分时',pk,function(c){return codeColor[c];},'在明细表勾选个股，分时叠加在此');
    g+=drawTrack(yTrack2,'② 点击个股名称分时',ck?[ck]:[],function(){return C.cyan;},'点击上方圆点或明细表个股名称，在此展示该股分时');
    g+='</g>';
    svg.insertAdjacentHTML('beforeend',g);
    /* 仅绑定点击切换分时，不绑定任何悬浮提示 */
    Array.from(svg.querySelectorAll('#atkOverlay .pt')).forEach(function(el){
      var s=ROWS[+el.dataset.row];if(!s)return;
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
      var nd=ndOf(s);
      var ndo=nd?'<span class="'+col(nd[0])+'">'+pct(nd[0])+'</span>':'<span class="dim">待次日</span>';
      var ndc=nd?'<span class="'+col(nd[1])+'">'+pct(nd[1])+'</span>':'<span class="dim">待次日</span>';
      return '<tr'+(s.earn?' class="earn"':'')+'><td><input type="checkbox" data-key="'+esc(s.key)+'" '+(state.picked.has(s.key)?'checked':'')+'></td>'+
        '<td class="dim">'+fmtDate(s.dt)+(s.isAnchor?' <b class="y">当日</b>':'')+'</td><td class="dim">'+s.code+'</td>'+
        '<td'+(s.isTop?' class="y"':'')+'><b class="atk-name" data-key="'+esc(s.key)+'" style="cursor:pointer'+(s.isTop?';font-size:13px':'')+'" title="点击叠加该股分时">'+esc(s.name)+'</b>'+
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
      el.addEventListener('click',function(){
        state.clicked=(state.clicked===el.dataset.key)?null:el.dataset.key;renderPanel();
      });
    });
    $('atkTblSub').textContent='当前显示 '+list.length+' 只'+(state.theme!=='ALL'?' · '+state.theme:'');
    scheduleND();
  }
  function renderPanel(){
    var zt=ROWS.filter(function(s){return s.kind==='zt';}).length,zb=ROWS.length-zt,lb=ROWS.filter(function(s){return s.boards>=2;}).length;
    $('atkChartSub').textContent='· '+chartSub();
    var sync=$('atkSync');
    if(sync)sync.textContent='日期/天数随上方情绪分时同步 · 当下 '+fmtDate(state.end)+' · '+state.days+'日';
    $('atkKpi').innerHTML='<span>冲击涨停 <b class="r">'+ROWS.length+'</b></span>'+
      '<span>封住 <b>'+zt+'</b></span><span>炸板 <b class="g">'+zb+'</b></span>'+
      '<span>炸板率 <b class="y">'+(ROWS.length?(zb/ROWS.length*100).toFixed(1):0)+'%</b></span>'+
      '<span>连板股 <b class="y">'+lb+'</b></span><span>有连板题材 <b>'+THEMES.length+'</b></span>';
    var show=active();
    $('atkFocus').style.display=show?'':'none';
    $('atkEmpty').style.display=show?'none':'';
    renderThemes();renderTable();
    drawOverlay(window.FearUI&&window.FearUI.geom);
    var pk=pickedRows(),ck=clickedRow(),codeColor={};
    pk.forEach(function(s){if(!(s.code in codeColor))codeColor[s.code]=PAL[Object.keys(codeColor).length%PAL.length];});
    var legend='';
    if(pk.length)legend+='<span class="chip">勾选：'+pk.map(function(s){return '<i style="background:'+codeColor[s.code]+'"></i>'+esc(s.name)+' '+esc(LABELS[s.key])+(s.shape?' '+esc(s.shape):'')+(s.note?'·'+esc(s.note):'');}).join('</span> <span class="chip">')+'</span> ';
    if(ck)legend+='<span class="chip"><i style="background:'+C.cyan+'"></i>点击：'+esc(ck.name)+' '+esc(LABELS[ck.key])+(ck.shape?' '+esc(ck.shape):'')+(ck.note?'·'+esc(ck.note):'')+'</span>';
    $('atkSelbar').innerHTML=legend||'<span class="dim">勾选明细表或点击个股名称，分别展示两张分时叠加轨道</span>';
  }
  /* fear_ui.js 每次重绘原情绪分时图后回调，保证叠加层坐标/日期/阈值完全同步 */
  function onFearDraw(geom){
    if(!DB||!geom||!geom.days||!geom.days.length)return;
    state.end=geom.days[geom.days.length-1];
    state.days=geom.n;state.th=geom.curTh;
    buildRows(geom.days);
    Array.from(document.querySelectorAll('#attackPanel button.nd')).forEach(function(b){b.classList.toggle('on',+b.dataset.n===geom.n);});
    renderPanel();
  }
  function bind(){
    $('atkLabel').onclick=function(){state.labels=!state.labels;$('atkLabel').classList.toggle('on',state.labels);drawOverlay(window.FearUI&&window.FearUI.geom);};
    $('atkAll').onclick=function(){state.theme='ALL';renderPanel();};
    $('atkClear').onclick=function(){state.picked.clear();state.clicked=null;renderPanel();};
    /* 勾选连板：所有 2 板及以上涨停股 */
    $('atkTop').onclick=function(){
      state.picked=new Set(ROWS.filter(function(s){return s.kind==='zt'&&s.boards>=2;}).map(function(s){return s.key;}));
      renderPanel();
    };
    /* 勾选赚钱效应股：≥2 板非一字涨停 */
    $('atkEarn').onclick=function(){
      state.picked=new Set(ROWS.filter(function(s){return s.earn;}).map(function(s){return s.key;}));
      renderPanel();
    };
    $('atkSortTime').onclick=function(){state.sort='time';$('atkSortTime').classList.add('on');$('atkSortBoard').classList.remove('on');renderTable();};
    $('atkSortBoard').onclick=function(){state.sort='board';$('atkSortBoard').classList.add('on');$('atkSortTime').classList.remove('on');renderTable();};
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
      '  <div id="atkEmpty" class="note" style="padding:10px 4px">默认展示原情绪分时图；选择下方题材、勾选明细表个股或点击个股名称后，涨停个股资金攻击点直接叠加在上方情绪分时图上，并展示所选个股分时。</div>'+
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
      '  <div class="card-h"><h2>题材列表 <span style="font-weight:400;color:var(--dim);font-size:12px">（仅当日板块内有连板的题材 · 点击聚焦进攻情况）</span></h2></div>'+
      '  <div class="theme-grid" id="atkThemes"></div>'+
      ' </div>'+
      ' <div class="card atk-card">'+
      '  <div class="card-h"><h2>个股明细 <span id="atkTblSub" style="font-weight:400;color:var(--dim);font-size:12px"></span></h2>'+
      '   <div class="ctrls">'+
      '    <button id="atkTop">勾选连板</button><button id="atkEarn">勾选赚钱效应股</button><button id="atkClear">清空勾选</button>'+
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
