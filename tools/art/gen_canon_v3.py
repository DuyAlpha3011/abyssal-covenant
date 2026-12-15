#!/usr/bin/env python3
"""
Generate all Phase B CONTRACT v2.0.0 ("Tám Pha Trăng") visual assets, block models,
and blockstates for Abyssal Covenant (@artist).

Implements every visual requirement in design/CONTRACT.md v2.0.0 and docs/lore/HOI_LORE.md Q-10:
  1. 7 Vessel skins (64x64 RGBA, SLIM 3px arms, unified Ael moon-silver hair & pale grey eyes + god marks):
     pack/kubejs/assets/abyssal/textures/entity/vessels/{elin,lucia,oda,wren,ines,yara,rosa}.png
  2. Subtle gear-tooth false moon (128x64 RGBA) replacing minecraft:environment/moon_phases.png
     + mirrored at abyssal:environment/moon_phases_gear.png, plus True Whole Moon (64x64 RGBA) at
     abyssal:environment/true_moon.png.
  3. 9 new CONTRACT v2 §12.3 16x16 item textures + hollow-circle bronze tag synced to vessel_zero_tag.png
     (and kept at hollow_circle_tag.png).
  4. All 22 CONTRACT v2 §12.4 custom block textures (16x16 RGBA), sculpted block models,
     item models, and blockstates matching @scripter's exact properties:
       - coffin_{full,waning_gibbous,third_quarter,waning_crescent,waxing_crescent,first_quarter,waxing_gibbous,new}
       - tally_wall (count=7..15)
       - seal_door
       - seal_{aureth,thalor,veyra,nyxar,kaelen,sereth} (broken=false/true)
       - heart_lever, ledger_table, eighth_axle, machine_core, memory_vial_chest, relic_chest
  5. 3 high-res 200x200 CANON v3 codex plates under textures/gui/canon_v3/.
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


# ---------------------------------------------------------------------------
# 1. SEVEN VESSEL SKINS (64x64 RGBA, SLIM 3px ARMS — CONTRACT §6.1 & Q-10)
# ---------------------------------------------------------------------------
# ALL 7 share Ael's exact moon-silver grey hair, pale grey eyes, and face!
# Differentiated ONLY by each god's mark and role outfit per HOI_LORE Q-10.

AEL_SKIN = rgba("#e4d8cc")
AEL_SKIN_SH = rgba("#c9b9aa")
AEL_SKIN_HI = rgba("#efe6dc")
AEL_BLUSH = rgba("#d9b5b0")
AEL_LIP = rgba("#b98a86")

# Sun-tanned Ael skin for Oda (Q-10: "da rám nắng", identical facial structure)
ODA_SKIN = rgba("#c9a384")
ODA_SKIN_SH = rgba("#ad8566")
ODA_SKIN_HI = rgba("#dab89a")
ODA_BLUSH = rgba("#bd8e7a")
ODA_LIP = rgba("#9e6e64")

# Unified Ael moon-silver hair ("tóc bạc ánh xám màu trăng") & pale grey eyes ("mắt xám nhạt")
AEL_HAIR_DARK = rgba("#7b8594")
AEL_HAIR_MID = rgba("#a8b2c0")
AEL_HAIR_HI = rgba("#d8e0ea")
AEL_EYE = rgba("#909ca8")


def fill_rect(px, x: int, y: int, w: int, h: int, col: tuple[int, int, int, int], noise_seed: int = 0, jitter: int = 0):
    rng = np.random.default_rng(noise_seed) if jitter > 0 else None
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            if jitter > 0 and col[3] > 0:
                dj = int(rng.integers(-jitter, jitter + 1))
                px[xx, yy] = (
                    max(0, min(255, col[0] + dj)),
                    max(0, min(255, col[1] + dj)),
                    max(0, min(255, col[2] + dj)),
                    col[3],
                )
            else:
                px[xx, yy] = col


def paint_box(px, ox: int, oy: int, w: int, h: int, d: int, base_col: tuple[int, int, int, int], seed: int = 1):
    """Fill all 6 faces of a Minecraft UV box (works for both 4px boxes and 3px Slim arm boxes!)."""
    top = shade(base_col, 1.07)
    bot = shade(base_col, 0.78)
    front = base_col
    side = shade(base_col, 0.90)
    back = shade(base_col, 0.85)
    fill_rect(px, ox + d, oy, w, d, top, seed + 1, 4)               # Top
    fill_rect(px, ox + d + w, oy, w, d, bot, seed + 2, 4)          # Bottom
    fill_rect(px, ox, oy + d, d, h, side, seed + 3, 4)             # Right
    fill_rect(px, ox + d, oy + d, w, h, front, seed + 4, 4)        # Front
    fill_rect(px, ox + d + w, oy + d, d, h, side, seed + 5, 4)     # Left
    fill_rect(px, ox + d + w + d, oy + d, w, h, back, seed + 6, 4) # Back


def paint_ael_base_head(
    px,
    hair_dark: tuple[int, int, int, int] = AEL_HAIR_DARK,
    hair_mid: tuple[int, int, int, int] = AEL_HAIR_MID,
    hair_hi: tuple[int, int, int, int] = AEL_HAIR_HI,
    eye_col: tuple[int, int, int, int] = AEL_EYE,
    eye_white: tuple[int, int, int, int] = (240, 242, 244, 255),
    skin: tuple[int, int, int, int] = AEL_SKIN,
    skin_sh: tuple[int, int, int, int] = AEL_SKIN_SH,
    skin_hi: tuple[int, int, int, int] = AEL_SKIN_HI,
    blush: tuple[int, int, int, int] = AEL_BLUSH,
    lip: tuple[int, int, int, int] = AEL_LIP,
    undereye: tuple[int, int, int, int] | None = None,
    seed: int = 10,
):
    """Paint Ael's unified lunar-silver hair, pale grey eyes, and facial structure onto Head base."""
    paint_box(px, 0, 0, 8, 8, 8, hair_mid, seed=seed)
    fill_rect(px, 16, 0, 8, 8, skin_sh)  # Chin/neck underside

    # Subtle silver-grey hair strands on top & back
    for x in range(8, 16):
        if x % 3 == 0:
            px[x, 2] = hair_hi
            px[x, 5] = hair_dark
    for y in range(8, 16):
        for x in range(24, 32):
            if (x + y) % 4 == 0:
                px[x, y] = hair_dark
            elif (x * 3 + y) % 5 == 0:
                px[x, y] = hair_hi
    for side_x in (0, 16):
        for y in range(8, 16):
            for x in range(side_x, side_x + 8):
                if (x + y) % 3 == 0:
                    px[x, y] = hair_dark
        px[7, 12] = skin_sh
        px[7, 13] = skin_sh
        px[16, 12] = skin_sh
        px[16, 13] = skin_sh

    # Front Face (x: 8..15, y: 8..15)
    fill_rect(px, 8, 8, 8, 8, skin, seed + 20, 2)
    for y in range(10, 16):
        px[8, y] = skin_sh
        px[15, y] = skin_sh
    px[8, 15] = shade(skin_sh, 0.92)
    px[15, 15] = shade(skin_sh, 0.92)
    px[11, 10] = skin_hi
    px[12, 10] = skin_hi

    # Unified Ael bangs on base layer (y=8..9)
    fill_rect(px, 8, 8, 8, 2, hair_mid, seed + 21, 3)
    px[8, 10] = hair_dark
    px[15, 10] = hair_dark
    px[10, 9] = hair_hi
    px[13, 9] = hair_hi
    px[11, 9] = skin

    # Soft silver-grey brows (y=10)
    brow = shade(hair_dark, 0.88)
    px[9, 10] = brow
    px[10, 10] = brow
    px[13, 10] = brow
    px[14, 10] = brow

    # Pale grey Ael eyes (y=11..12)
    lash = shade(hair_dark, 0.62)
    eye_hi = blend(eye_col, (255, 255, 255, 255), 0.42)
    px[9, 11] = eye_white
    px[10, 11] = eye_col
    px[9, 12] = blend(eye_white, skin, 0.22)
    px[10, 12] = eye_hi
    px[13, 11] = eye_col
    px[14, 11] = eye_white
    px[13, 12] = eye_hi
    px[14, 12] = blend(eye_white, skin, 0.22)
    px[8, 11] = lash
    px[15, 11] = lash

    if undereye is not None:
        px[9, 13] = undereye
        px[10, 13] = undereye
        px[13, 13] = undereye
        px[14, 13] = undereye
    else:
        px[9, 13] = blush
        px[14, 13] = blush

    # Shared Ael nose & lips
    px[11, 13] = skin_sh
    px[11, 14] = lip
    px[12, 14] = lip


