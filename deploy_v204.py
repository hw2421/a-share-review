# -*- coding: utf-8 -*-
"""v204：修复下午数据空档
 - 根因：新浪K线在 Actions/本地被限流(6/5315)，收盘全量重建失败→回退快照只写15:00一个点
 - 修复：收盘重建改用腾讯 m5 K线(ifzq.gtimg.cn，稳定不限流)，全量回填全天48时点
 - 已用 rebuild_today_tx.py 本地补全天(5042只,48时点)，本次一并部署补好的 fear_data.js
 - workflow 收盘/兜底改调 rebuild_today_tx.py；index.html 戳 203→204
 两阶段提交：先传代码/数据文件拿commit，再更新index.html的APIN。"""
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
def commit_files(base,tree,files,msg):
    es=[]
    for path,fp in files:
        sh=api(R+"/git/blobs","POST",{"content":base64.b64encode(open(fp,"rb").read()).decode(),"encoding":"base64"})["sha"]
        es.append({"path":path,"mode":"100644","type":"blob","sha":sh});print("  upload",path,flush=True)
    tr=api(R+"/git/trees","POST",{"base_tree":tree,"tree":es})
    nc=api(R+"/git/commits","POST",{"message":msg,"tree":tr["sha"],"parents":[base]})
    api(R+"/git/refs/heads/main","PATCH",{"sha":nc["sha"],"force":False})
    print("main ->",nc["sha"][:12]);return nc["sha"]
def main():
    ref=api(R+"/git/ref/heads/main");base=ref["object"]["sha"]
    cm=api(R+"/git/commits/"+base);tree=cm["tree"]["sha"]
    sha1=commit_files(base,tree,[
        ("fear_data.js",os.path.join(OUT,"fear_data.js")),
        ("rebuild_today_tx.py",os.path.join(OUT,"rebuild_today_tx.py")),
        (".github/workflows/daily_fear.yml",os.path.join(OUT,".github/workflows/daily_fear.yml")),
        ("deploy_v204.py",os.path.join(OUT,"deploy_v204.py")),
    ],"v204: 腾讯m5重建今日全天数据(5042只48时点)+收盘重建改用腾讯线路(新浪限流)")
    idx=os.path.join(OUT,"index.html");s=open(idx,encoding="utf-8").read()
    s2=re.sub(r"var APIN='[0-9a-f]{40}'","var APIN='%s'"%sha1,s,count=1);assert s2!=s,"APIN not updated"
    open(idx,"w",encoding="utf-8").write(s2)
    cm2=api(R+"/git/commits/"+sha1)
    sha2=commit_files(sha1,cm2["tree"]["sha"],[("index.html",idx)],"v204: index.html（fear戳204+APIN）")
    for f in ["index.html","fear_data.js","fear_ui.js"]:
        try:
            with urllib.request.urlopen(urllib.request.Request("https://purge.jsdelivr.net/gh/%s@main/%s"%(REPO,f),headers={"User-Agent":"x"}),timeout=40) as r:print("purge",f,r.read(30))
        except Exception as e:print("purge fail",f,str(e)[:50])
    return sha2
if __name__=="__main__":print("FINAL=",main())
