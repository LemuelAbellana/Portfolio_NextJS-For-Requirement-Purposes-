"""Convert public/assets/images JPG/PNG to WebP and update references in src/.

PNG -> lossless WebP (pixel-identical). JPG -> WebP q90 (visually identical; lossless
WebP of a JPG is usually larger). A file is only replaced when the WebP is smaller.
Run from the repo root:  python scripts/to-webp.py
"""
import re
from pathlib import Path

from PIL import Image, ImageOps

IMAGES = Path("public/assets/images")
SRC = Path("src")
CODE_EXT = {".js", ".jsx", ".ts", ".tsx", ".css", ".mjs"}

converted = {}  # old basename -> new basename
saved = 0
for f in sorted(IMAGES.rglob("*")):
    ext = f.suffix.lower()
    if ext not in {".jpg", ".jpeg", ".png"}:
        continue
    out = f.with_suffix(".webp")
    assert not out.exists(), f"{out} already exists"
    assert f.name not in converted, f"duplicate basename {f.name}"
    with Image.open(f) as im:
        icc = im.info.get("icc_profile")
        im = ImageOps.exif_transpose(im)  # browsers honor JPG EXIF rotation; WebP drops it
        opts = {"lossless": True} if ext == ".png" else {"quality": 90}
        im.save(out, "WEBP", method=6, icc_profile=icc, **opts)
    old, new = f.stat().st_size, out.stat().st_size
    if new >= old:
        out.unlink()
        print(f"keep  {f}  (webp not smaller)")
        continue
    f.unlink()
    converted[f.name] = out.name
    saved += old - new
    print(f"webp  {f}  {old // 1024}KB -> {new // 1024}KB")

if converted:
    pattern = re.compile(r"(?<![\w.-])(" + "|".join(map(re.escape, converted)) + r")(?![\w.])")
    for f in SRC.rglob("*"):
        if f.suffix in CODE_EXT:
            with open(f, encoding="utf-8", newline="") as fh:  # newline="": keep line endings as-is
                text = fh.read()
            new_text = pattern.sub(lambda m: converted[m.group(1)], text)
            if new_text != text:
                with open(f, "w", encoding="utf-8", newline="") as fh:
                    fh.write(new_text)
                print(f"refs  {f}")

print(f"\n{len(converted)} converted, {saved / 1024 / 1024:.1f} MB saved")