def paint_limbs_slim(
    px,
    sleeve_col: tuple[int, int, int, int],
    cuff_col: tuple[int, int, int, int],
    skin_hand: tuple[int, int, int, int],
    skirt_col: tuple[int, int, int, int],
    boot_col: tuple[int, int, int, int],
    seed: int = 30,
    barefoot: bool = False,
    left_arm_metal: tuple[int, int, int, int] | None = None,
):
    """Paint SLIM 3px arms (Right 40,16 w=3 h=12 d=4; Left 32,48 w=3 h=12 d=4) & standard 4px legs."""
    # Right Arm (Slim 3x12x4) -> spans x=40..53 (14px wide), cols 54..55 stay transparent!
    paint_box(px, 40, 16, 3, 12, 4, sleeve_col, seed=seed)
    for x in range(40, 54):
        px[x, 28] = cuff_col
        for y in range(29, 32):
            px[x, y] = skin_hand
    fill_rect(px, 47, 16, 3, 4, shade(skin_hand, 0.90))

    # Left Arm (Slim 3x12x4) -> spans x=32..45 (14px wide), cols 46..47 stay transparent!
    arm_l_col = left_arm_metal if left_arm_metal else sleeve_col
    paint_box(px, 32, 48, 3, 12, 4, arm_l_col, seed=seed + 7)
    if left_arm_metal:
        for x in range(32, 46):
            px[x, 56] = shade(left_arm_metal, 0.65)
            px[x, 60] = shade(left_arm_metal, 1.25)
            px[x, 62] = shade(left_arm_metal, 0.72)
    else:
        for x in range(32, 46):
            px[x, 60] = cuff_col
            for y in range(61, 64):
                px[x, y] = skin_hand
        fill_rect(px, 39, 48, 3, 4, shade(skin_hand, 0.90))

    # Right Leg (0,16) and Left Leg (16,48) — 4x12x4
    for (ox, oy, s) in [(0, 16, seed + 14), (16, 48, seed + 21)]:
        paint_box(px, ox, oy, 4, 12, 4, skirt_col, seed=s)
        if barefoot:
            for x in range(ox, ox + 16):
                for y in range(oy + 12, oy + 16):
                    px[x, y] = skin_hand if y >= oy + 14 else shade(skin_hand, 0.88)
            fill_rect(px, ox + 8, oy, 4, 4, shade(skin_hand, 0.88))
        else:
            for x in range(ox, ox + 16):
                px[x, oy + 11] = shade(boot_col, 1.15)
                for y in range(oy + 12, oy + 16):
                    px[x, y] = shade(boot_col, 0.92 if y == oy + 15 else 1.0)
            fill_rect(px, ox + 8, oy, 4, 4, shade(boot_col, 0.70))


def make_vessel_elin() -> Image.Image:
    """Elin — Mũ trùm (Pha Gần Tròn / Malyth). Unified Ael silver hair & pale grey eyes under dark tomb hood."""
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    px = img.load()
    robe_d, robe_m, trim = rgba("#191e27"), rgba("#252d3a"), rgba("#227c76")
    brass, boot = rgba("#c29b4a"), rgba("#12151c")

    paint_ael_base_head(px, seed=101)

    paint_box(px, 16, 16, 8, 12, 4, robe_m, seed=102)
    px[23, 20] = AEL_SKIN
    px[24, 20] = AEL_SKIN
    # Waxing-gibbous moon embroidery on chest
    for (x, y) in [(23, 22), (24, 22), (23, 23), (24, 23), (25, 23), (23, 24), (24, 24), (25, 24), (23, 25), (24, 25)]:
        px[x, y] = rgba("#d8c896")
    px[22, 23] = rgba("#3e4c5c")
    px[22, 24] = rgba("#3e4c5c")
    for x in range(16, 40):
        px[x, 28] = robe_d
    px[23, 28] = brass
    px[24, 28] = brass
    px[21, 29] = rgba("#58e0d0")  # hanging memory vial
    px[26, 29] = brass            # tomb key

    paint_limbs_slim(px, robe_m, trim, AEL_SKIN, robe_d, boot, seed=103)

    # Hat overlay: Deep dark tomb-keeper hood framing Ael's silver bangs
    paint_box(px, 32, 0, 8, 8, 8, robe_d, seed=104)
    fill_rect(px, 41, 10, 6, 6, (0, 0, 0, 0))
    for x in range(40, 48):
        px[x, 8] = robe_d
        px[x, 9] = trim if 41 <= x <= 46 else robe_d
    for y in range(10, 16):
        px[40, y] = trim if y % 2 == 0 else robe_d
        px[47, y] = trim if y % 2 == 0 else robe_d
    fill_rect(px, 48, 0, 8, 8, (0, 0, 0, 0))

    # Jacket overlay: Cloak lapels
    for y in range(36, 48):
        px[20, y] = robe_d
        px[21, y] = trim if y % 4 == 0 else robe_d
        px[26, y] = trim if y % 4 == 0 else robe_d
        px[27, y] = robe_d
    for x in range(20, 28):
        px[x, 36] = robe_d
    px[22, 37] = brass
    px[25, 37] = brass
    return img


def make_vessel_lucia() -> Image.Image:
    """Lucia — Mắt đục trắng + khăn bịt mắt (Pha Tròn / Aureth). Unified Ael silver hair, cloudy blind eyes + ivory-gold blindfold."""
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    px = img.load()
    ivory, gold, crimson, steel = rgba("#ded8c6"), rgba("#d4a84c"), rgba("#8c202c"), rgba("#8f98a6")

    # Unified Ael moon-silver hair, cloudy milky-white blind eyes on base face
    paint_ael_base_head(px, eye_col=rgba("#d8dce0"), eye_white=rgba("#eceef0"), seed=201)

    paint_box(px, 16, 16, 8, 12, 4, ivory, seed=202)
    for x in range(20, 28):
        px[x, 20] = gold
    # Full-moon golden sun disc emblem on chest
    for (x, y) in [(23, 22), (24, 22), (22, 23), (23, 23), (24, 23), (25, 23), (22, 24), (23, 24), (24, 24), (25, 24), (23, 25), (24, 25)]:
        px[x, y] = gold
    px[23, 23] = rgba("#fff2b8")
    px[24, 24] = rgba("#fff2b8")
    for x in range(16, 40):
        px[x, 28] = crimson
    px[23, 28] = gold
    px[24, 28] = gold
    px[21, 27] = crimson
    px[22, 29] = crimson
    px[22, 30] = crimson

    paint_limbs_slim(px, ivory, gold, AEL_SKIN, ivory, steel, seed=203)
    # Slim 3px steel & gold pauldrons on arm overlays (14px width each!)
    for (ox, oy) in [(40, 32), (48, 48)]:
        for x in range(ox, ox + 14):
            for y in range(oy + 4, oy + 8):
                px[x, y] = steel if y < oy + 7 else gold

    # Hat overlay: Ivory-gold silk blindfold across eyes + golden halo circlet + silver back cascade
    for x in range(32, 64):
        px[x, 11] = ivory
        px[x, 12] = shade(ivory, 0.92)
    px[43, 11] = gold
    px[44, 11] = gold
    px[43, 12] = gold
    px[44, 12] = gold
    for x in range(40, 48):
        px[x, 9] = gold
    px[43, 8] = rgba("#fff2b8")
    px[44, 8] = rgba("#fff2b8")
    fill_rect(px, 56, 10, 8, 6, AEL_HAIR_MID, 205, 4)
    return img


