# -*- coding: utf-8 -*-
"""v197 部署：
  - GitHub Actions 定时任务(.github/workflows/daily_fear.yml)：交易日北京15:35/16:30自动抓取当日
    情绪数据并推送(Pages从分支部署自动上线)；脚本加北京时间口径/PREV幂等修复/非交易日预检跳过
  - 前端 fear_ui.js：页面加载后自动实时抓取(无需点按钮)；数据缺"今天"且行情日期为今天时
    自动新建今天交易日；情绪档读最后有效时点；close5/中性线基准排除盘中日
  两段式提交：先传代码文件(APIN 指向该 commit)，再传 index.html。
"""
import base64, json, os, re, subprocess, time, urllib.request, urllib.error, http.client
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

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


def commit_files(base_commit, base_tree, files, message, deletes=None):
    entries = []
    for path, raw in files:
        print("upload %-28s %.2f MB" % (path, len(raw) / 1e6), flush=True)
        entries.append({"path": path, "mode": "100644", "type": "blob",
                        "sha": blob(raw)})
    for path in (deletes or []):
        print("delete", path, flush=True)
        entries.append({"path": path, "mode": "100644", "type": "blob", "sha": None})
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

    names = ["fear_data.js", "fear_ui.js", ".github/workflows/daily_fear.yml", "update_fear_today.py", "deploy_v197.py"]
    files1 = [(f, open(os.path.join(OUT, f), "rb").read()) for f in names
              if os.path.exists(os.path.join(OUT, f))]
    sha1 = commit_files(base_commit, base_tree, files1,
        "v197: 每日自动更新体系(Actions收盘定时抓取+前端自动实时刷新+缺今天自动新建交易日+分位基准排除盘中日)",
        )
    print("SHA1=", sha1)

    idx = os.path.join(OUT, "index.html")
    s = open(idx, encoding="utf-8").read()
    s2 = re.sub(r"var APIN='[0-9a-f]{40}'", "var APIN='%s'" % sha1, s, count=1)
    assert s2 != s, "APIN not updated"
    open(idx, "w", encoding="utf-8").write(s2)
    cm2 = api("https://api.github.com/repos/%s/git/commits/%s" % (REPO, sha1))
    sha2 = commit_files(sha1, cm2["tree"]["sha"],
                        [("index.html", open(idx, "rb").read())],
                        "v197: index.html（fear戳197+APIN）")
    print("SHA2=", sha2)

    for f in ["index.html", "app.js", "fear_ui.js", "fear_data.js"]:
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
