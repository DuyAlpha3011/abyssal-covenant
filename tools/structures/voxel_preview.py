"""
Multi-Angle 3D Isometric Voxel Renderer for Minecraft 1.20.1 Structure (.nbt) Files.

Produces a crisp 1600x1200 2x2 architectural inspection sheet PNG:
  - Top-Left:     Front-Left Isometric Exterior (South + West + Top)
  - Top-Right:    Back-Right Isometric Exterior (North + East + Top)
  - Bottom-Left:  Front Orthographic Elevation (silhouette + Y ruler)
  - Bottom-Right: Interior Cross-Section Cutaway (front half sliced away)

Dependencies: Python stdlib + Pillow (PIL) + NumPy (available in tools/art/.venv).
"""

from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path
from typing import Dict, List, Optional, Sequence, Tuple

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

# Allow direct CLI execution as well as package import
_THIS_DIR = Path(__file__).resolve().parent
if str(_THIS_DIR) not in sys.path:
    sys.path.insert(0, str(_THIS_DIR))

from nbt_builder import read_nbt_file  # noqa: E402

# ---------------------------------------------------------------------------
# Color Palette & Material Classification
# ---------------------------------------------------------------------------
# Color dye table for wool, stained glass, terracotta, concrete, beds, banners
_DYE_COLORS: Dict[str, Tuple[int, int, int]] = {
    "white": (232, 235, 238),
    "light_gray": (162, 166, 168),
    "gray": (84, 90, 96),
    "black": (34, 36, 42),
    "brown": (122, 82, 54),
    "red": (168, 52, 48),
    "orange": (218, 118, 42),
    "yellow": (228, 198, 64),
    "lime": (124, 186, 56),
    "green": (82, 118, 52),
    "cyan": (48, 148, 158),
    "light_blue": (96, 174, 224),
    "blue": (58, 76, 162),
    "purple": (128, 66, 178),
    "magenta": (182, 78, 166),
    "pink": (222, 138, 164),
}

# Exact overrides for key vanilla & custom abyssal blocks
_EXACT_COLORS: Dict[str, Tuple[int, int, int]] = {
    # Abyssal Covenant custom blocks (22)
    "abyssal:coffin_new": (196, 212, 232),
    "abyssal:coffin_full": (132, 138, 158),
    "abyssal:coffin_waning_gibbous": (110, 116, 138),
    "abyssal:coffin_third_quarter": (102, 108, 130),
    "abyssal:coffin_waning_crescent": (94, 100, 124),
    "abyssal:coffin_waxing_crescent": (98, 104, 128),
    "abyssal:coffin_first_quarter": (106, 112, 134),
    "abyssal:coffin_waxing_gibbous": (118, 124, 146),
    "abyssal:tally_wall": (94, 72, 78),
    "abyssal:seal_door": (58, 50, 74),
    "abyssal:seal_aureth": (235, 196, 92),
    "abyssal:seal_thalor": (118, 146, 168),
    "abyssal:seal_veyra": (188, 64, 76),
    "abyssal:seal_nyxar": (114, 212, 242),
    "abyssal:seal_kaelen": (238, 132, 58),
    "abyssal:seal_sereth": (158, 112, 224),
    "abyssal:heart_lever": (204, 72, 64),
    "abyssal:ledger_table": (186, 164, 122),
    "abyssal:eighth_axle": (224, 174, 78),
    "abyssal:machine_core": (112, 246, 255),
    "abyssal:memory_vial_chest": (104, 136, 224),
    "abyssal:relic_chest": (204, 156, 72),
    # Lighting / Emissives
    "minecraft:lantern": (252, 186, 82),
    "minecraft:soul_lantern": (86, 232, 246),
    "minecraft:torch": (255, 206, 98),
    "minecraft:wall_torch": (255, 206, 98),
    "minecraft:soul_torch": (92, 236, 248),
    "minecraft:soul_wall_torch": (92, 236, 248),
    "minecraft:glowstone": (244, 212, 124),
    "minecraft:sea_lantern": (176, 236, 232),
    "minecraft:shroomlight": (242, 168, 86),
    "minecraft:campfire": (248, 152, 56),
    "minecraft:soul_campfire": (84, 228, 244),
    "minecraft:redstone_lamp": (234, 176, 92),
    "minecraft:magma_block": (212, 92, 42),
    "minecraft:jack_o_lantern": (236, 152, 52),
    "minecraft:ochre_froglight": (246, 232, 168),
    "minecraft:pearlescent_froglight": (232, 202, 238),
    "minecraft:verdant_froglight": (178, 238, 186),
    "minecraft:end_rod": (242, 236, 248),
    "minecraft:beacon": (132, 244, 242),
    # Metals & Copper
    "minecraft:gold_block": (244, 204, 72),
    "minecraft:raw_gold_block": (222, 174, 58),
    "minecraft:gilded_blackstone": (114, 92, 52),
    "minecraft:iron_block": (218, 222, 226),
    "minecraft:iron_bars": (136, 144, 152),
    "minecraft:chain": (78, 84, 94),
    "minecraft:anvil": (74, 78, 84),
    "minecraft:chipped_anvil": (74, 78, 84),
    "minecraft:damaged_anvil": (74, 78, 84),
    "minecraft:cauldron": (68, 72, 78),
    "minecraft:hopper": (76, 80, 86),
    "minecraft:bell": (238, 198, 72),
    "minecraft:lightning_rod": (208, 124, 92),
    # Utility / Furniture
    "minecraft:chest": (166, 118, 56),
    "minecraft:trapped_chest": (176, 112, 54),
    "minecraft:ender_chest": (46, 74, 78),
    "minecraft:barrel": (138, 102, 66),
    "minecraft:bookshelf": (152, 116, 72),
    "minecraft:chiseled_bookshelf": (146, 112, 70),
    "minecraft:lectern": (166, 124, 72),
    "minecraft:crafting_table": (156, 114, 70),
    "minecraft:furnace": (116, 118, 122),
    "minecraft:blast_furnace": (96, 100, 106),
    "minecraft:smoker": (110, 104, 98),
    "minecraft:smithing_table": (74, 76, 86),
    "minecraft:grindstone": (138, 138, 134),
    "minecraft:brewing_stand": (168, 148, 92),
    "minecraft:enchanting_table": (124, 48, 62),
    "minecraft:flower_pot": (152, 86, 62),
    "minecraft:hay_block": (204, 174, 68),
    "minecraft:composter": (132, 96, 58),
    "minecraft:scaffolding": (196, 166, 98),
    "minecraft:ladder": (154, 118, 70),
    # Terrain & Nature
    "minecraft:grass_block": (106, 148, 72),
    "minecraft:moss_block": (98, 134, 62),
    "minecraft:moss_carpet": (102, 140, 66),
    "minecraft:dirt": (132, 96, 68),
    "minecraft:coarse_dirt": (122, 88, 62),
    "minecraft:rooted_dirt": (134, 100, 74),
    "minecraft:podzol": (112, 86, 54),
    "minecraft:dirt_path": (156, 132, 84),
    "minecraft:gravel": (134, 132, 130),
    "minecraft:sand": (214, 202, 152),
    "minecraft:snow": (236, 244, 250),
    "minecraft:snow_block": (236, 244, 250),
    "minecraft:powder_snow": (232, 242, 250),
    "minecraft:ice": (146, 194, 242),
    "minecraft:packed_ice": (132, 178, 232),
    "minecraft:blue_ice": (108, 162, 236),
    "minecraft:water": (56, 118, 198),
    "minecraft:lava": (238, 102, 32),
    "minecraft:sculk": (22, 46, 56),
    "minecraft:sculk_vein": (28, 78, 88),
    "minecraft:sculk_catalyst": (32, 74, 82),
    "minecraft:sculk_shrieker": (36, 86, 94),
    "minecraft:sculk_sensor": (34, 96, 108),
    "minecraft:obsidian": (34, 26, 48),
    "minecraft:crying_obsidian": (66, 38, 112),
    "minecraft:bone_block": (216, 212, 188),
    "minecraft:calcite": (222, 224, 218),
    "minecraft:tuff": (106, 108, 102),
    "minecraft:dripstone_block": (132, 112, 98),
    "minecraft:pointed_dripstone": (138, 118, 102),
    "minecraft:amethyst_block": (146, 98, 198),
    "minecraft:cobweb": (214, 218, 222),
    "minecraft:vine": (74, 118, 54),
    "minecraft:glow_lichen": (128, 164, 138),
    "minecraft:sweet_berry_bush": (62, 108, 54),
    "minecraft:dead_bush": (132, 96, 54),
}

