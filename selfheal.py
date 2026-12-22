# -*- coding: utf-8 -*-
"""v259 数据自愈（交叉触发的核心）。

背景：主数据/情绪/分时/溢价各靠独立的 GitHub Actions cron，都会漏跑且互不补位。
本脚本让「任一任务跑起来」都能把落后的数据一次补齐——把多个各自会漏的定时器
变成「只要有一个活着就全补」。

设计：
  1. 读权威交易日 TODAY（大盘接口，与各脚本同法；失败用 data.json.today 兜底）。
  2. 快速检查各类数据最新日（只读文件头，毫秒级）：
       - 主数据 data.json 的 today / dates[-1]
       - 情绪 fear_data.js 的 mf.meta.last、zt.meta.last
       - 溢价 next_day.js 的最大日期 key
  3. 分层补齐（只补落后项，各补抓脚本本身幂等）：
       - 盘中（<15:10）：仅补盘中情绪 build_intraday.py
       - 盘后：主数据缺→ci_daily.py（内部已含情绪+next_day 重建）；
               情绪单独缺→rebuild_today_allmarket.py；溢价缺→build_next_day.py
  4. 写 .ci_status.js 诊断码，前端顶栏可见自愈结果。
  5. 幂等：已是权威交易日则只打印一行跳过，不触发任何重抓。

退出码恒为 0（自愈不阻断调用它的工作流）；补齐失败写诊断码 E07/E05 但返回 0。
"""
import os, sys, json, datetime, subprocess, urllib.request, fcntl

BASE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, BASE)
PY = sys.executable
DRY = "--dry-run" in sys.argv   # 只检查不执行，用于本地验证逻辑

# 跨工作流互斥锁：三个工作流有不同 concurrency 组，可能同时调用 selfheal。
# 用文件锁保证同一时刻只有一个实例在重抓，其余直接退出，避免重复抓取/写坏数据。
_LOCK_F = open(os.path.join(BASE, ".selfheal.lock"), "a+")
try:
    fcntl.flock(_LOCK_F, fcntl.LOCK_EX | fcntl.LOCK_NB)
except BlockingIOError:
    print("[heal] 另一个自愈实例正在运行，本次退出（互斥）", flush=True)
    sys.exit(0)

def log(msg):
    print("[heal %s] %s" % (datetime.datetime.now().strftime("%H:%M:%S"), msg), flush=True)

def _bj_now():
    return datetime.datetime.utcnow() + datetime.timedelta(hours=8)

def latest_trade_date():
    """权威交易日：大盘接口 qt.gtimg.cn 的 sh000001 日期字段。失败返回 None。"""
    try:
        req = urllib.request.Request("https://qt.gtimg.cn/q=sh000001", headers={"User-Agent": "Mozilla/5.0"})
        txt = urllib.request.urlopen(req, timeout=10).read().decode("gbk", "ignore")
        d = txt.split("~")[30][:8]
        return d if len(d) == 8 and d.isdigit() else None
    except Exception as e:
        log("大盘接口取交易日失败：%s" % e)
        return None

def read_json(fn):
    try:
        return json.load(open(os.path.join(BASE, fn), encoding="utf-8"))
    except Exception:
        return None

def fear_days(fn="fear_data.js"):
    """读 fear_data.js 的 mf/zt meta.last。"""
    try:
        s = open(os.path.join(BASE, fn), encoding="utf-8").read()
        f = json.loads(s[s.index("=") + 1:].rstrip().rstrip(";"))
        return (f.get("mf", {}).get("meta", {}).get("last"),
                f.get("zt", {}).get("meta", {}).get("last"))
    except Exception:
        return (None, None)

def next_day_max():
    """读 next_day.js 里最大的日期 key（涨停日口径）。"""
    try:
        s = open(os.path.join(BASE, "next_day.js"), encoding="utf-8").read()
        ND = json.loads(s[s.index("=") + 1:].rstrip().rstrip(";"))
        mx = ""
        for m in ND.values():
            for d in m:
                if d > mx: mx = d
        return mx or None
    except Exception:
        return None

def run_script(name, timeout=900):
    """运行补抓脚本，返回 returncode；异常返回 -1。"""
    if DRY:
        log("→ [dry-run] 本应触发 %s" % name)
        return 0
    log("→ 触发 %s" % name)
    try:
        r = subprocess.run([PY, os.path.join(BASE, name)],
                           capture_output=True, text=True, timeout=timeout, cwd=BASE)
        tail = (r.stdout or r.stderr or "").strip().splitlines()
        log("  %s rc=%d | %s" % (name, r.returncode, tail[-1] if tail else "无输出"))
        return r.returncode
    except subprocess.TimeoutExpired:
        log("  %s 超时(%ds)" % (name, timeout)); return -1
    except Exception as e:
        log("  %s 异常：%s" % (name, e)); return -1

