#!/usr/bin/env python3
"""
Generate all Phase B CONTRACT v2.0.0 ("Tám Pha Trăng") visual assets, sculpted 3D block models,
and blockstates for Abyssal Covenant (@artist).

Anti-Slop Craft Pass:
  - Hand-crafted directional pixel shading on all 7 Slim-3px Ael Vessel skins (zero random noise static,
    clean draped hoods/folds/pleats/belts/laces, crystal-clear unified Ael lunar-silver hair & pale grey eyes).
  - Distinct hand-drawn 16x16 heraldic pixel emblems for all 6 God Seals (intact + shattered states)
    plus chiseled stone relief shading on all 8 Moon-Phase Coffin lids & 9 Tally Wall variants.
  - Real multi-element sculpted 3D Minecraft JSON block models for coffins, god seals, seal_door,
    heart_lever, ledger_table (3D podium + raised open book), eighth_axle (recessed brass gear socket),
    machine_core (containment cage + interlocking brass rings + suspended core), memory_vial_chest
    (sculpted reliquary chest + overhang lid + 3D clasp), and relic_chest.
  - Polished silhouettes & directional rim highlights on all 9 new v2 items + vessel_zero_tag.
  - Subtle 16-micro-tooth gear moon (CONTRACT §14) + toothless True Whole Moon.
"""

import json
import math
import pathlib
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from gen_font import draw_glyph

ROOT = pathlib.Path(__file__).resolve().parents[2]
KUBE_ASSETS = ROOT / "pack" / "kubejs" / "assets" / "abyssal"
KUBE_TEX = KUBE_ASSETS / "textures"
KUBE_MODELS_BLOCK = KUBE_ASSETS / "models" / "block"
KUBE_MODELS_ITEM = KUBE_ASSETS / "models" / "item"
KUBE_BLOCKSTATES = KUBE_ASSETS / "blockstates"

RP = ROOT / "pack" / "resourcepacks" / "AbyssalCovenantRP"
RP_MC_ENV = RP / "assets" / "minecraft" / "textures" / "environment"
RP_ABYSSAL_ENV = RP / "assets" / "abyssal" / "textures" / "environment"

VESSEL_DIR = KUBE_TEX / "entity" / "vessels"
NPC_DIR = KUBE_TEX / "entity" / "npcs"
BLOCK_DIR = KUBE_TEX / "block"
COFFIN_DIR = BLOCK_DIR / "coffin"
ITEM_DIR = KUBE_TEX / "item"
GUI_V3_DIR = KUBE_TEX / "gui" / "canon_v3"

# Shared codex frame palette
BG = (18, 21, 28, 244)
PANEL = (26, 30, 40, 255)
BORDER_OUTER = (130, 100, 46, 255)
BORDER_INNER = (36, 128, 124, 255)
TEAL = (78, 224, 204, 255)
TEAL_DIM = (28, 118, 114, 200)
BONE = (224, 214, 192, 255)
BRASS = (196, 154, 72, 255)
CRIMSON = (168, 38, 48, 255)


def write_json_nobom(path: pathlib.Path, obj: dict):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def rgba(hex_str: str, alpha: int = 255) -> tuple[int, int, int, int]:
    h = hex_str.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), alpha)


def shade(col: tuple[int, int, int, int], factor: float) -> tuple[int, int, int, int]:
    return (
        max(0, min(255, int(col[0] * factor))),
        max(0, min(255, int(col[1] * factor))),
        max(0, min(255, int(col[2] * factor))),
        col[3],
    )


def blend(c1: tuple[int, int, int, int], c2: tuple[int, int, int, int], t: float) -> tuple[int, int, int, int]:
    return (
        int(c1[0] * (1 - t) + c2[0] * t),
        int(c1[1] * (1 - t) + c2[1] * t),
        int(c1[2] * (1 - t) + c2[2] * t),
        int(c1[3] * (1 - t) + c2[3] * t),
    )


def render_16_grid(rows: list[str], pal: dict[str, tuple[int, int, int, int]]) -> Image.Image:
    assert len(rows) == 16, f"Expected 16 rows, got {len(rows)}"
    img = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    px = img.load()
    for y, row in enumerate(rows):
        assert len(row) == 16, f"Row {y} len={len(row)} != 16: {row}"
        for x, ch in enumerate(row):
            px[x, y] = pal[ch]
    return img


# ---------------------------------------------------------------------------
# 1. SEVEN VESSEL SKINS (64x64 RGBA, SLIM 3px ARMS — CONTRACT §6.1 & Q-10)
# ---------------------------------------------------------------------------
# Youthful anime/dark-fantasy beauty (Frieren / Emilia / 2B moonlight platinum-silver):
# - Bright luminous platinum-silver hair (#f4f7ff -> #d8e2f4 -> #a6b6d4), ZERO dull grandma gray!
# - Clean porcelain peach face with expressive 2x2 crystal silver-blue eyes, rosy blush, ZERO brown nose blob!
# - Unmistakable feminine figure: collarbone neckline, 3D bust contour + curved under-bust shadow
#   on BOTH base torso and 3D extruded jacket overlay, cinched hourglass waist, flared skirt + stockings/boots!

AEL_SKIN = rgba("#fae5d8")
AEL_SKIN_SH = rgba("#e0bcac")
AEL_SKIN_HI = rgba("#fff3ea")
AEL_BLUSH = rgba("#f4a4ae")
AEL_LIP = rgba("#e8afa8")

# Sun-kissed golden tan for Oda (Q-10: "da rám nắng", youthful & glowing)
ODA_SKIN = rgba("#e2b494")
ODA_SKIN_SH = rgba("#c28e6e")
ODA_SKIN_HI = rgba("#f0c9ad")
ODA_BLUSH = rgba("#dc8c82")
ODA_LIP = rgba("#cf9280")

# Luminous youthful moonlight platinum-silver hair & crystal silver-blue eyes
AEL_HAIR_DEEP = rgba("#7e90b2")
AEL_HAIR_DARK = rgba("#a4b4d2")
AEL_HAIR_MID = rgba("#d6e0f2")
AEL_HAIR_HI = rgba("#f4f8ff")
AEL_EYE_DARK = rgba("#5874a4")
AEL_EYE_LIGHT = rgba("#b4d2fa")
AEL_LASH = rgba("#3e4866")


def fill_rect(px, x: int, y: int, w: int, h: int, col: tuple[int, int, int, int]):
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            px[xx, yy] = col


def paint_shaded_box(px, ox: int, oy: int, w: int, h: int, d: int, base_col: tuple[int, int, int, int], folds: bool = True):
    """Fill a Minecraft UV box with clean directional top-down shading & vertical fabric folds (zero random noise)."""
    top = shade(base_col, 1.10)
    bot = shade(base_col, 0.72)
    fill_rect(px, ox + d, oy, w, d, top)
    fill_rect(px, ox + d + w, oy, w, d, bot)

    faces = [
        (ox, oy + d, d, h, 0.88),
        (ox + d, oy + d, w, h, 1.00),
        (ox + d + w, oy + d, d, h, 0.92),
        (ox + d + w + d, oy + d, w, h, 0.84),
    ]
    for fx, fy, fw, fh, face_mul in faces:
        for dy in range(fh):
            v_mul = face_mul * (1.06 - 0.16 * (dy / max(1, fh - 1)))
            for dx in range(fw):
                e_mul = 0.90 if (dx == 0 or dx == fw - 1) else 1.0
                if folds and fw >= 4 and (dx in (1, fw - 2)) and dy >= 2:
                    e_mul *= 1.05
                px[fx + dx, fy + dy] = shade(base_col, v_mul * e_mul)


def paint_ael_base_head(
    px,
    hair_deep: tuple[int, int, int, int] = AEL_HAIR_DEEP,
    hair_dark: tuple[int, int, int, int] = AEL_HAIR_DARK,
    hair_mid: tuple[int, int, int, int] = AEL_HAIR_MID,
    hair_hi: tuple[int, int, int, int] = AEL_HAIR_HI,
    eye_dark: tuple[int, int, int, int] = AEL_EYE_DARK,
    eye_light: tuple[int, int, int, int] = AEL_EYE_LIGHT,
    eye_white: tuple[int, int, int, int] = (255, 255, 255, 255),
    skin: tuple[int, int, int, int] = AEL_SKIN,
    skin_sh: tuple[int, int, int, int] = AEL_SKIN_SH,
    skin_hi: tuple[int, int, int, int] = AEL_SKIN_HI,
    blush: tuple[int, int, int, int] = AEL_BLUSH,
    lip: tuple[int, int, int, int] = AEL_LIP,
    undereye: tuple[int, int, int, int] | None = None,
    add_3d_bangs: bool = True,
):
    """Paint Ael's youthful anime face, luminous platinum-silver hair, 2x2 sparkling eyes, rosy cheeks (ZERO nose blob!)."""
    paint_shaded_box(px, 0, 0, 8, 8, 8, hair_mid, folds=False)
    fill_rect(px, 16, 0, 8, 8, skin_sh)

    # Silky luminous crown sheen (top: 8..15, 0..7)
    for y in range(0, 8):
        for x in range(8, 16):
            if x in (11, 12) and y in (1, 2, 3, 4):
                px[x, y] = hair_dark
            elif y in (2, 3) and x in (9, 10, 13, 14):
                px[x, y] = hair_hi
            elif y in (0, 7):
                px[x, y] = hair_dark
            else:
                px[x, y] = hair_mid

    # Flowing silky platinum back hair (24..31, 8..15) & side locks (0..7, 16..23)
    for y in range(8, 16):
        for x in range(24, 32):
            if y in (10, 11) and x in (25, 26, 29, 30):
                px[x, y] = hair_hi
            elif x in (24, 27, 31) or y == 15:
                px[x, y] = hair_dark
            else:
                px[x, y] = hair_mid
    for sx in (0, 16):
        for y in range(8, 16):
            for x in range(sx, sx + 8):
                if y in (10, 11) and (x - sx) in (2, 5):
                    px[x, y] = hair_hi
                elif (x - sx) in (0, 3, 7) or y == 15:
                    px[x, y] = hair_dark
                else:
                    px[x, y] = hair_mid
        # Soft youthful cheek peek near front
        px[7, 12] = skin
        px[7, 13] = skin_sh
        px[16, 12] = skin
        px[16, 13] = skin_sh

    # Front Face (8..15, 8..15) — clean smooth porcelain complexion, ZERO blocky brown nose!
    fill_rect(px, 8, 8, 8, 8, skin)
    px[8, 14] = skin_sh
    px[8, 15] = skin_sh
    px[15, 14] = skin_sh
    px[15, 15] = skin_sh
    px[11, 10] = skin_hi
    px[12, 10] = skin_hi

    # Youthful arched anime bangs on base layer (y=8..9)
    for x in range(8, 16):
        px[x, 8] = hair_dark if x in (8, 15) else (hair_hi if x in (10, 13) else hair_mid)
        px[x, 9] = hair_mid if x not in (11, 12) else hair_hi
    px[11, 9] = skin  # soft center parting
    px[8, 10] = hair_mid
    px[15, 10] = hair_mid
    px[8, 11] = hair_dark
    px[15, 11] = hair_dark

    # Delicate lashes & expressive 2x2 luminous crystal anime eyes (y=11..12)
    px[9, 10] = AEL_LASH
    px[10, 10] = AEL_LASH
    px[13, 10] = AEL_LASH
    px[14, 10] = AEL_LASH
    # Right eye (9..10)
    px[9, 11] = eye_white
    px[10, 11] = eye_dark
    px[9, 12] = blend(eye_white, eye_light, 0.28)
    px[10, 12] = eye_light
    # Left eye (13..14)
    px[13, 11] = eye_dark
    px[14, 11] = eye_white
    px[13, 12] = eye_light
    px[14, 12] = blend(eye_white, eye_light, 0.28)

    # Soft rosy anime cheek blush (y=13) — clean center skin (no nose blob!)
    if undereye is not None:
        px[9, 13] = undereye
        px[10, 13] = blush
        px[13, 13] = blush
        px[14, 13] = undereye
    else:
        px[9, 13] = blush
        px[14, 13] = blush

    # Subtle youthful pastel mouth hint (y=14)
    px[11, 14] = lip
    px[12, 14] = lip

    # Sculpted 3D layered platinum bangs & framing side locks on Hat Overlay (32..63, 0..15)
    if add_3d_bangs:
        # Swept upper bangs (40..47, 8..9) + delicate side locks framing cheeks (40 & 47, 10..15)
        for x in range(40, 48):
            px[x, 8] = hair_hi if x in (41, 42, 45, 46) else hair_mid
        px[40, 9] = hair_mid
        px[41, 9] = hair_hi
        px[42, 9] = hair_mid
        px[45, 9] = hair_mid
        px[46, 9] = hair_hi
        px[47, 9] = hair_mid
        for y in range(10, 15):
            px[40, y] = hair_hi if y == 11 else (hair_dark if y == 14 else hair_mid)
            px[47, y] = hair_hi if y == 11 else (hair_dark if y == 14 else hair_mid)
        # Crown sheen accent & back hair volume on overlay
        for x in range(41, 47):
            px[x, 0] = hair_hi if x in (42, 45) else hair_mid
        for y in range(10, 16):
            for x in range(56, 64):
                if y in (11, 12) and x in (57, 58, 61, 62):
                    px[x, y] = hair_hi
                elif x in (56, 63) or y == 15:
                    px[x, y] = hair_dark
                else:
                    px[x, y] = hair_mid