_EMISSIVE_KEYWORDS = (
    "lantern", "torch", "glowstone", "shroomlight", "campfire",
    "lava", "magma", "beacon", "end_rod", "froglight", "candle",
    "redstone_lamp", "jack_o_lantern", "machine_core", "seal_",
    "eighth_axle", "ledger_table", "memory_vial_chest",
)

_TRANSLUCENT_KEYWORDS = (
    "glass", "water", "ice", "cobweb", "slime_block", "honey_block",
)


def classify_block(name: str, props: Dict[str, str]) -> Tuple[Tuple[int, int, int], str, bool, int]:
    """
    Return `(rgb, shape, is_emissive, alpha)` for a Minecraft/Abyssal block.
    `shape` in:
      'full', 'stair', 'slab_bottom', 'slab_top', 'wall', 'fence',
      'thin_post', 'lantern', 'pane', 'carpet', 'door', 'trapdoor', 'bed'
    """
    short = name.split(":", 1)[-1]

    # --- Shape ---
    if short.endswith("_stairs"):
        shape = "stair"
    elif short.endswith("_slab"):
        t = props.get("type", "bottom")
        if t == "double":
            shape = "full"
        elif t == "top":
            shape = "slab_top"
        else:
            shape = "slab_bottom"
    elif short.endswith("_wall"):
        shape = "wall"
    elif short.endswith("_fence") or short.endswith("_fence_gate"):
        shape = "fence"
    elif short in ("chain", "lightning_rod", "end_rod", "pointed_dripstone", "torch", "wall_torch", "soul_torch", "soul_wall_torch") or short.endswith("_candle") or short == "candle":
        shape = "thin_post"
    elif short in ("lantern", "soul_lantern"):
        shape = "lantern"
    elif "glass_pane" in short or short == "iron_bars":
        shape = "pane"
    elif short.endswith("_carpet") or short == "snow" or short.endswith("_pressure_plate") or short in ("rail", "powered_rail", "sculk_vein", "glow_lichen", "moss_carpet"):
        shape = "carpet"
    elif short.endswith("_door"):
        shape = "door"
    elif short.endswith("_trapdoor"):
        shape = "slab_top" if props.get("half") == "top" else "slab_bottom"
    elif short.endswith("_bed"):
        shape = "slab_bottom"
    else:
        shape = "full"

    # --- Emissive ---
    is_emissive = any(k in name for k in _EMISSIVE_KEYWORDS)
    if short == "campfire" or short == "soul_campfire":
        if props.get("lit") == "false":
            is_emissive = False

    # --- Alpha ---
    alpha = 255
    if "glass" in short:
        alpha = 155
    elif short == "water":
        alpha = 165
    elif short == "ice":
        alpha = 190
    elif short == "cobweb":
        alpha = 140

    # --- RGB Color ---
    rgb = _resolve_color(name, short)
    return rgb, shape, is_emissive, alpha


