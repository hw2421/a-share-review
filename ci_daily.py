# -*- coding: utf-8 -*-
"""GitHub Actions 云端每日抓取入口（v126）。

背景：沙箱会休眠，app.py 定时线程停摆导致连续多日数据不更新。GitHub Actions
在云端运行、不休眠，用 cron 定时调本脚本，实现真正无人值守的每日更新。

流程（全部复用现有抓取函数，保证口径与本地一致）：
  1) 抓当日涨停池：fetch_data.collect_range（v122 动态分页修复版）
  2) 抓湖南人题材：hunan_poll 的 tgb(OCR) / weibo 兜底，写 .theme_backfill.json
  3) 补当日K线：fill_today_kline.py <today>（腾讯实时接口，收盘即有 OHLC）
  4) 重建：build_merged.py（SKIP_KLINES=1，沿用已跟踪的 klines 分片）
  5) 校验：data.json 的 today == 今天 且题材非空
  6) 写 .ci_daily_status.json，供 workflow 判断是否 commit/push

本脚本不负责 push（由 workflow 用 GITHUB_TOKEN 统一 commit/push，避免与
pages_sync.py 的 .gh_token 依赖冲突）。
退出码：0=数据已成功更新到今日；1=抓取/重建未完成（可重试）。
"""
import datetime
import json
import os
import subprocess
import sys

BASE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, BASE)
STATUS_F = os.path.join(BASE, ".ci_daily_status.json")
STATUS_JS = os.path.join(BASE, ".ci_status.js")   # v256：前端可直接 script 加载的状态（避跨域）

# v256 错误码表：用户看到错误码→返回给我，即可秒级定位，无需再翻日志猜原因。
ERRCODE = {
    "E01": "非交易日/盘前跳过（正常）",
    "E02": "涨停池抓取失败",
    "E03": "湖南人复盘主贴未发布（题材来源缺失）",
    "E04": "题材表 OCR/解析失败",
    "E05": "数据重建崩溃（代码错误/脏数据）",
    "E06": "题材校验失败",
    "E07": "情绪分时重建失败",
    "E08": "推送失败",
    "OK":  "更新成功",
}


def log(msg):
    print("[ci %s] %s" % (datetime.datetime.now().strftime("%H:%M:%S"), msg), flush=True)


def write_status(code=None, **kw):
    st = {}
    if os.path.exists(STATUS_F):
        try:
            st = json.load(open(STATUS_F, encoding="utf-8"))
        except Exception:
            pass
    st.update(kw)
    st["ts"] = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    if code:
        st["code"] = code
        st["code_desc"] = ERRCODE.get(code, "")
        # 新一轮成功时清掉上一轮遗留的失败细节，避免诊断弹层显示误导信息
        if code == "OK":
            for k in ("reason", "detail", "step", "warn"):
                st.pop(k, None)
    with open(STATUS_F, "w", encoding="utf-8") as f:
        json.dump(st, f, ensure_ascii=False, indent=1)
    # 同步写前端可读的 js（只保留诊断必要字段，控制体积）
    slim = {k: st.get(k) for k in ("code", "code_desc", "state", "ok", "today",
                                    "themes", "ver", "ts", "step", "reason", "detail",
                                    "theme_src", "unified")}
    with open(STATUS_JS, "w", encoding="utf-8") as f:
        f.write("window.CI_STATUS=" + json.dumps(slim, ensure_ascii=False) + ";")


def write_state_err(step, msg, code="E05"):
    write_status(code=code, state="error", ok=False, step=step, reason=str(msg)[:200])


