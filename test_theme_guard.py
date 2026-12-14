# -*- coding: utf-8 -*-
"""v182 题材名归并回归测试（防「电力→算力」事故复发）：
  1) 编辑距离≤1 的两个真实题材绝不能被合并（电力/算力、军工/化工、基建/福建…）
  2) 仅允许确定性后缀裁剪（XX概念/XX产业链 -> XX，且基名已存在）
  3) theme_alias.ALIAS 白名单里不允许出现「两个两字题材互指」的错误映射
用法：python3 test_theme_guard.py  （退出码 0=通过）
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fetch_data as fd
import theme_alias

# 1) 编辑距离≤1 的真实题材对：任何一对都不能被合并
PAIRS = [("电力", "算力"), ("军工", "化工"), ("基建", "福建"), ("医美", "医药"),
         ("核电", "风电"), ("储能", "氢能"), ("光刻机", "光刻胶"), ("家电", "风电"),
         ("三胎", "二胎"), ("水产", "地产"), ("化债", "化工"), ("6G", "5G")]
matrix = {}
for i, (a, b) in enumerate(PAIRS):
    matrix.setdefault(a, {"2026010%d" % (i % 9): {"count": 5, "maxB": 2, "amount": 1}})
    matrix.setdefault(b, {"2026010%d" % (i % 9): {"count": 3, "maxB": 1, "amount": 1}})
merged = fd.merge_theme_names(matrix)
for a, b in PAIRS:
    assert a in merged and b in merged, "错误合并: %s/%s -> %s" % (a, b, sorted(merged))

# 2) 后缀裁剪仍生效
m2 = fd.merge_theme_names({
    "机器人": {"20260101": {"count": 9, "maxB": 5, "amount": 9}},
    "机器人概念": {"20260101": {"count": 4, "maxB": 2, "amount": 2}},
    "半导体": {"20260101": {"count": 8, "maxB": 3, "amount": 8}},
    "半导体产业链": {"20260101": {"count": 2, "maxB": 1, "amount": 1}},
    "光通信": {"20260101": {"count": 6, "maxB": 2, "amount": 6}},
})
assert sorted(m2) == ["光通信", "半导体", "机器人"], sorted(m2)
assert m2["机器人"]["20260101"]["count"] == 9   # 同日取家数更大者

# 3) ALIAS 白名单：两字→两字映射只允许人工审核过的同义写法（绿电=电力），
#    其他一律禁止（如 电力→算力 这种会把独立题材吞掉的映射）
OK_SYN = {("绿电", "电力")}
for _k, _v in theme_alias.ALIAS.items():
    if len(_k) == 2 and len(_v) == 2 and _k != _v and (_k, _v) not in OK_SYN:
        raise AssertionError("高危别名映射（需人工审核后加入 OK_SYN）：%s -> %s" % (_k, _v))

print("题材归并回归测试通过：%d 对真实题材未被误并，后缀裁剪正常，别名表无高危映射" % len(PAIRS))
