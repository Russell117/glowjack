#!/usr/bin/env python3
"""Chroma-key, slice and resize Glowjack art into game-ready PNGs."""
from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

RAW = Path("/workspace/cybercity/assets/raw")
OUT = Path("/workspace/cybercity/assets/processed")
UI = Path("/workspace/cybercity/ui/public/assets")
OUT.mkdir(parents=True, exist_ok=True)
UI.mkdir(parents=True, exist_ok=True)


def key_green(im: Image.Image, feather: int = 2) -> Image.Image:
    im = im.convert("RGBA")
    a = np.array(im)
    r, g, b = a[:, :, 0].astype(np.int16), a[:, :, 1].astype(np.int16), a[:, :, 2].astype(np.int16)
    # JPG-tolerant chroma key: strong green vs red/blue
    green = (g > 80) & (g > r + 35) & (g > b + 35) & (g > (r + b) * 0.55)
    # also catch near-pure #00FF00 variants
    green |= (g > 140) & (r < 90) & (b < 90)
    alpha = np.where(green, 0, 255).astype(np.uint8)
    if feather:
        mask = Image.fromarray(alpha, "L")
        mask = mask.filter(ImageFilter.MaxFilter(3))  # keep sprite body
        # actually erode green (dilate sprite) then blur
        mask = Image.fromarray((~green).astype(np.uint8) * 255, "L")
        mask = mask.filter(ImageFilter.MaxFilter(3))
        mask = mask.filter(ImageFilter.GaussianBlur(radius=feather))
        alpha = np.array(mask)
    a[:, :, 3] = alpha
    # despill: pull green fringes toward magenta/cyan-neutral
    edge = (alpha > 20) & (alpha < 240)
    if edge.any():
        spill = np.clip(g - np.maximum(r, b), 0, 255)
        a[:, :, 1] = np.where(edge, np.clip(g - spill * 0.65, 0, 255).astype(np.uint8), a[:, :, 1])
    return Image.fromarray(a, "RGBA")


def tight_crop(im: Image.Image, pad: int = 4) -> Image.Image:
    a = np.array(im)
    ys, xs = np.where(a[:, :, 3] > 16)
    if len(xs) == 0:
        return im
    x0, x1 = max(0, xs.min() - pad), min(im.width, xs.max() + 1 + pad)
    y0, y1 = max(0, ys.min() - pad), min(im.height, ys.max() + 1 + pad)
    return im.crop((x0, y0, x1, y1))