def _resolve_color(full_name: str, short: str) -> Tuple[int, int, int]:
    if full_name in _EXACT_COLORS:
        return _EXACT_COLORS[full_name]

    # Copper progression (check oxidized/weathered/exposed before generic copper!)
    if "copper" in short:
        if "oxidized" in short:
            return (82, 166, 140)
        if "weathered" in short:
            return (108, 156, 118)
        if "exposed" in short:
            return (162, 128, 106)
        return (196, 114, 82)

    # Deepslate family
    if "deepslate" in short:
        if "tile" in short:
            return (54, 56, 62) if "cracked" not in short else (48, 50, 56)
        if "brick" in short:
            return (68, 70, 78) if "cracked" not in short else (60, 62, 70)
        if "polished" in short or "chiseled" in short:
            return (78, 82, 90)
        if "cobbled" in short:
            return (74, 76, 84)
        return (66, 68, 76)

    # Blackstone family
    if "blackstone" in short:
        if "gilded" in short:
            return (118, 94, 52)
        if "polished" in short or "brick" in short:
            return (52, 48, 58)
        return (44, 40, 48)

    # Stone / Cobble / Bricks / Mossy
    if "mossy" in short:
        if "stone_brick" in short:
            return (112, 128, 102)
        return (104, 124, 92)
    if "stone_brick" in short:
        return (126, 128, 130) if "cracked" not in short else (114, 116, 118)
    if "cobblestone" in short:
        return (124, 124, 126)
    if "andesite" in short:
        return (138, 140, 140)
    if "diorite" in short:
        return (196, 196, 198)
    if "granite" in short:
        return (154, 108, 92)
    if "basalt" in short:
        return (76, 78, 84)
    if "sandstone" in short:
        return (214, 198, 152) if "red" not in short else (186, 102, 56)
    if "prismarine" in short:
        if "dark" in short:
            return (54, 94, 86)
        return (98, 162, 152)
    if "quartz" in short:
        return (232, 226, 218)
    if "mud_brick" in short:
        return (142, 112, 92)
    if "nether_brick" in short:
        return (62, 34, 40) if "red" not in short else (86, 36, 40)
    if "brick" in short:
        return (154, 88, 72)
    if "smooth_stone" in short or short == "stone" or short.startswith("stone_"):
        return (134, 136, 138)

    # Woods
    if "dark_oak" in short:
        return (68, 48, 30) if "log" not in short else (56, 42, 28)
    if "spruce" in short:
        return (114, 82, 52) if "log" not in short else (68, 50, 34)
    if "birch" in short:
        return (206, 190, 144) if "log" not in short else (218, 214, 206)
    if "mangrove" in short:
        return (124, 58, 52)
    if "cherry" in short:
        return (222, 168, 164)
    if "acacia" in short:
        return (174, 96, 56)
    if "jungle" in short:
        return (164, 118, 84)
    if "crimson" in short:
        return (118, 52, 74)
    if "warped" in short:
        return (54, 118, 114)
    if "oak" in short:
        return (166, 134, 86) if "log" not in short else (106, 84, 54)
    if "bamboo" in short:
        return (196, 174, 86)

    # Leaves
    if "leaves" in short:
        if "spruce" in short:
            return (54, 86, 62)
        if "birch" in short:
            return (104, 142, 72)
        if "cherry" in short:
            return (232, 172, 198)
        return (66, 114, 56)

    # Dyed blocks (stained glass, wool, terracotta, concrete, beds, banners, candles)
    for dye, drgb in _DYE_COLORS.items():
        if short.startswith(dye + "_"):
            if "terracotta" in short:
                # Terracotta is warmer/muted
                return (
                    int(drgb[0] * 0.72 + 48),
                    int(drgb[1] * 0.68 + 34),
                    int(drgb[2] * 0.65 + 28),
                )
            return drgb

    if "glass" in short:
        return (186, 216, 232)
    if "terracotta" in short:
        return (156, 98, 72)
    if "wool" in short:
        return (228, 230, 232)
    if "brass" in short or "cogwheel" in short or "shaft" in short:
        return (208, 166, 78)

    # Fallback neutral stone-slate
    return (132, 136, 144)


# ---------------------------------------------------------------------------
# Structure Loading into Structured Grid
# ---------------------------------------------------------------------------
class LoadedStructure:
    def __init__(self, path: Path):
        self.path = path
        self.name = path.stem
        _, root = read_nbt_file(path)
        size = [int(v.value) for v in root["size"].value]
        self.sx, self.sy, self.sz = size

        self.palette_names: List[str] = []
        self.palette_props: List[Dict[str, str]] = []
        self.palette_meta: List[Tuple[Tuple[int, int, int], str, bool, int]] = []
        self.palette_is_air: List[bool] = []
        self.palette_is_opaque: List[bool] = []

        for entry in root["palette"].value:
            bname = entry["Name"].value
            props: Dict[str, str] = {}
            if "Properties" in entry:
                props = {k: v.value for k, v in entry["Properties"].value.items()}
            self.palette_names.append(bname)
            self.palette_props.append(props)

            is_air = bname in ("minecraft:air", "minecraft:cave_air", "minecraft:void_air", "minecraft:structure_void")
            self.palette_is_air.append(is_air)
            if is_air:
                self.palette_meta.append(((0, 0, 0), "air", False, 0))
                self.palette_is_opaque.append(False)
            else:
                meta = classify_block(bname, props)
                self.palette_meta.append(meta)
                rgb, shape, is_emissive, alpha = meta
                self.palette_is_opaque.append(shape == "full" and alpha == 255)

        # -1 means empty/air (not rendered)
        self.grid = np.full((self.sx, self.sy, self.sz), -1, dtype=np.int32)
        self.opaque = np.zeros((self.sx, self.sy, self.sz), dtype=bool)
        self.solid_count = 0
        self.air_count = 0
        self.material_counts: Dict[str, int] = {}

        for blk in root["blocks"].value:
            pos = blk["pos"].value
            x, y, z = int(pos[0].value), int(pos[1].value), int(pos[2].value)
            if not (0 <= x < self.sx and 0 <= y < self.sy and 0 <= z < self.sz):
                continue
            st = int(blk["state"].value)
            if self.palette_is_air[st]:
                self.air_count += 1
                continue
            self.grid[x, y, z] = st
            self.opaque[x, y, z] = self.palette_is_opaque[st]
            self.solid_count += 1
            bname = self.palette_names[st]
            self.material_counts[bname] = self.material_counts.get(bname, 0) + 1


# ---------------------------------------------------------------------------
# Font Helper
# ---------------------------------------------------------------------------
def _load_font(size: int, bold: bool = False) -> ImageFont.ImageFont:
    candidates = (
        ["C:/Windows/Fonts/segoeuib.ttf", "C:/Windows/Fonts/consolab.ttf", "C:/Windows/Fonts/arialbd.ttf"]
        if bold
        else ["C:/Windows/Fonts/segoeui.ttf", "C:/Windows/Fonts/consola.ttf", "C:/Windows/Fonts/arial.ttf"]
    )
    for fp in candidates:
        if Path(fp).exists():
            try:
                return ImageFont.truetype(fp, size)
            except OSError:
                pass
    return ImageFont.load_default()


# ---------------------------------------------------------------------------
# 3D Isometric Panel Renderer
# ---------------------------------------------------------------------------
def _shade(rgb: Tuple[int, int, int], factor: float) -> Tuple[int, int, int]:
    return (
        max(0, min(255, int(rgb[0] * factor))),
        max(0, min(255, int(rgb[1] * factor))),
        max(0, min(255, int(rgb[2] * factor))),
    )


