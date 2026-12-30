/* 市场监控模块 · 山顶洞人复盘（页内子模块，2015-2026） */
(function(){
  var READY=false;
  function init(){
    if(READY) return;
    var host=document.getElementById('page-monitor');
    if(!host) return;
    READY=true;
    var css="#page-monitor .wrap{\nmax-width:100%;padding:10px 12px 30px\n}\n#page-monitor .sub{\ncolor:var(--dim);font-size:10.5px;margin-bottom:8px\n}\n#page-monitor .sub b{\ncolor:var(--gold)\n}\n#page-monitor .bar{\ndisplay:flex;flex-wrap:wrap;gap:6px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:7px;padding:7px 10px;margin-bottom:7px\n}\n#page-monitor .bar button, #page-monitor .bar select, #page-monitor .bar input{\nbackground:var(--card2);color:var(--text);border:1px solid var(--line);border-radius:4px;padding:4px 9px;font-size:10.5px;outline:none\n}\n#page-monitor .bar button.on{\nbackground:#2a4d82;border-color:#4d84cc;color:#fff;font-weight:700\n}\n#page-monitor .bar input{\nwidth:130px\n}\n#page-monitor .bar label{\ndisplay:flex;align-items:center;gap:3px;color:var(--dim);font-size:10.5px;cursor:pointer\n}\n#page-monitor .bar .spacer{\nflex:1\n}\n#page-monitor .legend{\nbackground:var(--card);border:1px solid var(--line);border-radius:7px;padding:6px 10px;margin-bottom:7px;max-height:82px;overflow:auto\n}\n#page-monitor .legend .lh{\ncolor:var(--dim);font-size:10px;margin-bottom:4px\n}\n#page-monitor .legend button{\nbackground:transparent;border:1px solid var(--line);border-radius:3px;color:var(--text);padding:1px 6px;margin:0 4px 4px 0;font-size:9.5px;cursor:pointer\n}\n#page-monitor .legend button.on{\nborder-color:var(--gold);background:rgba(240,185,11,.14)\n}\n#page-monitor .legend i{\ndisplay:inline-block;width:8px;height:8px;border-radius:2px;margin-right:4px;vertical-align:middle\n}\n#page-monitor .note{\ncolor:var(--dim2);font-size:9.5px;margin-bottom:7px;line-height:1.6\n}\n#page-monitor .tblbox{\noverflow:auto;border:1px solid var(--line);border-radius:7px;background:var(--card);max-height:82vh\n}\n#page-monitor .mtable{\nwidth:1568px;border-collapse:separate;border-spacing:0;table-layout:fixed;font-size:9.5px\n}\n#page-monitor .mtable th{\nposition:sticky;top:0;z-index:20;color:var(--dim);font-weight:600;text-align:left;padding:5px 4px;\n  border:1px solid var(--line);border-bottom:2px solid #35507a;background:var(--card2);white-space:nowrap\n}\n#page-monitor .mtable td{\npadding:3px 4px;border:1px solid rgba(120,140,170,.22);white-space:normal;word-break:break-word;\n  overflow-wrap:anywhere;line-height:1.45;vertical-align:top\n}\n#page-monitor .mtable td.num, #page-monitor .mtable td.stk-cell{\nwhite-space:nowrap\n}\n#page-monitor .mtable .num{\nfont-variant-numeric:tabular-nums\n}\n#page-monitor tr:nth-child(even) td{\nbackground:rgba(255,255,255,.01)\n}\n#page-monitor tr:hover td{\nbackground:rgba(61,139,255,.05)\n}\n#page-monitor .mtable thead th.fcol, #page-monitor .mtable tbody td.fcol{\nposition:sticky;left:0;z-index:5;background:var(--card)\n}\n#page-monitor .mtable thead th.fcol{\nz-index:25\n}\n#page-monitor .mtable td.fcol{\ntext-align:center\n}\n#page-monitor .mtable .dt{\ncolor:var(--text);font-weight:800;font-size:10.5px;font-variant-numeric:tabular-nums\n}\n#page-monitor .mtable .stg2{\ndisplay:inline-block;margin-left:3px;border-radius:3px;padding:0 3px;font-size:8.5px;font-weight:700;white-space:nowrap\n}\n#page-monitor .mtable .stg2.hot{\ncolor:#fff\n}\n#page-monitor .mtable .stg2.cold{\nbackground:transparent;border:1px solid var(--line);color:var(--dim)\n}\n#page-monitor .tdate .dfear, #page-monitor .dt-cell .dfear{\ndisplay:block;font-size:8px;line-height:1.2;margin-top:1px;font-weight:800;white-space:nowrap;cursor:pointer\n}\n#page-monitor .tdate .dfear:hover{\ntext-decoration:underline;filter:brightness(1.2)\n}\n#page-monitor .mtable .sup-cell{\ncursor:pointer\n}\n#page-monitor .mtable td.sup-cell:hover{\nbackground:rgba(240,185,11,.10)\n}\n#page-monitor .mtable .sup-compress{\ndisplay:inline-block;margin-left:3px;padding:0 3px;border:1px solid rgba(46,189,133,.5);border-radius:3px;color:#2ebd85;font-size:8.5px;font-weight:800\n}\n#page-monitor .mtable td.stk-cell{\ncursor:pointer\n}\n#page-monitor .mtable td.stk-cell:hover{\nbackground:rgba(61,139,255,.12)\n}\n#page-monitor .mtable td.stat-cell{\nfont-size:9px;line-height:1.5\n}\n#page-monitor .mtable .stat-lg{\ncolor:var(--dim2);margin-right:2px\n}\n#page-monitor .mtable .stat-v{\ncursor:pointer;border-bottom:1px dotted transparent;padding:0 1px;border-radius:2px\n}\n#page-monitor .mtable .stat-v:hover{\nborder-bottom-color:currentColor;background:rgba(255,255,255,.08)\n}\n#page-monitor .mtable .stat-sep{\ncolor:var(--dim2);margin:0 2px\n}\n#page-monitor .mtable .stat-row{\ndisplay:inline-block\n}\n#page-monitor .mtable .pe-v{\ncursor:pointer;border-bottom:1px dotted transparent\n}\n#page-monitor .mtable .pe-v:hover{\nborder-bottom-color:currentColor\n}\n#page-monitor .c-up{\ncolor:var(--up)\n}\n#page-monitor .c-down{\ncolor:var(--down)\n}\n#page-monitor .c-gold{\ncolor:var(--gold)\n}\n#page-monitor .lead-name{\ncolor:#f5455c!important;font-weight:800\n}\n#page-monitor em.sp{\nfont-style:normal;font-size:8.5px;margin-left:2px;border-radius:2px;padding:0 3px;font-weight:700;white-space:nowrap;display:inline-block\n}\n#page-monitor .sp.sp-yz{\nbackground:rgba(245,69,92,.24);color:#ff9aa8\n}\n#page-monitor .sp.sp-yz-star{\nbackground:rgba(245,69,92,.34);color:#ffc2cc;border:1px solid var(--gold);font-weight:800\n}\n#page-monitor .sp.sp-dt{\nbackground:rgba(165,94,234,.24);color:#d9b8ff\n}\n#page-monitor .sp.sp-pt{\nbackground:rgba(61,139,255,.2);color:#9fc6ff\n}\n#page-monitor .sp.sp-lt{\nbackground:rgba(46,189,133,.22);color:#8ce3bf\n}\n#page-monitor .sp.sp-zq{\nbackground:rgba(255,122,69,.22);color:#ffbd9e\n}\n#page-monitor .sp.sp-dk{\nbackground:#26303f;color:#ffffff\n}\n#page-monitor .sp.sp-zt{\nbackground:rgba(240,185,11,.22);color:#f6db86\n}\n#page-monitor .sp.sp-zb{\nbackground:rgba(245,69,92,.18);color:#ff8b9a;border:1px solid rgba(245,69,92,.45)\n}\n#page-monitor .nmlist{\ndisplay:flex;flex-wrap:wrap;gap:2px 6px;align-items:baseline\n}\n#page-monitor .nm{\ndisplay:inline-block;cursor:pointer;white-space:nowrap;line-height:1.45\n}\n#page-monitor .nm.bold{\nfont-weight:800;text-decoration:underline;text-decoration-color:var(--gold);text-underline-offset:2px\n}\n#page-monitor .nm.hit{\nbackground:rgba(240,185,11,.18);border-radius:3px;padding:0 2px\n}\n#page-monitor .nm .hb{\nfont-style:normal;font-size:8px;font-weight:700;margin-left:2px;color:var(--gold)\n}\n#page-monitor .nm .zb{\nfont-style:normal;font-size:8px;font-weight:800;margin-left:2px;color:#ff8b9a\n}\n#page-monitor .empty{\ncolor:var(--dim2);font-size:9px\n}\n#page-monitor .eg{\ndisplay:block;margin:0 0 3px 0;line-height:1.55\n}\n#page-monitor .eg .gt{\nfont-weight:800;font-size:9px;display:inline-block;margin-right:2px;cursor:pointer;text-decoration:underline dotted rgba(255,255,255,.35)\n}\n#page-monitor .eg .ztc{\nfont-weight:700;font-size:8.5px;margin-left:3px;padding:0 3px;border-radius:2px;background:rgba(0,0,0,.28);color:#fff;white-space:nowrap\n}\n#page-monitor .lim-cell{\ntext-align:center;font-size:9.5px;white-space:nowrap\n}\n#page-monitor .lim-cell b{\nfont-size:10.5px;color:var(--text)\n}\n#page-monitor .lim-cell span{\nfont-size:8.5px\n}\n#page-monitor .eg .es{\ndisplay:inline-block;margin:0 5px 1px 0;font-size:9.5px;cursor:pointer;white-space:nowrap\n}\n#page-monitor .eg .es.bold{\nfont-weight:800\n}\n#page-monitor .sep{\ncolor:var(--dim2);margin:0 1px\n}\n#page-monitor .tcards{\ndisplay:flex;flex-wrap:nowrap;gap:3px;overflow-x:auto;padding:1px 0;cursor:grab\n}\n#page-monitor .tcards::-webkit-scrollbar{\nheight:4px\n}\n#page-monitor .tcards::-webkit-scrollbar-thumb{\nbackground:#26314a;border-radius:2px\n}\n#page-monitor .tcards.dragging{\ncursor:grabbing;user-select:none\n}\n#page-monitor .tcard{\ndisplay:inline-flex;flex-direction:column;align-items:flex-start;flex:0 0 auto;box-sizing:border-box;width:66px;\n  border-radius:4px;padding:2px 4px;cursor:pointer;border:1px solid rgba(255,255,255,.14);\n  font-size:8.5px;line-height:1.2;color:#151a21;transition:opacity .15s\n}\n#page-monitor .tcard.earn{\nbox-shadow:inset 0 0 0 2px #f0b90b,0 0 8px rgba(240,185,11,.35)\n}\n#page-monitor .tcard.full{\nborder-color:var(--gold)!important;box-shadow:0 0 0 1px var(--gold),0 0 8px rgba(240,185,11,.45)\n}\n#page-monitor .tcard.dim{\nopacity:.14\n}\n#page-monitor .tcard .r1, #page-monitor .tcard .r2, #page-monitor .tcard .r3, #page-monitor .tcard .r4{\ndisplay:flex;align-items:center;gap:2px;max-width:100%;line-height:1.25;flex-wrap:wrap\n}\n#page-monitor .tcard .nm{\nfont-weight:700;font-size:9px;max-width:100%;white-space:normal;word-break:break-all;line-height:1.25;\n  letter-spacing:.2px;border-bottom:1px solid rgba(21,26,33,.26);padding-bottom:1px\n}\n#page-monitor .tcard .ct{\nfont-weight:600;font-size:8px;white-space:nowrap\n}\n#page-monitor .tcard .stt{\ndisplay:inline-block;background:rgba(0,0,0,.28);color:#fff;border-radius:3px;padding:0 3px;font-size:7.5px;white-space:nowrap\n}\n#page-monitor .tcard .brkt{\ndisplay:inline-block;background:rgba(46,189,133,.9);color:#06281c;border-radius:3px;padding:0 3px;font-size:7.5px;font-weight:800;white-space:nowrap;margin-left:2px\n}\n#page-monitor .tcard .ld{\nfont-weight:800;font-size:8px;max-width:100%;white-space:normal;word-break:break-all;line-height:1.25\n}\n#page-monitor .tcard .ld em{\nfont-style:normal;font-weight:500;font-size:7.5px;margin-left:1px\n}\n#page-monitor .tcard .lad{\nfont-variant-numeric:tabular-nums;font-weight:700;font-size:7.5px;white-space:normal;word-break:break-all;\n  cursor:pointer;text-decoration:underline dotted rgba(255,255,255,.45);text-underline-offset:2px\n}\n#page-monitor .tcard .lad:hover{\ncolor:#fff\n}\n#page-monitor .tcard .src-ths{\nfont-size:7px\n}\n#page-monitor .mmask{\ndisplay:none!important\n}\n#page-monitor .mpop{\ndisplay:none;position:fixed;z-index:120;background:#131c2c;border:1px solid #46629a;border-radius:9px;\n  box-shadow:0 18px 52px rgba(0,0,0,.72);width:min(980px,94vw);max-height:86vh;overflow:auto;font-size:11px\n}\n#page-monitor .mc-floatbar{\nposition:sticky;top:0;z-index:10;display:flex;align-items:center;gap:8px;padding:7px 10px;\n  cursor:move;user-select:none;background:#1d2d49;border-bottom:1px solid #46629a;border-radius:8px 8px 0 0\n}\n#page-monitor .mc-floatgrip{\nfont-size:14px;color:#ffd24a;letter-spacing:1px\n}\n#page-monitor .mc-floattitle{\nfont-size:12px;font-weight:800;color:#fff;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap\n}\n#page-monitor .mc-floatbtn{\nbackground:#172033;color:#fff;border:1px solid #46629a;border-radius:4px;padding:2px 8px;font-size:10.5px;font-weight:700;cursor:pointer\n}\n#page-monitor .mc-floatbtn.close{\nbackground:#8a2233;border-color:#f5455c\n}\n#page-monitor .mc-floatbody{\npadding:10px 14px 12px\n}\n#page-monitor .bw-close{\ndisplay:none\n}\n#page-monitor .mpop h4{\nmargin:0 0 6px;font-size:14px;color:#fff;padding-right:70px\n}\n#page-monitor .mpop .ph{\ncolor:var(--dim);font-size:10px;margin-bottom:8px;line-height:1.65\n}\n#page-monitor .mpop .ph b{\ncolor:var(--text)\n}\n#page-monitor .kv{\ndisplay:flex;flex-wrap:wrap;gap:5px;margin:6px 0 9px\n}\n#page-monitor .kv span{\nbackground:var(--card2);border:1px solid var(--line);border-radius:4px;padding:2px 6px;font-size:10px\n}\n#page-monitor .kv span b{\ncolor:#fff\n}\n#page-monitor .lrow{\ndisplay:flex;align-items:flex-start;gap:8px;border-top:1px solid #25334d;padding:5px 0\n}\n#page-monitor .lbd{\nwidth:78px;flex:none;color:var(--gold);font-weight:700;font-size:10.5px\n}\n#page-monitor .lbd em{\ndisplay:inline-block;font-style:normal;font-size:9px;color:var(--dim);margin-left:3px\n}\n#page-monitor .lbd em.lead{\ncolor:var(--up)\n}\n#page-monitor .lstk{\nflex:1;display:flex;flex-wrap:wrap;gap:4px\n}\n#page-monitor .lstk .s{\npadding:2px 6px;border-radius:4px;background:rgba(255,255,255,.04);border:1px solid currentColor;font-size:10.5px;cursor:pointer;white-space:nowrap\n}\n#page-monitor .lstk .s.zb{\nborder-style:dashed;background:rgba(245,69,92,.09)\n}\n#page-monitor .lstk .s.hit{\nbox-shadow:0 0 0 2px rgba(240,185,11,.8);background:rgba(240,185,11,.12)\n}\n#page-monitor .lstk .s b{\nfont-weight:400\n}\n#page-monitor .lstk .s b.bold{\nfont-weight:800\n}\n#page-monitor .lfoot{\nmargin-top:8px;padding-top:6px;border-top:1px solid #25334d;color:var(--dim);font-size:9.5px;line-height:1.6\n}\n#page-monitor .tline{\nwidth:100%;border-collapse:collapse;font-size:10px;margin-top:6px\n}\n#page-monitor .tline th, #page-monitor .tline td{\nborder-bottom:1px solid #25334d;padding:4px 6px;text-align:left\n}\n#page-monitor .tline th{\ncolor:var(--dim);background:var(--card2)\n}\n#page-monitor .stg4{\ndisplay:inline-block;border-radius:3px;padding:0 4px;font-size:9.5px;font-weight:700;white-space:nowrap\n}\n#page-monitor .stg-启动{\ncolor:#f2f6ff\n}\n#page-monitor .stg-加强{\ncolor:#f5455c\n}\n#page-monitor .stg-转弱{\ncolor:#2ebd85\n}\n#page-monitor .stg-反复{\ncolor:#f0b90b\n}\n#page-monitor .lstk .s.hi5{\nbackground:rgba(240,185,11,.16);box-shadow:0 0 0 1px rgba(240,185,11,.72);border-radius:3px;padding:0 3px\n}\n#page-monitor .h5b{\ncolor:#ffd24a;font-size:8.5px;margin-left:2px;font-weight:800;white-space:nowrap\n}\n#page-monitor .tcard .hi5t{\nbackground:rgba(0,0,0,.3);color:#ffe08a;border:1px solid rgba(240,185,11,.72);border-radius:2px;padding:0 3px;font-size:8px;font-weight:800;margin-left:3px;white-space:nowrap\n}\n#page-monitor .hi5-sum{\ndisplay:inline-block;background:rgba(240,185,11,.15);border:1px solid rgba(240,185,11,.55);color:#ffd24a;border-radius:3px;padding:1px 6px;font-size:10px;margin-left:5px\n}\n#page-monitor .mc{\nmargin-top:10px;border-top:1px solid #35507a;padding-top:9px\n}\n#page-monitor .mc-hd{\nfont-size:12px;color:#fff;font-weight:800;margin-bottom:7px\n}\n#page-monitor .mc-tag{\nfont-size:9px;color:var(--dim);font-weight:400;margin-left:6px\n}\n#page-monitor .mc-bar{\ndisplay:flex;flex-wrap:wrap;gap:5px;align-items:center;margin-bottom:7px\n}\n#page-monitor .mc-bar button, #page-monitor .mc-quick{\nbackground:var(--card2);color:var(--text);border:1px solid var(--line);border-radius:4px;padding:3px 8px;font-size:10px;cursor:pointer\n}\n#page-monitor .mc-bar button.on{\nbackground:#2a4d82;border-color:#4d84cc;color:#fff;font-weight:700\n}\n#page-monitor .mc-lb{\ncolor:var(--dim);font-size:10px;margin-right:2px\n}\n#page-monitor .mc-sep{\nwidth:1px;height:14px;background:var(--line);margin:0 4px\n}\n#page-monitor .mc-kopt{\ndisplay:inline-flex;gap:5px;align-items:center\n}\n#page-monitor .mc-pick{\ndisplay:flex;flex-wrap:wrap;gap:5px;align-items:center;background:rgba(255,255,255,.02);border:1px solid var(--line);border-radius:5px;padding:5px 7px;margin-bottom:7px\n}\n#page-monitor .mc-picklist{\ndisplay:flex;flex-wrap:wrap;gap:4px;flex:1\n}\n#page-monitor .mc-item{\ndisplay:inline-flex;align-items:center;gap:3px;font-size:9.5px;color:var(--text);background:var(--card2);border:1px solid var(--line);border-radius:3px;padding:2px 5px;cursor:pointer\n}\n#page-monitor .mc-item.main{\nborder-color:#ffd24a;color:#ffd24a\n}\n#page-monitor .mc-item.hi5{\nborder-color:rgba(240,185,11,.65);background:rgba(240,185,11,.1)\n}\n#page-monitor .mc-item em{\ncolor:var(--dim2);font-style:normal;font-size:8.5px\n}\n#page-monitor .mc-h5{\ncolor:#ffd24a;font-size:8px\n}\n#page-monitor .mc-zb{\ncolor:#f5455c;font-size:8px\n}\n#page-monitor .mc-sub{\ncolor:var(--dim);font-size:9.5px;margin:4px 0 2px\n}\n#page-monitor .mc canvas{\ndisplay:block;background:#0e1623;border:1px solid #25334d;border-radius:4px\n}\n#page-monitor .mc-foot{\ncolor:var(--dim2);font-size:9px;margin-top:4px\n}\n#page-monitor .wrap, #page-monitor .mwrap{\n--dim:#ffffff;--dim2:#ffffff;--text:#ffffff\n}\n#page-monitor .mc-modebar{\nposition:sticky;top:0;z-index:30;display:flex;flex-wrap:wrap;gap:6px;align-items:center;\n  background:#0f1a2c;border:1px solid #35507a;border-radius:7px;padding:7px 10px;margin-bottom:8px;\n  box-shadow:0 4px 14px rgba(0,0,0,.45)\n}\n#page-monitor .mc-modebar .mc-mtt{\nfont-size:12px;font-weight:800;color:#fff;margin-right:4px\n}\n#page-monitor .mc-modebar .mc-modebtn{\nbackground:#172033;color:#fff;border:1px solid #35507a;border-radius:5px;\n  padding:6px 12px;font-size:12px;font-weight:700;cursor:pointer\n}\n#page-monitor .mc-modebar .mc-modebtn.on{\nbackground:#2a4d82;border-color:#6aa6ff;color:#fff;box-shadow:0 0 0 1px #6aa6ff\n}\n#page-monitor .mc-modebar .mc-mhint{\nmargin-left:auto;font-size:11px;color:#fff\n}\n\n#page-monitor .mc-toolbar{\ndisplay:flex;flex-wrap:wrap;gap:6px;align-items:center;background:#0f1a2c;\nborder:1px solid #35507a;border-radius:7px;padding:6px 10px;margin-bottom:8px\n}\n#page-monitor .mc-toolbar .mc-mtt{font-size:12px;font-weight:800;color:#fff;margin-right:3px}\n#page-monitor .mc-toolbar .mc-rng button{background:#172033;color:#fff;border:1px solid #35507a;\nborder-radius:5px;padding:4px 10px;font-size:11.5px;font-weight:700;cursor:pointer}\n#page-monitor .mc-toolbar .mc-rng button.on{background:#2a4d82;border-color:#6aa6ff;color:#fff}\n#page-monitor .mc-toolbar .mc-dateinp{background:#172033;color:#fff;border:1px solid #35507a;\nborder-radius:5px;padding:4px 8px;font-size:12px;color-scheme:dark}\n#page-monitor .mc-toolbar .mc-gobtn{background:#2a4d82;border-color:#6aa6ff;color:#fff;\npadding:4px 12px;font-size:11.5px;font-weight:700;cursor:pointer}\n#page-monitor .mc-toolbar .mc-jumptip{font-size:11px;color:#ffd24a}\n#page-monitor .mc-toolbar .mc-cnt{margin-left:auto;font-size:11px;color:#fff}\n#page-monitor .mtable tr.mc-jump-hi td{background:rgba(255,210,74,.15)!important;\nbox-shadow:inset 0 0 0 1px rgba(255,210,74,.7)}\n#page-monitor .mode-pc{\nfont-size:14px\n}\n#page-monitor .mode-pc h1{\nfont-size:23px\n}\n#page-monitor .mode-pc h1 small{\nfont-size:13px\n}\n#page-monitor .mode-pc .sub{\nfont-size:13px\n}\n#page-monitor .mode-pc .bar{\npadding:9px 12px;gap:8px\n}\n#page-monitor .mode-pc .bar button, #page-monitor .mode-pc .bar select, #page-monitor .mode-pc .bar input{\nfont-size:13px;padding:6px 12px\n}\n#page-monitor .mode-pc .bar input{\nwidth:170px\n}\n#page-monitor .mode-pc .bar label{\nfont-size:13px\n}\n#page-monitor .mode-pc #cnt{\nfont-size:13px!important\n}\n#page-monitor .mode-pc .legend{\npadding:8px 12px;max-height:120px\n}\n#page-monitor .mode-pc .legend .lh{\nfont-size:12px\n}\n#page-monitor .mode-pc .legend button{\nfont-size:12px;padding:3px 9px;margin:0 6px 6px 0\n}\n#page-monitor .mode-pc .note{\nfont-size:12px\n}\n#page-monitor .mode-pc .mtable{\nfont-size:12.5px\n}\n#page-monitor .mode-pc .mtable th{\nfont-size:12.5px;padding:8px 6px\n}\n#page-monitor .mode-pc .mtable td{\nfont-size:12.5px;padding:6px 6px;line-height:1.55\n}\n#page-monitor .mode-pc .mtable .dt{\nfont-size:13px\n}\n#page-monitor .mode-pc .mtable .stg2{\nfont-size:11px\n}\n#page-monitor .mode-pc .tdate .dfear, #page-monitor .mode-pc .dt-cell .dfear{\nfont-size:10.5px\n}\n#page-monitor .mode-pc .mtable .sup-compress{\nfont-size:10.5px\n}\n#page-monitor .mode-pc .mtable td.stat-cell{\nfont-size:12px\n}\n#page-monitor .mode-pc .mtable .stat-lg, #page-monitor .mode-pc .mtable .stat-sep{\nfont-size:11px\n}\n#page-monitor .mode-pc .nm .hb, #page-monitor .mode-pc .nm .zb, #page-monitor .mode-pc em.sp{\nfont-size:10.5px\n}\n#page-monitor .mode-pc .eg .gt, #page-monitor .mode-pc .eg .ztc, #page-monitor .mode-pc .eg .es{\nfont-size:11.5px\n}\n#page-monitor .mode-pc .lim-cell{\nfont-size:12.5px\n}\n#page-monitor .mode-pc .lim-cell b{\nfont-size:13.5px\n}\n#page-monitor .mode-pc .lim-cell span{\nfont-size:11px\n}\n#page-monitor .mode-pc .tcard{\nwidth:92px;font-size:11px;padding:4px 6px\n}\n#page-monitor .mode-pc .tcard .nm{\nfont-size:12px\n}\n#page-monitor .mode-pc .tcard .ct, #page-monitor .mode-pc .tcard .ld, #page-monitor .mode-pc .tcard .lad{\nfont-size:10px\n}\n#page-monitor .mode-pc .tcard .stt, #page-monitor .mode-pc .tcard .brkt, #page-monitor .mode-pc .tcard .hi5t{\nfont-size:9.5px\n}\n#page-monitor .mode-pc .mpop{\nfont-size:13px;width:min(1060px,96vw)\n}\n#page-monitor .mode-pc .mc-floattitle{\nfont-size:14px\n}\n#page-monitor .mode-pc .mc-floatbtn{\nfont-size:12px\n}\n#page-monitor .mode-pc .mpop h4{\nfont-size:17px\n}\n#page-monitor .mode-pc .mpop .ph, #page-monitor .mode-pc .kv span, #page-monitor .mode-pc .lbd, #page-monitor .mode-pc .lstk .s, #page-monitor .mode-pc .lfoot, #page-monitor .mode-pc .tline{\nfont-size:12.5px\n}\n#page-monitor .mode-pc .mc-hd{\nfont-size:15px\n}\n#page-monitor .mode-pc .mc-tag, #page-monitor .mode-pc .mc-lb, #page-monitor .mode-pc .mc-sub, #page-monitor .mode-pc .mc-bar button, #page-monitor .mode-pc .mc-quick, #page-monitor .mode-pc .mc-item, #page-monitor .mode-pc .mc-foot, #page-monitor .mode-pc .hi5-sum{\nfont-size:12px\n}\n#page-monitor .mode-mobile .wrap{\npadding:6px 6px 24px\n}\n#page-monitor .mode-mobile h1{\nfont-size:17px\n}\n#page-monitor .mode-mobile h1 small{\nfont-size:10px\n}\n#page-monitor .mode-mobile .sub{\nfont-size:11px\n}\n#page-monitor .mode-mobile .bar{\npadding:6px;gap:4px\n}\n#page-monitor .mode-mobile .bar button, #page-monitor .mode-mobile .bar select, #page-monitor .mode-mobile .bar input{\nfont-size:11px;padding:4px 6px\n}\n#page-monitor .mode-mobile .bar input{\nwidth:96px\n}\n#page-monitor .mode-mobile .bar label{\nfont-size:11px\n}\n#page-monitor .mode-mobile .legend{\npadding:5px 7px;max-height:70px\n}\n#page-monitor .mode-mobile .legend .lh, #page-monitor .mode-mobile .legend button{\nfont-size:10px\n}\n#page-monitor .mode-mobile .note{\nfont-size:10px\n}\n#page-monitor .mode-mobile .tblbox{\nmax-height:78vh;-webkit-overflow-scrolling:touch\n}\n#page-monitor .mode-mobile .mtable{\nfont-size:10.5px\n}\n#page-monitor .mode-mobile .mtable th{\nfont-size:10px;padding:4px 3px\n}\n#page-monitor .mode-mobile .mtable td{\nfont-size:10.5px;padding:3px 3px\n}\n#page-monitor .mode-mobile .tcard{\nwidth:62px;font-size:8.5px\n}\n#page-monitor .mode-mobile .tcard .nm{\nfont-size:9.5px\n}\n#page-monitor .mode-mobile .mpop{\nwidth:98vw;max-height:94vh;padding:0;font-size:11px\n}\n#page-monitor .mode-mobile .mc-floatbody{\npadding:8px 10px 10px\n}\n#page-monitor .mode-mobile .mpop h4{\nfont-size:14px\n}\n#page-monitor .mode-mobile .mc canvas{\nmax-width:100%\n}\n#page-monitor .sf-item{\nmargin-bottom:4px;white-space:nowrap;line-height:1.5\n}\n#page-monitor .sf-opcl{\nfont-size:8.5px;color:#fff;margin-left:3px;white-space:nowrap\n}\n#page-monitor .sup-names{\nmargin-top:2px;font-size:9px;line-height:1.45\n}\n#page-monitor .sup-names>div{\nwhite-space:nowrap\n}\n#page-monitor .stat-line{\ndisplay:block;line-height:1.65;white-space:nowrap\n}\n#page-monitor .stat-line .stat-lg{\ndisplay:inline-block;min-width:62px\n}\n#page-monitor .cand-sum{\nmargin-top:3px;font-size:8.5px;line-height:1.45;color:#fff;white-space:nowrap\n}\n#page-monitor .mc-wait{\ndisplay:inline-block;background:rgba(240,185,11,.18);border:1px solid rgba(240,185,11,.6);color:#ffd24a;border-radius:3px;padding:0 3px;font-size:9px\n}\n#page-monitor .mode-pc .sf-opcl, #page-monitor .mode-pc .sup-names, #page-monitor .mode-pc .cand-sum{\nfont-size:11px\n}\n#page-monitor .mode-pc .stat-line{\nline-height:1.8\n}\n#page-monitor .mode-pc .mc-wait{\nfont-size:11px\n}\n#page-monitor .bar input::placeholder{\ncolor:#fff;opacity:1\n}\n#page-monitor .mode-mobile .mc-picklist{\nwidth:100%;flex:1 1 100%\n}\n#page-monitor .mode-mobile .mc-modebar .mc-mhint{\nmargin-left:0\n}\n#page-monitor .mc-yearsel{\nbackground:#172033;color:#fff;border:1px solid #35507a;border-radius:5px;padding:5px 8px;font-size:12px;font-weight:700;cursor:pointer\n}\n#page-monitor .mc-yearsel option{\nbackground:#172033;color:#fff\n}\n#page-monitor .mc-yl{\nfont-size:11px;color:#ffd24a;white-space:nowrap\n}\n#page-monitor .mode-mobile .mc-yearsel{\nfont-size:11px;padding:4px 5px\n}\n#page-monitor .legend .lh{\ncursor:pointer;user-select:none;display:flex;align-items:center;gap:6px\n}\n#page-monitor .legend.folded #mlg{\ndisplay:none\n}\n#page-monitor .mc-lgarrow{\ndisplay:inline-block;color:#ffd24a;font-size:11px;transition:transform .15s\n}\n#page-monitor .legend:not(.folded) .mc-lgarrow{\ntransform:rotate(90deg)\n}\n#page-monitor .mc-apply{\nbackground:#2a5aa8;color:#fff;border:1px solid #6ea8ff;border-radius:4px;padding:3px 10px;font-size:10.5px;font-weight:800;cursor:pointer;margin-left:6px\n}\n#page-monitor .mc-apply:hover{\nbackground:#3a72c8\n}\n#page-monitor .mode-mobile .mc-apply{\npadding:2px 6px;font-size:10px\n}\n#page-monitor .rlt{\nfont-style:normal;font-size:8px;font-weight:800;margin-left:3px;padding:0 2px;border:1px solid currentColor;border-radius:2px;opacity:.95\n}\n.ctch-cell{cursor:pointer}\n.ctch-nm{display:inline-block;cursor:pointer;white-space:nowrap;color:#fff;margin:0}\n.ctch-nm.hi{font-weight:800;color:#ffd24a;text-shadow:0 0 6px rgba(240,185,11,.55)}\n.ctch-nm:hover{text-decoration:underline}\n#page-monitor .ctch-nm.ld-box{border:1.5px solid #ff4d6d;border-radius:3px;padding:0 3px;background:rgba(255,77,109,.10);box-shadow:0 0 6px rgba(255,77,109,.45)}\n.ctch-nm .ctch-b{font-style:normal;font-size:9px;font-weight:700;margin-left:1px;color:inherit;opacity:.92}\n#page-monitor .mc-ysel,#page-monitor .mc-msel,#page-monitor .mc-dsel{background:var(--card2);color:var(--text);border:1px solid var(--line);border-radius:4px;padding:4px 6px;font-size:11px;outline:none}\n#page-monitor .mc-dunit{font-size:11px;color:#fff;margin-right:2px}\n.ctch-item.kw{border:1.5px solid #ff4d6d;background:rgba(255,77,109,.16);color:#ffd6de}\n.ctch-item.kw em .kw-tag{color:#ff6b85;font-weight:800}\n.ctch-sec{margin-top:8px;border-top:1px solid #25334d;padding-top:6px}\n.ctch-sec h5{margin:0 0 5px;font-size:12px;color:#ffd24a;font-weight:800}\n.ctch-item{display:inline-block;margin:0 5px 4px 0;padding:2px 6px;border-radius:4px;\n  background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.25);font-size:10.5px;cursor:pointer;white-space:nowrap;color:#fff}\n.ctch-item.lb{font-weight:800;color:#ffd24a;border-color:#f0b90b;background:rgba(240,185,11,.15)}\n.ctch-item.zb{border-style:dashed;border-color:#f5455c;color:#ff9aa8}\n.ctch-item em{font-style:normal;color:#fff;font-size:9px;margin-left:3px;opacity:.92}\n#page-monitor .mc-dayexp{\nmargin-top:4px;padding-top:3px;border-top:1px dashed rgba(120,140,170,.30);text-align:right\n}\n#page-monitor .mc-dayexp-btn{\nbackground:#172033;color:#ffd24a;border:1px solid #46629a;border-radius:3px;\npadding:1px 6px;font-size:9px;font-weight:700;cursor:pointer;white-space:nowrap\n}\n#page-monitor .mc-dayexp-btn:hover{\nbackground:#2a4d82;border-color:#6aa6ff;color:#fff\n}\n#page-monitor .mode-pc .mc-dayexp-btn{font-size:11px;padding:2px 8px}\n#page-monitor .mode-mobile .mc-dayexp-btn{font-size:9px;padding:1px 5px}#page-monitor .mtable{width:1778px}\n#page-monitor .mtable th.exph-col{color:#ffd24a}\n#page-monitor .exph{font-style:normal;font-size:9px;color:var(--dim2);font-weight:400;margin-left:2px}\n#page-monitor .exp-cell{min-width:180px}\n#page-monitor .exp-hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:3px}\n#page-monitor .exp-rule{background:none;border:1px solid rgba(240,185,11,.35);color:#ffd24a;border-radius:3px;font-size:9px;padding:0 4px;cursor:pointer}\n#page-monitor .exp-rule:hover{background:rgba(240,185,11,.16)}\n#page-monitor .exp-nm{display:inline-block;margin:1px 4px 2px 0;padding:1px 4px;border:1px solid rgba(240,185,11,.28);border-radius:3px;cursor:pointer;white-space:nowrap;background:rgba(240,185,11,.05)}\n#page-monitor .exp-nm:hover{border-color:#ffd24a;background:rgba(240,185,11,.18)}\n#page-monitor .exp-nm em{font-style:normal;color:var(--dim);font-size:8.5px;margin-left:2px}\n#page-monitor .exp-nm i{font-style:normal;color:#ffd24a;font-size:8.5px;margin-left:3px;font-weight:700}\n#page-monitor .exp-empty{color:var(--dim2)}\n#mpop .exp-box{font-size:11px;line-height:1.7}\n#mpop .exp-title{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px}\n#mpop .exp-title h4{margin:0;font-size:15px}\n#mpop .exp-badge{display:inline-block;padding:1px 7px;border-radius:3px;font-size:10px;font-weight:700;background:rgba(240,185,11,.18);border:1px solid rgba(240,185,11,.55);color:#ffd24a}\n#mpop .exp-sub{color:var(--dim);font-size:10px;margin-bottom:9px}\n#mpop .exp-row{display:flex;gap:8px;padding:6px 8px;margin-bottom:5px;border:1px solid var(--line);border-radius:5px;background:var(--card2)}\n#mpop .exp-k{flex:0 0 62px;font-weight:700;font-size:10.5px;color:#ffd24a}\n#mpop .exp-row[data-k='一致预期'] .exp-k{color:#9ab0ce}\n#mpop .exp-row[data-k='实际表现'] .exp-k{color:var(--up)}\n#mpop .exp-row[data-k='题材效应'] .exp-k{color:#2ebd85}\n#mpop .exp-v{flex:1;color:var(--text);font-size:10.5px}\n#mpop .exp-foot{margin-top:8px;padding-top:7px;border-top:1px solid var(--line);color:var(--dim);font-size:10px}\n#mpop .exp-btn{margin-top:8px;background:#2a4d82;border:1px solid #4d84cc;color:#fff;border-radius:4px;padding:4px 10px;font-size:10.5px;cursor:pointer}\n#mpop .exp-btn:hover{background:#35609e}\n#page-monitor .nm .ld-prefix{color:var(--up);font-style:normal;font-weight:800;margin-right:1px}\n#mpop .ex4{background:var(--card2);border:1px solid var(--line);border-radius:6px;padding:7px 9px;margin:7px 0 9px}\n#mpop .ex4-h{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:11px;font-weight:700;color:#ffd24a;margin-bottom:6px}\n#mpop .ex4-h em{font-style:normal;font-size:9px;color:var(--dim2);font-weight:400}\n#mpop .ex4-row{display:flex;gap:5px;flex-wrap:wrap;margin-bottom:6px}\n#mpop .ex4-s{flex:1;min-width:110px;border:1px solid var(--line);border-radius:4px;padding:4px 6px;background:rgba(255,255,255,.02);opacity:.48}\n#mpop .ex4-s.on{opacity:1;border-color:#ffd24a;background:rgba(240,185,11,.12)}\n#mpop .ex4-s b{display:block;font-size:10.5px}\n#mpop .ex4-s span{display:block;font-size:9px;color:var(--dim);line-height:1.4;margin-top:1px}\n#mpop .ex4-why{font-size:10px;color:var(--text);line-height:1.6;padding:5px 7px;border-left:2px solid var(--up);background:rgba(245,69,92,.07);border-radius:0 4px 4px 0}\n#mpop .ex4-why b{color:#ffd24a}\n";
    var st=document.createElement('style'); st.id='monitor-ui-css'; st.textContent=css;
    document.head.appendChild(st);
    host.innerHTML="<div class=\"mwrap\">\n<div class=\"mc-modebar\"><span class=\"mc-mtt\">年份</span><select id=\"mmc-year\" class=\"mc-yearsel\"></select><span id=\"mmc-yload\" class=\"mc-yl\"></span><span class=\"mc-sep\" style=\"width:1px;height:20px;background:#35507a;margin:0 3px\"></span><span class=\"mc-mtt\">显示模式</span><button class=\"mc-modebtn on\" data-mode=\"pc\">电脑模式（大字）</button><button class=\"mc-modebtn\" data-mode=\"mobile\">手机模式（适配手机屏幕）</button><span class=\"mc-mhint\">切换后自动记住选择 · 日K/分时随窗口自适应</span></div>\n<div class=\"mc-toolbar\"><span class=\"mc-mtt\">显示范围</span><span id=\"mmc-rngbtns\" class=\"mc-rng\"></span><span class=\"mc-sep\" style=\"width:1px;height:18px;background:#35507a;margin:0 3px\"></span><span class=\"mc-mtt\">跳转日期</span><select id=\"mmc-jy\" class=\"mc-ysel\"></select><span class=\"mc-dunit\">年</span><select id=\"mmc-jm\" class=\"mc-msel\"></select><span class=\"mc-dunit\">月</span><select id=\"mmc-jd\" class=\"mc-dsel\"></select><span class=\"mc-dunit\">日</span><button id=\"mmc-jumpgo\" class=\"mc-gobtn\">跳转</button><span id=\"mmc-jumptip\" class=\"mc-jumptip\"></span><span id=\"mmc-cnt\" class=\"mc-cnt\"></span></div>\n<h1>市场监控明细表 <small>接力情绪 × 题材炒作合并 · 涨跌停统计</small></h1>\n<div class=\"legend folded\" id=\"mmc-legend\"><div class=\"lh\" id=\"mmc-lghead\">题材固定色图例 <span class=\"mc-lgarrow\">▸</span><span style=\"font-weight:400;font-size:10px;color:#fff\">（点击展开/收起，再点色块只看该题材）</span></div><div id=\"mlg\"></div></div>\n<div class=\"tblbox\"><table class=\"mtable\" id=\"mT\">\n<colgroup>\n<col style=\"width:70px\"><col style=\"width:72px\"><col style=\"width:72px\"><col style=\"width:104px\"><col style=\"width:124px\"><col style=\"width:112px\"><col style=\"width:88px\">\n<col style=\"width:104px\"><col style=\"width:104px\"><col style=\"width:118px\"><col style=\"width:214px\"><col style=\"width:168px\"><col style=\"width:172px\"><col style=\"width:560px\">\n</colgroup>\n<thead><tr>\n<th class=\"fcol\">日期</th><th>涨停</th><th>跌停</th><th>空间压制</th><th>空间龙头</th><th>领航股</th><th>当日板数</th>\n<th>2板</th><th>3板</th><th>4板及以上</th><th class=\"exph-col\">超预期<em class=\"exph\">点名看依据</em></th><th>每日赚钱效应股</th><th>明日赚钱效应候选</th><th>题材炒作</th>\n</tr></thead><tbody id=\"mtb\"></tbody></table></div>\n</div>\n<div class=\"mmask\" id=\"mmask\"></div>\n<div class=\"mpop\" id=\"mpop\"></div>";
    
var MON=(window.MONITOR_YEAR&&window.MONITOR_YEAR['2026'])||window.MONITOR;;
var DAYS=MON.days,COLORS=MON.colors,RANKS=MON.ranks,C=MON.color;
var STAGE_SOLID={'节点':'#9fe3e0','补涨':'#ffd24a','突破':'#f5455c','主升':'#a55eea'};
var STAGE_TXT={'节点':'#1f4f4c','补涨':'#5a4300','突破':'#fff','主升':'#fff'};
var RELAY_LB_COLOR={'2':C.blue,'3':C.gold,'4p':C.up};
var RANGE=9999,THEME='',QUERY='',ONLYBOLD=false;
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function col(th){return th&&th!=='未归类'?(COLORS[th]||'#8ba0c0'):'#7c8aa3';}
function pct(v){if(v==null||isNaN(v))return '<span style="color:var(--dim2)">—</span>';var c=v>0?'c-up':(v<0?'c-down':'');return '<span class="'+c+'">'+(v>0?'+':'')+Number(v).toFixed(2)+'%</span>';}
function limCell(n,diff){if(n==null)return '<td class="lim-cell num" style="color:var(--dim2)">—</td>';var dd=(diff==null?'':'(<span class="'+(diff>0?'c-up':(diff<0?'c-down':''))+'">'+(diff>0?'+':'')+diff+'</span>)');return '<td class="lim-cell num" title="同花顺口径 · 较上一交易日 '+(diff==null?'无对比':(diff>0?'+':'')+diff)+' 家"><b>'+n+'</b> '+dd+'</td>';}
var SP_CLS={'一字':'sp-yz-star','赚T':'sp-zq','赚钱':'sp-zq','地天':'sp-dt','普通':'sp-pt','长腿':'sp-lt','低开':'sp-dk','炸板':'sp-zb'};
function shCls(s){return SP_CLS[s]||'sp-pt';}
function shName(s,b){var nm=(s==='赚T')?'赚钱':(s||'');return (nm==='赚钱'&&(b==null||Number(b)<=1))?'':nm;}
function spTag(s,b){var nm=shName(s,b);return nm?'<em class="sp '+shCls(s)+'">'+esc(nm)+'</em>':'';}
function fmtDate(d){return d?String(d).slice(5):'';}
var ROLE_COL={'龙头':'#ff4d6d','前龙头':'#ffd24a','助攻':'#4da3ff','跟风':'#5be0b0'};
function roleOf(s,b,mx){return s.role||(b===mx?'龙头':(b>=2?'助攻':'跟风'));}
var ROLE_LEG='<span style="color:#ff4d6d">龙头</span> / <span style="color:#ffd24a">前龙头</span> / <span style="color:#4da3ff">助攻</span> / <span style="color:#5be0b0">跟风</span>';
function numPct(v){if(v==null||isNaN(v))return '—';var c=v>0?'c-up':(v<0?'c-down':'');return '<span class="'+c+'">'+(v>0?'+':'')+Number(v).toFixed(2)+'%</span>';}
function nextPct(r,isCl){var v=isCl?r.ncl:r.nop;
  if(v!=null)return pct(v);
  if(DAYS.length&&r.d===DAYS[DAYS.length-1].d)return '<span class="mc-wait">待下个交易日收盘后补充</span>';
  return '<span style="color:var(--dim2)">—</span>';
}
function waitNext(){return '<span class="mc-wait">待下个交易日收盘后补充</span>';}
function nxtTxt(s){return (s.nop!=null||s.ncl!=null)?' 次开'+numPct(s.nop)+' 次收'+numPct(s.ncl):'';}
function initBar(){
  var rg=document.getElementById('mrng');if(rg)rg.textContent=DAYS[0].f+' ~ '+DAYS[DAYS.length-1].f+'（'+DAYS.length+'个交易日）';
  var rb=document.getElementById('mmc-rngbtns');
  if(rb){
    var bs=[[9999,'全年'],[30,'近30日'],[60,'近60日'],[90,'近90日']];
    rb.innerHTML=bs.map(function(x){return '<button data-n="'+x[0]+'" class="'+(RANGE===x[0]?'on':'')+'">'+x[1]+'</button>';}).join('');
    rb.querySelectorAll('button').forEach(function(b){b.onclick=function(){RANGE=+b.dataset.n;render();};});
  }
  initJump();
  var sel=document.getElementById('mthemeSel');
  if(sel){
    sel.innerHTML='<option value="">全部题材</option>'+Object.keys(RANKS).sort(function(a,b){return RANKS[a]-RANKS[b];}).map(function(k){return '<option value="'+esc(k)+'">'+esc(k)+'</option>';}).join('');
    sel.onchange=function(){THEME=sel.value;render();};
  }
  var qi=document.getElementById('mq');if(qi)qi.oninput=function(){QUERY=this.value.trim();render();};
  var ob=document.getElementById('monlyBold');if(ob)ob.onchange=function(){ONLYBOLD=this.checked;render();};
  var px=document.getElementById('mpopx');if(px)px.onclick=closePop;document.getElementById('mmask').onclick=closePop;
  var lg=document.getElementById('mmc-legend'),lh=document.getElementById('mmc-lghead');
  if(lg&&lh){
    lh.onclick=function(){lg.classList.toggle('folded');try{localStorage.setItem('mon_legend_fold',lg.classList.contains('folded')?'1':'0');}catch(e){}};
    try{if(localStorage.getItem('mon_legend_fold')==='0')lg.classList.remove('folded');}catch(e){}
  }
}
function fmtIn(d){return d?(d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6,8)):'';}
function jdMax(y,m){return new Date(+y,+m,0).getDate();}
function jdFill(y,m,d){
  var sy=document.getElementById('mmc-jy'),sm=document.getElementById('mmc-jm'),sd=document.getElementById('mmc-jd');
  if(!sy||!sm||!sd)return;
  var maxY=DAYS.length?+DAYS[DAYS.length-1].d.slice(0,4):2026;if(maxY<2026)maxY=2026;
  if(sy.options.length!==maxY-2014){var oh='';for(var k=2015;k<=maxY;k++)oh+='<option value="'+k+'">'+k+'</option>';sy.innerHTML=oh;}
  sy.value=String(y);
  if(sm.options.length!==12){var mh='';for(var j=1;j<=12;j++)mh+='<option value="'+j+'">'+j+'</option>';sm.innerHTML=mh;}
  sm.value=String(m);
  var mx=jdMax(y,m),dh='';for(var q=1;q<=mx;q++)dh+='<option value="'+q+'">'+q+'</option>';
  sd.innerHTML=dh;sd.value=String(Math.min(Math.max(1,+d||1),mx));
}
function jdVal(){var sy=document.getElementById('mmc-jy'),sm=document.getElementById('mmc-jm'),sd=document.getElementById('mmc-jd');return sy&&sm&&sd?((''+sy.value)+'-'+('0'+sm.value).slice(-2)+'-'+('0'+sd.value).slice(-2)):'';}
function jdSet(v){v=String(v||'').replace(/-/g,'');if(v.length<8)return;jdFill(+v.slice(0,4),+v.slice(4,6),+v.slice(6,8));}
function initJump(){
  var sy=document.getElementById('mmc-jy'),sm=document.getElementById('mmc-jm'),sd=document.getElementById('mmc-jd'),go=document.getElementById('mmc-jumpgo');
  if(!go||!sy||!sm||!sd)return;
  var last=DAYS.length?DAYS[DAYS.length-1].d:'20261225';
  var cur=window.__monJumpTarget||last;
  jdFill(+cur.slice(0,4),+cur.slice(4,6),+cur.slice(6,8));
  sy.onchange=function(){jdFill(+sy.value,+sm.value,+sd.value);};
  sm.onchange=function(){jdFill(+sy.value,+sm.value,+sd.value);};
  go.onclick=function(){window.__monJumpDate&&window.__monJumpDate(jdVal());};
  [sy,sm,sd].forEach(function(el){el.onkeydown=function(e){if(e.key==='Enter')go.click();};});
}
function hiJump(target){
  var row=document.querySelector('#mtb tr[data-dt="'+target+'"]');
  if(!row)return;
  document.querySelectorAll('#mtb tr.mc-jump-hi').forEach(function(r){r.classList.remove('mc-jump-hi');});
  row.classList.add('mc-jump-hi');
  try{row.scrollIntoView({block:'center',behavior:'smooth'});}catch(e){}
}
function doJump(v){
  var tip=document.getElementById('mmc-jumptip');
  if(!DAYS.length)return;
  v=String(v||'').replace(/-/g,'');
  var exact=DAYS.some(function(x){return x.d===v;});
  var target=v;
  if(!exact){
    var cand=DAYS.filter(function(x){return x.d<=v;});
    target=cand.length?cand[cand.length-1].d:DAYS[0].d;
  }
  var changed=false;
  if(RANGE<9999){RANGE=9999;changed=true;}
  if(THEME||QUERY||ONLYBOLD){
    THEME='';QUERY='';ONLYBOLD=false;changed=true;
    var q=document.getElementById('mq');if(q)q.value='';
    var ts=document.getElementById('mthemeSel');if(ts)ts.value='';
    var ob=document.getElementById('monlyBold');if(ob)ob.checked=false;
  }
  jdSet(target);
  if(tip)tip.textContent=exact?('已定位 '+fmtIn(target)):(fmtIn(v)+' 无数据，已定位最近交易日 '+fmtIn(target));
  window.__monJumpTarget=target;
  if(changed){initBar();render();}
  hiJump(target);
}
window.__monJumpDate=function(v){
  var tip=document.getElementById('mmc-jumptip');
  v=v||jdVal();
  if(!v){if(tip)tip.textContent='请先选择日期';return;}
  var cy=DAYS.length?DAYS[0].d.slice(0,4):'';
  if(v.slice(0,4)!==cy){
    if(window.__monLoadYear){window.__monPendingJump=v;if(tip)tip.textContent='加载 '+v.slice(0,4)+' 年数据…';window.__monLoadYear(v.slice(0,4));}
    else if(tip)tip.textContent='当前数据仅含 '+cy+' 年';
    return;
  }
  doJump(v);
};
window.__monApplyYear=function(m){MON=m;DAYS=m.days;COLORS=m.colors;RANKS=m.ranks;C=m.color;RANGE=9999;THEME='';var q=document.getElementById('mq');if(q)q.value='';QUERY='';var ts=document.getElementById('mthemeSel');if(ts)ts.value='';if(window.__monModeApply)window.__monModeApply();initBar();render();};initJump();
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
/* 当日题材龙头集合（含卡位龙头）：复盘题材卡 leader + 梯队 role=龙头 + 当日卡位 */
function leaderSet(d){
  var S={};
  (d.tcards||[]).forEach(function(t){ if(t.leader&&t.leader.c)S[String(t.leader.c)]=1; });
  Object.keys(d.lad||{}).forEach(function(th){
    var o=d.lad[th]||{};
    if(o.leader)S[String(o.leader)]=1;
    (o.lst||[]).forEach(function(z){ if(z.role==='龙头'&&z.c)S[String(z.c)]=1; });
  });
  ((window.EXPECT_DATA&&window.EXPECT_DATA[d.d])||[]).forEach(function(x){
    if((x.tags||[]).indexOf('卡位')>=0)S[x.c]=1;
  });
  return S;
}
/* 列表个股：只显示名称（4板及以上、赚钱效应股附连板高度标记） */
function nmHtml(r,d,extra,allHb,ldMark){
  var c=col(r.th),b=r.bold?' bold':'';
  var tip=r.n+' · '+r.b+'板 · '+r.th+(r.t?' · '+r.t:'')+' · 形态 '+(shName(r.sh,r.b)||'—')+
          ' · 开'+(r.op==null?'—':r.op+'%')+' 收'+(r.cl==null?'—':r.cl+'%')+(r.bold?' · 次日继续连板':'')+'｜点击查看个股详情与当日题材梯队';
  return '<span class="nm'+b+(extra||'')+'" style="color:'+c+'" data-c="'+r.c+'" data-n="'+esc(r.n)+'" data-d="'+d+'" data-th="'+esc(r.th)+'" title="'+esc(tip)+'">'+
    (ldMark?'<em class="ld-prefix">龙·</em>':'')+esc(r.n)+((allHb||r.b>=4)?'<em class="hb">'+r.b+'板</em>':'')+(r.zb?'<em class="zb">炸</em>':'')+'</span>';
}
function joinNm(arr,d,allHb,ldSet){
  return arr.map(function(r){return nmHtml(r,d,'',allHb,ldSet&&ldSet[r.c]);}).join('<span class="sep">、</span>')||'<span class="empty">—</span>';
}
function statCells(d){
  if(!d.cur)return '<td>—</td>';
  return '<td class="stat-cell">'+['2','3','4p'].map(function(g,i){
    var lb=['2板','3板','4板及以上'][i];
    return '<div class="stat-line"><span class="stat-lg" style="color:'+RELAY_LB_COLOR[g]+'">'+lb+'</span>'+
      '<span class="stat-v" data-t="'+d.d+'" data-g="'+g+'" data-k="cur" title="点击看当日'+g+'板个股">'+esc(d.cur[g])+'</span></div>';
  }).join('')+'</td>';
}
function candHtml(d){
  var arr=d.cand||[];
  if(!arr.length)return '<span class="empty">—</span>';
  var eg={};arr.forEach(function(x){(eg[x.th||'未归类']||(eg[x.th||'未归类']=[])).push(x);});
  var body=Object.keys(eg).sort(function(a,b){return (RANKS[a]||9999)-(RANKS[b]||9999);}).map(function(th){
    var ga=eg[th].sort(function(a,b){return b.b-a.b||(a.t||'99:99').localeCompare(b.t||'99:99');});
    var nm=ga.map(function(x){
      var tip=esc(x.n)+' · '+x.b+'板 · '+esc(x.th||'未归类')+
        ' · 今日开'+(x.op==null?'—':x.op+'%')+' 收'+(x.cl==null?'—':x.cl+'%')+
        ' · 次日开'+(x.nop==null?'待补充':x.nop+'%')+' 收'+(x.ncl==null?'待补充':x.ncl+'%')+
        '｜点击查看个股详情与日K/分时';
      return '<span class="nm" style="color:'+col(x.th)+'" data-c="'+x.c+'" data-n="'+esc(x.n)+'" data-d="'+d.d+'" data-th="'+esc(x.th||'未归类')+'" title="'+tip+'">'+
        esc(x.n)+'<em class="hb">'+x.b+'板</em>'+(x.nx&&x.nx.zt?'<em class="zb">兑现</em>':'')+'</span>';
    }).join('<span class="sep">、</span>');
    return '<div class="eg" style="color:'+col(th)+'"><span class="gt" data-th="'+esc(th)+'" data-d="'+d.d+'">'+esc(th)+'</span><em class="ztc">'+ga.length+'</em>：'+nm+'</div>';
  }).join('');
  var ops=arr.map(function(x){return x.nop;}).filter(function(v){return v!=null;});
  var cls=arr.map(function(x){return x.ncl;}).filter(function(v){return v!=null;});
  if(!ops.length&&!cls.length)return body+'<div class="cand-sum">次日情况：'+waitNext()+'</div>';
  function av(a){return a.length?('<span class="'+(a.reduce(function(p,q){return p+q;},0)/a.length>=0?'c-up':'c-down')+'">'+
    (a.reduce(function(p,q){return p+q;},0)/a.length>=0?'+':'')+(a.reduce(function(p,q){return p+q;},0)/a.length).toFixed(2)+'%</span>'):'—';}
  var hit=arr.filter(function(x){return x.nx&&x.nx.zt;}).length;
  return body+'<div class="cand-sum">次日 开 '+av(ops)+' / 收 '+av(cls)+' · 兑现 <b>'+hit+'</b>/'+arr.length+
    ' <span style="color:var(--dim2)">('+esc(d.candSrc||'同口径推算')+')</span></div>';
}
function fearTag(d){
  var f=d.fear; if(!f)return '';
  return '<span class="dfear" data-d="'+d.d+'" style="color:'+f.color+'" title="'+fmtDate(d.d)+' 当日情绪：'+f.name+'（历史'+f.p+'%分位）· 收盘涨停 '+f.close+' 只 · 次日：'+f.act+'｜点击查看情绪说明">'+f.short+' '+f.close+'</span>';
}
function tcardHtml(t,d){
  var full=t.full?' full':'',earn=t.earn?' earn':'';
  var lead=t.leader?'<span class="r3"><span class="ld lad" data-lad="1" data-th="'+esc(t.n)+'" data-d="'+d.d+'" title="点击查看 '+fmtDate(d.d)+'「'+esc(t.n)+'」当日板块梯队">'+esc(t.leader.n)+(t.leader.b>=2?'<em>'+t.leader.b+'板</em>':'<em>首板</em>')+spTag(t.leader.s,t.leader.b)+'</span></span>':'';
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
    var ldSet=leaderSet(d);
    var hot=d.stage==='突破'||d.stage==='主升';
    var stg=d.stage?'<span class="stg2 '+(hot?'hot':'cold')+'" style="background:'+(STAGE_SOLID[d.stage]||C.blue)+';color:'+(STAGE_TXT[d.stage]||'#fff')+'">'+(d.stage==='突破'?'🔥':'')+esc(d.stage)+'</span>':'';
    var sup;
    if(hot) sup='<span style="color:'+(d.stage==='突破'?C.up:'#b07cf0')+';font-weight:bold">'+esc(d.stage)+' '+(d.space||0)+'板</span>';
    else if(d.sup!=null) sup='<span class="c-gold">'+d.sup+'板 ▾</span>'+(d.supTrend==='compress'?'<span class="sup-compress">压缩</span>':'');
    else sup='<span style="color:var(--dim2)">—</span>';
    var supHtml='<div>'+sup+'</div>';
    if((d.supStocks||[]).length)supHtml+='<div class="sup-names">'+d.supStocks.map(function(s){
      return '<div data-c="'+s.c+'" data-n="'+esc(s.n)+'" data-d="'+d.d+'" data-th="'+esc(s.th||'未归类')+'" style="cursor:pointer" title="点击看压制股详情">'+
        '<span class="nm" style="color:'+(s.th?col(s.th):'#fff')+'" data-c="'+s.c+'" data-n="'+esc(s.n)+'" data-d="'+d.d+'" data-th="'+esc(s.th||'未归类')+'">'+esc(s.n)+'</span></div>';}).join('')+'</div>';
    var sf=d.sf.map(function(s){
      var sh=spTag(s.s,s.b);
      return '<div class="sf-item"><span class="nm" style="color:'+(s.th?col(s.th):'#fff')+'" data-c="'+s.c+'" data-n="'+esc(s.n)+'" data-d="'+d.d+'" data-th="'+esc(s.th||'未归类')+'" title="'+esc(s.n)+' '+s.b+'板 · 今日开'+(s.op==null?'—':s.op+'%')+' 收'+(s.cl==null?'—':s.cl+'%')+' · 次日开'+(s.nop==null?'待补充':s.nop+'%')+' 收'+(s.ncl==null?'待补充':s.ncl+'%')+'"><b>'+esc(s.n)+'</b><em class="hb" style="color:'+C.up+'">'+s.b+'板</em></span>'+
        sh+'</div>';
    }).join('') || '<span class="empty">—</span>';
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
      '<td class="sup-cell num" data-di="'+d.d+'">'+supHtml+'</td>'+
      '<td class="stk-cell">'+sf+'</td>'+
      catchCell(d)+
      statCells(d)+
      '<td>'+joinNm(r2,d.d,false,ldSet)+'</td>'+
      '<td>'+joinNm(r3,d.d,false,ldSet)+'</td>'+
      '<td>'+joinNm(r4,d.d,true,ldSet)+'</td>'+
      '<td>'+expectCell(d)+'</td>'+
      '<td>'+earnHtml+dayExpBtn(d.d,'earn','导出当日赚钱效应股图片')+'</td>'+
      '<td>'+candHtml(d)+dayExpBtn(d.d,'cand','导出明日赚钱效应候选图片')+'</td>'+
      '<td>'+(tc.length?'<div class="tcards">'+tc.map(function(t){return tcardHtml(t,d);}).join('')+'</div>':'<span class="empty">无</span>')+'</td>'+
      '</tr>';
  });
  document.getElementById('mtb').innerHTML=html||'<tr><td colspan="14" style="text-align:center;padding:30px;color:var(--dim2)">当前筛选无数据</td></tr>';
  var cc=document.getElementById('mcnt');if(cc)cc.textContent='显示 '+shown+' / '+list.length+' 个交易日';
  var cc2=document.getElementById('mmc-cnt');if(cc2)cc2.textContent='显示 '+shown+' / '+list.length+' 个交易日';
  bind();
  if(window.__monJumpTarget)hiJump(window.__monJumpTarget);
}