def paint_feminine_bodice(
    px,
    bodice_col: tuple[int, int, int, int],
    trim_col: tuple[int, int, int, int],
    belt_col: tuple[int, int, int, int],
    buckle_col: tuple[int, int, int, int],
    skin: tuple[int, int, int, int] = AEL_SKIN,
    skin_sh: tuple[int, int, int, int] = AEL_SKIN_SH,
    blouse_col: tuple[int, int, int, int] | None = None,
    corset_side: tuple[int, int, int, int] | None = None,
    open_chest_emblem: str | None = None,
    add_3d_bust_overlay: bool = True,
):
    """
    Paint an unmistakable, sculpted feminine torso (base 16..39,16..31 + 3D extruded jacket 16..39,32..47):
    - Graceful collarbone/décolletage neckline (y=20..21)
    - Twin specular bust highlights (y=22..23) + crisp curved under-bust shadow (y=24)
    - Narrow cinched hourglass waist (y=25..27) + stylish waist belt/ribbon (y=27..28)
    - Flared skirt peplum/dress hem (y=29..31)
    """
    paint_shaded_box(px, 16, 16, 8, 12, 4, bodice_col, folds=False)
    b_hi = shade(bodice_col, 1.32)
    b_bright = shade(bodice_col, 1.18)
    b_mid = bodice_col
    b_sh = shade(bodice_col, 0.72)
    b_deep = shade(bodice_col, 0.56)
    side_dark = corset_side if corset_side else shade(bodice_col, 0.50)

    # 1. Feminine collarbone & sweetheart/scoop neckline (y=20..21)
    for x in (22, 23, 24, 25):
        px[x, 20] = skin
    px[21, 20] = trim_col
    px[26, 20] = trim_col
    px[23, 21] = skin_sh
    px[24, 21] = skin_sh
    if blouse_col:
        px[22, 21] = blouse_col
        px[25, 21] = blouse_col
    else:
        px[22, 21] = trim_col
        px[25, 21] = trim_col

    # 2. Sculpted Bust Contour (y=22..24) on Front Torso (20..27)
    bust_fill = blouse_col if blouse_col else bodice_col
    bu_hi = shade(bust_fill, 1.30)
    bu_mid = shade(bust_fill, 1.12)
    bu_sh = shade(bust_fill, 0.66)
    bu_deep = shade(bust_fill, 0.52)

    # Row y=22: upper rounded slope of bust
    px[20, 22] = b_sh
    px[21, 22] = bu_mid
    px[22, 22] = bu_hi
    px[23, 22] = shade(bust_fill, 0.90)  # soft center contour
    px[24, 22] = shade(bust_fill, 0.90)
    px[25, 22] = bu_hi
    px[26, 22] = bu_mid
    px[27, 22] = b_sh
    # Row y=23: brightest bust peak highlights
    px[20, 23] = b_mid
    px[21, 23] = bu_hi
    px[22, 23] = bu_hi
    px[23, 23] = shade(bust_fill, 0.82)  # center bust valley
    px[24, 23] = shade(bust_fill, 0.82)
    px[25, 23] = bu_hi
    px[26, 23] = bu_hi
    px[27, 23] = b_mid
    # Row y=24: crisp curved under-bust shadow!
    px[20, 24] = side_dark
    px[21, 24] = bu_deep
    px[22, 24] = bu_deep
    px[23, 24] = bu_sh
    px[24, 24] = bu_sh
    px[25, 24] = bu_deep
    px[26, 24] = bu_deep
    px[27, 24] = side_dark

    # 3. Cinched Hourglass Waist (y=25..27) — outer edges deeply shadowed to create slim waist illusion!
    for y in (25, 26):
        px[20, y] = side_dark
        px[27, y] = side_dark
        px[21, y] = b_sh
        px[26, y] = b_sh
        px[22, y] = b_bright if y == 25 else b_mid
        px[23, y] = b_hi if y == 25 else b_bright
        px[24, y] = b_hi if y == 25 else b_bright
        px[25, y] = b_bright if y == 25 else b_mid
        # Side faces cinched shadow too
        px[19, y] = side_dark
        px[28, y] = side_dark

    # 4. Waist Belt / Sash (y=27..28) wrapping around whole torso
    for x in range(16, 40):
        px[x, 27] = belt_col
        px[x, 28] = shade(belt_col, 0.80) if x not in (23, 24) else buckle_col
    px[23, 27] = buckle_col
    px[24, 27] = buckle_col

    # 5. Flared Skirt Peplum / Dress Hip (y=29..31) — expands back outward with pleated highlights!
    for y in (29, 30, 31):
        px[20, y] = b_mid
        px[21, y] = b_bright
        px[22, y] = b_sh
        px[23, y] = b_hi
        px[24, y] = b_hi
        px[25, y] = b_sh
        px[26, y] = b_bright
        px[27, y] = b_mid
    for x in range(20, 28):
        px[x, 31] = trim_col if x % 2 == 0 else b_sh

    # 6. Extruded 3D Bust & Flared Skirt Hem on Jacket Overlay (20..27, 36..47)!
    # Because Minecraft extrudes the jacket layer +0.5px outward in 3D, putting the sculpted bust
    # & skirt peplum here gives genuine physical 3D depth in-game!
    if add_3d_bust_overlay:
        # 3D bust panel (y=38..39 corresponds to torso y=22..23)
        px[21, 38] = bu_mid
        px[22, 38] = bu_hi
        px[25, 38] = bu_hi
        px[26, 38] = bu_mid
        px[21, 39] = bu_hi
        px[22, 39] = bu_hi
        px[23, 39] = shade(bust_fill, 0.88)
        px[24, 39] = shade(bust_fill, 0.88)
        px[25, 39] = bu_hi
        px[26, 39] = bu_hi
        # Subtle under-bust rim on 3D overlay (y=40)
        px[21, 40] = bu_sh
        px[22, 40] = bu_sh
        px[25, 40] = bu_sh
        px[26, 40] = bu_sh
        # 3D flared skirt peplum rim at waist/hip (y=44..47)
        for x in range(20, 28):
            px[x, 45] = b_mid if x in (20, 27) else b_bright
            px[x, 46] = b_sh if x in (22, 25) else b_mid
            px[x, 47] = trim_col


def paint_feminine_limbs_slim(
    px,
    sleeve_col: tuple[int, int, int, int],
    cuff_col: tuple[int, int, int, int],
    skin: tuple[int, int, int, int],
    skirt_col: tuple[int, int, int, int],
    stocking_col: tuple[int, int, int, int],
    boot_col: tuple[int, int, int, int],
    skirt_trim: tuple[int, int, int, int] | None = None,
    barefoot: bool = False,
    short_skirt: bool = False,
    left_arm_metal: tuple[int, int, int, int] | None = None,
):
    """Paint SLIM 3px arms (cols 54..55 & 46..47 transparent) + graceful flared skirt, stockings/skin peek & boots."""
    # Right Arm (Slim 3x12x4 -> x=40..53)
    paint_shaded_box(px, 40, 16, 3, 12, 4, sleeve_col, folds=False)
    for x in range(40, 54):
        px[x, 26] = shade(sleeve_col, 0.76)
        px[x, 27] = cuff_col
        for y in range(28, 32):
            px[x, y] = shade(skin, 1.0 - 0.05 * (y - 28))
    fill_rect(px, 47, 16, 3, 4, shade(skin, 0.88))

    # Left Arm (Slim 3x12x4 -> x=32..45)
    arm_l_col = left_arm_metal if left_arm_metal else sleeve_col
    paint_shaded_box(px, 32, 48, 3, 12, 4, arm_l_col, folds=False)
    if left_arm_metal:
        for x in range(32, 46):
            px[x, 55] = shade(left_arm_metal, 0.55)
            px[x, 56] = shade(left_arm_metal, 1.28)
            px[x, 57] = shade(left_arm_metal, 0.68)
            px[x, 60] = shade(left_arm_metal, 0.52)
            px[x, 61] = shade(left_arm_metal, 1.22)
            px[x, 63] = shade(left_arm_metal, 0.70)
        for y in range(52, 63):
            if y not in (55, 56, 60):
                px[37, y] = shade(left_arm_metal, 1.18)
    else:
        for x in range(32, 46):
            px[x, 58] = shade(sleeve_col, 0.76)
            px[x, 59] = cuff_col
            for y in range(60, 64):
                px[x, y] = shade(skin, 1.0 - 0.05 * (y - 60))
        fill_rect(px, 39, 48, 3, 4, shade(skin, 0.88))

    # Legs: Flared upper skirt (plus 3D skirt overlay!) -> thigh-high stockings / delicate skin peek -> laced boots
    skirt_h = 5 if short_skirt else 7
    s_trim = skirt_trim if skirt_trim else shade(skirt_col, 1.22)

    for (ox, oy, ov_x, ov_y) in [(0, 16, 0, 32), (16, 48, 0, 48)]:
        paint_shaded_box(px, ox, oy, 4, 12, 4, stocking_col, folds=False)
        # Upper skirt rows on base leg + 3D extruded skirt panel on leg overlay!
        for dy in range(skirt_h):
            y = oy + 4 + dy
            y_ov = ov_y + 4 + dy
            for dx in range(16):
                pleat = 1.08 if dx % 2 == 0 else 0.88
                c = s_trim if dy == skirt_h - 1 else shade(skirt_col, pleat * (1.02 - 0.04 * dy))
                px[ox + dx, y] = c
                if dy >= 1:
                    px[ov_x + dx, y_ov] = c
        # Subtle warm skin thigh peek above stockings if short_skirt
        if short_skirt and not barefoot:
            for dx in range(16):
                px[ox + dx, oy + 4 + skirt_h] = shade(skin, 0.94)
                px[ox + dx, oy + 4 + skirt_h + 1] = skin

        if barefoot:
            for dx in range(16):
                for dy in range(skirt_h, 12):
                    px[ox + dx, oy + 4 + dy] = shade(skin, 0.92 if dy == skirt_h else 1.0)
            fill_rect(px, ox + 8, oy, 4, 4, shade(skin, 0.88))
        else:
            for dx in range(16):
                px[ox + dx, oy + 11] = shade(boot_col, 1.25)
                for y in range(oy + 12, oy + 16):
                    px[ox + dx, y] = shade(boot_col, 0.85 if y == oy + 15 else 1.0)
            # Cute laced boots on front
            px[ox + 5, oy + 12] = shade(boot_col, 1.45)
            px[ox + 6, oy + 13] = shade(boot_col, 1.45)
            px[ox + 5, oy + 14] = shade(boot_col, 1.38)
            fill_rect(px, ox + 8, oy, 4, 4, shade(boot_col, 0.65))


def make_vessel_elin() -> Image.Image:
    """Elin — Youthful hooded Gothic mourning gown (Malyth). Luminous platinum hair under dark hood, sculpted bodice, silver-teal lace."""
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    px = img.load()
    gown_d, gown_m, trim = rgba("#161b26"), rgba("#242c3e"), rgba("#46c4ba")
    brass, brass_hi, stocking, boot = rgba("#d2a854"), rgba("#f4d88c"), rgba("#2a3040"), rgba("#12151e")

    paint_ael_base_head(px, add_3d_bangs=True)
    paint_feminine_bodice(px, gown_m, trim, gown_d, brass_hi, corset_side=rgba("#10141c"))
    # Glowing teal memory vial + brass key on waist
    px[21, 29] = rgba("#62ece0")
    px[26, 29] = brass_hi
    # Delicate waxing-gibbous silver brooch at bust center
    px[23, 21] = rgba("#eef4ff")
    px[24, 21] = rgba("#eef4ff")

    paint_feminine_limbs_slim(px, gown_m, trim, AEL_SKIN, gown_d, stocking, boot, skirt_trim=trim, short_skirt=False)

    # Smooth Gothic mourning hood on Hat Overlay (leaving platinum bangs & side locks peeking gracefully!)
    paint_shaded_box(px, 32, 0, 8, 8, 8, gown_d, folds=False)
    fill_rect(px, 41, 10, 6, 6, (0, 0, 0, 0))
    fill_rect(px, 48, 0, 8, 8, (0, 0, 0, 0))
    for x in range(40, 48):
        px[x, 8] = trim if 41 <= x <= 46 else gown_d
        px[x, 9] = gown_d if x in (40, 47) else (0, 0, 0, 0)
    # Platinum hair bangs peeking gracefully right under hood rim (row y=9, leaving eyes/lashes at y=10..12 crystal clear!)
    px[41, 9] = AEL_HAIR_HI
    px[42, 9] = AEL_HAIR_MID
    px[45, 9] = AEL_HAIR_MID
    px[46, 9] = AEL_HAIR_HI
    for y in range(10, 16):
        px[40, y] = gown_d
        px[47, y] = gown_d
    px[40, 15] = trim
    px[47, 15] = trim

    # Cloak shoulder mantle + twin brass clasps on Jacket Overlay
    for x in range(16, 40):
        px[x, 36] = gown_d
    px[22, 37] = brass_hi
    px[25, 37] = brass_hi
    return img


def make_vessel_lucia() -> Image.Image:
    """Lucia — Graceful white-and-gold blindfolded priestess paladin (Aureth). Flowing platinum hair, ivory silk blindfold, sculpted gold-trimmed bodice."""
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    px = img.load()
    ivory, gold, gold_hi, crimson, steel = rgba("#ede8dc"), rgba("#d6aa4e"), rgba("#fff0b4"), rgba("#a62634"), rgba("#b4beca")

    paint_ael_base_head(px, eye_dark=rgba("#d4dae4"), eye_light=rgba("#eef2f8"), add_3d_bangs=True)
    paint_feminine_bodice(px, ivory, gold, crimson, gold_hi, corset_side=rgba("#c6beb0"))
    # Golden full-moon brooch at neckline + crimson ribbon tail
    px[23, 22] = gold_hi
    px[24, 22] = gold_hi
    px[22, 29] = crimson
    px[22, 30] = crimson

    paint_feminine_limbs_slim(px, ivory, gold, AEL_SKIN, ivory, rgba("#f4f0e8"), steel, skirt_trim=gold, short_skirt=True)
    # Sculpted silver-gold priestess pauldrons on Slim 3px arm overlays
    for (ox, oy) in [(40, 32), (48, 48)]:
        for x in range(ox, ox + 14):
            px[x, oy + 4] = rgba("#eef2f8")
            px[x, oy + 5] = steel
            px[x, oy + 6] = gold

    # Graceful ivory silk blindfold with golden filigree + halo circlet over platinum hair
    for x in range(32, 64):
        px[x, 11] = ivory
        px[x, 12] = shade(ivory, 0.92)
    for x in (41, 43, 44, 46):
        px[x, 11] = gold
    px[43, 12] = gold_hi
    px[44, 12] = gold
    for x in range(40, 48):
        px[x, 9] = gold
    px[43, 8] = gold_hi
    px[44, 8] = gold_hi
    return img


def make_vessel_oda() -> Image.Image:
    """Oda — Stylish naval captain heroine (Thalor). Sun-kissed golden tan, luminous platinum-silver wet locks, fitted navy corset coat over cream blouse."""
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    px = img.load()
    # Wet sea-swept bright silver (still clearly youthful platinum, slightly cooler aqua tint!)
    wet_d, wet_m, wet_h = rgba("#88a0bc"), rgba("#bacce2"), rgba("#e8f2fc")
    navy, navy_d, blouse, gold, gold_hi = rgba("#1e3d56"), rgba("#132638"), rgba("#f4efe4"), rgba("#d4a84e"), rgba("#fae096")
    sea_teal = rgba("#46aac0")

    paint_ael_base_head(
        px,
        hair_deep=rgba("#647a96"), hair_dark=wet_d, hair_mid=wet_m, hair_hi=wet_h,
        skin=ODA_SKIN, skin_sh=ODA_SKIN_SH, skin_hi=ODA_SKIN_HI,
        blush=ODA_BLUSH, lip=ODA_LIP,
        add_3d_bangs=True,
    )
    # Open navy captain's corset coat over cream ruffled blouse (high-contrast bust contour!)
    paint_feminine_bodice(px, navy, gold, rgba("#442a1c"), gold_hi, skin=ODA_SKIN, skin_sh=ODA_SKIN_SH, blouse_col=blouse, corset_side=navy_d)
    # Double-breasted navy lapels framing the cream blouse on Jacket Overlay
    for y in range(36, 45):
        px[20, y] = navy_d
        px[27, y] = navy_d
        if y in (38, 41):
            px[20, y] = gold_hi
            px[27, y] = gold_hi
    px[21, 36] = sea_teal
    px[26, 36] = sea_teal

    paint_feminine_limbs_slim(px, navy, gold, ODA_SKIN, navy_d, rgba("#202e3c"), rgba("#2a1b14"), skirt_trim=gold, short_skirt=True)

    # Stylish naval captain's cap perched on top of platinum hair (leaves bangs & face bright and youthful!)
    paint_shaded_box(px, 32, 0, 8, 2, 8, navy_d, folds=False)
    for x in range(32, 64):
        px[x, 8] = gold_hi if x in (43, 44) else navy_d
    return img


