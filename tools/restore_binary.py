#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""从 archive 中的原始文本与 base64 二进制还原完整英文站点。"""
import argparse, base64, hashlib, json, pathlib, shutil, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent

def main():
    parser = argparse.ArgumentParser(description="还原归档的 Advent Incremental 原始站点")
    parser.add_argument("--out", default=str(ROOT / "archive" / "restored"), help="输出目录")
    args = parser.parse_args()
    out = pathlib.Path(args.out).resolve()
    inventory = json.loads((ROOT / "archive" / "inventory.json").read_text(encoding="utf-8"))
    restored = 0
    for item in inventory["resources"]:
        rel = pathlib.PurePosixPath(item["path"])
        if rel.is_absolute() or ".." in rel.parts:
            raise ValueError("非法资源路径: " + item["path"])
        source = ROOT / item["archive"]
        if item["transferEncoding"] == "base64":
            data = base64.b64decode(source.read_bytes())
        else:
            data = source.read_bytes()
        digest = hashlib.sha256(data).hexdigest()
        if digest != item["sha256"]:
            raise ValueError("SHA-256 校验失败: " + item["path"])
        dest = out.joinpath(*rel.parts)
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(data)
        restored += 1
    print(f"已还原并校验 {restored} 个资源到: {out}")
    print("运行: python -m http.server 8766 --directory \"" + str(out) + "\"")

if __name__ == "__main__":
    main()