def make_vessel_oda() -> Image.Image:
    """Oda — Tóc ướt bết muối, da rám nắng (Pha Khuyết Dần / Thalor). Wet darkened Ael silver-grey hair, sun-tanned Ael face."""
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    px = img.load()
    # Wet salt-matted silver-grey (same hue family as Ael, darkened by seawater + salt flecks)
    wet_d, wet_m, wet_h = rgba("#586370"), rgba("#7c8896"), rgba("#c4d0da")
    navy, navy_d, shirt, brass = rgba("#1f3a4d"), rgba("#142634"), rgba("#cfc9bc"), rgba("#c49a48")
    sea_teal = rgba("#3c8ca0")

    paint_ael_base_head(
        px,
        hair_dark=wet_d, hair_mid=wet_m, hair_hi=wet_h,
        eye_col=AEL_EYE,
        skin=ODA_SKIN, skin_sh=ODA_SKIN_SH, skin_hi=ODA_SKIN_HI,
        blush=ODA_BLUSH, lip=ODA_LIP,
        seed=301,
    )
    # Tiny pale salt crystals on damp hair
    px[9, 8] = rgba("#dde6ec")
    px[14, 9] = rgba("#dde6ec")

    paint_box(px, 16, 16, 8, 12, 4, navy, seed=302)
    for y in range(20, 28):
        px[23, y] = shirt
        px[24, y] = shirt
    for y in (22, 24, 26):
        px[21, y] = brass
        px[26, y] = brass
    for x in range(16, 40):
        px[x, 28] = rgba("#3b281c")
    px[23, 28] = brass
    px[24, 28] = sea_teal

    paint_limbs_slim(px, navy, brass, ODA_SKIN, navy_d, rgba("#241a14"), seed=303)

    # Hat overlay: Sea-captain cap + wet salt-matted silver hair strands sticking to temples
    paint_box(px, 32, 0, 8, 3, 8, navy_d, seed=304)
    for x in range(32, 64):
        px[x, 10] = brass if x in (43, 44) else navy_d
    for y in range(11, 16):
        px[40, y] = wet_d
        px[47, y] = wet_d
    px[41, 11] = wet_m  # wet strand stuck to brow
    # Jacket overlay: Sea coat lapels & sea-foam scarf
    for x in range(20, 28):
        px[x, 36] = sea_teal
    px[22, 37] = sea_teal
    px[25, 37] = sea_teal
    for y in range(38, 48):
        px[20, y] = navy_d
        px[21, y] = brass if y in (39, 43) else navy
        px[26, y] = brass if y in (39, 43) else navy
        px[27, y] = navy_d
    return img


def make_vessel_wren() -> Image.Image:
    """Wren — Tóc cháy xém cắt ngắn, muội than (Pha Hạ Huyền / Veyra). Cropped singed silver-grey hair, soot smudges, brass clockwork heart."""
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    px = img.load()
    leather, vest, brass, brass_hi = rgba("#3b2b22"), rgba("#543d30"), rgba("#c49642"), rgba("#f0cb72")
    soot = rgba("#262220")
    singed_tip = rgba("#3d3a3c")

    paint_ael_base_head(px, seed=401)
    # Cropped short singed back hair (expose pale neck at bottom of back y=14..15) + charcoal scorch tips!
    for x in range(24, 32):
        px[x, 13] = singed_tip
        px[x, 14] = AEL_SKIN_SH
        px[x, 15] = AEL_SKIN_SH
    # Singed uneven fringe tips & furnace soot smudge on cheek
    px[8, 9] = singed_tip
    px[10, 9] = singed_tip
    px[15, 9] = singed_tip
    px[9, 13] = rgba("#78706c")   # charcoal soot on right cheek
    px[10, 14] = rgba("#8c847e")

    paint_box(px, 16, 16, 8, 12, 4, vest, seed=402)
    px[23, 20] = AEL_SKIN
    px[24, 20] = AEL_SKIN
    # Exposed brass clockwork heart engraved with Third-Quarter half-moon
    for y in range(21, 26):
        for x in range(22, 26):
            px[x, y] = brass
    px[23, 22] = brass_hi
    px[23, 23] = rgba("#ffea9e")
    px[23, 24] = brass_hi
    px[24, 22] = soot
    px[24, 23] = rgba("#1e1a18")
    px[24, 24] = soot
    for x in range(16, 40):
        px[x, 28] = leather
    for x in (20, 23, 24, 27):
        px[x, 28] = brass

    # Slim 3px mechanical brass left arm!
    paint_limbs_slim(px, leather, brass, AEL_SKIN, soot, rgba("#261c16"), seed=403, left_arm_metal=brass)

    # Hat overlay: Brass mechanic goggles resting on forehead
    for x in range(32, 64):
        px[x, 9] = leather
    for (x, y) in [(41, 8), (42, 8), (41, 9), (42, 9), (45, 8), (46, 8), (45, 9), (46, 9)]:
        px[x, y] = brass
    px[41, 9] = rgba("#58d6ca")
    px[46, 9] = rgba("#58d6ca")
    px[43, 9] = brass_hi
    px[44, 9] = brass_hi

    # Jacket overlay: Leather straps framing exposed brass heart
    for y in range(36, 48):
        px[20, y] = leather
        px[27, y] = leather
    for x in range(21, 27):
        px[x, 42] = leather
        px[x, 43] = leather
        px[x, 46] = brass if x in (22, 25) else leather
    return img


def make_vessel_ines() -> Image.Image:
    """Ines — Tóc tết đóng băng (Pha Trăng Tàn / Nyxar). Braided Ael silver-grey hair with frozen ice tips, fur winter cloak, phials."""
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    px = img.load()
    cloak, cloak_d, fur, vial_g = rgba("#465969"), rgba("#2c3945"), rgba("#d6dfe6"), rgba("#5ad2b8")
    ice_hi, ice_mid = rgba("#cceefa"), rgba("#8acae4")

    paint_ael_base_head(px, blush=rgba("#d0b4be"), seed=501)
    # Frozen braid chevron pattern on back & frost tips on front bangs
    for y in range(8, 16):
        px[27, y] = ice_hi if y % 2 == 0 else AEL_HAIR_DARK
        px[28, y] = AEL_HAIR_HI if y % 2 == 0 else ice_mid
    px[8, 10] = ice_hi
    px[15, 10] = ice_hi

    paint_box(px, 16, 16, 8, 12, 4, cloak, seed=502)
    for x in range(21, 27):
        px[x, 20] = fur
    px[23, 22] = fur
    px[22, 23] = fur
    px[22, 24] = fur
    px[23, 25] = fur
    for x in range(16, 40):
        px[x, 28] = cloak_d
    px[21, 28] = vial_g
    px[21, 29] = vial_g
    px[26, 28] = rgba("#c94a58")
    px[26, 29] = rgba("#c94a58")

    paint_limbs_slim(px, cloak, fur, AEL_SKIN, cloak_d, rgba("#283038"), seed=503)

    # Hat overlay: Frost-encrusted silver braid hanging on sides & fur hood trim
    for x in range(40, 48):
        px[x, 8] = cloak_d
        px[x, 9] = fur
    for y in range(10, 16):
        px[40, y] = ice_hi if y in (12, 15) else AEL_HAIR_MID
        px[47, y] = ice_hi if y in (13, 15) else AEL_HAIR_MID
    fill_rect(px, 56, 8, 8, 8, cloak_d, 504, 4)
    # Jacket overlay: Wolf-fur mantle + frozen silver side braid over chest
    for x in range(16, 40):
        px[x, 36] = fur
        px[x, 37] = shade(fur, 0.92)
    for y in range(38, 43):
        px[21, y] = ice_mid if y % 2 == 0 else AEL_HAIR_MID
    px[21, 43] = ice_hi
    return img


