#!/usr/bin/env python3
"""
Generate CANON v3 ("Tám Pha Trăng") visual assets for Abyssal Covenant (@artist).

All existing v1.1 CONTRACT assets remain completely untouched so `lint.mjs` stays green.
Outputs:
  1. 7 Vessel skins (64x64 RGBA standard Minecraft skin UV layout):
     pack/kubejs/assets/abyssal/textures/entity/vessels/{elin,lucia,oda,wren,ines,yara,rosa}.png
  2. Moon-phase coffin block texture set (16x16 RGBA, 7 phases + central hollow-circle 8th + 3 stone faces):
     pack/kubejs/assets/abyssal/textures/block/coffin/coffin_{side,end,inside}.png
     pack/kubejs/assets/abyssal/textures/block/coffin/coffin_lid_{0..7}_*.png
  3. Hollow-circle bronze tag item texture (16x16 RGBA):
     pack/kubejs/assets/abyssal/textures/item/hollow_circle_tag.png
  4. Gear-tooth false moon phases (128x64 RGBA) & True smooth moon (64x64 RGBA):
     pack/resourcepacks/AbyssalCovenantRP/assets/abyssal/textures/environment/moon_phases_gear.png
     pack/resourcepacks/AbyssalCovenantRP/assets/abyssal/textures/environment/true_moon.png
  5. High-res 200x200 CANON v3 codex/emblem plates (matching Patchouli 200x200 frame convention):
     pack/kubejs/assets/abyssal/textures/gui/canon_v3/{hollow_circle_emblem,gear_vs_true_moon,tomb_eight_coffins}.png
"""

import math
import pathlib
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from gen_font import draw_glyph

ROOT = pathlib.Path(__file__).resolve().parents[2]
KUBE_TEX = ROOT / "pack" / "kubejs" / "assets" / "abyssal" / "textures"
RP_ABYSSAL_ENV = ROOT / "pack" / "resourcepacks" / "AbyssalCovenantRP" / "assets" / "abyssal" / "textures" / "environment"

VESSEL_DIR = KUBE_TEX / "entity" / "vessels"
COFFIN_DIR = KUBE_TEX / "block" / "coffin"
ITEM_DIR = KUBE_TEX / "item"
GUI_V3_DIR = KUBE_TEX / "gui" / "canon_v3"

# Shared Ael palette & framing constants (matching existing tools/art/gen_patchouli_art.py)
BG = (18, 21, 28, 244)
PANEL = (26, 30, 40, 255)
BORDER_OUTER = (130, 100, 46, 255)
BORDER_INNER = (36, 128, 124, 255)
TEAL = (78, 224, 204, 255)
TEAL_DIM = (28, 118, 114, 200)
BONE = (224, 214, 192, 255)
BRASS = (196, 154, 72, 255)
CRIMSON = (168, 38, 48, 255)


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
# 1. SEVEN VESSEL SKINS (64x64 RGBA, standard Minecraft UV layout)
# ---------------------------------------------------------------------------
# Every Vessel shares Ael's underlying pale moon-ivory facial structure
# ("cả bảy người ngươi vừa giết là cùng một khuôn mặt: Ael" - CANON §7),
# differentiated by hair, eyes/blindfold, dress, overlay, and lore accessories.

AEL_SKIN = rgba("#e4d8cc")
AEL_SKIN_SH = rgba("#c9b9aa")
AEL_SKIN_HI = rgba("#efe6dc")
AEL_BLUSH = rgba("#d9b3ae")
AEL_LIP = rgba("#b98884")


def fill_rect(px, x: int, y: int, w: int, h: int, col: tuple[int, int, int, int], noise_seed: int = 0, jitter: int = 0):
    rng = np.random.default_rng(noise_seed) if jitter > 0 else None
    for yy in range(y, y + h):
        for xx in range(x, x + w):
            if jitter > 0 and col[3] > 0:
                dj = int(rng.integers(-jitter, jitter + 1))
                c = (
                    max(0, min(255, col[0] + dj)),
                    max(0, min(255, col[1] + dj)),
                    max(0, min(255, col[2] + dj)),
                    col[3],
                )
                px[xx, yy] = c
            else:
                px[xx, yy] = col


def paint_box(px, ox: int, oy: int, w: int, h: int, d: int, base_col: tuple[int, int, int, int], seed: int = 1):
    """Fill all 6 faces of a standard Minecraft UV box at origin (ox, oy) with subtle directional shading."""
    top = shade(base_col, 1.07)
    bot = shade(base_col, 0.78)
    front = base_col
    side = shade(base_col, 0.90)
    back = shade(base_col, 0.85)
    fill_rect(px, ox + d, oy, w, d, top, seed + 1, 5)               # Top
    fill_rect(px, ox + d + w, oy, w, d, bot, seed + 2, 5)          # Bottom
    fill_rect(px, ox, oy + d, d, h, side, seed + 3, 5)             # Right
    fill_rect(px, ox + d, oy + d, w, h, front, seed + 4, 5)        # Front
    fill_rect(px, ox + d + w, oy + d, d, h, side, seed + 5, 5)     # Left
    fill_rect(px, ox + d + w + d, oy + d, w, h, back, seed + 6, 5) # Back