def make_vessel_wren() -> Image.Image:
    """Wren — Steampunk mechanic heroine (Veyra). Short platinum bob w/ singed tips, goggles, fitted leather bodice + glowing brass half-moon heart + Slim brass arm."""
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    px = img.load()
    leather, bodice, blouse = rgba("#3e2a20"), rgba("#624432"), rgba("#f0e6d6")
    brass, brass_hi, singed = rgba("#d2a046"), rgba("#fae08c"), rgba("#6c6e78")

    paint_ael_base_head(px, add_3d_bangs=True)
    # Short cute bob (expose slender neck at back y=14..15) + subtle singed tips & cute soot dab
    for x in range(24, 32):
        px[x, 13] = singed
        px[x, 14] = AEL_SKIN_SH
        px[x, 15] = AEL_SKIN_SH
    px[40, 14] = singed
    px[47, 14] = singed
    px[8, 13] = rgba("#9c908a")

    paint_feminine_bodice(px, bodice, brass, leather, brass_hi, blouse_col=blouse, corset_side=leather)
    # Glowing brass half-moon clockwork heart nestled at center chest/collarbone!
    px[23, 22] = rgba("#fff2ae")
    px[24, 22] = rgba("#262224")
    px[23, 23] = brass_hi
    px[24, 23] = rgba("#262224")
    px[22, 22] = brass
    px[25, 22] = brass
    px[23, 38] = rgba("#fff2ae")
    px[24, 38] = rgba("#262224")

    paint_feminine_limbs_slim(px, leather, brass, AEL_SKIN, rgba("#32241c"), rgba("#2a2422"), rgba("#261a14"), skirt_trim=brass, short_skirt=True, left_arm_metal=brass)

    # Brass steampunk goggles resting neatly on forehead over platinum bangs
    for x in range(32, 64):
        px[x, 8] = leather
    for (x, y) in [(41, 8), (42, 8), (41, 9), (42, 9), (45, 8), (46, 8), (45, 9), (46, 9)]:
        px[x, y] = brass
    px[41, 9] = rgba("#6eece0")
    px[46, 9] = rgba("#6eece0")
    px[43, 9] = brass_hi
    px[44, 9] = brass_hi
    return img


def make_vessel_ines() -> Image.Image:
    """Ines — Elegant winter healer heroine (Nyxar). Ice-crystal-tipped platinum side braid, white wolf-fur bodice, glowing mercy phials."""
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    px = img.load()
    cloak, cloak_d, fur, ice_hi = rgba("#4e6a82"), rgba("#2e4052"), rgba("#eef5fa"), rgba("#ccf2ff")
    vial_g, vial_r = rgba("#62e8cc"), rgba("#e05468")

    paint_ael_base_head(px, add_3d_bangs=True)
    # Sparkling ice crystal tips in her platinum hair!
    px[40, 14] = ice_hi
    px[47, 14] = ice_hi
    for y in range(10, 16):
        px[27, y] = ice_hi if y % 2 == 0 else AEL_HAIR_MID
        px[28, y] = AEL_HAIR_HI if y % 2 == 0 else rgba("#9ad6f2")

    paint_feminine_bodice(px, cloak, fur, cloak_d, ice_hi, corset_side=cloak_d)
    # Apothecary phials on waist belt
    px[21, 28] = vial_g
    px[21, 29] = vial_g
    px[26, 28] = vial_r
    px[26, 29] = vial_r

    paint_feminine_limbs_slim(px, cloak, fur, AEL_SKIN, cloak_d, rgba("#3a4a5a"), rgba("#28323e"), skirt_trim=fur, short_skirt=False)

    # White fur collar mantle + frozen platinum side braid draped gracefully over left shoulder on Jacket Overlay
    for x in range(16, 40):
        px[x, 36] = fur
    px[21, 37] = AEL_HAIR_HI
    px[21, 38] = ice_hi
    px[21, 39] = AEL_HAIR_MID
    px[21, 40] = ice_hi
    return img


def make_vessel_yara() -> Image.Image:
    """Yara — Dreamy sleepwalker heroine (Kaelen). Flowing windswept platinum hair, off-shoulder lavender-slate midnight dress w/ corset lacing, barefoot."""
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    px = img.load()
    dress, dress_d, corset, silver = rgba("#b4a8d4"), rgba("#7c6ea0"), rgba("#4c366e"), rgba("#eef4ff")

    paint_ael_base_head(
        px,
        eye_dark=rgba("#7858a8"), eye_light=rgba("#d4b4ff"),
        undereye=rgba("#bfa8cc"),
        add_3d_bangs=True,
    )
    paint_feminine_bodice(px, dress, silver, corset, silver, blouse_col=rgba("#dcd4f0"), corset_side=corset)
    # Dark violet corset waist-lacing detail (y=25..27)
    px[22, 25] = corset
    px[25, 25] = corset
    px[23, 26] = silver
    px[24, 26] = silver
    px[22, 26] = corset
    px[25, 26] = corset
    # Flowing gossamer skirt & bare ankles
    paint_feminine_limbs_slim(px, dress, silver, AEL_SKIN, dress, AEL_SKIN, dress_d, skirt_trim=silver, barefoot=True, short_skirt=False)

    # Extra windswept dreamy silver hair wisps on Jacket Overlay
    px[20, 36] = AEL_HAIR_HI
    px[27, 36] = AEL_HAIR_MID
    px[27, 37] = AEL_HAIR_HI
    return img


def make_vessel_rosa() -> Image.Image:
    """Rosa — Charming village baker heroine (Sereth). Twin platinum braids under cream cottagecore kerchief, rosy apron dress over cream blouse, gold wedding ring."""
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    px = img.load()
    dress, dress_d, blouse, apron, kerchief = rgba("#a8424c"), rgba("#782a34"), rgba("#faf4e8"), rgba("#f4ece0"), rgba("#fffaf0")
    gold_ring = rgba("#fad458")

    paint_ael_base_head(px, blush=rgba("#f89ea6"), add_3d_bangs=True)
    # Fitted rosy cottagecore bodice over ruffled cream peasant blouse + crisp white baker apron!
    paint_feminine_bodice(px, dress, apron, apron, gold_ring, blouse_col=blouse, corset_side=dress_d)
    # Cute white apron bib & waist bow on Jacket Overlay
    for y in range(42, 48):
        for x in range(21, 27):
            px[x, y] = apron if x not in (21, 26) else rgba("#dfd4c2")
    px[23, 44] = rgba("#ffffff")
    px[24, 44] = rgba("#ffffff")

    paint_feminine_limbs_slim(px, dress, apron, AEL_SKIN, dress, rgba("#f4ece0"), rgba("#4a2e20"), skirt_trim=apron, short_skirt=True)
    # Gleaming gold wedding ring on Rosa's Slim 3px left hand
    px[37, 62] = gold_ring
    px[38, 62] = gold_ring

    # Cute arched cream cottagecore baker's kerchief perched on top of platinum hair (leaves bright bangs visible!)
    paint_shaded_box(px, 32, 0, 8, 2, 8, kerchief, folds=False)
    for x in range(40, 48):
        px[x, 8] = kerchief if x in (40, 41, 46, 47) else rgba("#e6dac8")
    # Twin platinum braids resting on shoulders (Jacket Overlay)
    for y in range(36, 41):
        px[20, y] = AEL_HAIR_HI if y % 2 == 0 else AEL_HAIR_MID
        px[27, y] = AEL_HAIR_HI if y % 2 == 0 else AEL_HAIR_MID
    return img


VESSEL_BUILDERS = {
    "elin": make_vessel_elin,
    "lucia": make_vessel_lucia,
    "oda": make_vessel_oda,
    "wren": make_vessel_wren,
    "ines": make_vessel_ines,
    "yara": make_vessel_yara,
    "rosa": make_vessel_rosa,
}


def generate_vessels():
    VESSEL_DIR.mkdir(parents=True, exist_ok=True)
    for name, fn in VESSEL_BUILDERS.items():
        img = fn()
        assert img.size == (64, 64) and img.mode == "RGBA"
        img.save(VESSEL_DIR / f"{name}.png", "PNG")


# ---------------------------------------------------------------------------
# 1B. CLASSIC 4px NPC SKINS (Cha Sở Hollis & 7 Crypt Sleepers — 64x64 RGBA)
# ---------------------------------------------------------------------------
def paint_limbs_classic(
    px,
    sleeve_col: tuple[int, int, int, int],
    cuff_col: tuple[int, int, int, int],
    skin_hand: tuple[int, int, int, int],
    skirt_col: tuple[int, int, int, int],
    boot_col: tuple[int, int, int, int],
    barefoot: bool = False,
    hem_tatter: tuple[int, int, int, int] | None = None,
):
    """Paint CLASSIC 4px arms (Right 40,16 w=4 h=12 d=4; Left 32,48 w=4 h=12 d=4) & pleated legs."""
    # Right Arm (Classic 4x12x4 -> x=40..55)
    paint_shaded_box(px, 40, 16, 4, 12, 4, sleeve_col, folds=False)
    for x in range(40, 56):
        px[x, 27] = shade(sleeve_col, 0.72)
        px[x, 28] = cuff_col
        for y in range(29, 32):
            px[x, y] = shade(skin_hand, 1.0 - 0.06 * (y - 29))
    fill_rect(px, 48, 16, 4, 4, shade(skin_hand, 0.88))

    # Left Arm (Classic 4x12x4 -> x=32..47)
    paint_shaded_box(px, 32, 48, 4, 12, 4, sleeve_col, folds=False)
    for x in range(32, 48):
        px[x, 59] = shade(sleeve_col, 0.72)
        px[x, 60] = cuff_col
        for y in range(61, 64):
            px[x, y] = shade(skin_hand, 1.0 - 0.06 * (y - 61))
    fill_rect(px, 40, 48, 4, 4, shade(skin_hand, 0.88))

    # Right & Left Legs (4x12x4)
    for (ox, oy) in [(0, 16), (16, 48)]:
        paint_shaded_box(px, ox, oy, 4, 12, 4, skirt_col, folds=True)
        for x in range(ox, ox + 16):
            px[x, oy + 10] = hem_tatter if (hem_tatter and x % 2 == 0) else shade(skirt_col, 0.76)
        if barefoot:
            for x in range(ox, ox + 16):
                px[x, oy + 11] = shade(skirt_col, 1.08)
                for y in range(oy + 12, oy + 16):
                    px[x, y] = shade(skin_hand, 0.90 if y == oy + 12 else 1.0)
            fill_rect(px, ox + 8, oy, 4, 4, shade(skin_hand, 0.85))
        else:
            for x in range(ox, ox + 16):
                px[x, oy + 11] = shade(boot_col, 1.22)
                for y in range(oy + 12, oy + 16):
                    px[x, y] = shade(boot_col, 0.84 if y == oy + 15 else 1.0)
            px[ox + 5, oy + 12] = shade(boot_col, 1.35)
            px[ox + 6, oy + 13] = shade(boot_col, 1.35)
            fill_rect(px, ox + 8, oy, 4, 4, shade(boot_col, 0.65))


def make_npc_hollis() -> Image.Image:
    """Cha Sở Hollis (Classic 4px) — Aging stern Gothic parish priest in weathered black cassock, silver beard, brass collar & church medallion."""
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    px = img.load()
    skin, skin_sh, skin_hi = rgba("#d6c2ae"), rgba("#b49c86"), rgba("#e4d4c2")
    hair_d, hair_m, hair_h = rgba("#68707c"), rgba("#9aa2ae"), rgba("#cdd4de")
    cassock_d, cassock_m, cassock_l = rgba("#14171e"), rgba("#20242e"), rgba("#2d3240")
    collar_w, brass, brass_hi, crimson = rgba("#e4dfd4"), rgba("#c49a48"), rgba("#ebd082"), rgba("#7c1e2a")
    leather, boot = rgba("#2d2019"), rgba("#121318")

    # Head base (0,0)-(32,16)
    paint_shaded_box(px, 0, 0, 8, 8, 8, hair_m, folds=False)
    fill_rect(px, 16, 0, 8, 8, skin_sh)
    # Swept-back silver-gray hair on top, sides, back
    for y in range(0, 8):
        for x in range(8, 16):
            px[x, y] = hair_h if (y in (2, 3) and x in (9, 11, 13)) else (hair_d if x in (8, 15) else hair_m)
    for y in range(8, 16):
        for x in range(24, 32):
            px[x, y] = hair_d if (y >= 13 or x in (24, 28, 31)) else (hair_h if (y == 10 and x in (26, 29)) else hair_m)
    for sx in (0, 16):
        for y in range(8, 16):
            for x in range(sx, sx + 8):
                px[x, y] = hair_d if y >= 13 else hair_m
        # Exposed weathered ears & sideburn into beard
        for y in range(11, 14):
            px[sx + 3, y] = skin_sh
            px[sx + 4, y] = skin
        px[7, 11] = skin_sh
        px[7, 12] = skin_sh
        px[7, 13] = hair_d
        px[7, 14] = hair_m
        px[16, 11] = skin_sh
        px[16, 12] = skin_sh
        px[16, 13] = hair_d
        px[16, 14] = hair_m

    # Front Face (8..15, 8..15) — stern, tired aging priest
    fill_rect(px, 8, 8, 8, 8, skin)
    # Receding silver-gray hairline
    for x in range(8, 16):
        px[x, 8] = hair_d if x in (8, 15) else (hair_m if x in (9, 14) else hair_h)
    px[8, 9] = hair_d
    px[15, 9] = hair_d
    # Furrowed brow crease & highlight
    px[11, 9] = skin_sh
    px[12, 9] = skin_sh
    # Stern heavy silver-gray brows (y=10)
    for x in (9, 10, 13, 14):
        px[x, 10] = hair_d
    # Pale tired gray-blue eyes (y=11) with tired shadows below (y=12)
    px[8, 11] = skin_sh
    px[15, 11] = skin_sh
    px[9, 11] = rgba("#d8dce0")
    px[10, 11] = rgba("#586878")
    px[13, 11] = rgba("#586878")
    px[14, 11] = rgba("#d8dce0")
    px[9, 12] = skin_sh
    px[10, 12] = skin_sh
    px[13, 12] = skin_sh
    px[14, 12] = skin_sh
    px[11, 11] = skin_hi
    px[12, 11] = skin_hi
    px[11, 12] = skin_sh
    # Trimmed silver-gray beard & mustache (y=13..15) framing stern thin mouth
    for x in range(8, 16):
        px[x, 13] = hair_d if x in (8, 15) else (hair_m if x in (10, 11, 12, 13) else skin)
        px[x, 14] = hair_m if x not in (11, 12) else rgba("#8c6a60")  # stern mouth
        px[x, 15] = hair_d if x in (8, 9, 14, 15) else hair_h

    # Torso: Weathered charcoal-black Gothic cassock + white clerical collar + brass church medallion
    paint_shaded_box(px, 16, 16, 8, 12, 4, cassock_m, folds=True)
    # Clerical collar band & white tab
    for x in range(20, 28):
        px[x, 20] = brass if x in (22, 25) else cassock_d
    px[23, 20] = collar_w
    px[24, 20] = collar_w
    # Brass chain & small church solar/hollow medallion on chest
    px[22, 21] = brass
    px[25, 21] = brass
    px[23, 22] = brass_hi
    px[24, 22] = brass_hi
    px[22, 23] = brass
    px[23, 23] = cassock_d
    px[24, 23] = cassock_d
    px[25, 23] = brass
    px[23, 24] = brass
    px[24, 24] = brass_hi
    # Subtle cassock center buttons down front
    for y in (26, 29, 31):
        px[23, y] = cassock_l
    # Heavy dark leather priest sash & brass buckle + hanging key
    for x in range(16, 40):
        px[x, 27] = leather
        px[x, 28] = shade(leather, 0.80)
    px[23, 27] = brass_hi
    px[24, 27] = brass
    px[21, 29] = brass

    paint_limbs_classic(px, cassock_m, brass, skin, cassock_d, boot, hem_tatter=cassock_l)

    # Hat overlay: Slight silver hair depth & beard fullness
    px[40, 8] = hair_d
    px[47, 8] = hair_d
    for x in (41, 42, 45, 46):
        px[x, 15] = hair_m
    # Jacket overlay: Gothic liturgical stole (crimson-trimmed dark mantle lapels)
    for x in range(20, 28):
        px[x, 36] = cassock_d
    for y in range(37, 48):
        px[20, y] = cassock_d
        px[21, y] = crimson if y % 2 == 0 else brass
        px[26, y] = crimson if y % 2 == 0 else brass
        px[27, y] = cassock_d
    return img


