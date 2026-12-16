# -*- coding: utf-8 -*-
"""v202: 盘中手动抓取数据本地持久化（localStorage按日期隔离），刷新页面后累积成连续曲线"""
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
            print("HTTP",e.code,url[-40:],e.read().decode()[:300]);
            if i==4:raise
            time.sleep(2)
        except (http.client.IncompleteRead,ConnectionError,OSError) as e:
            print("retry",str(e)[:80]);
            if i==4:raise
            time.sleep(2)
def blob(raw):return api(R+"/git/blobs","POST",{"content":base64.b64encode(raw).decode(),"encoding":"base64"},1200)["sha"]
def commit(base,tree,files,msg):
    es=[{"path":p,"mode":"100644","type":"blob","sha":blob(open(os.path.join(OUT,f),"rb").read())} for p,f in files]
    tr=api(R+"/git/trees","POST",{"base_tree":tree,"tree":es})
    nc=api(R+"/git/commits","POST",{"message":msg,"tree":tr["sha"],"parents":[base]})
    api(R+"/git/refs/heads/main","PATCH",{"sha":nc["sha"],"force":False})
    print("main ->",nc["sha"][:12]);return nc["sha"]
def main():
    ref=api(R+"/git/ref/heads/main");base=ref["object"]["sha"]
    cm=api(R+"/git/commits/"+base);tree=cm["tree"]["sha"]
    sha1=commit(base,tree,[("fear_ui.js","fear_ui.js"),("deploy_v202.py","deploy_v202.py")],
        "v202: 取消情绪锚点（移除提示条锚点/图上标记/口径说明/相关代码），保留盘中抓取本地持久化")
    idx=os.path.join(OUT,"index.html");s=open(idx,encoding="utf-8").read()
    s2=re.sub(r"var APIN='[0-9a-f]{40}'","var APIN='%s'"%sha1,s,count=1);assert s2!=s
    open(idx,"w",encoding="utf-8").write(s2)
    cm2=api(R+"/git/commits/"+sha1)
    sha2=commit(sha1,cm2["tree"]["sha"],[("index.html","index.html")],"v202: index.html（fear戳202+APIN（去锚点））")
    for f in ["index.html","fear_ui.js"]:
        try:
            with urllib.request.urlopen(urllib.request.Request("https://purge.jsdelivr.net/gh/%s@main/%s"%(REPO,f),headers={"User-Agent":"x"}),timeout=40) as r:print("purge",f,r.read(40))
        except Exception as e:print("purge fail",f,e)
    return sha2
if __name__=="__main__":print("FINAL=",main())
