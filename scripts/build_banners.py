#!/usr/bin/env python3
"""Build 1920x1080 homepage banners from licensed source photos."""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageEnhance, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
CANDIDATES = ROOT / "files" / "banners" / "candidates"
OUT_SRC = ROOT / "files" / "banners"
HERO = ROOT / "src" / "assets" / "hero"
ASSETS = ROOT / "src" / "assets"

W, H = 1920, 1080


def cover_crop(im: Image.Image, width: int, height: int, focus=(0.5, 0.5)) -> Image.Image:
    rgb = im.convert("RGB")
    src_ratio = rgb.width / rgb.height
    dst_ratio = width / height
    if src_ratio > dst_ratio:
        new_w = int(rgb.height * dst_ratio)
        left = int((rgb.width - new_w) * focus[0])
        left = max(0, min(left, rgb.width - new_w))
        rgb = rgb.crop((left, 0, left + new_w, rgb.height))
    else:
        new_h = int(rgb.width / dst_ratio)
        top = int((rgb.height - new_h) * focus[1])
        top = max(0, min(top, rgb.height - new_h))
        rgb = rgb.crop((0, top, rgb.width, top + new_h))
    return rgb.resize((width, height), Image.Resampling.LANCZOS)


def finish(im: Image.Image) -> Image.Image:
    sharp = im.filter(ImageFilter.UnsharpMask(radius=1.2, percent=80, threshold=2))
    return ImageEnhance.Contrast(sharp).enhance(1.06)


def save_variants(im: Image.Image, dest_base: Path) -> None:
    dest_base.parent.mkdir(parents=True, exist_ok=True)
    rgb = im.convert("RGB")
    rgb.save(dest_base.with_suffix(".jpg"), quality=88, optimize=True)
    rgb.save(dest_base.with_suffix(".webp"), quality=82, method=6)
    thumb = rgb.copy()
    thumb.thumbnail((720, 480), Image.Resampling.LANCZOS)
    thumb.save(dest_base.with_name(dest_base.name + "-thumb").with_suffix(".webp"), quality=76, method=6)


def triptych() -> Image.Image:
    panels = [
        (CANDIDATES / "gz-night-14230236.jpg", (0.32, 0.45)),
        (CANDIDATES / "hk-night-35886110.jpg", (0.52, 0.42)),
        (CANDIDATES / "jakarta-6340908.jpg", (0.55, 0.28)),
    ]
    canvas = Image.new("RGB", (W, H), (6, 24, 44))
    panel_w = W // 3
    gap = 6
    for i, (path, focus) in enumerate(panels):
        panel = cover_crop(Image.open(path), panel_w - gap, H, focus)
        canvas.paste(panel, (i * panel_w + gap // 2, 0))
    return canvas


def main() -> None:
    banners = {
        "hero-ocean": finish(cover_crop(Image.open(CANDIDATES / "cargo-plane-41411380.jpg"), W, H, (0.48, 0.55))),
        "hero-port": finish(cover_crop(Image.open(CANDIDATES / "port-14020705.jpg"), W, H, (0.50, 0.58))),
        "hero-guangzhou": finish(cover_crop(Image.open(CANDIDATES / "gz-night-14230236.jpg"), W, H, (0.42, 0.48))),
    }
    OUT_SRC.mkdir(parents=True, exist_ok=True)
    for name, image in banners.items():
        image.save(OUT_SRC / f"{name}.jpg", quality=90, optimize=True)
        save_variants(image, HERO / name)

    cover = banners["hero-ocean"].copy()
    cover.thumbnail((1200, 630), Image.Resampling.LANCZOS)
    canvas = Image.new("RGB", (1200, 630), (8, 28, 58))
    x = (1200 - cover.width) // 2
    y = (630 - cover.height) // 2
    canvas.paste(cover, (x, y))
    canvas.save(ASSETS / "og-cover.jpg", quality=86, optimize=True)
    print("banners written", W, H)


if __name__ == "__main__":
    main()