def make_npc_sleeper() -> Image.Image:
    """7 Crypt Sleepers (Classic 4px) — Pale shrouded lunar acolyte, moon-silver hair, serene closed eyes, ash-gray burial shroud & bronze hollow-circle clasp."""
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    px = img.load()
    skin, skin_sh, skin_hi = rgba("#d6d8df"), rgba("#b2b6c2"), rgba("#e8eaf0")
    shroud_d, shroud_m, shroud_l = rgba("#373c46"), rgba("#505764"), rgba("#727b8a")
    linen, brass, brass_hi = rgba("#9ba2ae"), rgba("#b28b44"), rgba("#d8b66c")

    # Head base: Moon-silver hair + pale serene sleeping face with CLOSED eyes!
    paint_shaded_box(px, 0, 0, 8, 8, 8, AEL_HAIR_MID, folds=False)
    fill_rect(px, 16, 0, 8, 8, skin_sh)
    for y in range(0, 8):
        for x in range(8, 16):
            px[x, y] = AEL_HAIR_HI if (y in (2, 3) and x in (9, 10, 13, 14)) else (AEL_HAIR_DARK if x in (8, 11, 15) else AEL_HAIR_MID)
    for y in range(8, 16):
        for x in range(24, 32):
            px[x, y] = AEL_HAIR_DARK if x in (24, 27, 31) else AEL_HAIR_MID

    # Front Face (8..15, 8..15)
    fill_rect(px, 8, 8, 8, 8, skin)
    for y in range(10, 16):
        px[8, y] = skin_sh
        px[15, y] = skin_sh
    for x in range(8, 16):
        px[x, 8] = AEL_HAIR_DARK if x in (8, 15) else AEL_HAIR_MID
        px[x, 9] = AEL_HAIR_HI if x in (10, 13) else AEL_HAIR_MID
    px[11, 9] = skin
    px[8, 10] = AEL_HAIR_DARK
    px[15, 10] = AEL_HAIR_DARK
    # Soft brows (y=10) & SERENE CLOSED EYELIDS (y=12 horizontal lash lines, soft eyelid above)
    px[9, 10] = AEL_HAIR_DARK
    px[10, 10] = AEL_HAIR_DARK
    px[13, 10] = AEL_HAIR_DARK
    px[14, 10] = AEL_HAIR_DARK
    px[9, 11] = skin_hi
    px[10, 11] = skin_hi
    px[13, 11] = skin_hi
    px[14, 11] = skin_hi
    # Closed eyelids
    lid_col = rgba("#586070")
    px[9, 12] = lid_col
    px[10, 12] = lid_col
    px[13, 12] = lid_col
    px[14, 12] = lid_col
    # Calm pale mouth
    px[11, 14] = rgba("#9c9ca8")
    px[12, 14] = rgba("#9c9ca8")

    # Torso: Ash-gray burial shroud robes with crossed linen wraps & weathered bronze hollow-circle clasp
    paint_shaded_box(px, 16, 16, 8, 12, 4, shroud_m, folds=True)
    # Crossed linen burial bands
    for k in range(8):
        y1 = 20 + k
        x1 = 20 + k
        x2 = 27 - k
        if y1 < 32:
            px[x1, y1] = linen
            px[x2, y1] = shroud_l
    # Weathered bronze hollow-circle clasp at chest center (x:22..25, y:21..24)
    for (cx, cy) in [(23, 21), (24, 21), (22, 22), (25, 22), (22, 23), (25, 23), (23, 24), (24, 24)]:
        px[cx, cy] = brass_hi if cy == 21 else brass
    px[23, 22] = shroud_d
    px[24, 22] = shroud_d
    px[23, 23] = shroud_d
    px[24, 23] = shroud_d
    # Shroud waist rope
    for x in range(16, 40):
        px[x, 28] = shroud_d

    paint_limbs_classic(px, shroud_m, linen, skin, shroud_d, shroud_d, barefoot=True, hem_tatter=shroud_l)

    # Jacket overlay: Draped pale ash-gray burial mantle
    for x in range(16, 40):
        px[x, 36] = shroud_l
    for y in range(37, 46):
        px[20, y] = shroud_d
        px[21, y] = linen if y % 3 == 0 else shroud_l
        px[26, y] = linen if y % 3 == 0 else shroud_l
        px[27, y] = shroud_d
    return img


def generate_npcs():
    NPC_DIR.mkdir(parents=True, exist_ok=True)
    for name, fn in [("hollis", make_npc_hollis), ("sleeper", make_npc_sleeper)]:
        img = fn()
        assert img.size == (64, 64) and img.mode == "RGBA"
        img.save(NPC_DIR / f"{name}.png", "PNG")


# ---------------------------------------------------------------------------
# 2. SUBTLE GEAR-TOOTH MOON (128x64) & TRUE WHOLE MOON (64x64) — CONTRACT §14
# ---------------------------------------------------------------------------
def generate_moons():
    RP_MC_ENV.mkdir(parents=True, exist_ok=True)
    RP_ABYSSAL_ENV.mkdir(parents=True, exist_ok=True)

    w, h = 128, 64
    canvas = np.zeros((h, w, 4), dtype=np.uint8)
    rng = np.random.default_rng(1408)
    craters = rng.normal(0.0, 1.0, (32, 32)).astype(np.float32)

    yy, xx = np.mgrid[0:32, 0:32].astype(np.float32)
    nx = (xx - 15.5) / 10.6
    ny = (yy - 15.5) / 10.6
    rr = np.sqrt(nx * nx + ny * ny)
    ang = np.arctan2(ny, nx)

    tooth_wave = np.cos(ang * 16.0)
    in_disc = rr <= 0.99
    is_micro_tooth = (rr > 0.97) & (rr <= 1.09) & (tooth_wave > 0.25)
    faint_seam = np.exp(-((rr - 0.78) ** 2) / 0.0022) * 0.065
    faint_spokes = (rr > 0.42) & (rr < 0.78) & (np.abs(np.sin(ang * 4.0)) < 0.055)

    phases = [
        (0, 0, "full"),
        (1, 0, "waning_gibbous"),
        (2, 0, "third_quarter"),
        (3, 0, "waning_crescent"),
        (0, 1, "new"),
        (1, 1, "waxing_crescent"),
        (2, 1, "first_quarter"),
        (3, 1, "waxing_gibbous"),
    ]

    for col, row, kind in phases:
        tile = np.zeros((32, 32, 4), dtype=np.float32)
        if kind == "full":
            lit = np.ones_like(nx)
        elif kind == "new":
            lit = np.full_like(nx, 0.09)
        elif kind == "waning_gibbous":
            lit = np.clip((0.38 - nx) * 2.8 + 0.5, 0.11, 1.0)
        elif kind == "third_quarter":
            lit = np.clip((-nx) * 3.2 + 0.5, 0.11, 1.0)
        elif kind == "waning_crescent":
            lit = np.clip((-0.44 - nx) * 3.2 + 0.5, 0.11, 1.0)
        elif kind == "waxing_crescent":
            lit = np.clip((nx - 0.44) * 3.2 + 0.5, 0.11, 1.0)
        elif kind == "first_quarter":
            lit = np.clip((nx) * 3.2 + 0.5, 0.11, 1.0)
        else:
            lit = np.clip((nx + 0.38) * 2.8 + 0.5, 0.11, 1.0)

        maria = 0.86 + 0.09 * np.sin(nx * 4.4 + ny * 3.8) + 0.045 * craters
        surf = np.clip(maria - faint_seam - 0.045 * faint_spokes.astype(np.float32), 0.55, 1.05)

        r_disc = 236.0 * surf * lit
        g_disc = 234.0 * surf * lit
        b_disc = 226.0 * surf * lit

        r_tooth = 216.0 * lit
        g_tooth = 206.0 * lit
        b_tooth = 184.0 * lit
        tooth_alpha = np.clip(140.0 * lit, 28.0, 152.0)

        if kind == "new":
            hollow = (rr >= 0.85) & (rr <= 0.97)
            r_disc = np.where(hollow, 68.0, 16.0)
            g_disc = np.where(hollow, 98.0, 20.0)
            b_disc = np.where(hollow, 108.0, 28.0)
            r_tooth, g_tooth, b_tooth = 58.0, 74.0, 82.0
            tooth_alpha = np.full_like(nx, 48.0)

        halo = np.exp(-np.maximum(0.0, rr - 0.96) ** 2 / 0.10) * (0.18 if kind != "new" else 0.06)
        tile[..., 0] = np.where(in_disc, r_disc, np.where(is_micro_tooth, r_tooth, 210.0 * halo))
        tile[..., 1] = np.where(in_disc, g_disc, np.where(is_micro_tooth, g_tooth, 216.0 * halo))
        tile[..., 2] = np.where(in_disc, b_disc, np.where(is_micro_tooth, b_tooth, 224.0 * halo))
        tile[..., 3] = np.where(
            in_disc,
            255.0 if kind != "new" else 220.0,
            np.where(is_micro_tooth, tooth_alpha, halo * 130.0),
        )

        x0, y0 = col * 32, row * 32
        canvas[y0:y0 + 32, x0:x0 + 32] = np.clip(tile, 0, 255).astype(np.uint8)

    gear_img = Image.fromarray(canvas, "RGBA")
    gear_img.save(RP_MC_ENV / "moon_phases.png", "PNG")
    gear_img.save(RP_ABYSSAL_ENV / "moon_phases_gear.png", "PNG")

    # True Whole Moon (64x64 RGBA) — smooth, organic, toothless
    S = 64
    ty, tx = np.mgrid[0:S, 0:S].astype(np.float32)
    tnx = (tx - 31.5) / 20.5
    tny = (ty - 31.5) / 20.5
    tr = np.sqrt(tnx * tnx + tny * tny)

    disc_alpha = np.clip((1.0 - tr) * 14.0 + 0.5, 0.0, 1.0)
    maria = (
        0.5
        + 0.25 * np.sin(tnx * 3.2 + 0.6) * np.cos(tny * 2.8 - 0.4)
        + 0.15 * np.sin(tnx * 6.5 - tny * 5.2 + 1.1)
        + 0.10 * np.cos(tnx * 11.0 + tny * 9.5)
    )
    limb = np.sqrt(np.maximum(0.0, 1.0 - np.minimum(1.0, tr * tr)))
    lum = (0.76 + 0.14 * maria) * (0.82 + 0.18 * limb)

    halo = np.exp(-np.maximum(0.0, tr - 0.96) ** 2 / 0.14) * 0.42
    t_img = np.zeros((S, S, 4), dtype=np.float32)
    t_img[..., 0] = (236.0 * lum) * disc_alpha + (196.0 * halo) * (1.0 - disc_alpha)
    t_img[..., 1] = (240.0 * lum) * disc_alpha + (218.0 * halo) * (1.0 - disc_alpha)
    t_img[..., 2] = (248.0 * lum) * disc_alpha + (242.0 * halo) * (1.0 - disc_alpha)
    t_img[..., 3] = np.maximum(disc_alpha * 255.0, halo * 200.0)
    Image.fromarray(np.clip(t_img, 0, 255).astype(np.uint8), "RGBA").save(RP_ABYSSAL_ENV / "true_moon.png", "PNG")


# ---------------------------------------------------------------------------
# 3. POLISHED CONTRACT v2.0.0 ITEM TEXTURES (16x16 RGBA)
# ---------------------------------------------------------------------------
ITEM_PAL = {
    ".": (0, 0, 0, 0),
    "K": (12, 14, 18, 255),      # abyssal black outline
    "D": (26, 30, 38, 255),      # deep slate
    "S": (48, 56, 68, 255),      # shadow steel
    "M": (82, 92, 108, 255),     # mid iron/stone
    "L": (140, 152, 170, 255),   # light silver-steel
    "W": (240, 236, 224, 255),   # bright bone/white
    "B": (196, 182, 152, 255),   # parchment ivory
    "b": (132, 114, 86, 255),    # aged parchment shadow
    "c": (74, 48, 24, 255),      # dark aged leather/bronze
    "r": (146, 100, 46, 255),    # weathered bronze
    "G": (198, 150, 74, 255),    # burnished brass
    "Y": (242, 206, 118, 255),   # bright brass/gold
    "t": (18, 86, 84, 255),      # deep sculk teal
    "T": (38, 162, 154, 255),    # sculk teal / verdigris
    "C": (96, 240, 220, 255),    # glowing cyan sculk
    "f": (64, 128, 166, 255),    # deep frost blue
    "F": (152, 222, 246, 255),   # bright frost ice
    "I": (228, 248, 255, 255),   # ice white glint
    "u": (30, 58, 104, 255),     # blueprint indigo-blue
    "U": (58, 104, 168, 255),    # blueprint mid blue
    "s": (86, 148, 218, 255),    # deep cobalt true sky
    "v": (136, 28, 40, 255),     # crimson wax
    "a": (86, 82, 78, 255),      # scorched ash
}