/* ===== 超预期列（v291） ===== */
function expectCell(d){
  var arr=(window.EXPECT_DATA&&window.EXPECT_DATA[d.d])||[];
  if(!arr.length)return '<span class="exp-empty">—</span>';
  var hd='<div class="exp-hd"><span style="color:var(--dim2);font-size:9px">'+arr.length+' 只</span><button class="exp-rule" data-rule="1" title="查看超预期判定口径">判定口径</button></div>';
  return '<div class="exp-cell">'+hd+arr.map(function(x){
    return '<span class="exp-nm" style="color:'+col(x.th)+'" data-exp="'+x.c+'" data-d="'+d.d+'" title="'+esc(x.n)+' · '+esc(x.tags.join('/'))+' · 点击查看为什么超预期">'+esc(x.n)+'<em>'+x.b+'板</em><i>'+esc(x.tags[0])+'</i></span>';
  }).join('')+'</div>';
}
function openExpect(ev,d,code){
  var day=getDay(d);
  var arr=(window.EXPECT_DATA&&window.EXPECT_DATA[d])||[];
  var x=arr.find(function(z){return z.c===code;});
  if(!x)return;
  var html='<div class="exp-box"><div class="exp-title"><h4 style="color:'+col(x.th)+'">'+esc(x.n)+'</h4>'+
    '<span style="color:var(--dim)">'+esc(x.c)+'</span>'+
    x.tags.map(function(t){return '<span class="exp-badge">'+esc(t)+'</span>';}).join('')+'</div>'+
    '<div class="exp-sub">'+(day?(parseInt(day.d.slice(4,6),10)+'月'+parseInt(day.d.slice(6,8),10)+'日'):d)+' · <b>'+esc(x.th)+'</b> · '+x.b+'板 · 开盘 '+numPct(x.op)+' · 收盘 '+numPct(x.cl)+' · '+esc(x.t)+' '+esc(x.sh)+'封板</div>'+
    '<div style="color:#ffd24a;font-size:11px;font-weight:700;margin-bottom:7px">为什么判定为超预期</div>'+
    x.facts.map(function(f){
      return '<div class="exp-row" data-k="'+esc(f[0])+'"><div class="exp-k">'+esc(f[0])+'</div><div class="exp-v">'+esc(f[1])+'</div></div>';
    }).join('')+
    '<div class="exp-foot">'+
      (x.anchor?'题材锚点：<b style="color:#ffd24a">'+esc(x.anchor)+'</b><br>':'')+
      (x.track?'跟踪结果：<b>'+esc(x.track)+'</b><br>':'跟踪结果：待下个交易日收盘后补充<br>')+
      '口径：只统计 2 板及以上、且前一日有题材效应的连板，剔除一字加速；超预期＝实际表现明显强于开盘前一致预期，仅用于复盘标记，不构成买卖建议。'+
    '</div>'+
    '<button class="exp-btn" data-goto="1">查看该股完整个股详情与题材梯队 →</button></div>';
  showPop(html,ev);
  var btn=document.querySelector('#mpop .exp-btn[data-goto]');
  if(btn)btn.onclick=function(e){openStock(e,d,code,x.n,x.th);};
}
function openExpectRule(ev){
  var html='<div class="exp-box"><div class="exp-title"><h4>超预期判定口径</h4><span class="exp-badge">v291</span></div>'+
    '<div class="exp-sub">全部基于市场监控同源数据，逐日对比前一日自身／题材龙头／梯队广度。</div>'+
    '<div class="exp-row" data-k="硬门槛①"><div class="exp-k">只算连板</div><div class="exp-v">首板的超预期不统计，只统计 <b>2 板及以上</b> 连板。</div></div>'+
    '<div class="exp-row" data-k="硬门槛②"><div class="exp-k">题材效应</div><div class="exp-v">所属题材<b>前一日必须有题材效应</b>（前一日复盘题材卡片存在且涨停 ≥2 只）；无题材效应的纯形态连板不统计。</div></div>'+
    '<div class="exp-row" data-k="剔除"><div class="exp-k">一字加速</div><div class="exp-v">一字板无法参与、预期差已打满，剔除。</div></div>'+
    '<div class="exp-row" data-k="卡位"><div class="exp-k">卡位</div><div class="exp-v">题材前一日龙头今日炸板／断板／开盘走弱，低位 2-3 板却不跌反封——「该弱不弱」，对应龙头分歧切低位更强者。</div></div>'+
    '<div class="exp-row" data-k="弱转强"><div class="exp-k">弱转强</div><div class="exp-v">自身昨日低开／炸板／收弱，今日开盘抬升 ≥3 个点并封板——竞价即出现预期差。</div></div>'+
    '<div class="exp-row" data-k="提前封板"><div class="exp-k">提前封板</div><div class="exp-v">同股连板，今日封板时间比昨日提前 ≥15 分钟，资金主动性强于昨日。</div></div>'+
    '<div class="exp-row" data-k="分歧回封"><div class="exp-k">分歧回封</div><div class="exp-v">盘中炸板后回封，或昨日炸板今日晋级，分歧转一致。</div></div>'+
    '<div class="exp-foot">每天最多 6 只，按「卡位 &gt; 弱转强 &gt; 提前/回封」权重排序。点任意个股名看逐条数据依据。</div></div>';
  showPop(html,ev);
}