def _draw_iso_box(
    draw: ImageDraw.ImageDraw,
    u0: float,
    u1: float,
    v0: float,
    v1: float,
    h0: float,
    h1: float,
    ox: float,
    oy: float,
    tw: float,
    th: float,
    ty: float,
    c_top: Tuple[int, int, int],
    c_left: Tuple[int, int, int],
    c_right: Tuple[int, int, int],
    alpha: int = 255,
    outline_strength: float = 0.78,
) -> None:
    """Draw a 3-face isometric prism [u0..u1] x [v0..v1] x [h0..h1]."""
    # Screen coordinates for the 7 visible corners of an axis-aligned box
    # Top face (h1)
    p_t = (ox + (u0 - v0) * tw, oy + (u0 + v0) * th - h1 * ty)
    p_r = (ox + (u1 - v0) * tw, oy + (u1 + v0) * th - h1 * ty)
    p_c = (ox + (u1 - v1) * tw, oy + (u1 + v1) * th - h1 * ty)
    p_l = (ox + (u0 - v1) * tw, oy + (u0 + v1) * th - h1 * ty)
    # Bottom visible corners (h0)
    p_br = (ox + (u1 - v0) * tw, oy + (u1 + v0) * th - h0 * ty)
    p_bc = (ox + (u1 - v1) * tw, oy + (u1 + v1) * th - h0 * ty)
    p_bl = (ox + (u0 - v1) * tw, oy + (u0 + v1) * th - h0 * ty)

    if alpha < 255:
        ft = (*c_top, alpha)
        fl = (*c_left, alpha)
        fr = (*c_right, alpha)
        ot = (*_shade(c_top, outline_strength), min(255, alpha + 45))
        draw.polygon([p_l, p_c, p_bc, p_bl], fill=fl)
        draw.polygon([p_c, p_r, p_br, p_bc], fill=fr)
        draw.polygon([p_t, p_r, p_c, p_l], fill=ft, outline=ot)
    else:
        # Left-front (+v) face
        draw.polygon([p_l, p_c, p_bc, p_bl], fill=c_left)
        # Right-front (+u) face
        draw.polygon([p_c, p_r, p_br, p_bc], fill=c_right)
        # Top (+h) face
        draw.polygon([p_t, p_r, p_c, p_l], fill=c_top)
        # Subtle crisp highlight on upper front ridge edges when tiles are big enough
        if tw >= 5.5:
            edge = _shade(c_top, outline_strength)
            draw.line([p_l, p_c, p_r], fill=edge, width=1)


