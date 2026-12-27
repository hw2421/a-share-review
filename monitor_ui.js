/* 市场监控模块 · 山顶洞人复盘（页内子模块，自包含作用域） */
(function(){
  var READY=false;
  function init(){
    if(READY || !window.MONITOR) return;
    READY=true;
    var host=document.getElementById('page-monitor');
    if(!host) return;
    var css="#page-monitor .wrap{\nmax-width:100%;padding:10px 12px 30px\n}\n#page-monitor .sub{\ncolor:var(--dim);font-size:10.5px;margin-bottom:8px\n}\n#page-monitor .sub b{\ncolor:var(--gold)\n}\n#page-monitor .bar{\ndisplay:flex;flex-wrap:wrap;gap:6px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:7px;padding:7px 10px;margin-bottom:7px\n}\n#page-monitor .bar button, #page-monitor .bar select, #page-monitor .bar input{\nbackground:var(--card2);color:var(--text);border:1px solid var(--line);border-radius:4px;padding:4px 9px;font-size:10.5px;outline:none\n}\n#page-monitor .bar button.on{\nbackground:#2a4d82;border-color:#4d84cc;color:#fff;font-weight:700\n}\n#page-monitor .bar input{\nwidth:130px\n}\n#page-monitor .bar label{\ndisplay:flex;align-items:center;gap:3px;color:var(--dim);font-size:10.5px;cursor:pointer\n}\n#page-monitor .bar .spacer{\nflex:1\n}\n#page-monitor .legend{\nbackground:var(--card);border:1px solid var(--line);border-radius:7px;padding:6px 10px;margin-bottom:7px;max-height:82px;overflow:auto\n}\n#page-monitor .legend .lh{\ncolor:var(--dim);font-size:10px;margin-bottom:4px\n}\n#page-monitor .legend button{\nbackground:transparent;border:1px solid var(--line);border-radius:3px;color:var(--text);padding:1px 6px;margin:0 4px 4px 0;font-size:9.5px;cursor:pointer\n}\n#page-monitor .legend button.on{\nborder-color:var(--gold);background:rgba(240,185,11,.14)\n}\n#page-monitor .legend i{\ndisplay:inline-block;width:8px;height:8px;border-radius:2px;margin-right:4px;vertical-align:middle\n}\n#page-monitor .note{\ncolor:var(--dim2);font-size:9.5px;margin-bottom:7px;line-height:1.6\n}\n#page-monitor .tblbox{\noverflow:auto;border:1px solid var(--line);border-radius:7px;background:var(--card);max-height:82vh\n}\n#page-monitor .mtable{\nwidth:1654px;border-collapse:separate;border-spacing:0;table-layout:fixed;font-size:9.5px\n}\n#page-monitor .mtable th{\nposition:sticky;top:0;z-index:20;color:var(--dim);font-weight:600;text-align:left;padding:5px 4px;\n  border:1px solid var(--line);border-bottom:2px solid #35507a;background:var(--card2);white-space:nowrap\n}\n#page-monitor .mtable td{\npadding:3px 4px;border:1px solid rgba(120,140,170,.22);white-space:normal;word-break:break-word;\n  overflow-wrap:anywhere;line-height:1.45;vertical-align:top\n}\n#page-monitor .mtable td.num, #page-monitor .mtable td.stk-cell{\nwhite-space:nowrap\n}\n#page-monitor .mtable .num{\nfont-variant-numeric:tabular-nums\n}\n#page-monitor tr:nth-child(even) td{\nbackground:rgba(255,255,255,.01)\n}\n#page-monitor tr:hover td{\nbackground:rgba(61,139,255,.05)\n}\n#page-monitor .mtable thead th.fcol, #page-monitor .mtable tbody td.fcol{\nposition:sticky;left:0;z-index:5;background:var(--card)\n}\n#page-monitor .mtable thead th.fcol{\nz-index:25\n}\n#page-monitor .mtable td.fcol{\ntext-align:center\n}\n#page-monitor .mtable .dt{\ncolor:var(--text);font-weight:800;font-size:10.5px;font-variant-numeric:tabular-nums\n}\n#page-monitor .mtable .stg2{\ndisplay:inline-block;margin-left:3px;border-radius:3px;padding:0 3px;font-size:8.5px;font-weight:700;white-space:nowrap\n}\n#page-monitor .mtable .stg2.hot{\ncolor:#fff\n}\n#page-monitor .mtable .stg2.cold{\nbackground:transparent;border:1px solid var(--line);color:var(--dim)\n}\n#page-monitor .tdate .dfear, #page-monitor .dt-cell .dfear{\ndisplay:block;font-size:8px;line-height:1.2;margin-top:1px;font-weight:800;white-space:nowrap;cursor:pointer\n}\n#page-monitor .tdate .dfear:hover{\ntext-decoration:underline;filter:brightness(1.2)\n}\n#page-monitor .mtable .sup-cell{\ncursor:pointer\n}\n#page-monitor .mtable td.sup-cell:hover{\nbackground:rgba(240,185,11,.10)\n}\n#page-monitor .mtable .sup-compress{\ndisplay:inline-block;margin-left:3px;padding:0 3px;border:1px solid rgba(46,189,133,.5);border-radius:3px;color:#2ebd85;font-size:8.5px;font-weight:800\n}\n#page-monitor .mtable td.stk-cell{\ncursor:pointer\n}\n#page-monitor .mtable td.stk-cell:hover{\nbackground:rgba(61,139,255,.12)\n}\n#page-monitor .mtable td.stat-cell{\nfont-size:9px;line-height:1.5\n}\n#page-monitor .mtable .stat-lg{\ncolor:var(--dim2);margin-right:2px\n}\n#page-monitor .mtable .stat-v{\ncursor:pointer;border-bottom:1px dotted transparent;padding:0 1px;border-radius:2px\n}\n#page-monitor .mtable .stat-v:hover{\nborder-bottom-color:currentColor;background:rgba(255,255,255,.08)\n}\n#page-monitor .mtable .stat-sep{\ncolor:var(--dim2);margin:0 2px\n}\n#page-monitor .mtable .stat-row{\ndisplay:inline-block\n}\n#page-monitor .mtable .pe-v{\ncursor:pointer;border-bottom:1px dotted transparent\n}\n#page-monitor .mtable .pe-v:hover{\nborder-bottom-color:currentColor\n}\n#page-monitor .c-up{\ncolor:var(--up)\n}\n#page-monitor .c-down{\ncolor:var(--down)\n}\n#page-monitor .c-gold{\ncolor:var(--gold)\n}\n#page-monitor .lead-name{\ncolor:#f5455c!important;font-weight:800\n}\n#page-monitor em.sp{\nfont-style:normal;font-size:8.5px;margin-left:2px;border-radius:2px;padding:0 3px;font-weight:700;white-space:nowrap;display:inline-block\n}\n#page-monitor .sp.sp-yz{\nbackground:rgba(245,69,92,.24);color:#ff9aa8\n}\n#page-monitor .sp.sp-yz-star{\nbackground:rgba(245,69,92,.34);color:#ffc2cc;border:1px solid var(--gold);font-weight:800\n}\n#page-monitor .sp.sp-dt{\nbackground:rgba(165,94,234,.24);color:#d9b8ff\n}\n#page-monitor .sp.sp-pt{\nbackground:rgba(61,139,255,.2);color:#9fc6ff\n}\n#page-monitor .sp.sp-lt{\nbackground:rgba(46,189,133,.22);color:#8ce3bf\n}\n#page-monitor .sp.sp-zq{\nbackground:rgba(255,122,69,.22);color:#ffbd9e\n}\n#page-monitor .sp.sp-dk{\nbackground:#26303f;color:#ffffff\n}\n#page-monitor .sp.sp-zt{\nbackground:rgba(240,185,11,.22);color:#f6db86\n}\n#page-monitor .sp.sp-zb{\nbackground:rgba(245,69,92,.18);color:#ff8b9a;border:1px solid rgba(245,69,92,.45)\n}\n#page-monitor .nmlist{\ndisplay:flex;flex-wrap:wrap;gap:2px 6px;align-items:baseline\n}\n#page-monitor .nm{\ndisplay:inline-block;cursor:pointer;white-space:nowrap;line-height:1.45\n}\n#page-monitor .nm.bold{\nfont-weight:800;text-decoration:underline;text-decoration-color:var(--gold);text-underline-offset:2px\n}\n#page-monitor .nm.hit{\nbackground:rgba(240,185,11,.18);border-radius:3px;padding:0 2px\n}\n#page-monitor .nm .hb{\nfont-style:normal;font-size:8px;font-weight:700;margin-left:2px;color:var(--gold)\n}\n#page-monitor .nm .zb{\nfont-style:normal;font-size:8px;font-weight:800;margin-left:2px;color:#ff8b9a\n}\n#page-monitor .empty{\ncolor:var(--dim2);font-size:9px\n}\n#page-monitor .eg{\ndisplay:block;margin:0 0 3px 0;line-height:1.55\n}\n#page-monitor .eg .gt{\nfont-weight:800;font-size:9px;display:inline-block;margin-right:2px;cursor:pointer;text-decoration:underline dotted rgba(255,255,255,.35)\n}\n#page-monitor .eg .ztc{\nfont-weight:700;font-size:8.5px;margin-left:3px;padding:0 3px;border-radius:2px;background:rgba(0,0,0,.28);color:#fff;white-space:nowrap\n}\n#page-monitor .lim-cell{\ntext-align:center;font-size:9.5px;white-space:nowrap\n}\n#page-monitor .lim-cell b{\nfont-size:10.5px;color:var(--text)\n}\n#page-monitor .lim-cell span{\nfont-size:8.5px\n}\n#page-monitor .eg .es{\ndisplay:inline-block;margin:0 5px 1px 0;font-size:9.5px;cursor:pointer;white-space:nowrap\n}\n#page-monitor .eg .es.bold{\nfont-weight:800\n}\n#page-monitor .sep{\ncolor:var(--dim2);margin:0 1px\n}\n#page-monitor .tcards{\ndisplay:flex;flex-wrap:nowrap;gap:3px;overflow-x:auto;padding:1px 0;cursor:grab\n}\n#page-monitor .tcards::-webkit-scrollbar{\nheight:4px\n}\n#page-monitor .tcards::-webkit-scrollbar-thumb{\nbackground:#26314a;border-radius:2px\n}\n#page-monitor .tcards.dragging{\ncursor:grabbing;user-select:none\n}\n#page-monitor .tcard{\ndisplay:inline-flex;flex-direction:column;align-items:flex-start;flex:0 0 auto;box-sizing:border-box;width:66px;\n  border-radius:4px;padding:2px 4px;cursor:pointer;border:1px solid rgba(255,255,255,.14);\n  font-size:8.5px;line-height:1.2;color:#151a21;transition:opacity .15s\n}\n#page-monitor .tcard.earn{\nbox-shadow:inset 0 0 0 2px #f0b90b,0 0 8px rgba(240,185,11,.35)\n}\n#page-monitor .tcard.full{\nborder-color:var(--gold)!important;box-shadow:0 0 0 1px var(--gold),0 0 8px rgba(240,185,11,.45)\n}\n#page-monitor .tcard.dim{\nopacity:.14\n}\n#page-monitor .tcard .r1, #page-monitor .tcard .r2, #page-monitor .tcard .r3, #page-monitor .tcard .r4{\ndisplay:flex;align-items:center;gap:2px;max-width:100%;line-height:1.25;flex-wrap:wrap\n}\n#page-monitor .tcard .nm{\nfont-weight:700;font-size:9px;max-width:100%;white-space:normal;word-break:break-all;line-height:1.25;\n  letter-spacing:.2px;border-bottom:1px solid rgba(21,26,33,.26);padding-bottom:1px\n}\n#page-monitor .tcard .ct{\nfont-weight:600;font-size:8px;white-space:nowrap\n}\n#page-monitor .tcard .stt{\ndisplay:inline-block;background:rgba(0,0,0,.28);color:#fff;border-radius:3px;padding:0 3px;font-size:7.5px;white-space:nowrap\n}\n#page-monitor .tcard .brkt{\ndisplay:inline-block;background:rgba(46,189,133,.9);color:#06281c;border-radius:3px;padding:0 3px;font-size:7.5px;font-weight:800;white-space:nowrap;margin-left:2px\n}\n#page-monitor .tcard .ld{\nfont-weight:800;font-size:8px;max-width:100%;white-space:normal;word-break:break-all;line-height:1.25\n}\n#page-monitor .tcard .ld em{\nfont-style:normal;font-weight:500;font-size:7.5px;margin-left:1px\n}\n#page-monitor .tcard .lad{\nfont-variant-numeric:tabular-nums;font-weight:700;font-size:7.5px;white-space:normal;word-break:break-all;\n  cursor:pointer;text-decoration:underline dotted rgba(255,255,255,.45);text-underline-offset:2px\n}\n#page-monitor .tcard .lad:hover{\ncolor:#fff\n}\n#page-monitor .tcard .src-ths{\nfont-size:7px\n}\n#page-monitor .mmask{\ndisplay:none;position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:98\n}\n#page-monitor .mpop{\ndisplay:none;position:fixed;z-index:99;background:#131c2c;border:1px solid #46629a;border-radius:9px;\n  box-shadow:0 18px 52px rgba(0,0,0,.72);width:min(1020px,96vw);max-height:88vh;overflow:auto;padding:12px 14px;font-size:11px\n}\n#page-monitor .bw-close{\nposition:absolute;top:8px;right:10px;z-index:5;background:#8a2233;border:1px solid #f5455c;color:#fff;\n  font-size:11px;font-weight:800;padding:2px 8px;border-radius:4px;cursor:pointer\n}\n#page-monitor .mpop h4{\nmargin:0 0 6px;font-size:14px;color:#fff;padding-right:70px\n}\n#page-monitor .mpop .ph{\ncolor:var(--dim);font-size:10px;margin-bottom:8px;line-height:1.65\n}\n#page-monitor .mpop .ph b{\ncolor:var(--text)\n}\n#page-monitor .kv{\ndisplay:flex;flex-wrap:wrap;gap:5px;margin:6px 0 9px\n}\n#page-monitor .kv span{\nbackground:var(--card2);border:1px solid var(--line);border-radius:4px;padding:2px 6px;font-size:10px\n}\n#page-monitor .kv span b{\ncolor:#fff\n}\n#page-monitor .lrow{\ndisplay:flex;align-items:flex-start;gap:8px;border-top:1px solid #25334d;padding:5px 0\n}\n#page-monitor .lbd{\nwidth:78px;flex:none;color:var(--gold);font-weight:700;font-size:10.5px\n}\n#page-monitor .lbd em{\ndisplay:inline-block;font-style:normal;font-size:9px;color:var(--dim);margin-left:3px\n}\n#page-monitor .lbd em.lead{\ncolor:var(--up)\n}\n#page-monitor .lstk{\nflex:1;display:flex;flex-wrap:wrap;gap:4px\n}\n#page-monitor .lstk .s{\npadding:2px 6px;border-radius:4px;background:rgba(255,255,255,.04);border:1px solid currentColor;font-size:10.5px;cursor:pointer;white-space:nowrap\n}\n#page-monitor .lstk .s.zb{\nborder-style:dashed;background:rgba(245,69,92,.09)\n}\n#page-monitor .lstk .s.hit{\nbox-shadow:0 0 0 2px rgba(240,185,11,.8);background:rgba(240,185,11,.12)\n}\n#page-monitor .lstk .s b{\nfont-weight:400\n}\n#page-monitor .lstk .s b.bold{\nfont-weight:800\n}\n#page-monitor .lfoot{\nmargin-top:8px;padding-top:6px;border-top:1px solid #25334d;color:var(--dim);font-size:9.5px;line-height:1.6\n}\n#page-monitor .tline{\nwidth:100%;border-collapse:collapse;font-size:10px;margin-top:6px\n}\n#page-monitor .tline th, #page-monitor .tline td{\nborder-bottom:1px solid #25334d;padding:4px 6px;text-align:left\n}\n#page-monitor .tline th{\ncolor:var(--dim);background:var(--card2)\n}\n#page-monitor .stg4{\ndisplay:inline-block;border-radius:3px;padding:0 4px;font-size:9.5px;font-weight:700;white-space:nowrap\n}\n#page-monitor .stg-启动{\ncolor:#f2f6ff\n}\n#page-monitor .stg-加强{\ncolor:#f5455c\n}\n#page-monitor .stg-转弱{\ncolor:#2ebd85\n}\n#page-monitor .stg-反复{\ncolor:#f0b90b\n}\n#page-monitor .lstk .s.hi5{\nbackground:rgba(240,185,11,.16);box-shadow:0 0 0 1px rgba(240,185,11,.72);border-radius:3px;padding:0 3px\n}\n#page-monitor .h5b{\ncolor:#ffd24a;font-size:8.5px;margin-left:2px;font-weight:800;white-space:nowrap\n}\n#page-monitor .tcard .hi5t{\nbackground:rgba(0,0,0,.3);color:#ffe08a;border:1px solid rgba(240,185,11,.72);border-radius:2px;padding:0 3px;font-size:8px;font-weight:800;margin-left:3px;white-space:nowrap\n}\n#page-monitor .hi5-sum{\ndisplay:inline-block;background:rgba(240,185,11,.15);border:1px solid rgba(240,185,11,.55);color:#ffd24a;border-radius:3px;padding:1px 6px;font-size:10px;margin-left:5px\n}\n#page-monitor .mc{\nmargin-top:10px;border-top:1px solid #35507a;padding-top:9px\n}\n#page-monitor .mc-hd{\nfont-size:12px;color:#fff;font-weight:800;margin-bottom:7px\n}\n#page-monitor .mc-tag{\nfont-size:9px;color:var(--dim);font-weight:400;margin-left:6px\n}\n#page-monitor .mc-bar{\ndisplay:flex;flex-wrap:wrap;gap:5px;align-items:center;margin-bottom:7px\n}\n#page-monitor .mc-bar button, #page-monitor .mc-quick{\nbackground:var(--card2);color:var(--text);border:1px solid var(--line);border-radius:4px;padding:3px 8px;font-size:10px;cursor:pointer\n}\n#page-monitor .mc-bar button.on{\nbackground:#2a4d82;border-color:#4d84cc;color:#fff;font-weight:700\n}\n#page-monitor .mc-lb{\ncolor:var(--dim);font-size:10px;margin-right:2px\n}\n#page-monitor .mc-sep{\nwidth:1px;height:14px;background:var(--line);margin:0 4px\n}\n#page-monitor .mc-kopt{\ndisplay:inline-flex;gap:5px;align-items:center\n}\n#page-monitor .mc-pick{\ndisplay:flex;flex-wrap:wrap;gap:5px;align-items:center;background:rgba(255,255,255,.02);border:1px solid var(--line);border-radius:5px;padding:5px 7px;margin-bottom:7px\n}\n#page-monitor .mc-picklist{\ndisplay:flex;flex-wrap:wrap;gap:4px;flex:1\n}\n#page-monitor .mc-item{\ndisplay:inline-flex;align-items:center;gap:3px;font-size:9.5px;color:var(--text);background:var(--card2);border:1px solid var(--line);border-radius:3px;padding:2px 5px;cursor:pointer\n}\n#page-monitor .mc-item.main{\nborder-color:#ffd24a;color:#ffd24a\n}\n#page-monitor .mc-item.hi5{\nborder-color:rgba(240,185,11,.65);background:rgba(240,185,11,.1)\n}\n#page-monitor .mc-item em{\ncolor:var(--dim2);font-style:normal;font-size:8.5px\n}\n#page-monitor .mc-h5{\ncolor:#ffd24a;font-size:8px\n}\n#page-monitor .mc-zb{\ncolor:#f5455c;font-size:8px\n}\n#page-monitor .mc-sub{\ncolor:var(--dim);font-size:9.5px;margin:4px 0 2px\n}\n#page-monitor .mc canvas{\ndisplay:block;background:#0e1623;border:1px solid #25334d;border-radius:4px\n}\n#page-monitor .mc-foot{\ncolor:var(--dim2);font-size:9px;margin-top:4px\n}\n#page-monitor .wrap, #page-monitor .mwrap{\n--dim:#ffffff;--dim2:#ffffff;--text:#ffffff\n}\n#page-monitor .mc-modebar{\nposition:sticky;top:0;z-index:30;display:flex;flex-wrap:wrap;gap:6px;align-items:center;\n  background:#0f1a2c;border:1px solid #35507a;border-radius:7px;padding:7px 10px;margin-bottom:8px;\n  box-shadow:0 4px 14px rgba(0,0,0,.45)\n}\n#page-monitor .mc-modebar .mc-mtt{\nfont-size:12px;font-weight:800;color:#fff;margin-right:4px\n}\n#page-monitor .mc-modebar .mc-modebtn{\nbackground:#172033;color:#fff;border:1px solid #35507a;border-radius:5px;\n  padding:6px 12px;font-size:12px;font-weight:700;cursor:pointer\n}\n#page-monitor .mc-modebar .mc-modebtn.on{\nbackground:#2a4d82;border-color:#6aa6ff;color:#fff;box-shadow:0 0 0 1px #6aa6ff\n}\n#page-monitor .mc-modebar .mc-mhint{\nmargin-left:auto;font-size:11px;color:#fff\n}\n#page-monitor .mode-pc{\nfont-size:14px\n}\n#page-monitor .mode-pc h1{\nfont-size:23px\n}\n#page-monitor .mode-pc h1 small{\nfont-size:13px\n}\n#page-monitor .mode-pc .sub{\nfont-size:13px\n}\n#page-monitor .mode-pc .bar{\npadding:9px 12px;gap:8px\n}\n#page-monitor .mode-pc .bar button, #page-monitor .mode-pc .bar select, #page-monitor .mode-pc .bar input{\nfont-size:13px;padding:6px 12px\n}\n#page-monitor .mode-pc .bar input{\nwidth:170px\n}\n#page-monitor .mode-pc .bar label{\nfont-size:13px\n}\n#page-monitor .mode-pc #cnt{\nfont-size:13px!important\n}\n#page-monitor .mode-pc .legend{\npadding:8px 12px;max-height:120px\n}\n#page-monitor .mode-pc .legend .lh{\nfont-size:12px\n}\n#page-monitor .mode-pc .legend button{\nfont-size:12px;padding:3px 9px;margin:0 6px 6px 0\n}\n#page-monitor .mode-pc .note{\nfont-size:12px\n}\n#page-monitor .mode-pc .mtable{\nfont-size:12.5px\n}\n#page-monitor .mode-pc .mtable th{\nfont-size:12.5px;padding:8px 6px\n}\n#page-monitor .mode-pc .mtable td{\nfont-size:12.5px;padding:6px 6px;line-height:1.55\n}\n#page-monitor .mode-pc .mtable .dt{\nfont-size:13px\n}\n#page-monitor .mode-pc .mtable .stg2{\nfont-size:11px\n}\n#page-monitor .mode-pc .tdate .dfear, #page-monitor .mode-pc .dt-cell .dfear{\nfont-size:10.5px\n}\n#page-monitor .mode-pc .mtable .sup-compress{\nfont-size:10.5px\n}\n#page-monitor .mode-pc .mtable td.stat-cell{\nfont-size:12px\n}\n#page-monitor .mode-pc .mtable .stat-lg, #page-monitor .mode-pc .mtable .stat-sep{\nfont-size:11px\n}\n#page-monitor .mode-pc .nm .hb, #page-monitor .mode-pc .nm .zb, #page-monitor .mode-pc em.sp{\nfont-size:10.5px\n}\n#page-monitor .mode-pc .eg .gt, #page-monitor .mode-pc .eg .ztc, #page-monitor .mode-pc .eg .es{\nfont-size:11.5px\n}\n#page-monitor .mode-pc .lim-cell{\nfont-size:12.5px\n}\n#page-monitor .mode-pc .lim-cell b{\nfont-size:13.5px\n}\n#page-monitor .mode-pc .lim-cell span{\nfont-size:11px\n}\n#page-monitor .mode-pc .tcard{\nwidth:92px;font-size:11px;padding:4px 6px\n}\n#page-monitor .mode-pc .tcard .nm{\nfont-size:12px\n}\n#page-monitor .mode-pc .tcard .ct, #page-monitor .mode-pc .tcard .ld, #page-monitor .mode-pc .tcard .lad{\nfont-size:10px\n}\n#page-monitor .mode-pc .tcard .stt, #page-monitor .mode-pc .tcard .brkt, #page-monitor .mode-pc .tcard .hi5t{\nfont-size:9.5px\n}\n#page-monitor .mode-pc .mpop{\nfont-size:13px;width:min(1100px,97vw)\n}\n#page-monitor .mode-pc .mpop h4{\nfont-size:17px\n}\n#page-monitor .mode-pc .mpop .ph, #page-monitor .mode-pc .kv span, #page-monitor .mode-pc .lbd, #page-monitor .mode-pc .lstk .s, #page-monitor .mode-pc .lfoot, #page-monitor .mode-pc .tline{\nfont-size:12.5px\n}\n#page-monitor .mode-pc .mc-hd{\nfont-size:15px\n}\n#page-monitor .mode-pc .mc-tag, #page-monitor .mode-pc .mc-lb, #page-monitor .mode-pc .mc-sub, #page-monitor .mode-pc .mc-bar button, #page-monitor .mode-pc .mc-quick, #page-monitor .mode-pc .mc-item, #page-monitor .mode-pc .mc-foot, #page-monitor .mode-pc .hi5-sum{\nfont-size:12px\n}\n#page-monitor .mode-mobile .wrap{\npadding:6px 6px 24px\n}\n#page-monitor .mode-mobile h1{\nfont-size:17px\n}\n#page-monitor .mode-mobile h1 small{\nfont-size:10px\n}\n#page-monitor .mode-mobile .sub{\nfont-size:11px\n}\n#page-monitor .mode-mobile .bar{\npadding:6px;gap:4px\n}\n#page-monitor .mode-mobile .bar button, #page-monitor .mode-mobile .bar select, #page-monitor .mode-mobile .bar input{\nfont-size:11px;padding:4px 6px\n}\n#page-monitor .mode-mobile .bar input{\nwidth:96px\n}\n#page-monitor .mode-mobile .bar label{\nfont-size:11px\n}\n#page-monitor .mode-mobile .legend{\npadding:5px 7px;max-height:70px\n}\n#page-monitor .mode-mobile .legend .lh, #page-monitor .mode-mobile .legend button{\nfont-size:10px\n}\n#page-monitor .mode-mobile .note{\nfont-size:10px\n}\n#page-monitor .mode-mobile .tblbox{\nmax-height:78vh;-webkit-overflow-scrolling:touch\n}\n#page-monitor .mode-mobile .mtable{\nfont-size:10.5px\n}\n#page-monitor .mode-mobile .mtable th{\nfont-size:10px;padding:4px 3px\n}\n#page-monitor .mode-mobile .mtable td{\nfont-size:10.5px;padding:3px 3px\n}\n#page-monitor .mode-mobile .tcard{\nwidth:62px;font-size:8.5px\n}\n#page-monitor .mode-mobile .tcard .nm{\nfont-size:9.5px\n}\n#page-monitor .mode-mobile .mpop{\nwidth:98vw;max-height:94vh;left:1vw;top:3vh;padding:10px;font-size:11px\n}\n#page-monitor .mode-mobile .mpop h4{\nfont-size:14px\n}\n#page-monitor .mode-mobile .mc canvas{\nmax-width:100%\n}\n#page-monitor .bar input::placeholder{\ncolor:#fff;opacity:1\n}\n#page-monitor .mode-mobile .mc-picklist{\nwidth:100%;flex:1 1 100%\n}\n#page-monitor .mode-mobile .mc-modebar .mc-mhint{\nmargin-left:0\n}";
    var st=document.createElement('style'); st.id='monitor-ui-css'; st.textContent=css;
    document.head.appendChild(st);
    host.innerHTML="<div class=\"mwrap\">\n<div class=\"mc-modebar\"><span class=\"mc-mtt\">显示模式</span><button class=\"mc-modebtn on\" data-mode=\"pc\">电脑模式（大字）</button><button class=\"mc-modebtn\" data-mode=\"mobile\">手机模式（适配手机屏幕）</button><span class=\"mc-mhint\">切换后自动记住选择 · 日K/分时随窗口自适应</span></div>\n<h1>市场监控明细表 <small>接力情绪 × 题材炒作合并 · 涨跌停统计</small></h1>\n<div class=\"sub\">同花顺官方API口径（涨跌停/炸板池剔除ST + 不复权日K）· 覆盖 <b id=\"mrng\"></b> · 点击任意个股浮窗显示日K(含成交量)/分时图/勾选叠加与题材梯队；题材卡片角标 ↑5% N 为该题材当日高开≥5%个股数，明细内金色高亮</div>\n<div class=\"bar\">\n  <span id=\"mrngbtns\"></span>\n  <select id=\"mthemeSel\"><option value=\"\">全部题材</option></select>\n  <input id=\"mq\" placeholder=\"搜索个股/代码\">\n  <label><input type=\"checkbox\" id=\"monlyBold\"> 只看次日连板加粗</label>\n  <span class=\"spacer\"></span>\n  <span id=\"mcnt\" style=\"color:var(--dim);font-size:10.5px\"></span>\n</div>\n<div class=\"legend\"><div class=\"lh\">题材固定色图例（点击只看该题材，再点取消）</div><div id=\"mlg\"></div></div>\n<div class=\"note\">日期右侧 <b>2 列</b>为同花顺当日涨停/跌停家数（括号为较上一交易日增减）；其后复制山顶洞人接力情绪明细表（阶段/情绪温度、空间压制、空间龙头、当日板数、昨板晋级率、昨板均溢价、昨赚钱均涨）；再后为 2板 / 3板 / 4板及以上 / 每日赚钱效应股，个股以<b>顿号</b>隔开、先按高度再按涨停时间升序，<b>4板及以上与赚钱效应股名称后标连板高度</b>，赚钱效应题材后仅写该题材涨停数，次日继续连板加粗并往前追溯；最后一列为题材炒作横向卡片（一个题材一个单元格，★赚=有赚钱效应题材，金框=梯队完整）。<b>炸板股在题材梯队列表中展示</b>（点击个股/梯队查看，带「炸板」标记与开收涨幅）。所有个股颜色跟随题材固定色。</div>\n<div class=\"tblbox\"><table class=\"mtable\" id=\"mT\">\n<colgroup>\n<col style=\"width:74px\"><col style=\"width:76px\"><col style=\"width:76px\"><col style=\"width:66px\"><col style=\"width:112px\"><col style=\"width:94px\">\n<col style=\"width:110px\"><col style=\"width:110px\"><col style=\"width:66px\"><col style=\"width:108px\">\n<col style=\"width:108px\"><col style=\"width:128px\"><col style=\"width:190px\"><col style=\"width:430px\">\n</colgroup>\n<thead><tr>\n<th class=\"fcol\">日期</th><th>涨停（较昨）</th><th>跌停（较昨）</th><th>空间压制</th><th>空间龙头（连板）</th><th>当日板数</th>\n<th>昨板晋级率</th><th>昨板均溢价</th><th>昨赚钱均涨</th>\n<th>2板</th><th>3板</th><th>4板及以上</th><th>每日赚钱效应股</th><th>题材炒作（横向 · 一题材一格）</th>\n</tr></thead><tbody id=\"mtb\"></tbody></table></div>\n</div>\n<div class=\"mmask\" id=\"mmask\"></div>\n<div class=\"mpop\" id=\"mpop\"><button class=\"bw-close\" id=\"mpopx\">✕ 关闭</button><div id=\"popc\"></div></div>";
    
var MON=window.MONITOR;;
var DAYS=MON.days,COLORS=MON.colors,RANKS=MON.ranks,C=MON.color;
var STAGE_SOLID={'节点':'#9fe3e0','补涨':'#ffd24a','突破':'#f5455c','主升':'#a55eea'};
var STAGE_TXT={'节点':'#1f4f4c','补涨':'#5a4300','突破':'#fff','主升':'#fff'};
var RELAY_LB_COLOR={'2':C.blue,'3':C.gold,'4p':C.up};
var RANGE=30,THEME='',QUERY='',ONLYBOLD=false;
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function col(th){return th&&th!=='未归类'?(COLORS[th]||'#8ba0c0'):'#7c8aa3';}
function pct(v){if(v==null||isNaN(v))return '<span style="color:var(--dim2)">—</span>';var c=v>0?'c-up':(v<0?'c-down':'');return '<span class="'+c+'">'+(v>0?'+':'')+Number(v).toFixed(2)+'%</span>';}
function limCell(n,diff){if(n==null)return '<td class="lim-cell num" style="color:var(--dim2)">—</td>';var dd=(diff==null?'':'(<span class="'+(diff>0?'c-up':(diff<0?'c-down':''))+'">'+(diff>0?'+':'')+diff+'</span>)');return '<td class="lim-cell num" title="同花顺口径 · 较上一交易日 '+(diff==null?'无对比':(diff>0?'+':'')+diff)+' 家"><b>'+n+'</b> '+dd+'</td>';}
var SP_CLS={'一字':'sp-yz-star','赚T':'sp-zq','赚钱':'sp-zq','地天':'sp-dt','普通':'sp-pt','长腿':'sp-lt','低开':'sp-dk','炸板':'sp-zb'};
function shCls(s){return SP_CLS[s]||'sp-pt';}
function shName(s){return s==='赚T'?'赚钱':(s||'');}
function fmtDate(d){return d.slice(5);}
function initBar(){
  document.getElementById('mrng').textContent=DAYS[0].f+' ~ '+DAYS[DAYS.length-1].f+'（'+DAYS.length+'个交易日）';
  var bs=[[30,'近30日'],[60,'近60日'],[90,'近90日'],[9999,'2026全年']];
  document.getElementById('mrngbtns').innerHTML=bs.map(function(x){return '<button data-n="'+x[0]+'" class="'+(RANGE===x[0]?'on':'')+'">'+x[1]+'</button>';}).join('');
  document.querySelectorAll('#mrngbtns button').forEach(function(b){b.onclick=function(){RANGE=+b.dataset.n;render();};});
  var sel=document.getElementById('mthemeSel');
  sel.innerHTML='<option value="">全部题材</option>'+Object.keys(RANKS).sort(function(a,b){return RANKS[a]-RANKS[b];}).map(function(k){return '<option value="'+esc(k)+'">'+esc(k)+'</option>';}).join('');
  sel.onchange=function(){THEME=sel.value;render();};
  document.getElementById('mq').oninput=function(){QUERY=this.value.trim();render();};
  document.getElementById('monlyBold').onchange=function(){ONLYBOLD=this.checked;render();};
  document.getElementById('mpopx').onclick=closePop;document.getElementById('mmask').onclick=closePop;
}
function mkLegend(list){
  var m={};list.forEach(function(d){d.tcards.forEach(function(t){m[t.n]=(m[t.n]||0)+1;});});
  var keys=Object.keys(m).sort(function(a,b){return m[b]-m[a]||RANKS[a]-RANKS[b];}).slice(0,60);
  document.getElementById('mlg').innerHTML=keys.map(function(k){
    return '<button data-th="'+esc(k)+'" class="'+(THEME===k?'on':'')+'"><i style="background:'+col(k)+'"></i>'+esc(k)+' <span style="color:var(--dim2)">'+m[k]+'</span></button>';
  }).join('');
  document.querySelectorAll('#mlg button').forEach(function(b){b.onclick=function(){
    THEME=(THEME===b.dataset.th?'':b.dataset.th);document.getElementById('mthemeSel').value=THEME;render();};});
}
function match(r){
  if(THEME&&r.th!==THEME)return false;
  if(ONLYBOLD&&!r.bold)return false;
  if(QUERY&&r.n.indexOf(QUERY)<0&&r.c.indexOf(QUERY)<0)return false;
  return true;
}
/* 列表个股：只显示名称（4板及以上、赚钱效应股附连板高度标记） */
function nmHtml(r,d,extra,allHb){
  var c=col(r.th),b=r.bold?' bold':'';
  var tip=r.n+' · '+r.b+'板 · '+r.th+(r.t?' · '+r.t:'')+' · 形态 '+(r.sh||'—')+
          ' · 开'+(r.op==null?'—':r.op+'%')+' 收'+(r.cl==null?'—':r.cl+'%')+(r.bold?' · 次日继续连板':'')+'｜点击查看个股详情与当日题材梯队';
  return '<span class="nm'+b+(extra||'')+'" style="color:'+c+'" data-c="'+r.c+'" data-n="'+esc(r.n)+'" data-d="'+d+'" data-th="'+esc(r.th)+'" title="'+esc(tip)+'">'+
    esc(r.n)+((allHb||r.b>=4)?'<em class="hb">'+r.b+'板</em>':'')+(r.zb?'<em class="zb">炸</em>':'')+'</span>';
}
function joinNm(arr,d,allHb){
  return arr.map(function(r){return nmHtml(r,d,'',allHb);}).join('<span class="sep">、</span>')||'<span class="empty">—</span>';
}
function statCells(d){
  if(!d.cur)return '<td>—</td><td>—</td><td>—</td>';
  var f=(obj,cls,k)=>['2','3','4p'].map(function(g,i){
    var lb=['2板','3板','4+'][i],v=obj[g],c=cls?(cls[g]||''):'';
    return '<span class="stat-row">'+(i?'<span class="stat-sep">·</span>':'')+
      '<span class="stat-lg" style="color:'+RELAY_LB_COLOR[g]+'">'+lb+'</span>'+
      '<span class="stat-v '+c+'" data-t="'+d.d+'" data-g="'+g+'" data-k="'+k+'" title="点击看个股明细">'+esc(v)+'</span></span>';
  }).join('');
  return '<td class="stat-cell">'+f(d.cur,'','cur')+'</td>'+
         '<td class="stat-cell">'+f(d.promo,d.promoC,'promo')+'</td>'+
         '<td class="stat-cell">'+f(d.avg,d.avgC,'avg')+'</td>';
}
function fearTag(d){
  var f=d.fear; if(!f)return '';
  return '<span class="dfear" data-d="'+d.d+'" style="color:'+f.color+'" title="'+fmtDate(d.d)+' 当日情绪：'+f.name+'（历史'+f.p+'%分位）· 收盘涨停 '+f.close+' 只 · 次日：'+f.act+'｜点击查看情绪说明">'+f.short+' '+f.close+'</span>';
}
function tcardHtml(t,d){
  var full=t.full?' full':'',earn=t.earn?' earn':'';
  var lead=t.leader?'<span class="r3"><span class="ld lad" data-lad="1" data-th="'+esc(t.n)+'" data-d="'+d.d+'" title="点击查看 '+fmtDate(d.d)+'「'+esc(t.n)+'」当日板块梯队">'+esc(t.leader.n)+(t.leader.b>=2?'<em>'+t.leader.b+'板</em>':'<em>首板</em>')+(t.leader.s?'<em class="sp '+shCls(t.leader.s)+'">'+esc(t.leader.s)+'</em>':'')+'</span></span>':'';
  return '<div class="tcard'+earn+full+(THEME&&THEME!==t.n?' dim':'')+'" data-th="'+esc(t.n)+'" data-d="'+d.d+'" style="background:'+t.col+'" title="【'+esc(t.n)+'】'+(t.earn?'★赚钱效应题材 · ':'')+'点击查看连续炒作线路图 · '+(t.lad||'—')+(t.full?'（龙头+中位+首板齐全）':'')+'">'+
    '<span class="r1"><span class="nm">'+esc(t.n)+'</span>'+(t.earn?'<em style="color:#ffd24a;font-weight:800;font-size:9px">★赚</em>':'')+'</span>'+
    '<span class="r2"><span class="ct">'+t.cnt+'只</span>'+(t.st?'<span class="stt">'+esc(t.st)+'</span>':'')+(t.brkN?'<span class="brkt">断'+t.brkN+'</span>':'')+(t.hi5?'<span class="hi5t" title="该题材当日高开≥5%个股数">↑5% '+t.hi5+'</span>':'')+'</span>'+
    lead+(t.lad?'<span class="r4"><span class="lad" data-lad="1" data-th="'+esc(t.n)+'" data-d="'+d.d+'">'+(t.full?'★':'')+esc(t.lad)+'</span></span>':'')+
    (t.src==='ths'?'<span class="src-ths">※同花顺</span>':'')+'</div>';
}
function render(){
  var list=RANGE>=9999?DAYS:DAYS.slice(-RANGE);
  mkLegend(list);
  var html='',shown=0;
  list.slice().reverse().forEach(function(d){
    var r2=d.rows.filter(function(x){return x.b===2&&match(x);});
    var r3=d.rows.filter(function(x){return x.b===3&&match(x);});
    var r4=d.rows.filter(function(x){return x.b>=4&&match(x);});
    var earn=d.earn.filter(match);
    var tc=THEME?d.tcards.filter(function(t){return t.n===THEME;}):d.tcards;
    if(!r2.length&&!r3.length&&!r4.length&&!earn.length&&!tc.length)return;
    shown++;
    var hot=d.stage==='突破'||d.stage==='主升';
    var stg=d.stage?'<span class="stg2 '+(hot?'hot':'cold')+'" style="background:'+(STAGE_SOLID[d.stage]||C.blue)+';color:'+(STAGE_TXT[d.stage]||'#fff')+'">'+(d.stage==='突破'?'🔥':'')+esc(d.stage)+'</span>':'';
    var sup;
    if(hot) sup='<span style="color:'+(d.stage==='突破'?C.up:'#b07cf0')+';font-weight:bold">'+esc(d.stage)+' '+(d.space||0)+'板</span>';
    else if(d.sup!=null) sup='<span class="c-gold">'+d.sup+'板 ▾</span>'+(d.supTrend==='compress'?'<span class="sup-compress">压缩</span>':'');
    else sup='<span style="color:var(--dim2)">—</span>';
    var sf=d.sf.map(function(s){
      var sh=s.s?(s.s==='一字'?'<em class="sp sp-yz-star">一字</em>':'<em class="sp '+shCls(s.s)+'">'+esc(s.s)+'</em>'):'';
      return '<span class="nm" style="color:'+(s.th?col(s.th):'#fff')+'" data-c="'+s.c+'" data-n="'+esc(s.n)+'" data-d="'+d.d+'" data-th="'+esc(s.th||'未归类')+'"><b>'+esc(s.n)+'</b><em class="hb" style="color:'+C.up+'">'+s.b+'板</em></span>'+sh;
    }).join(' ') || '<span class="empty">—</span>';
    var eg={};earn.forEach(function(r){(eg[r.th]||(eg[r.th]=[])).push(r);});
    var earnHtml=Object.keys(eg).sort(function(a,b){return RANKS[a]-RANKS[b];}).map(function(th){
      var arr=eg[th].sort(function(a,b){return b.b-a.b||(a.t||'99:99').localeCompare(b.t||'99:99');});
      var ztCnt=(d.lad[th]&&d.lad[th].cnt)||arr.length;
      return '<div class="eg" style="color:'+col(th)+'"><span class="gt" data-th="'+esc(th)+'" data-d="'+d.d+'">'+esc(th)+'</span><em class="ztc">'+ztCnt+'</em>：'+
        joinNm(arr,d.d,true)+'</div>';
    }).join('')||'<span class="empty">—</span>';
    html+='<tr data-dt="'+d.d+'">'+
      '<td class="fcol dt-cell"><div class="dt">'+fmtDate(d.f)+'</div>'+stg+fearTag(d)+'</td>'+
      limCell(d.ztN,d.ztDiff)+limCell(d.dtN,d.dtDiff)+
      '<td class="sup-cell num" data-di="'+d.d+'">'+sup+'</td>'+
      '<td class="stk-cell">'+sf+'</td>'+
      statCells(d)+
      '<td class="stat-cell">'+(d.pe&&d.pe.n?'<span class="pe-v '+d.pe.cls+'" data-d="'+d.d+'" title="点击看昨日('+fmtDate(d.pe.prev)+')赚钱效应股明细">'+esc(d.pe.txt)+'</span>':'<span style="color:var(--dim2)">—</span>')+'</td>'+
      '<td>'+joinNm(r2,d.d)+'</td>'+
      '<td>'+joinNm(r3,d.d)+'</td>'+
      '<td>'+joinNm(r4,d.d)+'</td>'+
      '<td>'+earnHtml+'</td>'+
      '<td>'+(tc.length?'<div class="tcards">'+tc.map(function(t){return tcardHtml(t,d);}).join('')+'</div>':'<span class="empty">无</span>')+'</td>'+
      '</tr>';
  });
  document.getElementById('mtb').innerHTML=html||'<tr><td colspan="14" style="text-align:center;padding:30px;color:var(--dim2)">当前筛选无数据</td></tr>';
  document.getElementById('mcnt').textContent='显示 '+shown+' / '+list.length+' 个交易日';
  bind();
}
function bind(){
  document.querySelectorAll('.nm[data-c],.eg .gt').forEach(function(el){el.onclick=function(ev){ev.stopPropagation();
    if(el.dataset.c){openStock(ev,el.dataset.d,el.dataset.c,el.dataset.n,el.dataset.th);}
    else{THEME=(THEME===el.dataset.th?'':el.dataset.th);document.getElementById('mthemeSel').value=THEME;render();}};});
  document.querySelectorAll('.tcard').forEach(function(el){el.onclick=function(ev){ev.stopPropagation();
    if(el.closest('.tcards')&&el.closest('.tcards')._moved)return;
    if(el.dataset.lad){openLad(el.dataset.d,el.dataset.th,'',ev);return;}
    openThPop(el.dataset.th,ev);};});
  document.querySelectorAll('.tcard .lad').forEach(function(el){el.onclick=function(ev){ev.stopPropagation();ev.preventDefault();
    if(el.closest('.tcards')&&el.closest('.tcards')._moved)return;
    openLad(el.dataset.d,el.dataset.th,'',ev);};});
  document.querySelectorAll('.stat-v').forEach(function(el){el.onclick=function(ev){ev.stopPropagation();openStat(ev,el.dataset.t,el.dataset.g,el.dataset.k);};});
  document.querySelectorAll('.pe-v').forEach(function(el){el.onclick=function(ev){ev.stopPropagation();openPrevEarn(ev,el.dataset.d);};});
  document.querySelectorAll('.dfear').forEach(function(el){el.onclick=function(ev){ev.stopPropagation();openFear(ev,el.dataset.d);};});
  document.querySelectorAll('.sup-cell').forEach(function(el){el.onclick=function(ev){ev.stopPropagation();openSup(ev,el.dataset.di);};});
  // 题材卡横向拖动
  document.querySelectorAll('.tcards').forEach(function(box){
    var sx=0,sl=0,moved=false;
    box.onpointerdown=function(e){sx=e.clientX;sl=box.scrollLeft;moved=false;};
    box.onpointermove=function(e){if(e.buttons!==1)return;var dx=e.clientX-sx;if(Math.abs(dx)>5)moved=true;box.scrollLeft=sl-dx;};
    box.onpointerup=function(){box._moved=moved;setTimeout(function(){box._moved=false;},80);};
  });
}
function getDay(d){return DAYS.find(function(x){return x.d===d;});}
function showPop(html,ev){
  var pop=document.getElementById('mpop');pop.innerHTML='<button class="bw-close" id="mpopx">✕ 关闭</button>'+html;pop.style.display='block';
  document.getElementById('mmask').style.display='block';
  document.getElementById('mpopx').onclick=closePop;
  var W=window.innerWidth,H=window.innerHeight;
  var x=(ev&&ev.clientX?ev.clientX:W/2)+12,y=(ev&&ev.clientY?ev.clientY:H/2)-30;
  pop.style.left=Math.max(8,Math.min(x,W-pop.offsetWidth-10))+'px';
  pop.style.top=Math.max(8,Math.min(y,H-pop.offsetHeight-10))+'px';
}
function closePop(){document.getElementById('mpop').style.display='none';document.getElementById('mmask').style.display='none';}
/* 个股详情 + 所属题材当日梯队 */
function openStock(ev,d,code,name,th){
  var day=getDay(d);if(!day)return;
  var rec=null;
  ['rows','zbs','earn'].forEach(function(k){day[k].forEach(function(r){if(r.c===code&&!rec)rec=r;});});
  if(!rec)rec={c:code,n:name,b:0,t:'',th:th||'未归类',sh:'',op:null,cl:null,bold:0,zb:0};
  var c=col(rec.th),info='<h4>'+esc(rec.n)+' <span style="font-size:10px;color:var(--dim)">'+esc(code)+'</span></h4>'+
    '<div class="ph">'+fmtDate(d)+' · 所属题材：<b style="color:'+c+'">'+esc(rec.th)+'</b>'+(day.stage?' · 市场阶段 <b>'+esc(day.stage)+'</b>':'')+' · 空间高度 <b>'+(day.space||'—')+'板</b>'+(day.note?' · '+esc(day.note):'')+'</div>'+
    '<div class="kv"><span>冲击板位 <b>'+rec.b+'板</b></span><span>涨停时间 <b>'+esc(rec.t||'—')+'</b></span>'+
    '<span>涨停形态 <b>'+esc(rec.sh||'—')+(rec.zb?'（炸板）':'')+'</b></span>'+
    '<span>开盘涨幅 <b>'+pct(rec.op)+'</b></span><span>收盘涨幅 <b>'+pct(rec.cl)+'</b></span>'+
    '<span>次日继续连板 <b>'+(rec.bold?'是（已往前追溯加粗）':'否')+'</b></span></div>';
  var hi5n=(day.lad&&day.lad[rec.th]&&day.lad[rec.th].hi5!=null)?day.lad[rec.th].hi5:
    (day.rows.filter(function(x){return x.th===rec.th&&x.op!=null&&x.op>=5;}).length+
     day.zbs.filter(function(x){return x.th===rec.th&&x.op!=null&&x.op>=5;}).length);
  if(hi5n)info+='<span class="hi5-sum">↑ 该题材当日高开≥5%：<b>'+hi5n+'</b> 只（金色高亮）</span>';
  var lad=day.lad[rec.th];
  if(!lad){
    var fb=day.rows.filter(function(r){return r.th===rec.th;}).map(function(r){return {c:r.c,n:r.n,b:r.b,t:r.t,sh:r.sh,op:r.op,cl:r.cl,bold:r.bold,zb:0};})
      .concat(day.zbs.filter(function(r){return r.th===rec.th;}).map(function(r){return {c:r.c,n:r.n,b:r.b,t:r.t,sh:'炸板',op:r.op,cl:r.cl,bold:r.bold,zb:1};}));
    if(fb.length){
      fb.sort(function(a,b){return b.b-a.b||(a.t||'99:99').localeCompare(b.t||'99:99');});
      lad={stg:'',col:c,cnt:fb.filter(function(x){return !x.zb;}).length,zbCnt:fb.filter(function(x){return x.zb;}).length,lst:fb};
    }
  }
  if(lad){
    var boards={},mx=0;
    lad.lst.forEach(function(s){var b=s.b||1;(boards[b]||(boards[b]=[])).push(s);if(b>mx&&!s.zb)mx=b;});
    var bs=Object.keys(boards).map(Number).sort(function(a,b){return b-a;});
    info+='<div class="ph" style="margin-top:4px">当日「<b style="color:'+c+'">'+esc(rec.th)+'</b>」题材梯队 · 阶段 <b class="stg-'+esc(lad.stg||'')+'">'+esc(lad.stg||'—')+'</b> · 涨停 <b>'+(lad.cnt||0)+'</b> 只'+(lad.zbCnt?' · 炸板 <b style="color:var(--up)">'+lad.zbCnt+'</b> 只':'')+' · 梯队 '+bs.join('-')+'</div>';
    info+=bs.map(function(b){
      var arr=boards[b],role=b===mx?'龙头':(b>=2?'助攻':'跟风');
      return '<div class="lrow"><span class="lbd">'+b+'板<em class="'+(b===mx?'lead':'')+'">'+role+'</em></span><span class="lstk">'+
        arr.map(function(s){return '<span class="s'+(s.c===code?' hit':'')+(s.zb?' zb':'')+(s.op!=null&&s.op>=5?' hi5':'')+'" style="color:'+c+'" data-c="'+s.c+'" data-n="'+esc(s.n)+'" data-d="'+d+'" data-th="'+esc(rec.th)+'" title="'+esc(s.n)+' '+s.b+'板 '+esc(s.sh||'—')+' · 开'+s.op+'% 收'+s.cl+'%">'+
          '<b class="'+(s.bold?'bold':'')+'">'+esc(s.n)+'</b>'+(s.op!=null&&s.op>=5?'<b class="h5b">↑'+s.op+'%</b>':'')+(s.sh?'<em class="sp '+shCls(s.sh)+'">'+esc(s.sh)+'</em>':'')+
          (s.t?'<span style="color:var(--dim2);font-size:9px;margin-left:3px">'+esc(s.t)+'</span>':'')+
          '<span style="font-size:9px;color:var(--dim);margin-left:3px">开'+pct(s.op)+' 收'+pct(s.cl)+'</span></span>';}).join('')+'</span></div>';
    }).join('');
    info+='<div class="lfoot">按板位降序、同板位按涨停时间升序；虚线红框＝<b>炸板股</b>；<b>加粗+金下划线</b>＝次日继续连板并往前追溯；一字标注买不进。</div>';
  }else{
    info+='<div class="lfoot">该股当日无复盘题材梯队记录（可能未达入链门槛或未归类）。</div>';
  }
  if(window.MonitorChart)info+=window.MonitorChart.panelHtml(d,code,rec,day);
  showPop(info,ev);
  document.querySelectorAll('#mpop .lstk .s').forEach(function(el){el.onclick=function(e){openStock(e,el.dataset.d,el.dataset.c,el.dataset.n,el.dataset.th);};});
  if(window.MonitorChart)window.MonitorChart.bind();
}
/* 点击题材卡 → 连续炒作线路图 */
function openThPop(th,ev){
  var rows=DAYS.filter(function(d){return d.tcards.some(function(t){return t.n===th;});}).slice().reverse();
  var c=col(th);
  var html='<h4><span style="color:'+c+'">■ '+esc(th)+'</span> · 连续炒作线路图</h4>'+
    '<div class="ph">共炒作 <b>'+rows.length+'</b> 个交易日 · 点任意当日「梯队」看板块梯队与个股详情</div>'+
    '<table class="tline"><thead><tr><th>日期</th><th>涨停</th><th>阶段</th><th>梯队</th><th>龙头</th><th>赚钱效应</th></tr></thead><tbody>'+
    rows.map(function(d){var t=d.tcards.find(function(x){return x.n===th;});
      return '<tr><td>'+fmtDate(d.f)+'</td><td>'+t.cnt+'只</td><td><span class="stg4 stg-'+esc(t.st||'')+'">'+esc(t.st||'—')+'</span></td>'+
      '<td><span style="color:'+c+';cursor:pointer;text-decoration:underline dotted" data-lad="'+d.d+'">'+esc(t.lad||'—')+'</span></td>'+
      '<td>'+(t.leader?'<span style="cursor:pointer" data-c="'+t.leader.c+'" data-n="'+esc(t.leader.n)+'" data-d="'+d.d+'">'+esc(t.leader.n)+' '+t.leader.b+'板</span>':'—')+'</td>'+
      '<td>'+(t.earn?'<b style="color:var(--gold)">★赚</b>':'—')+'</td></tr>';}).join('')+'</tbody></table>';
  showPop(html,ev);
  document.querySelectorAll('#mpop [data-lad]').forEach(function(el){el.onclick=function(e){openLad(el.dataset.lad,th,'',e);};});
  document.querySelectorAll('#mpop [data-c]').forEach(function(el){el.onclick=function(e){openStock(e,el.dataset.d,el.dataset.c,el.dataset.n,th);};});
}
/* 当日板块梯队浮窗 */
function openLad(d,th,code,ev){
  var day=getDay(d);if(!day)return;
  var lad=day.lad[th],c=col(th);
  if(!lad){showPop('<h4>'+fmtDate(day.f)+' · '+esc(th)+'</h4><div class="ph">当日无复盘梯队记录。</div>',ev);return;}
  var boards={},mx=0;
  lad.lst.forEach(function(s){var b=s.b||1;(boards[b]||(boards[b]=[])).push(s);if(b>mx&&!s.zb)mx=b;});
  var bs=Object.keys(boards).map(Number).sort(function(a,b){return b-a;});
  var html='<h4>'+fmtDate(day.f)+' · <span style="color:'+c+'">'+esc(th)+'</span> · 当日板块梯队</h4>'+
    '<div class="ph">阶段 <b class="stg-'+esc(lad.stg||'')+'">'+esc(lad.stg||'—')+'</b> · 当日涨停 <b>'+(lad.cnt||0)+'</b> 只'+(lad.zbCnt?' · 炸板 <b style="color:var(--up)">'+lad.zbCnt+'</b> 只':'')+' · 最高 <b>'+mx+'</b> 板 · 梯队 '+bs.join('-')+' · <span style="color:#ffd24a">高开≥5% <b>'+(lad.hi5!=null?lad.hi5:lad.lst.filter(function(s){return s.op!=null&&s.op>=5;}).length)+'</b> 只（金色高亮）</span>'+
    '<br>市场阶段 <b>'+esc(day.stage||'—')+'</b> · 空间高度 <b>'+(day.space||'—')+'板</b> · '+esc(day.note||'')+'</div>'+
    bs.map(function(b){
      var arr=boards[b],role=b===mx?'龙头':(b>=2?'助攻':'跟风');
      return '<div class="lrow"><span class="lbd">'+b+'板<em class="'+(b===mx?'lead':'')+'">'+role+'</em></span><span class="lstk">'+
        arr.map(function(s){return '<span class="s'+(s.c===code?' hit':'')+(s.zb?' zb':'')+(s.op!=null&&s.op>=5?' hi5':'')+'" style="color:'+c+'" data-c="'+s.c+'" data-n="'+esc(s.n)+'" data-d="'+d+'" data-th="'+esc(th)+'" title="开'+(s.op==null?'—':s.op+'%')+' 收'+(s.cl==null?'—':s.cl+'%')+'">'+
          '<b class="'+(s.bold?'bold':'')+'">'+esc(s.n)+'</b>'+(s.op!=null&&s.op>=5?'<b class="h5b">↑'+s.op+'%</b>':'')+(s.sh?'<em class="sp '+shCls(s.sh)+'">'+esc(s.sh)+'</em>':'')+
          (s.t?'<span style="color:var(--dim2);font-size:9px;margin-left:3px">'+esc(s.t)+'</span>':'')+
          '<span style="font-size:9px;color:var(--dim);margin-left:3px">开'+pct(s.op)+' 收'+pct(s.cl)+'</span></span>';}).join('')+'</span></div>';
    }).join('')+'<div class="lfoot">按板位降序、同板位按涨停时间升序；虚线红框＝<b>炸板股</b>；<b>加粗</b>＝次日继续连板并往前追溯；点击个股看详情。</div>';
  showPop(html,ev);
  document.querySelectorAll('#mpop .lstk .s').forEach(function(el){el.onclick=function(e){openStock(e,el.dataset.d,el.dataset.c,el.dataset.n,el.dataset.th);};});
}
/* 统计列点击 */
function openStat(ev,T,g,k){
  var day=getDay(T);if(!day)return;
  var lb={'2':'2板','3':'3板','4p':'4板及以上'}[g];
  var html='<h4>'+fmtDate(day.f)+' · '+lb+(k==='cur'?' 当日板数':(k==='promo'?' 昨板晋级率':' 昨板均溢价'))+'</h4>';
  if(k==='cur'){
    var arr=day.rows.filter(function(r){return (g==='4p'?r.b>=4:r.b===Number(g));});
    html+='<div class="ph">共 <b>'+arr.length+'</b> 只（按板位降序、涨停时间升序）：</div><div class="lstk">'+
      arr.map(function(r){return '<span class="s" style="color:'+col(r.th)+'" data-c="'+r.c+'" data-n="'+esc(r.n)+'" data-d="'+T+'" data-th="'+esc(r.th)+'"><b class="'+(r.bold?'bold':'')+'">'+esc(r.n)+'</b> '+r.b+'板</span>';}).join('')+'</div>';
  }else{
    var st=(day.statNames||{})[g]||{};
    html+='<div class="ph">昨日（'+fmtDate(day.d)+' 的前一交易日）'+lb+'共 <b>'+(st.n||0)+'</b> 只，今日继续涨停 <b>'+(st.promo||0)+'</b> 只，晋级率 <b>'+(st.promoPct==null?'—':Math.round(st.promoPct)+'%')+'</b>，平均溢价 <b>'+(st.avg==null?'—':(st.avg>=0?'+':'')+st.avg.toFixed(1)+'%')+'</b></div><div class="lstk">'+
      (st.names||[]).map(function(x){return '<span class="s" style="color:'+col(x.th)+'" data-c="'+x.c+'" data-n="'+esc(x.n)+'" data-d="'+T+'" data-th="'+esc(x.th||'未归类')+'"><b class="'+(st.names.find(function(y){return y.c===x.c&&y.p})?'':'')+'">'+esc(x.n)+'</b> '+x.b+'板 · 今收'+pct(x.chg)+' · '+(x.p?'晋级':'断板')+'</span>';}).join('')+'</div>';
  }
  showPop(html,ev);
  document.querySelectorAll('#mpop .lstk .s').forEach(function(el){el.onclick=function(e){openStock(e,el.dataset.d,el.dataset.c,el.dataset.n,el.dataset.th);};});
}
function openPrevEarn(ev,d){
  var day=getDay(d),pe=day.pe;if(!pe||!pe.n)return;
  var html='<h4>'+fmtDate(day.f)+' · 昨日（'+fmtDate(pe.prev)+'）赚钱效应股今日表现</h4>'+
    '<div class="ph">共 <b>'+pe.n+'</b> 只 · 平均涨幅 <b>'+esc(pe.txt)+'</b></div><div class="lstk">'+
    (pe.list||[]).map(function(x){return '<span class="s" style="color:'+col(x.theme)+'" data-c="'+x.code+'" data-n="'+esc(x.name)+'" data-d="'+d+'" data-th="'+esc(x.theme||'未归类')+'"><b>'+esc(x.name)+'</b> '+x.boards+'板 · '+pct(x.chg)+'</span>';}).join('')+'</div>';
  showPop(html,ev);
  document.querySelectorAll('#mpop .lstk .s').forEach(function(el){el.onclick=function(e){openStock(e,el.dataset.d,el.dataset.c,el.dataset.n,el.dataset.th);};});
}
function openFear(ev,d){
  var day=getDay(d),f=day.fear;if(!f)return;
  showPop('<h4>'+fmtDate(day.f)+' · 当日情绪温度</h4>'+
    '<div class="ph">档位：<b style="color:'+f.color+'">'+esc(f.name)+'</b> · 涨停家数历史 <b>'+f.p+'%</b> 分位 · 收盘涨停 <b>'+f.close+'</b> 只</div>'+
    '<div class="ph"><b>次日操作建议：</b>'+esc(f.act)+'</div>'+
    '<div class="lfoot">情绪温度＝当日沪深主板收盘涨停家数在历史完整交易日中的分位；乐观≥90%、偏暖≥75%、偏冷≥50%、悲观≥25%、其余恐慌。</div>',ev);
}
function openSup(ev,d){
  var day=getDay(d);
  showPop('<h4>'+fmtDate(day.f)+' · 空间压制</h4><div class="ph">压制高度：<b style="color:var(--gold)">'+(day.sup==null?'—':day.sup+'板')+'</b>'+
    (day.supTrend==='compress'?' <span class="sup-compress">压缩</span>':'')+' · 当日空间高度 <b>'+(day.space||'—')+'板</b> · 市场阶段 <b>'+esc(day.stage||'—')+'</b></div>'+
    '<div class="ph">'+esc(day.note||'')+'</div><div class="lfoot">空间压制＝截至目前断板空间龙头的最高高度；压缩＝最新断板高度低于上一个压制高度（突破的反向）。</div>',ev);
}
initBar();render();
/* 市场监控模块 · 个股日K / 分时图 + 勾选叠加 */
(function(){
  var UP='#f5455c',DN='#2ebd85',GOLD='#f0b90b',DIM='#ffffff',GRID='rgba(120,140,170,.18)';
  var PAL=['#ffd24a','#4da3ff','#ff7a90','#5be0b0','#c58cff','#ff9f43','#5ad6e8','#f6a5ff'];
  var ST={mode:'dual',kstyle:'candles',win:40,sel:[],cand:null,txCache:{},seq:0};
  function KL(){return window.MONKL||null;}
  function INTRA(){return window.MONINTRA||null;}
  function sym(c){return (c[0]==='5'||c[0]==='6'?'sh':(c[0]==='4'||c[0]==='8'||c[0]==='9'?'bj':'sz'))+c;}
  function lim(c){return c.startsWith('300')||c.startsWith('301')||c.startsWith('688')||c.startsWith('689')?20:(c.startsWith('43')||c.startsWith('83')||c.startsWith('87')||c.startsWith('92')?30:10);}
  function prevClose(code,idx){var k=KL()&&KL().k[code];if(!k)return null;for(var j=idx-1;j>=0;j--){if(k[j]&&k[j][3])return k[j][3]/100;}return null;}
  function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}

  function candidates(d,code,rec,day){
    var seen={},th=rec&&rec.th,arr=[];
    function add(x,tag){if(!x||!x.c||seen[x.c])return;seen[x.c]=1;arr.push({c:x.c,n:x.n||x.c,th:x.th||th||'未归类',b:x.b||0,op:x.op,cl:x.cl,zb:x.zb||0,tag:tag,hi5:(x.op!=null&&x.op>=5)});}
    add({c:code,n:rec&&rec.n,th:th,b:rec&&rec.b,op:rec&&rec.op,cl:rec&&rec.cl,zb:rec&&rec.zb},'主');
    (day.rows||[]).forEach(function(x){if(!th||x.th===th)add(x,'同题材');});
    (day.zbs||[]).forEach(function(x){if(!th||x.th===th)add(Object.assign({},x,{zb:1}),'同题材');});
    if(th&&day.lad&&day.lad[th]) (day.lad[th].lst||[]).forEach(function(x){add(x,'同题材');});
    return arr;
  }

  function getIntraday(code,d,cb){
    var I=INTRA(),K=KL(),idx=(K&&K.d)?K.d.indexOf(d):-1;
    var pc=prevClose(code,idx);
    if(I&&I.i&&I.i[code]&&I.i[code][d]){
      var pts=I.i[code][d].map(function(x,i){return x?{m:i*5+5,p:x[0]/100,v:x[1]}:null;});
      cb({src:'同花顺日K基准 + 5分钟线',pc:pc,pts:pts});return;
    }
    var tk=sym(code),url='https://web.ifzq.gtimg.cn/appstock/app/day/query?code='+tk+'&date='+d.replace(/(\d{4})(\d{2})(\d{2})/,'$1-$2-$3');
    if(ST.txCache[code+'|'+d]!==undefined){cb(ST.txCache[code+'|'+d]);return;}
    var my=++ST.seq;
    fetch(url).then(function(r){return r.json();}).then(function(j){
      var dat=(j.data&&j.data[tk]&&j.data[tk].data)||[];
      var hit=null;
      for(var i=0;i<dat.length;i++){if(dat[i].date===d){hit=dat[i];break;}}
      var out=null;
      if(hit&&hit.date===d){
        var pts=[],cum=0;
        hit.data.forEach(function(s){
          var a=s.split(' ');if(a.length<4)return;
          var hh=+a[0].slice(0,2),mm=+a[0].slice(2,4);
          var m=hh<12?(hh-9)*60+mm-30:120+(hh-13)*60+mm;
          cum=+a[3]/100;
          pts.push({m:m,p:+a[1],v:cum});
        });
        out={src:'腾讯分钟分时（近5交易日实时接口）',pc:pc,pts:pts};
      }
      ST.txCache[code+'|'+d]=out;
      if(my===ST.seq)cb(out);
    }).catch(function(){ST.txCache[code+'|'+d]=null;if(my===ST.seq)cb(null);});
  }

  function setupCanvas(cv,h){
    if(!cv)return null;
    var w=cv.parentNode.clientWidth||860,dpr=window.devicePixelRatio||1;
    cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);cv.style.width=w+'px';cv.style.height=h+'px';
    var ctx=cv.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    return {ctx:ctx,w:w,h:h};
  }
  function txt(ctx,s,x,y,color,align,size){ctx.fillStyle=color||DIM;ctx.font=(size||9)+'px -apple-system,BlinkMacSystemFont,sans-serif';ctx.textAlign=align||'left';ctx.fillText(s,x,y);}
  function line(ctx,x1,y1,x2,y2,color,wd,dash){
    ctx.save();ctx.strokeStyle=color;ctx.lineWidth=wd||1;if(dash)ctx.setLineDash(dash);
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.restore();
  }

  function drawCandle(cv,code,idx,win,color,title){
    var g=setupCanvas(cv,200);if(!g)return;
    var ctx=g.ctx,W=g.w,H=g.h,K=KL().k[code],N=K.length;
    var end=Math.min(N-1,Math.max(idx,0));var start=Math.max(0,end-win+1);
    var padL=44,padR=12,padT=18,padB=18,volH=44,gap=8;
    var topH=H-padT-padB-volH-gap,volY=padT+topH+gap;
    var lo=1e12,hi=-1e12,maxV=0;
    for(var i=start;i<=end;i++){var b=K[i];if(!b)continue;
      lo=Math.min(lo,b[2]/100);hi=Math.max(hi,b[1]/100);maxV=Math.max(maxV,b[4]);}
    if(lo>=hi){lo=0;hi=1;}
    var sp=(hi-lo)*0.08;lo-=sp;hi+=sp;
    var X=function(i){return padL+(i-start+0.5)*(W-padL-padR)/(end-start+1);};
    var Y=function(p){return padT+(hi-p)/(hi-lo)*topH;};
    var step=(W-padL-padR)/(end-start+1),bw=Math.max(1.5,Math.min(9,step*0.62));
    txt(ctx,title,padL,11,color||'#fff','left',10);
    for(var t=0;t<=4;t++){var p=lo+(hi-lo)*t/4,y=Y(p);line(ctx,padL,y,W-padR,y,GRID,1);txt(ctx,p.toFixed(2),padL-5,y+3,DIM,'right',8);}
    var pc0=prevClose(code,start);
    if(pc0){var lp=pc0*(1+lim(code)/100);if(lp<=hi&&lp>=lo){line(ctx,padL,Y(lp),W-padR,Y(lp),'rgba(245,69,92,.4)',1,[3,3]);txt(ctx,'涨停 '+lp.toFixed(2),W-padR-2,Y(lp)-3,'#f5455c','right',8);}}
    if(idx>=start&&idx<=end){line(ctx,X(idx),padT,X(idx),padT+topH+gap+volH,'rgba(240,185,11,.65)',1,[3,3]);}
    for(var i=start;i<=end;i++){
      var b=K[i];if(!b)continue;
      var o=b[0]/100,h=b[1]/100,l=b[2]/100,cl=b[3]/100,v=b[4];
      var up=cl>=o,col=up?UP:DN,x=X(i);
      line(ctx,x,Y(h),x,Y(l),col,1);
      var y1=Y(Math.max(o,cl)),y2=Y(Math.min(o,cl));
      ctx.fillStyle=col;ctx.globalAlpha=up?0.9:0.35;
      ctx.fillRect(x-bw/2,y1,bw,Math.max(1,y2-y1));ctx.globalAlpha=1;
      var vh=maxV?Math.max(1,v/maxV*volH):0;
      ctx.fillStyle=col;ctx.globalAlpha=0.72;ctx.fillRect(x-bw/2,volY+volH-vh,bw,vh);ctx.globalAlpha=1;
    }
    line(ctx,padL,volY+volH,W-padR,volY+volH,GRID,1);
    txt(ctx,'量',padL-5,volY+10,DIM,'right',8);
    for(var j=start;j<=end;j+=Math.max(1,Math.ceil((end-start)/5))){
      txt(ctx,KL().d[j].slice(4,6)+'/'+KL().d[j].slice(6),X(j),H-4,DIM,'center',8);
    }
  }

  function drawNorm(cv,idx,win,list){
    var g=setupCanvas(cv,230);if(!g)return;
    var ctx=g.ctx,W=g.w,H=g.h,K=KL(),N=K.d.length;
    var end=Math.min(N-1,Math.max(idx,0)),start=Math.max(0,end-win+1);
    var padL=44,padR=12,padT=30,padB=18,topH=H-padT-padB;
    var series=list.map(function(s,i){
      var b=K.k[s.c];if(!b)return null;
      var base=null,pts=[];
      for(var j=start;j<=end;j++){
        if(!b[j]||!b[j][3]){pts.push(null);continue;}
        if(base===null)base=b[j][3];
        pts.push((b[j][3]/base-1)*100);
      }
      return base?{s:s,pts:pts,col:PAL[i%PAL.length]}:null;
    }).filter(Boolean);
    var lo=-3,hi=3;
    series.forEach(function(s){s.pts.forEach(function(v){if(v!=null){lo=Math.min(lo,v);hi=Math.max(hi,v);}});});
    var sp=(hi-lo)*0.1;lo-=sp;hi+=sp;
    var X=function(i){return padL+(i-start+0.5)*(W-padL-padR)/(end-start+1);};
    var Y=function(p){return padT+(hi-p)/(hi-lo)*topH;};
    txt(ctx,'归一化涨幅叠加（窗口首日收盘=0，%）',padL,11,'#fff','left',10);
    for(var t=0;t<=4;t++){var p=lo+(hi-lo)*t/4,y=Y(p);line(ctx,padL,y,W-padR,y,GRID,1);txt(ctx,p.toFixed(1)+'%',padL-5,y+3,DIM,'right',8);}
    if(lo<0&&hi>0)line(ctx,padL,Y(0),W-padR,Y(0),'rgba(180,195,220,.45)',1,[3,3]);
    if(idx>=start&&idx<=end)line(ctx,X(idx),padT,X(idx),padT+topH,'rgba(240,185,11,.55)',1,[3,3]);
    series.forEach(function(s){
      ctx.save();ctx.strokeStyle=s.col;ctx.lineWidth=s.s.main?2.2:1.5;ctx.beginPath();var started=false;
      s.pts.forEach(function(v,j){if(v==null){started=false;return;}var x=X(start+j),y=Y(v);if(!started){ctx.moveTo(x,y);started=true;}else ctx.lineTo(x,y);});
      ctx.stroke();ctx.restore();
    });
    for(var j=start;j<=end;j+=Math.max(1,Math.ceil((end-start)/6))){txt(ctx,K.d[j].slice(4),X(j),H-4,DIM,'center',8);}
    var lx=padL;
    series.forEach(function(s){txt(ctx,'● '+s.s.n,lx,23,s.col,'left',9);lx+=Math.min(108,26+s.s.n.length*10);});
  }

  function drawIntraday(cv,list,dataMap){
    var g=setupCanvas(cv,list.length>1?240:200);if(!g)return;
    var ctx=g.ctx,W=g.w,H=g.h;
    var padL=44,padR=14,padT=30,padB=18,volH=40,gap=8;
    var topH=H-padT-padB-volH-gap,volY=padT+topH+gap;
    var lo=-3,hi=3,maxV=0,valid=0;
    var prepared=list.map(function(s,i){
      var dd=dataMap[s.c];if(!dd||!dd.pc||!dd.pts||!dd.pts.length)return null;
      var pts=dd.pts.filter(function(x){return x&&x.p>0;}).map(function(x){return {m:x.m,pct:(x.p/dd.pc-1)*100,v:x.v};});
      if(!pts.length)return null;
      pts.forEach(function(x){lo=Math.min(lo,x.pct);hi=Math.max(hi,x.pct);maxV=Math.max(maxV,x.v);});
      valid++;return {s:s,pts:pts,col:PAL[i%PAL.length],dd:dd};
    }).filter(Boolean);
    if(!valid){
      txt(ctx,'该日分时超出公开接口保留期（实盘近5交易日可实时抓取，近105交易日有缓存）；仍可查看同花顺日K。',padL,H/2,DIM,'left',10);
      return;
    }
    var sp=(hi-lo)*0.1;lo-=sp;hi+=sp;
    var X=function(m){return padL+m/240*(W-padL-padR);};
    var Y=function(p){return padT+(hi-p)/(hi-lo)*topH;};
    txt(ctx,'分时涨跌幅叠加（基准＝同花顺前收）',padL,11,'#fff','left',10);
    for(var t=0;t<=4;t++){var p=lo+(hi-lo)*t/4,y=Y(p);line(ctx,padL,y,W-padR,y,GRID,1);txt(ctx,p.toFixed(1)+'%',padL-5,y+3,DIM,'right',8);}
    [0,60,120,180,240].forEach(function(m){var x=X(m);line(ctx,x,padT,x,padT+topH+gap+volH,GRID,1);});
    line(ctx,padL,Y(0),W-padR,Y(0),'rgba(180,195,220,.55)',1,[3,3]);
    var main=prepared[0],L=lim(main.s.c);
    [[L,'涨停'],[-L,'跌停']].forEach(function(z){if(z[0]>=lo&&z[0]<=hi){line(ctx,padL,Y(z[0]),W-padR,Y(z[0]),'rgba(245,69,92,.28)',1,[3,3]);txt(ctx,z[1]+' '+z[0]+'%',W-padR-2,Y(z[0])-3,'#f5455c','right',8);}});
    if(maxV>0){
      main.pts.forEach(function(x){var vh=Math.max(1,x.v/maxV*volH);var up=x.pct>=0;
        ctx.fillStyle=up?UP:DN;ctx.globalAlpha=0.65;ctx.fillRect(X(x.m)-1,volY+volH-vh,2,vh);ctx.globalAlpha=1;});
    }
    line(ctx,padL,volY+volH,W-padR,volY+volH,GRID,1);
    txt(ctx,'量',padL-5,volY+10,DIM,'right',8);
    prepared.forEach(function(s){
      ctx.save();ctx.strokeStyle=s.col;ctx.lineWidth=s.s.main?2.1:1.5;ctx.beginPath();
      s.pts.forEach(function(x,j){var px=X(x.m),py=Y(x.pct);if(!j)ctx.moveTo(px,py);else ctx.lineTo(px,py);});
      ctx.stroke();ctx.restore();
    });
    ['09:30','10:30','11:30/13:00','14:00','15:00'].forEach(function(s,i){txt(ctx,s,X(i*60),H-4,DIM,'center',8);});
    var lx=padL;
    prepared.forEach(function(s){txt(ctx,'● '+s.s.n+' '+(s.dd.pc?s.dd.pc.toFixed(2):''),lx,23,s.col,'left',9);lx+=Math.min(125,28+s.s.n.length*10);});
  }

  function renderCharts(){
    var root=document.getElementById('mmc-charts');if(!root||!ST.cand)return;
    var d=ST.cand.d,idx=KL()?KL().d.indexOf(d):-1;
    var sel=ST.sel.filter(function(c){return ST.cand.list.some(function(x){return x.c===c;});});
    if(!sel.length)sel=[ST.cand.code];
    var list=sel.map(function(c){var x=ST.cand.list.find(function(y){return y.c===c;})||{c:c,n:c};return Object.assign({},x,{main:c===ST.cand.code});});
    var main=list.find(function(x){return x.main;})||list[0];
    var box=root.querySelector('#mmc-canvas');if(!box)return;
    if(ST.mode==='dual'){
      box.innerHTML='<div class="mc-sub">日K（含成交量）· 同花顺不复权 · 红涨绿跌</div><canvas id="mmc-k"></canvas>'+
        '<div class="mc-sub" style="margin-top:8px">当日分时（'+(INTRA()&&INTRA().i[main.c]&&INTRA().i[main.c][d]?'5分钟线缓存':'尝试实时分钟分时')+'）</div><canvas id="mmc-i"></canvas>'+
        '<div class="mc-foot" id="mmc-src"></div>';
      drawCandle(document.getElementById('mmc-k'),main.c,idx,ST.win,PAL[0],main.n+' '+main.c+' · 近'+ST.win+'日');
      getIntraday(main.c,d,function(dd){var m={};m[main.c]=dd;
        if(document.getElementById('mmc-i'))drawIntraday(document.getElementById('mmc-i'),[main],m);
        var s=document.getElementById('mmc-src');if(s)s.textContent=dd?'分时来源：'+dd.src+'；前收 '+dd.pc.toFixed(2):'分时来源：无可用数据';
      });
    }else if(ST.mode==='kline'){
      if(ST.kstyle==='norm'){
        box.innerHTML='<div class="mc-sub">日K归一化走势叠加（勾选个股对比，基准＝窗口首日收盘）</div><canvas id="mmc-n"></canvas>';
        drawNorm(document.getElementById('mmc-n'),idx,ST.win,list);
      }else{
        box.innerHTML=list.map(function(s,i){return '<div class="mc-sub"><i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:'+PAL[i%PAL.length]+';margin-right:4px"></i>'+esc(s.n)+' '+esc(s.c)+' · 日K+成交量</div><canvas class="mc-km" data-c="'+esc(s.c)+'" data-n="'+esc(s.n)+'" data-col="'+PAL[list.findIndex(function(x){return x.c===s.c;})%PAL.length]+'"></canvas>';}).join('');
        box.querySelectorAll('canvas.mc-km').forEach(function(cv){drawCandle(cv,cv.dataset.c,idx,ST.win,cv.dataset.col,cv.dataset.n+' '+cv.dataset.c);});
      }
    }else{
      box.innerHTML='<div class="mc-sub">分时涨跌幅叠加（勾选个股，基准＝各自同花顺前收）</div><canvas id="mmc-i"></canvas>'+
        '<div class="mc-foot" id="mmc-src"></div>';
      var map={},wait=list.length,got=0;
      list.forEach(function(s){getIntraday(s.c,d,function(dd){map[s.c]=dd;if(++got>=wait&&document.getElementById('mmc-i')){
        drawIntraday(document.getElementById('mmc-i'),list,map);
        var src=document.getElementById('mmc-src');if(src)src.textContent='分时来源：'+list.map(function(x){return x.n+'='+(map[x.c]?map[x.c].src:'无数据');}).join('；');
      }});});
    }
  }

  function panelHtml(d,code,rec,day){
    var arr=candidates(d,code,rec,day);
    ST.cand={d:d,code:code,list:arr};
    ST.sel=[code];
    var kOpts=[[20,'20日'],[40,'40日'],[60,'60日'],[120,'120日'],[999,'全年']];
    return '<div class="mc" id="mmc-charts">'+
      '<div class="mc-hd">📈 行情图表 · 日K（含成交量）与分时图 <span class="mc-tag">同花顺官方日K口径 · 不含ST</span></div>'+
      '<div class="mc-bar">'+
        '<span class="mc-lb">叠加方式</span>'+
        '<button class="mc-mode on" data-m="dual">日K+分时双图</button>'+
        '<button class="mc-mode" data-m="kline">日K叠加</button>'+
        '<button class="mc-mode" data-m="intraday">分时叠加</button>'+
        '<span class="mc-sep"></span>'+
        '<span class="mc-kopt" style="display:none"><span class="mc-lb">日K呈现</span>'+
        '<button class="mc-ks on" data-k="candles">分栏蜡烛+量</button><button class="mc-ks" data-k="norm">归一化走势</button></span>'+
        '<span class="mc-lb mc-wopt">窗口</span><span id="mmc-wins">'+kOpts.map(function(x){return '<button class="mc-win'+(ST.win===x[0]?' on':'')+'" data-w="'+x[0]+'">'+x[1]+'</button>';}).join('')+'</span>'+
      '</div>'+
      '<div class="mc-pick"><span class="mc-lb">勾选叠加个股</span>'+
        '<button class="mc-quick" data-q="main">仅主股</button>'+
        '<button class="mc-quick" data-q="th">同题材当日</button>'+
        '<button class="mc-quick" data-q="all">当日全部</button>'+
        '<span class="mc-picklist">'+arr.map(function(x){
          return '<label class="mc-item'+(x.hi5?' hi5':'')+(x.c===code?' main':'')+'" title="'+esc(x.n)+' '+esc(x.c)+' · 开'+(x.op==null?'—':x.op+'%')+' 收'+(x.cl==null?'—':x.cl+'%')+'">'+
            '<input type="checkbox" class="mc-ck" value="'+esc(x.c)+'"'+(x.c===code?' checked':'')+'>'+esc(x.n)+
            (x.b?'<em>'+x.b+'板</em>':'')+(x.hi5?'<b class="mc-h5">高开5%+</b>':'')+(x.zb?'<b class="mc-zb">炸</b>':'')+'</label>';
        }).join('')+'</span></div>'+
      '<div id="mmc-canvas"></div></div>';
  }

  function bind(){
    var root=document.getElementById('mmc-charts');if(!root)return;
    root.querySelectorAll('.mc-mode').forEach(function(b){b.onclick=function(){
      ST.mode=b.dataset.m;root.querySelectorAll('.mc-mode').forEach(function(x){x.classList.toggle('on',x===b);});
      root.querySelector('.mc-kopt').style.display=ST.mode==='kline'?'inline-flex':'none';
      root.querySelector('.mc-wopt').style.display=ST.mode==='intraday'?'none':'inline';
      renderCharts();
    };});
    root.querySelectorAll('.mc-ks').forEach(function(b){b.onclick=function(){
      ST.kstyle=b.dataset.k;root.querySelectorAll('.mc-ks').forEach(function(x){x.classList.toggle('on',x===b);});
      renderCharts();
    };});
    root.querySelectorAll('.mc-win').forEach(function(b){b.onclick=function(){
      ST.win=+b.dataset.w;root.querySelectorAll('.mc-win').forEach(function(x){x.classList.toggle('on',x===b);});
      renderCharts();
    };});
    root.querySelectorAll('.mc-ck').forEach(function(ck){ck.onchange=function(){
      ST.sel=Array.prototype.slice.call(root.querySelectorAll('.mc-ck:checked')).map(function(x){return x.value;});
      if(ST.sel.length>8){ck.checked=false;ST.sel=Array.prototype.slice.call(root.querySelectorAll('.mc-ck:checked')).map(function(x){return x.value;});root.querySelector('.mc-hint').textContent='最多同时叠加 8 只个股';return;}
      root.querySelector('.mc-hint').textContent='';
      renderCharts();
    };});
    root.querySelectorAll('.mc-quick').forEach(function(b){b.onclick=function(){
      var q=b.dataset.q,cs=[];
      if(q==='main')cs=[ST.cand.code];
      else if(q==='th')cs=ST.cand.list.filter(function(x){return x.tag==='同题材'||x.c===ST.cand.code;}).map(function(x){return x.c;}).slice(0,8);
      else cs=ST.cand.list.map(function(x){return x.c;}).slice(0,8);
      ST.sel=cs;root.querySelectorAll('.mc-ck').forEach(function(ck){ck.checked=cs.indexOf(ck.value)>=0;});
      root.querySelector('.mc-hint').textContent=cs.length===8?'已取前 8 只（上限）':'';
      renderCharts();
    };});
    root.querySelector('.mc-kopt').style.display='none';
    if(!root.querySelector('.mc-hint')){
      var h=document.createElement('div');h.className='mmc-hint';h.style.cssText='color:#f0b90b;font-size:9px;margin:2px 0';
      root.querySelector('.mc-pick').appendChild(h);
    }
    renderCharts();
  }

  window.MonitorChart={panelHtml:panelHtml,bind:bind,render:renderCharts};
})();

/* 置顶显示模式：电脑模式（大字）/ 手机模式（适配手机屏幕） */
(function(){
  var wrap=document.querySelector('.wrap,.mwrap')||document.body;
  var bar=document.querySelector('.mc-modebar');if(!bar)return;
  var BASEW=[74,76,76,66,112,94,110,110,66,108,108,128,190,430];
  function apply(m){
    m=(m==='mobile')?'mobile':'pc';
    wrap.classList.toggle('mode-pc',m==='pc');
    wrap.classList.toggle('mode-mobile',m==='mobile');
    var cols=document.querySelectorAll('#mT colgroup col');
    var f=(m==='pc')?1.28:0.94;
    for(var i=0;i<cols.length;i++){if(BASEW[i])cols[i].style.width=Math.round(BASEW[i]*f)+'px';}
    bar.querySelectorAll('.mc-modebtn').forEach(function(b){b.classList.toggle('on',b.dataset.mode===m);});
    try{localStorage.setItem('mon_view_mode',m);}catch(e){}
    if(window.MonitorChart&&window.MonitorChart.redraw)window.MonitorChart.redraw();
  }
  var saved='pc';try{saved=localStorage.getItem('mon_view_mode')||'pc';}catch(e){}
  apply(saved);
  bar.querySelectorAll('.mc-modebtn').forEach(function(b){b.onclick=function(){apply(b.dataset.mode);};});
})();

  }
  window.MonitorUI={init:init,get ready(){return READY;}};
})();