function catchCell(d){
  var arr=d.ctch||[];
  if(!arr.length)return '<td class="ctch-cell"><span class="empty">—</span></td>';
  var ld={};
  Object.keys(d.lad||{}).forEach(function(th){
    var o=d.lad[th]||{};
    if(o.leader)ld[String(o.leader)]=th;
    (o.lst||[]).forEach(function(z){if(z.role==='龙头'&&z.c)ld[String(z.c)]=th;});
  });
  (d.tcards||[]).forEach(function(t){if(t.leader&&t.leader.c)ld[String(t.leader.c)]=t.n;});
  return '<td class="ctch-cell">'+arr.map(function(x,i){
    var isLd=(ld[String(x[0])]===x[4]);
    return '<span class="ctch-nm'+(x[7]>0?' hi':'')+(isLd?' ld-box':'')+'" data-i="'+i+'" data-d="'+d.d+'" title="'+esc(x[1])+' '+x[3]+'板 · 首次涨停 '+x[2]+' · 10分钟同题材'+x[5]+'只 / 全市场'+x[6]+'只 · 带动连板'+x[7]+'只'+(isLd?' · 当日「'+esc(x[4])+'」板块龙头':'')+'，点击查看被带动个股">'+esc(x[1])+'<b class="ctch-b">'+x[3]+'</b></span>';
  }).join('、')+'</td>';
}
function openCatch(d,idx,ev){
  var x=(d.ctch||[])[idx];if(!x)return;
  var itemHtml=function(lst){
    if(!lst||!lst.length)return '<span class="empty">无</span>';
    return lst.map(function(z){
      var cls='ctch-item'+(z[3]>=2?' lb':'')+(z[5]?' zb':'')+(z[6]?' kw':'');
      return '<span class="'+cls+'" data-c="'+z[0]+'" data-n="'+esc(z[1])+'" data-d="'+d.d+'" data-th="'+esc(z[2]||'未归类')+'" title="'+esc(z[2]||'未归类')+' · '+z[3]+'板 · '+z[4]+(z[5]?' · 炸板':'')+(z[6]?' · 卡位（助攻带动原板块龙头）':'')+'">'+esc(z[1])+'<em>'+esc(z[2]||'未归类')+' '+z[3]+'板 '+z[4]+(z[5]?' 炸':'')+(z[6]?' <b class="kw-tag">卡位</b>':'')+'</em></span>';
    }).join('');
  };
  var mLb=(x[10]||[]).filter(function(z){return (z[3]||0)>=2;});
  var rld=recentThemeLeader(x[4],d.d);
  var leadHtml=rld?' · <span style="color:#ffd24a">该题材上一个连板断板龙头：<b>'+esc(rld.n)+' '+rld.b+'板</b>（断板 '+esc(rld.f)+'）</span>':'';
  var html='<h4>'+fmtDate(d.f)+' · 领航股：'+esc(x[1])+'</h4>'+
    '<div class="ph">'+esc(x[1])+' <b>'+x[3]+'板</b> · 首次涨停 <b>'+esc(x[2])+'</b> · 题材 <b>'+esc(x[4]||'未归类')+'</b>'+leadHtml+'；首次涨停后 10 分钟内带动换手涨停；助攻连板股涨停后带动原板块龙头回封/涨停计为卡位（红框），一字涨停开盘不列为带动，涨停价开盘按首次涨停时间统计（炸板回封属跟风，不作领航股），不含炸板与ST</div>'+
    '<div class="kv"><span>首次涨停<b>'+esc(x[2])+'</b></span><span>同题材 10分<b>'+x[5]+'</b></span><span>全市场 10分<b>'+x[6]+'</b></span><span>带动连板<b>'+x[7]+'</b>只</span></div>'+
    '<div class="ctch-sec"><h5>带动题材（同板块 · '+esc(x[4]||'未归类')+'，'+x[5]+'只）</h5>'+itemHtml(x[9])+'</div>'+
    '<div class="ctch-sec"><h5>带动市场（全市场连板股，'+mLb.length+'只）</h5>'+itemHtml(mLb)+'</div>'+
    '<div class="lfoot">触发口径：领涨股首次涨停后 10 分钟内，同题材≥3 只个股涨停且带动全市场≥1 只连板股涨停。一字板涨停开盘不列为带动；涨停价开盘按首次涨停时间统计，炸板回封(T字)属跟风、不作领航股；均不含炸板与ST。带动市场仅统计连板个股（≥2板）；加粗金色为连板个股，红框「卡位」为助攻带动原板块龙头（时间取回封/涨停时间）；点击个股可看日K/分时。历史年份仅统计复盘收录的带时间个股。</div>';
  showPop(html,ev);
  var pop=document.getElementById('mpop');
  pop.querySelectorAll('.ctch-item[data-c]').forEach(function(el){el.onclick=function(e){
    e.stopPropagation();openStock(e,el.dataset.d,el.dataset.c,el.dataset.n,el.dataset.th);};});
}

  function bind(){
  document.querySelectorAll('.exp-nm[data-exp]').forEach(function(el){el.onclick=function(ev){ev.stopPropagation();openExpect(ev,el.dataset.d,el.dataset.exp);};});
  document.querySelectorAll('.exp-rule[data-rule]').forEach(function(el){el.onclick=function(ev){ev.stopPropagation();openExpectRule(ev);};});
  document.querySelectorAll('.ctch-nm[data-i]').forEach(function(el){el.onclick=function(ev){ev.stopPropagation();var day=getDay(el.dataset.d);if(day)openCatch(day,+el.dataset.i,ev);};});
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
  document.querySelectorAll('.mc-dayexp-btn[data-exp]').forEach(function(el){el.onclick=function(ev){ev.stopPropagation();monExportDay(el.dataset.d,el.dataset.exp);};});
  document.querySelectorAll('.dfear').forEach(function(el){el.onclick=function(ev){ev.stopPropagation();openFear(ev,el.dataset.d);};});
  document.querySelectorAll('.sup-cell').forEach(function(el){el.onclick=function(ev){ev.stopPropagation();
    if(ev.target&&ev.target.dataset&&ev.target.dataset.c){openStock(ev,ev.target.dataset.d,ev.target.dataset.c,ev.target.dataset.n,ev.target.dataset.th);return;}
    openSup(ev,el.dataset.di);};});
  // 题材卡横向拖动
  document.querySelectorAll('.tcards').forEach(function(box){
    var sx=0,sl=0,moved=false;
    box.onpointerdown=function(e){sx=e.clientX;sl=box.scrollLeft;moved=false;};
    box.onpointermove=function(e){if(e.buttons!==1)return;var dx=e.clientX-sx;if(Math.abs(dx)>5)moved=true;box.scrollLeft=sl-dx;};
    box.onpointerup=function(){box._moved=moved;setTimeout(function(){box._moved=false;},80);};
  });
}
function getDay(d){return DAYS.find(function(x){return x.d===d;});}
var POPST={x:null,y:null,drag:null};
function placePop(pop,ev){
  var W=window.innerWidth,H=window.innerHeight;
  var x=(ev&&ev.clientX?ev.clientX:W/2)+16,y=(ev&&ev.clientY?ev.clientY:H/2)-30;
  if(POPST.x!=null){x=POPST.x;y=POPST.y;}
  x=Math.max(4,Math.min(x,W-pop.offsetWidth-6));
  y=Math.max(4,Math.min(y,H-pop.offsetHeight-6));
  pop.style.left=x+'px';pop.style.top=y+'px';POPST.x=x;POPST.y=y;
}
function bindDrag(){
  var pop=document.getElementById('mpop'),bar=document.getElementById('mmc-popdrag');if(!bar)return;
  bar.onpointerdown=function(e){
    if(e.target&&e.target.tagName==='BUTTON')return;
    e.preventDefault();
    var r=pop.getBoundingClientRect();
    POPST.drag={sx:e.clientX,sy:e.clientY,ox:r.left,oy:r.top};
    try{bar.setPointerCapture(e.pointerId);}catch(err){}
  };
  bar.onpointermove=function(e){
    var d=POPST.drag;if(!d)return;
    var x=Math.max(2,Math.min(d.ox+e.clientX-d.sx,window.innerWidth-pop.offsetWidth-2));
    var y=Math.max(2,Math.min(d.oy+e.clientY-d.sy,window.innerHeight-pop.offsetHeight-2));
    pop.style.left=x+'px';pop.style.top=y+'px';POPST.x=x;POPST.y=y;
  };
  bar.onpointerup=bar.onpointercancel=function(){POPST.drag=null;};
  bar.ondblclick=function(){POPST.x=null;POPST.y=null;placePop(pop,null);};
}
function showPop(html,ev){
  var pop=document.getElementById('mpop');
  var m=String(html).match(/<h4[^>]*>([\s\S]*?)<\/h4>/);
  var ttl=m?m[1].replace(/<[^>]+>/g,'').trim():'详情悬浮窗';
  pop.innerHTML='<div class="mc-floatbar" id="mmc-popdrag"><span class="mc-floatgrip">☰</span>'+
    '<span class="mc-floattitle">'+esc(ttl)+'</span>'+
    '<span style="font-size:10px;color:#fff;white-space:nowrap">按住此处拖动</span>'+
    '<button class="mc-floatbtn" id="mmc-popreset" title="回到初始位置">复位</button>'+
    '<button class="mc-floatbtn close" id="mpopx">✕ 关闭</button></div>'+
    '<div class="mc-floatbody">'+html+'</div>';
  pop.style.display='block';
  document.getElementById('mmask').style.display='none';
  placePop(pop,ev);
  document.getElementById('mpopx').onclick=closePop;
  document.getElementById('mmc-popreset').onclick=function(){POPST.x=null;POPST.y=null;placePop(pop,ev);};
  bindDrag();
}
function closePop(){document.getElementById('mpop').style.display='none';document.getElementById('mmask').style.display='none';POPST.drag=null;}
document.addEventListener('keydown',function(e){if(e.key==='Escape')closePop();});
/* 该题材最近一个龙头：仅取上一个已断板的题材连板龙头段（>=3板，剔纯一字连板到断板），口径与识股寻龙一致 */
function recentThemeLeader(th,d){
  if(!th||!window.THEME_LEADERS)return null;
  var P=window.THEME_LEADERS.p||{};
  if(d>='20260101'){
    var e=P[d]&&P[d][th];
    return e?{n:e[3],c:e[2],b:e[4],d:e[0],f:e[0].slice(4,6)+'-'+e[0].slice(6)}:null;
  }
  var arr=(window.THEME_LEADERS.s||{})[th];
  if(!arr||!arr.length)return null;
  var lo=0,hi=arr.length,pos=-1;
  while(lo<hi){
    var mid=(lo+hi)>>1;
    if(arr[mid][0]<d){pos=mid;lo=mid+1;}else hi=mid;
  }
  if(pos<0)return null;
  var s=arr[pos];
  return {n:s[3],c:s[2],b:s[4],d:s[0],f:s[0].slice(4,6)+'-'+s[0].slice(6)};
}
function tmin(t){if(!t)return null;var m=String(t).match(/^(\d{1,2})[:：](\d{2})/);return m?(+m[1])*60+(+m[2]):null;}
/* 参照领航股模式：统计该股首涨停后 10 分钟内同板块跟随涨停的个股，按涨停时间升序展示 */
function follow10Html(d,rec,lad){
  var day=getDay(d);if(!day)return '';
  var T=tmin(rec.t),Tstr=rec.t||'';
  if(T==null&&lad&&lad.lst){for(var i=0;i<lad.lst.length;i++){if(lad.lst[i].c===rec.c){T=tmin(lad.lst[i].t);Tstr=lad.lst[i].t||'';break;}}}
  if(T==null)return '';
  var pool=[];
  if(lad&&lad.lst)pool=lad.lst.slice();
  else pool=(day.rows||[]).filter(function(x){return x.th===rec.th;})
    .concat((day.zbs||[]).filter(function(x){return x.th===rec.th;}));
  var arr=[];
  pool.forEach(function(x){
    if(!x||x.c===rec.c||x.zb||x.sh==='一字')return;
    var tx=tmin(x.t);if(tx==null)return;
    var dt=tx-T;if(dt<0||dt>10)return;
    arr.push({c:x.c,n:x.n,b:x.b||1,t:x.t,dt:dt,sh:x.sh,op:x.op,cl:x.cl,zb:0});
  });
  arr.sort(function(a,b){return a.dt-b.dt||(b.b||0)-(a.b||0)||String(a.c).localeCompare(String(b.c));});
  var lb=arr.filter(function(x){return x.b>=2;}).length;
  var items=arr.length?arr.map(function(x){
    var tip=esc(x.n)+' · '+x.b+'板 · '+esc(rec.th||'未归类')+' · 涨停 '+esc(x.t)+'（晚于 '+esc(Tstr)+' '+x.dt+' 分钟）'+
      ' · 形态 '+esc(shName(x.sh,x.b)||'—')+'｜点击查看个股详情与10分钟跟随情况';
    return '<span class="ctch-item'+(x.b>=2?' lb':'')+'" data-c="'+esc(x.c)+'" data-n="'+esc(x.n)+'" data-d="'+d+'" data-th="'+esc(rec.th||'未归类')+'" title="'+tip+'">'+
      esc(x.n)+'<em>'+esc(x.t)+' +'+x.dt+'分 · '+x.b+'板 '+esc(shName(x.sh,x.b)||'—')+'</em></span>';
  }).join(''):'<div class="ph">该股涨停后 10 分钟内同板块无其他个股跟随涨停。</div>';
  return '<div class="ctch-sec"><h5>涨停后 10 分钟同板块跟随涨停 <b style="color:#ffd24a">'+arr.length+'</b> 只 · 按涨停时间排列</h5>'+
    '<div class="kv"><span>首涨停 <b>'+esc(Tstr)+'</b></span><span>同板块 10 分钟 <b>'+arr.length+'</b> 只</span><span>其中连板 <b>'+lb+'</b> 只</span></div>'+
    items+'</div>';
}
/* 个股详情 + 所属题材当日梯队 */