V2_ITEM_SPRITES: dict[str, list[str]] = {
    "hollow_circle_tag": [
        "................",
        "......KKKK......",
        ".....KY..GK.....",
        "....KGYrrGGK....",
        "...KGYrrrrrGK...",
        "...KGrDDDDrrK...",
        "...KGDYrrYDGK...",
        "...KGDr..rDGK...",
        "...KGDr..rDGK...",
        "...KGDGrrGDGK...",
        "...KGrDDDDcrK...",
        "...KGrTrrTcrK...",
        "....KGccccGK....",
        ".....KKKKKK.....",
        "................",
        "................",
    ],
    # Torn, singed Cycle 5 parchment scrap with glowing Vaelith runes & dark wax corner
    "cycle5_note": [
        "................",
        ".....KKKKKKK....",
        "....KWWWWBBaK...",
        "...KWBBbBBaaK...",
        "...KBTCCbBBaK...",
        "..KWBbBbbBBK....",
        "..KWBCCbTBbK....",
        "..KWBbBbTBbK....",
        "..KWBTCbBBbK....",
        "...KBbBBvbbK....",
        "...KBBbvvbaK....",
        "....KBBbbaK.....",
        "....KaaaaK......",
        ".....KKKK.......",
        "................",
        "................",
    ],
    # Stitched leather farmer's lunar almanac with crescent moon clasp & dog-eared bone pages
    "old_almanac": [
        "................",
        "....KKKKKKKKK...",
        "...KccrrrrrrWK..",
        "..KcGrcccccBWK..",
        "..KcGrcYYWcBWK..",
        "..KcGrcYcccBWK..",
        "..KcGrcYYWcBWK..",
        "..KcGrcccccBWK..",
        "..KcGrcbBbcbWK..",
        "..KcGrcbBbcBWK..",
        "..KcGrcccccBWK..",
        "..KccrrrrrrbWK..",
        "...KWWWWWWWWK...",
        "....KKKKKKKK....",
        "................",
        "................",
    ],
    # Rolled-corner Create technical blueprint with cyan compass drafting circles
    "brass_compass_blueprint": [
        "................",
        "..KKKKKKKKKKKK..",
        ".KuuuuuuuuuBWWK.",
        ".KuUUIWWIIuBWWK.",
        ".KuUIuuuuIUuKK..",
        ".KuUuuIYYuuUuK..",
        ".KuIuYCIYIuUuK..",
        ".KuUuuIYYuuUuK..",
        ".KuUIuuuuIUuUK..",
        ".KuUUIWWIIuUUK..",
        ".KuUWUuuUWUuUK..",
        ".KuuuuuuuuuuuK..",
        "..KKKKKKKKKKKK..",
        "................",
        "................",
        "................",
    ],
    # Burnished Create brass compass with sculk-teal needle pointing to the Core
    "brass_compass": [
        "................",
        "......KKKK......",
        ".....KYYYYK.....",
        "....KKYGGYKK....",
        "...KGYDDDDYGK...",
        "..KGYDDCCDDYGK..",
        "..KGYDDCWDDYGK..",
        "..KGYDDTTDDYGK..",
        "..KGYDDrrDDYGK..",
        "..KGYDDDDDDGGK..",
        "...KGGrrrrGGK...",
        "....KKGGGGKK....",
        ".....KKKKKK.....",
        "................",
        "................",
        "................",
    ],
    # Curved Gothic frosted silver chalice with rising pale-ice mercy draught wisps
    "ines_mercy_cup": [
        "................",
        "......I..F......",
        ".......FI.......",
        "..KKKKKKKKKKKK..",
        ".KLIIIIIIIIIIKL.",
        "..KLFFFFFFFFLK..",
        "..KMfFFIIFFfMK..",
        "...KMffffffMK...",
        "....KSMMMMSK....",
        ".....KSLSK......",
        "......KMK.......",
        ".....KLLLK......",
        "....KMMMMMK.....",
        "...KLLLLLLLK....",
        "...KKKKKKKKK....",
        "................",
    ],
    # Slender crystalline frost-silver apothecary needle with glowing ice shaft & dark wrapped grip
    "ines_frost_needle": [
        "................",
        ".............KK.",
        "............KIK.",
        "...........KIFK.",
        "..........KIFK..",
        ".........KIFK...",
        "........KIFK....",
        ".......KIFK.....",
        "......KFFK......",
        ".....KLLK.......",
        "....KDSK........",
        "...KDLWK........",
        "..KDDDK.........",
        "..KLLK..........",
        "..KKK...........",
        "................",
    ],
    # Veyra mechanical brass-and-obsidian siphon extractor with glowing sculk chamber
    "core_extractor": [
        "................",
        "............KK..",
        "...........KLLK.",
        "..........KLKK..",
        "........KKYKK...",
        ".......KGYGGK...",
        "......KGTCCGK...",
        ".....KGTICGGK...",
        "....KGtTTGGK....",
        "...KGDttGDK.....",
        "..KGGDDDDK......",
        ".KGYGKKDK.......",
        ".KGGK..K........",
        "..KK............",
        "................",
        "................",
    ],
    # Ethereal teardrop crystal prism holding deep cobalt true sky & bright twinkling stars
    "sky_memory": [
        "................",
        ".......KK.......",
        "......KIIK......",
        ".....KIssIK.....",
        "....KIsWssIK....",
        "...KIssssFIK....",
        "..KIsWssIIsIK...",
        "..KIsssWIIsIK...",
        "..KIFssWWssFK...",
        "...KIFssssFK....",
        "....KIFffFK.....",
        ".....KIIFK......",
        "......KIK.......",
        ".......K........",
        "................",
        "................",
    ],
    # Hovering glowing spirit core ringed by fractured tarnished-brass cage arcs
    "boss_core": [
        "................",
        ".....KKKKKK.....",
        "...KKGYYYYGKK...",
        "..KYDtCCCCtDYK..",
        "..KGtCWWWWCtGK..",
        ".KYtCWIIIIWCtYK.",
        ".KGtCWICCIWCtGK.",
        ".KYtCWIIIIWCtYK.",
        "..KGtCWWWWCtGK..",
        "..KYDtCCCCtDYK..",
        "...KKGrrrrGKK...",
        ".....KKKKKK.....",
        "................",
        "................",
        "................",
        "................",
    ],
}


def generate_v2_items():
    ITEM_DIR.mkdir(parents=True, exist_ok=True)
    for item_id, rows in V2_ITEM_SPRITES.items():
        render_16_grid(rows, ITEM_PAL).save(ITEM_DIR / f"{item_id}.png", "PNG")
    render_16_grid(V2_ITEM_SPRITES["hollow_circle_tag"], ITEM_PAL).save(ITEM_DIR / "vessel_zero_tag.png", "PNG")


# ---------------------------------------------------------------------------
# 4. SCULPTED 3D BLOCK MODELS, BLOCKSTATES & HAND-CRAFTED BLOCK TEXTURES (22 BLOCKS)
# ---------------------------------------------------------------------------
COFFIN_PHASES = [
    (0, "full",            "full",            (232, 204, 134)),
    (1, "waning_gibbous",  "waning_gibbous",  (142, 202, 222)),
    (2, "third_quarter",   "third_quarter",   (216, 170, 92)),
    (3, "waning_crescent", "waning_crescent", (188, 220, 238)),
    (4, "new_hollow",      "new",             (84, 224, 206)),   # abyssal:coffin_new
    (5, "waxing_crescent", "waxing_crescent", (186, 138, 228)),
    (6, "first_quarter",   "first_quarter",   (220, 132, 118)),
    (7, "waxing_gibbous",  "waxing_gibbous",  (136, 214, 200)),
]