def make_vessel_yara() -> Image.Image:
    """Yara — Tóc rối (Pha Lưỡi Liềm Đầu / Kaelen). Wild tangled Ael silver-grey hair over face, sleepless eyes, pale nightgown, barefoot."""
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    px = img.load()
    gown, gown_sh, shawl, silver = rgba("#c4bdd0"), rgba("#978ca8"), rgba("#4a3366"), rgba("#dde4f0")

    paint_ael_base_head(px, undereye=rgba("#8c809a"), seed=601)

    paint_box(px, 16, 16, 8, 12, 4, gown, seed=602)
    px[23, 20] = AEL_SKIN
    px[24, 20] = AEL_SKIN
    px[24, 22] = silver
    px[25, 23] = silver
    px[25, 24] = silver
    px[24, 25] = silver
    for x in range(16, 40):
        px[x, 27] = shawl

    paint_limbs_slim(px, gown, gown_sh, AEL_SKIN, gown, gown_sh, seed=603, barefoot=True)

    # Hat overlay: Wild tangled disheveled Ael silver hair locks falling asymmetrically across face!
    fill_rect(px, 56, 8, 8, 8, AEL_HAIR_MID, 604, 6)
    for y in range(8, 16):
        px[40, y] = AEL_HAIR_DARK if y % 2 == 0 else AEL_HAIR_MID
        px[47, y] = AEL_HAIR_MID if y % 2 == 0 else AEL_HAIR_DARK
    # Uneven messy bangs falling across forehead & right eye edge
    for (hx, hy, hc) in [
        (41, 8, AEL_HAIR_HI), (42, 8, AEL_HAIR_MID), (44, 8, AEL_HAIR_DARK), (46, 8, AEL_HAIR_MID),
        (41, 9, AEL_HAIR_MID), (43, 9, AEL_HAIR_HI), (45, 9, AEL_HAIR_MID), (46, 9, AEL_HAIR_DARK),
        (41, 10, AEL_HAIR_DARK), (45, 10, AEL_HAIR_MID), (46, 10, AEL_HAIR_MID),
        (46, 11, AEL_HAIR_DARK), (46, 12, AEL_HAIR_MID), (41, 13, AEL_HAIR_DARK),
    ]:
        px[hx, hy] = hc
    # Jacket overlay: Drifting dream-shawl & trailing tangled silver hair strands on chest
    for y in range(36, 45):
        px[20, y] = shawl
        px[27, y] = shawl
    for x in range(21, 27):
        px[x, 36] = shawl
    px[22, 37] = AEL_HAIR_MID
    px[26, 37] = AEL_HAIR_DARK
    px[26, 38] = AEL_HAIR_MID
    return img


def make_vessel_rosa() -> Image.Image:
    """Rosa — Khăn trùm làm bánh (Pha Thượng Huyền / Sereth). Unified Ael silver hair tucked under cream baker's kerchief, flour apron, gold wedding ring."""
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    px = img.load()
    dress, apron, apron_sh, kerchief = rgba("#8c393d"), rgba("#e4dac6"), rgba("#c4b8a0"), rgba("#ede4d2")
    gold_ring = rgba("#f2ca52")

    paint_ael_base_head(px, blush=rgba("#dfa29e"), seed=701)

    paint_box(px, 16, 16, 8, 12, 4, dress, seed=702)
    px[23, 20] = AEL_SKIN
    px[24, 20] = AEL_SKIN
    fill_rect(px, 21, 22, 6, 10, apron, 703, 4)
    px[22, 26] = rgba("#f6f2e8")
    px[25, 28] = rgba("#f6f2e8")
    px[23, 29] = rgba("#f6f2e8")
    for x in range(16, 40):
        px[x, 26] = apron_sh

    paint_limbs_slim(px, dress, apron, AEL_SKIN, dress, rgba("#3d281c"), seed=704)
    # Gleaming gold wedding ring on Rosa's Slim 3px left hand (front x=36..38, y=62)
    px[37, 62] = gold_ring
    px[38, 62] = gold_ring

    # Hat overlay: Cream linen baker's headscarf arched over Ael's silver-grey bangs
    paint_box(px, 32, 0, 8, 4, 8, kerchief, seed=705)
    fill_rect(px, 41, 9, 6, 3, (0, 0, 0, 0))
    for x in range(40, 48):
        px[x, 8] = kerchief if x in (40, 41, 46, 47) else apron_sh
    px[40, 9] = kerchief
    px[47, 9] = kerchief
    fill_rect(px, 48, 0, 8, 8, (0, 0, 0, 0))
    # Soft silver braids peeking on chest overlay
    for y in range(36, 41):
        px[21, y] = AEL_HAIR_MID
        px[26, y] = AEL_HAIR_MID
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
# 2. SUBTLE GEAR-TOOTH MOON (128x64) & TRUE WHOLE MOON (64x64) — CONTRACT §14
# ---------------------------------------------------------------------------
def generate_moons():
    RP_MC_ENV.mkdir(parents=True, exist_ok=True)
    RP_ABYSSAL_ENV.mkdir(parents=True, exist_ok=True)

    # 2A. Subtle Gear-Tooth False Moon Phases (128x64: 4x2 of 32x32 tiles)
    # Per CONTRACT §14 & HOI_LORE Q-10/Q-11:
    # - Clean, pale ivory-silver false beauty (NO blood red on phase 0!)
    # - Subtle, fine 16-tooth micro-serrations (~0.8-1.1px low-alpha edge) + whisper-faint
    #   concentric machined ring: looks almost natural at a glance, mechanical on close inspection!
    w, h = 128, 64
    canvas = np.zeros((h, w, 4), dtype=np.uint8)
    rng = np.random.default_rng(1408)
    craters = rng.normal(0.0, 1.0, (32, 32)).astype(np.float32)

    yy, xx = np.mgrid[0:32, 0:32].astype(np.float32)
    nx = (xx - 15.5) / 10.6
    ny = (yy - 15.5) / 10.6
    rr = np.sqrt(nx * nx + ny * ny)
    ang = np.arctan2(ny, nx)

    # Fine 16 micro-teeth protruding subtly by just ~0.095 normalized radius (~1px) at soft alpha
    tooth_wave = np.cos(ang * 16.0)
    in_disc = rr <= 0.99
    is_micro_tooth = (rr > 0.97) & (rr <= 1.09) & (tooth_wave > 0.25)
    # Whisper-faint geometric machining ring (blends into lunar maria unless inspected closely)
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
        else:  # waxing_gibbous
            lit = np.clip((nx + 0.38) * 2.8 + 0.5, 0.11, 1.0)

        # Organic-looking pale ivory-silver lunar surface with subtle mechanical undertones
        maria = 0.86 + 0.09 * np.sin(nx * 4.4 + ny * 3.8) + 0.045 * craters
        surf = np.clip(maria - faint_seam - 0.045 * faint_spokes.astype(np.float32), 0.55, 1.05)

        # Clean cool pale moon-ivory (Aureth's deceptive beauty) with whisper of warm brass on micro-teeth
        r_disc = 236.0 * surf * lit
        g_disc = 234.0 * surf * lit
        b_disc = 226.0 * surf * lit

        r_tooth = 216.0 * lit
        g_tooth = 206.0 * lit
        b_tooth = 184.0 * lit
        tooth_alpha = np.clip(140.0 * lit, 28.0, 152.0)

        if kind == "new":
            # New Moon: dark deep-slate disc with whisper-thin pale hollow ring & faintest rim notches
            hollow = (rr >= 0.85) & (rr <= 0.97)
            r_disc = np.where(hollow, 68.0, 16.0)
            g_disc = np.where(hollow, 98.0, 20.0)
            b_disc = np.where(hollow, 108.0, 28.0)
            r_tooth, g_tooth, b_tooth = 58.0, 74.0, 82.0
            tooth_alpha = np.full_like(nx, 48.0)

        # Soft subtle moonlight halo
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
    # Replace minecraft moon_phases.png directly per CONTRACT §14 AND mirror in abyssal env!
    gear_img.save(RP_MC_ENV / "moon_phases.png", "PNG")
    gear_img.save(RP_ABYSSAL_ENV / "moon_phases_gear.png", "PNG")

    # 2B. True Whole Moon (64x64 RGBA) — True Ending "Tên":
    # Pure, smooth, whole silver-ivory full moon with ZERO gear teeth!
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
# 3. CONTRACT v2.0.0 §12.1 & §12.3 CUSTOM ITEM TEXTURES (16x16 RGBA)
# ---------------------------------------------------------------------------
ITEM_PAL = {
    ".": (0, 0, 0, 0),
    "K": (12, 14, 18, 255),      # abyssal black outline
    "D": (26, 30, 38, 255),      # deep slate
    "S": (48, 56, 68, 255),      # shadow steel
    "M": (82, 92, 108, 255),     # mid iron/stone
    "L": (132, 144, 162, 255),   # light silver-steel
    "W": (236, 232, 218, 255),   # bright bone/white
    "B": (192, 178, 150, 255),   # parchment ivory
    "b": (134, 118, 92, 255),    # aged parchment shadow
    "c": (76, 52, 26, 255),      # dark aged bronze
    "r": (146, 102, 48, 255),    # weathered bronze
    "G": (196, 148, 74, 255),    # burnished brass
    "Y": (236, 200, 116, 255),   # bright brass/gold
    "t": (18, 86, 84, 255),      # deep sculk teal
    "T": (38, 158, 150, 255),    # sculk teal / verdigris
    "C": (92, 236, 216, 255),    # glowing cyan sculk
    "f": (68, 134, 168, 255),    # deep frost blue
    "F": (154, 222, 244, 255),   # bright frost ice
    "I": (222, 246, 255, 255),   # ice white glint
    "u": (34, 62, 106, 255),     # blueprint indigo-blue
    "U": (58, 102, 162, 255),    # blueprint mid blue
    "s": (118, 174, 232, 255),   # true sky blue
    "v": (128, 30, 42, 255),     # dried crimson
    "a": (96, 92, 88, 255),      # scorched ash
}