/* 游资预期管理四阶段（此前定义：种预期→养预期→一致预期→兑现/证伪） */
var EXP4=[
  {id:1,name:'种预期',sx:'试水温',what:'先封一个板试市场反应，没人信',sig:'首板/2板、涨停少、跟随稀疏'},
  {id:2,name:'养预期',sx:'搭梯队',what:'连板高度+跟风梯队，把「这是主线」养大',sig:'2板以上带队、多只跟随、换手回封'},
  {id:3,name:'一致预期',sx:'最危险',what:'所有人都想买，正是先手派发筹码的窗口',sig:'一字加速、封单骤增、补涨与尾盘票扎堆'},
  {id:4,name:'兑现/证伪',sx:'收预期',what:'先手倒给后手，预期收不住',sig:'高开低走、开板放量、断板炸板'}
];
function expectStageOf(rec,day){
  var th=rec.th||'未归类', b=Number(rec.b||0);
  var lad=day.lad&&day.lad[th], cnt=lad?Number(lad.cnt||0):(day.tcards||[]).filter(function(t){return t.n===th;}).map(function(t){return Number(t.cnt||0);})[0]||0;
  var op=rec.op, cl=rec.cl, sh=rec.sh||'', zb=rec.zb||0;
  var lead=!!(leaderSet(day)[rec.c]);
  var tail=(lad&&lad.lst||[]).filter(function(z){return z.t&&parseInt(z.t)>=14&&!z.zb;}).length;
  var id,why;
  if(zb||sh==='炸板'||(op!=null&&cl!=null&&op>=3&&cl<op-5)){
    id=4;
    why=(zb||sh==='炸板'?'当日炸板未封住':('高开'+pct(op)+'却收'+pct(cl)+'（高开低走）'))+
        ' → 承接松动、先手往外倒，属于<b>兑现/证伪</b>；预期收不住时不再加码。';
  }else if(sh==='一字'||(op!=null&&op>=9.8)||(b>=3&&cnt>=10&&((tail+b)/Math.max(cnt,1)>=0.6))){
    id=3;
    var ev=sh==='一字'?'一字加速':(op!=null&&op>=9.8?'竞价直接顶到涨停':('题材涨停 '+cnt+' 只、补涨与尾盘票扎堆'));
    why=b+'板 '+ev+' → 买盘最饱满、所有人都想买，<b>一致预期</b>正是筹码最容易交出去的位置（不是追高位）。';
  }else if(b>=2&&(cnt>=4||lead||sh==='换手'||sh==='赚钱')){
    id=2;
    why=b+'板 '+(rec.t||'—')+' '+esc(sh||'换手')+'封板'+(lead?'（当日题材龙头/卡位龙头）':'')+
        '，同题材 '+cnt+' 只涨停 → 连板高度与跟风梯队把「这是主线」的预期一层层<b>养大</b>，换手是洗人收筹。';
  }else{
    id=1;
    why=b+'板 '+(rec.t||'—')+' '+esc(sh||'—')+'，同题材仅 '+cnt+' 只涨停 → 主力先封一个试水温、跟随稀疏，属于<b>种预期</b>。';
  }
  return {id:id,why:why,cnt:cnt};
}
function expectStageHtml(rec,day){
  var s=expectStageOf(rec,day);
  return '<div class="ex4"><div class="ex4-h">游资预期管理四阶段 <em>种预期 → 养预期 → 一致预期 → 兑现/证伪</em></div>'+
    '<div class="ex4-row">'+EXP4.map(function(x){
      return '<div class="ex4-s'+(x.id===s.id?' on':'')+'" style="'+(x.id===s.id?'border-color:'+(x.id===3?'#ff5c5c':(x.id===4?'#b48cff':'#ffd24a')):'')+'">'+
        '<b style="color:'+(x.id===s.id?(x.id===3?'#ff5c5c':(x.id===4?'#b48cff':'#ffd24a')):'var(--dim)')+'">'+
        (x.id===s.id?'● ':'')+x.name+'</b><span>'+x.sx+' · '+x.sig+'</span></div>';
    }).join('')+'</div>'+
    '<div class="ex4-why"><b>归属「'+EXP4[s.id-1].name+'」的逻辑：</b>'+s.why+'</div></div>';
}

