# -*- coding: utf-8 -*-
"""统一加载 .excel_cache.json（优先压缩分片 .excel_cache.json.z，兜底明文，缺失返回空结构）。

背景：26MB 明文缓存已从仓库移除以恢复 Pages 构建，CI 云端检出时不存在该文件；
build_merged.py / validate_themes.py 都强依赖其中的历史涨停池与题材OCR，
故将缓存 zlib 压缩为 2.7MB 的 .excel_cache.json.z 随仓库分发，避免 E05 重建崩溃。
"""
import json
import os
import zlib

OUT = os.path.dirname(os.path.abspath(__file__))


def load(default=None):
    z = os.path.join(OUT, ".excel_cache.json.z")
    if os.path.exists(z):
        with open(z, "rb") as f:
            return json.loads(zlib.decompress(f.read()).decode("utf-8"))
    p = os.path.join(OUT, ".excel_cache.json")
    if os.path.exists(p):
        with open(p, encoding="utf-8") as f:
            return json.load(f)
    return {} if default is None else default