def _make_chiseled_stone(seed: int, bronze_trim: bool = False) -> np.ndarray:
    """Crisp top-left lit, bottom-right shadowed chiseled deepslate tomb slab (no flat noisy soup)."""
    rng = np.random.default_rng(seed)
    arr = np.zeros((16, 16, 4), dtype=np.uint8)
    for y in range(16):
        for x in range(16):
            grain = int(rng.integers(-3, 4))
            if x in (0, 15) or y in (0, 15):
                arr[y, x] = [13, 15, 21, 255]
            elif x == 1 or y == 1:
                arr[y, x] = [74, 66, 48, 255] if bronze_trim else [60, 66, 76, 255]   # top-left bevel highlight
            elif x == 14 or y == 14:
                arr[y, x] = [40, 34, 24, 255] if bronze_trim else [24, 28, 36, 255]   # bottom-right bevel shadow
            elif x in (2, 13) or y in (2, 13):
                arr[y, x] = [18, 21, 28, 255]  # recessed chisel channel
            else:
                base = 34 + grain - (y // 4)
                arr[y, x] = [base, base + 3, base + 8, 255]
    # Subtle carved corner studs
    for (cx, cy) in [(2, 2), (13, 2), (2, 13), (13, 13)]:
        arr[cy, cx] = [164, 130, 62, 255] if bronze_trim else [74, 80, 92, 255]
    return arr


def generate_coffins():
    COFFIN_DIR.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(808)

    # Coffin side: Gothic stone pilasters, beveled top/bottom ledges, tarnished brass corner studs
    side = np.zeros((16, 16, 4), dtype=np.uint8)
    for y in range(16):
        for x in range(16):
            g = int(rng.integers(-2, 3))
            if y in (0, 15) or x in (0, 15):
                side[y, x] = [13, 15, 21, 255]
            elif y == 1 or y == 13:
                side[y, x] = [62, 68, 78, 255]
            elif y == 2 or y == 14:
                side[y, x] = [22, 26, 34, 255]
            elif x in (4, 11) and 3 <= y <= 12:
                side[y, x] = [19, 22, 29, 255]
            elif x in (3, 12) and 3 <= y <= 12:
                side[y, x] = [48, 53, 62, 255]
            else:
                b = 33 + g
                side[y, x] = [b, b + 3, b + 7, 255]
    for (rx, ry) in [(2, 4), (13, 4), (2, 11), (13, 11)]:
        side[ry, rx] = [168, 132, 62, 255]
    Image.fromarray(side, "RGBA").save(COFFIN_DIR / "coffin_side.png", "PNG")

    end = _make_chiseled_stone(809, bronze_trim=False)
    for y in range(5, 11):
        for x in range(5, 11):
            if x == 5 or y == 5:
                end[y, x] = [20, 24, 32, 255]
            elif x == 10 or y == 10:
                end[y, x] = [56, 62, 72, 255]
            else:
                end[y, x] = [34, 38, 46, 255]
    Image.fromarray(end, "RGBA").save(COFFIN_DIR / "coffin_end.png", "PNG")

    inside = np.zeros((16, 16, 4), dtype=np.uint8)
    for y in range(16):
        for x in range(16):
            if x in (0, 15) or y in (0, 15):
                inside[y, x] = [36, 40, 48, 255]
            elif x in (1, 14) or y in (1, 14):
                inside[y, x] = [16, 18, 24, 255]
            else:
                n = int(rng.integers(15, 23))
                dust = 14 if (x + y) % 5 == 0 else 0
                inside[y, x] = [n + dust, n + 2 + dust, n + 5 + dust, 255]
    Image.fromarray(inside, "RGBA").save(COFFIN_DIR / "coffin_inside.png", "PNG")

    # 8 Beveled Chiseled-Relief Moon-Phase Coffin Lids + Sculpted 5-Element Gothic Sarcophagus Models
    yy, xx = np.mgrid[0:16, 0:16].astype(np.float32)
    nx = (xx - 7.5) / 4.4
    ny = (yy - 7.5) / 4.4
    rr = np.sqrt(nx * nx + ny * ny)

    for idx, file_slug, block_slug, tint in COFFIN_PHASES:
        central = (file_slug == "new_hollow")
        lid = _make_chiseled_stone(900 + idx, bronze_trim=central)
        tr, tg, tb = tint
        for y in range(3, 13):
            for x in range(3, 13):
                r = float(rr[y, x])
                if r > 1.15:
                    continue
                # Top-left directional relief factor
                relief = 1.10 - 0.18 * ((nx[y, x] + ny[y, x]) * 0.5)
                if central:
                    if 0.68 <= r <= 1.05:
                        lid[y, x] = [
                            min(255, int(tr * 0.85 * relief)),
                            min(255, int(tg * 0.85 * relief)),
                            min(255, int(tb * 0.85 * relief)),
                            255,
                        ]
                    elif 0.50 <= r < 0.68:
                        lid[y, x] = [10, 14, 18, 255]
                    elif r < 0.50:
                        lid[y, x] = [20, 24, 31, 255]
                    elif 1.05 < r <= 1.15:
                        lid[y, x] = [12, 16, 22, 255]
                else:
                    if r <= 0.98:
                        vx = float(nx[y, x])
                        lit = (
                            (file_slug == "full")
                            or (file_slug == "waning_gibbous" and vx <= 0.38)
                            or (file_slug == "third_quarter" and vx <= 0.0)
                            or (file_slug == "waning_crescent" and vx <= -0.35)
                            or (file_slug == "waxing_crescent" and vx >= 0.35)
                            or (file_slug == "first_quarter" and vx >= 0.0)
                            or (file_slug == "waxing_gibbous" and vx >= -0.38)
                        )
                        if lit:
                            cr = min(255, int((156 + (tr - 156) * 0.58) * relief))
                            cg = min(255, int((150 + (tg - 150) * 0.58) * relief))
                            cb = min(255, int((142 + (tb - 142) * 0.58) * relief))
                            lid[y, x] = [cr, cg, cb, 255]
                        else:
                            lid[y, x] = [14, 17, 23, 255]
                    elif 0.98 < r <= 1.15:
                        lid[y, x] = [13, 16, 22, 255]

        lid_rel = f"coffin_lid_{idx}_{file_slug}"
        Image.fromarray(lid, "RGBA").save(COFFIN_DIR / f"{lid_rel}.png", "PNG")

        # Multi-element sculpted Gothic stone sarcophagus:
        #   1) Stepped base plinth [0,0,0]-[16,2,16]
        #   2) Tapered tomb body [1,2,1]-[15,10,15]
        #   3) Heavy beveled lid cornice [0,10,0]-[16,13,16]
        #   4) Raised carved moon-phase stone inlay tablet [2,13,2]-[14,14,14]
        block_id = f"coffin_{block_slug}"
        model = {
            "parent": "minecraft:block/block",
            "textures": {
                "particle": "abyssal:block/coffin/coffin_side",
                "lid": f"abyssal:block/coffin/{lid_rel}",
                "side": "abyssal:block/coffin/coffin_side",
                "end": "abyssal:block/coffin/coffin_end",
                "bottom": "abyssal:block/coffin/coffin_inside",
            },
            "elements": [
                {
                    "from": [0, 0, 0],
                    "to": [16, 2, 16],
                    "faces": {
                        "down":  {"uv": [0, 0, 16, 16], "texture": "#bottom", "cullface": "down"},
                        "up":    {"uv": [0, 0, 16, 16], "texture": "#end"},
                        "north": {"uv": [0, 14, 16, 16], "texture": "#end"},
                        "south": {"uv": [0, 14, 16, 16], "texture": "#end"},
                        "west":  {"uv": [0, 14, 16, 16], "texture": "#side"},
                        "east":  {"uv": [0, 14, 16, 16], "texture": "#side"},
                    },
                },
                {
                    "from": [1, 2, 1],
                    "to": [15, 10, 15],
                    "faces": {
                        "north": {"uv": [1, 4, 15, 12], "texture": "#end"},
                        "south": {"uv": [1, 4, 15, 12], "texture": "#end"},
                        "west":  {"uv": [1, 4, 15, 12], "texture": "#side"},
                        "east":  {"uv": [1, 4, 15, 12], "texture": "#side"},
                    },
                },
                {
                    "from": [0, 10, 0],
                    "to": [16, 13, 16],
                    "faces": {
                        "down":  {"uv": [0, 0, 16, 16], "texture": "#bottom"},
                        "up":    {"uv": [0, 0, 16, 16], "texture": "#lid"},
                        "north": {"uv": [0, 0, 16, 3], "texture": "#end"},
                        "south": {"uv": [0, 0, 16, 3], "texture": "#end"},
                        "west":  {"uv": [0, 0, 16, 3], "texture": "#side"},
                        "east":  {"uv": [0, 0, 16, 3], "texture": "#side"},
                    },
                },
                {
                    "from": [2, 13, 2],
                    "to": [14, 14, 14],
                    "faces": {
                        "up":    {"uv": [2, 2, 14, 14], "texture": "#lid"},
                        "north": {"uv": [2, 2, 14, 3], "texture": "#end"},
                        "south": {"uv": [2, 2, 14, 3], "texture": "#end"},
                        "west":  {"uv": [2, 2, 14, 3], "texture": "#side"},
                        "east":  {"uv": [2, 2, 14, 3], "texture": "#side"},
                    },
                },
            ],
        }
        write_json_nobom(KUBE_MODELS_BLOCK / f"{block_id}.json", model)
        write_json_nobom(KUBE_BLOCKSTATES / f"{block_id}.json", {"variants": {"": {"model": f"abyssal:block/{block_id}"}}})
        write_json_nobom(KUBE_MODELS_ITEM / f"{block_id}.json", {"parent": f"abyssal:block/{block_id}"})


# Distinct hand-drawn 16x16 heraldic pixel emblems for each of the 6 God Seals!
SEAL_SPRITES: dict[str, tuple[dict[str, tuple[int, int, int, int]], list[str]]] = {
    # Aureth: Radiant 8-rayed False Sun / Solar Eye
    "aureth": (
        {"K": (13, 15, 21, 255), "S": (30, 34, 42, 255), "B": (58, 52, 40, 255), "g": (162, 122, 48, 255), "G": (228, 186, 86, 255), "Y": (254, 236, 162, 255), "d": (18, 20, 26, 255)},
        [
            "KKKKKKKKKKKKKKKK",
            "KBBBBBBBBBBBBBBK",
            "KBdddddggdddddBK",
            "KBdSdddGGdddSdBK",
            "KBdgdSGYGSdgdSBK",
            "KBddGGYYYYGGddBK",
            "KBddGYdYYdYGddBK",
            "KBgGYYdKKdYYGgBK",
            "KBgGYYdKKdYYGgBK",
            "KBddGYdYYdYGddBK",
            "KBddGGYYYYGGddBK",
            "KBdgdSGYGSdgdSBK",
            "KBdSdddGGdddSdBK",
            "KBdddddggdddddBK",
            "KBBBBBBBBBBBBBBK",
            "KKKKKKKKKKKKKKKK",
        ],
    ),
    # Thalor: Abyssal Trident & Crashing Sea Wave
    "thalor": (
        {"K": (13, 15, 21, 255), "S": (28, 34, 44, 255), "B": (44, 58, 68, 255), "t": (32, 108, 138, 255), "T": (68, 174, 212, 255), "C": (154, 234, 248, 255), "d": (18, 22, 28, 255)},
        [
            "KKKKKKKKKKKKKKKK",
            "KBBBBBBBBBBBBBBK",
            "KBddddddddddddBK",
            "KBddCddCCddCddBK",
            "KBddTddTTddTddBK",
            "KBddTddTTddTddBK",
            "KBddtTTCCtTtddBK",
            "KBdddttTTttdddBK",
            "KBdddddTTdddddBK",
            "KBdCtddTTddtCdBK",
            "KBdTTttTTttTTdBK",
            "KBddtTTCCtTtddBK",
            "KBddddtTTtddddBK",
            "KBddddddddddddBK",
            "KBBBBBBBBBBBBBBK",
            "KKKKKKKKKKKKKKKK",
        ],
    ),
    # Veyra: 8-Tooth Furnace Cogwheel with Glowing Ember Core
    "veyra": (
        {"K": (13, 15, 21, 255), "S": (32, 32, 38, 255), "B": (62, 50, 38, 255), "r": (144, 72, 28, 255), "G": (214, 146, 56, 255), "o": (244, 128, 36, 255), "Y": (254, 216, 118, 255), "d": (18, 18, 22, 255)},
        [
            "KKKKKKKKKKKKKKKK",
            "KBBBBBBBBBBBBBBK",
            "KBdddddGGdddddBK",
            "KBddGddGGddGddBK",
            "KBdGGGGrrGGGGdBK",
            "KBddGrroorrGddBK",
            "KBddGroYYorGddBK",
            "KBGGroYddYorGGBK",
            "KBGGroYddYorGGBK",
            "KBddGroYYorGddBK",
            "KBddGrroorrGddBK",
            "KBdGGGGrrGGGGdBK",
            "KBddGddGGddGddBK",
            "KBdddddGGdddddBK",
            "KBBBBBBBBBBBBBBK",
            "KKKKKKKKKKKKKKKK",
        ],
    ),
    # Nyxar: 6-Point Frozen Frost Crystal / Ice Star
    "nyxar": (
        {"K": (13, 15, 21, 255), "S": (28, 34, 44, 255), "B": (48, 60, 72, 255), "f": (72, 138, 174, 255), "F": (146, 218, 244, 255), "I": (228, 248, 255, 255), "d": (18, 22, 28, 255)},
        [
            "KKKKKKKKKKKKKKKK",
            "KBBBBBBBBBBBBBBK",
            "KBdddddIIdddddBK",
            "KBddFddFFddFddBK",
            "KBdddFfFFfFdddBK",
            "KBdFddFIIFddFdBK",
            "KBddffIffIffddBK",
            "KBIIFFfIIfFFIIBK",
            "KBIIFFfIIfFFIIBK",
            "KBddffIffIffddBK",
            "KBdFddFIIFddFdBK",
            "KBdddFfFFfFdddBK",
            "KBddFddFFddFddBK",
            "KBdddddIIdddddBK",
            "KBBBBBBBBBBBBBBK",
            "KKKKKKKKKKKKKKKK",
        ],
    ),
    # Kaelen: Dream Veil Eye & Twin Crescents
    "kaelen": (
        {"K": (13, 15, 21, 255), "S": (30, 26, 40, 255), "B": (58, 46, 72, 255), "p": (112, 64, 156, 255), "P": (178, 114, 232, 255), "W": (236, 220, 252, 255), "d": (18, 16, 26, 255)},
        [
            "KKKKKKKKKKKKKKKK",
            "KBBBBBBBBBBBBBBK",
            "KBddddppppddddBK",
            "KBddpPPWWPPpddBK",
            "KBdPPddppddPPdBK",
            "KBdPddPPPPddPdBK",
            "KBpddPPWWPPddpBK",
            "KBpdPPWddWPPdpBK",
            "KBpdPPWddWPPdpBK",
            "KBpddPPWWPPddpBK",
            "KBdPddPPPPddPdBK",
            "KBdPPddppddPPdBK",
            "KBddpPPWWPPpddBK",
            "KBddddppppddddBK",
            "KBBBBBBBBBBBBBBK",
            "KKKKKKKKKKKKKKKK",
        ],
    ),
    # Sereth: Bound Hearth-Flame & Oath Ring
    "sereth": (
        {"K": (13, 15, 21, 255), "S": (34, 26, 30, 255), "B": (68, 42, 44, 255), "v": (128, 28, 38, 255), "V": (204, 58, 68, 255), "Y": (244, 198, 108, 255), "d": (20, 16, 20, 255)},
        [
            "KKKKKKKKKKKKKKKK",
            "KBBBBBBBBBBBBBBK",
            "KBddddvVVvddddBK",
            "KBddvVVYYVVvddBK",
            "KBdvVddYYddVvdBK",
            "KBdVdVYYYYVdVdBK",
            "KBdVdVVVVVVdVdBK",
            "KBvVddVVVVddVvBK",
            "KBvVdddVVdddVvBK",
            "KBdVddvVVvddVdBK",
            "KBdVdvVYYVvdVdBK",
            "KBdvVVYddYVVvdBK",
            "KBddvVVVVVVvddBK",
            "KBddddvvvvddddBK",
            "KBBBBBBBBBBBBBBK",
            "KKKKKKKKKKKKKKKK",
        ],
    ),
}


def generate_other_v2_blocks():
    BLOCK_DIR.mkdir(parents=True, exist_ok=True)

    # 4A. tally_wall (count=7..15) — Deeply scratched bone-white fingernail tally groups with bevel recess
    tally_variants = {}
    for cnt in range(7, 16):
        arr = _make_chiseled_stone(1100 + cnt, bronze_trim=False)
        for i in range(cnt):
            row = i // 5
            col = i % 5
            sx = 3 + col * 2 + (1 if col >= 4 else 0)
            sy = 3 + row * 4
            if sx < 14 and sy + 2 < 14:
                # Dark gouged shadow to left + bright scratched limestone edge
                if sx - 1 >= 2:
                    arr[sy, sx - 1] = [14, 16, 22, 255]
                    arr[sy + 1, sx - 1] = [14, 16, 22, 255]
                arr[sy, sx] = [208, 200, 184, 255]
                arr[sy + 1, sx] = [176, 168, 152, 255]
                arr[sy + 2, sx] = [132, 126, 114, 255]
                if col == 4 and sx - 7 >= 2:
                    for k in range(4):
                        arr[sy + (k % 3), sx - 7 + k * 2] = [224, 208, 174, 255]
        img = Image.fromarray(arr, "RGBA")
        img.save(BLOCK_DIR / f"tally_wall_{cnt}.png", "PNG")
        if cnt == 7:
            img.save(BLOCK_DIR / "tally_wall.png", "PNG")
        write_json_nobom(KUBE_MODELS_BLOCK / f"tally_wall_{cnt}.json", {
            "parent": "minecraft:block/cube_all",
            "textures": {"all": f"abyssal:block/tally_wall_{cnt}"},
        })
        tally_variants[f"count={cnt}"] = {"model": f"abyssal:block/tally_wall_{cnt}"}

    write_json_nobom(KUBE_BLOCKSTATES / "tally_wall.json", {"variants": tally_variants})
    write_json_nobom(KUBE_MODELS_ITEM / "tally_wall.json", {"parent": "abyssal:block/tally_wall_7"})

    # 4B. seal_door — Sculpted multi-element heavy obsidian vault slab with recessed lock frame & brass bands
    sd = _make_chiseled_stone(1200, bronze_trim=True)
    for y in range(2, 14):
        sd[y, 7] = [16, 20, 26, 255]
        sd[y, 8] = [16, 20, 26, 255]
    for (gx, gy) in [(4, 4), (11, 4), (3, 8), (12, 8), (4, 11), (11, 11)]:
        sd[gy, gx] = [208, 164, 78, 255]
    for (rx, ry) in [(7, 6), (8, 6), (6, 7), (9, 7), (6, 8), (9, 8), (7, 9), (8, 9)]:
        sd[ry, rx] = [80, 224, 208, 255]
    Image.fromarray(sd, "RGBA").save(BLOCK_DIR / "seal_door.png", "PNG")
    write_json_nobom(KUBE_MODELS_BLOCK / "seal_door.json", {
        "parent": "minecraft:block/block",
        "textures": {"particle": "abyssal:block/seal_door", "door": "abyssal:block/seal_door", "trim": "abyssal:block/coffin/coffin_side"},
        "elements": [
            {
                "from": [0, 0, 1],
                "to": [16, 16, 15],
                "faces": {f: {"uv": [0, 0, 16, 16], "texture": "#door"} for f in ["down", "up", "north", "south", "west", "east"]},
            },
            {
                "from": [1, 1, 0],
                "to": [15, 15, 16],
                "faces": {
                    "north": {"uv": [1, 1, 15, 15], "texture": "#door"},
                    "south": {"uv": [1, 1, 15, 15], "texture": "#door"},
                    "up":    {"uv": [1, 0, 15, 16], "texture": "#trim"},
                    "down":  {"uv": [1, 0, 15, 16], "texture": "#trim"},
                    "west":  {"uv": [0, 1, 16, 15], "texture": "#trim"},
                    "east":  {"uv": [0, 1, 16, 15], "texture": "#trim"},
                },
            },
        ],
    })
    write_json_nobom(KUBE_BLOCKSTATES / "seal_door.json", {"variants": {"": {"model": "abyssal:block/seal_door"}}})
    write_json_nobom(KUBE_MODELS_ITEM / "seal_door.json", {"parent": "abyssal:block/seal_door"})

    # 4C. 6 Distinct God Seals (hand-drawn heraldic emblems + sculpted bas-relief 3D tablet models!)
    for idx, (gid, (pal, rows)) in enumerate(SEAL_SPRITES.items()):
        intact_img = render_16_grid(rows, pal)
        intact_img.save(BLOCK_DIR / f"seal_{gid}.png", "PNG")

        # Shattered extinguished variant: dimmed desaturated emblem + jagged deep fracture crack
        arr = np.array(intact_img, dtype=np.float32)
        arr[2:14, 2:14, :3] *= 0.30
        broken_arr = np.clip(arr, 0, 255).astype(np.uint8)
        for k in range(2, 14):
            cx = k
            cy = min(14, max(1, k + (1 if k % 3 == 0 else -1 if k % 4 == 0 else 0)))
            broken_arr[cy, cx] = [7, 9, 13, 255]
            if cx + 1 < 15:
                broken_arr[cy, cx + 1] = [15, 18, 24, 255]
            if cy + 1 < 15 and k in (5, 8, 11):
                broken_arr[cy + 1, max(1, cx - 1)] = [9, 11, 16, 255]
        Image.fromarray(broken_arr, "RGBA").save(BLOCK_DIR / f"seal_{gid}_broken.png", "PNG")

        # Sculpted bas-relief seal model: recessed stone core [1,1,1]-[15,15,15] + protruding stone outer frame + raised carved medallion relief
        def _seal_model(tex_id: str, broken: bool) -> dict:
            elements = [
                {
                    "from": [0.5, 0.5, 0.5],
                    "to": [15.5, 15.5, 15.5],
                    "faces": {f: {"uv": [0, 0, 16, 16], "texture": "#stone"} for f in ["down", "up", "north", "south", "west", "east"]},
                },
                {
                    "from": [2, 2, 0],
                    "to": [14, 14, 16],
                    "faces": {
                        "north": {"uv": [2, 2, 14, 14], "texture": "#emblem"},
                        "south": {"uv": [2, 2, 14, 14], "texture": "#emblem"},
                        "up":    {"uv": [2, 0, 14, 16], "texture": "#stone"},
                        "down":  {"uv": [2, 0, 14, 16], "texture": "#stone"},
                        "west":  {"uv": [0, 2, 16, 14], "texture": "#stone"},
                        "east":  {"uv": [0, 2, 16, 14], "texture": "#stone"},
                    },
                },
                {
                    "from": [0, 2, 2],
                    "to": [16, 14, 14],
                    "faces": {
                        "west":  {"uv": [2, 2, 14, 14], "texture": "#emblem"},
                        "east":  {"uv": [2, 2, 14, 14], "texture": "#emblem"},
                        "up":    {"uv": [0, 2, 16, 14], "texture": "#stone"},
                        "down":  {"uv": [0, 2, 16, 14], "texture": "#stone"},
                        "north": {"uv": [0, 2, 16, 14], "texture": "#stone"},
                        "south": {"uv": [0, 2, 16, 14], "texture": "#stone"},
                    },
                },
            ]
            if not broken:
                # Top brass emblem cap when seal is intact & glowing
                elements.append({
                    "from": [2, 15.5, 2],
                    "to": [14, 16, 14],
                    "faces": {
                        "up":    {"uv": [2, 2, 14, 14], "texture": "#emblem"},
                        "north": {"uv": [2, 0, 14, 1], "texture": "#emblem"},
                        "south": {"uv": [2, 0, 14, 1], "texture": "#emblem"},
                        "west":  {"uv": [2, 0, 14, 1], "texture": "#emblem"},
                        "east":  {"uv": [2, 0, 14, 1], "texture": "#emblem"},
                    },
                })
            return {
                "parent": "minecraft:block/block",
                "textures": {
                    "particle": f"abyssal:block/{tex_id}",
                    "emblem": f"abyssal:block/{tex_id}",
                    "stone": "abyssal:block/coffin/coffin_side",
                },
                "elements": elements,
            }

        write_json_nobom(KUBE_MODELS_BLOCK / f"seal_{gid}.json", _seal_model(f"seal_{gid}", False))
        write_json_nobom(KUBE_MODELS_BLOCK / f"seal_{gid}_broken.json", _seal_model(f"seal_{gid}_broken", True))
        write_json_nobom(KUBE_BLOCKSTATES / f"seal_{gid}.json", {
            "variants": {
                "broken=false": {"model": f"abyssal:block/seal_{gid}"},
                "broken=true":  {"model": f"abyssal:block/seal_{gid}_broken"},
            }
        })
        write_json_nobom(KUBE_MODELS_ITEM / f"seal_{gid}.json", {"parent": f"abyssal:block/seal_{gid}"})

    # 4D. heart_lever — Wren's sculpted brass clockwork heart housing + geared side flange + crimson/brass lever pommel
    hl = _make_chiseled_stone(1400, bronze_trim=True)
    for y in range(3, 13):
        for x in range(3, 13):
            if x in (3, 12) or y in (3, 12):
                hl[y, x] = [194, 148, 66, 255]
            else:
                hl[y, x] = [122, 88, 38, 255]
    for y in range(5, 11):
        for x in range(5, 8):
            hl[y, x] = [244, 212, 124, 255]
        for x in range(8, 11):
            hl[y, x] = [22, 20, 24, 255]
    Image.fromarray(hl, "RGBA").save(BLOCK_DIR / "heart_lever.png", "PNG")
    write_json_nobom(KUBE_MODELS_BLOCK / "heart_lever.json", {
        "parent": "minecraft:block/block",
        "textures": {
            "particle": "abyssal:block/heart_lever",
            "brass": "abyssal:block/heart_lever",
            "stone": "abyssal:block/coffin/coffin_side",
            "core": "abyssal:block/machine_core",
        },
        "elements": [
            {
                "from": [3, 0, 3],
                "to": [13, 2, 13],
                "faces": {f: {"uv": [2, 2, 14, 14], "texture": "#stone"} for f in ["down", "up", "north", "south", "west", "east"]},
            },
            {
                "from": [4, 2, 4],
                "to": [12, 5, 12],
                "faces": {f: {"uv": [3, 3, 13, 13], "texture": "#brass"} for f in ["down", "up", "north", "south", "west", "east"]},
            },
            {
                "from": [6, 4, 6.5],
                "to": [10, 7, 9.5],
                "faces": {f: {"uv": [4, 4, 12, 12], "texture": "#stone"} for f in ["down", "up", "north", "south", "west", "east"]},
            },
            {
                "from": [7.2, 5, 7.2],
                "to": [8.8, 13.5, 8.8],
                "rotation": {"origin": [8, 5, 8], "axis": "x", "angle": -22.5},
                "faces": {f: {"uv": [3, 3, 5, 13], "texture": "#brass"} for f in ["down", "up", "north", "south", "west", "east"]},
            },
            {
                "from": [6.5, 13, 6.5],
                "to": [9.5, 15.2, 9.5],
                "rotation": {"origin": [8, 5, 8], "axis": "x", "angle": -22.5},
                "faces": {f: {"uv": [1, 1, 4, 4], "texture": "#core"} for f in ["down", "up", "north", "south", "west", "east"]},
            },
        ],
    })
    write_json_nobom(KUBE_BLOCKSTATES / "heart_lever.json", {"variants": {"": {"model": "abyssal:block/heart_lever"}}})
    write_json_nobom(KUBE_MODELS_ITEM / "heart_lever.json", {"parent": "abyssal:block/heart_lever"})

    # 4E. ledger_table — Sculpted 3D Gothic Stone Altar Pedestal + Raised Open 3D Cycle Book ("Sổ Chu Kỳ")!
    lt_top = _make_chiseled_stone(1410, bronze_trim=True)
    for y in range(3, 13):
        for x in range(2, 14):
            if x in (2, 13) or y in (3, 12):
                lt_top[y, x] = [76, 42, 24, 255]
            elif x in (7, 8):
                lt_top[y, x] = [118, 98, 74, 255]
            else:
                lt_top[y, x] = [62, 50, 44, 255] if (y in (5, 7, 9, 11) and x not in (3, 12)) else [220, 206, 174, 255]
    lt_side = _make_chiseled_stone(1411, bronze_trim=True)
    for x in range(2, 14):
        lt_side[3, x] = [188, 144, 66, 255]
        lt_side[12, x] = [188, 144, 66, 255]
    Image.fromarray(lt_top, "RGBA").save(BLOCK_DIR / "ledger_table_top.png", "PNG")
    Image.fromarray(lt_side, "RGBA").save(BLOCK_DIR / "ledger_table_side.png", "PNG")
    Image.fromarray(lt_top, "RGBA").save(BLOCK_DIR / "ledger_table.png", "PNG")
    write_json_nobom(KUBE_MODELS_BLOCK / "ledger_table.json", {
        "parent": "minecraft:block/block",
        "textures": {
            "particle": "abyssal:block/ledger_table_side",
            "top": "abyssal:block/ledger_table_top",
            "side": "abyssal:block/ledger_table_side",
        },
        "elements": [
            # Stepped stone base
            {
                "from": [1, 0, 1],
                "to": [15, 2, 15],
                "faces": {f: {"uv": [1, 13, 15, 15], "texture": "#side"} for f in ["down", "up", "north", "south", "west", "east"]},
            },
            # Central carved pedestal column
            {
                "from": [4, 2, 4],
                "to": [12, 10, 12],
                "faces": {f: {"uv": [4, 4, 12, 12], "texture": "#side"} for f in ["north", "south", "west", "east"]},
            },
            # Wide beveled altar tabletop
            {
                "from": [0, 10, 0],
                "to": [16, 13, 16],
                "faces": {
                    "down":  {"uv": [0, 0, 16, 16], "texture": "#side"},
                    "up":    {"uv": [0, 0, 16, 16], "texture": "#side"},
                    "north": {"uv": [0, 1, 16, 4], "texture": "#side"},
                    "south": {"uv": [0, 1, 16, 4], "texture": "#side"},
                    "west":  {"uv": [0, 1, 16, 4], "texture": "#side"},
                    "east":  {"uv": [0, 1, 16, 4], "texture": "#side"},
                },
            },
            # Slanted open 3D Cycle Book ("Sổ Chu Kỳ") resting on altar!
            {
                "from": [2, 13, 3],
                "to": [14, 15.2, 13],
                "rotation": {"origin": [8, 13, 8], "axis": "x", "angle": 22.5},
                "faces": {
                    "up":    {"uv": [2, 3, 14, 13], "texture": "#top"},
                    "down":  {"uv": [2, 3, 14, 13], "texture": "#top"},
                    "north": {"uv": [2, 3, 14, 4], "texture": "#top"},
                    "south": {"uv": [2, 12, 14, 13], "texture": "#top"},
                    "west":  {"uv": [2, 3, 3, 13], "texture": "#top"},
                    "east":  {"uv": [13, 3, 14, 13], "texture": "#top"},
                },
            },
        ],
    })
    write_json_nobom(KUBE_BLOCKSTATES / "ledger_table.json", {"variants": {"": {"model": "abyssal:block/ledger_table"}}})
    write_json_nobom(KUBE_MODELS_ITEM / "ledger_table.json", {"parent": "abyssal:block/ledger_table"})

    # 4F. eighth_axle — Sculpted 3D Empty Mechanical Brass-and-Deepslate 8th Axle Seat (TRUE recessed well!)
    ea_top = _make_chiseled_stone(1420, bronze_trim=True)
    yy, xx = np.mgrid[0:16, 0:16].astype(np.float32)
    rr = np.sqrt(((xx - 7.5) / 5.5) ** 2 + ((yy - 7.5) / 5.5) ** 2)
    for y in range(16):
        for x in range(16):
            r = float(rr[y, x])
            if 0.72 <= r <= 1.05:
                ea_top[y, x] = [206, 160, 74, 255] if (x + y) % 2 == 0 else [146, 108, 48, 255]
            elif r < 0.72:
                ea_top[y, x] = [10, 14, 20, 255]
    ea_side = _make_chiseled_stone(1421, bronze_trim=True)
    for y in range(2, 14):
        for x in (3, 7, 8, 12):
            ea_side[y, x] = [188, 146, 66, 255] if y % 2 == 0 else [124, 92, 42, 255]
    for (sx, sy) in [(5, 5), (10, 9), (6, 11)]:
        ea_side[sy, sx] = [74, 218, 202, 255]
    Image.fromarray(ea_top, "RGBA").save(BLOCK_DIR / "eighth_axle_top.png", "PNG")
    Image.fromarray(ea_side, "RGBA").save(BLOCK_DIR / "eighth_axle_side.png", "PNG")
    Image.fromarray(ea_top, "RGBA").save(BLOCK_DIR / "eighth_axle.png", "PNG")
    write_json_nobom(KUBE_MODELS_BLOCK / "eighth_axle.json", {
        "parent": "minecraft:block/block",
        "textures": {
            "particle": "abyssal:block/eighth_axle_side",
            "top": "abyssal:block/eighth_axle_top",
            "side": "abyssal:block/eighth_axle_side",
        },
        "elements": [
            # Heavy lower socket base (leaves top 5px hollow in center!)
            {
                "from": [0, 0, 0],
                "to": [16, 10, 16],
                "faces": {
                    "down":  {"uv": [0, 0, 16, 16], "texture": "#side", "cullface": "down"},
                    "up":    {"uv": [0, 0, 16, 16], "texture": "#top"},
                    "north": {"uv": [0, 6, 16, 16], "texture": "#side"},
                    "south": {"uv": [0, 6, 16, 16], "texture": "#side"},
                    "west":  {"uv": [0, 6, 16, 16], "texture": "#side"},
                    "east":  {"uv": [0, 6, 16, 16], "texture": "#side"},
                },
            },
            # 4 raised rim walls creating a real 3D recessed empty axle socket well!
            {"from": [0, 10, 0],  "to": [16, 14, 3],  "faces": {f: {"uv": [0, 0, 16, 4], "texture": "#top" if f == "up" else "#side"} for f in ["up", "north", "south", "west", "east"]}},
            {"from": [0, 10, 13], "to": [16, 14, 16], "faces": {f: {"uv": [0, 12, 16, 16], "texture": "#top" if f == "up" else "#side"} for f in ["up", "north", "south", "west", "east"]}},
            {"from": [0, 10, 3],  "to": [3, 14, 13],  "faces": {f: {"uv": [0, 3, 3, 13], "texture": "#top" if f == "up" else "#side"} for f in ["up", "west", "east"]}},
            {"from": [13, 10, 3], "to": [16, 14, 13], "faces": {f: {"uv": [13, 3, 16, 13], "texture": "#top" if f == "up" else "#side"} for f in ["up", "west", "east"]}},
            # 4 raised brass corner axle teeth lugs
            {"from": [0, 14, 0],   "to": [4, 16, 4],   "faces": {f: {"uv": [0, 0, 4, 4], "texture": "#top"} for f in ["up", "north", "south", "west", "east"]}},
            {"from": [12, 14, 0],  "to": [16, 16, 4],  "faces": {f: {"uv": [12, 0, 16, 4], "texture": "#top"} for f in ["up", "north", "south", "west", "east"]}},
            {"from": [0, 14, 12],  "to": [4, 16, 16],  "faces": {f: {"uv": [0, 12, 4, 16], "texture": "#top"} for f in ["up", "north", "south", "west", "east"]}},
            {"from": [12, 14, 12], "to": [16, 16, 16], "faces": {f: {"uv": [12, 12, 16, 16], "texture": "#top"} for f in ["up", "north", "south", "west", "east"]}},
        ],
    })
    write_json_nobom(KUBE_BLOCKSTATES / "eighth_axle.json", {"variants": {"": {"model": "abyssal:block/eighth_axle"}}})
    write_json_nobom(KUBE_MODELS_ITEM / "eighth_axle.json", {"parent": "abyssal:block/eighth_axle"})

    # 4G. machine_core — Sculpted 3D Reality-Engine Core (outer corner cage + interlocking brass rings + floating inner crystal core!)
    mc = np.zeros((16, 16, 4), dtype=np.uint8)
    for y in range(16):
        for x in range(16):
            r = math.hypot(x - 7.5, y - 7.5)
            if x in (0, 15) or y in (0, 15):
                mc[y, x] = [20, 18, 22, 255]
            elif x in (1, 14) or y in (1, 14):
                mc[y, x] = [194, 148, 66, 255]
            elif r <= 2.4:
                mc[y, x] = [232, 254, 250, 255]
            elif r <= 4.3:
                mc[y, x] = [78, 232, 214, 255]
            elif r <= 5.5:
                mc[y, x] = [224, 174, 78, 255] if (x + y) % 2 == 0 else [176, 44, 48, 255]
            else:
                mc[y, x] = [24, 30, 38, 255]
    Image.fromarray(mc, "RGBA").save(BLOCK_DIR / "machine_core.png", "PNG")
    write_json_nobom(KUBE_MODELS_BLOCK / "machine_core.json", {
        "parent": "minecraft:block/block",
        "textures": {
            "particle": "abyssal:block/machine_core",
            "core": "abyssal:block/machine_core",
            "frame": "abyssal:block/eighth_axle_side",
        },
        "elements": [
            # Suspended blazing inner energy core (rotated 45 deg around Y)
            {
                "from": [4.5, 4.5, 4.5],
                "to": [11.5, 11.5, 11.5],
                "rotation": {"origin": [8, 8, 8], "axis": "y", "angle": 45},
                "faces": {f: {"uv": [3, 3, 13, 13], "texture": "#core"} for f in ["down", "up", "north", "south", "west", "east"]},
            },
            # Horizontal brass gyro ring
            {
                "from": [1, 7, 1],
                "to": [15, 9, 15],
                "faces": {f: {"uv": [1, 1, 15, 3], "texture": "#core"} for f in ["down", "up", "north", "south", "west", "east"]},
            },
            # Top & bottom containment plates
            {
                "from": [0, 0, 0],
                "to": [16, 2, 16],
                "faces": {f: {"uv": [0, 0, 16, 16], "texture": "#frame"} for f in ["down", "up", "north", "south", "west", "east"]},
            },
            {
                "from": [0, 14, 0],
                "to": [16, 16, 16],
                "faces": {f: {"uv": [0, 0, 16, 16], "texture": "#frame"} for f in ["down", "up", "north", "south", "west", "east"]},
            },
            # 4 corner containment pillars
            {"from": [0, 2, 0],   "to": [3, 14, 3],   "faces": {f: {"uv": [0, 2, 3, 14], "texture": "#frame"} for f in ["north", "south", "west", "east"]}},
            {"from": [13, 2, 0],  "to": [16, 14, 3],  "faces": {f: {"uv": [13, 2, 16, 14], "texture": "#frame"} for f in ["north", "south", "west", "east"]}},
            {"from": [0, 2, 13],  "to": [3, 14, 16],  "faces": {f: {"uv": [0, 2, 3, 14], "texture": "#frame"} for f in ["north", "south", "west", "east"]}},
            {"from": [13, 2, 13], "to": [16, 14, 16], "faces": {f: {"uv": [13, 2, 16, 14], "texture": "#frame"} for f in ["north", "south", "west", "east"]}},
        ],
    })
    write_json_nobom(KUBE_BLOCKSTATES / "machine_core.json", {"variants": {"": {"model": "abyssal:block/machine_core"}}})
    write_json_nobom(KUBE_MODELS_ITEM / "machine_core.json", {"parent": "abyssal:block/machine_core"})

    # 4H & 4I. memory_vial_chest & relic_chest — Real Sculpted 3D Chest Models (14x14x14 w/ overhanging lid & 3D clasp!)
    def _make_chest_face(seed: int, front_kind: str | None = None) -> np.ndarray:
        c = np.zeros((16, 16, 4), dtype=np.uint8)
        is_relic = (front_kind == "relic")
        for y in range(16):
            for x in range(16):
                if x in (0, 15) or y in (0, 15):
                    c[y, x] = [16, 15, 20, 255]
                elif x in (1, 14) or y in (1, 14) or y == 5:
                    c[y, x] = [94, 102, 114, 255] if is_relic else [168, 128, 58, 255]
                else:
                    plank = 42 + (3 if (y % 3 == 0) else 0) - (y // 5)
                    c[y, x] = [plank, plank + 3, plank + 8, 255] if is_relic else [plank + 12, plank + 2, plank - 4, 255]
        if front_kind == "memory":
            c[4:7, 7:9] = [234, 196, 104, 255]
            c[8:13, 4:12] = [14, 22, 28, 255]
            for vx in (5, 7, 9, 10):
                c[9:12, vx] = [84, 234, 216, 255]
                c[9, vx] = [196, 252, 246, 255]
        elif front_kind == "relic":
            c[4:7, 7:9] = [208, 166, 82, 255]
            for (rx, ry) in [(7, 8), (8, 8), (6, 9), (9, 9), (6, 10), (9, 10), (7, 11), (8, 11)]:
                c[ry, rx] = [224, 184, 98, 255]
        return c

    def _write_sculpted_chest(block_id: str):
        write_json_nobom(KUBE_MODELS_BLOCK / f"{block_id}.json", {
            "parent": "minecraft:block/block",
            "textures": {
                "particle": f"abyssal:block/{block_id}_side",
                "top": f"abyssal:block/{block_id}_top",
                "front": f"abyssal:block/{block_id}_front",
                "side": f"abyssal:block/{block_id}_side",
            },
            "elements": [
                # Chest lower box [1, 0, 1] -> [15, 10, 15]
                {
                    "from": [1, 0, 1],
                    "to": [15, 10, 15],
                    "faces": {
                        "down":  {"uv": [1, 1, 15, 15], "texture": "#top", "cullface": "down"},
                        "up":    {"uv": [1, 1, 15, 15], "texture": "#top"},
                        "north": {"uv": [1, 6, 15, 16], "texture": "#front"},
                        "south": {"uv": [1, 6, 15, 16], "texture": "#side"},
                        "west":  {"uv": [1, 6, 15, 16], "texture": "#side"},
                        "east":  {"uv": [1, 6, 15, 16], "texture": "#side"},
                    },
                },
                # Overhanging sculpted chest lid [0.5, 10, 0.5] -> [15.5, 14, 15.5]
                {
                    "from": [0.5, 10, 0.5],
                    "to": [15.5, 14, 15.5],
                    "faces": {
                        "down":  {"uv": [0, 0, 16, 16], "texture": "#top"},
                        "up":    {"uv": [0, 0, 16, 16], "texture": "#top"},
                        "north": {"uv": [0, 1, 16, 5], "texture": "#front"},
                        "south": {"uv": [0, 1, 16, 5], "texture": "#side"},
                        "west":  {"uv": [0, 1, 16, 5], "texture": "#side"},
                        "east":  {"uv": [0, 1, 16, 5], "texture": "#side"},
                    },
                },
                # Raised 3D front latch clasp!
                {
                    "from": [7, 7, 0],
                    "to": [9, 11, 1],
                    "faces": {f: {"uv": [7, 4, 9, 7], "texture": "#front"} for f in ["down", "up", "north", "west", "east"]},
                },
            ],
        })
        write_json_nobom(KUBE_BLOCKSTATES / f"{block_id}.json", {"variants": {"": {"model": f"abyssal:block/{block_id}"}}})
        write_json_nobom(KUBE_MODELS_ITEM / f"{block_id}.json", {"parent": f"abyssal:block/{block_id}"})

    mv_top = _make_chest_face(1430)
    mv_side = _make_chest_face(1431)
    mv_front = _make_chest_face(1432, "memory")
    Image.fromarray(mv_top, "RGBA").save(BLOCK_DIR / "memory_vial_chest_top.png", "PNG")
    Image.fromarray(mv_side, "RGBA").save(BLOCK_DIR / "memory_vial_chest_side.png", "PNG")
    Image.fromarray(mv_front, "RGBA").save(BLOCK_DIR / "memory_vial_chest_front.png", "PNG")
    Image.fromarray(mv_front, "RGBA").save(BLOCK_DIR / "memory_vial_chest.png", "PNG")
    _write_sculpted_chest("memory_vial_chest")

    rc_top = _make_chest_face(1440, "relic")
    rc_top[4:12, 4:12] = [34, 38, 46, 255]
    rc_side = _make_chest_face(1441, "relic")
    rc_side[4:12, 4:12] = [34, 38, 46, 255]
    rc_front = _make_chest_face(1442, "relic")
    Image.fromarray(rc_top, "RGBA").save(BLOCK_DIR / "relic_chest_top.png", "PNG")
    Image.fromarray(rc_side, "RGBA").save(BLOCK_DIR / "relic_chest_side.png", "PNG")
    Image.fromarray(rc_front, "RGBA").save(BLOCK_DIR / "relic_chest_front.png", "PNG")
    Image.fromarray(rc_front, "RGBA").save(BLOCK_DIR / "relic_chest.png", "PNG")
    _write_sculpted_chest("relic_chest")


# ---------------------------------------------------------------------------
# 5. HIGH-RES 200x200 CANON v3 CODEX PLATES
# ---------------------------------------------------------------------------
def _make_frame(title: str) -> tuple[Image.Image, ImageDraw.ImageDraw]:
    size = 200
    img = Image.new("RGBA", (size, size), BG)
    d = ImageDraw.Draw(img)
    d.rectangle([2, 2, size - 3, size - 3], outline=BORDER_OUTER, width=2)
    d.rectangle([6, 6, size - 7, size - 7], outline=BORDER_INNER, width=1)
    for cx, cy in [(6, 6), (size - 7, 6), (6, size - 7), (size - 7, size - 7)]:
        d.rectangle([cx - 2, cy - 2, cx + 2, cy + 2], fill=BRASS)
    t_font_path = pathlib.Path("C:/Windows/Fonts/segoeuib.ttf")
    font = ImageFont.truetype(str(t_font_path), 11) if t_font_path.exists() else ImageFont.load_default()
    bbox = d.textbbox((0, 0), title, font=font)
    tw = bbox[2] - bbox[0]
    d.text(((size - tw) // 2, 8), title, fill=BRASS, font=font)
    d.line([(16, 24), (size - 16, 24)], fill=TEAL_DIM, width=1)
    return img, d


def _tint_glyph(ch: str, color: tuple[int, int, int, int], size_px: int = 16) -> Image.Image:
    g = draw_glyph(ch)
    if size_px != 16:
        g = g.resize((size_px, size_px), Image.Resampling.NEAREST)
    px = g.load()
    r, gr, b, a = color
    for y in range(g.height):
        for x in range(g.width):
            if px[x, y][3] > 0:
                px[x, y] = (r, gr, b, int(px[x, y][3] * (a / 255.0)))
    return g


def generate_canon_v3_plates():
    GUI_V3_DIR.mkdir(parents=True, exist_ok=True)
    font = ImageFont.load_default()

    # 5A. hollow_circle_emblem.png (200x200)
    img, d = _make_frame("BRONZE TAG // NEW MOON")
    cx, cy = 100, 98
    d.ellipse([cx - 11, 30, cx + 11, 52], outline=BRASS, width=3)
    d.rounded_rectangle([cx - 42, 46, cx + 42, 148], radius=14, fill=(104, 72, 34, 255), outline=BRASS, width=3)
    d.rounded_rectangle([cx - 36, 52, cx + 36, 142], radius=10, fill=(78, 54, 26, 255), outline=(168, 124, 58, 255), width=1)
    for (vx, vy) in [(cx - 28, 60), (cx + 24, 130), (cx - 26, 128)]:
        d.ellipse([vx, vy, vx + 8, vy + 8], fill=(38, 114, 104, 175))
    d.ellipse([cx - 26, cy - 26, cx + 26, cy + 26], outline=(18, 22, 28, 255), width=8)
    d.ellipse([cx - 24, cy - 24, cx + 24, cy + 24], outline=(232, 194, 114, 255), width=4)
    d.ellipse([cx - 20, cy - 20, cx + 20, cy + 20], outline=TEAL_DIM, width=1)
    for idx, ch in enumerate(["a", "e", "l"]):
        img.alpha_composite(_tint_glyph(ch, TEAL, 16), (cx - 28 + idx * 20, 154))
    d.text((22, 176), "NOT '0' - SIGN OF NEW MOON", fill=BONE, font=font)
    img.save(GUI_V3_DIR / "hollow_circle_emblem.png", "PNG")

    # 5B. gear_vs_true_moon.png (200x200)
    img, d = _make_frame("VAEL-KHOR VS TRUE MOON")
    lx, ly = 54, 100
    d.rectangle([14, 32, 96, 168], fill=PANEL, outline=(120, 92, 42, 255), width=1)
    gear_sheet = Image.open(RP_ABYSSAL_ENV / "moon_phases_gear.png").convert("RGBA")
    gear_full = gear_sheet.crop((0, 0, 32, 32)).resize((64, 64), Image.Resampling.NEAREST)
    img.alpha_composite(gear_full, (lx - 32, ly - 32))
    d.text((24, 38), "FALSE GEAR", fill=BRASS, font=font)
    d.text((24, 142), "VAEL-KHOR", fill=CRIMSON, font=font)
    d.text((20, 154), "SUBTLE TEETH", fill=BONE, font=font)

    rx, ry = 146, 100
    d.rectangle([104, 32, 186, 168], fill=(16, 22, 34, 255), outline=TEAL_DIM, width=1)
    true_m = Image.open(RP_ABYSSAL_ENV / "true_moon.png").convert("RGBA").resize((64, 64), Image.Resampling.LANCZOS)
    img.alpha_composite(true_m, (rx - 32, ry - 32))
    d.text((114, 38), "TRUE MOON", fill=TEAL, font=font)
    d.text((134, 142), "AEL", fill=BONE, font=font)
    d.text((112, 154), "NO TEETH", fill=TEAL, font=font)
    d.text((38, 176), "TRUE ENDING: 'TEN'", fill=BRASS, font=font)
    img.save(GUI_V3_DIR / "gear_vs_true_moon.png", "PNG")

    # 5C. tomb_eight_coffins.png (200x200)
    img, d = _make_frame("TOMB OF EIGHT PHASES")
    cx, cy = 100, 112
    d.ellipse([cx - 66, cy - 66, cx + 66, cy + 66], outline=BORDER_OUTER, width=1)
    d.ellipse([cx - 50, cy - 50, cx + 50, cy + 50], outline=TEAL_DIM, width=1)
    ring_items = [
        (0, "full", "LUC"),
        (1, "waning_gibbous", "ODA"),
        (2, "third_quarter", "WRN"),
        (3, "waning_crescent", "INE"),
        (5, "waxing_crescent", "YAR"),
        (6, "first_quarter", "ROS"),
        (7, "waxing_gibbous", "ELI"),
    ]
    for i, (pidx, slug, tag) in enumerate(ring_items):
        ang = -math.pi / 2 + i * (2 * math.pi / 7)
        px_c = int(cx + 50 * math.cos(ang))
        py_c = int(cy + 50 * math.sin(ang))
        d.line([(cx, cy), (px_c, py_c)], fill=(62, 74, 82, 180), width=1)
        lid_im = Image.open(COFFIN_DIR / f"coffin_lid_{pidx}_{slug}.png").convert("RGBA").resize((22, 22), Image.Resampling.NEAREST)
        img.alpha_composite(lid_im, (px_c - 11, py_c - 11))
        d.rectangle([px_c - 11, py_c - 11, px_c + 11, py_c + 11], outline=BRASS, width=1)
        lx = px_c - 9
        ly = py_c + 12 if py_c >= cy else py_c - 21
        d.text((lx, ly), tag, fill=BONE, font=font)

    c_lid = Image.open(COFFIN_DIR / "coffin_lid_4_new_hollow.png").convert("RGBA").resize((30, 30), Image.Resampling.NEAREST)
    img.alpha_composite(c_lid, (cx - 15, cy - 15))
    d.rectangle([cx - 16, cy - 16, cx + 16, cy + 16], outline=TEAL, width=2)
    img.save(GUI_V3_DIR / "tomb_eight_coffins.png", "PNG")


def main():
    generate_vessels()
    generate_npcs()
    generate_moons()
    generate_v2_items()
    generate_coffins()
    generate_other_v2_blocks()
    generate_canon_v3_plates()
    print("Generated upgraded anti-slop CONTRACT v2.0.0 textures, sculpted 3D block models & blockstates!")


if __name__ == "__main__":
    main()