def _render_iso_panel(
    struct: LoadedStructure,
    panel_w: int,
    panel_h: int,
    *,
    view: str = "front_left",  # 'front_left' | 'back_right' | 'cutaway'
    cut_axis: str = "z",
    cut_pos: Optional[int] = None,
) -> Image.Image:
    """Render an isometric view panel with voxel AO, stair geometry, and lantern glow."""
    sx, sy, sz = struct.sx, struct.sy, struct.sz

    # Build camera-space (U, V, H) grid where camera looks from (+U, +V, +H) toward (0,0,0)
    # front_left (South-West camera looking NE): +U = +Z (South front-right), +V = -X (West front-left)
    # back_right (North-East camera looking SW): +U = -Z (North back-right), +V = +X (East back-left)
    grid = struct.grid.copy()
    opaque = struct.opaque.copy()

    cut_mask = np.zeros_like(opaque)
    if view == "cutaway":
        if cut_axis == "z":
            cp = (sz // 2) if cut_pos is None else max(0, min(sz - 1, int(cut_pos)))
            if cp + 1 < sz:
                cut_mask[:, :, cp] = opaque[:, :, cp] & opaque[:, :, cp + 1]
                grid[:, :, cp + 1 :] = -1
                opaque[:, :, cp + 1 :] = False
        elif cut_axis == "x":
            cp = (sx // 2) if cut_pos is None else max(0, min(sx - 1, int(cut_pos)))
            if cp > 0:
                cut_mask[cp, :, :] = opaque[cp, :, :] & opaque[cp - 1, :, :]
                grid[:cp, :, :] = -1
                opaque[:cp, :, :] = False
        elif cut_axis == "y":
            cp = (sy // 2) if cut_pos is None else max(0, min(sy - 1, int(cut_pos)))
            if cp + 1 < sy:
                cut_mask[:, cp, :] = opaque[:, cp, :] & opaque[:, cp + 1, :]
                grid[:, cp + 1 :, :] = -1
                opaque[:, cp + 1 :, :] = False

    if view in ("front_left", "cutaway"):
        # U = z, V = (sx - 1) - x, H = y
        u_grid = np.transpose(grid[::-1, :, :], (2, 0, 1))      # shape (sz, sx, sy) -> (U, V, H)
        u_opaq = np.transpose(opaque[::-1, :, :], (2, 0, 1))
        u_cut = np.transpose(cut_mask[::-1, :, :], (2, 0, 1))
        dir_to_uv = {"south": "+u", "north": "-u", "west": "+v", "east": "-v"}
        su, sv, sh = sz, sx, sy
    else:
        # back_right: U = (sz - 1) - z, V = x, H = y
        u_grid = np.transpose(grid[:, :, ::-1], (2, 0, 1))      # shape (sz, sx, sy) -> (U, V, H)
        u_opaq = np.transpose(opaque[:, :, ::-1], (2, 0, 1))
        u_cut = np.zeros_like(u_opaq)
        dir_to_uv = {"north": "+u", "south": "-u", "east": "+v", "west": "-v"}
        su, sv, sh = sz, sx, sy

    # Visible culling: keep any non-empty voxel unless ALL 3 camera-facing neighbors (+U, +V, +H) are opaque
    non_empty = u_grid >= 0
    if not np.any(non_empty):
        return Image.new("RGBA", (panel_w, panel_h), (20, 24, 32, 255))

    pad_op = np.pad(u_opaq, ((0, 1), (0, 1), (0, 1)), mode="constant", constant_values=False)
    occ_u = pad_op[1:, :-1, :-1]  # neighbor at u+1
    occ_v = pad_op[:-1, 1:, :-1]  # neighbor at v+1
    occ_h = pad_op[:-1, :-1, 1:]  # neighbor at h+1

    visible = non_empty & (~(occ_u & occ_v & occ_h))

    # Voxel Ambient Occlusion (count opaque neighbors casting contact shadow on top/sides)
    pad1 = np.pad(u_opaq, ((1, 1), (1, 1), (1, 1)), mode="constant", constant_values=False)
    # Top-face AO: 4 horizontal neighbors one block higher (h+1)
    ao_top = (
        pad1[2:, 1:-1, 2:].astype(np.int8)
        + pad1[:-2, 1:-1, 2:].astype(np.int8)
        + pad1[1:-1, 2:, 2:].astype(np.int8)
        + pad1[1:-1, :-2, 2:].astype(np.int8)
    )
    # Left-face (+v) AO: neighbors along v+1 plane
    ao_left = (
        pad1[2:, 2:, 1:-1].astype(np.int8)
        + pad1[:-2, 2:, 1:-1].astype(np.int8)
        + pad1[1:-1, 2:, :-2].astype(np.int8)
        + pad1[1:-1, 2:, 2:].astype(np.int8)
    )
    # Right-face (+u) AO: neighbors along u+1 plane
    ao_right = (
        pad1[2:, 2:, 1:-1].astype(np.int8)
        + pad1[2:, :-2, 1:-1].astype(np.int8)
        + pad1[2:, 1:-1, :-2].astype(np.int8)
        + pad1[2:, 1:-1, 2:].astype(np.int8)
    )

    us, vs, hs = np.nonzero(visible)
    # Bounding box of actually visible blocks for tight framing
    umin, umax = int(us.min()), int(us.max()) + 1
    vmin, vmax = int(vs.min()), int(vs.max()) + 1
    hmin, hmax = int(hs.min()), int(hs.max()) + 1

    # Compute tight isometric screen bounds for unit scale (tw=1, th=0.52, ty=1.08)
    th_r = 0.52
    ty_r = 1.08
    # Exact projected screen bounds of all visible voxel corners (tight fit!)
    vx0 = us - vs
    vy0 = (us + vs) * th_r - hs * ty_r
    min_x = float(vx0.min()) - 1.2
    max_x = float(vx0.max()) + 1.2
    min_y = float(vy0.min()) - ty_r - 0.5
    max_y = float(vy0.max()) + 2.0 * th_r + 0.4
    span_x = max(1.0, max_x - min_x)
    span_y = max(1.0, max_y - min_y)

    margin_x = 24.0
    margin_top = 50.0
    margin_bot = 18.0
    scale = min(
        (panel_w - 2.0 * margin_x) / span_x,
        (panel_h - margin_top - margin_bot) / span_y,
    )
    scale = max(1.5, min(scale, 34.0))
    tw = scale
    th = scale * th_r
    ty = scale * ty_r

    cx_box = 0.5 * (min_x + max_x) * scale
    cy_box = 0.5 * (min_y + max_y) * scale
    ox = panel_w * 0.5 - cx_box
    oy = margin_top + (panel_h - margin_top - margin_bot) * 0.5 - cy_box

    # Subtle vertical architectural gradient backdrop
    bg_arr = np.zeros((panel_h, panel_w, 4), dtype=np.uint8)
    t_row = np.linspace(0.0, 1.0, panel_h, dtype=np.float32)[:, None]
    bg_arr[:, :, 0] = (24 - t_row * 8).astype(np.uint8)
    bg_arr[:, :, 1] = (29 - t_row * 9).astype(np.uint8)
    bg_arr[:, :, 2] = (40 - t_row * 10).astype(np.uint8)
    bg_arr[:, :, 3] = 255
    img = Image.fromarray(bg_arr, mode="RGBA")
    draw = ImageDraw.Draw(img, "RGBA")

    # Subtle ground footprint grid at y = hmin for spatial grounding
    grid_col = (52, 62, 78, 90)
    for gu in range(0, su + 1, max(1, su // 8)):
        p0 = (ox + (gu - 0) * tw, oy + (gu + 0) * th - hmin * ty)
        p1 = (ox + (gu - sv) * tw, oy + (gu + sv) * th - hmin * ty)
        draw.line([p0, p1], fill=grid_col, width=1)
    for gv in range(0, sv + 1, max(1, sv // 8)):
        p0 = (ox + (0 - gv) * tw, oy + (0 + gv) * th - hmin * ty)
        p1 = (ox + (su - gv) * tw, oy + (su + gv) * th - hmin * ty)
        draw.line([p0, p1], fill=grid_col, width=1)

    # Exact back-to-front painter's sort by (u + v + h)
    depth_key = (us.astype(np.int32) + vs.astype(np.int32) + hs.astype(np.int32)) * 10000 + hs.astype(np.int32) * 100 + us.astype(np.int32)
    order = np.argsort(depth_key, kind="mergesort")
    us = us[order]
    vs = vs[order]
    hs = hs[order]

    # Separate glow layer for emissive blocks (lanterns, soul lanterns, seals, core)
    glow_layer = Image.new("RGBA", (panel_w, panel_h), (0, 0, 0, 0))
    glow_draw = ImageDraw.Draw(glow_layer, "RGBA")
    has_glow = False

    pal_meta = struct.palette_meta
    pal_props = struct.palette_props
    inv_sh = 1.0 / max(1.0, float(sh))

    for idx in range(len(us)):
        u = int(us[idx])
        v = int(vs[idx])
        h = int(hs[idx])
        st = int(u_grid[u, v, h])
        rgb, shape, is_emissive, alpha = pal_meta[st]
        props = pal_props[st]

        # Subtle height gradient (higher = slightly brighter) + AO contact shadows
        h_boost = 0.92 + 0.14 * (h * inv_sh)
        if is_emissive:
            c_top = _shade(rgb, 1.18)
            c_left = _shade(rgb, 1.05)
            c_right = _shade(rgb, 0.94)
        else:
            f_top = 1.08 * h_boost * (1.0 - 0.085 * int(ao_top[u, v, h]))
            f_left = 0.87 * h_boost * (1.0 - 0.065 * int(ao_left[u, v, h]))
            f_right = 0.65 * h_boost * (1.0 - 0.065 * int(ao_right[u, v, h]))
            c_top = _shade(rgb, f_top)
            c_left = _shade(rgb, f_left)
            c_right = _shade(rgb, f_right)

        # Cut-plane accent highlight on sliced walls in cutaway view
        if u_cut[u, v, h]:
            if cut_axis == "z":
                c_right = (min(255, int(c_right[0] * 0.65 + 95)), int(c_right[1] * 0.55 + 32), int(c_right[2] * 0.55 + 28))
            elif cut_axis == "x":
                c_left = (min(255, int(c_left[0] * 0.65 + 95)), int(c_left[1] * 0.55 + 32), int(c_left[2] * 0.55 + 28))
            elif cut_axis == "y":
                c_top = (min(255, int(c_top[0] * 0.65 + 95)), int(c_top[1] * 0.55 + 32), int(c_top[2] * 0.55 + 28))

        # Shape-specific 3D voxel geometry
        if shape == "full":
            _draw_iso_box(draw, u, u + 1, v, v + 1, h, h + 1, ox, oy, tw, th, ty, c_top, c_left, c_right, alpha)
        elif shape == "slab_bottom":
            _draw_iso_box(draw, u, u + 1, v, v + 1, h, h + 0.5, ox, oy, tw, th, ty, c_top, c_left, c_right, alpha)
        elif shape == "slab_top":
            _draw_iso_box(draw, u, u + 1, v, v + 1, h + 0.5, h + 1.0, ox, oy, tw, th, ty, c_top, c_left, c_right, alpha)
        elif shape == "stair":
            # Authentic 2-step L-profile stair!
            half = props.get("half", "bottom")
            facing = props.get("facing", "north")
            uv_dir = dir_to_uv.get(facing, "+u")
            if half == "bottom":
                # Lower full slab first, then raised step on facing side
                _draw_iso_box(draw, u, u + 1, v, v + 1, h, h + 0.5, ox, oy, tw, th, ty, c_top, c_left, c_right, alpha)
                if uv_dir == "+u":
                    _draw_iso_box(draw, u + 0.5, u + 1, v, v + 1, h + 0.5, h + 1.0, ox, oy, tw, th, ty, c_top, c_left, c_right, alpha)
                elif uv_dir == "-u":
                    _draw_iso_box(draw, u, u + 0.5, v, v + 1, h + 0.5, h + 1.0, ox, oy, tw, th, ty, c_top, c_left, c_right, alpha)
                elif uv_dir == "+v":
                    _draw_iso_box(draw, u, u + 1, v + 0.5, v + 1, h + 0.5, h + 1.0, ox, oy, tw, th, ty, c_top, c_left, c_right, alpha)
                else:
                    _draw_iso_box(draw, u, u + 1, v, v + 0.5, h + 0.5, h + 1.0, ox, oy, tw, th, ty, c_top, c_left, c_right, alpha)
            else:
                # Upside-down stair: lower step first, then full top slab
                if uv_dir == "+u":
                    _draw_iso_box(draw, u + 0.5, u + 1, v, v + 1, h, h + 0.5, ox, oy, tw, th, ty, c_top, c_left, c_right, alpha)
                elif uv_dir == "-u":
                    _draw_iso_box(draw, u, u + 0.5, v, v + 1, h, h + 0.5, ox, oy, tw, th, ty, c_top, c_left, c_right, alpha)
                elif uv_dir == "+v":
                    _draw_iso_box(draw, u, u + 1, v + 0.5, v + 1, h, h + 0.5, ox, oy, tw, th, ty, c_top, c_left, c_right, alpha)
                else:
                    _draw_iso_box(draw, u, u + 1, v, v + 0.5, h, h + 0.5, ox, oy, tw, th, ty, c_top, c_left, c_right, alpha)
                _draw_iso_box(draw, u, u + 1, v, v + 1, h + 0.5, h + 1.0, ox, oy, tw, th, ty, c_top, c_left, c_right, alpha)
        elif shape == "wall":
            _draw_iso_box(draw, u + 0.25, u + 0.75, v + 0.25, v + 0.75, h, h + 1.0, ox, oy, tw, th, ty, c_top, c_left, c_right, alpha)
        elif shape == "fence":
            _draw_iso_box(draw, u + 0.35, u + 0.65, v + 0.35, v + 0.65, h, h + 1.0, ox, oy, tw, th, ty, c_top, c_left, c_right, alpha)
        elif shape == "thin_post":
            _draw_iso_box(draw, u + 0.42, u + 0.58, v + 0.42, v + 0.58, h, h + 0.92, ox, oy, tw, th, ty, c_top, c_left, c_right, alpha)
        elif shape == "lantern":
            y_lo = h + 0.12 if props.get("hanging") == "true" else h
            _draw_iso_box(draw, u + 0.28, u + 0.72, v + 0.28, v + 0.72, y_lo, y_lo + 0.58, ox, oy, tw, th, ty, c_top, c_left, c_right, alpha)
        elif shape == "pane":
            # Thin glass/iron pane aligned to wall orientation
            if props.get("east") == "true" or props.get("west") == "true":
                _draw_iso_box(draw, u + 0.42, u + 0.58, v, v + 1.0, h, h + 1.0, ox, oy, tw, th, ty, c_top, c_left, c_right, alpha)
            else:
                _draw_iso_box(draw, u, u + 1.0, v + 0.42, v + 0.58, h, h + 1.0, ox, oy, tw, th, ty, c_top, c_left, c_right, alpha)
        elif shape == "door":
            _draw_iso_box(draw, u + 0.35, u + 0.65, v + 0.05, v + 0.95, h, h + 1.0, ox, oy, tw, th, ty, c_top, c_left, c_right, alpha)
        elif shape == "carpet":
            _draw_iso_box(draw, u, u + 1, v, v + 1, h, h + 0.14, ox, oy, tw, th, ty, c_top, c_left, c_right, alpha)

        if is_emissive:
            # Raycast along isometric camera diagonal (+u, +v, +h) so hidden interior
            # lanterns never bleed glow through solid exterior roofs/walls!
            occluded = False
            max_steps = min(su - 1 - u, sv - 1 - v, sh - 1 - h)
            for k in range(1, max_steps + 1):
                st_k = int(u_grid[u + k, v + k, h + k])
                if st_k >= 0 and pal_meta[st_k][3] == 255 and pal_meta[st_k][1] in ("full", "stair", "slab_bottom", "slab_top", "door"):
                    occluded = True
                    break
            if not occluded:
                gx = ox + (u + 0.5 - (v + 0.5)) * tw
                gy = oy + (u + 0.5 + (v + 0.5)) * th - (h + 0.5) * ty
                r_glow = max(6.0, tw * 1.4)
                glow_draw.ellipse(
                    [gx - r_glow, gy - r_glow, gx + r_glow, gy + r_glow],
                    fill=(rgb[0], rgb[1], rgb[2], 82),
                )
                has_glow = True

    if has_glow:
        glow_layer = glow_layer.filter(ImageFilter.GaussianBlur(radius=max(3.0, tw * 0.55)))
        img = Image.alpha_composite(img, glow_layer)

    return img


# ---------------------------------------------------------------------------
# Front Orthographic Elevation Renderer (Silhouette & Roof Check)
# ---------------------------------------------------------------------------
def _render_front_elevation(
    struct: LoadedStructure,
    panel_w: int,
    panel_h: int,
    front: str = "south",
) -> Image.Image:
    """
    Straight-on orthographic elevation looking at the front facade (default South +Z)
    with depth shading, stair/slab silhouettes, and a vertical Y-block scale ruler.
    """
    sx, sy, sz = struct.sx, struct.sy, struct.sz
    grid = struct.grid

    # Map to (horiz_x, vert_y, depth_d) where larger depth_d is closer to camera
    if front == "south":
        # Camera at +Z looking -Z: X left->right, Z back(0)->front(sz-1)
        g_hvd = np.transpose(grid, (0, 1, 2))
        sw, sh, sd = sx, sy, sz
        horiz_label = "X (West -> East)"
    elif front == "north":
        g_hvd = np.transpose(grid[::-1, :, ::-1], (0, 1, 2))
        sw, sh, sd = sx, sy, sz
        horiz_label = "X (East -> West)"
    elif front == "east":
        g_hvd = np.transpose(grid[:, :, ::-1], (2, 1, 0))
        sw, sh, sd = sz, sy, sx
        horiz_label = "Z (South -> North)"
    else:  # west
        g_hvd = np.transpose(grid[::-1, :, :], (2, 1, 0))
        sw, sh, sd = sz, sy, sx
        horiz_label = "Z (North -> South)"

    bg_arr = np.zeros((panel_h, panel_w, 4), dtype=np.uint8)
    t_row = np.linspace(0.0, 1.0, panel_h, dtype=np.float32)[:, None]
    bg_arr[:, :, 0] = (22 - t_row * 6).astype(np.uint8)
    bg_arr[:, :, 1] = (27 - t_row * 8).astype(np.uint8)
    bg_arr[:, :, 2] = (38 - t_row * 9).astype(np.uint8)
    bg_arr[:, :, 3] = 255
    img = Image.fromarray(bg_arr, mode="RGBA")
    draw = ImageDraw.Draw(img, "RGBA")

    nz = np.argwhere(g_hvd >= 0)
    if len(nz) == 0:
        return img

    xmin, xmax = int(nz[:, 0].min()), int(nz[:, 0].max()) + 1
    ymin, ymax = int(nz[:, 1].min()), int(nz[:, 1].max()) + 1
    span_w = max(1, xmax - xmin)
    span_h = max(1, ymax - ymin)

    margin_l = 58.0
    margin_r = 28.0
    margin_t = 48.0
    margin_b = 38.0
    cell = min((panel_w - margin_l - margin_r) / span_w, (panel_h - margin_t - margin_b) / span_h)
    cell = max(2.0, min(cell, 32.0))

    ox = margin_l + ((panel_w - margin_l - margin_r) - span_w * cell) * 0.5 - xmin * cell
    oy = panel_h - margin_b - ((panel_h - margin_t - margin_b) - span_h * cell) * 0.5 + ymin * cell

    # Subtle Y-level horizontal blueprint lines + ruler labels
    font_sm = _load_font(11)
    y_step = 5 if span_h > 12 else 2
    for yv in range(ymin, ymax + 1, y_step):
        py = oy - yv * cell
        draw.line([(margin_l - 6, py), (panel_w - margin_r, py)], fill=(58, 70, 88, 70), width=1)
        draw.text((12, py - 7), f"Y={yv}", fill=(140, 156, 178, 220), font=font_sm)

    # Painter's back-to-front along depth d = 0 .. sd-1
    pal_meta = struct.palette_meta
    pal_props = struct.palette_props
    glow_layer = Image.new("RGBA", (panel_w, panel_h), (0, 0, 0, 0))
    glow_draw = ImageDraw.Draw(glow_layer, "RGBA")
    has_glow = False

    inv_sd = 1.0 / max(1.0, float(sd - 1))
    for d in range(sd):
        slice_d = g_hvd[:, :, d]
        xs, ys = np.nonzero(slice_d >= 0)
        if len(xs) == 0:
            continue
        # Depth cue: rear blocks darker (0.58), front blocks crisp (1.05)
        depth_shade = 0.58 + 0.48 * (d * inv_sd)
        for i in range(len(xs)):
            x = int(xs[i])
            y = int(ys[i])
            st = int(slice_d[x, y])
            rgb, shape, is_emissive, alpha = pal_meta[st]
            props = pal_props[st]
            col = _shade(rgb, 1.15 if is_emissive else depth_shade)
            fill = (*col, alpha)

            x0 = ox + x * cell
            x1 = ox + (x + 1) * cell
            y1 = oy - y * cell
            y0 = oy - (y + 1) * cell

            if shape == "slab_bottom":
                y0 = y1 - cell * 0.5
            elif shape == "slab_top":
                y1 = y0 + cell * 0.5
            elif shape == "wall":
                x0 += cell * 0.25
                x1 -= cell * 0.25
            elif shape == "fence":
                x0 += cell * 0.35
                x1 -= cell * 0.35
            elif shape == "thin_post":
                x0 += cell * 0.42
                x1 -= cell * 0.42
            elif shape == "lantern":
                x0 += cell * 0.28
                x1 -= cell * 0.28
                y0 += cell * 0.22
                y1 -= cell * 0.1
            elif shape == "carpet":
                y0 = y1 - cell * 0.16
            elif shape == "stair":
                # Draw lower/upper half + step silhouette when viewed from front
                half = props.get("half", "bottom")
                facing = props.get("facing", "north")
                if half == "bottom":
                    draw.rectangle([x0, y1 - cell * 0.5, x1, y1], fill=fill)
                    if facing == "east":
                        draw.rectangle([x0 + cell * 0.5, y0, x1, y1 - cell * 0.5], fill=fill)
                    elif facing == "west":
                        draw.rectangle([x0, y0, x0 + cell * 0.5, y1 - cell * 0.5], fill=fill)
                    else:
                        # Facing north/south: shade upper tread slightly differently so roof steps read cleanly!
                        top_c = (*_shade(col, 1.12 if facing == "north" else 0.86), alpha)
                        draw.rectangle([x0, y0, x1, y1 - cell * 0.5], fill=top_c)
                    continue
                else:
                    draw.rectangle([x0, y0, x1, y0 + cell * 0.5], fill=fill)
                    if facing == "east":
                        draw.rectangle([x0 + cell * 0.5, y0 + cell * 0.5, x1, y1], fill=fill)
                    elif facing == "west":
                        draw.rectangle([x0, y0 + cell * 0.5, x0 + cell * 0.5, y1], fill=fill)
                    else:
                        bot_c = (*_shade(col, 0.82), alpha)
                        draw.rectangle([x0, y0 + cell * 0.5, x1, y1], fill=bot_c)
                    continue

            draw.rectangle([x0, y0, x1, y1], fill=fill)
            if cell >= 7.0 and alpha == 255 and shape == "full":
                draw.rectangle([x0, y0, x1, y1], outline=(*_shade(col, 0.80), 90))

            if is_emissive:
                # Check if any opaque block sits directly in front of (x, y) along +depth
                occluded = False
                for df in range(d + 1, sd):
                    st_f = int(g_hvd[x, y, df])
                    if st_f >= 0 and struct.palette_is_opaque[st_f]:
                        occluded = True
                        break
                if not occluded:
                    gx = 0.5 * (x0 + x1)
                    gy = 0.5 * (y0 + y1)
                    r = max(5.0, cell * 1.15)
                    glow_draw.ellipse([gx - r, gy - r, gx + r, gy + r], fill=(rgb[0], rgb[1], rgb[2], 78))
                    has_glow = True

    if has_glow:
        glow_layer = glow_layer.filter(ImageFilter.GaussianBlur(radius=max(2.5, cell * 0.45)))
        img = Image.alpha_composite(img, glow_layer)

    draw_fin = ImageDraw.Draw(img, "RGBA")
    draw_fin.text((panel_w - 150, panel_h - 22), horiz_label, fill=(140, 156, 178, 210), font=font_sm)
    return img


# ---------------------------------------------------------------------------
# Full 1600x1200 2x2 Architectural Inspection Sheet Composer
# ---------------------------------------------------------------------------
def render_preview(
    nbt_path: Path | str,
    out_png: Path | str,
    *,
    title: Optional[str] = None,
    manifest_path: Optional[Path | str] = None,
    cut_axis: str = "z",
    cut_pos: Optional[int] = None,
    front: str = "south",
) -> Path:
    """
    Render a 1600x1200 2x2 architectural inspection sheet PNG for any `.nbt` file.
    """
    nbt_p = Path(nbt_path)
    out_p = Path(out_png)
    out_p.parent.mkdir(parents=True, exist_ok=True)

    struct = LoadedStructure(nbt_p)

    # Try auto-detecting matching anchor manifest if not provided
    anchor_count: Optional[int] = None
    if manifest_path is None:
        guess = _THIS_DIR / "manifests" / f"{nbt_p.stem}.json"
        if guess.exists():
            manifest_path = guess
    if manifest_path and Path(manifest_path).exists():
        try:
            mdata = json.loads(Path(manifest_path).read_text(encoding="utf-8"))
            anchor_count = len(mdata.get("anchors", {}))
        except Exception:
            anchor_count = None

    W, H = 1600, 1200
    HEADER_H = 68
    GAP = 10
    PAD = 10
    pw = (W - 2 * PAD - GAP) // 2  # 785
    ph = (H - HEADER_H - 2 * PAD - GAP) // 2  # 551

    canvas = Image.new("RGBA", (W, H), (14, 17, 24, 255))

    # Render all 4 panels
    p_tl = _render_iso_panel(struct, pw, ph, view="front_left")
    p_tr = _render_iso_panel(struct, pw, ph, view="back_right")
    p_bl = _render_front_elevation(struct, pw, ph, front=front)
    p_br = _render_iso_panel(struct, pw, ph, view="cutaway", cut_axis=cut_axis, cut_pos=cut_pos)

    coords = [
        (PAD, HEADER_H + PAD, p_tl, "1. FRONT-LEFT ISOMETRIC EXTERIOR", "View: SW -> NE (+Z South / -X West)"),
        (PAD + pw + GAP, HEADER_H + PAD, p_tr, "2. BACK-RIGHT ISOMETRIC EXTERIOR", "View: NE -> SW (-Z North / +X East)"),
        (PAD, HEADER_H + PAD + ph + GAP, p_bl, f"3. FRONT ORTHOGRAPHIC ELEVATION ({front.upper()})", "Silhouette & Roof Pitch Audit"),
        (PAD + pw + GAP, HEADER_H + PAD + ph + GAP, p_br, f"4. INTERIOR CROSS-SECTION CUTAWAY ({cut_axis.upper()}-SLICE)", "Red-tinted edges = sliced walls"),
    ]

    draw = ImageDraw.Draw(canvas, "RGBA")
    f_title = _load_font(22, bold=True)
    f_sub = _load_font(13, bold=False)
    f_badge = _load_font(13, bold=True)
    f_tiny = _load_font(11, bold=False)

    for px, py, panel, label, sub in coords:
        canvas.alpha_composite(panel, (px, py))
        draw.rectangle([px, py, px + pw - 1, py + ph - 1], outline=(62, 74, 96, 255), width=2)
        # Top-left panel badge
        badge_w = min(pw - 24, max(310, len(label) * 9 + 24))
        draw.rectangle([px + 8, py + 8, px + 8 + badge_w, py + 44], fill=(12, 16, 24, 210), outline=(82, 98, 126, 200))
        draw.text((px + 16, py + 11), label, fill=(236, 242, 250, 255), font=f_badge)
        draw.text((px + 16, py + 27), sub, fill=(148, 166, 192, 230), font=f_tiny)

    # Top header banner
    draw.rectangle([0, 0, W, HEADER_H], fill=(18, 22, 32, 255))
    draw.line([(0, HEADER_H - 1), (W, HEADER_H - 1)], fill=(74, 92, 124, 255), width=2)

    display_title = (title or nbt_p.stem).upper().replace("_", " ")
    draw.text((18, 10), f"ABYSSAL COVENANT  //  {display_title}", fill=(242, 246, 252, 255), font=f_title)

    info_parts = [
        f"File: {nbt_p.name}",
        f"Size: {struct.sx} x {struct.sy} x {struct.sz}",
        f"Solid: {struct.solid_count:,}",
        f"Carved Air: {struct.air_count:,}",
        f"Palette: {len(struct.palette_names)} states",
    ]
    if anchor_count is not None:
        info_parts.append(f"Anchors: {anchor_count}")
    draw.text((18, 40), "   |   ".join(info_parts), fill=(158, 178, 206, 255), font=f_sub)

    # Top-right dominant material swatches (top 5 non-air materials)
    top_mats = sorted(struct.material_counts.items(), key=lambda kv: kv[1], reverse=True)[:5]
    sx_sw = W - 18
    for bname, cnt in reversed(top_mats):
        short = bname.split(":", 1)[-1].replace("_", " ")
        if len(short) > 22:
            short = short[:20] + ".."
        label_txt = f"{short} ({cnt})"
        tw_txt = len(label_txt) * 6 + 24
        sx_sw -= tw_txt + 8
        if sx_sw < 680:
            break
        rgb = _resolve_color(bname, bname.split(":", 1)[-1])
        draw.rectangle([sx_sw, 22, sx_sw + 14, 36], fill=(*rgb, 255), outline=(210, 218, 230, 180))
        draw.text((sx_sw + 19, 22), label_txt, fill=(188, 200, 218, 235), font=f_tiny)

    canvas.convert("RGB").save(out_p, format="PNG", optimize=True)
    return out_p


# ---------------------------------------------------------------------------
# CLI Entry Point
# ---------------------------------------------------------------------------
def _main() -> int:
    ap = argparse.ArgumentParser(
        description="Render 1600x1200 4-angle 3D isometric inspection sheet PNG from a Minecraft .nbt structure."
    )
    ap.add_argument("nbt", help="Input .nbt structure file")
    ap.add_argument("out", nargs="?", help="Output PNG path (default: tools/structures/out/<stem>.png)")
    ap.add_argument("--title", default=None, help="Optional header title override")
    ap.add_argument("--manifest", default=None, help="Optional anchor manifest JSON path")
    ap.add_argument("--cut-axis", choices=["x", "y", "z"], default="z", help="Cutaway slice axis (default: z)")
    ap.add_argument("--cut-pos", type=int, default=None, help="Exact cutaway slice coordinate (default: midpoint)")
    ap.add_argument("--front", choices=["south", "north", "east", "west"], default="south", help="Front elevation face")
    args = ap.parse_args()

    nbt_p = Path(args.nbt)
    out_p = Path(args.out) if args.out else (_THIS_DIR / "out" / f"{nbt_p.stem}.png")
    rendered = render_preview(
        nbt_p,
        out_p,
        title=args.title,
        manifest_path=args.manifest,
        cut_axis=args.cut_axis,
        cut_pos=args.cut_pos,
        front=args.front,
    )
    print(f"Rendered 4-angle preview -> {rendered}")
    return 0


if __name__ == "__main__":
    raise SystemExit(_main())