function openStock(ev,d,code,name,th){
  var day=getDay(d);if(!day)return;
  var rec=null;
  ['rows','zbs','earn','sf','cand','supStocks'].forEach(function(k){(day[k]||[]).forEach(function(r){if((r.c||r.code)===code&&!rec)rec=r;});});
  if(!rec&&day.pe&&day.pe.list)(day.pe.list).forEach(function(r){if(r.code===code&&!rec)rec={c:code,n:r.name,b:r.boards,th:r.theme,op:r.op,cl:r.cl};});
  if(!rec)rec={c:code,n:name,b:0,t:'',th:th||'未归类',sh:'',op:null,cl:null,nop:null,ncl:null,bold:0,zb:0,d:d};
  rec.d=d;
  var rld=recentThemeLeader(rec.th,d);
  var c=col(rec.th),info='<h4>'+esc(rec.n)+' <span style="font-size:10px;color:var(--dim)">'+esc(code)+'</span></h4>'+
    '<div class="ph">'+fmtDate(d)+' · 所属题材：<b style="color:'+c+'">'+esc(rec.th)+'</b>'+(day.stage?' · 市场阶段 <b>'+esc(day.stage)+'</b>':'')+' · 空间高度 <b>'+(day.space||'—')+'板</b>'+
    (rld?' · <span style="color:#ffd24a">该题材最近一个龙头（已断板）：<b>'+esc(rld.n)+' '+rld.b+'板</b>（断板 '+esc(rld.f)+'）</span>':'')+
    (day.note?' · '+esc(day.note):'')+'</div>'+
    '<div class="kv"><span>冲击板位 <b>'+rec.b+'板</b></span><span>涨停时间 <b>'+esc(rec.t||'—')+'</b></span>'+
    '<span>涨停形态 <b>'+esc(rec.sh||'—')+(rec.zb?'（炸板）':'')+'</b></span>'+
    '<span>今日开盘 <b>'+pct(rec.op)+'</b></span><span>今日收盘 <b>'+pct(rec.cl)+'</b></span>'+
    '<span>次日开盘 <b>'+nextPct(rec,false)+'</b></span><span>次日收盘 <b>'+nextPct(rec,true)+'</b></span>'+
    '<span>次日继续连板 <b>'+(rec.bold?'是（已往前追溯加粗）':'否')+'</b></span></div>'+
    '<div class="ph">最新一日的次日开收盘数据待下个交易日收盘后补充；个股情况含<b>今日开收盘</b>与<b>次日开收盘</b>涨跌幅。</div>';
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
    info+='<div class="ph" style="margin-top:4px">当日「<b style="color:'+c+'">'+esc(rec.th)+'</b>」题材梯队 · 阶段 <b class="stg-'+esc(lad.stg||'')+'">'+esc(lad.stg||'—')+'</b> · 涨停 <b>'+(lad.cnt||0)+'</b> 只'+(lad.zbCnt?' · 炸板 <b style="color:var(--up)">'+lad.zbCnt+'</b> 只':'')+' · 梯队 '+bs.join('-')+
      (lad.prevLeader?' · 上一龙头 <b style="color:#ffd24a">'+esc(lad.prevLeader.n)+' 最高'+lad.prevLeader.b+'板</b>':'')+
      ' · 角色配色 '+ROLE_LEG+'</div>';
    info+=bs.map(function(b){
      var arr=boards[b],role=arr.map(function(s){return roleOf(s,b,mx);}).filter(function(r){return r==='龙头';})[0]||
        arr.map(function(s){return roleOf(s,b,mx);}).filter(function(r){return r==='前龙头';})[0]||roleOf(arr[0],b,mx);
      return '<div class="lrow"><span class="lbd">'+b+'板<em class="'+(role==='龙头'?'lead':'')+'" style="color:'+(ROLE_COL[role]||'#fff')+'">'+role+'</em></span><span class="lstk">'+
        arr.map(function(s){var rl=roleOf(s,b,mx),rc=ROLE_COL[rl]||c;
          return '<span class="s'+(s.c===code?' hit':'')+(s.zb?' zb':'')+(s.op!=null&&s.op>=5?' hi5':'')+'" style="color:'+rc+'" data-c="'+s.c+'" data-n="'+esc(s.n)+'" data-d="'+d+'" data-th="'+esc(rec.th)+'" title="'+esc(s.n)+' '+s.b+'板 '+esc(shName(s.sh,s.b)||'—')+' · 开'+s.op+'% 收'+s.cl+'%">'+
          '<b class="'+(s.bold?'bold':'')+'">'+esc(s.n)+'</b><em class="rlt" style="color:'+rc+'">'+rl+'</em>'+(s.op!=null&&s.op>=5?'<b class="h5b">↑'+s.op+'%</b>':'')+spTag(s.sh,s.b)+
          (s.t?'<span style="color:var(--dim2);font-size:9px;margin-left:3px">'+esc(s.t)+'</span>':'')+
          '<span style="font-size:9px;color:var(--dim);margin-left:3px">今开'+numPct(s.op)+' 今收'+numPct(s.cl)+nxtTxt(s)+'</span></span>';}).join('')+'</span></div>';
    }).join('');
    info+='<div class="lfoot">按板位降序、同板位按涨停时间升序；虚线红框＝<b>炸板股</b>；<b>加粗+金下划线</b>＝次日继续连板并往前追溯；一字标注买不进。</div>';
  }else{
    info+='<div class="lfoot">该股当日无复盘题材梯队记录（可能未达入链门槛或未归类）。</div>';
  }
  info+=expectStageHtml(rec,day);
  info+=follow10Html(d,rec,lad);
  showPop(info,ev);
  document.querySelectorAll('#mpop .lstk .s').forEach(function(el){el.onclick=function(e){openStock(e,el.dataset.d,el.dataset.c,el.dataset.n,el.dataset.th);};});
  document.querySelectorAll('#mpop .ctch-item[data-c]').forEach(function(el){el.onclick=function(e){e.stopPropagation();openStock(e,el.dataset.d,el.dataset.c,el.dataset.n,el.dataset.th);};});
}
/* 点击题材卡 → 连续炒作线路图 */
function openThPop(th,ev){
  var rows=DAYS.filter(function(d){return d.tcards.some(function(t){return t.n===th;});}).slice().reverse();
  var c=col(th);
  var html='<h4><span style="color:'+c+'">■ '+esc(th)+'</span> · 连续炒作线路图</h4>'+
    '<div class="ph">共炒作 <b>'+rows.length+'</b> 个交易日 · 点任意当日「梯队」看板块梯队与个股详情</div>'+
    '<table class="tline"><thead><tr><th>日期</th><th>涨停</th><th>阶段</th><th>梯队</th><th>龙头</th><th>前任断板龙头</th><th>赚钱效应</th></tr></thead><tbody>'+
    rows.map(function(d){var t=d.tcards.find(function(x){return x.n===th;});
      var p=t.prev3,bf=p?(p.bf||((p.bd||'').slice(4,6)+'-'+(p.bd||'').slice(6))):'';
      var prevHtml=p?(p.b+'板 <b>'+esc(p.n)+'</b> <span style="color:var(--dim2)">断板 '+esc(bf)+'</span>'+
        (p.others&&p.others.length?'<div style="color:var(--dim2);font-size:9px">同日断板：'+p.others.map(function(o){return esc(o.n)+' '+o.b+'板';}).join('、')+'</div>':''))
        :'<span style="color:var(--dim2)">无 ≥3板前任</span>';
      return '<tr><td>'+fmtDate(d.f)+'</td><td>'+t.cnt+'只</td><td><span class="stg4 stg-'+esc(t.st||'')+'">'+esc(t.st||'—')+'</span></td>'+
      '<td><span style="color:'+c+';cursor:pointer;text-decoration:underline dotted" data-lad="'+d.d+'">'+esc(t.lad||'—')+'</span></td>'+
      '<td>'+(t.leader?'<span style="cursor:pointer" data-c="'+t.leader.c+'" data-n="'+esc(t.leader.n)+'" data-d="'+d.d+'">'+esc(t.leader.n)+' '+t.leader.b+'板</span>':'—')+'</td>'+
      '<td>'+prevHtml+'</td>'+
      '<td>'+(t.earn?'<b style="color:var(--gold)">★赚</b>':'—')+'</td></tr>';}).join('')+'</tbody></table>';
  showPop(html,ev);
  document.querySelectorAll('#mpop [data-lad]').forEach(function(el){el.onclick=function(e){openLad(el.dataset.lad,th,'',e);};});
  document.querySelectorAll('#mpop [data-c]').forEach(function(el){el.onclick=function(e){openStock(e,el.dataset.d,el.dataset.c,el.dataset.n,th);};});
}
/* 当日板块梯队浮窗 */
/* ===== 题材梯队导出图片：极简竖排「题材名 + 个股名」，参照原题材炒作模块 =====
   仅显示题材名与个股名，不含代码/板数/形态/时间/日期；微信内长按图片保存，普通浏览器自动下载。 */
