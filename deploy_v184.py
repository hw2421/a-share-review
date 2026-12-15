# -*- coding: utf-8 -*-
"""v184 部署：
  - 修复线上「没数据」：龙头捕手（原涨停接力）不再内联 24MB 数据，改为外部压缩包
    lt_data.js（3.5MB，pako+zlib，多 CDN + Pages 分段兜底），HTML 仅 ~60KB
  - 改名「龙头捕手」；删除「择时配仓/市场阶段→仓位决策/择时执行规则」
  - 「全局筛选条件及以下」独立为回测验证子模块（模块内导航：④ 仓位模拟 / ⑤ 逐笔回测明细）
  - 「明日龙头预推荐」移至复盘站「今日复盘 → 明日赚钱效应候选」顶端（LEADREC 写入 data.js）
  - 复盘站导航按钮改名「龙头捕手」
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
        print("upload %-36s %.2f MB" % (path, len(raw) / 1e6), flush=True)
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

    # ---- 第 1 段：app.js / data / relay / lt_data / 脚本 ----
    files1 = []
    names = ["app.js", "data.js", "version.js", "relay.html", "lt_data.js",
             "v13_leader_rec.json", "build_merged.py",
             "build_v16_template.py", "build_v16_data.py", "assemble_v16.py",
             "trading_system_v16_template.html", "deploy_v184.py"]
    for f in names:
        p = os.path.join(OUT, f)
        if not os.path.exists(p):
            print("skip missing", f)
            continue
        files1.append((f, open(p, "rb").read()))
    # data.json 以压缩原始字节传输（32MB）——直接用文件字节
    files1.append(("data.json", open(os.path.join(OUT, "data.json"), "rb").read()))
    sha1 = commit_files(base_commit, base_tree, files1,
                        "v184: 龙头捕手 v16（改名/删择时/回测子模块/明日龙头移至复盘站）+ 数据外置修复线上无数据")
    print("SHA1=", sha1)

    # ---- 第 2 段：index.html（APIN 指向含新 app.js 的 commit） ----
    idx_path = os.path.join(OUT, "index.html")
    s = open(idx_path, encoding="utf-8").read()
    s2 = re.sub(r"var APIN='[0-9a-f]{40}'", "var APIN='%s'" % sha1, s, count=1)
    assert s2 != s or sha1 in s
    open(idx_path, "w", encoding="utf-8").write(s2)
    cm2 = api("https://api.github.com/repos/%s/git/commits/%s" % (REPO, sha1))
    sha2 = commit_files(sha1, cm2["tree"]["sha"],
                        [("index.html", open(idx_path, "rb").read())],
                        "v184: 复盘站 index.html（龙头预推荐进今日复盘顶部 + 龙头捕手入口 + APIN）")
    print("SHA2=", sha2)

    for f in ["index.html", "app.js", "version.js", "data.js", "relay.html", "lt_data.js"]:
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
