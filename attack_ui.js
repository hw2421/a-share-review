/* 资金攻击图（v272）：涨停个股攻击点直接叠加在原「情绪分时图」(#fearChart) 上，不另起主图。
   锚定日期为唯一口径：题材列表、个股明细、攻击点只展示锚定日情况；
   题材/涨停梯队覆盖全年（data.js 的 ladderFull/themeDetail 全历史），近期用 dayZT/dayZB 精化；
   个股分时副图只有一张，情绪分时显示 N 日即对应显示 N 日（日期逐一对应）；
   标签贴近各自攻击点，密集时纵向错开并加引导线，不排成一列；
   分时补齐 09:30 竞价起点（240分钟日K），可开关显示竞价；无悬浮提示框。 */
(function(){
  var C={bg:'#0d1320',up:'#f5455c',down:'#2ebd85',gold:'#f0b90b',blue:'#3d8bff',purple:'#a78bfa',cyan:'#22d3ee',dim2:'#6b7a92',dim:'#8b97ab',txt:'#e6ecf5'};
  var PAL=['#3d8bff','#f0b90b','#a78bfa','#22d3ee','#fb923c','#f472b6','#4ade80','#facc15','#818cf8','#2dd4bf'];
  function shapeShow(s,b){var nm=(s==='赚T')?'赚钱':(s||'');return (nm==='赚钱'&&(b==null||Number(b)<=1))?'':nm;}
  var SHAPE_COL={'一字':'#f0b90b','赚钱':'#f5455c','长腿':'#fb923c','普通':'#3d8bff','低开':'#2ebd85','地天':'#a78bfa'};
  var $=function(id){return document.getElementById(id);};
  var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
  var fmtDate=function(d){return d&&String(d).length>=8?String(d).slice(0,4)+'-'+String(d).slice(4,6)+'-'+String(d).slice(6):'—';};
  var pct=function(v){return v==null||v===''?'—':(Number(v)>0?'+':'')+Number(v).toFixed(2)+'%';};
  var col=function(v){return v==null||v===''?'dim':(Number(v)>0?'r':Number(v)<0?'g':'dim');};
  var mins=function(t){if(!t)return 0;var a=String(t).split(':').map(Number),v=a[0]*60+a[1];if(v>=780)v-=90;return Math.max(0,Math.min(240,v-570));};
  var fmtMin=function(v){var m=v<=120?(570+v):(780+(v-120));return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');};
  var lastValid=function(arr){for(var i=arr.length-1;i>=0;i--)if(arr[i]!=null&&isFinite(arr[i]))return arr[i];return null;};

  var state={end:'',days:1,th:'5',theme:'ALL',labels:true,sort:'time',picked:new Set(),prevEarn:false};
  var monLoading={},monApplied={};
  var ROWS=[],THEMES=[],ANCHOR='',LABELS={},DB=null,ZT_HIST={},FULL_DATES=[],STAGE={},THEME_MAP={};
  /* 伪题材（资产重组/公告等）不列为题材归类：数据层已清，前端再兜底一层 */
  var PSEUDO_TH={'公告':1,'资产重组':1,'泛股权':1,'股权转让':1,'股权变更':1,'股权变动':1,'股权激励':1,'并购重组':1,'借壳':1,'重组':1,'重组相关':1,'重组和股权':1,'重组和股权变动':1,'重组+股权':1,'公告+泛股权':1,'泛股权/公告':1,'国产芯片+重组':1};
  function badTheme(n){if(!n||PSEUDO_TH[n])return true;if(/公告|资产重组|泛股权|股权转让|股权变更|股权变动|并购重组|借壳|重组相关/.test(n))return true;return /(^|[+＋\/／和])(公告|重组|泛股权|股权)([+＋\/／和]|$)/.test(n);}
  function stageOf(d){return STAGE[d]||'';}
  function stageColor(st){return st==='主升'?'#f5455c':st==='突破'?'#f0b90b':st==='补涨'?'#3d8bff':st==='节点'?'#a78bfa':'#8b97ab';}
  var LIVE_ND=window.ATTACK_ND_LIVE=window.ATTACK_ND_LIVE||{};
  var ndQueue=[],ndKnown={},ndRunning=0,ndSeq=0;

  try{var oldTip=document.getElementById('atk-tip');if(oldTip)oldTip.remove();}catch(e){}

  /* 某日各题材最高连板（dayZT 真实连板为主，ladderFull 兜底；剔除伪题材） */
  function dayThemeTop(day){
    var D=DB.data,zt=D.dayZT[day]||{},ta=D.themeAt[day]||{},lf=D.ladderFull[day]||{},out={},seen={};
    function add(theme,code,name,boards,time){
      if(badTheme(theme))return;
      var b=+boards||1,t=time||'99:99';
      if(!(theme in out))out[theme]={code:code,name:name,boards:b,time:t,codes:[code]};
      else{
        var o=out[theme];
        if(b>o.boards){o.code=code;o.name=name;o.boards=b;o.time=t;o.codes=[code];}
        else if(b===o.boards){o.codes.push(code);if(t<o.time){o.code=code;o.name=name;o.time=t;}}
      }
    }
    Object.keys(zt).forEach(function(c){
      var v=zt[c],theme=ta[c]||(v&&v[4])||'';
      if(badTheme(theme))return;
      seen[c]=1;add(theme,c,v[0],v[3],v[1]);
    });
    Object.keys(lf).forEach(function(th){
      if(badTheme(th))return;
      (lf[th]||[]).forEach(function(x){
        if(!x||!x.code||seen[x.code])return;
        seen[x.code]=1;add(th,x.code,x.name||D.nameMap[x.code]||x.code,x.boards,x.t);
      });
    });
    return out;
  }
  /* 构建锚定日当天数据：全年题材/涨停梯队由 ladderFull + themeDetail 提供，近期 dayZT/dayZB 精化 */
  function buildRows(anchor){
    var D=DB.data,ND=DB.nextDay,IN=DB.intraday;
    ANCHOR=anchor||'';
    ROWS=[];THEMES=[];LABELS={};
    if(!ANCHOR)return;
    var all=DB.dates,di=all.indexOf(ANCHOR),prev=di>0?all[di-1]:null;
    var td=D.themeDetail[ANCHOR]||[],lf=D.ladderFull[ANCHOR]||{},ld=D.ladders[ANCHOR]||{};
    var zt=D.dayZT[ANCHOR]||{},zb=D.dayZB[ANCHOR]||{},ta=D.themeAt[ANCHOR]||{};
    var hot={},maxBByTheme={};
    td.forEach(function(t){if(!badTheme(t.name)&&(t.maxB||0)>=2){hot[t.name]=1;maxBByTheme[t.name]=Math.max(maxBByTheme[t.name]||0,t.maxB||0);}});
    Object.keys(ld).forEach(function(k){var v=ld[k];if(!badTheme(k)&&v&&(v.maxB||0)>=2){hot[k]=1;maxBByTheme[k]=Math.max(maxBByTheme[k]||0,v.maxB||0);}});
    Object.keys(lf).forEach(function(k){
      if(badTheme(k))return;
      var mx=0;(lf[k]||[]).forEach(function(x){mx=Math.max(mx,+x.boards||0);});
      if(mx>=2){hot[k]=1;maxBByTheme[k]=Math.max(maxBByTheme[k]||0,mx);}
    });
    /* v274：题材炒作数据（themeDetail/ladders/ladderFull）偶有漏收当日实际连板题材，
       如 12-23 机器人 2b 广东鸿图 / 5b 粤宏远A 未进入题材表；以 dayZT 实际连板补齐，避免漏标龙头 */
    Object.keys(zt).forEach(function(code){
      var v=zt[code],b=+(v&&v[3])||0,theme=ta[code]||(v&&v[4])||'';
      if(badTheme(theme))theme='';
      if(b>=2&&theme){hot[theme]=1;maxBByTheme[theme]=Math.max(maxBByTheme[theme]||0,b);}
    });
    var shapeAll=D.shapeAll[ANCHOR]||{},lfShape={},lfTheme={};
    Object.keys(lf).forEach(function(th){
      (lf[th]||[]).forEach(function(x){if(x&&x.code){lfShape[x.code]=x.s||'';if(!ta[x.code])lfTheme[x.code]=th;}});
    });
    var shapeOf=function(code){return (zt[code]&&zt[code][2])||lfShape[code]||shapeAll[code]||'';};
    var prevZT=prev?(D.dayZT[prev]||{}):{};
    var prevShape=D.shapeAll[prev]||{},prevLF=prev?(D.ladderFull[prev]||{}):{},prevShapeMap={};
    Object.keys(prevLF).forEach(function(th){(prevLF[th]||[]).forEach(function(x){if(x&&x.code&&x.s)prevShapeMap[x.code]=x.s;});});
    var ztMap={},zbMap={};
    /* 1) 精确首封时间/形态（近 25 日） */
    Object.keys(zt).forEach(function(code){
      var v=zt[code],name=v[0],time=v[1],boards=v[3],th=v[4];
      var theme=ta[code]||th||lfTheme[code]||'';
      if(badTheme(theme)||!hot[theme])return;
      ztMap[code]={key:ANCHOR+'|'+code,dt:ANCHOR,code:code,name:name,time:time,m:mins(time),kind:'zt',theme:theme,
        boards:+boards||1,attempt:+boards||1,shape:shapeOf(code),close:null};
    });
    /* 2) 全年梯队兜底：ladderFull 覆盖 2026 全年 234/234 日，含首封时间/连板/形态/题材 */
    Object.keys(lf).forEach(function(th){
      if(!hot[th])return;
      (lf[th]||[]).forEach(function(x){
        if(!x||!x.code||ztMap[x.code])return;
        var t=x.t||'',b=+x.boards||1;
        ztMap[x.code]={key:ANCHOR+'|'+x.code,dt:ANCHOR,code:x.code,name:x.name||D.nameMap[x.code]||x.code,
          time:t,m:mins(t),kind:'zt',theme:th,boards:b,attempt:b,shape:x.s||shapeAll[x.code]||'',close:null};
      });
    });
    /* 3) 炸板明细（近 25 日） */
    Object.keys(zb).forEach(function(code){
      var v=zb[code],name=v[0],time=v[1],close=v[2];
      var theme=ta[code]||D.stockTheme[code]||lfTheme[code]||'';
      if(badTheme(theme)||!hot[theme])return;
      var attempt=(prevZT[code]?(+prevZT[code][3]||1):0)+1;
      zbMap[code]={key:ANCHOR+'|'+code,dt:ANCHOR,code:code,name:name,time:time,m:mins(time),kind:'zb',theme:theme,
        boards:0,attempt:attempt,shape:'',close:+close};
    });
    var arr=Object.keys(ztMap).map(function(c){return ztMap[c];})
      .concat(Object.keys(zbMap).map(function(c){return zbMap[c];}));
    var earnSet=dayEarnSet(ANCHOR);
    arr.forEach(function(s){
      s.isTop=s.kind==='zt'&&s.boards>=(maxBByTheme[s.theme]||0);
      var psh=prevShape[s.code]||prevShapeMap[s.code]||(prevZT[s.code]&&prevZT[s.code][2])||'';
      var prevHand=!!(prevZT[s.code]||prevShapeMap[s.code])&&psh!=='一字'&&psh!=='';
      s.earn=earnSet?earnSet.has(s.code):(s.kind==='zt'&&s.boards>=2&&s.shape!=='一字'&&prevHand);
      s.isAnchor=true;
      s.note=s.kind==='zt'?boardNote(s.code,s.dt,s.boards):'';
      s.nd=ND[s.code]&&ND[s.code][ANCHOR]?ND[s.code][ANCHOR]:null;
      var _ao=window.ATTACK_OPEN&&window.ATTACK_OPEN[s.code];
      s.openpct=(_ao&&_ao[ANCHOR]!=null)?+_ao[ANCHOR]:null;
      s.intra=(IN[s.code]&&IN[s.code][ANCHOR])||null;
    });
    arr.sort(function(a,b){return a.m-b.m;});
    ROWS=arr;
    var tm={};
    ROWS.forEach(function(s){
      if(!tm[s.theme])tm[s.theme]={name:s.theme,all:0,zt:0,zb:0,lb:0,maxB:0,first:999,firstT:'99:99'};
      var o=tm[s.theme];o.all++;if(s.kind==='zt')o.zt++;else o.zb++;
      o.maxB=Math.max(o.maxB,s.boards);o.first=Math.min(o.first,s.m);
      if(s.time&&s.time<o.firstT)o.firstT=s.time;
      if(s.boards>=2)o.lb++;
    });
    THEMES=Object.keys(tm).map(function(k){return tm[k];}).sort(function(a,b){return b.maxB-a.maxB||b.all-a.all;});
    THEMES.forEach(function(t){
      var cand=ROWS.filter(function(s){return s.theme===t.name&&s.kind==='zt'&&s.boards===t.maxB;});
      t.top=cand[0]||null;
    });
    /* 上一交易日各题材最高连板股；今日最高连板换人（且昨日龙头≥2板、今日≥2板）→ 卡位 */
    var prevTop=prev?dayThemeTop(prev):{};
    THEMES.forEach(function(t){
      var pt=prevTop[t.name]||null;
      t.prevTop=pt;t.kw=false;t.kwNames=[];
      var cur=ROWS.filter(function(s){return s.theme===t.name&&s.kind==='zt'&&s.boards===t.maxB;});
      if(pt&&pt.boards>=2&&t.maxB>=2&&cur.length){
        var overlap=cur.some(function(s){return pt.codes.indexOf(s.code)>=0;});
        if(!overlap){
          t.kw=true;
          t.kwNames=cur.map(function(s){return s.name;});
          cur.forEach(function(s){s.kw=true;});
        }
      }
    });
    THEME_MAP={};THEMES.forEach(function(t){THEME_MAP[t.name]=t;});
    /* v272：名称后标记 1b / 2b / 2b炸 */
    ROWS.forEach(function(s){LABELS[s.key]=(s.kind==='zt'?s.attempt+'b':s.attempt+'b炸');});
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
  var monYear=function(y){return (window.MONITOR_YEAR&&window.MONITOR_YEAR[y])||null;};
  function ensureMonYear(y,cb){
    if(monYear(y)){cb();return;}
    if(monLoading[y]){monLoading[y].push(cb);return;}
    monLoading[y]=[cb];
    var v=window.__MON_V||'2027',GH=(window.LOCAL?'':location.origin+'/a-share-review/'),MC=window.__MON_CDN||'',done=false;
    var f='monitor_data_'+y+'.js';
    var finish=function(){if(done)return;done=true;var q=monLoading[y]||[];delete monLoading[y];q.forEach(function(fn){try{fn();}catch(e){}});};
    function add(u){
      if(done)return;
      var sc=document.createElement('script');sc.src=u+'?v='+v;
      sc.onload=function(){if(monYear(y))finish();};
      sc.onerror=function(){};
      document.head.appendChild(sc);
    }
    add(GH+f);if(MC&&MC.indexOf('__COMMIT__')<0)add(MC+f);
    setTimeout(finish,15000);
  }
  /* 市场监控 v10 严格赚钱股：连续两日换手板，≥2b非一字，剔ST */
  function dayEarnList(day){
    if(!day)return null;
    var ae=window.ATTACK_EARN;
    if(ae&&ae[day])return ae[day].map(function(c){return {c:c};});
    var mo=monYear(String(day).slice(0,4));
    if(!mo||!mo.days)return null;
    for(var i=0;i<mo.days.length;i++)if(mo.days[i].d===day)return mo.days[i].earn||[];
    return [];
  }
  function dayEarnSet(day){
    var arr=dayEarnList(day);
    if(!arr)return null;
    var s=new Set();
    arr.forEach(function(e){var c=String(e.c||e.code||'');if(c)s.add(c);});
    return s;
  }
  function prevEarnStocks(){
    var di=DB?DB.dates.indexOf(ANCHOR):-1,p=di>0?DB.dates[di-1]:null;
    if(!p||!DB)return [];
    var arr=dayEarnList(p);
    if(!arr)return [];
    var D=DB.data,zp=D.dayZT[p]||{},ta=D.themeAt[p]||{};
    return arr.map(function(e){
      var c=String(e.c||e.code||''),z=zp[c],b=+(e.b||(z&&z[3]))||0;
      var nm=e.n||(z&&z[0])||D.nameMap[c]||c;
      return {code:c,name:nm,time:(z&&z[1])||'',boards:b,theme:e.th||ta[c]||(z&&z[4])||'',shape:e.sh||(z&&z[2])||'',
        dt:p,label:b+'b',note:'昨赚'};
    }).filter(function(x){return x.code&&!/ST/i.test(x.name);});
  }
  function pickedStocks(){
    var out=[],seen={};
    pickedRows().forEach(function(s){
      if(seen[s.code])return;seen[s.code]=1;
      out.push({code:s.code,name:s.name,time:s.time,label:LABELS[s.key],shape:s.shape,note:s.note,intra:s.intra,isPrevEarn:false});
    });
    if(state.prevEarn){
      prevEarnStocks().forEach(function(s){
        if(seen[s.code])return;seen[s.code]=1;
        s.intra=(DB.intraday[s.code]&&DB.intraday[s.code][ANCHOR])||null;
        s.isPrevEarn=true;out.push(s);
      });
    }
    return out;
  }
  var active=function(){return state.theme!=='ALL'||state.picked.size>0||state.prevEarn;};
  function toggleStock(key){
    if(state.picked.has(key))state.picked.delete(key);else state.picked.add(key);
    renderPanel();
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
    if(!active()||!ROWS.length){
      svg.setAttribute('viewBox','0 0 '+W+' '+H);
      g+='</g>';svg.insertAdjacentHTML('beforeend',g);
      bindSvg(svg);
      return;
    }
    /* v274：09:25~09:34 的早盘/一字攻击点就近归入首个可视槽（09:35），
       不再因 ss<0 被整体丢弃（12-24 广东鸿图 09:31 3b 即因此消失） */
    var slotOf=function(m){return Math.max(0,Math.min(NS-1,Math.round((m-5)/5)));};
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
        var _sh=shapeShow(s.shape,s.boards);var txt=s.name+' '+(s.time||'')+' '+LABELS[s.key]+(_sh?' '+_sh:'')+(s.note?'·'+s.note:'');
        var fs=(s.isTop?10:8.8)*(MOBILE?1.25:1);
        var tw=0;for(var ci=0;ci<txt.length;ci++)tw+=(txt.charCodeAt(ci)>255?1:0.56)*fs;
        labelCand.push({lx:xx+rr+4,lw:tw+5,px:xx,py:yy,yy:yy,txt:txt,fs:fs,s:s,row:ri,k:anchorK});
      }
    });
    /* v272：标签贴近各自实际攻击点（不统一到簇最左列），密集时仅纵向错开 + 细引导线；
       v274：按「板块最高板/赚钱效应/连板高度」优先占位，避免密集日龙头因排布容量被挤掉 */
    var placed=[],labelSvg=[],LH=MOBILE?15:12,gapX=3;
    var rank=function(s){return (s.isTop?40:0)+(s.earn?20:0)+(s.boards>=2?10:0)+Math.min(s.boards,10)*3+(s.kind==='zt'?1:0);};
    labelCand.sort(function(a,b){return rank(b.s)-rank(a.s)||a.lx-b.lx||a.yy-b.yy;});
    var dayL=ml+anchorK*(dayW+gap),dayR=dayL+dayW;
    labelCand.forEach(function(o){
      var w=o.lw+4;
      var baseX=Math.max(dayL+2,Math.min(o.lx,dayR-w-2));
      var hits=function(y){
        return placed.some(function(p){
          return !(baseX+w+gapX<p.x||p.x+p.w+gapX<baseX||y+LH+2<p.y||p.y+p.h+2<y);
        });
      };
      var y=null,steps=[0];
      for(var k2=1;k2<=60;k2++)steps.push(k2*LH,-k2*LH);
      for(var si=0;si<steps.length;si++){
        var yy=o.yy-LH/2+steps[si];
        if(yy<mt+2||yy+LH>mt+ih-2)continue;
        if(!hits(yy)){y=yy;break;}
      }
      if(y==null)return;
      placed.push({x:baseX,y:y,w:w,h:LH});
      var lcol=o.s.isTop||o.s.earn?C.gold:(o.s.kind==='zt'?'#ffd7dd':'#a7e3da');
      var ly=y+LH*0.75;
      if(Math.abs(ly-o.py)>LH*0.6||baseX-o.px>12)
        labelSvg.push('<line x1="'+o.px.toFixed(1)+'" y1="'+o.py.toFixed(1)+'" x2="'+(baseX-2).toFixed(1)+'" y2="'+(y+LH/2).toFixed(1)+'" stroke="'+lcol+'" stroke-width=".6" opacity=".45"/>');
      labelSvg.push('<rect class="pt" data-row="'+o.row+'" x="'+(baseX-2)+'" y="'+y+'" width="'+(w+2)+'" height="'+(LH)+'" rx="2" '+
        (o.s.earn?'fill="rgba(240,185,11,.24)" stroke="rgba(240,185,11,.65)" stroke-width=".7"':'fill="#0e131d" opacity=".82"')+' style="cursor:pointer"/>');
      labelSvg.push('<text class="pt" data-row="'+o.row+'" x="'+baseX+'" y="'+ly+'" font-size="'+o.fs+'" font-weight="'+((o.s.isTop||o.s.earn)?'700':'400')+'" fill="'+lcol+'" style="cursor:pointer">'+esc(o.txt)+'</text>');
    });
    g+=ptsSvg.join('')+labelSvg.join('');

    /* ============ 唯一一张个股分时副图：情绪分时 N 日 → 逐一对应 N 日 ============ */
    var pk=pickedStocks(),codeColor={};
    pk.forEach(function(s){if(!(s.code in codeColor))codeColor[s.code]=PAL[Object.keys(codeColor).length%PAL.length];});
    var useAuc=geom.showAuction!==false;
    function trackLimit(list){
      var base=10,maxAbs=0;
      list.forEach(function(s){
        base=Math.max(base,stockLim(s.code,s.name));
        days.forEach(function(d){
          var arr=DB.intraday[s.code]&&DB.intraday[s.code][d];
          if(!arr)return;
          var full=useAuc?arr:arr.slice(1);
          var cap=stockLim(s.code,s.name);
          full.forEach(function(v){if(v!=null&&isFinite(v))maxAbs=Math.max(maxAbs,Math.min(Math.abs(v),cap));});
        });
      });
      return Math.ceil(Math.max(base,Math.ceil(maxAbs/2.5)*2.5)/2.5)*2.5;
    }
    var lim=trackLimit(pk);
    var trackH=MOBILE?260:180,footH=32,tGap=18;
    var yTrack=H+tGap;
    var totalH=yTrack+trackH+footH+8;
    svg.setAttribute('viewBox','0 0 '+W+' '+totalH);

    var titleFs=MOBILE?14:11;
    var peStocks=prevEarnStocks();
    var tx0=ml+6,title=state.prevEarn?('个股分时（含昨日赚钱股 '+peStocks.length+' 只 + 勾选叠加）'):'个股分时（勾选/点击同图叠加）';
    var out='<text x="'+tx0+'" y="'+(yTrack-6)+'" font-size="'+titleFs+'" font-weight="700" fill="'+C.txt+'">'+title+'</text>';
    var cx=tx0+title.length*titleFs*0.95+16;
    pk.slice(0,8).forEach(function(st){
      var nm=st.name+' '+(st.time||'')+' '+(st.label||'')+(st.shape?' '+st.shape:'')+(st.isPrevEarn?'·昨赚':'');
      var w=nm.length*(MOBILE?9:7.4)+18,clr=codeColor[st.code];
      if(cx+w>ml+spanW-4)return;
      out+='<circle cx="'+cx+'" cy="'+(yTrack-10)+'" r="3" fill="'+clr+'"/>'+
           '<text x="'+(cx+7)+'" y="'+(yTrack-6)+'" font-size="'+(MOBILE?12:10)+'" font-weight="700" fill="'+clr+'">'+esc(nm)+'</text>';
      cx+=w+10;
    });
    if(pk.length>8)out+='<text x="'+(cx+4)+'" y="'+(yTrack-6)+'" font-size="'+(MOBILE?12:10)+'" fill="'+C.dim2+'">等 '+pk.length+' 只</text>';
    g+=out;

    var lbls=geom.labels||days.map(function(d){return d===ANCHOR?'当天':fmtDate(d);});
    var fsXml=MOBILE?11:9.5,fsTick=MOBILE?11:9,dayFs=MOBILE?15:11.5;
    var narrow=dayW<170,plotTop=yTrack+(narrow?36:26),plotBot=yTrack+trackH-22,plotH=plotBot-plotTop;
    var intraSlots=useAuc?['09:30'].concat(geom.SLOTS):geom.SLOTS.slice();
    var NI=intraSlots.length;
    var firstIdx=useAuc?1:0;
    var tickIdx=narrow?[0,Math.round(NI*0.5),NI-1]:(dayW<260?[0,Math.round(NI*0.25),Math.round(NI*0.5),Math.round(NI*0.75),NI-1]:
      [0,Math.round(NI*0.25),Math.round(NI*0.5),Math.round(NI*0.75),NI-1]);
    for(var k2=0;k2<n;k2++){
      var dk=days[k2],isAnc=(k2===anchorK),stg=stageOf(dk);
      var stTsp=stg?'<tspan fill="'+stageColor(stg)+'" font-size="'+(narrow?9.5:9)+'"> · '+esc(stg)+'</tspan>':'';
      var bx=ml+k2*(dayW+gap),yTop=yTrack;
      var tx=function(i){return bx+(i/(NI-1))*dayW;};
      var yPf=function(v){return plotBot-((v+lim)/(2*lim))*plotH;};
      var po='<rect x="'+bx+'" y="'+yTop+'" width="'+dayW+'" height="'+trackH+'" fill="#0e131d" stroke="'+
        (isAnc?'rgba(240,185,11,.75)':'#1d2635')+'" stroke-width="'+(isAnc?'1.4':'1')+'"/>';
      var hcol=isAnc?C.gold:'#9fe8f2';
      if(narrow){
        po+='<text x="'+(bx+dayW/2)+'" y="'+(yTop+14)+'" text-anchor="middle" font-size="'+Math.max(10,dayFs*0.78)+'" font-weight="800" fill="'+hcol+'">'+(isAnc?'★ ':'')+esc(lbls[k2])+'</text>';
        po+='<text x="'+(bx+dayW/2)+'" y="'+(yTop+27)+'" text-anchor="middle" font-size="'+Math.max(9.5,dayFs*0.72)+'" font-weight="800" fill="'+hcol+'">'+fmtDate(dk)+stTsp+'</text>';
      }else{
        po+='<text x="'+(bx+dayW/2)+'" y="'+(yTop+17)+'" text-anchor="middle" font-size="'+Math.min(dayFs,dayW/8.2).toFixed(1)+'" font-weight="800" fill="'+hcol+'">'+(isAnc?'★ ':'')+esc(lbls[k2])+'　'+fmtDate(dk)+stTsp+'</text>';
      }
      tickIdx.forEach(function(si,ti3){
        var xx=tx(si);
        po+='<line x1="'+xx.toFixed(1)+'" y1="'+plotTop+'" x2="'+xx.toFixed(1)+'" y2="'+plotBot+'" stroke="#1b2432"/>';
        if((ti3===0&&k2>0)||(ti3===tickIdx.length-1&&k2<n-1))return;
        po+='<text x="'+xx.toFixed(1)+'" y="'+(yTop+trackH-5)+'" text-anchor="middle" font-size="'+(narrow?9:fsTick)+'" fill="'+C.dim2+'">'+(intraSlots[si]||'')+'</text>';
      });
      /* 每 2.5% 一道副横线，0 轴金色虚线 */
      for(var v=-lim;v<=lim+0.001;v+=2.5){
        var yy=yPf(v),isZero=Math.abs(v)<0.001,isEdge=Math.abs(Math.abs(v)-lim)<0.001;
        po+='<line x1="'+bx+'" y1="'+yy.toFixed(1)+'" x2="'+(bx+dayW)+'" y2="'+yy.toFixed(1)+'" stroke="'+
          (isZero?C.gold:(isEdge?(v>0?'#7a2a34':'#1e5a48'):'#1b2432'))+'" stroke-width="'+(isZero?1.2:0.7)+'"'+
          (isZero?' stroke-dasharray="5 4"':'')+' opacity="'+(isZero?'.9':'.8')+'"/>';
      }
      var y5=yPf(5);
      po+='<line x1="'+bx+'" y1="'+y5.toFixed(1)+'" x2="'+(bx+dayW)+'" y2="'+y5.toFixed(1)+'" stroke="'+C.gold+'" stroke-width="1" opacity=".9"/>'+
          '<text x="'+(bx+dayW-4)+'" y="'+(y5-3).toFixed(1)+'" text-anchor="end" font-size="'+(narrow?9:fsTick)+'" fill="'+C.gold+'">+5%</text>';
      var hasCurve=false;
      pk.forEach(function(s){
        var color=codeColor[s.code],arr=DB.intraday[s.code]&&DB.intraday[s.code][dk];
        if(!arr||!arr.length)return;
        var full=useAuc?arr:arr.slice(1);
        var pts=[],pen=false;
        full.forEach(function(val,i){
          if(val==null||!isFinite(val)){pen=false;return;}
          pts.push((pen?'L':'M')+tx(Math.min(NI-1,i)).toFixed(1)+' '+yPf(val).toFixed(1));pen=true;
        });
        if(pts.length){
          po+='<path d="'+pts.join(' ')+'" fill="none" stroke="'+color+'" stroke-width="'+(MOBILE?1.5:1.2)+'" opacity=".96"/>';
          hasCurve=true;
          if(useAuc&&arr[0]!=null)po+='<circle cx="'+tx(0).toFixed(1)+'" cy="'+yPf(arr[0]).toFixed(1)+'" r="2.6" fill="'+C.bg+'" stroke="'+color+'" stroke-width="1.3"/>';
        }
        if(isAnc&&s.intra&&s.intra.length){
          var ai=Math.max(0,Math.min(arr.length-firstIdx-1,Math.floor(slotOf(s.m))));
          if(arr[ai+firstIdx]!=null)po+='<circle cx="'+tx(Math.min(NI-1,ai+firstIdx)).toFixed(1)+'" cy="'+yPf(arr[ai+firstIdx]).toFixed(1)+'" r="3.8" fill="'+color+'" stroke="#fff" stroke-width="1"/>';
        }
      });
      if(!hasCurve)po+='<text x="'+(bx+dayW/2)+'" y="'+((plotTop+plotBot)/2+4)+'" text-anchor="middle" font-size="'+fsXml+'" fill="'+C.dim2+'">该日无分时数据</text>';
      /* v272：不在曲线上标注个股名，避免遮盖分时 */
      g+=po;
    }
    /* 每 2.5% 刻度统一标在最右侧 */
    var yPfAll=function(v){return plotBot-((v+lim)/(2*lim))*plotH;};
    for(var vv=-lim;vv<=lim+0.001;vv+=2.5){
      var vy=yPfAll(vv),z0=Math.abs(vv)<0.001;
      g+='<text x="'+(ml+spanW+6)+'" y="'+(vy+3).toFixed(1)+'" font-size="'+fsTick+'" fill="'+(z0?C.gold:(vv>0?C.up:C.down))+'">'+
        (z0?'0%':(vv>0?'+':'')+(+vv.toFixed(1))+'%')+'</text>';
    }
    g+='<text x="'+(ml+6)+'" y="'+(yTrack+trackH+15)+'" font-size="'+fsXml+'" fill="'+C.dim2+'">'+
      '情绪分时 '+n+' 日 ⇔ 个股分时 '+n+' 日逐一对应'+(n%2===1&&anchorK===Math.floor(n/2)?'（中位＝当天）':'（★＝当天）')+' · 涨跌停 ±'+lim+'%'+(useAuc?' · 含 09:30 竞价起点':'')+
      (state.prevEarn?' · 昨日赚钱股 '+peStocks.length+' 只（连续两日换手板）':'')+'</text>';
    g+='</g>';
    svg.insertAdjacentHTML('beforeend',g);
    bindSvg(svg);
  }
  function bindSvg(svg){
    Array.from(svg.querySelectorAll('#atkOverlay .pt')).forEach(function(el){
      var s=ROWS[+el.dataset.row];if(!s)return;
      el.addEventListener('click',function(){toggleStock(s.key);});
    });
  }

  function renderThemes(){
    var sub=$('atkThemesSub');if(sub)sub.textContent='（仅 '+fmtDate(ANCHOR)+' 板块内有连板的题材 · 点击聚焦进攻情况）';
    var max=Math.max.apply(null,THEMES.map(function(t){return t.all;}).concat([1]));
    $('atkThemes').innerHTML=THEMES.map(function(t){
      return '<div class="theme-card '+(state.theme===t.name?'sel':'')+'" data-name="'+esc(t.name)+'">'+
        '<div class="tn">'+esc(t.name)+'<span class="badge">有连板</span></div>'+
        '<div class="meta"><span>冲击 '+t.all+' 只</span><span class="r">涨停 '+t.zt+'</span><span class="g">炸板 '+t.zb+'</span>'+
        '<span class="y">最高 '+t.maxB+'b</span><span>首攻 '+esc(t.firstT||fmtMin(t.first))+'</span></div>'+
        (t.top?'<div style="color:var(--gold);font-weight:700;font-size:11px;margin-top:4px">★ 板块最高连板：'+esc(t.top.name)+' '+(t.top.time||'')+' '+t.top.boards+'b</div>':'')+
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
        (s.kw?'<span class="kw-tag" title="卡位：连板龙头易主（今日最高连板换人）">卡位</span>':'')+
        (s.earn?'<span class="earn-tag" title="赚钱效应股：≥2板非一字涨停">赚</span>':'')+'</td>'+
        '<td>'+(shapeShow(s.shape,s.boards)?'<b style="color:'+(SHAPE_COL[s.shape]||C.txt)+'">'+esc(shapeShow(s.shape,s.boards))+'</b>':'<span class="dim">—</span>')+'</td>'+
        '<td>'+esc(s.theme)+'</td><td>'+s.time+'</td>'+
        '<td><span class="tag '+(s.kind==='zt'?'zt':'zb')+'">'+(s.kind==='zt'?'涨停':'炸板')+'</span></td>'+
        '<td class="y"><b'+(s.isTop?' style="font-size:13px"':'')+'>'+esc(LABELS[s.key])+(s.isTop?' ★':'')+'</b>'+
        (s.note?'<span class="nb-note" title="非连续涨停备注">'+esc(s.note)+'</span>':'')+'</td>'+
        '<td class="'+(s.openpct==null?'dim':col(s.openpct))+'">'+(s.openpct==null?'—':pct(s.openpct))+'</td>'+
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
    var sub='仅 '+fmtDate(ANCHOR)+' · 当前显示 '+list.length+' 只';
    if(state.theme!=='ALL'){
      sub+=' · '+state.theme;
      var _tm=THEME_MAP[state.theme];
      if(_tm&&_tm.prevTop)sub+=' ｜ 上一日最高 '+_tm.prevTop.name+' '+_tm.prevTop.boards+'b'+(+(_tm.prevTop.codes||[]).length>1?' 等'+_tm.prevTop.codes.length+'只':'')+(_tm.kw?'（今日卡位：'+_tm.kwNames.join('/')+'）':'');
    }
    $('atkTblSub').textContent=sub;
    scheduleND();
  }
  function renderPanel(){
    var _y=ANCHOR?ANCHOR.slice(0,4):'',_m=monYear(_y);
    if(_m&&!monApplied[_y]){monApplied[_y]=1;buildRows(ANCHOR);}
    var zt=ROWS.filter(function(s){return s.kind==='zt';}).length,zb=ROWS.length-zt,lb=ROWS.filter(function(s){return s.boards>=2;}).length;
    $('atkChartSub').textContent='· 当天 '+fmtDate(ANCHOR)+' · 冲击涨停 '+ROWS.length+' / 封住 '+zt+' / 炸板 '+zb+' / 连板 '+lb+' / 有连板题材 '+THEMES.length;
    var show=active();
    $('atkFocus').style.display=show?'':'none';
    renderThemes();renderTable();
    drawOverlay(window.FearUI&&window.FearUI.geom);
    var pk=pickedStocks(),codeColor={};
    pk.forEach(function(s){if(!(s.code in codeColor))codeColor[s.code]=PAL[Object.keys(codeColor).length%PAL.length];});
    var legend=pk.length?'<span class="chip">'+pk.map(function(s){return '<i style="background:'+codeColor[s.code]+'"></i>'+esc(s.name)+' '+esc(s.label||'')+(shapeShow(s.shape,s.boards)?' '+esc(shapeShow(s.shape,s.boards)):'')+(s.isPrevEarn?'·昨赚':(s.note?'·'+esc(s.note):''));}).join('</span> <span class="chip">')+'</span> ':'';
    var _pbe=$('atkPrevEarn');if(_pbe)_pbe.classList.toggle('on',state.prevEarn);
    $('atkSelbar').innerHTML=legend||'<span class="dim">勾选明细表、点击个股名称，或点「昨日赚钱股分时」，均在同一张个股分时副图叠加显示</span>';
  }
  function hasDetail(d){
    var D=DB.data;
    return !!(Object.keys(D.dayZT[d]||{}).length||Object.keys(D.ladderFull[d]||{}).length||(D.themeDetail[d]||[]).length);
  }
  function onFearDraw(geom){
    if(!DB||!geom||!geom.days||!geom.days.length)return;
    var newAnchor=geom.anchor||geom.days[geom.days.length-1];
    var fallbackUsed=false;
    if(!hasDetail(newAnchor)){
      for(var i=DB.dates.length-1;i>=0;i--){
        if(hasDetail(DB.dates[i])){newAnchor=DB.dates[i];fallbackUsed=true;break;}
      }
    }
    if(newAnchor!==state.end){state.theme='ALL';state.picked.clear();state.prevEarn=false;}
    state.end=newAnchor;
    state.days=geom.n;state.th=geom.curTh;
    buildRows(state.end);
    Array.from(document.querySelectorAll('.fearth .nday')).forEach(function(b){b.classList.toggle('on',+b.dataset.n===geom.n);});
    renderPanel();
    if(fallbackUsed){
      var cs=$('atkChartSub');
      if(cs)cs.textContent='· 当日明细未生成，回退最近交易日 '+fmtDate(newAnchor)+' · 冲击涨停 '+ROWS.length+' / 封住 '+ROWS.filter(function(s){return s.kind==='zt';}).length+' / 炸板 '+ROWS.filter(function(s){return s.kind!=='zt';}).length+' / 连板 '+ROWS.filter(function(s){return s.boards>=2;}).length+' / 有连板题材 '+THEMES.length;
    }
  }
  function bind(){
    $('atkLabel').onclick=function(){state.labels=!state.labels;$('atkLabel').classList.toggle('on',state.labels);drawOverlay(window.FearUI&&window.FearUI.geom);};
    $('atkAll').onclick=function(){state.theme='ALL';renderPanel();};
    $('atkClear').onclick=function(){state.picked.clear();state.prevEarn=false;renderPanel();};
    $('atkPrevEarn').onclick=function(){
      state.prevEarn=!state.prevEarn;
      if(state.prevEarn){
        var _i=DB.dates.indexOf(ANCHOR),_p=_i>0?DB.dates[_i-1]:'';
        if(_p&&!monYear(_p.slice(0,4)))ensureMonYear(_p.slice(0,4),function(){monApplied={};buildRows(ANCHOR);renderPanel();});
      }
      renderPanel();
    };
    $('atkTop').onclick=function(){
      var pool=ROWS.filter(function(s){return state.theme==='ALL'||s.theme===state.theme;});
      state.picked=new Set(pool.filter(function(s){return s.kind==='zt'&&s.boards>=2;}).map(function(s){return s.key;}));
      renderPanel();
    };
    $('atkEarn').onclick=function(){
      var pool=ROWS.filter(function(s){return state.theme==='ALL'||s.theme===state.theme;});
      state.picked=new Set(pool.filter(function(s){return s.earn;}).map(function(s){return s.key;}));
      renderPanel();
    };
    $('atkSortTime').onclick=function(){state.sort='time';$('atkSortTime').classList.add('on');$('atkSortBoard').classList.remove('on');renderTable();};
    $('atkSortBoard').onclick=function(){state.sort='board';$('atkSortBoard').classList.add('on');$('atkSortTime').classList.remove('on');renderTable();};
  }
  var openWait=0;
  function init(){
    var host=$('attackPanel');if(!host)return;
    var D=window.REVIEW;
    var F=window.FEAR,ND=window.NEXTDAY,IN=window.ATTACK_INTRA;
    if(!D||!F||!ND||!IN){setTimeout(init,300);return;}
    if(!window.ATTACK_OPEN&&openWait++<22){setTimeout(init,300);return;}
    var dates=D.dates.slice(-7);
    FULL_DATES=D.dates.slice();
    ZT_HIST={};
    FULL_DATES.forEach(function(d){
      var zt=D.dayZT[d]||{};
      Object.keys(zt).forEach(function(c){if(!ZT_HIST[c])ZT_HIST[c]={};ZT_HIST[c][d]=1;});
      var lf=D.ladderFull[d]||{};
      Object.keys(lf).forEach(function(th){(lf[th]||[]).forEach(function(x){if(x&&x.code){if(!ZT_HIST[x.code])ZT_HIST[x.code]={};ZT_HIST[x.code][d]=1;}});});
    });
    STAGE={};(D.stages||[]).forEach(function(x){if(x&&x.date)STAGE[x.date]=x.stage||'';});
    DB={dates:FULL_DATES,defaultDate:D.today,data:{
      dayZT:D.dayZT||{},dayZB:D.dayZB||{},themeDetail:D.themeDetail||{},themeAt:D.themeAt||{},
      shapeAll:D.shapeAll||{},ladderFull:D.ladderFull||{},ladders:D.ladders||{},stockTheme:D.stockTheme||{},
      nameMap:D.nameMap||{}
    },fear:{slots:F.mf.slots,mf:{days:{}},zt:{days:{}}},nextDay:{},intraday:IN};
    var codes={};dates.forEach(function(d){Object.keys(DB.data.dayZT[d]||{}).forEach(function(c){codes[c]=1;});Object.keys(DB.data.dayZB[d]||{}).forEach(function(c){codes[c]=1;});});
    Object.keys(ND).forEach(function(c){if(ND[c])DB.nextDay[c]=ND[c];});
    state.end=D.today;
    host.innerHTML=''+
      '<div class="atk-wrap" id="atkWrap">'+
      ' <div class="card atk-card">'+
      '  <div class="card-h"><h2>题材列表 <span id="atkThemesSub" style="font-weight:400;color:var(--dim);font-size:12px"></span></h2>'+
      '   <div class="ctrls">'+
      '    <span id="atkChartSub" style="color:var(--dim);font-size:11.5px"></span>'+
      '    <button id="atkLabel" class="on">名称标记</button><button id="atkAll">全部题材</button>'+
      '   </div>'+
      '  </div>'+
      '  <div class="legend" style="margin-bottom:6px">'+
      '    <span><i class="dot zt"></i>涨停</span><span><i class="dot zb"></i>炸板</span>'+
      '    <span><i class="hl"></i>高亮=赚钱效应股（连续两日换手板≥2b非一字）</span>'+
      '    <span style="color:var(--gold);font-weight:700">金色加粗=板块最高连板</span>'+
      '    <span>名称后：1b/2b=连板数，2b炸=冲击2板炸板 · 非连续涨停备注 N天M板</span>'+
      '    <span style="color:#ff8a97;font-weight:700">卡位=连板龙头易主（同题材最高连板换人）</span>'+
      '  </div>'+
      '  <div id="atkFocus" style="display:none"><div class="selbar" id="atkSelbar" style="margin-bottom:6px"></div></div>'+
      '  <div class="theme-grid" id="atkThemes"></div>'+
      ' </div>'+
      ' <div class="card atk-card">'+
      '  <div class="card-h"><h2>个股明细 <span id="atkTblSub" style="font-weight:400;color:var(--dim);font-size:12px"></span></h2>'+
      '   <div class="ctrls">'+
      '    <button id="atkTop" title="仅勾选当前所选题材内的连板梯队（≥2b涨停）">勾选连板</button><button id="atkEarn" title="仅勾选当前所选题材内的赚钱效应梯队">勾选赚钱效应股</button><button id="atkPrevEarn" title="一键显示上一交易日赚钱效应股（连续两日换手板，≥2b非一字）在昨日与当日的分时">昨日赚钱股分时</button><button id="atkClear">清空勾选</button>'+
      '    <button id="atkSortTime" class="on">按进攻时间</button><button id="atkSortBoard">按板数</button>'+
      '   </div>'+
      '  </div>'+
      '  <div class="scroll"><table><thead><tr>'+
      '   <th style="width:28px">图</th><th>日期</th><th>代码</th><th>名称</th><th>涨停形态</th><th>题材</th><th>进攻时间</th><th>结果</th><th>标记/备注</th>'+
      '   <th title="当日开盘价 / 前收盘 − 1，即集合竞价开盘涨幅">开盘涨幅</th><th>当日收盘</th><th>次日开盘</th><th>次日收盘</th>'+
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
