#!/usr/bin/env python3
"""Export images from files/web.xlsx and the business license into src/assets."""

from __future__ import annotations

import shutil
import zipfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
XLSX = ROOT / "files" / "web.xlsx"
LICENSE = ROOT / "files" / "营业执照.jpg"
OUT = ROOT / "src" / "assets"
TMP = ROOT / ".tmp-xlsx-media"

GROUPS = {
    "locations/guangzhou": range(1, 11),
    "locations/hongkong": range(11, 21),
    "locations/indonesia": range(21, 31),
    "news/belt-road": range(31, 36),
    "news/ftz": range(36, 41),
    "news/ppe": range(41, 47),
    "news/sourcing": range(47, 52),
    "news/ecommerce": range(52, 57),
}


def save_variants(im: Image.Image, dest_base: Path, max_width: int = 1600) -> None:
    dest_base.parent.mkdir(parents=True, exist_ok=True)
    rgb = im.convert("RGB")
    if rgb.width > max_width:
        ratio = max_width / rgb.width
        rgb = rgb.resize((max_width, int(rgb.height * ratio)), Image.Resampling.LANCZOS)
    rgb.save(dest_base.with_suffix(".jpg"), quality=82, optimize=True)
    rgb.save(dest_base.with_suffix(".webp"), quality=78, method=6)
    thumb = rgb.copy()
    thumb.thumbnail((720, 480), Image.Resampling.LANCZOS)
    thumb.save(dest_base.with_name(dest_base.name + "-thumb").with_suffix(".webp"), quality=74, method=6)


def main() -> None:
    if TMP.exists():
        shutil.rmtree(TMP)
    TMP.mkdir(parents=True)
    with zipfile.ZipFile(XLSX) as zf:
        zf.extractall(TMP)

    media = TMP / "xl" / "media"
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir(parents=True)

    for folder, indexes in GROUPS.items():
        for i, idx in enumerate(indexes, start=1):
            src = media / f"image{idx}.bmp"
            im = Image.open(src)
            save_variants(im, OUT / folder / f"{i:02d}")

    # Crop the three service cards from the composite screenshot image64.
    sheet = Image.open(media / "image64.bmp").convert("RGB")
    w, h = sheet.size
    top = int(h * 0.18)
    bottom = int(h * 0.82)
    thirds = [
        ("fcl", 0, w // 3),
        ("customs", w // 3, (2 * w) // 3),
        ("warehouse", (2 * w) // 3, w),
    ]
    for name, left, right in thirds:
        crop = sheet.crop((left + 8, top, right - 8, bottom))
        save_variants(crop, OUT / "services" / name, max_width=900)

    generated_heroes = {
        "hero-ocean": ROOT / "files" / "banners" / "hero-ocean.jpg",
        "hero-port": ROOT / "files" / "banners" / "hero-port.jpg",
        "hero-guangzhou": ROOT / "files" / "banners" / "hero-guangzhou.jpg",
        "hero-jakarta": ROOT / "files" / "banners" / "candidates" / "jakarta-6340908.jpg",
    }
    hero_src = [
        ("hero-ocean", media / "image41.bmp"),
        ("hero-port", media / "image37.bmp"),
        ("hero-guangzhou", media / "image1.bmp"),
        ("hero-jakarta", media / "image21.bmp"),
    ]
    for name, src in hero_src:
        generated = generated_heroes.get(name)
        save_variants(Image.open(generated if generated and generated.exists() else src), OUT / "hero" / name, max_width=1920)

    design_photos = {
        "warehouse": ROOT / "files" / "banners" / "candidates" / "warehouse-4487383.jpg",
        "containers": ROOT / "files" / "banners" / "candidates" / "containers-29690177.jpg",
        "ship": ROOT / "files" / "banners" / "candidates" / "ship-27402391.jpg",
        "air": ROOT / "files" / "banners" / "candidates" / "air-27490332.jpg",
        "hk-night": ROOT / "files" / "banners" / "candidates" / "hk-night-35886110.jpg",
        "cargo-plane": ROOT / "files" / "banners" / "candidates" / "cargo-plane-41411380.jpg",
    }
    for name, src in design_photos.items():
        if src.exists():
            save_variants(Image.open(src), OUT / "media" / name, max_width=1920)

    license_im = Image.open(LICENSE)
    save_variants(license_im, OUT / "license" / "business-license", max_width=1600)
    shutil.copy2(LICENSE, OUT / "license" / "business-license-original.jpg")

    cover = Image.open(OUT / "hero" / "hero-ocean.jpg")
    cover.thumbnail((1200, 630), Image.Resampling.LANCZOS)
    canvas = Image.new("RGB", (1200, 630), (8, 28, 58))
    x = (1200 - cover.width) // 2
    y = (630 - cover.height) // 2
    canvas.paste(cover, (x, y))
    canvas.save(OUT / "og-cover.jpg", quality=84, optimize=True)

    shutil.rmtree(TMP)
    print(f"assets written to {OUT}")


if __name__ == "__main__":
    main()
