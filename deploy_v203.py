# -*- coding: utf-8 -*-
"""v203：情绪温度改为每5分钟自动抓取并保存（双保险）
 - 前端 fear_ui.js：打开页面立即抓 + 盘中每5分钟自动抓（对齐时点，localStorage保存）
 - 服务端 update_fear_today.py：新增 --snapshot 快速模式（盘中跳过慢速K线，走实时快照写当前时点）
 - workflow：盘中shell循环每5分钟抓一次且每次立即commit+push（真正保存），cancel-in-progress=false
 两阶段提交：先传代码文件拿commit，再更新index.html的APIN与戳。"""
import base64, json, os, re, subprocess, time, urllib.request, urllib.error, http.client
OUT=os.path.dirname(os.path.abspath(__file__));REPO="hw2421/a-share-review"
TOK=subprocess.run(["git","remote","get-url","origin"],cwd=OUT,capture_output=True,text=True).stdout.strip().split("//")[1].split("@")[0]
H={"User-Agent":"x","Authorization":"token "+TOK,"Accept":"application/vnd.github+json"}
R="https://api.github.com/repos/"+REPO
def api(url,method="GET",data=None,timeout=300):
    body=json.dumps(data).encode() if data is not None else None
    for i in range(5):
        try:
            req=urllib.request.Request(url,data=base64.b64decode("") or body,method=method,headers=H) if False else urllib.request.Request(url,data=body,method=method,headers=H)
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
        ("fear_ui.js",os.path.join(OUT,"fear_ui.js")),
        ("update_fear_today.py",os.path.join(OUT,"update_fear_today.py")),
        (".github/workflows/daily_fear.yml",os.path.join(OUT,".github/workflows/daily_fear.yml")),
        ("deploy_v203.py",os.path.join(OUT,"deploy_v203.py")),
    ],"v203: 情绪温度每5分钟自动抓取并保存（前端定时+服务端shell循环每次即push+snapshot快速模式）")
    idx=os.path.join(OUT,"index.html");s=open(idx,encoding="utf-8").read()
    s2=re.sub(r"var APIN='[0-9a-f]{40}'","var APIN='%s'"%sha1,s,count=1);assert s2!=s,"APIN not updated"
    open(idx,"w",encoding="utf-8").write(s2)
    cm2=api(R+"/git/commits/"+sha1)
    sha2=commit_files(sha1,cm2["tree"]["sha"],[("index.html",idx)],"v203: index.html（fear戳203+APIN）")
    for f in ["index.html","fear_ui.js","fear_data.js"]:
        try:
            with urllib.request.urlopen(urllib.request.Request("https://purge.jsdelivr.net/gh/%s@main/%s"%(REPO,f),headers={"User-Agent":"x"}),timeout=40) as r:print("purge",f,r.read(30))
        except Exception as e:print("purge fail",f,str(e)[:50])
    return sha2
if __name__=="__main__":print("FINAL=",main())