def write_diag(code, **kw):
    """复用 ci_daily 的状态写入，保证诊断码口径一致。"""
    if DRY:
        log("  [dry-run] 本应写诊断码 %s %s" % (code, kw))
        return
    try:
        import ci_daily as c
        c.write_status(code=code, **kw)
    except Exception as e:
        log("写诊断码失败：%s" % e)

def current_diag():
    """读 ci_daily 刚写入的诊断码，避免把它已写好的精确码(E03/E02等)覆盖成 E05。"""
    try:
        s = open(os.path.join(BASE, ".ci_status.js"), encoding="utf-8").read()
        obj = json.loads(s[s.index("=") + 1:].rstrip().rstrip(";"))
        return obj
    except Exception:
        return None

def main():
    bj = _bj_now()
    hm = bj.hour * 60 + bj.minute
    weekday = bj.weekday()
    is_session = weekday < 5 and ((9 * 60 + 30 <= hm <= 11 * 60 + 30) or (13 * 60 <= hm <= 15 * 60 + 10))
    is_after_close = hm >= 15 * 60 + 10

    TODAY = latest_trade_date()
    d = read_json("data.json") or {}
    fallback_today = str(d.get("today") or "")
    if not TODAY:
        TODAY = fallback_today
        log("用 data.json.today 兜底 TODAY=%s" % TODAY)
    if not TODAY:
        log("无法确定交易日，跳过自愈"); return 0
    log("TODAY=%s | 时段=%s | weekday=%d" % (TODAY, "盘中" if is_session else ("盘后" if is_after_close else "其他"), weekday))

    dates = sorted(str(x) for x in (d.get("dates") or []))
    main_latest = dates[-1] if dates else ""
    mf_last, zt_last = fear_days()
    nd_latest = next_day_max()
    log("现状：主数据=%s 情绪mf=%s/zt=%s 溢价=%s" % (main_latest, mf_last, zt_last, nd_latest))

    acted = []

    # ---- 盘中：只补盘中情绪分时 ----
    if is_session:
        if (mf_last or "") < TODAY:
            rc = run_script("build_intraday.py", timeout=300)
            acted.append("intraday(rc=%d)" % rc)
        else:
            log("盘中情绪分时已是 %s，跳过" % mf_last)
        write_diag("OK", state="selfheal", today=TODAY, step="intraday", acted=",".join(acted))
        log("盘中自愈完成：%s" % (acted or "无落后项"))
        return 0

    # ---- 盘后/其他：全量补齐 ----
    # 1) 主数据落后 → ci_daily.py（内部已含情绪+next_day 重建）
    if (main_latest or "") < TODAY:
        rc = run_script("ci_daily.py", timeout=1200)
        acted.append("main(rc=%d)" % rc)
        if rc != 0:
            # v260 修复：ci_daily 失败时已自己写了精确码（E03=主贴未发布等下一班、
            # E02=涨停池失败、E06=校验失败等）。若刚写入的是这些明确错误码，保留不覆盖，
            # 否则（没写码/仍是 running）才回退 E05。避免把"等主贴"误报成"重建崩溃"。
            cur = current_diag() or {}
            cur_code = cur.get("code")
            if cur_code and cur_code.startswith("E") and cur_code != "E05":
                log("保留 ci_daily 已写诊断码 %s（%s），不覆盖为 E05" % (cur_code, cur.get("code_desc", "")))
            else:
                write_diag("E05", state="selfheal", today=TODAY, step="main", reason="ci_daily rc=%d" % rc)
    else:
        log("主数据已是 %s，跳过" % main_latest)

    # 2) 情绪分时单独落后（主数据已今日但情绪没跟上）
    mf_last2, zt_last2 = fear_days()
    if (mf_last2 or "") < TODAY:
        rc = run_script("rebuild_today_allmarket.py", timeout=900)
        acted.append("fear(rc=%d)" % rc)
        if rc != 0:
            write_diag("E07", state="selfheal", today=TODAY, step="fear", reason="rebuild rc=%d" % rc)
    else:
        log("情绪分时已是 %s，跳过" % mf_last2)

    # 3) 溢价落后（next_day 涨停日口径应 >= 上一交易日）
    nd2 = next_day_max()
    # 允许 next_day 落后到 main_latest（涨停日口径），只有明显落后才补
    if (nd2 or "") < (main_latest or ""):
        rc = run_script("build_next_day.py", timeout=600)
        acted.append("nextday(rc=%d)" % rc)
        if rc != 0:
            write_diag("E07", state="selfheal", today=TODAY, step="nextday", reason="build_next_day rc=%d" % rc)
    else:
        log("溢价数据已到 %s，跳过" % nd2)

    if not acted:
        write_diag("OK", state="selfheal", today=TODAY, step="noop")
        log("自愈完成：所有数据已是最新，无需补齐")
    else:
        log("自愈完成：%s" % ",".join(acted))
    return 0

if __name__ == "__main__":
    sys.exit(main())
