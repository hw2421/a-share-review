# -*- coding: utf-8 -*-
"""v185 部署：
  - 新增「情绪温度」独立单页 fear.html（三日情绪分时 + 历史情绪分时，深色配色），
    首页导航「今日复盘」右侧加入口；数据 fear_data.js（229KB）。
  - 删除「明日龙头预推荐」（容器 + 渲染调用）、删除「龙头捕手」模块与导航。
  - 「空间情绪」从导航条移除，改为点「市场阶段」徽标直接切到空间情绪页展示。
  - 题材梯队弹窗顶部加入「当日情绪分时」缩略图（跌幅家数 + 昨涨停股表现，双轴0%零轴）。
  app.js 改动 → APIN 同步更新为含新 app.js 的 commit SHA（两段式提交）。
"""
import base64, json, os, re, subprocess, time, urllib.request, urllib.error, http.client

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
            timeout=1200)
    return r["sha"]


def commit_files(base_commit, base_tree, files, message):
    entries = []
    for path, raw in files:
        print("upload %-28s %.2f MB" % (path, len(raw) / 1e6), flush=True)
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

    # 第 1 段：app.js + 情绪温度页与数据（APIN 指向这次包含新 app.js 的 commit）
    names = ["app.js", "fear.html", "fear_data.js", "build_fear_page.py", "deploy_v185.py"]
    files1 = [(f, open(os.path.join(OUT, f), "rb").read()) for f in names
              if os.path.exists(os.path.join(OUT, f))]
    sha1 = commit_files(base_commit, base_tree, files1,
                        "v185: 情绪温度单页(三日+历史分时/深色)+导航入口；删明日龙头预推荐/龙头捕手；空间情绪改为点市场阶段展示；题材梯队弹窗加当日情绪分时")
    print("SHA1=", sha1)

    # 第 2 段：index.html —— APIN 指向 SHA1
    idx = os.path.join(OUT, "index.html")
    s = open(idx, encoding="utf-8").read()
    s2 = re.sub(r"var APIN='[0-9a-f]{40}'", "var APIN='%s'" % sha1, s, count=1)
    assert s2 != s, "APIN not updated"
    open(idx, "w", encoding="utf-8").write(s2)
    cm2 = api("https://api.github.com/repos/%s/git/commits/%s" % (REPO, sha1))
    sha2 = commit_files(sha1, cm2["tree"]["sha"],
                        [("index.html", open(idx, "rb").read())],
                        "v185: index.html（情绪温度入口/删龙头捕手与明日预推荐/APIN）")
    print("SHA2=", sha2)

    for f in ["index.html", "app.js", "fear.html", "fear_data.js"]:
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