def components(im: Image.Image, min_area: int = 400) -> list[Image.Image]:
    """Return tight-cropped connected components, left-to-right, then top-to-bottom."""
    a = np.array(im)
    vis = a[:, :, 3] > 20
    h, w = vis.shape
    seen = np.zeros_like(vis, dtype=bool)
    boxes = []
    # coarse scan
    step = 2
    for y in range(0, h, step):
        for x in range(0, w, step):
            if not vis[y, x] or seen[y, x]:
                continue
            stack = [(x, y)]
            seen[y, x] = True
            minx = maxx = x
            miny = maxy = y
            count = 0
            while stack:
                cx, cy = stack.pop()
                count += 1
                if cx < minx: minx = cx
                if cx > maxx: maxx = cx
                if cy < miny: miny = cy
                if cy > maxy: maxy = cy
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (2, 0), (-2, 0), (0, 2), (0, -2)):
                    nx, ny = cx + dx, cy + dy
                    if 0 <= nx < w and 0 <= ny < h and vis[ny, nx] and not seen[ny, nx]:
                        seen[ny, nx] = True
                        stack.append((nx, ny))
            if count >= min_area:
                boxes.append((minx, miny, maxx + 1, maxy + 1, count))
    # merge overlapping boxes (grid cells sometimes split)
    boxes.sort(key=lambda b: (b[1] // max(1, h // 3), b[0]))
    merged = []
    for b in boxes:
        placed = False
        for i, m in enumerate(merged):
            # overlap or very close
            if not (b[2] < m[0] - 8 or b[0] > m[2] + 8 or b[3] < m[1] - 8 or b[1] > m[3] + 8):
                merged[i] = (min(m[0], b[0]), min(m[1], b[1]), max(m[2], b[2]), max(m[3], b[3]), m[4] + b[4])
                placed = True
                break
        if not placed:
            merged.append(b)
    merged.sort(key=lambda b: ((b[1] + b[3]) / 2 // max(1, h // 3), b[0]))
    out = []
    for x0, y0, x1, y1, _ in merged:
        crop = im.crop((max(0, x0 - 4), max(0, y0 - 4), min(w, x1 + 4), min(h, y1 + 4)))
        out.append(tight_crop(crop, 2))
    return out


def save(im: Image.Image, name: str, also_ui=True):
    p = OUT / name
    im.save(p, "PNG", optimize=True)
    if also_ui:
        im.save(UI / name, "PNG", optimize=True)
    print(f"  {name} {im.size} {p.stat().st_size//1024}KB")


def bg(name: str, src: str, size=(1280, 720)):
    im = Image.open(RAW / src).convert("RGB")
    im = im.resize(size, Image.Resampling.LANCZOS)
    save(im, name)


def main():
    print("backgrounds...")
    bg("title.png", "glowjack-title.jpg")
    bg("city.png", "glowjack-city.jpg")
    bg("bar.png", "glowjack-bar.jpg")
    bg("alley.png", "glowjack-alley.jpg")
    bg("backroom.png", "glowjack-backroom.jpg")

    print("icon...")
    icon = Image.open(RAW / "glowjack-icon.jpg").convert("RGBA")
    icon = icon.resize((512, 512), Image.Resampling.LANCZOS)
    save(icon, "icon.png")
    icon.resize((256, 256), Image.Resampling.LANCZOS).save(UI / "icon-256.png", "PNG")

    print("duck...")
    duck = tight_crop(key_green(Image.open(RAW / "glowjack-duck.jpg"), feather=2))
    # scale to useful sprite height
    h = 160
    w = int(duck.width * h / duck.height)
    duck = duck.resize((w, h), Image.Resampling.LANCZOS)
    save(duck, "duck.png")

    print("avatars...")
    sheet = key_green(Image.open(RAW / "glowjack-avatars.jpg"), feather=2)
    save(sheet, "avatars-sheet.png")
    avs = components(sheet, min_area=800)
    print(f"  found {len(avs)} avatar components")
    names = ["avatar-0.png", "avatar-1.png", "avatar-2.png", "avatar-3.png"]
    # if not 4, fall back to 2x2 grid split
    if len(avs) != 4:
        print("  fallback 2x2 grid")
        avs = []
        w, h = sheet.size
        for row in range(2):
            for col in range(2):
                cell = sheet.crop((col * w // 2, row * h // 2, (col + 1) * w // 2, (row + 1) * h // 2))
                avs.append(tight_crop(cell, 2))
    for i, im in enumerate(avs[:4]):
        h = 220
        w = max(1, int(im.width * h / max(1, im.height)))
        save(im.resize((w, h), Image.Resampling.LANCZOS), names[i])

    print("npcs...")
    sheet = key_green(Image.open(RAW / "glowjack-npcs.jpg"), feather=2)
    save(sheet, "npcs-sheet.png")
    npcs = components(sheet, min_area=800)
    print(f"  found {len(npcs)} npc components")
    npc_names = ["npc-pix.png", "npc-linka.png", "npc-hex.png", "npc-valve.png", "npc-reed.png"]
    if len(npcs) != 5:
        print("  fallback 5-column split")
        npcs = []
        w, h = sheet.size
        for col in range(5):
            cell = sheet.crop((col * w // 5, 0, (col + 1) * w // 5, h))
            npcs.append(tight_crop(cell, 2))
    for i, im in enumerate(npcs[:5]):
        h = 240
        w = max(1, int(im.width * h / max(1, im.height)))
        save(im.resize((w, h), Image.Resampling.LANCZOS), npc_names[i])

    print("items + drone...")
    sheet = key_green(Image.open(RAW / "glowjack-items.jpg"), feather=1)
    save(sheet, "items-sheet.png")
    items = components(sheet, min_area=250)
    print(f"  found {len(items)} item components")
    item_names = [
        "drone.png",
        "drink-ion.png",
        "drink-neon.png",
        "drink-static.png",
        "scrap.png",
        "implant.png",
        "key-alpha.png",
        "key-beta.png",
        "key-gamma.png",
        "visor.png",
        "baton.png",
        "badge.png",
        "hf-tokens.png",
    ]
    if len(items) < 8:
        print("  WARNING: fewer items than expected, dumping numbered")
        for i, im in enumerate(items):
            h = 96
            w = max(1, int(im.width * h / max(1, im.height)))
            save(im.resize((w, h), Image.Resampling.LANCZOS), f"item-{i}.png")
    else:
        # If we got 13 or the HF coins split, try to map by reading positions.
        # components are sorted top-to-bottom band, then left-to-right.
        for i, im in enumerate(items):
            name = item_names[i] if i < len(item_names) else f"item-{i}.png"
            h = 110 if name == "drone.png" else 96
            w = max(1, int(im.width * h / max(1, im.height)))
            save(im.resize((w, h), Image.Resampling.LANCZOS), name)

    print("done.")


if __name__ == "__main__":
    main()