def paint_ael_base_head(
    px,
    hair_dark: tuple[int, int, int, int],
    hair_mid: tuple[int, int, int, int],
    hair_hi: tuple[int, int, int, int],
    eye_col: tuple[int, int, int, int],
    eye_white: tuple[int, int, int, int] = (242, 240, 236, 255),
    blush: tuple[int, int, int, int] = AEL_BLUSH,
    undereye: tuple[int, int, int, int] | None = None,
    seed: int = 10,
):
    """Paint Ael's shared pale facial structure onto Head base (0,0)-(32,16)."""
    # Fill hair wrap on top, sides, back, and base skin on front + chin
    paint_box(px, 0, 0, 8, 8, 8, hair_mid, seed=seed)
    fill_rect(px, 16, 0, 8, 8, AEL_SKIN_SH)  # Bottom of head (chin/neck)

    # Hair highlights on top & back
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
    # Side hair framing around ears/cheeks
    for side_x in (0, 16):
        for y in range(8, 16):
            for x in range(side_x, side_x + 8):
                if (x + y) % 3 == 0:
                    px[x, y] = hair_dark
        # Tiny peek of pale cheek on inner front edge of sides
        px[7, 12] = AEL_SKIN_SH
        px[7, 13] = AEL_SKIN_SH
        px[16, 12] = AEL_SKIN_SH
        px[16, 13] = AEL_SKIN_SH

    # Front Face (x: 8..15, y: 8..15)
    fill_rect(px, 8, 8, 8, 8, AEL_SKIN, seed + 20, 3)
    # Soft facial shading (consistent Ael bone structure)
    for y in range(10, 16):
        px[8, y] = AEL_SKIN_SH
        px[15, y] = AEL_SKIN_SH
    px[8, 15] = shade(AEL_SKIN_SH, 0.92)
    px[15, 15] = shade(AEL_SKIN_SH, 0.92)
    px[11, 10] = AEL_SKIN_HI
    px[12, 10] = AEL_SKIN_HI

    # Hairline / bangs on base layer (y=8..9)
    fill_rect(px, 8, 8, 8, 2, hair_mid, seed + 21, 4)
    px[8, 10] = hair_dark
    px[15, 10] = hair_dark
    px[10, 9] = hair_hi
    px[13, 9] = hair_hi
    px[11, 9] = AEL_SKIN  # subtle parting peek

    # Brows (y=10)
    brow = shade(hair_dark, 0.95)
    px[9, 10] = brow
    px[10, 10] = brow
    px[13, 10] = brow
    px[14, 10] = brow

    # Eyes (y=11..12): expressive 2x2 feminine Minecraft eyes (outer sclera/lash, inner iris)
    lash = shade(hair_dark, 0.65)
    eye_hi = blend(eye_col, (255, 255, 255, 255), 0.38)
    # Right eye (x=9..10)
    px[9, 11] = eye_white
    px[10, 11] = eye_col
    px[9, 12] = blend(eye_white, AEL_SKIN, 0.25)
    px[10, 12] = eye_hi
    # Left eye (x=13..14)
    px[13, 11] = eye_col
    px[14, 11] = eye_white
    px[13, 12] = eye_hi
    px[14, 12] = blend(eye_white, AEL_SKIN, 0.25)
    # Subtle lash shadow on outer corner
    px[8, 11] = lash
    px[15, 11] = lash

    # Optional undereye (e.g. Yara sleepwalker) or blush
    if undereye is not None:
        px[9, 13] = undereye
        px[10, 13] = undereye
        px[13, 13] = undereye
        px[14, 13] = undereye
    else:
        px[9, 13] = blush
        px[14, 13] = blush

    # Subtle nose & lips (shared Ael silhouette)
    px[11, 13] = AEL_SKIN_SH
    px[11, 14] = AEL_LIP
    px[12, 14] = AEL_LIP


