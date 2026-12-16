# -*- coding: utf-8 -*-
"""v198 部署：情绪锚点标签直观化
  - fear_ui.js：四阶段锚点 情绪退潮/情绪恶劣/情绪好转/情绪修复（替换 D2/R3/R2 代码）；
    新增 D1 情绪退潮（家数单日骤增≥昨日1.5倍且破75%分位）；修正 D2 说明（次日83%缓解非恶化）
  - index.html：锚点口径说明改四阶段中文、.anbadge 徽标CSS、fear戳198
  两段式提交：先传 fear_ui.js（APIN 指向该 commit），再传 index.html。
"""
import base64, json, os, re, subprocess, time, urllib.request, urllib.error, http.client
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.dirname(os.path.abspath(__file__))
REPO = "hw2421/a-share-review"
TOKEN = subprocess.run(["git", "remote", "get-url", "origin"], cwd=OUT,
    capture_output=True, text=True).stdout.strip().split("//")[1].split("@")[0]
HDR = {"User-Agent": "x", "Authorization": "token " + TOKEN,
       "Accept": "application/vnd.github+json"}
def api(url, method="GET", data=None, timeout=300):
    body = json.dumps(data).encode() if data is not None else None
    for i in range(5):
        req = urllib.request.Request(url, data=body, method=method, headers=HDR)
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return json.loads(r.read().decode())
        except urllib.error.HTTPError as e:
            print("HTTP %s %s -> %s" % (e.code, url[-40:], e.read().decode()[:300]))
            if i == 4: raise
            time.sleep(2 + i * 2)
        except (http.client.IncompleteRead, ConnectionError, OSError) as e:
            print("retry %s: %s" % (i, str(e)[:80]))
            if i == 4: raise
            time.sleep(2 + i * 2)
def blob(data):
    r = api("https://api.github.com/repos/%s/git/blobs" % REPO, "POST",
            {"content": base64.b64encode(data).decode(), "encoding": "base64"}, timeout=1200)
    return r["sha"]
def commit_files(base_commit, base_tree, files, message):
    entries = []
    for path, raw in files:
        print("upload %-28s %.2f MB" % (path, len(raw) / 1e6), flush=True)
        entries.append({"path": path, "mode": "100644", "type": "blob", "sha": blob(raw)})
    tr = api("https://api.github.com/repos/%s/git/trees" % REPO, "POST",
             {"base_tree": base_tree, "tree": entries})
    nc = api("https://api.github.com/repos/%s/git/commits" % REPO, "POST",
             {"message": message, "tree": tr["sha"], "parents": [base_commit]})
    api("https://api.github.com/repos/%s/git/refs/heads/main" % REPO,
        "PATCH", {"sha": nc["sha"], "force": False})
    print("main ->", nc["sha"][:12])
    return nc["sha"]
def main():
    ref = api("https://api.github.com/repos/%s/git/ref/heads/main" % REPO)
    base_commit = ref["object"]["sha"]
    cm = api("https://api.github.com/repos/%s/git/commits/%s" % (REPO, base_commit))
    base_tree = cm["tree"]["sha"]
    print("base:", base_commit[:12])
    names = ["fear_ui.js", "deploy_v198.py"]
    files1 = [(f, open(os.path.join(OUT, f), "rb").read()) for f in names]
    sha1 = commit_files(base_commit, base_tree, files1,
        "v198: 情绪锚点四阶段直观化(退潮/恶劣/好转/修复)+新增退潮锚点+修正恶劣口径说明")
    print("SHA1=", sha1)
    idx = os.path.join(OUT, "index.html")
    s = open(idx, encoding="utf-8").read()
    s2 = re.sub(r"var APIN='[0-9a-f]{40}'", "var APIN='%s'" % sha1, s, count=1)
    assert s2 != s, "APIN not updated"
    open(idx, "w", encoding="utf-8").write(s2)
    cm2 = api("https://api.github.com/repos/%s/git/commits/%s" % (REPO, sha1))
    sha2 = commit_files(sha1, cm2["tree"]["sha"],
                        [("index.html", open(idx, "rb").read())],
                        "v198: index.html（锚点说明四阶段+anbadge CSS+fear戳198）")
    print("SHA2=", sha2)
    for f in ["index.html", "fear_ui.js", "fear_data.js"]:
        u = "https://purge.jsdelivr.net/gh/%s@main/%s" % (REPO, f)
        try:
            req = urllib.request.Request(u, headers={"User-Agent": "x"})
            with urllib.request.urlopen(req, timeout=40) as r:
                print("purge", f, r.read(50))
        except Exception as e:
            print("purge", f, "FAIL", e)
    return sha2
if __name__ == "__main__":
    print("FINAL_COMMIT=", main())