V2_ITEM_SPRITES: dict[str, list[str]] = {
    # Hollow-circle bronze tag (synced to BOTH vessel_zero_tag.png per §12.1 AND hollow_circle_tag.png)
    "hollow_circle_tag": [
        "................",
        "......KKKK......",
        ".....KG..GK.....",
        "....KGYrrYGK....",
        "...KGrrrrrrGK...",
        "...KGrDDDDrrK...",
        "...KGDYrrYDGK...",
        "...KGDr..rDGK...",
        "...KGDr..rDGK...",
        "...KGDYrrYDGK...",
        "...KGrDDDDrrK...",
        "...KGrTrrTrGK...",
        "....KGccccGK....",
        ".....KKKKKK.....",
        "................",
        "................",
    ],
    # §12.3 New Items (9)
    "cycle5_note": [
        "................",
        "....KKKKKKKK....",
        "...KBBBBBBaaK...",
        "..KBWbbbbBaaK...",
        "..KBbTCCbBaaK...",
        "..KBbBBBBbaK....",
        "..KBbCCTBbBK....",
        "..KBbBBbTBbK....",
        "..KBbTCBBbBK....",
        "..KBbBBBBbbK....",
        "...KBbCCbbK.....",
        "...KBBbbbbK.....",
        "....KaaaaK......",
        ".....KKKK.......",
        "................",
        "................",
    ],
    "old_almanac": [
        "................",
        "...KKKKKKKKKK...",
        "..KccccccccccK..",
        "..KcBBBBBBBBcK..",
        "..KcBWYYWBBbcK..",
        "..KcBYYYYBBbcK..",
        "..KcBWYYWBBbcK..",
        "..KcBbbbbBBbcK..",
        "..KcBDDDDDDbcK..",
        "..KcBWWbWWbbcK..",
        "..KcBbbbbbbbcK..",
        "..KccccccccccK..",
        "...KKKKKKKKKK...",
        "................",
        "................",
        "................",
    ],
    "brass_compass_blueprint": [
        "................",
        "..KKKKKKKKKKKK..",
        ".KuuuuuuuuuuuuK.",
        ".KuUUUWWWWUUUuK.",
        ".KuUUWUUUUWUUuK.",
        ".KuUWUUYYUUWUuK.",
        ".KuUWUYCCYUWUuK.",
        ".KuUWUUYYUUWUuK.",
        ".KuUUWUUUUWUUuK.",
        ".KuUUUWWWWUUUuK.",
        ".KuUWWUUUUWWUuK.",
        ".KuuuuuuuuuuuuK.",
        "..KKKKKKKKKKKK..",
        "................",
        "................",
        "................",
    ],
    "brass_compass": [
        "................",
        "......KKKK......",
        ".....KGGGGK.....",
        "....KKYYYYKK....",
        "...KGYDDDDYGK...",
        "..KGYDDCCDDYGK..",
        "..KGYDDCWDDYGK..",
        "..KGYDDTTDDYGK..",
        "..KGYDDrDDDYGK..",
        "..KGYDDDDDDYGK..",
        "...KGYGGGGYGK...",
        "....KKGGGGKK....",
        ".....KKKKKK.....",
        "................",
        "................",
        "................",
    ],
    "ines_mercy_cup": [
        "................",
        "................",
        "...KKKKKKKKKK...",
        "..KLIIIIIIIIKL..",
        "..KLFFFFFFFFKL..",
        "..KMffFIIFffMK..",
        "...KMffffffMK...",
        "....KMMMMMMK....",
        ".....KSSMMK.....",
        "......KMMK......",
        "......KLLK......",
        ".....KMMMMK.....",
        "....KLLLLLLK....",
        "....KKKKKKKK....",
        "................",
        "................",
    ],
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
        "....KDDK........",
        "...KDLDK........",
        "..KDDDK.........",
        "..KLLK..........",
        "..KKK...........",
        "................",
    ],
    "core_extractor": [
        "................",
        "............KK..",
        "...........KLLK.",
        "..........KLKK..",
        "........KKGKK...",
        ".......KGYGGK...",
        "......KGTCCGK...",
        ".....KGTCCGGK...",
        "....KGtTTGGK....",
        "...KGDttGDK.....",
        "..KGGDDDDK......",
        ".KGYGKKDK.......",
        ".KGGK..K........",
        "..KK............",
        "................",
        "................",
    ],
    "sky_memory": [
        "................",
        ".......KK.......",
        "......KIIK......",
        ".....KIFFIK.....",
        "....KIFssFIK....",
        "...KIFsWIsFIK...",
        "..KIFsWIIWsFIK..",
        "..KIFssWWssFIK..",
        "..KIFssssssFIK..",
        "...KIFsWssFIK...",
        "....KIFffFIK....",
        ".....KIFFIK.....",
        "......KIIK......",
        ".......KK.......",
        "................",
        "................",
    ],
    "boss_core": [
        "................",
        ".....KKKKKK.....",
        "...KKGYYYYGKK...",
        "..KGYtCCCCtYGK..",
        "..KGtCWWWWCtGK..",
        ".KGYCWIIIIWCYGK.",
        ".KGYCWICCIWCYGK.",
        ".KGYCWIIIIWCYGK.",
        "..KGtCWWWWCtGK..",
        "..KGYtCCCCtYGK..",
        "...KKGYYYYGKK...",
        ".....KKKKKK.....",
        "................",
        "................",
        "................",
        "................",
    ],
}


def render_16(rows: list[str]) -> Image.Image:
    assert len(rows) == 16
    img = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    px = img.load()
    for y, row in enumerate(rows):
        assert len(row) == 16, f"Row {y} len={len(row)}"
        for x, ch in enumerate(row):
            px[x, y] = ITEM_PAL[ch]
    return img


def generate_v2_items():
    ITEM_DIR.mkdir(parents=True, exist_ok=True)
    for item_id, rows in V2_ITEM_SPRITES.items():
        img = render_16(rows)
        img.save(ITEM_DIR / f"{item_id}.png", "PNG")
    # Sync hollow_circle_tag.png -> vessel_zero_tag.png per CONTRACT v2 §12.1
    tag_img = render_16(V2_ITEM_SPRITES["hollow_circle_tag"])
    tag_img.save(ITEM_DIR / "vessel_zero_tag.png", "PNG")