function monPngDeliver(blob, filename, okMsg){
  if(!blob){ if(window.toast)window.toast('导出失败：图片生成异常'); return; }
  var wx=/MicroMessenger/i.test(navigator.userAgent||'');
  function dl(u){var a=document.createElement('a');a.href=u;a.download=filename;document.body.appendChild(a);a.click();document.body.removeChild(a);}
  var show=function(url){
    var pop=document.getElementById('mmpngpop');
    if(!pop){
      pop=document.createElement('div');pop.id='mmpngpop';
      pop.style.cssText='position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.75);display:flex;align-items:center;justify-content:center;padding:14px;font-family:sans-serif';
      pop.innerHTML='<div style="background:#131c2c;border:1px solid #33415c;border-radius:8px;padding:12px 16px;max-width:92vw;max-height:92vh;overflow:auto;text-align:center;color:#fff">'+
        '<div style="display:flex;justify-content:space-between;gap:16px;align-items:center;font-size:13px;margin-bottom:8px"><b id="mmpng-t"></b><button id="mmpng-x" style="background:#2a3750;color:#fff;border:0;border-radius:4px;padding:3px 9px;cursor:pointer">✕ 关闭</button></div>'+
        '<div id="mmpng-tip" style="font-size:11px;color:#cbd5e1;margin-bottom:8px"></div>'+
        '<img id="mmpng-img" style="max-width:100%;max-height:68vh;background:#fff;display:block;margin:0 auto">'+
        '<div style="margin-top:8px"><button id="mmpng-dl" style="background:#2d6ac0;color:#fff;border:0;border-radius:4px;padding:5px 14px;font-size:12px;cursor:pointer">下载图片</button></div></div>';
      document.body.appendChild(pop);
    }
    document.getElementById('mmpng-t').textContent=okMsg||'图片已生成';
    document.getElementById('mmpng-tip').innerHTML=wx
      ? '当前在微信内打开 · 请<strong>长按下方图片 → 保存到相册</strong>'
      : '已自动下载，也可<strong>右键/长按图片另存</strong>；如未下载请点下方按钮';
    document.getElementById('mmpng-img').src=url;
    document.getElementById('mmpng-x').onclick=function(){pop.style.display='none';};
    pop.onclick=function(e){if(e.target===pop)pop.style.display='none';};
    document.getElementById('mmpng-dl').onclick=function(){
      if(wx){if(window.toast)window.toast('微信内请长按图片保存到相册');return;}
      dl(url);
    };
    pop.style.display='flex';
    if(!wx)setTimeout(function(){dl(url);},80);
  };
  try{var fr=new FileReader();fr.onload=function(){show(fr.result);};fr.readAsDataURL(blob);}
  catch(e){show(URL.createObjectURL(blob));}
}
function monExportNameList(groups, filename, okMsg){
  groups=(groups||[]).filter(function(g){return g&&g.nm&&g.names&&g.names.length;});
  if(!groups.length){if(window.toast)window.toast('无可导出的个股');return;}
  var W=560,PAD=28,dpr=2,TITLE_H=40,ROW_H=36,GAP=16;
  var FONT='"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
  var totalH=PAD;
  groups.forEach(function(g){totalH+=TITLE_H+g.names.length*ROW_H+GAP;});
  totalH+=PAD-TITLE_H;
  var cv=document.createElement('canvas');cv.width=W*dpr;cv.height=totalH*dpr;
  var ctx=cv.getContext('2d');ctx.scale(dpr,dpr);
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,W,totalH);
  ctx.textBaseline='middle';ctx.textAlign='left';
  var y=PAD;
  groups.forEach(function(g){
    ctx.fillStyle='#eef2f8';ctx.fillRect(PAD,y,W-PAD*2,TITLE_H-6);
    ctx.fillStyle='#2d6ac0';ctx.fillRect(PAD,y+4,4,TITLE_H-14);
    ctx.fillStyle='#1f2733';ctx.font='bold 19px '+FONT;
    ctx.fillText(g.nm,PAD+14,y+(TITLE_H-6)/2,W-PAD*2-28);
    y+=TITLE_H;
    g.names.forEach(function(nm,i){
      var cy=y+i*ROW_H;
      ctx.fillStyle=(i%2===0)?'#fafbfc':'#ffffff';ctx.fillRect(PAD,cy,W-PAD*2,ROW_H);
      ctx.fillStyle='#2b3442';ctx.font='17px '+FONT;
      ctx.fillText(nm,PAD+30,cy+ROW_H/2,W-PAD*2-40);
    });
    y+=g.names.length*ROW_H+GAP;
  });
  try{cv.toBlob(function(blob){monPngDeliver(blob,filename,okMsg);},'image/png');}
  catch(e){if(window.toast)window.toast('导出失败：'+e.message);}
}
/* ===== 每日单元格导出键：每日赚钱效应股 / 明日赚钱效应候选 =====
   与识股寻龙按日导出完全同格式：白底竖排、仅题材名 + 个股名，按题材强度排序、组内板数降序→首封时间升序，不含炸板。 */
