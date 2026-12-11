# -*- coding: utf-8 -*-
"""统一写 data.json / data.js（所有会落盘主包的脚本都应调用本模块）。

线上静态托管是 python http.server，不做 gzip：全期主包若无压缩会原样传输十几 MB，
手机端首屏很慢。因此 data.js 自包含 pako inflate + zlib 压缩串，浏览器同步解压出
window.REVIEW（约 200ms），体积约为明文的 1/4；明文格式仍可正常读取，只是失去压缩。

回退：设置环境变量 NOCOMPRESS=1，或项目缺少 .pako_inflate.min.js 时，
自动退化为明文 window.REVIEW=...，功能完全等价，便于调试。
"""
import base64
import hashlib
import json
import os
import re
import zlib

PAKO = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                    ".pako_inflate.min.js")

# v140：前端从不读取的历史死字段（全量扫描 .xxx / ['xxx'] 引用均为 0）。
# 仅存 data.json 存档备查，塞进首屏 data.js 白增 6MB+，慢网下卡成「一直转圈」。
# 在 write_data 层统一剔除，覆盖 build_merged 直接传字符串等所有重建路径。
DEAD_FIELDS = ("decision", "spaceSeries", "boardEarn")


def _atomic_write(path, text):
    """先写临时文件再原子替换：构建期间页面请求不会读到半截 data.js。"""
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        f.write(text)
    os.replace(tmp, path)


def _write_meta(js_text, out_dir, ver):
    """给服务端 /api/status 用的轻量元信息（不用读 15MB 的 data.json）。"""
    latest, updated = "", ""
    try:
        obj = json.loads(js_text)
        ds = obj.get("dates") or []
        latest = ds[-1] if ds else ""
        updated = obj.get("updated") or ""
    except Exception:
        pass
    _atomic_write(os.path.join(out_dir, ".site_meta.json"),
                  json.dumps({"ver": ver, "latest": latest, "updated": updated},
                             ensure_ascii=False))


def _calc_ver(js_text):
    """v149：统一计算数据指纹（md5 of 归一化 JSON，排除纯时间戳字段）。

    抽出独立函数，供 write_data 在「打包 data.js 之前」就算出指纹并写入
    data.js 自校验头（window.__DATA_FP）。排除 updated / klinesAt 这类时间戳，
    只有真实数据变化才换指纹。sort_keys=True 归一 key 顺序，跨次构建稳定。
    """
    try:
        obj = json.loads(js_text)
        src = json.dumps({k: v for k, v in obj.items()
                          if k not in ("updated", "klinesAt")},
                         ensure_ascii=False, separators=(",", ":"),
                         sort_keys=True)
    except Exception:
        src = js_text
    return hashlib.md5(src.encode("utf-8")).hexdigest()[:12]


def _write_version(js_text, out_dir, ver):
    """v30：写 version.js 数据指纹，供页面「刷新」回源比对。
    v149：指纹由 _calc_ver 提前算好传入，保证与 data.js 内的 __DATA_FP 一致。
    放在 write_data 里统一处理，保证 build_merged / refresh_klines / 告警改写
    等所有会重写 data.js 的路径都不会出现「数据变了但指纹没变」。
    """
    _atomic_write(os.path.join(out_dir, "version.js"),
                  'window.DATA_VER="' + ver + '";')
    _write_meta(js_text, out_dir, ver)
    return ver


def write_data(js_text, out_dir):
    """js_text 为已序列化的紧凑 JSON 字符串；同时写 data.json / data.js / version.js。

    v140：打包前统一剔除前端从不读取的死字段（decision/spaceSeries/boardEarn，
    共 6MB+ 明文）。放在这一层是因为 build_merged.py 直接调 write_data 传字符串、
    绕过 write_obj——只有这里能覆盖所有重建路径。云端 CI 每次重建都会自动瘦身，
    不再依赖人工手动重打包（此前每被 CI 覆盖一次就重新膨胀到 7.3MB → 慢网卡死）。
    """
    try:
        _obj = json.loads(js_text)
        if isinstance(_obj, dict) and any(k in _obj for k in DEAD_FIELDS):
            _obj = {k: v for k, v in _obj.items() if k not in DEAD_FIELDS}
            js_text = json.dumps(_obj, ensure_ascii=False, separators=(",", ":"))
    except Exception:
        pass  # 解析失败则原样写入，不影响原有容错
    _atomic_write(os.path.join(out_dir, "data.json"), js_text)
    path = os.path.join(out_dir, "data.js")
    raw_n = len(js_text.encode("utf-8"))
    # v149：打包前先算指纹（与 version.js 同源），供 data.js 自校验头使用
    ver = _calc_ver(js_text)
    if os.environ.get("NOCOMPRESS") or not os.path.exists(PAKO):
        _atomic_write(path, "window.__DATA_FP=" + json.dumps(ver) +
                      ";window.REVIEW=" + js_text + ";")
        ver = _write_version(js_text, out_dir, ver)
        return "明文 %.2f MB（未压缩） ver=%s" % (os.path.getsize(path) / 1048576, ver)
    pack = base64.b64encode(zlib.compress(js_text.encode("utf-8"), 9)).decode("ascii")
    # UMD 尾部带 sourceMappingURL 注释，会让浏览器去请求不存在的 .map，去掉
    umd = re.sub(r"//[#@]\s*sourceMappingURL=.*$", "",
                 open(PAKO, encoding="utf-8").read(), flags=re.M)
    # v149：data.js 自带指纹 __DATA_FP。inflate 后若与 version.js 的 DATA_VER
    # 不符，说明这是旧 CDN 镜像缓存的过期包（gcore / b-cdn 无法 purge），
    # 直接作废不写入 window.REVIEW，避免旧数据抢先渲染。DATA_VER 尚未就绪时
    # 先落地（正常加载顺序下 version.js 31 字节必先于 6MB 的 data.js 到达）。
    boot = (
        ";(function(){try{"
        "window.__DATA_FP=" + json.dumps(ver) + ";"
        "var P=" + json.dumps(pack) + ";"
        "var bin=atob(P),u=new Uint8Array(bin.length);"
        "for(var i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);"
        "var D=JSON.parse(new TextDecoder().decode(pako.inflate(u)));"
        "if(!window.DATA_VER||window.__DATA_FP===window.DATA_VER){window.REVIEW=D;}"
        "}catch(e){document.title='DATAJS_ERR:'+e.message;throw e}})();"
    )
    _atomic_write(path, umd + boot)
    ver = _write_version(js_text, out_dir, ver)
    return "zlib 压缩 %.2f MB -> %.2f MB ver=%s" % (raw_n / 1048576,
                                                    os.path.getsize(path) / 1048576,
                                                    ver)


def write_obj(obj, out_dir):
    """给只持有 dict 的维护脚本用：紧凑序列化后交给 write_data。

    死字段由 write_data 统一剔除（覆盖所有调用路径），此处不再重复处理。
    """
    return write_data(json.dumps(obj, ensure_ascii=False,
                                 separators=(",", ":")), out_dir)