def paint_limbs_base(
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
    """Paint arms (Right 40,16 & Left 32,48) and legs (Right 0,16 & Left 16,48)."""
    # Right Arm (40,16) 4x12x4
    paint_box(px, 40, 16, 4, 12, 4, sleeve_col, seed=seed)
    # Cuff & hands on lower rows (y=28..31)
    for x in range(40, 56):
        px[x, 28] = cuff_col
        for y in range(29, 32):
            px[x, y] = skin_hand
    fill_rect(px, 48, 16, 4, 4, shade(skin_hand, 0.9))

    # Left Arm (32,48) 4x12x4
    arm_l_col = left_arm_metal if left_arm_metal else sleeve_col
    paint_box(px, 32, 48, 4, 12, 4, arm_l_col, seed=seed + 7)
    if left_arm_metal:
        # Mechanical brass wrist joints (Wren)
        for x in range(32, 48):
            px[x, 56] = shade(left_arm_metal, 0.65)
            px[x, 60] = shade(left_arm_metal, 1.25)
            px[x, 62] = shade(left_arm_metal, 0.72)
    else:
        for x in range(32, 48):
            px[x, 60] = cuff_col
            for y in range(61, 64):
                px[x, y] = skin_hand
        fill_rect(px, 40, 48, 4, 4, shade(skin_hand, 0.9))

    # Right Leg (0,16) and Left Leg (16,48)
    for (ox, oy, s) in [(0, 16, seed + 14), (16, 48, seed + 21)]:
        paint_box(px, ox, oy, 4, 12, 4, skirt_col, seed=s)
        if barefoot:
            for x in range(ox, ox + 16):
                for y in range(oy + 12, oy + 16):
                    px[x, y] = AEL_SKIN if y >= oy + 14 else AEL_SKIN_SH
            fill_rect(px, ox + 8, oy, 4, 4, AEL_SKIN_SH)
        else:
            for x in range(ox, ox + 16):
                px[x, oy + 11] = shade(boot_col, 1.15)
                for y in range(oy + 12, oy + 16):
                    px[x, y] = shade(boot_col, 0.92 if y == oy + 15 else 1.0)
            fill_rect(px, ox + 8, oy, 4, 4, shade(boot_col, 0.7))


def make_vessel_elin() -> Image.Image:
    """Elin — Người trông mộ (Pha Gần Tròn / Waxing Gibbous, Malyth). Hooded dark slate robe, sculk-teal trim, lantern/key belt."""
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    px = img.load()
    hair_d, hair_m, hair_h = rgba("#171c26"), rgba("#242d3d"), rgba("#41526b")
    robe_d, robe_m, trim = rgba("#191e27"), rgba("#252d3a"), rgba("#2d9d95")
    brass, boot = rgba("#c29b4a"), rgba("#12151c")

    paint_ael_base_head(px, hair_d, hair_m, hair_h, eye_col=rgba("#4fd4c6"), seed=101)
    # Pale silver moon-lock accent in front bangs
    px[14, 9] = rgba("#c8d6dc")
    px[14, 10] = rgba("#a8bbc4")

    # Torso base (16,16)
    paint_box(px, 16, 16, 8, 12, 4, robe_m, seed=102)
    # Neckline & pale collar peek
    px[23, 20] = AEL_SKIN
    px[24, 20] = AEL_SKIN
    # Waxing-gibbous moon embroidery on chest (x:22..25, y:22..25)
    for (x, y) in [(23, 22), (24, 22), (23, 23), (24, 23), (25, 23), (23, 24), (24, 24), (25, 24), (23, 25), (24, 25)]:
        px[x, y] = rgba("#d8c896")
    px[22, 23] = rgba("#3e4c5c")
    px[22, 24] = rgba("#3e4c5c")
    # Tomb-keeper belt with brass clasp & memory-vial sheen
    for x in range(16, 40):
        px[x, 28] = robe_d
    px[23, 28] = brass
    px[24, 28] = brass
    px[21, 29] = rgba("#58e0d0")  # tiny hanging memory vial
    px[26, 29] = brass            # tomb key

    paint_limbs_base(px, robe_m, trim, AEL_SKIN, robe_d, boot, seed=103)

    # Hat overlay (32,0)-(64,16): Deep mourning hood with subtle sculk-teal inner trim
    paint_box(px, 32, 0, 8, 8, 8, robe_d, seed=104)
    # Cut open face window in front of hood (41..46, 10..15)
    fill_rect(px, 41, 10, 6, 6, (0, 0, 0, 0))
    hood_trim = rgba("#1f746f")
    for x in range(40, 48):
        px[x, 8] = robe_d
        px[x, 9] = hood_trim if 41 <= x <= 46 else robe_d
    for y in range(10, 16):
        px[40, y] = hood_trim if y % 2 == 0 else robe_d
        px[47, y] = hood_trim if y % 2 == 0 else robe_d
    # Transparent chin bottom on overlay
    fill_rect(px, 48, 0, 8, 8, (0, 0, 0, 0))

    # Jacket overlay (16,32): Draped cloak lapels & shoulder mantle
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
    """Lucia — Thánh nữ cầm kiếm (Pha Tròn / Full Moon, Aureth). Blindfold with gold filigree, ivory-gold paladin armor, crimson sash."""
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    px = img.load()
    hair_d, hair_m, hair_h = rgba("#a89365"), rgba("#d6c69c"), rgba("#f0e6c8")
    ivory, gold, crimson, steel = rgba("#ded8c6"), rgba("#d4a84c"), rgba("#8c202c"), rgba("#8f98a6")

    # Milky pale blind eyes on base face
    paint_ael_base_head(px, hair_d, hair_m, hair_h, eye_col=rgba("#dcd6c4"), eye_white=rgba("#e8e4d8"), seed=201)

    # Torso: Ivory & gold paladin surcoat
    paint_box(px, 16, 16, 8, 12, 4, ivory, seed=202)
    # Gold collar & full-moon sun disc emblem on chest
    for x in range(20, 28):
        px[x, 20] = gold
    for (x, y) in [(23, 22), (24, 22), (22, 23), (23, 23), (24, 23), (25, 23), (22, 24), (23, 24), (24, 24), (25, 24), (23, 25), (24, 25)]:
        px[x, y] = gold
    px[23, 23] = rgba("#fff2b8")
    px[24, 24] = rgba("#fff2b8")
    # Crimson church sash diagonal & belt
    for x in range(16, 40):
        px[x, 28] = crimson
    px[23, 28] = gold
    px[24, 28] = gold
    px[21, 27] = crimson
    px[22, 29] = crimson
    px[22, 30] = crimson

    paint_limbs_base(px, ivory, gold, AEL_SKIN, ivory, steel, seed=203)
    # Steel & gold pauldrons on arm overlays
    for (ox, oy) in [(40, 32), (48, 48)]:
        for x in range(ox, ox + 16):
            for y in range(oy + 4, oy + 8):
                px[x, y] = steel if y < oy + 7 else gold

    # Hat overlay (32,0): White-gold silk blindfold across eyes + golden halo circlet
    for x in range(32, 64):
        px[x, 11] = ivory
        px[x, 12] = shade(ivory, 0.92)
    # Gold embroidery on center of blindfold
    px[43, 11] = gold
    px[44, 11] = gold
    px[43, 12] = gold
    px[44, 12] = gold
    # Golden circlet on forehead
    for x in range(40, 48):
        px[x, 9] = gold
    px[43, 8] = rgba("#fff2b8")
    px[44, 8] = rgba("#fff2b8")
    # Long pale hair cascade on back overlay
    fill_rect(px, 56, 10, 8, 6, hair_m, 205, 5)
    return img


def make_vessel_oda() -> Image.Image:
    """Oda — Nữ thuyền trưởng (Pha Khuyết Dần / Waning Gibbous, Thalor). Sea-weathered navy captain's coat, brass buttons, salt scarf."""
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    px = img.load()
    hair_d, hair_m, hair_h = rgba("#222d36"), rgba("#344552"), rgba("#536c7e")
    navy, navy_d, shirt, brass = rgba("#1f3a4d"), rgba("#142634"), rgba("#cfc9bc"), rgba("#c49a48")
    sea_teal = rgba("#3c8ca0")

    paint_ael_base_head(px, hair_d, hair_m, hair_h, eye_col=rgba("#4aa8c2"), seed=301)

    # Torso: Open captain's coat over salt-stained ivory shirt
    paint_box(px, 16, 16, 8, 12, 4, navy, seed=302)
    # Ivory shirt V-front
    for y in range(20, 28):
        px[23, y] = shirt
        px[24, y] = shirt
    # Double-breasted brass buttons
    for y in (22, 24, 26):
        px[21, y] = brass
        px[26, y] = brass
    # Heavy captain's belt & compass buckle
    for x in range(16, 40):
        px[x, 28] = rgba("#3b281c")
    px[23, 28] = brass
    px[24, 28] = sea_teal

    paint_limbs_base(px, navy, brass, AEL_SKIN, navy_d, rgba("#241a14"), seed=303)

    # Hat overlay: Sea-captain's weathered brimmed cap + brass pin + windswept hair
    paint_box(px, 32, 0, 8, 3, 8, navy_d, seed=304)
    for x in range(32, 64):
        px[x, 10] = brass if (x in (43, 44)) else navy_d
    # Salt-swept side hair strands on overlay
    for y in range(11, 16):
        px[40, y] = hair_d
        px[47, y] = hair_d
    # Jacket overlay: Heavy flared coat lapels & sea-foam scarf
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
    """Wren — Thợ máy (Pha Hạ Huyền / Third Quarter, Veyra). Brass clockwork heart w/ half-moon engraving, mechanical left arm, goggles."""
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    px = img.load()
    hair_d, hair_m, hair_h = rgba("#4e2418"), rgba("#753928"), rgba("#9e543a")
    leather, vest, brass, brass_hi = rgba("#3b2b22"), rgba("#543d30"), rgba("#c49642"), rgba("#f0cb72")
    soot = rgba("#262220")

    paint_ael_base_head(px, hair_d, hair_m, hair_h, eye_col=rgba("#d69a3c"), seed=401)
    # Faint furnace ash smudge on cheek
    px[9, 13] = rgba("#9c8f84")

    # Torso: Mechanic leather vest + OPEN COLLAR showing brass clockwork heart with half-moon!
    paint_box(px, 16, 16, 8, 12, 4, vest, seed=402)
    # Pale skin throat above heart housing
    px[23, 20] = AEL_SKIN
    px[24, 20] = AEL_SKIN
    # Brass clockwork heart plate (x:22..25, y:21..25) with carved Third-Quarter half-moon (left lit, right dark)
    for y in range(21, 26):
        for x in range(22, 26):
            px[x, y] = brass
    # Half-moon core inside brass heart
    px[23, 22] = brass_hi
    px[23, 23] = rgba("#ffea9e")
    px[23, 24] = brass_hi
    px[24, 22] = soot
    px[24, 23] = rgba("#1e1a18")
    px[24, 24] = soot
    # Leather tool belt with brass gear rivets
    for x in range(16, 40):
        px[x, 28] = leather
    for x in (20, 23, 24, 27):
        px[x, 28] = brass

    # Left arm is mechanical tarnished brass!
    paint_limbs_base(px, leather, brass, AEL_SKIN, soot, rgba("#261c16"), seed=403, left_arm_metal=brass)

    # Hat overlay: Brass mechanic goggles resting on forehead
    for x in range(32, 64):
        px[x, 9] = leather
    for (x, y) in [(41, 8), (42, 8), (41, 9), (42, 9), (45, 8), (46, 8), (45, 9), (46, 9)]:
        px[x, y] = brass
    px[41, 9] = rgba("#58d6ca")  # glowing lens glint
    px[46, 9] = rgba("#58d6ca")
    px[43, 9] = brass_hi
    px[44, 9] = brass_hi

    # Jacket overlay: Straps & leather apron edges framing the exposed brass heart
    for y in range(36, 48):
        px[20, y] = leather
        px[27, y] = leather
    for x in range(21, 27):
        px[x, 42] = leather
        px[x, 43] = leather
        px[x, 46] = brass if x in (22, 25) else leather
    return img


def make_vessel_ines() -> Image.Image:
    """Ines — Y sĩ vùng tuyết (Pha Trăng Tàn / Waning Crescent, Nyxar). Frost-silver hair, fur-lined winter healer cloak, apothecary phials."""
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    px = img.load()
    hair_d, hair_m, hair_h = rgba("#8fa2b2"), rgba("#c4d1dc"), rgba("#e4edf4")
    cloak, cloak_d, fur, vial_g = rgba("#465969"), rgba("#2c3945"), rgba("#d6dfe6"), rgba("#5ad2b8")

    paint_ael_base_head(px, hair_d, hair_m, hair_h, eye_col=rgba("#7dc2dc"), blush=rgba("#d4b4be"), seed=501)

    # Torso: Layered winter healer tunic
    paint_box(px, 16, 16, 8, 12, 4, cloak, seed=502)
    # Pale bone-white healer cross/crescent trim & fur neckline
    for x in range(21, 27):
        px[x, 20] = fur
    # Tiny waning crescent brooch on chest
    px[23, 22] = fur
    px[22, 23] = fur
    px[22, 24] = fur
    px[23, 25] = fur
    # Apothecary belt with medicine phials (mercy draught!)
    for x in range(16, 40):
        px[x, 28] = cloak_d
    px[21, 28] = vial_g
    px[21, 29] = vial_g
    px[26, 28] = rgba("#c94a58")
    px[26, 29] = rgba("#c94a58")

    paint_limbs_base(px, cloak, fur, AEL_SKIN, cloak_d, rgba("#283038"), seed=503)

    # Hat overlay: Fur-trimmed winter hood framing face + frost braid
    for x in range(40, 48):
        px[x, 8] = cloak_d
        px[x, 9] = fur
    for y in range(10, 15):
        px[40, y] = fur
        px[47, y] = fur
    fill_rect(px, 56, 8, 8, 8, cloak_d, 504, 4)

    # Jacket overlay: Thick white wolf-fur mantle across shoulders
    for x in range(16, 40):
        px[x, 36] = fur
        px[x, 37] = shade(fur, 0.92)
    px[23, 38] = fur
    px[24, 38] = fur
    return img


def make_vessel_yara() -> Image.Image:
    """Yara — Cô gái mộng du (Pha Lưỡi Liềm Đầu / Waxing Crescent, Kaelen). Tousled violet-black hair, sleepless eyes, pale nightgown, barefoot."""
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    px = img.load()
    hair_d, hair_m, hair_h = rgba("#1b1326"), rgba("#322247"), rgba("#533975")
    gown, gown_sh, shawl, silver = rgba("#c4bdd0"), rgba("#978ca8"), rgba("#4a3366"), rgba("#dde4f0")

    paint_ael_base_head(
        px, hair_d, hair_m, hair_h,
        eye_col=rgba("#b278e2"),
        undereye=rgba("#8c7c9e"),  # sleepless dark circles
        seed=601,
    )

    # Torso: Flowing pale dream-shroud nightgown
    paint_box(px, 16, 16, 8, 12, 4, gown, seed=602)
    px[23, 20] = AEL_SKIN
    px[24, 20] = AEL_SKIN
    # Silver waxing-crescent pin at collar
    px[24, 22] = silver
    px[25, 23] = silver
    px[25, 24] = silver
    px[24, 25] = silver
    # Soft violet ribbon waist
    for x in range(16, 40):
        px[x, 27] = shawl

    paint_limbs_base(px, gown, gown_sh, AEL_SKIN, gown, gown_sh, seed=603, barefoot=True)

    # Hat overlay: Long messy tousled hair strands hanging across one cheek
    fill_rect(px, 56, 8, 8, 8, hair_m, 604, 5)
    for y in range(8, 15):
        px[40, y] = hair_d
        px[47, y] = hair_d
    px[41, 10] = hair_m
    px[46, 10] = hair_m
    px[46, 11] = hair_d
    px[46, 12] = hair_d

    # Jacket overlay: Drifting dream-shawl ribbons
    for y in range(36, 45):
        px[20, y] = shawl
        px[27, y] = shawl
    for x in range(21, 27):
        px[x, 36] = shawl
    return img


def make_vessel_rosa() -> Image.Image:
    """Rosa — Cô gái làm bánh (Pha Thượng Huyền / First Quarter, Sereth). Warm chestnut braids, flour-dusted apron, gold wedding ring."""
    img = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    px = img.load()
    hair_d, hair_m, hair_h = rgba("#4d2c1c"), rgba("#75462e"), rgba("#9e6544")
    dress, apron, apron_sh, kerchief = rgba("#8c393d"), rgba("#e4dac6"), rgba("#c4b8a0"), rgba("#ede4d2")
    gold_ring = rgba("#f2ca52")

    paint_ael_base_head(px, hair_d, hair_m, hair_h, eye_col=rgba("#ba823c"), blush=rgba("#dfa09c"), seed=701)

    # Torso: Warm cottage dress with cream baker's apron
    paint_box(px, 16, 16, 8, 12, 4, dress, seed=702)
    px[23, 20] = AEL_SKIN
    px[24, 20] = AEL_SKIN
    # Cream apron front bib & skirt
    fill_rect(px, 21, 22, 6, 10, apron, 703, 4)
    # Flour dust flecks on apron
    px[22, 26] = rgba("#f6f2e8")
    px[25, 28] = rgba("#f6f2e8")
    px[23, 29] = rgba("#f6f2e8")
    # Apron waist tie
    for x in range(16, 40):
        px[x, 26] = apron_sh

    paint_limbs_base(px, dress, apron, AEL_SKIN, dress, rgba("#3d281c"), seed=704)
    # Gleaming gold wedding ring on Rosa's left hand! (CANON §4: "Chiếc nhẫn cưới là nghi lễ trói")
    px[38, 62] = gold_ring
    px[39, 62] = gold_ring

    # Hat overlay: Cream linen baker's headscarf / kerchief arched neatly over chestnut bangs
    for x in range(40, 48):
        px[x, 0] = kerchief
        px[x, 1] = kerchief
        px[x, 2] = apron_sh
        px[x, 8] = kerchief if x in (40, 41, 46, 47) else apron_sh
    px[40, 9] = kerchief
    px[47, 9] = kerchief
    for x in range(32, 40):
        px[x, 8] = kerchief
        px[x, 9] = apron_sh
    for x in range(48, 56):
        px[x, 8] = kerchief
        px[x, 9] = apron_sh
    # Soft hair braids hanging on chest overlay
    for y in range(36, 41):
        px[21, y] = hair_m
        px[26, y] = hair_m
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
# 2. MOON-PHASE COFFIN TEXTURES (16x16 RGBA, 7 phases + central 8th + 3 stone faces)
# ---------------------------------------------------------------------------
# Exact Minecraft 8-phase order (CANON §3):
#   0: full (Lucia)
#   1: waning_gibbous (Oda)
#   2: third_quarter (Wren)
#   3: waning_crescent (Ines)
#   4: new_hollow (Player — central 8th coffin, carved hollow circle!)
#   5: waxing_crescent (Yara)
#   6: first_quarter (Rosa)
#   7: waxing_gibbous (Elin)

COFFIN_PHASES = [
    (0, "full",            (226, 198, 128)),  # Lucia / Aureth
    (1, "waning_gibbous",  (138, 196, 214)),  # Oda / Thalor
    (2, "third_quarter",   (208, 162, 86)),   # Wren / Veyra
    (3, "waning_crescent", (184, 216, 232)),  # Ines / Nyxar
    (4, "new_hollow",      (86, 216, 200)),   # Player — Central 8th coffin (hollow circle)
    (5, "waxing_crescent", (182, 134, 224)),  # Yara / Kaelen
    (6, "first_quarter",   (214, 126, 114)),  # Rosa / Sereth
    (7, "waxing_gibbous",  (132, 210, 196)),  # Elin / Malyth
]


def _make_stone_slab(seed: int, central: bool = False) -> np.ndarray:
    rng = np.random.default_rng(seed)
    arr = np.zeros((16, 16, 4), dtype=np.uint8)
    for y in range(16):
        for x in range(16):
            n = int(rng.integers(28, 39))
            # Outer tomb-stone rim & dusty inner bevel
            if x in (0, 15) or y in (0, 15):
                arr[y, x] = [14, 16, 22, 255]
            elif x in (1, 14) or y in (1, 14):
                c = [46, 50, 58, 255] if not central else [58, 52, 40, 255]  # bronze-dusted central rim
                arr[y, x] = c
            elif x in (2, 13) or y in (2, 13):
                arr[y, x] = [20, 24, 30, 255]
            else:
                # Subtle dust speckles
                dust = 14 if rng.random() < 0.14 else 0
                arr[y, x] = [n + dust, n + 2 + dust, n + 6 + dust, 255]
    return arr


def generate_coffins():
    COFFIN_DIR.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(808)

    # 1) coffin_side.png (16x16)
    side = np.zeros((16, 16, 4), dtype=np.uint8)
    for y in range(16):
        for x in range(16):
            n = int(rng.integers(26, 37))
            if y in (0, 15) or x in (0, 15):
                side[y, x] = [13, 16, 22, 255]
            elif y in (2, 13):
                side[y, x] = [52, 56, 66, 255]  # chiseled ledge
            elif y in (3, 12):
                side[y, x] = [18, 21, 28, 255]  # recess shadow
            elif x in (4, 11) and 4 <= y <= 11:
                side[y, x] = [20, 24, 32, 255]  # carved pilaster seam
            else:
                dust = 10 if (y <= 4 and rng.random() < 0.25) else 0
                side[y, x] = [n + dust, n + 2 + dust, n + 6 + dust, 255]
    # Subtle brass corner rivets
    for (rx, ry) in [(2, 4), (13, 4), (2, 11), (13, 11)]:
        side[ry, rx] = [142, 112, 54, 255]
    Image.fromarray(side, "RGBA").save(COFFIN_DIR / "coffin_side.png", "PNG")

    # 2) coffin_end.png (16x16)
    end = _make_stone_slab(809, central=False)
    for y in range(5, 11):
        for x in range(5, 11):
            if x in (5, 10) or y in (5, 10):
                end[y, x] = [18, 22, 28, 255]
            else:
                end[y, x] = [38, 42, 50, 255]
    Image.fromarray(end, "RGBA").save(COFFIN_DIR / "coffin_end.png", "PNG")

    # 3) coffin_inside.png (16x16) — dusty hollow interior of empty stone coffin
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

    # 4) 8 Moon-Phase Carved Coffin Lids (16x16 each)
    yy, xx = np.mgrid[0:16, 0:16].astype(np.float32)
    nx = (xx - 7.5) / 4.4
    ny = (yy - 7.5) / 4.4
    rr = np.sqrt(nx * nx + ny * ny)

    for idx, slug, tint in COFFIN_PHASES:
        central = (slug == "new_hollow")
        lid = _make_stone_slab(900 + idx, central=central)
        tr, tg, tb = tint

        for y in range(3, 13):
            for x in range(3, 13):
                r = float(rr[y, x])
                if r > 1.15:
                    continue
                if central:
                    # Engraved hollow circle (unmistakable ring, hollow dark stone interior)
                    if 0.68 <= r <= 1.05:
                        lid[y, x] = [int(tr * 0.85), int(tg * 0.85), int(tb * 0.85), 255]
                    elif 0.50 <= r < 0.68:
                        lid[y, x] = [10, 14, 18, 255]  # deep carved inner edge
                    elif r < 0.50:
                        lid[y, x] = [24, 28, 34, 255]  # hollow center
                    elif 1.05 < r <= 1.15:
                        lid[y, x] = [12, 16, 20, 255]  # outer groove
                else:
                    if r <= 0.98:
                        vx = float(nx[y, x])
                        lit = False
                        if slug == "full":
                            lit = True
                        elif slug == "waning_gibbous":
                            lit = vx <= 0.38
                        elif slug == "third_quarter":
                            lit = vx <= 0.0
                        elif slug == "waning_crescent":
                            lit = vx <= -0.35
                        elif slug == "waxing_crescent":
                            lit = vx >= 0.35
                        elif slug == "first_quarter":
                            lit = vx >= 0.0
                        elif slug == "waxing_gibbous":
                            lit = vx >= -0.38

                        if lit:
                            # Carved pale stone inlay with subtle god-domain tint
                            lid[y, x] = [
                                min(255, int(155 + (tr - 155) * 0.55)),
                                min(255, int(150 + (tg - 150) * 0.55)),
                                min(255, int(142 + (tb - 142) * 0.55)),
                                255,
                            ]
                        else:
                            # Dark recessed unlit half of carved moon disc
                            lid[y, x] = [14, 17, 23, 255]
                    elif 0.98 < r <= 1.15:
                        lid[y, x] = [13, 16, 22, 255]

        # Corner chiseled markers on central 8th coffin
        if central:
            for (cx, cy) in [(2, 2), (13, 2), (2, 13), (13, 13)]:
                lid[cy, cx] = [166, 132, 62, 255]

        Image.fromarray(lid, "RGBA").save(COFFIN_DIR / f"coffin_lid_{idx}_{slug}.png", "PNG")


# ---------------------------------------------------------------------------
# 3. HOLLOW-CIRCLE BRONZE TAG (16x16 RGBA item texture)
# ---------------------------------------------------------------------------
def generate_hollow_circle_tag():
    ITEM_DIR.mkdir(parents=True, exist_ok=True)
    pal = {
        ".": (0, 0, 0, 0),
        "K": (12, 14, 18, 255),      # abyssal dark outline
        "c": (76, 52, 26, 255),      # dark aged bronze
        "B": (146, 102, 48, 255),    # weathered bronze body
        "G": (196, 148, 74, 255),    # burnished bronze bevel highlight
        "Y": (232, 194, 114, 255),   # bright bronze edge glint
        "v": (42, 114, 106, 255),    # verdigris / sculk patina
        "S": (22, 26, 34, 255),      # deep carved ring groove shadow
    }
    # Crisp 16x16 bronze identification tag with chain loop & PERFECT HOLLOW CIRCLE
    # (Symbol of New Moon; clearly circular so Church misreading it as '0' makes sense)
    rows = [
        "................",
        "......KKKK......",
        ".....KG..GK.....",
        "....KGYBBYGK....",
        "...KGBBBBBBGK...",
        "...KGBSSSSBGK...",
        "...KGSYBBYSGK...",
        "...KGSB..BSGK...",
        "...KGSB..BSGK...",
        "...KGSYBBYSGK...",
        "...KGBSSSSBGK...",
        "...KGBvBBvBGK...",
        "....KGccccGK....",
        ".....KKKKKK.....",
        "................",
        "................",
    ]
    img = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    px = img.load()
    for y, row in enumerate(rows):
        assert len(row) == 16
        for x, ch in enumerate(row):
            px[x, y] = pal[ch]
    img.save(ITEM_DIR / "hollow_circle_tag.png", "PNG")


# ---------------------------------------------------------------------------
# 4. GEAR-TOOTH FALSE MOON (128x64) vs TRUE WHOLE MOON (64x64)
# ---------------------------------------------------------------------------
def generate_moons():
    RP_ABYSSAL_ENV.mkdir(parents=True, exist_ok=True)

    # 4A. Gear-Tooth False Moon Phases (128x64: 4x2 of 32x32 tiles, exact Minecraft order)
    w, h = 128, 64
    canvas = np.zeros((h, w, 4), dtype=np.uint8)
    yy, xx = np.mgrid[0:32, 0:32].astype(np.float32)
    nx = (xx - 15.5) / 10.2
    ny = (yy - 15.5) / 10.2
    rr = np.sqrt(nx * nx + ny * ny)
    ang = np.arctan2(ny, nx)

    # 12 crisp mechanical cog teeth around the rim (Vael-Khor machine gear!)
    tooth_wave = np.cos(ang * 12.0)
    is_tooth = (rr > 0.94) & (rr <= 1.24) & (tooth_wave > 0.18)
    in_disc = rr <= 0.96
    in_gear = in_disc | is_tooth
    # Mechanical inner concentric grooves & axle ring
    rim_ring = (rr >= 0.80) & (rr <= 0.96)
    axle_ring = (rr >= 0.24) & (rr <= 0.34)
    spokes = (rr > 0.32) & (rr < 0.82) & (np.abs(np.sin(ang * 4.0)) < 0.12)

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
            lit = np.full_like(nx, 0.10)
        elif kind == "waning_gibbous":
            lit = np.clip((0.38 - nx) * 2.8 + 0.5, 0.12, 1.0)
        elif kind == "third_quarter":
            lit = np.clip((-nx) * 3.2 + 0.5, 0.12, 1.0)
        elif kind == "waning_crescent":
            lit = np.clip((-0.42 - nx) * 3.2 + 0.5, 0.12, 1.0)
        elif kind == "waxing_crescent":
            lit = np.clip((nx - 0.42) * 3.2 + 0.5, 0.12, 1.0)
        elif kind == "first_quarter":
            lit = np.clip((nx) * 3.2 + 0.5, 0.12, 1.0)
        else:  # waxing_gibbous
            lit = np.clip((nx + 0.38) * 2.8 + 0.5, 0.12, 1.0)

        # Tarnished brass-bone metallic surface with machined grooves
        surf = 0.88 - 0.16 * rim_ring.astype(np.float32) - 0.14 * spokes.astype(np.float32) + 0.12 * axle_ring.astype(np.float32)
        r_c = np.where(is_tooth | rim_ring, 212.0, 224.0) * surf * lit
        g_c = np.where(is_tooth | rim_ring, 168.0, 204.0) * surf * lit
        b_c = np.where(is_tooth | rim_ring, 88.0, 152.0) * surf * lit

        # New Moon: eerie dark hollow ring with dim bronze teeth & sculk-teal inner rim
        if kind == "new":
            hollow_ring = (rr >= 0.72) & (rr <= 0.96)
            r_c = np.where(hollow_ring, 96.0, np.where(is_tooth, 84.0, 14.0))
            g_c = np.where(hollow_ring, 166.0, np.where(is_tooth, 66.0, 18.0))
            b_c = np.where(hollow_ring, 158.0, np.where(is_tooth, 38.0, 24.0))

        # Subtle machine-brass aura
        halo = np.exp(-np.maximum(0.0, rr - 1.10) ** 2 / 0.08) * (0.20 if kind != "new" else 0.10)
        tile[..., 0] = np.where(in_gear, r_c, 198.0 * halo)
        tile[..., 1] = np.where(in_gear, g_c, 152.0 * halo)
        tile[..., 2] = np.where(in_gear, b_c, 74.0 * halo)
        tile[..., 3] = np.where(in_gear, 255.0, halo * 165.0)

        x0, y0 = col * 32, row * 32
        canvas[y0:y0 + 32, x0:x0 + 32] = np.clip(tile, 0, 255).astype(np.uint8)

    Image.fromarray(canvas, "RGBA").save(RP_ABYSSAL_ENV / "moon_phases_gear.png", "PNG")

    # 4B. True Whole Moon (64x64 RGBA) — True Ending "Tên":
    # Pure, smooth, whole silver-ivory full moon with ZERO gear teeth!
    S = 64
    ty, tx = np.mgrid[0:S, 0:S].astype(np.float32)
    tnx = (tx - 31.5) / 20.5
    tny = (ty - 31.5) / 20.5
    tr = np.sqrt(tnx * tnx + tny * tny)

    # Anti-aliased organic perfectly smooth circle
    disc_alpha = np.clip((1.0 - tr) * 14.0 + 0.5, 0.0, 1.0)
    # Soft natural lunar maria (organic, non-mechanical)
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
    moon_r = 236.0 * lum
    moon_g = 240.0 * lum
    moon_b = 248.0 * lum

    t_img[..., 0] = moon_r * disc_alpha + (196.0 * halo) * (1.0 - disc_alpha)
    t_img[..., 1] = moon_g * disc_alpha + (218.0 * halo) * (1.0 - disc_alpha)
    t_img[..., 2] = moon_b * disc_alpha + (242.0 * halo) * (1.0 - disc_alpha)
    t_img[..., 3] = np.maximum(disc_alpha * 255.0, halo * 200.0)
    Image.fromarray(np.clip(t_img, 0, 255).astype(np.uint8), "RGBA").save(RP_ABYSSAL_ENV / "true_moon.png", "PNG")


# ---------------------------------------------------------------------------
# 5. HIGH-RES 200x200 CANON v3 CODEX PLATES (Patchouli-compatible convention)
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
    # Chain loop
    d.ellipse([cx - 11, 30, cx + 11, 52], outline=BRASS, width=3)
    # Weathered bronze tag body
    d.rounded_rectangle([cx - 42, 46, cx + 42, 148], radius=14, fill=(104, 72, 34, 255), outline=BRASS, width=3)
    d.rounded_rectangle([cx - 36, 52, cx + 36, 142], radius=10, fill=(78, 54, 26, 255), outline=(168, 124, 58, 255), width=1)
    # Verdigris corner patina accents
    for (vx, vy) in [(cx - 28, 60), (cx + 24, 130), (cx - 26, 128)]:
        d.ellipse([vx, vy, vx + 8, vy + 8], fill=(38, 114, 104, 175))
    # Engraved PERFECT HOLLOW CIRCLE (New Moon)
    d.ellipse([cx - 26, cy - 26, cx + 26, cy + 26], outline=(18, 22, 28, 255), width=8)
    d.ellipse([cx - 24, cy - 24, cx + 24, cy + 24], outline=(232, 194, 114, 255), width=4)
    d.ellipse([cx - 20, cy - 20, cx + 20, cy + 20], outline=TEAL_DIM, width=1)
    # Vaelith runes for A-E-L below tag
    for idx, ch in enumerate(["a", "e", "l"]):
        img.alpha_composite(_tint_glyph(ch, TEAL, 16), (cx - 28 + idx * 20, 154))
    d.text((22, 176), "NOT '0' - SIGN OF NEW MOON", fill=BONE, font=font)
    img.save(GUI_V3_DIR / "hollow_circle_emblem.png", "PNG")

    # 5B. gear_vs_true_moon.png (200x200)
    img, d = _make_frame("VAEL-KHOR VS TRUE MOON")
    # Left half: False Gear Moon
    lx, ly = 54, 100
    d.rectangle([14, 32, 96, 168], fill=PANEL, outline=(120, 92, 42, 255), width=1)
    gear_sheet = Image.open(RP_ABYSSAL_ENV / "moon_phases_gear.png").convert("RGBA")
    gear_full = gear_sheet.crop((0, 0, 32, 32)).resize((64, 64), Image.Resampling.NEAREST)
    img.alpha_composite(gear_full, (lx - 32, ly - 32))
    d.text((24, 38), "FALSE GEAR", fill=BRASS, font=font)
    d.text((24, 142), "VAEL-KHOR", fill=CRIMSON, font=font)
    d.text((22, 154), "8-AXLE COG", fill=BONE, font=font)

    # Right half: True Whole Moon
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

    # 7 outer coffins arranged in lunar ring (excluding phase 4 which is in the center!)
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

    # Central 8th coffin (hollow circle — New Moon / Player)
    c_lid = Image.open(COFFIN_DIR / "coffin_lid_4_new_hollow.png").convert("RGBA").resize((30, 30), Image.Resampling.NEAREST)
    img.alpha_composite(c_lid, (cx - 15, cy - 15))
    d.rectangle([cx - 16, cy - 16, cx + 16, cy + 16], outline=TEAL, width=2)
    img.save(GUI_V3_DIR / "tomb_eight_coffins.png", "PNG")


def main():
    generate_vessels()
    generate_coffins()
    generate_hollow_circle_tag()
    generate_moons()
    generate_canon_v3_plates()
    print(f"Generated CANON v3 assets:")
    print(f"  7 Vessel skins (64x64 RGBA) -> {VESSEL_DIR}")
    print(f"  11 Coffin textures (16x16 RGBA: 8 lids + 3 stone faces) -> {COFFIN_DIR}")
    print(f"  1 Hollow-circle bronze tag (16x16 RGBA) -> {ITEM_DIR / 'hollow_circle_tag.png'}")
    print(f"  2 Moon environment textures (gear 128x64, true 64x64) -> {RP_ABYSSAL_ENV}")
    print(f"  3 Codex plates (200x200 RGBA) -> {GUI_V3_DIR}")


if __name__ == "__main__":
    main()