# ---------------------------------------------------------------------------
# 4. ALL 22 CONTRACT v2.0.0 §12.4 BLOCK TEXTURES, MODELS & BLOCKSTATES
# ---------------------------------------------------------------------------
COFFIN_PHASES = [
    (0, "full",            "full",            (226, 198, 128)),
    (1, "waning_gibbous",  "waning_gibbous",  (138, 196, 214)),
    (2, "third_quarter",   "third_quarter",   (208, 162, 86)),
    (3, "waning_crescent", "waning_crescent", (184, 216, 232)),
    (4, "new_hollow",      "new",             (86, 216, 200)),   # abyssal:coffin_new
    (5, "waxing_crescent", "waxing_crescent", (182, 134, 224)),
    (6, "first_quarter",   "first_quarter",   (214, 126, 114)),
    (7, "waxing_gibbous",  "waxing_gibbous",  (132, 210, 196)),
]

SEAL_GODS = {
    "aureth": (236, 200, 108),  # solar gold
    "thalor": (76, 168, 206),   # abyssal sea blue
    "veyra":  (218, 134, 52),   # furnace brass-ember
    "nyxar":  (154, 222, 244),  # frost ice
    "kaelen": (176, 114, 226),  # dream amethyst
    "sereth": (204, 66, 76),    # oath hearth crimson
}


def _make_stone_slab(seed: int, central: bool = False) -> np.ndarray:
    rng = np.random.default_rng(seed)
    arr = np.zeros((16, 16, 4), dtype=np.uint8)
    for y in range(16):
        for x in range(16):
            n = int(rng.integers(28, 39))
            if x in (0, 15) or y in (0, 15):
                arr[y, x] = [14, 16, 22, 255]
            elif x in (1, 14) or y in (1, 14):
                arr[y, x] = [58, 52, 40, 255] if central else [46, 50, 58, 255]
            elif x in (2, 13) or y in (2, 13):
                arr[y, x] = [20, 24, 30, 255]
            else:
                dust = 14 if rng.random() < 0.14 else 0
                arr[y, x] = [n + dust, n + 2 + dust, n + 6 + dust, 255]
    return arr


def generate_coffins():
    COFFIN_DIR.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(808)

    side = np.zeros((16, 16, 4), dtype=np.uint8)
    for y in range(16):
        for x in range(16):
            n = int(rng.integers(26, 37))
            if y in (0, 15) or x in (0, 15):
                side[y, x] = [13, 16, 22, 255]
            elif y in (2, 13):
                side[y, x] = [52, 56, 66, 255]
            elif y in (3, 12):
                side[y, x] = [18, 21, 28, 255]
            elif x in (4, 11) and 4 <= y <= 11:
                side[y, x] = [20, 24, 32, 255]
            else:
                dust = 10 if (y <= 4 and rng.random() < 0.25) else 0
                side[y, x] = [n + dust, n + 2 + dust, n + 6 + dust, 255]
    for (rx, ry) in [(2, 4), (13, 4), (2, 11), (13, 11)]:
        side[ry, rx] = [142, 112, 54, 255]
    Image.fromarray(side, "RGBA").save(COFFIN_DIR / "coffin_side.png", "PNG")

    end = _make_stone_slab(809, central=False)
    for y in range(5, 11):
        for x in range(5, 11):
            end[y, x] = [18, 22, 28, 255] if (x in (5, 10) or y in (5, 10)) else [38, 42, 50, 255]
    Image.fromarray(end, "RGBA").save(COFFIN_DIR / "coffin_end.png", "PNG")

    inside = np.zeros((16, 16, 4), dtype=np.uint8)
    for y in range(16):
        for x in range(16):
            if x in (0, 15) or y in (0, 15):
                inside[y, x] = [34, 38, 46, 255]
            elif x in (1, 14) or y in (1, 14):
                inside[y, x] = [16, 18, 24, 255]
            else:
                n = int(rng.integers(14, 22))
                dust = 18 if rng.random() < 0.20 else 0
                inside[y, x] = [n + dust, n + 2 + dust, n + 5 + dust, 255]
    Image.fromarray(inside, "RGBA").save(COFFIN_DIR / "coffin_inside.png", "PNG")

    yy, xx = np.mgrid[0:16, 0:16].astype(np.float32)
    nx = (xx - 7.5) / 4.4
    ny = (yy - 7.5) / 4.4
    rr = np.sqrt(nx * nx + ny * ny)

    for idx, file_slug, block_slug, tint in COFFIN_PHASES:
        central = (file_slug == "new_hollow")
        lid = _make_stone_slab(900 + idx, central=central)
        tr, tg, tb = tint
        for y in range(3, 13):
            for x in range(3, 13):
                r = float(rr[y, x])
                if r > 1.15:
                    continue
                if central:
                    if 0.68 <= r <= 1.05:
                        lid[y, x] = [int(tr * 0.85), int(tg * 0.85), int(tb * 0.85), 255]
                    elif 0.50 <= r < 0.68:
                        lid[y, x] = [10, 14, 18, 255]
                    elif r < 0.50:
                        lid[y, x] = [24, 28, 34, 255]
                    elif 1.05 < r <= 1.15:
                        lid[y, x] = [12, 16, 20, 255]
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
                            lid[y, x] = [
                                min(255, int(155 + (tr - 155) * 0.55)),
                                min(255, int(150 + (tg - 150) * 0.55)),
                                min(255, int(142 + (tb - 142) * 0.55)),
                                255,
                            ]
                        else:
                            lid[y, x] = [14, 17, 23, 255]
                    elif 0.98 < r <= 1.15:
                        lid[y, x] = [13, 16, 22, 255]
        if central:
            for (cx, cy) in [(2, 2), (13, 2), (2, 13), (13, 13)]:
                lid[cy, cx] = [166, 132, 62, 255]

        lid_rel = f"coffin_lid_{idx}_{file_slug}"
        Image.fromarray(lid, "RGBA").save(COFFIN_DIR / f"{lid_rel}.png", "PNG")

        # Emit sculpted coffin block model (low stone sarcophagus 12px tall w/ carved moon lid!), blockstate & item model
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
                    "from": [1, 0, 1],
                    "to": [15, 11, 15],
                    "faces": {
                        "down":  {"uv": [1, 1, 15, 15], "texture": "#bottom", "cullface": "down"},
                        "up":    {"uv": [1, 1, 15, 15], "texture": "#lid"},
                        "north": {"uv": [1, 5, 15, 16], "texture": "#end"},
                        "south": {"uv": [1, 5, 15, 16], "texture": "#end"},
                        "west":  {"uv": [1, 5, 15, 16], "texture": "#side"},
                        "east":  {"uv": [1, 5, 15, 16], "texture": "#side"},
                    },
                },
                {
                    "from": [0, 11, 0],
                    "to": [16, 13, 16],
                    "faces": {
                        "down":  {"uv": [0, 0, 16, 16], "texture": "#bottom"},
                        "up":    {"uv": [0, 0, 16, 16], "texture": "#lid"},
                        "north": {"uv": [0, 0, 16, 2], "texture": "#end"},
                        "south": {"uv": [0, 0, 16, 2], "texture": "#end"},
                        "west":  {"uv": [0, 0, 16, 2], "texture": "#side"},
                        "east":  {"uv": [0, 0, 16, 2], "texture": "#side"},
                    },
                },
            ],
        }
        write_json_nobom(KUBE_MODELS_BLOCK / f"{block_id}.json", model)
        write_json_nobom(KUBE_BLOCKSTATES / f"{block_id}.json", {"variants": {"": {"model": f"abyssal:block/{block_id}"}}})
        write_json_nobom(KUBE_MODELS_ITEM / f"{block_id}.json", {"parent": f"abyssal:block/{block_id}"})


def _write_cube_all_block(block_id: str, tex_name: str | None = None):
    tex = tex_name or block_id
    write_json_nobom(KUBE_MODELS_BLOCK / f"{block_id}.json", {
        "parent": "minecraft:block/cube_all",
        "textures": {"all": f"abyssal:block/{tex}"},
    })
    write_json_nobom(KUBE_BLOCKSTATES / f"{block_id}.json", {
        "variants": {"": {"model": f"abyssal:block/{block_id}"}},
    })
    write_json_nobom(KUBE_MODELS_ITEM / f"{block_id}.json", {"parent": f"abyssal:block/{block_id}"})


