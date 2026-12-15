#!/usr/bin/env python3
"""
Generate the Vaelith runic bitmap font sheet and Minecraft 1.20.1 font JSON.
Outputs:
  - R/pack/kubejs/assets/abyssal/textures/font/vaelith.png (256x64, 16x16 cells)
  - R/pack/kubejs/assets/abyssal/font/vaelith.json (UTF-8 without BOM)
"""

import json
import pathlib
from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parents[2]
FONT_PNG = ROOT / "pack" / "kubejs" / "assets" / "abyssal" / "textures" / "font" / "vaelith.png"
FONT_JSON = ROOT / "pack" / "kubejs" / "assets" / "abyssal" / "font" / "vaelith.json"

CELL = 16
COLS = 16
ROWS = 4

WHITE = (255, 255, 255, 255)
ACCENT = (255, 255, 255, 175)


def line(draw: ImageDraw.ImageDraw, x0: int, y0: int, x1: int, y1: int, w: int = 2, col=WHITE):
    draw.line([(x0, y0), (x1, y1)], fill=col, width=w)


def dot(draw: ImageDraw.ImageDraw, x: int, y: int, r: int = 1, col=WHITE):
    draw.rectangle([x - r, y - r, x + r, y + r], fill=col)


def draw_glyph(ch: str) -> Image.Image:
    """Draw a crisp 16x16 original Vaelith rune faithful to CONTRACT.md §2."""
    img = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    c = ch.lower()

    if c == "a":
        # Ael: Tall split spearhead pointing down, horizontal crossbar
        line(d, 4, 2, 8, 13, 2)
        line(d, 12, 2, 8, 13, 2)
        line(d, 8, 2, 8, 7, 2, ACCENT)
        line(d, 3, 7, 13, 7, 2)
    elif c == "b":
        # Bhor: Twin stacked triangles, open on left
        line(d, 4, 2, 12, 5, 2)
        line(d, 12, 5, 4, 8, 2)
        line(d, 4, 8, 12, 11, 2)
        line(d, 12, 11, 4, 14, 2)
        line(d, 11, 3, 11, 13, 2, ACCENT)
    elif c == "c":
        # Cael: Sharp crescent hook with central dot
        line(d, 11, 2, 5, 5, 2)
        line(d, 5, 5, 5, 11, 2)
        line(d, 5, 11, 11, 14, 2)
        dot(d, 9, 8, 1)
    elif c == "d":
        # Dhur: Vertical pillar with diamond cap
        line(d, 8, 6, 8, 14, 2)
        line(d, 5, 14, 11, 14, 2, ACCENT)
        line(d, 8, 1, 12, 4, 2)
        line(d, 12, 4, 8, 7, 2)
        line(d, 8, 7, 4, 4, 2)
        line(d, 4, 4, 8, 1, 2)
    elif c == "e":
        # Esh: Three descending diagonal slashes
        line(d, 3, 3, 12, 6, 2)
        line(d, 3, 7, 12, 10, 2)
        line(d, 3, 11, 12, 14, 2)
    elif c == "f":
        # Fyr: Inverted trident with short left tine
        line(d, 8, 2, 8, 14, 2)
        line(d, 4, 8, 12, 8, 2)
        line(d, 4, 8, 4, 12, 2)
        line(d, 12, 8, 12, 14, 2)
    elif c == "g":
        # Ghal: Broken hexagon with inner fang
        line(d, 8, 2, 13, 5, 2)
        line(d, 13, 5, 13, 11, 2)
        line(d, 13, 11, 8, 14, 2)
        line(d, 8, 14, 3, 11, 2)
        line(d, 3, 11, 3, 6, 2)
        line(d, 8, 6, 10, 10, 2)
    elif c == "h":
        # Heth: Parallel verticals joined by slanted bridge
        line(d, 4, 2, 4, 14, 2)
        line(d, 12, 2, 12, 14, 2)
        line(d, 4, 10, 12, 6, 2)
    elif c == "i":
        # Iir: Single needle line with top/bottom ticks
        line(d, 8, 2, 8, 14, 2)
        line(d, 5, 2, 11, 2, 2)
        line(d, 5, 14, 11, 14, 2)
    elif c == "j":
        # Jhor: Needle line curving into bottom barb
        line(d, 9, 2, 9, 12, 2)
        line(d, 6, 2, 12, 2, 2, ACCENT)
        line(d, 9, 12, 5, 14, 2)
        line(d, 5, 14, 3, 11, 2)
    elif c == "k":
        # Khor: Vertical spine with two outward gear-teeth
        line(d, 5, 2, 5, 14, 2)
        line(d, 5, 5, 11, 5, 2)
        line(d, 11, 5, 11, 7, 2)
        line(d, 5, 10, 12, 10, 2)
        line(d, 12, 10, 12, 12, 2)
    elif c == "l":
        # Laen: Tall L-angle with sharp upward serif
        line(d, 4, 2, 4, 13, 2)
        line(d, 4, 13, 12, 13, 2)
        line(d, 12, 13, 12, 9, 2)
    elif c == "m":
        # Myr: Twin peaks with sunken center spike
        line(d, 2, 13, 5, 3, 2)
        line(d, 5, 3, 8, 11, 2)
        line(d, 8, 11, 11, 3, 2)
        line(d, 11, 3, 14, 13, 2)
        line(d, 8, 11, 8, 14, 2, ACCENT)
    elif c == "n":
        # Nai: Diagonal lightning stroke between two short verticals
        line(d, 4, 3, 4, 10, 2)
        line(d, 4, 5, 12, 11, 2)
        line(d, 12, 6, 12, 14, 2)
    elif c == "o":
        # Oth: Hollow diamond enclosing a pupil slash
        line(d, 8, 2, 13, 8, 2)
        line(d, 13, 8, 8, 14, 2)
        line(d, 8, 14, 3, 8, 2)
        line(d, 3, 8, 8, 2, 2)
        line(d, 7, 10, 9, 6, 2)
    elif c == "p":
        # Pha: Vertical spine with top angular loop
        line(d, 4, 2, 4, 14, 2)
        line(d, 4, 2, 11, 4, 2)
        line(d, 11, 4, 11, 8, 2)
        line(d, 11, 8, 4, 9, 2)
    elif c == "q":
        # Qor: Hollow diamond pierced by descending tail
        line(d, 8, 2, 13, 7, 2)
        line(d, 13, 7, 8, 12, 2)
        line(d, 8, 12, 3, 7, 2)
        line(d, 3, 7, 8, 2, 2)
        line(d, 8, 7, 12, 14, 2)
    elif c == "r":
        # Rha: Sharp hook branching from mid-spine
        line(d, 4, 2, 4, 14, 2)
        line(d, 4, 8, 11, 4, 2)
        line(d, 11, 4, 12, 8, 2)
        line(d, 9, 10, 12, 14, 2, ACCENT)
    elif c == "s":
        # Seth: Twin opposing fangs (upper/lower)
        line(d, 3, 2, 13, 2, 2)
        line(d, 5, 2, 8, 7, 2)
        line(d, 11, 2, 8, 7, 2)
        line(d, 3, 14, 13, 14, 2)
        line(d, 5, 14, 8, 9, 2)
        line(d, 11, 14, 8, 9, 2)
    elif c == "t":
        # Thal: Hammer cross with drooping right arm
        line(d, 8, 3, 8, 14, 2)
        line(d, 3, 4, 12, 4, 2)
        line(d, 12, 4, 12, 9, 2)
    elif c == "u":
        # Uul: Deep basin cup with twin inner dots
        line(d, 3, 3, 3, 11, 2)
        line(d, 3, 11, 8, 14, 2)
        line(d, 8, 14, 13, 11, 2)
        line(d, 13, 11, 13, 3, 2)
        dot(d, 6, 7, 1)
        dot(d, 10, 7, 1)
    elif c == "v":
        # Vael: Deep V-cleft with tiny floating apex dot
        line(d, 3, 4, 8, 14, 2)
        line(d, 13, 4, 8, 14, 2)
        dot(d, 8, 3, 1)
    elif c == "w":
        # Wyr: Double V-cleft, shallow center
        line(d, 2, 3, 5, 13, 2)
        line(d, 5, 13, 8, 8, 2)
        line(d, 8, 8, 11, 13, 2)
        line(d, 11, 13, 14, 3, 2)
    elif c == "x":
        # Xal: Crossed blades with central ring
        line(d, 3, 2, 13, 14, 2)
        line(d, 13, 2, 3, 14, 2)
        d.ellipse([6, 6, 10, 10], outline=WHITE, width=1)
    elif c == "y":
        # Yth: Forked chalice stem
        line(d, 3, 2, 8, 8, 2)
        line(d, 13, 2, 8, 8, 2)
        line(d, 8, 8, 8, 14, 2)
        line(d, 5, 14, 11, 14, 2, ACCENT)
    elif c == "z":
        # Zul: Stepped zig-zag stair
        line(d, 3, 3, 10, 3, 2)
        line(d, 10, 3, 6, 8, 2)
        line(d, 6, 8, 12, 8, 2)
        line(d, 12, 8, 6, 14, 2)
        line(d, 6, 14, 13, 14, 2)
    elif c == "'":
        # Glottal Pause: High floating fang tick
        line(d, 8, 2, 9, 6, 2)
        line(d, 9, 2, 7, 5, 2)
    elif c == "-":
        # Bind Mark: Horizontal double-dot dash
        line(d, 3, 8, 13, 8, 2)
        dot(d, 5, 5, 1, ACCENT)
        dot(d, 11, 11, 1, ACCENT)
    elif c == ".":
        dot(d, 8, 13, 1)
    elif c == ",":
        line(d, 8, 11, 7, 14, 2)
    elif c == "!":
        line(d, 8, 2, 8, 10, 2)
        dot(d, 8, 13, 1)
    elif c == "?":
        line(d, 5, 3, 10, 3, 2)
        line(d, 10, 3, 10, 7, 2)
        line(d, 10, 7, 8, 9, 2)
        dot(d, 8, 13, 1)

    return img


