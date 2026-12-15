#!/usr/bin/env python3
"""
Generate 5 Patchouli image pages (200x200px PNG) requested by @quests (#13):
  - vaelith_vowels.png
  - vaelith_consonants_1.png
  - vaelith_consonants_2.png
  - seven_gods_seal.png
  - goetia_matrix.png
Outputs to: R/pack/kubejs/assets/abyssal/textures/gui/patchouli/*.png
"""

import math
import pathlib
from PIL import Image, ImageDraw, ImageFont
from gen_font import draw_glyph

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / "pack" / "kubejs" / "assets" / "abyssal" / "textures" / "gui" / "patchouli"

SIZE = 200
BG = (18, 21, 28, 240)
PANEL = (26, 30, 40, 255)
BORDER_OUTER = (130, 100, 46, 255)
BORDER_INNER = (36, 128, 124, 255)
TEAL = (78, 224, 204, 255)
TEAL_DIM = (28, 118, 114, 200)
BONE = (224, 214, 192, 255)
BRASS = (196, 154, 72, 255)
CRIMSON = (168, 38, 48, 255)

RUNE_NAMES = {
    "a": "Ael", "b": "Bhor", "c": "Cael", "d": "Dhur", "e": "Esh", "f": "Fyr",
    "g": "Ghal", "h": "Heth", "i": "Iir", "j": "Jhor", "k": "Khor", "l": "Laen",
    "m": "Myr", "n": "Nai", "o": "Oth", "p": "Pha", "q": "Qor", "r": "Rha",
    "s": "Seth", "t": "Thal", "u": "Uul", "v": "Vael", "w": "Wyr", "x": "Xal",
    "y": "Yth", "z": "Zul", "'": "Glot", "-": "Bind",
}