def generate_other_v2_blocks():
    BLOCK_DIR.mkdir(parents=True, exist_ok=True)

    # 4A. tally_wall (count=7..15) — Tomb wall scratched with 7..15 fingernail tally marks!
    tally_variants = {}
    for cnt in range(7, 16):
        arr = _make_stone_slab(1100 + cnt, central=False)
        # Draw `cnt` bright pale-bone fingernail scratch marks arranged in up to 3 rows of 5
        for i in range(cnt):
            row = i // 5
            col = i % 5
            sx = 3 + col * 2 + (1 if col >= 4 else 0)
            sy = 3 + row * 4
            if sx < 14 and sy + 2 < 14:
                arr[sy, sx] = [196, 188, 172, 255]
                arr[sy + 1, sx] = [164, 156, 140, 255]
                arr[sy + 2, sx] = [128, 122, 110, 255]
                # Cross-slash on every 5th mark (tally bundle of 5)
                if col == 4 and sx - 7 >= 2:
                    for k in range(4):
                        arr[sy + (k % 3), sx - 7 + k * 2] = [212, 196, 164, 255]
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

    # 4B. seal_door — Unbreakable dark basalt tomb slab with 6 radial lock channels & central hollow-circle lock
    sd = _make_stone_slab(1200, central=True)
    for y in range(2, 14):
        sd[y, 7] = [20, 24, 32, 255]
        sd[y, 8] = [20, 24, 32, 255]
    # 6 golden-brass socket points arranged around central hollow lock
    for (gx, gy) in [(4, 4), (11, 4), (3, 8), (12, 8), (4, 11), (11, 11)]:
        sd[gy, gx] = [184, 142, 66, 255]
    # Central sculk-teal hollow ring
    for (rx, ry) in [(7, 6), (8, 6), (6, 7), (9, 7), (6, 8), (9, 8), (7, 9), (8, 9)]:
        sd[ry, rx] = [72, 206, 192, 255]
    Image.fromarray(sd, "RGBA").save(BLOCK_DIR / "seal_door.png", "PNG")
    _write_cube_all_block("seal_door")

    # 4C. seal_<godId> (6 blocks: aureth, thalor, veyra, nyxar, kaelen, sereth; property broken=false/true)
    for idx, (gid, (gr, gg, gb)) in enumerate(SEAL_GODS.items()):
        # Intact glowing seal
        intact = _make_stone_slab(1300 + idx, central=True)
        for y in range(4, 12):
            for x in range(4, 12):
                dist = abs(x - 7.5) + abs(y - 7.5)
                if 2.2 <= dist <= 4.0:
                    intact[y, x] = [gr, gg, gb, 255]
                elif dist < 2.2:
                    intact[y, x] = [min(255, gr + 35), min(255, gg + 35), min(255, gb + 35), 255] if (x + y) % 2 == 0 else [22, 26, 34, 255]
        Image.fromarray(intact, "RGBA").save(BLOCK_DIR / f"seal_{gid}.png", "PNG")

        # Broken cracked dark seal
        broken = _make_stone_slab(1350 + idx, central=False)
        for y in range(4, 12):
            for x in range(4, 12):
                dist = abs(x - 7.5) + abs(y - 7.5)
                if 2.5 <= dist <= 3.8:
                    broken[y, x] = [int(gr * 0.28), int(gg * 0.28), int(gb * 0.28), 255]
        # Diagonal fracture crack across stone
        for k in range(2, 14):
            cx = k
            cy = min(14, max(1, k + (1 if k % 3 == 0 else 0)))
            broken[cy, cx] = [8, 10, 14, 255]
            if cx + 1 < 15:
                broken[cy, cx + 1] = [18, 22, 28, 255]
        Image.fromarray(broken, "RGBA").save(BLOCK_DIR / f"seal_{gid}_broken.png", "PNG")

        write_json_nobom(KUBE_MODELS_BLOCK / f"seal_{gid}.json", {
            "parent": "minecraft:block/cube_all",
            "textures": {"all": f"abyssal:block/seal_{gid}"},
        })
        write_json_nobom(KUBE_MODELS_BLOCK / f"seal_{gid}_broken.json", {
            "parent": "minecraft:block/cube_all",
            "textures": {"all": f"abyssal:block/seal_{gid}_broken"},
        })
        write_json_nobom(KUBE_BLOCKSTATES / f"seal_{gid}.json", {
            "variants": {
                "broken=false": {"model": f"abyssal:block/seal_{gid}"},
                "broken=true":  {"model": f"abyssal:block/seal_{gid}_broken"},
            }
        })
        write_json_nobom(KUBE_MODELS_ITEM / f"seal_{gid}.json", {"parent": f"abyssal:block/seal_{gid}"})

    # 4D. heart_lever — Wren's brass clockwork heart lever housing + sculpted 3D lever block model
    hl = _make_stone_slab(1400, central=True)
    for y in range(3, 13):
        for x in range(3, 13):
            if x in (3, 12) or y in (3, 12):
                hl[y, x] = [176, 134, 58, 255]
            else:
                hl[y, x] = [118, 86, 38, 255]
    # Engraved half-moon emblem in brass plate
    for y in range(5, 11):
        for x in range(5, 8):
            hl[y, x] = [238, 206, 118, 255]
        for x in range(8, 11):
            hl[y, x] = [24, 22, 24, 255]
    Image.fromarray(hl, "RGBA").save(BLOCK_DIR / "heart_lever.png", "PNG")
    write_json_nobom(KUBE_MODELS_BLOCK / "heart_lever.json", {
        "parent": "minecraft:block/block",
        "textures": {"particle": "abyssal:block/heart_lever", "base": "abyssal:block/heart_lever"},
        "elements": [
            {
                "from": [4, 0, 4],
                "to": [12, 4, 12],
                "faces": {f: {"texture": "#base"} for f in ["down", "up", "north", "south", "west", "east"]},
            },
            {
                "from": [7, 3, 7],
                "to": [9, 13, 9],
                "rotation": {"origin": [8, 4, 8], "axis": "x", "angle": -22.5},
                "faces": {f: {"uv": [3, 3, 5, 13], "texture": "#base"} for f in ["down", "up", "north", "south", "west", "east"]},
            },
        ],
    })
    write_json_nobom(KUBE_BLOCKSTATES / "heart_lever.json", {"variants": {"": {"model": "abyssal:block/heart_lever"}}})
    write_json_nobom(KUBE_MODELS_ITEM / "heart_lever.json", {"parent": "abyssal:block/heart_lever"})

    # 4E. ledger_table — Carved stone pedestal with open Cycle Book ("Sổ Chu Kỳ") on top
    lt_top = _make_stone_slab(1410, central=True)
    # Open book pages on top (x:3..12, y:4..11)
    for y in range(4, 12):
        for x in range(3, 13):
            if x in (3, 12) or y in (4, 11):
                lt_top[y, x] = [74, 42, 26, 255]  # dark leather cover
            elif x in (7, 8):
                lt_top[y, x] = [110, 96, 76, 255]  # spine crease
            else:
                # Parchment with dried ink writing lines
                lt_top[y, x] = [68, 56, 48, 255] if (y in (6, 8, 10) and x not in (4, 11)) else [212, 198, 168, 255]
    lt_side = _make_stone_slab(1411, central=True)
    for x in range(2, 14):
        lt_side[3, x] = [176, 136, 62, 255]
        lt_side[12, x] = [176, 136, 62, 255]
    Image.fromarray(lt_top, "RGBA").save(BLOCK_DIR / "ledger_table_top.png", "PNG")
    Image.fromarray(lt_side, "RGBA").save(BLOCK_DIR / "ledger_table_side.png", "PNG")
    Image.fromarray(lt_top, "RGBA").save(BLOCK_DIR / "ledger_table.png", "PNG")
    write_json_nobom(KUBE_MODELS_BLOCK / "ledger_table.json", {
        "parent": "minecraft:block/cube_bottom_top",
        "textures": {
            "top": "abyssal:block/ledger_table_top",
            "side": "abyssal:block/ledger_table_side",
            "bottom": "abyssal:block/ledger_table_side",
        },
    })
    write_json_nobom(KUBE_BLOCKSTATES / "ledger_table.json", {"variants": {"": {"model": "abyssal:block/ledger_table"}}})
    write_json_nobom(KUBE_MODELS_ITEM / "ledger_table.json", {"parent": "abyssal:block/ledger_table"})

    # 4F. eighth_axle — Empty 8th axle socket seat (machined deepslate + octagonal brass socket ring)
    ea_top = _make_stone_slab(1420, central=True)
    yy, xx = np.mgrid[0:16, 0:16].astype(np.float32)
    rr = np.sqrt(((xx - 7.5) / 5.5) ** 2 + ((yy - 7.5) / 5.5) ** 2)
    for y in range(16):
        for x in range(16):
            r = float(rr[y, x])
            if 0.72 <= r <= 1.05:
                ea_top[y, x] = [188, 144, 66, 255] if (x + y) % 2 == 0 else [142, 106, 48, 255]
            elif r < 0.72:
                ea_top[y, x] = [10, 14, 20, 255]  # empty hollow seat!
    ea_side = _make_stone_slab(1421, central=True)
    for y in range(2, 14):
        for x in (3, 7, 8, 12):
            ea_side[y, x] = [174, 134, 60, 255] if y % 2 == 0 else [118, 88, 42, 255]
    for (sx, sy) in [(5, 5), (10, 9), (6, 11)]:
        ea_side[sy, sx] = [66, 208, 192, 255]
    Image.fromarray(ea_top, "RGBA").save(BLOCK_DIR / "eighth_axle_top.png", "PNG")
    Image.fromarray(ea_side, "RGBA").save(BLOCK_DIR / "eighth_axle_side.png", "PNG")
    Image.fromarray(ea_top, "RGBA").save(BLOCK_DIR / "eighth_axle.png", "PNG")
    write_json_nobom(KUBE_MODELS_BLOCK / "eighth_axle.json", {
        "parent": "minecraft:block/cube_bottom_top",
        "textures": {
            "top": "abyssal:block/eighth_axle_top",
            "side": "abyssal:block/eighth_axle_side",
            "bottom": "abyssal:block/eighth_axle_side",
        },
    })
    write_json_nobom(KUBE_BLOCKSTATES / "eighth_axle.json", {"variants": {"": {"model": "abyssal:block/eighth_axle"}}})
    write_json_nobom(KUBE_MODELS_ITEM / "eighth_axle.json", {"parent": "abyssal:block/eighth_axle"})

    # 4G. machine_core — Pressurized Reality-Engine Core (interlocking brass cage + blazing sculk-white core + heat fissures)
    mc = np.zeros((16, 16, 4), dtype=np.uint8)
    for y in range(16):
        for x in range(16):
            r = math.hypot(x - 7.5, y - 7.5)
            if x in (0, 15) or y in (0, 15):
                mc[y, x] = [20, 18, 22, 255]
            elif x in (1, 14) or y in (1, 14):
                mc[y, x] = [176, 134, 58, 255]
            elif r <= 2.4:
                mc[y, x] = [226, 252, 248, 255]
            elif r <= 4.3:
                mc[y, x] = [74, 226, 208, 255]
            elif r <= 5.5:
                mc[y, x] = [212, 164, 72, 255] if (x + y) % 2 == 0 else [168, 42, 46, 255]
            else:
                mc[y, x] = [24, 30, 38, 255]
    Image.fromarray(mc, "RGBA").save(BLOCK_DIR / "machine_core.png", "PNG")
    _write_cube_all_block("machine_core")

    # 4H. memory_vial_chest — Elin's dark oak & brass reliquary chest with glowing cyan vials inside
    def _make_chest_face(seed: int, front_kind: str | None = None) -> np.ndarray:
        rng = np.random.default_rng(seed)
        c = np.zeros((16, 16, 4), dtype=np.uint8)
        for y in range(16):
            for x in range(16):
                if x in (0, 15) or y in (0, 15):
                    c[y, x] = [18, 16, 20, 255]
                elif x in (1, 14) or y in (1, 14) or y == 5:
                    c[y, x] = [154, 118, 54, 255] if front_kind != "relic" else [86, 92, 102, 255]
                else:
                    n = int(rng.integers(38, 49))
                    c[y, x] = [n + 10, n, n - 4, 255] if front_kind != "relic" else [n, n + 3, n + 8, 255]
        if front_kind == "memory":
            # Brass clasp + glowing teal memory vial window
            c[4:7, 7:9] = [224, 186, 96, 255]
            c[8:13, 4:12] = [16, 24, 30, 255]
            for vx in (5, 7, 9, 10):
                c[9:12, vx] = [78, 226, 208, 255]
        elif front_kind == "relic":
            # Iron clasp + engraved hollow circle emblem!
            c[4:7, 7:9] = [192, 152, 74, 255]
            for (rx, ry) in [(7, 8), (8, 8), (6, 9), (9, 9), (6, 10), (9, 10), (7, 11), (8, 11)]:
                c[ry, rx] = [212, 174, 92, 255]
        return c

    mv_top = _make_chest_face(1430)
    mv_side = _make_chest_face(1431)
    mv_front = _make_chest_face(1432, "memory")
    Image.fromarray(mv_top, "RGBA").save(BLOCK_DIR / "memory_vial_chest_top.png", "PNG")
    Image.fromarray(mv_side, "RGBA").save(BLOCK_DIR / "memory_vial_chest_side.png", "PNG")
    Image.fromarray(mv_front, "RGBA").save(BLOCK_DIR / "memory_vial_chest_front.png", "PNG")
    Image.fromarray(mv_front, "RGBA").save(BLOCK_DIR / "memory_vial_chest.png", "PNG")
    write_json_nobom(KUBE_MODELS_BLOCK / "memory_vial_chest.json", {
        "parent": "minecraft:block/orientable",
        "textures": {
            "top": "abyssal:block/memory_vial_chest_top",
            "front": "abyssal:block/memory_vial_chest_front",
            "side": "abyssal:block/memory_vial_chest_side",
        },
    })
    write_json_nobom(KUBE_BLOCKSTATES / "memory_vial_chest.json", {"variants": {"": {"model": "abyssal:block/memory_vial_chest"}}})
    write_json_nobom(KUBE_MODELS_ITEM / "memory_vial_chest.json", {"parent": "abyssal:block/memory_vial_chest"})

    # 4I. relic_chest — Dusty iron-banded tomb relic chest engraved with hollow circle
    rc_top = _make_chest_face(1440, "relic")
    rc_top[4:12, 4:12] = [34, 38, 46, 255]
    rc_side = _make_chest_face(1441, "relic")
    rc_side[4:12, 4:12] = [34, 38, 46, 255]
    rc_front = _make_chest_face(1442, "relic")
    Image.fromarray(rc_top, "RGBA").save(BLOCK_DIR / "relic_chest_top.png", "PNG")
    Image.fromarray(rc_side, "RGBA").save(BLOCK_DIR / "relic_chest_side.png", "PNG")
    Image.fromarray(rc_front, "RGBA").save(BLOCK_DIR / "relic_chest_front.png", "PNG")
    Image.fromarray(rc_front, "RGBA").save(BLOCK_DIR / "relic_chest.png", "PNG")
    write_json_nobom(KUBE_MODELS_BLOCK / "relic_chest.json", {
        "parent": "minecraft:block/orientable",
        "textures": {
            "top": "abyssal:block/relic_chest_top",
            "front": "abyssal:block/relic_chest_front",
            "side": "abyssal:block/relic_chest_side",
        },
    })
    write_json_nobom(KUBE_BLOCKSTATES / "relic_chest.json", {"variants": {"": {"model": "abyssal:block/relic_chest"}}})
    write_json_nobom(KUBE_MODELS_ITEM / "relic_chest.json", {"parent": "abyssal:block/relic_chest"})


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
    font = ImageFont.load_default()
    bbox = d.textbbox((0, 0), title, font=font)
    tw = bbox[2] - bbox[0]
    d.text(((size - tw) // 2, 10), title, fill=BRASS, font=font)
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
    generate_moons()
    generate_v2_items()
    generate_coffins()
    generate_other_v2_blocks()
    generate_canon_v3_plates()
    print("Generated all CONTRACT v2.0.0 visual assets, block models & blockstates!")


if __name__ == "__main__":
    main()