def main():
    rows_chars = [
        "abcdefghijklmnop",
        "qrstuvwxyz'-.,!?",
        "ABCDEFGHIJKLMNOP",
        "QRSTUVWXYZ\u0000\u0000\u0000\u0000\u0000\u0000",
    ]

    sheet = Image.new("RGBA", (COLS * CELL, ROWS * CELL), (0, 0, 0, 0))
    for r_idx, row_str in enumerate(rows_chars):
        assert len(row_str) == COLS
        for c_idx, ch in enumerate(row_str):
            if ch == "\u0000":
                continue
            glyph = draw_glyph(ch)
            sheet.paste(glyph, (c_idx * CELL, r_idx * CELL))

    FONT_PNG.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(FONT_PNG, "PNG")

    font_def = {
        "providers": [
            {
                "type": "space",
                "advances": {
                    " ": 4
                }
            },
            {
                "type": "bitmap",
                "file": "abyssal:font/vaelith.png",
                "height": 8,
                "ascent": 7,
                "chars": rows_chars
            }
        ]
    }
    FONT_JSON.parent.mkdir(parents=True, exist_ok=True)
    FONT_JSON.write_text(json.dumps(font_def, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Generated {FONT_PNG} ({sheet.size}) and {FONT_JSON}")


if __name__ == "__main__":
    main()
