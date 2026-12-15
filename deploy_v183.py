# -*- coding: utf-8 -*-
"""v183 部署：
  - 复盘站：赚钱效应剔除一字（列表/家数/导出）；导航「接力系统」由外链改为页内子模块（iframe 懒加载）
  - 接力系统 v15：删除山顶洞人复盘/高胜率筛选；① 顶端=当日市场全景+明日龙头预推荐+决策卡；
    逐笔回测拆为独立子模块
  - relay.html 更新为 v15；app.js 用新 commit SHA 内容寻址（两段提交）
"""
import base64, json, os, subprocess, time, urllib.request, urllib.error, http.client

OUT = os.path.dirname(os.path.abspath(__file__))
REPO = "hw2421/a-share-review"
TOKEN = subprocess.run(
    ["git", "remote", "get-url", "origin"], cwd=OUT,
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
            eb = e.read().decode()[:300]
            print("HTTP %s %s -> %s" % (e.code, url[-40:], eb))
            if i == 4:
                raise
            time.sleep(2 + i * 2)
        except (http.client.IncompleteRead, ConnectionError, OSError) as e:
            print("retry %s: %s" % (i, str(e)[:80]))
            if i == 4:
                raise
            time.sleep(2 + i * 2)


def blob(data):
    r = api("https://api.github.com/repos/%s/git/blobs" % REPO, "POST",
            {"content": base64.b64encode(data).decode(), "encoding": "base64"},
            timeout=900)
    return r["sha"]


def commit_files(base_commit, base_tree, files, message):
    entries = []
    for path, raw in files:
        print("upload %-34s %.2f MB" % (path, len(raw) / 1e6), flush=True)
        entries.append({"path": path, "mode": "100644", "type": "blob",
                        "sha": blob(raw)})
    tr = api("https://api.github.com/repos/%s/git/trees" % REPO, "POST", {
        "base_tree": base_tree, "tree": entries})
    nc = api("https://api.github.com/repos/%s/git/commits" % REPO, "POST", {
        "message": message, "tree": tr["sha"], "parents": [base_commit]})
    print("commit:", nc["sha"][:12])
    api("https://api.github.com/repos/%s/git/refs/heads/main" % REPO, "PATCH",
        {"sha": nc["sha"], "force": False})
    print("main ->", nc["sha"][:12])
    return nc["sha"]


def main():
    ref = api("https://api.github.com/repos/%s/git/ref/heads/main" % REPO)
    base_commit = ref["object"]["sha"]
    cm = api("https://api.github.com/repos/%s/git/commits/%s" % (REPO, base_commit))
    base_tree = cm["tree"]["sha"]
    print("base:", base_commit[:12])

    # ---- 第 1 段：app.js / relay.html / 新脚本 ----
    files1 = []
    for f in ["app.js", "build_v15_template.py", "assemble_v15.py",
              "trading_system_v15_template.html", "deploy_v183.py"]:
        p = os.path.join(OUT, f)
        if os.path.exists(p):
            files1.append((f, open(p, "rb").read()))
    relay = "/workspace/涨停接力交易系统_v15.html"
    files1.append(("relay.html", open(relay, "rb").read()))
    sha1 = commit_files(base_commit, base_tree, files1,
                        "v183: 接力系统 v15（删山顶洞人复盘/高胜率筛选，全景+龙头置顶，逐笔回测独立）+ 赚钱效应剔除一字")
    print("SHA1=", sha1)

    # ---- 第 2 段：index.html（更新 APIN 为含新 app.js 的 commit SHA） ----
    idx_path = os.path.join(OUT, "index.html")
    s = open(idx_path, encoding="utf-8").read()
    old_apin = "9321917e834786b96e69ea7683aba1972f321cbb"
    if old_apin in s:
        s = s.replace(old_apin, sha1, 1)
        open(idx_path, "w", encoding="utf-8").write(s)
        print("APIN ->", sha1[:12])
    else:
        import re
        s2 = re.sub(r"var APIN='[0-9a-f]{40}'", "var APIN='%s'" % sha1, s, count=1)
        assert s2 != s
        open(idx_path, "w", encoding="utf-8").write(s2)

    cm2 = api("https://api.github.com/repos/%s/git/commits/%s" % (REPO, sha1))
    sha2 = commit_files(sha1, cm2["tree"]["sha"],
                        [("index.html", open(idx_path, "rb").read())],
                        "v183: 复盘站 index.html（接力系统作为页内子模块 + APIN 指向新 app.js）")
    print("SHA2=", sha2)

    for f in ["index.html", "app.js", "version.js", "relay.html"]:
        u = "https://purge.jsdelivr.net/gh/%s@main/%s" % (REPO, f)
        try:
            req = urllib.request.Request(u, headers={"User-Agent": "x"})
            with urllib.request.urlopen(req, timeout=40) as r:
                print("purge", f, r.read(60))
        except Exception as e:
            print("purge", f, "FAIL", e)
    return sha2


if __name__ == "__main__":
    print("FINAL_COMMIT=", main())