def make_frame(title: str) -> tuple[Image.Image, ImageDraw.ImageDraw]:
    img = Image.new("RGBA", (SIZE, SIZE), BG)
    d = ImageDraw.Draw(img)
    d.rectangle([2, 2, SIZE - 3, SIZE - 3], outline=BORDER_OUTER, width=2)
    d.rectangle([6, 6, SIZE - 7, SIZE - 7], outline=BORDER_INNER, width=1)
    # Corner brass rivets
    for cx, cy in [(6, 6), (SIZE - 7, 6), (6, SIZE - 7), (SIZE - 7, SIZE - 7)]:
        d.rectangle([cx - 2, cy - 2, cx + 2, cy + 2], fill=BRASS)
    font = ImageFont.load_default()
    bbox = d.textbbox((0, 0), title, font=font)
    tw = bbox[2] - bbox[0]
    d.text(((SIZE - tw) // 2, 10), title, fill=BRASS, font=font)
    d.line([(16, 24), (SIZE - 16, 24)], fill=TEAL_DIM, width=1)
    return img, d


def tint_glyph(ch: str, color: tuple[int, int, int, int], size_px: int = 32) -> Image.Image:
    g = draw_glyph(ch)
    if size_px != 16:
        resample = Image.Resampling.NEAREST if size_px % 16 == 0 else Image.Resampling.LANCZOS
        g = g.resize((size_px, size_px), resample)
    r, gr, b, a = color
    px = g.load()
    w, h = g.size
    for y in range(h):
        for x in range(w):
            _, _, _, ga = px[x, y]
            if ga > 0:
                px[x, y] = (r, gr, b, int(ga * (a / 255.0)))
    return g


def make_glyph_grid(filename: str, title: str, chars: list[str], cols: int = 3):
    img, d = make_frame(title)
    font = ImageFont.load_default()
    rows = math.ceil(len(chars) / cols)
    margin_x = 12
    top_y = 28
    cell_w = (SIZE - 2 * margin_x) // cols
    cell_h = (SIZE - top_y - 10) // rows

    glyph_px = 28 if cell_h >= 54 else (24 if cell_h >= 46 else 16)
    for idx, ch in enumerate(chars):
        r = idx // cols
        c = idx % cols
        x0 = margin_x + c * cell_w + 2
        y0 = top_y + r * cell_h + 2
        x1 = x0 + cell_w - 5
        y1 = y0 + cell_h - 4
        d.rectangle([x0, y0, x1, y1], fill=PANEL, outline=TEAL_DIM, width=1)

        glyph = tint_glyph(ch, TEAL, size_px=glyph_px)
        gx = x0 + (x1 - x0 - glyph.width) // 2
        gy = y0 + 3
        img.alpha_composite(glyph, (gx, gy))

        label = f"{ch} {RUNE_NAMES.get(ch, '')}"
        bbox = d.textbbox((0, 0), label, font=font)
        lw = bbox[2] - bbox[0]
        ly = y1 - 12
        d.text((x0 + (x1 - x0 - lw) // 2, ly), label, fill=BONE, font=font)

    img.save(OUT_DIR / filename, "PNG")


def make_seven_gods_seal():
    img, d = make_frame("SEVEN COVENANT GODS")
    cx, cy = 100, 110
    d.ellipse([cx - 72, cy - 72, cx + 72, cy + 72], outline=BORDER_OUTER, width=2)
    d.ellipse([cx - 64, cy - 64, cx + 64, cy + 64], outline=TEAL_DIM, width=1)
    d.ellipse([cx - 24, cy - 24, cx + 24, cy + 24], outline=BRASS, width=2)

    gods = [
        ("VEY", "v", (212, 116, 36, 255)),
        ("MAL", "m", (78, 224, 204, 255)),
        ("SER", "s", (196, 46, 58, 255)),
        ("THA", "t", (64, 152, 188, 255)),
        ("AUR", "a", (232, 198, 108, 255)),
        ("NYX", "n", (144, 216, 238, 255)),
        ("KAE", "k", (172, 106, 218, 255)),
    ]
    pts = []
    for i, (code, ch, col) in enumerate(gods):
        ang = -math.pi / 2 + i * (2 * math.pi / 7)
        px = int(cx + 52 * math.cos(ang))
        py = int(cy + 52 * math.sin(ang))
        pts.append((px, py, code, ch, col))

    # Heptagram star connections
    for i in range(7):
        x1, y1 = pts[i][0], pts[i][1]
        x2, y2 = pts[(i + 2) % 7][0], pts[(i + 2) % 7][1]
        d.line([(x1, y1), (x2, y2)], fill=TEAL_DIM, width=1)
        d.line([(cx, cy), (x1, y1)], fill=(90, 74, 42, 160), width=1)

    font = ImageFont.load_default()
    for px, py, code, ch, col in pts:
        d.ellipse([px - 14, py - 14, px + 14, py + 14], fill=PANEL, outline=col, width=2)
        g = tint_glyph(ch, col, size_px=16)
        img.alpha_composite(g, (px - 8, py - 8))
        # Tiny label outward
        lx = px - 9
        ly = py + 15 if py >= cy else py - 24
        d.text((lx, ly), code, fill=BONE, font=font)

    # Center Vessel #0 eye
    d.polygon([(cx, cy - 12), (cx + 12, cy), (cx, cy + 12), (cx - 12, cy)], outline=CRIMSON, fill=(40, 12, 18, 255))
    d.ellipse([cx - 4, cy - 4, cx + 4, cy + 4], fill=TEAL)

    img.save(OUT_DIR / "seven_gods_seal.png", "PNG")


def make_goetia_matrix():
    img, d = make_frame("GOETIA MATRIX // 72")
    cx, cy = 100, 110
    # Gear rings representing Reality Engine
    for r, col in [(74, BORDER_OUTER), (58, TEAL_DIM), (40, BRASS), (20, CRIMSON)]:
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=col, width=1)

    # 12 major radial spokes + 72 tick marks around outer ring
    for i in range(72):
        ang = i * (2 * math.pi / 72)
        r0 = 68 if i % 6 == 0 else 71
        r1 = 75
        x0, y0 = int(cx + r0 * math.cos(ang)), int(cy + r0 * math.sin(ang))
        x1, y1 = int(cx + r1 * math.cos(ang)), int(cy + r1 * math.sin(ang))
        d.line([(x0, y0), (x1, y1)], fill=BRASS if i % 6 == 0 else TEAL_DIM, width=1)

    # Rotating interlocking squares (Solomon/Goetia dual-seal)
    for rot_deg, col in [(0, TEAL), (45, BRASS)]:
        rad = math.radians(rot_deg)
        sq = []
        for k in range(4):
            a = rad + k * math.pi / 2 + math.pi / 4
            sq.append((int(cx + 56 * math.cos(a)), int(cy + 56 * math.sin(a))))
        d.polygon(sq, outline=col, width=2)

    # 4 cardinal runes (v a e l)
    for ch, dx, dy in [("v", 0, -49), ("a", 49, 0), ("e", 0, 49), ("l", -49, 0)]:
        d.rectangle([cx + dx - 9, cy + dy - 9, cx + dx + 9, cy + dy + 9], fill=PANEL, outline=TEAL)
        img.alpha_composite(tint_glyph(ch, TEAL, size_px=16), (cx + dx - 8, cy + dy - 8))

    # Central Engine Core
    d.ellipse([cx - 10, cy - 10, cx + 10, cy + 10], fill=(16, 48, 52, 255), outline=TEAL, width=2)
    d.ellipse([cx - 4, cy - 4, cx + 4, cy + 4], fill=CRIMSON)

    img.save(OUT_DIR / "goetia_matrix.png", "PNG")


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    make_glyph_grid("vaelith_vowels.png", "VAELITH // VOWELS & MARKS", ["a", "e", "i", "o", "u", "'", "-"], cols=3)
    make_glyph_grid("vaelith_consonants_1.png", "VAELITH // CONSONANTS I", ["b", "c", "d", "f", "g", "h", "j", "k", "l", "m"], cols=4)
    make_glyph_grid("vaelith_consonants_2.png", "VAELITH // CONSONANTS II", ["n", "p", "q", "r", "s", "t", "v", "w", "x", "y", "z"], cols=4)
    make_seven_gods_seal()
    make_goetia_matrix()
    print(f"Generated 5 Patchouli 200x200 textures in {OUT_DIR}")


if __name__ == "__main__":
    main()
