# -*- coding: utf-8 -*-
"""v217：情绪温度统计口径改为「全部沪深主板非ST股」(非昨涨停股)。
   - 全量重建 fear_data.js/market_fear_data.json（近105天分时+早期日K）
   - 前端文案同步（绿线=全市场跌幅家数，红虚线昨涨停均涨保留）
   - 盘后 CI 改调 rebuild_today_allmarket.py（避免次日覆盖回旧口径）
"""
import base64, json, os, re, subprocess, time, urllib.request, urllib.error, http.client
OUT=os.path.dirname(os.path.abspath(__file__));REPO="hw2421/a-share-review"
TOK=subprocess.run(["git","remote","get-url","origin"],cwd=OUT,capture_output=True,text=True).stdout.strip().split("//")[1].split("@")[0]
H={"User-Agent":"x","Authorization":"token "+TOK,"Accept":"application/vnd.github+json"}
R="https://api.github.com/repos/"+REPO
def api(url,method="GET",data=None,timeout=300):
    body=json.dumps(data).encode() if data is not None else None
    for i in range(5):
        try:
            req=urllib.request.Request(url,data=body,method=method,headers=H)
            with urllib.request.urlopen(req,timeout=timeout) as r:return json.loads(r.read())
        except urllib.error.HTTPError as e:
            print("HTTP",e.code,url[-40:],e.read().decode()[:200]);
            if i==4:raise
            time.sleep(2)
        except (http.client.IncompleteRead,ConnectionError,OSError) as e:
            print("retry",str(e)[:70]);
            if i==4:raise
            time.sleep(2)
def main():
    ref=api(R+"/git/ref/heads/main");base=ref["object"]["sha"]
    cm=api(R+"/git/commits/"+base);tree=cm["tree"]["sha"]
    files=[
        ("fear_data.js",os.path.join(OUT,"fear_data.js")),
        ("market_fear_data.json",os.path.join(OUT,"market_fear_data.json")),
        ("fear_ui.js",os.path.join(OUT,"fear_ui.js")),
        ("index.html",os.path.join(OUT,"index.html")),
        ("rebuild_today_allmarket.py",os.path.join(OUT,"rebuild_today_allmarket.py")),
        ("build_fear_allmarket.py",os.path.join(OUT,"build_fear_allmarket.py")),
        (".github/workflows/daily_fear.yml",os.path.join(OUT,".github/workflows/daily_fear.yml")),
        ("deploy_v217.py",os.path.join(OUT,"deploy_v217.py")),
    ]
    es=[]
    for path,fp in files:
        sh=api(R+"/git/blobs","POST",{"content":base64.b64encode(open(fp,"rb").read()).decode(),"encoding":"base64"})["sha"]
        es.append({"path":path,"mode":"100644","type":"blob","sha":sh});print("  upload",path,flush=True)
    tr=api(R+"/git/trees","POST",{"base_tree":tree,"tree":es})
    nc=api(R+"/git/commits","POST",{"message":"v217: 情绪温度口径改为全部沪深主板非ST股跌幅家数（非昨涨停股）","tree":tr["sha"],"parents":[base]})
    api(R+"/git/refs/heads/main","PATCH",{"sha":nc["sha"],"force":False})
    print("main ->",nc["sha"][:12])
    for f in ["index.html","fear_data.js","fear_ui.js"]:
        try:
            with urllib.request.urlopen(urllib.request.Request("https://purge.jsdelivr.net/gh/%s@main/%s"%(REPO,f),headers={"User-Agent":"x"}),timeout=40) as r:print("purge",f,r.read(30))
        except Exception as e:print("purge fail",f,str(e)[:50])
    return nc["sha"]
if __name__=="__main__":print("FINAL=",main())