def main():
    # v127 修复：GitHub Actions runner 是 UTC 时区，datetime.now().hour 在
    # cron 10/12/14 点（= 北京 18/20/22 点）拿到的是 10/12/14，会被下面的
    # 「收盘前 <15:10」闸门全部误判跳过 —— 定时任务形同虚设。
    # 一律以 UTC 为基准 +8 换算北京时间，与运行环境时区无关（本地 GMT+8 也一致）。
    now = datetime.datetime.utcnow() + datetime.timedelta(hours=8)
    today = now.strftime("%Y%m%d")
    # 只在工作日跑；周末直接成功退出（无数据可抓）
    if now.weekday() >= 5:
        log("周末，跳过（today=%s）" % today)
        write_status(code="E01", ok=True, skipped="weekend", today=today)
        return 0
    # 收盘前不跑（盘中数据会被尾盘炸板污染），CI 定时设在 18:00 后，这里是双保险
    if now.hour * 60 + now.minute < 15 * 60 + 10:
        log("收盘前（%s），跳过" % now.strftime("%H:%M"))
        write_status(code="E01", ok=True, skipped="preclose", today=today)
        return 0

    write_status(state="running", today=today, ok=None)
    log("开始云端每日更新 today=%s" % today)

    # ---- 1) 抓当日涨停池 ----
    try:
        import fetch_data as fd
        start = (now - datetime.timedelta(days=6)).strftime("%Y%m%d")
        new = fd.collect_range(start)
        pc = fd.load_pool_cache()
        pc.update({d: v for d, v in (new or {}).items() if v})
        fd.save_pool_cache(pc)
        log("涨停池：%d 天，最新 %s，今日 %d 只"
            % (len(pc), max(pc) if pc else "-", len(pc.get(today) or [])))
    except Exception as e:
        log("涨停池抓取失败：%s" % e)
        write_state_err("pool", str(e), code="E02")
        return 1

    # ---- 2) 抓湖南人题材（tgb OCR / weibo 兜底）----
    # v289 全模块数据统一：湖南人主贴未发布时不再中断整条链，改用同花顺真实涨停池
    # 生成题材块（build_merged 内置 ztpool 兜底），让 4 个模块同日更新；主贴发布后
    # 下一班 CI 自动以 tgb 覆盖并重算全部派生模块，题材口径始终以湖南人复盘为准。
    fallback = False
    try:
        import hunan_poll as hp
        ok, src, n = hp.done_today(today)
        # 只有 tgb 主贴才算最终来源：weibo 是盘后兜底，主贴一旦发布仍要自动升级覆盖，
        # 避免「兜底先写入 → 后续每班跳过抓取 → 当日题材一直是兜底的精简版」。
        if ok and src == "tgb":
            log("今日题材已是湖南人主贴来源（tgb，%d 个），跳过抓取" % n)
        else:
            tp = hp.tgb_post_today(today)
            wp = hp.weibo_post_today(today)
            if not tp and not wp:
                if ok:
                    log("主贴尚未发布，沿用已有兜底来源（%s，%d 个）" % (src, n))
                else:
                    log("湖南人复盘主贴尚未发布，启用同花顺涨停池题材兜底，全模块继续同日更新")
                    write_status(code="E03", state="fallback", ok=True, today=today,
                                 reason="post_not_published_use_ztpool", theme_src="ztpool")
                    fallback = True
            pm = hp.pool_map_for(today) if tp else None
            cands = []
            if tp and pm:
                g = hp.fetch_tgb(tp, today, pm)
                if g:
                    cands.append(g)
                else:
                    log("淘股吧 OCR 未解析出题材表，尝试微博兜底")
            if wp:
                g = hp.fetch_weibo(wp, today)
                if g:
                    cands.append(g)
            got = max(cands, key=lambda g: (len(g["themes"]), g["via"] == "tgb")) if cands else None
            if not got:
                if ok:
                    log("本轮未解析出题材表，沿用已有兜底来源（%s，%d 个）" % (src, n))
                else:
                    log("两个源都未解析出题材，启用同花顺涨停池题材兜底，全模块继续同日更新")
                    write_status(code="E04", state="fallback", ok=True, today=today,
                                 reason="no_theme_table_use_ztpool", theme_src="ztpool")
                    fallback = True
            else:
                bf = hp.read_json(hp.BF, {})
                bf[today] = got
                hp.write_json(hp.BF, bf)
                log("题材抓取成功（via=%s）：%d 个题材 %s%s"
                    % (got["via"], len(got["themes"]),
                       [(t["name"], t.get("maxB")) for t in got["themes"]][:8],
                       "（覆盖原兜底来源）" if ok else ""))
    except Exception as e:
        log("题材抓取失败：%s" % e)
        write_state_err("theme", str(e), code="E04")
        return 1

    # ---- 3) 补当日K线（腾讯实时接口；Actions 无大缓存，fill 会建分片+缓存）----
    try:
        r = subprocess.run([sys.executable, os.path.join(BASE, "fill_today_kline.py"), today],
                           capture_output=True, text=True, timeout=600, cwd=BASE)
        out = (r.stdout or r.stderr or "").strip().splitlines()
        log("当日K线：%s" % (out[-1] if out else "无输出"))
    except Exception as e:
        log("当日K线补抓异常（不致命，继续重建）：%s" % e)

    # ---- 4) 重建（SKIP_KLINES=1，沿用已跟踪的 klines 分片）----
    try:
        env = dict(os.environ, SKIP_KLINES="1", SKIP_PUBLISH="1")
        r = subprocess.run([sys.executable, os.path.join(BASE, "build_merged.py")],
                           capture_output=True, text=True, timeout=1500, cwd=BASE, env=env)
        if r.returncode != 0:
            log("重建失败：%s" % (r.stderr or r.stdout or "")[-400:])
            write_state_err("build", (r.stderr or r.stdout or "")[-300:])
            return 1
        log("重建完成")
    except Exception as e:
        log("重建异常：%s" % e)
        write_state_err("build", str(e))
        return 1

    # ---- 5) 校验 ----
    try:
        d = json.load(open(os.path.join(BASE, "data.json"), encoding="utf-8"))
        got_today = str(d.get("today") or "")
        themes = len((d.get("themeDetail") or {}).get(today) or [])
        ver = ""
        if os.path.exists(os.path.join(BASE, "version.js")):
            ver = open(os.path.join(BASE, "version.js"), encoding="utf-8").read().strip()
        zt_today = len((d.get("dayZT") or {}).get(today) or {})
        log("校验：today=%s 题材=%d 涨停池=%d fallback=%s %s"
            % (got_today, themes, zt_today, fallback, ver))
        # 兜底日允许题材块为 0（当日确无达门槛题材），但涨停池必须有真实数据
        if got_today != today or (themes == 0 and not (fallback and zt_today > 0)):
            log("校验未通过（today 非今日或题材为空）")
            write_status(code="E06", state="verify_failed", ok=False, today=today,
                         got_today=got_today, themes=themes)
            return 1
        # v182：题材名安全校验（防止 电力→算力 类「模糊归并」错名复发）：
        # 逐日比对原始来源题材名与 themeDetail，缺名/多出疑名一律判失败。
        rv = subprocess.run([sys.executable, os.path.join(BASE, "validate_themes.py")],
                            capture_output=True, text=True, timeout=600, cwd=BASE)
        log("题材校验：%s" % ((rv.stdout or rv.stderr or "").strip().splitlines() or ["无输出"])[-1])
        if rv.returncode != 0:
            log("题材校验未通过：\n%s" % ((rv.stdout or "")[:800]))
            write_status(code="E06", state="verify_failed", ok=False, today=today,
                         step="theme_validate", detail=(rv.stdout or "")[:500])
            return 1
    except Exception as e:
        log("校验异常：%s" % e)
        write_state_err("verify", str(e), code="E06")
        return 1

    # ---- 6) v255 兜底：情绪分时随主数据一起重建 ----
    # 根因：daily-fear-update 与 intraday-fear-update 共用 fear-data concurrency 组，
    # intraday 全天每5分钟跑，把盘后情绪重建饿死（12-19~12-21 连续漏跑）。
    # 这里在主数据校验通过后顺带重建当日情绪分时，二者同一 commit 推送，
    # 保证「主数据更新成功 == 情绪分时也更新」，不再单押会被漏跑的独立工作流。
    try:
        rf = subprocess.run([sys.executable, os.path.join(BASE, "rebuild_today_allmarket.py")],
                            capture_output=True, text=True, timeout=900, cwd=BASE)
        rlast = (rf.stdout or rf.stderr or "").strip().splitlines()
        log("情绪分时重建(rc=%d)：%s" % (rf.returncode, rlast[-1] if rlast else "无输出"))
        # 次日开盘/收盘涨幅也一起补（next_day.js）
        rn = subprocess.run([sys.executable, os.path.join(BASE, "build_next_day.py")],
                            capture_output=True, text=True, timeout=600, cwd=BASE)
        nlast = (rn.stdout or rn.stderr or "").strip().splitlines()
        log("次日涨跌幅(rc=%d)：%s" % (rn.returncode, nlast[-1] if nlast else "无输出"))
        if rf.returncode != 0 or rn.returncode != 0:
            # E07 记为告警：主数据仍成功提交，但情绪分时这块有问题，用户可见
            write_status(code="E07", warn=True,
                         reason=("情绪rc=%d/次日rc=%d" % (rf.returncode, rn.returncode))[:200])
    except Exception as e:
        # 情绪重建失败不阻断主数据提交（主数据才是核心），仅记录 E07
        log("情绪分时重建异常（不阻断主数据）：%s" % e)
        write_status(code="E07", warn=True, reason=str(e)[:200])

    write_status(code="OK", state="done", ok=True, today=today, themes=themes, ver=ver,
                 theme_src=("ztpool" if fallback else "hunan"), needs_push=True)
    log("云端更新成功：%s，%d 题材，题材来源=%s，%s —— 待 workflow 统一提交推送"
        % (today, themes, "ztpool兜底" if fallback else "湖南人复盘", ver))
    return 0


if __name__ == "__main__":
    sys.exit(main())