function dayExpBtn(d,kind,title){
  return '<div class="mc-dayexp"><button class="mc-dayexp-btn" data-exp="'+kind+'" data-d="'+d+'" title="'+esc(title)+'（白底竖排 · 题材名 + 个股名，与识股寻龙导出格式一致）">⬇ 导出</button></div>';
}
function monDayExportGroups(d,kind){
  var day=getDay(d);if(!day)return [];
  var arr=((kind==='earn'?day.earn:day.cand)||[]).filter(function(x){return x&&x.n&&!x.zb;});
  var eg={};arr.forEach(function(x){var th=x.th||'未归类';(eg[th]||(eg[th]=[])).push(x);});
  return Object.keys(eg).sort(function(a,b){return (RANKS[a]||9999)-(RANKS[b]||9999)||a.localeCompare(b,'zh-CN');}).map(function(th){
    var names=eg[th].sort(function(a,b){return (b.b||0)-(a.b||0)||String(a.t||'99:99').localeCompare(String(b.t||'99:99'));})
      .map(function(x){return x.n;});
    return {nm:th,names:names};
  });
}
function monExportDay(d,kind){
  var day=getDay(d);if(!day)return;
  var groups=monDayExportGroups(d,kind);
  if(!groups.length){if(window.toast)window.toast(fmtDate(day.f)+' 无个股可导出');return;}
  var total=groups.reduce(function(s,g){return s+g.names.length;},0);
  var fn=(kind==='earn'?'每日赚钱效应股_':'明日赚钱效应候选_')+day.d+'.png';
  var msg='已生成 '+fmtDate(day.f)+(kind==='earn'?' 每日赚钱效应股':' 明日赚钱效应候选')+'（'+groups.length+' 题材 / '+total+' 只）';
  monExportNameList(groups,fn,msg);
}
function openLad(d,th,code,ev){
  var day=getDay(d);if(!day)return;
  var lad=day.lad[th],c=col(th);
  if(!lad){showPop('<h4>'+fmtDate(day.f)+' · '+esc(th)+'</h4><div class="ph">当日无复盘梯队记录。</div>',ev);return;}
  var boards={},mx=0;
  lad.lst.forEach(function(s){var b=s.b||1;(boards[b]||(boards[b]=[])).push(s);if(b>mx&&!s.zb)mx=b;});
  var bs=Object.keys(boards).map(Number).sort(function(a,b){return b-a;});
  var html='<h4>'+fmtDate(day.f)+' · <span style="color:'+c+'">'+esc(th)+'</span> · 当日板块梯队</h4>'+
    '<div class="ph">阶段 <b class="stg-'+esc(lad.stg||'')+'">'+esc(lad.stg||'—')+'</b> · 当日涨停 <b>'+(lad.cnt||0)+'</b> 只'+(lad.zbCnt?' · 炸板 <b style="color:var(--up)">'+lad.zbCnt+'</b> 只':'')+' · 最高 <b>'+mx+'</b> 板 · 梯队 '+bs.join('-')+' · <span style="color:#ffd24a">高开≥5% <b>'+(lad.hi5!=null?lad.hi5:lad.lst.filter(function(s){return s.op!=null&&s.op>=5;}).length)+'</b> 只（金色高亮）</span>'+
    '<br>市场阶段 <b>'+esc(day.stage||'—')+'</b> · 空间高度 <b>'+(day.space||'—')+'板</b> · '+
      (lad.prevLeader?'上一龙头 <b style="color:#ffd24a">'+esc(lad.prevLeader.n)+' 最高'+lad.prevLeader.b+'板</b> · ':'')+
      '角色配色 '+ROLE_LEG+' · '+esc(day.note||'')+'</div>'+
    bs.map(function(b){
      var arr=boards[b],role=arr.map(function(s){return roleOf(s,b,mx);}).filter(function(r){return r==='龙头';})[0]||
        arr.map(function(s){return roleOf(s,b,mx);}).filter(function(r){return r==='前龙头';})[0]||roleOf(arr[0],b,mx);
      return '<div class="lrow"><span class="lbd">'+b+'板<em class="'+(role==='龙头'?'lead':'')+'" style="color:'+(ROLE_COL[role]||'#fff')+'">'+role+'</em></span><span class="lstk">'+
        arr.map(function(s){var rl=roleOf(s,b,mx),rc=ROLE_COL[rl]||c;
          return '<span class="s'+(s.c===code?' hit':'')+(s.zb?' zb':'')+(s.op!=null&&s.op>=5?' hi5':'')+'" style="color:'+rc+'" data-c="'+s.c+'" data-n="'+esc(s.n)+'" data-d="'+d+'" data-th="'+esc(th)+'" title="开'+(s.op==null?'—':s.op+'%')+' 收'+(s.cl==null?'—':s.cl+'%')+'">'+
          '<b class="'+(s.bold?'bold':'')+'">'+esc(s.n)+'</b><em class="rlt" style="color:'+rc+'">'+rl+'</em>'+(s.op!=null&&s.op>=5?'<b class="h5b">↑'+s.op+'%</b>':'')+spTag(s.sh,s.b)+
          (s.t?'<span style="color:var(--dim2);font-size:9px;margin-left:3px">'+esc(s.t)+'</span>':'')+
          '<span style="font-size:9px;color:var(--dim);margin-left:3px">今开'+numPct(s.op)+' 今收'+numPct(s.cl)+nxtTxt(s)+'</span></span>';}).join('')+'</span></div>';
    }).join('')+'<div class="lfoot">按板位降序、同板位按涨停时间升序；虚线红框＝<b>炸板股</b>；<b>加粗</b>＝次日继续连板并往前追溯；点击个股看详情。'+
      '<button class="mc-floatbtn" id="mm-lad-exp" style="margin-left:8px" title="导出题材名与个股名（竖排极简图片，微信可长按保存）">⬇ 导出图片</button></div>';
  showPop(html,ev);
  document.querySelectorAll('#mpop .lstk .s').forEach(function(el){el.onclick=function(e){openStock(e,el.dataset.d,el.dataset.c,el.dataset.n,el.dataset.th);};});
  var _ex=document.getElementById('mm-lad-exp');
  if(_ex)_ex.onclick=function(e){
    e.stopPropagation();
    var arr=lad.lst.slice().sort(function(a,b){return (b.b||1)-(a.b||1)||String(a.t||'99:99').localeCompare(String(b.t||'99:99'));});
    var names=arr.filter(function(s){return !s.zb;}).map(function(s){return s.n;}).filter(Boolean);
    if(!names.length)names=arr.map(function(s){return s.n;}).filter(Boolean);
    monExportNameList([{nm:th,names:names}], th+'_当日梯队_'+d+'.png', '已生成「'+th+'」个股清单');
  };
}
/* 统计列点击 */
function openStat(ev,T,g,k){
  var day=getDay(T);if(!day)return;
  var lb={'2':'2板','3':'3板','4p':'4板及以上'}[g];
  var html='<h4>'+fmtDate(day.f)+' · '+lb+(k==='cur'?' 当日板数':(k==='promo'?' 昨板晋级率':' 昨板均溢价'))+'</h4>';
  if(k==='cur'){
    var arr=day.rows.filter(function(r){return (g==='4p'?r.b>=4:r.b===Number(g));});
    html+='<div class="ph">共 <b>'+arr.length+'</b> 只（按板位降序、涨停时间升序；含今日/次日开收盘）：</div><div class="lstk">'+
      arr.map(function(r){return '<span class="s" style="color:'+col(r.th)+'" data-c="'+r.c+'" data-n="'+esc(r.n)+'" data-d="'+T+'" data-th="'+esc(r.th)+'"><b class="'+(r.bold?'bold':'')+'">'+esc(r.n)+'</b> '+r.b+'板 · 今开'+numPct(r.op)+' 今收'+numPct(r.cl)+' · 次开'+numPct(r.nop)+' 次收'+numPct(r.ncl)+'</span>';}).join('')+'</div>';
  }else{
    var st=(day.statNames||{})[g]||{};
    html+='<div class="ph">昨日（'+fmtDate(day.d)+' 的前一交易日）'+lb+'共 <b>'+(st.n||0)+'</b> 只，今日继续涨停 <b>'+(st.promo||0)+'</b> 只，晋级率 <b>'+(st.promoPct==null?'—':Math.round(st.promoPct)+'%')+'</b>，昨板均溢价 <b class="'+(st.avgClC||(st.avg==null?'':(st.avg>=0?'c-up':'c-down')))+'">'+esc(st.avgCl||(st.avg==null?'—':(st.avg>=0?'+':'')+st.avg.toFixed(1)+'%'))+'</b>（收盘均涨跌幅）</div><div class="lstk">'+
      (st.names||[]).map(function(x){return '<span class="s" style="color:'+col(x.th)+'" data-c="'+x.c+'" data-n="'+esc(x.n)+'" data-d="'+T+'" data-th="'+esc(x.th||'未归类')+'"><b class="'+(st.names.find(function(y){return y.c===x.c&&y.p})?'':'')+'">'+esc(x.n)+'</b> '+x.b+'板 · 今开'+numPct(x.op)+' 今收'+numPct(x.cl)+' · 次开'+numPct(x.nop)+' 次收'+numPct(x.ncl)+' · '+(x.p?'晋级':'断板')+'</span>';}).join('')+'</div>';
  }
  showPop(html,ev);
  document.querySelectorAll('#mpop .lstk .s').forEach(function(el){el.onclick=function(e){openStock(e,el.dataset.d,el.dataset.c,el.dataset.n,el.dataset.th);};});
}
function openPrevEarn(ev,d){
  var day=getDay(d),pe=day.pe;if(!pe||!pe.n)return;
  var html='<h4>'+fmtDate(day.f)+' · 昨日（'+fmtDate(pe.prev)+'）赚钱效应股今日表现</h4>'+
    '<div class="ph">共 <b>'+pe.n+'</b> 只 · 均涨幅 <b>开 '+esc(pe.opTxt||'—')+' / 收 '+esc(pe.txt)+'</b>（按开收盘统计）</div><div class="lstk">'+
    (pe.list||[]).map(function(x){return '<span class="s" style="color:'+col(x.theme)+'" data-c="'+x.code+'" data-n="'+esc(x.name)+'" data-d="'+d+'" data-th="'+esc(x.theme||'未归类')+'"><b>'+esc(x.name)+'</b> '+x.boards+'板 · 今开'+numPct(x.op)+' 今收'+numPct(x.cl)+'</span>';}).join('')+'</div>';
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
  var html='<h4>'+fmtDate(day.f)+' · 空间压制与压制股</h4><div class="ph">压制高度：<b style="color:var(--gold)">'+(day.sup==null?'—':day.sup+'板')+'</b>'+
    (day.supTrend==='compress'?' <span class="sup-compress">压缩</span>':'')+' · 当日空间高度 <b>'+(day.space||'—')+'板</b> · 市场阶段 <b>'+esc(day.stage||'—')+'</b></div>'+
    '<div class="ph">'+esc(day.note||'')+'</div>';
  if((day.supStocks||[]).length){
    html+='<div class="ph"><b>空间压制股（含当日开收盘涨跌幅）：</b></div><div class="lstk">'+
      day.supStocks.map(function(s){return '<span class="s" style="color:'+col(s.th)+'" data-c="'+s.c+'" data-n="'+esc(s.n)+'" data-d="'+s.bd+'" data-th="'+esc(s.th||'未归类')+'"><b>'+esc(s.n)+'</b> '+s.b+'板 · 断板 '+fmtDate(s.bd)+' · 今开'+numPct(s.op)+' 今收'+numPct(s.cl)+' · 次开'+numPct(s.nop)+' 次收'+numPct(s.ncl)+'</span>';}).join('')+'</div>';
  }else html+='<div class="ph">当日无明确压制股记录。</div>';
  html+='<div class="lfoot">空间压制＝截至目前断板空间龙头的最高高度；压缩＝最新断板高度低于上一个压制高度（突破的反向）。压制股统计当日开收盘与次日开收盘涨跌幅。</div>';
  showPop(html,ev);
  document.querySelectorAll('#mpop .lstk .s').forEach(function(el){el.onclick=function(e){openStock(e,el.dataset.d,el.dataset.c,el.dataset.n,el.dataset.th);};});
}
initBar();render();
/* 市场监控模块 · 个股日K / 分时图 + 勾选叠加 */
(function(){
  var UP='#f5455c',DN='#2ebd85',GOLD='#f0b90b',DIM='#ffffff',GRID='rgba(120,140,170,.18)';
  var PAL=['#ffd24a','#4da3ff','#ff7a90','#5be0b0','#c58cff','#ff9f43','#5ad6e8','#f6a5ff'];
  var ST={mode:'dual',kstyle:'same',win:40,sel:[],cand:null,txCache:{},seq:0};
  function KL(){return window.MONKL||null;}
  var POST=5;
  function kRange(idx,N,win){
    var end=Math.min(N-1,Math.max(idx,0)+POST);
    var start=Math.max(0,end-win+1);
    return {start:start,end:end};
  }
  function postShade(ctx,X,idx,start,end,padT,topH){
    var a=Math.max(start,idx+1),b=Math.min(end,idx+POST);
    if(a<=b){
      var st=(X(1)-X(0))||0,x1=X(a)-st/2,x2=X(b)+st/2;
      ctx.save();
      ctx.fillStyle='rgba(240,185,11,.07)';ctx.fillRect(x1,padT,Math.max(0,x2-x1),topH);
      ctx.strokeStyle='rgba(240,185,11,.4)';ctx.setLineDash([3,3]);
      var xd=X(idx)+st/2;
      ctx.beginPath();ctx.moveTo(xd,padT);ctx.lineTo(xd,padT+topH);ctx.stroke();
      ctx.restore();
      txt(ctx,'后'+(b-a+1)+'日',(x1+x2)/2,padT+10,'#f0b90b','center',9);
    }
  }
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

  function dayArrow(ctx,x,y){
    ctx.save();ctx.fillStyle=GOLD;ctx.beginPath();ctx.moveTo(x,y+0.5);ctx.lineTo(x-5,y+8);ctx.lineTo(x+5,y+8);ctx.closePath();ctx.fill();ctx.restore();
  }

  function drawCandle(cv,code,idx,win,color,title){
    var g=setupCanvas(cv,200);if(!g)return;
    var ctx=g.ctx,W=g.w,H=g.h,K=KL().k[code],N=K.length;
    var rg=kRange(idx,N,win),start=rg.start,end=rg.end;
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
    postShade(ctx,X,idx,start,end,padT,topH);
    if(idx>=start&&idx<=end)dayArrow(ctx,X(idx),padT+topH+1);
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

  function drawSameChart(cv,idx,win,list){
    var g=setupCanvas(cv,254);if(!g)return;
    var ctx=g.ctx,W=g.w,H=g.h,K=KL();
    var rg=kRange(idx,K.d.length,win),start=rg.start,end=rg.end;
    var padL=48,padR=14,padT=34,padB=18,volH=40,gap=10;
    var topH=H-padT-padB-volH-gap,volY=padT+topH+gap;
    var n=list.length,slot=(W-padL-padR)/(end-start+1);
    var series=list.map(function(s,i){
      var b=K.k[s.c];if(!b)return null;
      var base=null,arr=[];
      for(var j=start;j<=end;j++){
        var x=b[j];if(!x||!x[3]){arr.push(null);continue;}
        if(base===null)base=x[3];
        arr.push({o:(x[0]/base-1)*100,h:(x[1]/base-1)*100,l:(x[2]/base-1)*100,c:(x[3]/base-1)*100,v:x[4]});
      }
      return base?{s:s,i:i,col:PAL[i%PAL.length],arr:arr}:null;
    }).filter(Boolean);
    if(!series.length){txt(ctx,'所选个股无日K数据',padL,H/2,'#fff','left',10);return;}
    var lo=1e9,hi=-1e9,maxV=0;
    series.forEach(function(se){se.arr.forEach(function(a){if(a){lo=Math.min(lo,a.l);hi=Math.max(hi,a.h);}});});
    var main=series[0];
    if(!isFinite(lo)||lo>=hi){lo=-3;hi=3;}
    var sp=(hi-lo)*0.08;lo-=sp;hi+=sp;
    var X=function(i){return padL+(i-start+0.5)*slot;};
    var Y=function(p){return padT+(hi-p)/(hi-lo)*topH;};
    txt(ctx,'同一主图叠加 · 各股窗口首日收盘=0% · 空心=涨 / 实体=跌 · 金色箭头=查询日 · 右侧=后5交易日',padL,11,'#fff','left',10);
    var lx=padL;
    series.forEach(function(se){txt(ctx,'■ '+se.s.n,lx,24,se.col,'left',9);lx+=Math.min(104,22+se.s.n.length*10);});
    for(var t=0;t<=4;t++){var p=lo+(hi-lo)*t/4,y=Y(p);line(ctx,padL,y,W-padR,y,GRID,1);txt(ctx,(p>=0?'+':'')+p.toFixed(1)+'%',padL-5,y+3,'#ffffff','right',8);}
    if(lo<0&&hi>0)line(ctx,padL,Y(0),W-padR,Y(0),'rgba(180,195,220,.35)',1);
    postShade(ctx,X,idx,start,end,padT,topH);
    var bw=Math.max(1.2,Math.min(8,slot*0.74/n));
    series.forEach(function(se){
      var sub=slot*0.74/n;
      se.arr.forEach(function(a,j){
        if(!a)return;
        var x=X(start+j)-slot*0.37+(se.i+0.5)*sub;
        line(ctx,x,Y(a.h),x,Y(a.l),se.col,1);
        var y1=Y(Math.max(a.o,a.c)),y2=Y(Math.min(a.o,a.c)),bh=Math.max(1,y2-y1);
        if(a.c>=a.o){ctx.save();ctx.strokeStyle=se.col;ctx.lineWidth=1.2;ctx.strokeRect(x-bw/2,y1,bw,bh);ctx.restore();}
        else{ctx.fillStyle=se.col;ctx.fillRect(x-bw/2,y1,bw,bh);}
      });
    });
    for(var j=start;j<=end;j++){var a=main.arr[j-start];if(a)maxV=Math.max(maxV,a.v);}
    main.arr.forEach(function(a,j){
      if(!a)return;
      var vh=maxV?Math.max(1,a.v/maxV*volH):0;
      ctx.fillStyle=a.c>=a.o?UP:DN;ctx.globalAlpha=0.72;ctx.fillRect(X(start+j)-bw/2,volY+volH-vh,bw,vh);ctx.globalAlpha=1;
    });
    line(ctx,padL,volY+volH,W-padR,volY+volH,GRID,1);
    txt(ctx,'量',padL-5,volY+10,'#ffffff','right',8);
    if(idx>=start&&idx<=end)dayArrow(ctx,X(idx),padT+topH+1);
    for(var j=start;j<=end;j+=Math.max(1,Math.ceil((end-start)/5))){
      txt(ctx,K.d[j].slice(4,6)+'/'+K.d[j].slice(6),X(j),H-4,'#ffffff','center',8);
    }
  }

  function drawNorm(cv,idx,win,list){
    var g=setupCanvas(cv,230);if(!g)return;
    var ctx=g.ctx,W=g.w,H=g.h,K=KL(),N=K.d.length;
    var rg=kRange(idx,N,win),start=rg.start,end=rg.end;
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
    txt(ctx,'归一化涨幅叠加（窗口首日收盘=0，% · 金色箭头=查询日 · 右侧=后5交易日）',padL,11,'#fff','left',10);
    for(var t=0;t<=4;t++){var p=lo+(hi-lo)*t/4,y=Y(p);line(ctx,padL,y,W-padR,y,GRID,1);txt(ctx,p.toFixed(1)+'%',padL-5,y+3,DIM,'right',8);}
    if(lo<0&&hi>0)line(ctx,padL,Y(0),W-padR,Y(0),'rgba(180,195,220,.35)',1);
    postShade(ctx,X,idx,start,end,padT,topH);
    if(idx>=start&&idx<=end)dayArrow(ctx,X(idx),padT+topH+1);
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
    var lo=-3,hi=5.6,maxV=0,valid=0;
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
    hi=Math.max(hi,5.6);lo=Math.min(lo,-3);
    var sp=(hi-lo)*0.1;lo-=sp;hi+=sp;
    var X=function(m){return padL+m/240*(W-padL-padR);};
    var Y=function(p){return padT+(hi-p)/(hi-lo)*topH;};
    txt(ctx,'分时涨跌幅叠加（基准＝同花顺前收）',padL,11,'#fff','left',10);
    for(var t=0;t<=4;t++){var p=lo+(hi-lo)*t/4,y=Y(p);line(ctx,padL,y,W-padR,y,GRID,1);txt(ctx,p.toFixed(1)+'%',padL-5,y+3,DIM,'right',8);}
    [0,60,120,180,240].forEach(function(m){var x=X(m);line(ctx,x,padT,x,padT+topH+gap+volH,GRID,1);});
    line(ctx,padL,Y(0),W-padR,Y(0),'rgba(180,195,220,.55)',1,[3,3]);
    line(ctx,padL,Y(5),W-padR,Y(5),'rgba(240,185,11,.9)',1);
    txt(ctx,'+5%',W-padR-2,Y(5)-3,'#f0b90b','right',8);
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
    if(!KL()||!KL().k||!KL().k[ST.cand.code]){var b0=root.querySelector('#mmc-canvas');if(b0)b0.innerHTML='<div class="mc-sub">该年日K数据加载中，稍后再点个股即可显示图表（含查询日后5交易日）…</div>';return;}
    var d=ST.cand.d,idx=KL()?KL().d.indexOf(d):-1;
    var postN=(idx>=0)?Math.min(POST,KL().d.length-1-idx):0;
    var postTip=postN>0?('含查询日后'+postN+'个交易日'):'后续交易日尚未收盘/产生';
    var sel=ST.sel.filter(function(c){return ST.cand.list.some(function(x){return x.c===c;});});
    if(!sel.length)sel=[ST.cand.code];
    var list=sel.map(function(c){var x=ST.cand.list.find(function(y){return y.c===c;})||{c:c,n:c};return Object.assign({},x,{main:c===ST.cand.code});});
    var main=list.find(function(x){return x.main;})||list[0];
    var box=root.querySelector('#mmc-canvas');if(!box)return;
    if(ST.mode==='dual'){
      box.innerHTML='<div class="mc-sub">日K（含成交量）· 同花顺不复权 · 红涨绿跌 · '+postTip+'</div><canvas id="mmc-k"></canvas>'+
        '<div class="mc-sub" style="margin-top:8px">当日分时（'+(INTRA()&&INTRA().i[main.c]&&INTRA().i[main.c][d]?'5分钟线缓存':'尝试实时分钟分时')+'）</div><canvas id="mmc-i"></canvas>'+
        '<div class="mc-foot" id="mmc-src"></div>';
      drawCandle(document.getElementById('mmc-k'),main.c,idx,ST.win,PAL[0],main.n+' '+main.c+' · 查询日前后共'+ST.win+'日（'+postTip+'）');
      getIntraday(main.c,d,function(dd){var m={};m[main.c]=dd;
        if(document.getElementById('mmc-i'))drawIntraday(document.getElementById('mmc-i'),[main],m);
        var s=document.getElementById('mmc-src');if(s)s.textContent=dd?'分时来源：'+dd.src+'；前收 '+dd.pc.toFixed(2):'分时来源：无可用数据';
      });
    }else if(ST.mode==='kline'){
      if(ST.kstyle==='same'){
        box.innerHTML='<div class="mc-sub">同一主图叠加（异股异色 · 空心K线=涨、实体K线=跌 · 金色箭头=查询日 · '+postTip+'）</div><canvas id="mmc-same"></canvas>';
        drawSameChart(document.getElementById('mmc-same'),idx,ST.win,list);
      }else{
        box.innerHTML=list.map(function(s,i){return '<div class="mc-sub"><i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:'+PAL[i%PAL.length]+';margin-right:4px"></i>'+esc(s.n)+' '+esc(s.c)+' · 日K+成交量（独立主图 · 下方金色箭头=当日）</div><canvas class="mc-km" data-c="'+esc(s.c)+'" data-n="'+esc(s.n)+'" data-col="'+PAL[list.findIndex(function(x){return x.c===s.c;})%PAL.length]+'"></canvas>';}).join('');
        box.querySelectorAll('canvas.mc-km').forEach(function(cv){drawCandle(cv,cv.dataset.c,idx,ST.win,cv.dataset.col,cv.dataset.n+' '+cv.dataset.c+' · '+postTip);});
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
        '<button class="mc-ks on" data-k="same">同一主图叠加</button><button class="mc-ks" data-k="split">非同一主图叠加</button></span>'+
        '<span class="mc-lb mc-wopt">窗口</span><span id="mmc-wins">'+kOpts.map(function(x){return '<button class="mc-win'+(ST.win===x[0]?' on':'')+'" data-w="'+x[0]+'">'+x[1]+'</button>';}).join('')+'</span>'+
      '</div>'+
      '<div class="mc-pick"><span class="mc-lb">勾选叠加个股（勾选后点确认刷新）</span>'+
        '<button class="mc-quick" data-q="main">仅主股</button>'+
        '<button class="mc-quick" data-q="th">同题材当日</button>'+
        '<button class="mc-quick" data-q="all">当日全部</button>'+
        '<button class="mc-apply" title="勾选后点击确认刷新叠加图">✓ 确认刷新</button>'+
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
    function syncSel(){
      ST.sel=Array.prototype.slice.call(root.querySelectorAll('.mc-ck:checked')).map(function(x){return x.value;});
      var h=root.querySelector('.mc-hint');if(h)h.textContent='勾选后点击「✓ 确认刷新」更新叠加图';
    }
    root.querySelectorAll('.mc-ck').forEach(function(ck){ck.onchange=function(){
      var cs=Array.prototype.slice.call(root.querySelectorAll('.mc-ck:checked')).map(function(x){return x.value;});
      if(cs.length>8){ck.checked=false;}
      syncSel();
    };});
    root.querySelectorAll('.mc-quick').forEach(function(b){b.onclick=function(){
      var q=b.dataset.q,cs=[];
      if(q==='main')cs=[ST.cand.code];
      else if(q==='th')cs=ST.cand.list.filter(function(x){return x.tag==='同题材'||x.c===ST.cand.code;}).map(function(x){return x.c;}).slice(0,8);
      else cs=ST.cand.list.map(function(x){return x.c;}).slice(0,8);
      root.querySelectorAll('.mc-ck').forEach(function(ck){ck.checked=cs.indexOf(ck.value)>=0;});
      syncSel();
      var h=root.querySelector('.mc-hint');if(h&&cs.length===8)h.textContent='已取前 8 只（上限）· 点击「✓ 确认刷新」更新叠加图';
    };});
    var ap=root.querySelector('.mc-apply');if(ap)ap.onclick=function(){
      ST.sel=Array.prototype.slice.call(root.querySelectorAll('.mc-ck:checked')).map(function(x){return x.value;}).slice(0,8);
      var h=root.querySelector('.mc-hint');if(h)h.textContent='';
      renderCharts();
    };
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
  var BASEW=[70,72,72,104,124,112,88,104,104,118,168,172,560];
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

/* 置顶年份选择：2015-2026 按需加载年度分片 */
window.__mergeKL=function(target,part){
  if(!target.d.length){target.d=part.d;target.k=part.k;return;}
  var same=(target.d.length===part.d.length);
  if(same)for(var i=0;i<target.d.length;i++)if(target.d[i]!==part.d[i]){same=false;break;}
  if(same){Object.keys(part.k).forEach(function(c){target.k[c]=part.k[c];});return;}
  var idx={},nd=target.d.slice();
  target.d.forEach(function(d,i){idx[d]=i;});
  part.d.forEach(function(d){if(idx[d]==null){idx[d]=nd.length;nd.push(d);}});
  var mapOld=target.d.map(function(d){return idx[d];});
  Object.keys(target.k).forEach(function(c){
    var a=new Array(nd.length);
    target.k[c].forEach(function(v,i){if(v)a[mapOld[i]]=v;});
    target.k[c]=a;
  });
  Object.keys(part.k).forEach(function(c){
    var a=target.k[c]||new Array(nd.length);
    part.k[c].forEach(function(v,i){if(v)a[idx[part.d[i]]]=v;});
    target.k[c]=a;
  });
  target.d=nd;
};
(function(){
  var YEARS=[2015,2016,2017,2018,2019,2020,2021,2022,2023,2024,2025,2026];
  var sel=document.getElementById('mmc-year');if(!sel)return;
  var tip=document.getElementById('mmc-yload');
  sel.innerHTML=YEARS.map(function(y){return '<option value="'+y+'">'+y+'年</option>';}).join('');
  var cur='2026';
  try{var sv=localStorage.getItem('mon_year');if(sv&&YEARS.indexOf(+sv)>=0)cur=sv;}catch(e){}
  sel.value=cur;
  var PREFIX=(location.protocol==='file:')?'mon_shards/':'';
  function load(src,cb){
    var fn=src.split('/').pop().split('?')[0];
    window.__monKFiles=window.__monKFiles||{};window.__monKFiles[fn]=1;
    var ver=(window.__MON_V||'1');
    var urls=[src+(src.indexOf('?')<0?'?':'&')+'v='+ver];
    if(!PREFIX&&window.__MON_CDN&&src.indexOf('cdn.jsdelivr.net')<0)urls.push(window.__MON_CDN+fn+'?v='+ver);
    var done=false,failed=0;
    urls.forEach(function(u){
      var s=document.createElement('script');s.src=u;s.async=true;
      s.onload=function(){if(done)return;done=true;cb(true);};
      s.onerror=function(){if(!done&&++failed>=urls.length){done=true;cb(false);}};
      document.head.appendChild(s);
    });
  }
  function apply(y){
    sel.value=String(y);
    var m=window.MONITOR_YEAR&&window.MONITOR_YEAR[y];
    if(!m){if(tip)tip.textContent='加载 '+y+' 年数据…';return false;}
    window.MONKL=(window.MONKL_YEAR&&window.MONKL_YEAR[y])||{d:[],k:{}};
    window.MONINTRA=(y==='2026')?(window.MONINTRA||{a:[],i:{}}):{a:[],i:{}};
    if(window.__monApplyYear)window.__monApplyYear(m);
    try{localStorage.setItem('mon_year',y);}catch(e){}
    if(window.__monPendingJump){var pv=window.__monPendingJump;window.__monPendingJump='';setTimeout(function(){if(window.__monJumpDate)window.__monJumpDate(pv);},0);}
    if(tip)tip.textContent='';
    return true;
  }
  window.__monLoadYear=function(y){
    y=String(y);
    var klReady=window.MONKL_YEAR&&window.MONKL_YEAR[y]&&window.MONKL_YEAR[y].d.length>0;
    if(y==='2026'&&!klReady&&window.__monFiles&&window.__monFiles['monitor_kline_2026_1.js']){
      if(tip)tip.textContent='加载 2026 年日K…';
      setTimeout(function(){window.__monLoadYear(y);},200);return;
    }
    var needData=[],needK=[],m=window.MONITOR_YEAR&&window.MONITOR_YEAR[y];
    if(!m)needData.push(PREFIX+'monitor_data_'+y+'.js');
    if(!klReady){
      ['1','2'].forEach(function(h){
        var f='monitor_kline_'+y+'_'+h+'.js';
        if(!(window.__monKFiles&&window.__monKFiles[f]))needK.push(PREFIX+f);
      });
    }
    if(!needData.length&&!needK.length){apply(y);return;}
    if(tip)tip.textContent='加载 '+y+' 年数据…';
    function loadK(){
      if(!needK.length)return;
      var kl=needK.length;
      needK.forEach(function(u){load(u,function(){if(--kl===0){
        if(window.MONKL_YEAR&&window.MONKL_YEAR[y])window.MONKL=window.MONKL_YEAR[y];
        if(tip)tip.textContent='';
      }});});
    }
    if(!needData.length){apply(y);loadK();return;}
    var left=needData.length,fail=0;
    needData.forEach(function(u){load(u,function(ok){if(!ok)fail++;if(--left===0){
      if(fail){if(tip)tip.textContent=y+'年数据加载失败';return;}
      apply(y);loadK();
    }});});
  };
  sel.onchange=function(){window.__monLoadYear(sel.value);};
  window.__monLoadYear(cur);
})();

  }
  window.MonitorUI={init:init,get ready(){return READY;}};
})();
