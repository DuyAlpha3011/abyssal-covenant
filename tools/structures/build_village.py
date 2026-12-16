"""
Abyssal Covenant — Master Medieval Village Structure Builder (Minecraft 1.20.1).

Builds 5 AAA-detail modular `.nbt` StructureTemplate files from visual concept
blueprints, exports KubeJS anchor manifests, validates round-trip 1.20.1 NBT
compliance, and renders 4-angle 1600x1200 architectural inspection sheets.

Structures built:
  1. village_chapel  (17x26x23, ground_y=3)  — Gothic Chapel + Bell Tower Spire
  2. village_well    (11x48x11, ground_y=37) — Ornate Pagoda Well + 7-Layer 36-Block Shaft
  3. rosa_bakery     (19x22x19, ground_y=3)  — Half-Timbered Bakery + Atrium + Mezzanine Loft
  4. wren_workshop   (21x22x19, ground_y=3)  — Copper-Roofed Clockwork Workshop + 3D Gear Wheel
  5. kaelen_shrine   (15x15x15, ground_y=3)  — Overgrown Ruined Shrine Grove + Mirror Pool
"""

from __future__ import annotations

import hashlib
import struct
import sys
from pathlib import Path
from typing import Dict, List, Sequence, Tuple

THIS_DIR = Path(__file__).resolve().parent
REPO_ROOT = THIS_DIR.parent.parent
if str(THIS_DIR) not in sys.path:
    sys.path.insert(0, str(THIS_DIR))

from nbt_builder import VoxelStructure, validate_nbt  # noqa: E402
from voxel_preview import render_preview  # noqa: E402

STRUCT_DIR = REPO_ROOT / "pack" / "kubejs" / "data" / "abyssal" / "structures"
MANIFEST_DIR = THIS_DIR / "manifests"
OUT_DIR = THIS_DIR / "out"

# ---------------------------------------------------------------------------
# Shared Architectural Weathering Palettes
# ---------------------------------------------------------------------------
STONE_BRICK_WALL = [
    ("minecraft:stone_bricks", 0.50),
    ("minecraft:mossy_stone_bricks", 0.22),
    ("minecraft:cracked_stone_bricks", 0.18),
    ("minecraft:andesite", 0.10),
]

STONE_BASE_WALL = [
    ("minecraft:stone_bricks", 0.42),
    ("minecraft:mossy_stone_bricks", 0.24),
    ("minecraft:cobblestone", 0.20),
    ("minecraft:mossy_cobblestone", 0.14),
]

DEEPSLATE_MASONRY = [
    ("minecraft:deepslate_bricks", 0.50),
    ("minecraft:cracked_deepslate_bricks", 0.22),
    ("minecraft:cobbled_deepslate", 0.16),
    ("minecraft:tuff", 0.12),
]

WORKSHOP_UPPER_WALL = [
    ("minecraft:deepslate_bricks", 0.44),
    ("minecraft:stone_bricks", 0.26),
    ("minecraft:cracked_deepslate_bricks", 0.16),
    ("minecraft:andesite", 0.14),
]

BAKERY_PLASTER = [
    ("minecraft:smooth_sandstone", 0.44),
    ("minecraft:stripped_birch_log[axis=y]", 0.24),
    ("minecraft:white_terracotta", 0.18),
    ("minecraft:birch_planks", 0.14),
]

CHIMNEY_BRICK = [
    ("minecraft:bricks", 0.55),
    ("minecraft:granite", 0.20),
    ("minecraft:cobblestone", 0.15),
    ("minecraft:mossy_cobblestone", 0.10),
]

COURTYARD_COBBLE = [
    ("minecraft:cobblestone", 0.36),
    ("minecraft:mossy_cobblestone", 0.22),
    ("minecraft:andesite", 0.22),
    ("minecraft:gravel", 0.20),
]

FOUNDATION_PALETTE = [
    ("minecraft:cobblestone", 0.34),
    ("minecraft:mossy_cobblestone", 0.28),
    ("minecraft:cobbled_deepslate", 0.24),
    ("minecraft:tuff", 0.14),
]


def _pick_copper_patina(seed: int, x: int, y: int, z: int, kind: str) -> str:
    """Deterministic copper oxidation patina (teal oxidized -> weathered -> exposed -> fresh)."""
    h = hashlib.blake2b(struct.pack(">qiii", seed, x, y, z), digest_size=8).digest()
    r = struct.unpack(">Q", h)[0] / float(1 << 64)
    if r < 0.52:
        prefix = "oxidized_cut_copper"
    elif r < 0.80:
        prefix = "weathered_cut_copper"
    elif r < 0.92:
        prefix = "exposed_cut_copper"
    else:
        prefix = "cut_copper"
    if kind == "block":
        return f"minecraft:{prefix}"
    return f"minecraft:{prefix}_{kind}"


def _pick_weighted(palette: Sequence[Tuple[str, float]], seed: int, x: int, y: int, z: int) -> str:
    h = hashlib.blake2b(struct.pack(">qiii", seed, x, y, z), digest_size=8).digest()
    r = (struct.unpack(">Q", h)[0] / float(1 << 64)) * sum(w for _, w in palette)
    acc = 0.0
    for blk, w in palette:
        acc += w
        if r <= acc:
            return blk
    return palette[-1][0]


# ===========================================================================
# 1. VILLAGE CHAPEL (17 x 26 x 23, ground_y = 3)
# ===========================================================================
def build_village_chapel() -> Tuple[VoxelStructure, Dict]:
    s = VoxelStructure(17, 26, 23, seed=101, name="village_chapel")
    gy = 3
    cx = 8

    # 1. Grounded stone foundation skirt under nave, buttresses & entrance steps
    s.foundation_skirt(2, 3, 14, 18, y_ground=gy, depth=3, palette=FOUNDATION_PALETTE)
    s.foundation_skirt(5, 18, 11, 21, y_ground=gy, depth=3, palette=FOUNDATION_PALETTE)

    # 2. Main nave enclosure (x=3..13, z=3..17, floor y=3, wall top y=10)
    s.hollow_box(
        3, gy, 3, 13, 10, 17,
        wall_block=STONE_BRICK_WALL,
        floor_block=[
            ("minecraft:polished_andesite", 0.45),
            ("minecraft:stone_bricks", 0.35),
            ("minecraft:cracked_stone_bricks", 0.20),
        ],
        ceiling_block="minecraft:air",
        corner_block="minecraft:dark_oak_log[axis=y]",
        interior="minecraft:air",
    )

    # Dark-oak vertical timber framing at front/back corners and lower stone plinth
    for x in (3, 13):
        for z in (3, 17):
            s.set(x, gy, z, "minecraft:chiseled_stone_bricks")
            for y in range(gy + 1, 11):
                s.set(x, y, z, "minecraft:dark_oak_log[axis=y]")

    # Stone plinth molding around nave exterior base
    for z in range(3, 18):
        s.set(2, gy, z, "minecraft:stone_brick_stairs[facing=east,half=bottom]", overwrite=False)
        s.set(14, gy, z, "minecraft:stone_brick_stairs[facing=west,half=bottom]", overwrite=False)
    for x in range(3, 14):
        s.set(x, gy, 2, "minecraft:stone_brick_stairs[facing=south,half=bottom]", overwrite=False)

    # 3. Stepped Gothic Side Buttresses (West x=2, East x=14) at z=3, 9, 15, 17
    for bz in (3, 9, 15, 17):
        for side, bx, foot_x, face_in in (("west", 2, 1, "east"), ("east", 14, 15, "west")):
            # Outward stepped footing at ground
            s.set(foot_x, gy, bz, f"minecraft:stone_brick_stairs[facing={face_in},half=bottom]")
            s.set(bx, gy, bz, "minecraft:stone_bricks")
            for by in range(gy + 1, 8):
                s.set(bx, by, bz, _pick_weighted(STONE_BRICK_WALL, 107, bx, by, bz))
            s.set(bx, 8, bz, f"minecraft:stone_brick_stairs[facing={face_in},half=bottom]")
            s.set(bx, 9, bz, "minecraft:stone_brick_wall")

    # Small berry bushes / moss gardens tucked between side buttresses (matching concept art)
    for wz in (6, 12):
        for bx in (2, 14):
            s.set(bx, gy, wz, "minecraft:moss_block")
            s.set(bx, gy + 1, wz, "minecraft:sweet_berry_bush[age=3]")
            s.set(bx, gy, wz - 1, "minecraft:moss_block")
            s.set(bx, gy, wz + 1, "minecraft:moss_block")

    # 4. Recessed Pointed Lancet Stained-Glass Windows along East & West walls
    lancet_panes = [
        "minecraft:yellow_stained_glass_pane",
        "minecraft:orange_stained_glass_pane",
        "minecraft:cyan_stained_glass_pane",
        "minecraft:gray_stained_glass_pane",
    ]
    for wx, face_out in ((3, "west"), (13, "east")):
        for wz in (6, 12):
            # Window sill at y=4
            for dz in (-1, 0, 1):
                s.set(wx, 4, wz + dz, "minecraft:stone_brick_slab[type=top]")
            # 3-wide x 5-tall arched stained glass
            for dy in range(5):
                y = 5 + dy
                for dz in (-1, 0, 1):
                    if dy == 4 and dz != 0:
                        fdir = "north" if dz == -1 else "south"
                        s.set(wx, y, wz + dz, f"minecraft:stone_brick_stairs[facing={fdir},half=top]")
                    else:
                        pane = lancet_panes[(dy + abs(dz) + (0 if wz == 6 else 2)) % len(lancet_panes)]
                        s.set(wx, y, wz + dz, f"{pane}[north=true,south=true]")

    # Back Apse Stained-Glass Lancet behind altar (z=3, x=7..9, y=5..9)
    for dx in (-1, 0, 1):
        s.set(cx + dx, 4, 3, "minecraft:polished_deepslate_slab[type=top]")
    for dy in range(5):
        y = 5 + dy
        for dx in (-1, 0, 1):
            if dy == 4 and dx != 0:
                fdir = "west" if dx == -1 else "east"
                s.set(cx + dx, y, 3, f"minecraft:stone_brick_stairs[facing={fdir},half=top]")
            else:
                pane = "minecraft:yellow_stained_glass_pane" if (dx == 0 or dy >= 3) else "minecraft:orange_stained_glass_pane"
                s.set(cx + dx, y, 3, f"{pane}[east=true,west=true]")

    # 5. Steep Pitched Deepslate-Tile Roof (axis='z', ridge along Z, slopes E/W)
    s.pitched_roof(
        3, 3, 13, 17, y_base=10,
        axis="z",
        stair_block="minecraft:deepslate_tile_stairs",
        slab_block="minecraft:deepslate_tile_slab",
        full_block="minecraft:deepslate_tiles",
        ridge_block="minecraft:stone_brick_slab[type=bottom]",
        gable_blocks=STONE_BRICK_WALL,
        trim_stair="minecraft:stone_brick_stairs",
        overhang=1,
        steep=False,
        add_soffit=True,
        carve_attic=True,
    )

    # Raised Stepped Stone-Brick Parapet Gables at Back (z=2) & Front (z=18) — signature blueprint look!
    # Roof runs x=2..14 at y=10 stepping up to x=8 at y=16
    for gz in (2, 18):
        for step in range(6):
            xl = 2 + step
            xr = 14 - step
            y_cur = 10 + step
            s.set(xl, y_cur, gz, "minecraft:stone_bricks")
            s.set(xl, y_cur + 1, gz, "minecraft:stone_brick_stairs[facing=east,half=bottom]")
            s.set(xr, y_cur, gz, "minecraft:stone_bricks")
            s.set(xr, y_cur + 1, gz, "minecraft:stone_brick_stairs[facing=west,half=bottom]")
        # Parapet apex at x=8
        s.set(cx, 16, gz, "minecraft:stone_bricks")
        s.set(cx, 17, gz, "minecraft:stone_brick_slab[type=bottom]")

    # Eaves cornice trim along West (x=2) and East (x=14)
    for z in range(3, 18):
        s.set(2, 10, z, "minecraft:stone_brick_stairs[facing=east,half=bottom]")
        s.set(14, 10, z, "minecraft:stone_brick_stairs[facing=west,half=bottom]")
        s.set(2, 9, z, "minecraft:stone_brick_stairs[facing=east,half=top]", overwrite=False)
        s.set(14, 9, z, "minecraft:stone_brick_stairs[facing=west,half=top]", overwrite=False)

    # 6. Projecting Front Porch, Gothic Twin-Door Portal & Stepped Entrance (z=17..21)
    # Stone-brick front projection (x=5..11, z=18..19)
    for x in range(5, 12):
        for y in range(gy, 11):
            s.set(x, y, 18, _pick_weighted(STONE_BRICK_WALL, 123, x, y, 18))
    # Flanking porch pilasters at z=19
    for px in (5, 6, 10, 11):
        for y in range(gy, 10):
            s.set(px, y, 19, _pick_weighted(STONE_BRICK_WALL, 127, px, y, 19))
    for px in (5, 11):
        s.set(px, 10, 19, "minecraft:stone_brick_stairs[facing=north,half=bottom]")

    # Pointed Gothic entrance arch at z=19 (clear width 3: x=7..9, height 5: y=4..8)
    s.gothic_arch(
        cx, gy + 1, 19, width=3, height=5, axis="x", depth=1,
        block="minecraft:stone_bricks",
        stair_block="minecraft:stone_brick_stairs",
        slab_block="minecraft:stone_brick_slab",
        keystone_block="minecraft:chiseled_stone_bricks",
        fill_interior="minecraft:air",
    )

    # Carve recessed entry vestibule at z=17..18 (x=7..9, y=4..6)
    s.carve(7, gy + 1, 17, 9, gy + 3, 18)
    s.fill(6, gy, 18, 10, gy, 19, "minecraft:polished_andesite")

    # Symmetric Gothic Twin-Door Portal with carved Dark-Oak Trumeau Mullion at x=8!
    s.door(7, gy + 1, 18, "minecraft:dark_oak_door", facing="south", hinge="left")
    s.door(9, gy + 1, 18, "minecraft:dark_oak_door", facing="south", hinge="right")
    s.set(cx, gy + 1, 18, "minecraft:dark_oak_log[axis=y]")
    s.set(cx, gy + 2, 18, "minecraft:dark_oak_log[axis=y]")
    # Arch tympanum transom above twin doors
    s.set(7, gy + 3, 18, "minecraft:dark_oak_stairs[facing=west,half=top]")
    s.set(cx, gy + 3, 18, "minecraft:yellow_stained_glass_pane[east=true,west=true]")
    s.set(9, gy + 3, 18, "minecraft:dark_oak_stairs[facing=east,half=top]")

    # Stepped wide stone entrance stairs leading up to porch (z=20..21)
    for x in range(5, 12):
        s.set(x, gy, 20, "minecraft:stone_brick_stairs[facing=north,half=bottom]")
        s.set(x, gy - 1, 21, "minecraft:stone_bricks")
        s.set(x, gy, 21, "minecraft:stone_brick_slab[type=bottom]")
    # Low flanking balustrade cheeks on steps
    for bx in (5, 11):
        s.set(bx, gy, 20, "minecraft:stone_bricks")
        s.set(bx, gy + 1, 20, "minecraft:stone_brick_slab[type=bottom]")
        s.set(bx, gy, 21, "minecraft:stone_brick_slab[type=bottom]")

    # Twin Hanging Warm Lantern Posts + Iron Scrollwork + Flower Pots flanking entrance!
    for lx, inward in ((5, 1), (11, -1)):
        s.set(lx, gy + 1, 20, "minecraft:dark_oak_fence")
        s.set(lx, gy + 2, 20, "minecraft:dark_oak_fence")
        s.set(lx, gy + 3, 20, "minecraft:dark_oak_fence")
        s.set(lx, gy + 4, 20, "minecraft:dark_oak_fence")
        s.set(lx + inward, gy + 4, 20, "minecraft:dark_oak_fence")
        s.set(lx + inward, gy + 3, 20, "minecraft:lantern[hanging=true]")
        # Iron bar gothic scroll next to porch wall
        s.set(lx - inward, gy + 2, 19, "minecraft:iron_bars")
        s.set(lx - inward, gy + 3, 19, "minecraft:iron_bars")
        # Mossy greenery & terracotta flower pot at porch base
        s.set(lx - inward, gy, 19, "minecraft:moss_block")
        s.set(lx - inward, gy + 1, 19, "minecraft:azalea_leaves[persistent=true]")
        s.set(lx - inward, gy + 1, 20, "minecraft:flower_pot")

    # 7. Towering Narrow Stone Bell Tower & Spire (x=6..10, z=15..19, rising y=10..25!)
    # Lower tower shaft rising cleanly from front gable
    s.hollow_box(
        6, 10, 15, 10, 15, 19,
        wall_block=STONE_BRICK_WALL,
        floor_block="minecraft:dark_oak_planks",
        ceiling_block="minecraft:dark_oak_planks",
        interior="minecraft:air",
    )
    # Keep tower front/side exterior masonry flush at y=10 (no exposed brown floor plank on stone facade)
    for x in range(6, 11):
        s.set(x, 10, 19, _pick_weighted(STONE_BRICK_WALL, 129, x, 10, 19))
        s.set(x, 10, 15, _pick_weighted(STONE_BRICK_WALL, 129, x, 10, 15))
    # Narrow front lancet window in tower shaft (x=8, z=19, y=11..13)
    for y in (11, 12, 13):
        s.set(cx, y, 19, "minecraft:orange_stained_glass_pane[east=true,west=true]")
    s.set(cx, 10, 19, "minecraft:stone_brick_slab[type=top]")
    s.set(cx, 14, 19, "minecraft:stone_brick_stairs[facing=north,half=top]")

    # Open Arched Belfry (y=15..18, corner piers only, open arches all 4 sides)
    s.carve(7, 15, 16, 9, 17, 18)
    for px in (6, 10):
        for pz in (15, 19):
            for y in range(15, 19):
                s.set(px, y, pz, _pick_weighted(STONE_BRICK_WALL, 131, px, y, pz))
    # Belfry sill & open arch frames on N/S/E/W
    for dx in (-1, 0, 1):
        # South (z=19) & North (z=15)
        for pz in (15, 19):
            s.set(cx + dx, 15, pz, "minecraft:stone_brick_slab[type=bottom]")
            s.set(cx + dx, 16, pz, "minecraft:air")
            s.set(cx + dx, 17, pz, "minecraft:air")
            s.set(cx + dx, 18, pz, "minecraft:stone_bricks")
        s.set(cx - 1, 17, 19, "minecraft:stone_brick_stairs[facing=west,half=top]")
        s.set(cx + 1, 17, 19, "minecraft:stone_brick_stairs[facing=east,half=top]")
        s.set(cx - 1, 17, 15, "minecraft:stone_brick_stairs[facing=west,half=top]")
        s.set(cx + 1, 17, 15, "minecraft:stone_brick_stairs[facing=east,half=top]")
    for dz in (-1, 0, 1):
        # West (x=6) & East (x=10)
        for px in (6, 10):
            s.set(px, 15, 17 + dz, "minecraft:stone_brick_slab[type=bottom]")
            s.set(px, 16, 17 + dz, "minecraft:air")
            s.set(px, 17, 17 + dz, "minecraft:air")
            s.set(px, 18, 17 + dz, "minecraft:stone_bricks")
        s.set(6, 17, 16, "minecraft:stone_brick_stairs[facing=north,half=top]")
        s.set(6, 17, 18, "minecraft:stone_brick_stairs[facing=south,half=top]")
        s.set(10, 17, 16, "minecraft:stone_brick_stairs[facing=north,half=top]")
        s.set(10, 17, 18, "minecraft:stone_brick_stairs[facing=south,half=top]")

    # Real Hanging Bell inside belfry!
    s.set(cx, 18, 17, "minecraft:dark_oak_planks")
    s.set(cx, 17, 17, "minecraft:bell[attachment=ceiling,facing=south]")

    # Steep Pyramidal Deepslate-Tile Spire (y=19..22)
    # Tier 1 (y=19): flared 5x5 eaves (x=6..10, z=15..19)
    for x in range(6, 11):
        for z in range(15, 20):
            if 7 <= x <= 9 and 16 <= z <= 18:
                s.set(x, 19, z, "minecraft:deepslate_tiles")
            elif z == 15:
                s.set(x, 19, z, "minecraft:deepslate_tile_stairs[facing=south,half=bottom]")
            elif z == 19:
                s.set(x, 19, z, "minecraft:deepslate_tile_stairs[facing=north,half=bottom]")
            elif x == 6:
                s.set(x, 19, z, "minecraft:deepslate_tile_stairs[facing=east,half=bottom]")
            else:
                s.set(x, 19, z, "minecraft:deepslate_tile_stairs[facing=west,half=bottom]")
    # Tier 2 (y=20): 3x3 spire body
    for x in range(7, 10):
        for z in range(16, 19):
            if x == 8 and z == 17:
                s.set(x, 20, z, "minecraft:deepslate_tiles")
            elif z == 16:
                s.set(x, 20, z, "minecraft:deepslate_tile_stairs[facing=south,half=bottom]")
            elif z == 18:
                s.set(x, 20, z, "minecraft:deepslate_tile_stairs[facing=north,half=bottom]")
            elif x == 7:
                s.set(x, 20, z, "minecraft:deepslate_tile_stairs[facing=east,half=bottom]")
            else:
                s.set(x, 20, z, "minecraft:deepslate_tile_stairs[facing=west,half=bottom]")
    # Tier 3 (y=21): narrow 3x3 cross + deepslate core
    s.set(cx, 21, 17, "minecraft:deepslate_tiles")
    s.set(cx - 1, 21, 17, "minecraft:deepslate_tile_stairs[facing=east,half=bottom]")
    s.set(cx + 1, 21, 17, "minecraft:deepslate_tile_stairs[facing=west,half=bottom]")
    s.set(cx, 21, 16, "minecraft:deepslate_tile_stairs[facing=south,half=bottom]")
    s.set(cx, 21, 18, "minecraft:deepslate_tile_stairs[facing=north,half=bottom]")
    # Tier 4 (y=22): spire neck
    s.set(cx, 22, 17, "minecraft:deepslate_tile_wall")
    # Dark-Oak Roof Cross Finial (y=23..25)
    s.set(cx, 23, 17, "minecraft:dark_oak_fence")
    s.set(cx, 24, 17, "minecraft:dark_oak_planks")
    s.set(cx - 1, 24, 17, "minecraft:dark_oak_slab[type=top]")
    s.set(cx + 1, 24, 17, "minecraft:dark_oak_slab[type=top]")
    s.set(cx, 25, 17, "minecraft:dark_oak_fence")

    # 8. Rich Furnished Chapel Interior!
    # Interior vaulted timber trusses every 4 blocks along Z
    for tz in (6, 10, 14):
        s.set(4, 10, tz, "minecraft:dark_oak_stairs[facing=west,half=top]")
        s.set(12, 10, tz, "minecraft:dark_oak_stairs[facing=east,half=top]")
        s.set(5, 11, tz, "minecraft:dark_oak_stairs[facing=west,half=top]")
        s.set(11, 11, tz, "minecraft:dark_oak_stairs[facing=east,half=top]")
        s.fill(6, 12, tz, 10, 12, tz, "minecraft:dark_oak_slab[type=top]")

    # Hanging Warm Lantern Chandeliers along center nave
    for lz in (8, 13):
        s.set(cx, 13, lz, "minecraft:dark_oak_planks")
        s.hanging_lantern(cx, 12, lz, chain_len=2, lantern="minecraft:lantern")
        # Cross-arm chandelier wings
        s.set(cx - 1, 10, lz, "minecraft:dark_oak_fence")
        s.set(cx + 1, 10, lz, "minecraft:dark_oak_fence")
        s.set(cx - 1, 9, lz, "minecraft:lantern[hanging=true]")
        s.set(cx + 1, 9, lz, "minecraft:lantern[hanging=true]")

    # Red & Purple Royal Carpet Aisle down center
    for z in range(7, 17):
        col = "minecraft:red_carpet" if (z % 2 == 0) else "minecraft:purple_carpet"
        s.set(cx, gy + 1, z, col)

    # Dark-Oak Stair Pews (4 rows on West & East sides, facing North toward altar)
    for pz in (9, 11, 13, 15):
        for px in (5, 6, 10, 11):
            s.set(px, gy + 1, pz, "minecraft:dark_oak_stairs[facing=south,half=bottom]")
        # End armrests
        s.set(4, gy + 1, pz, "minecraft:dark_oak_slab[type=bottom]")
        s.set(12, gy + 1, pz, "minecraft:dark_oak_slab[type=bottom]")

    # Elevated Stone Altar Dais at North end (z=4..6, x=5..11, y=4)
    s.fill(5, gy + 1, 4, 11, gy + 1, 6, "minecraft:polished_deepslate")
    for x in range(5, 12):
        s.set(x, gy + 1, 7, "minecraft:polished_deepslate_stairs[facing=north,half=bottom]")
    s.set(cx, gy + 2, 6, "minecraft:red_carpet")

    # shrine_aureth: Carved Gilded Sun Altar (gold_block + glowstone adjacent -> triggers Aureth!)
    s.set(cx, gy + 2, 5, "minecraft:gold_block")
    s.set(cx - 1, gy + 2, 5, "minecraft:glowstone")
    s.set(cx + 1, gy + 2, 5, "minecraft:glowstone")
    s.set(cx - 2, gy + 2, 5, "minecraft:polished_deepslate_stairs[facing=east,half=bottom]")
    s.set(cx + 2, gy + 2, 5, "minecraft:polished_deepslate_stairs[facing=west,half=bottom]")
    s.set(cx, gy + 3, 5, "minecraft:lectern[facing=south]")
    s.set(cx - 1, gy + 3, 5, "minecraft:yellow_candle[candles=3,lit=true]")
    s.set(cx + 1, gy + 3, 5, "minecraft:yellow_candle[candles=3,lit=true]")

    # Flanking Bookshelves & Warm Lanterns in North corners
    for bx in (4, 12):
        for y in range(gy + 1, gy + 4):
            s.set(bx, y, 4, "minecraft:bookshelf")
            s.set(bx, y, 5, "minecraft:bookshelf")
        s.set(bx, gy + 4, 4, "minecraft:lantern[hanging=false]")

    # Anchors
    s.anchor("hollis", cx, gy + 1, 14, facing="south")
    s.anchor("lucia", 6, gy + 2, 6, facing="south")
    s.anchor("shrine_aureth", cx, gy + 2, 5)
    s.anchor("bell", cx, 17, 17)
    s.anchor("entrance", cx, gy + 1, 21, facing="north")

    return s, {"ground_y": gy}


# ===========================================================================
# 2. VILLAGE WELL + 7-LAYER 36-BLOCK SHAFT (11 x 48 x 11, ground_y = 37)
# ===========================================================================
def build_village_well() -> Tuple[VoxelStructure, Dict]:
    s = VoxelStructure(11, 48, 11, seed=202, name="village_well")
    gy = 37
    cx, cz = 5, 5

    # -----------------------------------------------------------------------
    # A. BELOW GROUND (y=0..36) — CANON 7-Layer 36-Block Subterranean Shaft
    # -----------------------------------------------------------------------
    # Strata 1..6 (y=7..36): 5x5 outer shaft masonry (x=3..7, z=3..7), 3x3 carved air core (x=4..6, z=4..6)
    strata_palettes = {
        1: [  # y=32..36 Village Cobble Cistern
            ("minecraft:mossy_cobblestone", 0.42),
            ("minecraft:cobblestone", 0.30),
            ("minecraft:mossy_stone_bricks", 0.28),
        ],
        2: [  # y=27..31 Weathered Ashlar Ring
            ("minecraft:stone_bricks", 0.45),
            ("minecraft:cracked_stone_bricks", 0.35),
            ("minecraft:mossy_stone_bricks", 0.20),
        ],
        3: [  # y=22..26 Iron Grate Sump
            ("minecraft:tuff", 0.42),
            ("minecraft:polished_andesite", 0.30),
            ("minecraft:stone_bricks", 0.28),
        ],
        4: [  # y=17..21 Drowned Brick Vault
            ("minecraft:deepslate_bricks", 0.50),
            ("minecraft:cracked_deepslate_bricks", 0.30),
            ("minecraft:mossy_stone_bricks", 0.20),
        ],
        5: [  # y=12..16 Ossuary Catacomb Collar
            ("minecraft:cracked_deepslate_bricks", 0.45),
            ("minecraft:deepslate_bricks", 0.35),
            ("minecraft:cobbled_deepslate", 0.20),
        ],
        6: [  # y=7..11 Blackstone Seal Throat
            ("minecraft:polished_blackstone_bricks", 0.55),
            ("minecraft:cracked_polished_blackstone_bricks", 0.30),
            ("minecraft:blackstone", 0.15),
        ],
    }

    for y in range(7, 37):
        if y >= 32:
            st = 1
        elif y >= 27:
            st = 2
        elif y >= 22:
            st = 3
        elif y >= 17:
            st = 4
        elif y >= 12:
            st = 5
        else:
            st = 6
        pal = strata_palettes[st]
        for x in range(3, 8):
            for z in range(3, 8):
                if 4 <= x <= 6 and 4 <= z <= 6:
                    s.set(x, y, z, "minecraft:air")
                else:
                    s.set(x, y, z, _pick_weighted(pal, 210 + st, x, y, z))

    # Stratum 1 (y=32..36): Timber collar beams & mossy vines
    for x in (4, 6):
        s.set(x, 34, 3, "minecraft:dark_oak_log[axis=x]")
        s.set(x, 34, 7, "minecraft:dark_oak_log[axis=x]")
    s.set(6, 35, 6, "minecraft:vine[east=true]")
    s.set(6, 34, 6, "minecraft:vine[east=true]")
    s.set(6, 33, 6, "minecraft:vine[east=true]")
    # Lantern alcove at y=34 East wall
    s.set(7, 34, 5, "minecraft:air")
    s.set(8, 34, 5, "minecraft:mossy_stone_bricks")
    s.set(8, 33, 5, "minecraft:mossy_stone_bricks")
    s.set(8, 35, 5, "minecraft:mossy_stone_bricks")
    s.set(7, 34, 5, "minecraft:lantern[hanging=false]")

    # Stratum 2 (y=27..31): Recessed East & West stone-brick arched lantern niches
    for nx, outer_x in ((3, 2), (7, 8)):
        s.fill(outer_x, 28, 4, outer_x, 30, 6, "minecraft:stone_bricks")
        s.set(nx, 29, 5, "minecraft:air")
        s.set(nx, 28, 5, "minecraft:stone_brick_slab[type=top]")
        s.set(nx, 29, 5, "minecraft:lantern[hanging=false]")
        s.set(nx, 30, 5, "minecraft:stone_brick_slab[type=bottom]")

    # Stratum 3 (y=22..26): Iron Grate Sump — partial iron-bars catwalk ledge + hanging chains
    for x in (4, 5, 6):
        s.set(x, 24, 6, "minecraft:iron_bars[east=true,west=true]")
    s.set(6, 25, 6, "minecraft:chain[axis=y]")
    s.set(6, 26, 6, "minecraft:chain[axis=y]")
    s.set(4, 23, 6, "minecraft:lantern[hanging=true]")

    # Stratum 4 (y=17..21): Drowned Brick Vault — recessed seepage niches behind iron bars + soul lantern
    for nx, outer_x in ((3, 2), (7, 8)):
        s.fill(outer_x, 18, 4, outer_x, 20, 6, "minecraft:deepslate_bricks")
        s.set(nx, 19, 5, "minecraft:iron_bars[north=true,south=true]")
        s.set(outer_x, 19, 5, "minecraft:water")
    s.set(7, 20, 4, "minecraft:soul_lantern[hanging=false]")

    # Stratum 5 (y=12..16): Ossuary Catacomb Collar — bone ribs & candle niches!
    for bx, bz in ((3, 4), (3, 6), (7, 4), (7, 6), (4, 7), (6, 7)):
        for y in (13, 14, 15):
            s.set(bx, y, bz, "minecraft:bone_block[axis=y]")
    # Candle alcoves at y=14
    for nx, outer_x in ((3, 2), (7, 8)):
        s.fill(outer_x, 13, 4, outer_x, 15, 6, "minecraft:deepslate_bricks")
        s.set(nx, 14, 5, "minecraft:white_candle[candles=3,lit=true]")
        s.set(nx, 13, 5, "minecraft:polished_deepslate")

    # Stratum 6 (y=7..11): Blackstone Seal Throat — gilded blackstone band at y=9 + flaring corbels
    for x in range(3, 8):
        for z in range(3, 8):
            if not (4 <= x <= 6 and 4 <= z <= 6):
                if y_band := 9:
                    s.set(x, y_band, z, "minecraft:gilded_blackstone")
    # Corbelled transition into bottom chamber at y=7
    s.set(4, 7, 4, "minecraft:polished_blackstone_brick_stairs[facing=north,half=top]")
    s.set(6, 7, 4, "minecraft:polished_blackstone_brick_stairs[facing=north,half=top]")
    s.set(4, 7, 6, "minecraft:polished_blackstone_brick_stairs[facing=south,half=top]")
    s.set(6, 7, 6, "minecraft:polished_blackstone_brick_stairs[facing=south,half=top]")

    # Stratum 7 (y=0..6): Deep Sculk-Touched Ossuary Chamber (x=1..9, z=1..9, interior x=2..8, z=2..8, y=1..5)
    s.hollow_box(
        1, 0, 1, 9, 6, 9,
        wall_block=DEEPSLATE_MASONRY,
        floor_block=[
            ("minecraft:deepslate_tiles", 0.45),
            ("minecraft:sculk", 0.35),
            ("minecraft:cracked_deepslate_tiles", 0.20),
        ],
        ceiling_block="minecraft:deepslate_bricks",
        corner_block="minecraft:polished_deepslate",
        interior="minecraft:air",
    )
    # Re-open the central 3x3 well shaft ceiling hole (x=4..6, z=4..6, y=6)
    s.carve(4, 6, 4, 6, 6, 6)

    # Central water landing basin at y=1 (safe drop from top!) framed by slabs
    s.fill(3, 1, 3, 7, 1, 7, "minecraft:polished_deepslate_slab[type=bottom]")
    s.fill(4, 1, 4, 6, 1, 6, "minecraft:water")
    s.fill(4, 0, 4, 6, 0, 6, "minecraft:sculk")

    # Corner bone-and-deepslate Gothic ossuary pillars + sculk tendrils
    for px in (2, 8):
        for pz in (2, 8):
            s.set(px, 1, pz, "minecraft:chiseled_deepslate")
            s.set(px, 2, pz, "minecraft:bone_block[axis=y]")
            s.set(px, 3, pz, "minecraft:bone_block[axis=y]")
            s.set(px, 4, pz, "minecraft:polished_deepslate")
            s.set(px, 5, pz, "minecraft:deepslate_brick_stairs[facing=south,half=top]" if pz == 2 else "minecraft:deepslate_brick_stairs[facing=north,half=top]")
    # Sculk catalyst, sensor & veins creeping from NW/NE corners
    s.set(2, 1, 3, "minecraft:sculk_catalyst")
    s.set(8, 1, 3, "minecraft:sculk")
    s.set(8, 2, 3, "minecraft:sculk_sensor")
    s.set(2, 1, 5, "minecraft:sculk")
    s.set(3, 2, 2, "minecraft:sculk_vein[down=true]")
    s.set(7, 2, 2, "minecraft:sculk_vein[down=true]")
    # Hanging soul lanterns & ossuary treasure chest in South alcove
    s.hanging_lantern(3, 5, 3, chain_len=1, lantern="minecraft:soul_lantern")
    s.hanging_lantern(7, 5, 3, chain_len=1, lantern="minecraft:soul_lantern")
    s.hanging_lantern(3, 5, 7, chain_len=1, lantern="minecraft:soul_lantern")
    s.hanging_lantern(7, 5, 7, chain_len=1, lantern="minecraft:soul_lantern")
    s.chest(cx, 1, 8, facing="north", loot_table="minecraft:chests/simple_dungeon")

    # Continuous climbable ladder down North-West corner of shaft (4, 2..36, 4) -> safe climb!
    for y in range(2, 37):
        s.set(4, y, 4, "minecraft:ladder[facing=south]")

    # -----------------------------------------------------------------------
    # B. ABOVE GROUND (y=36..47) — Ornate Pagoda Well matching concept art!
    # -----------------------------------------------------------------------
    # Grounded foundation collar at y=36 under steps & courtyard trim
    s.foundation_skirt(2, 2, 8, 8, y_ground=gy, depth=1, palette=FOUNDATION_PALETTE, taper=False)
    # Re-carve shaft core at y=36 so foundation_skirt doesn't block shaft
    s.carve(4, 36, 4, 6, 36, 6)
    s.set(4, 36, 4, "minecraft:ladder[facing=south]")

    # Ground level y=37: stepped mossy stone-brick approach stairs on all 4 cardinal faces
    for u in (4, 5, 6):
        s.set(u, gy, 2, "minecraft:mossy_stone_brick_stairs[facing=south,half=bottom]")
        s.set(u, gy, 8, "minecraft:mossy_stone_brick_stairs[facing=north,half=bottom]")
        s.set(2, gy, u, "minecraft:mossy_stone_brick_stairs[facing=east,half=bottom]")
        s.set(8, gy, u, "minecraft:mossy_stone_brick_stairs[facing=west,half=bottom]")
        # Dark-oak flat wooden boardwalk trapdoor aprons around outer edges (matching concept art!)
        s.set(u, gy, 1, "minecraft:dark_oak_trapdoor[half=bottom,open=false]")
        s.set(u, gy, 9, "minecraft:dark_oak_trapdoor[half=bottom,open=false]")
        s.set(1, gy, u, "minecraft:dark_oak_trapdoor[half=bottom,open=false]")
        s.set(9, gy, u, "minecraft:dark_oak_trapdoor[half=bottom,open=false]")

    # Octagonal sculpted stone-brick curb base at y=37..38
    for x in range(3, 8):
        for z in range(3, 8):
            if 4 <= x <= 6 and 4 <= z <= 6:
                s.set(x, gy, z, "minecraft:air")
                s.set(x, gy + 1, z, "minecraft:air")
            else:
                s.set(x, gy, z, _pick_weighted(STONE_BRICK_WALL, 240, x, gy, z))
                s.set(x, gy + 1, z, _pick_weighted(STONE_BRICK_WALL, 241, x, gy + 1, z))

    # Carved chiseled corner plinths outside diagonal corners at y=37
    for kx, kz in ((2, 3), (3, 2), (7, 2), (8, 3), (2, 7), (3, 8), (7, 8), (8, 7)):
        s.set(kx, gy, kz, "minecraft:chiseled_stone_bricks")

    # 4 Carved Stone-Brick & Dark-Oak Pillars (corners (3,3), (7,3), (3,7), (7,7))
    for px, pz in ((3, 3), (7, 3), (3, 7), (7, 7)):
        s.set(px, gy + 1, pz, "minecraft:dark_oak_log[axis=y]")
        s.set(px, gy + 2, pz, "minecraft:stone_brick_wall")
        s.set(px, gy + 3, pz, "minecraft:stone_brick_wall")
        s.set(px, gy + 4, pz, "minecraft:dark_oak_log[axis=y]")
        # Bracket capitals under eaves
        dx = -1 if px == 3 else 1
        dz = -1 if pz == 3 else 1
        s.set(px + dx, gy + 4, pz, f"minecraft:dark_oak_stairs[facing={'east' if dx == -1 else 'west'},half=top]")
        s.set(px, gy + 4, pz + dz, f"minecraft:dark_oak_stairs[facing={'south' if dz == -1 else 'north'},half=top]")

    # Steep Pyramidal Dark-Oak & Deepslate-Tile Pagoda Roof (y=42..47)
    # Layer y=42 (9x9 eaves with upturned dark-oak corner tips!)
    for x in range(2, 9):
        for z in range(2, 9):
            is_corner = (x in (2, 8)) and (z in (2, 8))
            is_edge = (x in (2, 8)) or (z in (2, 8))
            if is_corner:
                s.set(x, 42, z, "minecraft:dark_oak_planks")
            elif is_edge:
                if z == 2:
                    s.set(x, 42, z, "minecraft:deepslate_tile_stairs[facing=south,half=bottom]")
                elif z == 8:
                    s.set(x, 42, z, "minecraft:deepslate_tile_stairs[facing=north,half=bottom]")
                elif x == 2:
                    s.set(x, 42, z, "minecraft:deepslate_tile_stairs[facing=east,half=bottom]")
                else:
                    s.set(x, 42, z, "minecraft:deepslate_tile_stairs[facing=west,half=bottom]")
            else:
                s.set(x, 42, z, "minecraft:air")
    # Upturned pagoda corner wings (1..9 diagonal tips!)
    for tx, tz in ((1, 1), (9, 1), (1, 9), (9, 9)):
        s.set(tx, 42, tz, "minecraft:dark_oak_slab[type=top]")
    for tx, tz, fdir in ((1, 2, "east"), (2, 1, "south"), (9, 2, "west"), (8, 1, "south"),
                         (1, 8, "east"), (2, 9, "north"), (9, 8, "west"), (8, 9, "north")):
        s.set(tx, 42, tz, f"minecraft:dark_oak_stairs[facing={fdir},half=top]")

    # Layer y=43 (7x7: deepslate-tile slopes + bold dark-oak diagonal hip ribs!)
    for x in range(2, 9):
        for z in range(2, 9):
            if 3 <= x <= 7 and 3 <= z <= 7:
                is_c = (x in (3, 7)) and (z in (3, 7))
                if is_c:
                    s.set(x, 43, z, "minecraft:dark_oak_planks")
                elif z == 3:
                    s.set(x, 43, z, "minecraft:deepslate_tile_stairs[facing=south,half=bottom]")
                elif z == 7:
                    s.set(x, 43, z, "minecraft:deepslate_tile_stairs[facing=north,half=bottom]")
                elif x == 3:
                    s.set(x, 43, z, "minecraft:deepslate_tile_stairs[facing=east,half=bottom]")
                elif x == 7:
                    s.set(x, 43, z, "minecraft:deepslate_tile_stairs[facing=west,half=bottom]")
                else:
                    s.set(x, 43, z, "minecraft:spruce_planks")
            elif (x in (2, 8)) and (z in (2, 8)):
                s.set(x, 43, z, "minecraft:dark_oak_slab[type=bottom]")

    # Layer y=44 (5x5: steep upper pagoda tier with dark-oak hips)
    for x in range(3, 8):
        for z in range(3, 8):
            if 4 <= x <= 6 and 4 <= z <= 6:
                is_c = (x in (4, 6)) and (z in (4, 6))
                if is_c:
                    s.set(x, 44, z, "minecraft:dark_oak_planks")
                elif z == 4:
                    s.set(x, 44, z, "minecraft:deepslate_tile_stairs[facing=south,half=bottom]")
                elif z == 6:
                    s.set(x, 44, z, "minecraft:deepslate_tile_stairs[facing=north,half=bottom]")
                elif x == 4:
                    s.set(x, 44, z, "minecraft:deepslate_tile_stairs[facing=east,half=bottom]")
                elif x == 6:
                    s.set(x, 44, z, "minecraft:deepslate_tile_stairs[facing=west,half=bottom]")
                else:
                    s.set(x, 44, z, "minecraft:dark_oak_planks")
            elif (x in (3, 7)) and (z in (3, 7)):
                s.set(x, 44, z, "minecraft:dark_oak_slab[type=bottom]")

    # Layer y=45 (3x3 dark-oak crown)
    s.set(cx, 45, cz, "minecraft:dark_oak_planks")
    s.set(cx, 45, cz - 1, "minecraft:dark_oak_stairs[facing=south,half=bottom]")
    s.set(cx, 45, cz + 1, "minecraft:dark_oak_stairs[facing=north,half=bottom]")
    s.set(cx - 1, 45, cz, "minecraft:dark_oak_stairs[facing=east,half=bottom]")
    s.set(cx + 1, 45, cz, "minecraft:dark_oak_stairs[facing=west,half=bottom]")
    for hx, hz in ((4, 4), (6, 4), (4, 6), (6, 6)):
        s.set(hx, 45, hz, "minecraft:dark_oak_slab[type=bottom]")

    # Spire Finial (y=46..47)
    s.set(cx, 46, cz, "minecraft:deepslate_brick_wall")
    s.set(cx, 47, cz, "minecraft:lightning_rod[facing=up]")

    # Center Iron Chain + Hanging Bucket (cauldron) descending into well + warm underside pagoda lantern!
    for y in range(40, 44):
        s.set(cx, y, cz, "minecraft:chain[axis=y]")
    s.set(cx, 39, cz, "minecraft:cauldron")
    for y in range(34, 39):
        s.set(cx, y, cz, "minecraft:chain[axis=y]")
    s.set(cx, 42, cz + 1, "minecraft:lantern[hanging=true]")

    # Wooden Signpost on West side (matching concept art!)
    s.set(0, gy, 7, "minecraft:spruce_fence")
    s.set(0, gy + 1, 7, "minecraft:spruce_fence")
    s.set(0, gy + 1, 6, "minecraft:spruce_wall_sign[facing=north]")
    s.set(0, gy + 2, 7, "minecraft:spruce_slab[type=bottom]")

    # Warm Hanging Lantern Post on East side (matching concept art!)
    s.set(10, gy, 7, "minecraft:stone_brick_wall")
    s.set(10, gy + 1, 7, "minecraft:dark_oak_fence")
    s.set(10, gy + 2, 7, "minecraft:dark_oak_fence")
    s.set(10, gy + 3, 7, "minecraft:dark_oak_fence")
    s.set(9, gy + 3, 7, "minecraft:dark_oak_fence")
    s.set(9, gy + 2, 7, "minecraft:lantern[hanging=true]")

    # Anchors
    s.anchor("well_top", cx, gy + 2, cz)
    s.anchor("well_bottom", cx, 2, cz)
    s.anchor("entrance", cx, gy + 1, 9, facing="north")

    return s, {"ground_y": gy}


def _assert_room_headroom(
    s: VoxelStructure,
    room_name: str,
    x0: int,
    x1: int,
    z0: int,
    z1: int,
    floor_y: int,
    min_clear: int = 4,
) -> Tuple[int, int, int]:
    """
    Programmatically verify that EVERY walkable floor tile in [x0..x1, z0..z1]
    at `floor_y` has at least `min_clear` contiguous `minecraft:air` blocks
    directly above it (for carpet tiles, at least `min_clear` air above carpet
    AND at least `min_clear - 1` above y+1, or strictly y+1..y+min_clear on bare floor).
    Returns (walkable_tiles, min_headroom_found, max_headroom_found).
    """
    walkable = 0
    min_found = 999
    max_found = 0
    failures: List[str] = []

    for x in range(x0, x1 + 1):
        for z in range(z0, z1 + 1):
            fl = s.get(x, floor_y, z)
            if fl is None or fl[0] == "minecraft:air":
                continue
            b1 = s.get(x, floor_y + 1, z)
            if b1 is None:
                continue
            is_air_1 = b1[0] == "minecraft:air"
            is_carpet_1 = b1[0].endswith("_carpet")
            if not (is_air_1 or is_carpet_1):
                continue

            walkable += 1
            start_y = floor_y + 2 if is_carpet_1 else floor_y + 1
            clear = 0
            y = start_y
            while y < s.sy:
                cur = s.get(x, y, z)
                if cur is not None and cur[0] == "minecraft:air":
                    clear += 1
                    y += 1
                else:
                    break

            min_found = min(min_found, clear)
            max_found = max(max_found, clear)
            if clear < min_clear:
                blk_hit = s.get(x, start_y + clear, z)
                failures.append(
                    f"({x},{floor_y},{z}) only {clear} air blocks (need >={min_clear}, hit {blk_hit} at y={start_y + clear})"
                )

    if walkable == 0:
        raise AssertionError(f"[{s.name}/{room_name}] Found 0 walkable floor tiles at y={floor_y}!")
    if failures:
        sample = "; ".join(failures[:6])
        raise AssertionError(
            f"[{s.name}/{room_name}] Headroom check FAILED ({len(failures)} tiles < {min_clear}): {sample}"
        )
    return walkable, min_found, max_found


def _assert_solid_wall(
    s: VoxelStructure,
    label: str,
    coords: Sequence[Tuple[int, int, int]],
    allowed_open: set[Tuple[int, int, int]],
) -> None:
    """Assert zero unintentional air/void gaps in an exterior masonry wall."""
    holes: List[Tuple[int, int, int]] = []
    for (x, y, z) in coords:
        if (x, y, z) in allowed_open:
            continue
        blk = s.get(x, y, z)
        if blk is None or blk[0] == "minecraft:air":
            holes.append((x, y, z))
    if holes:
        raise AssertionError(
            f"[{s.name}/{label}] Unintended exterior wall gap(s) found ({len(holes)}): {holes[:8]}"
        )


# ===========================================================================
# 3. ROSA'S BAKERY (19 x 22 x 19, ground_y = 3)
# ===========================================================================
def build_rosa_bakery() -> Tuple[VoxelStructure, Dict]:
    """
    10-Year Master Builder medieval half-timbered bakery:
      - Ground floor at y=4 (raised stone threshold from cobble courtyard y=3)
      - Minimum 4 FULL blocks clear interior headroom under mezzanine (y=5..8),
        opening into a soaring 2-story central atrium rising to vaulted roof rafters (y=5..17)!
      - Open timber mezzanine loft at y=9 with >= 5 full blocks headroom (y=10..14..17)
      - Brick baking ovens + smoking chimney, dark-oak L-shaped serving counter,
        cozy dining table, Sereth hearth altar, framed glowing windows, striped awning, dormer.
    """
    s = VoxelStructure(19, 22, 19, seed=303, name="rosa_bakery")
    gy = 3

    # 1. Grounded foundation skirt under main house, right entry wing & front cobble courtyard
    s.foundation_skirt(2, 2, 16, 16, y_ground=gy, depth=3, palette=FOUNDATION_PALETTE)
    s.weathered_fill(2, gy, 12, 16, gy, 17, COURTYARD_COBBLE, seed=305)

    # 2. Raised Stone Plinth (y=3..4) & Warm Spruce Ground Floor (y=4)
    # Main bakery footprint: x=3..15, z=3..12 (interior x=4..14, z=4..11)
    # Right projecting front entry wing: x=11..16, z=11..15 (interior x=12..15, z=12..14)
    s.weathered_fill(3, gy, 3, 15, gy + 1, 12, STONE_BASE_WALL, seed=310)
    s.weathered_fill(11, gy, 11, 16, gy + 1, 15, STONE_BASE_WALL, seed=311)
    # Warm spruce interior floor at y=4
    s.fill(4, 4, 4, 14, 4, 11, "minecraft:spruce_planks")
    s.fill(12, 4, 11, 15, 4, 14, "minecraft:spruce_planks")
    # Polished stone border around oven hearth & entry threshold
    s.fill(8, 4, 4, 12, 4, 5, "minecraft:polished_andesite")
    s.fill(12, 4, 13, 14, 4, 14, "minecraft:polished_andesite")

    # Carve full lofty interior air volume (y=5..13) in main hall + right entry wing
    s.carve(4, 5, 4, 14, 13, 11)
    s.carve(12, 5, 11, 15, 13, 14)

    # 3. Solid Two-Story Exterior Walls (NO hollow_box wall-wipe bug!)
    # Lower story stone masonry (y=5..8), horizontal dark-oak sill beam (y=9),
    # upper half-timbered creamy plaster story (y=10..13)
    def _set_wall_col(x: int, z: int, is_post: bool = False) -> None:
        s.set(x, 4, z, "minecraft:chiseled_stone_bricks" if is_post else _pick_weighted(STONE_BASE_WALL, 312, x, 4, z))
        for y in range(5, 9):
            if is_post:
                s.set(x, y, z, "minecraft:dark_oak_log[axis=y]")
            else:
                s.set(x, y, z, _pick_weighted(STONE_BASE_WALL, 313, x, y, z))
        # Upper plaster story y=10..13
        for y in range(10, 14):
            if is_post:
                s.set(x, y, z, "minecraft:dark_oak_log[axis=y]")
            else:
                s.set(x, y, z, _pick_weighted(BAKERY_PLASTER, 314, x, y, z))

    # Main hall perimeter: North z=3 (x=3..15), South z=12 (x=3..11), West x=3 (z=3..12), East x=15 (z=3..11)
    for x in range(3, 16):
        _set_wall_col(x, 3, is_post=(x in (3, 9, 15)))
    for x in range(3, 12):
        _set_wall_col(x, 12, is_post=(x in (3, 7, 11)))
    for z in range(4, 12):
        _set_wall_col(3, z, is_post=(z in (7,)))
        _set_wall_col(15, z, is_post=(z in (7,)))

    # Right projecting entry wing perimeter: West x=11 (z=12..15), South z=15 (x=11..16), East x=16 (z=11..15), North stub z=11 (x=15..16)
    for z in range(12, 16):
        _set_wall_col(11, z, is_post=(z in (12, 15)))
    for x in range(12, 17):
        _set_wall_col(x, 15, is_post=(x in (11, 16)))
    for z in range(11, 16):
        _set_wall_col(16, z, is_post=(z in (11, 15)))
    # Ensure seamless open interior archway between main hall & right wing (x=12..14, z=11..12, y=5..13)
    s.carve(12, 5, 11, 14, 13, 12)
    # Remove old main-east corner wall inside wing at x=15, z=11 (keep outer post at x=16, z=11)
    s.carve(15, 5, 11, 15, 13, 11)
    s.set(15, 4, 11, "minecraft:spruce_planks")

    # Horizontal dark-oak timber sill & wall-plate beams at y=9 and y=13
    for y_beam in (9, 13):
        for x in range(3, 16):
            s.set(x, y_beam, 3, "minecraft:dark_oak_log[axis=x]")
        for x in range(3, 12):
            s.set(x, y_beam, 12, "minecraft:dark_oak_log[axis=x]")
        for x in range(11, 17):
            s.set(x, y_beam, 15, "minecraft:dark_oak_log[axis=x]")
        for z in range(3, 13):
            s.set(3, y_beam, z, "minecraft:dark_oak_log[axis=z]")
        for z in range(3, 12):
            s.set(15, y_beam, z, "minecraft:dark_oak_log[axis=z]")
        for z in range(11, 16):
            s.set(16, y_beam, z, "minecraft:dark_oak_log[axis=z]")
        for z in range(12, 16):
            s.set(11, y_beam, z, "minecraft:dark_oak_log[axis=z]")
    # Exposed timber arch tie beam across opening into right wing at y=9 (above 4-block ground headroom!)
    for x in range(12, 16):
        s.set(x, 9, 11, "minecraft:dark_oak_log[axis=x]")

    # 4. Steep Overhanging Pitched Spruce & Dark-Oak Roof (Main Roof axis='x', y_base=14)
    # Spans x=3..15, z=3..12 with overhang=1 -> z=2..13, ridge at z=7..8, y=19!
    s.pitched_roof(
        3, 3, 15, 12, y_base=14,
        axis="x",
        stair_block="minecraft:spruce_stairs",
        slab_block="minecraft:spruce_slab",
        full_block="minecraft:spruce_planks",
        ridge_block="minecraft:dark_oak_slab[type=bottom]",
        gable_blocks=BAKERY_PLASTER,
        trim_stair="minecraft:dark_oak_stairs",
        overhang=1,
        steep=False,
        add_soffit=True,
        carve_attic=True,
    )
    # Dark-oak vertical king-posts & tie-beams inside East/West gables
    for gx in (3, 15):
        for y in range(14, 19):
            s.set(gx, y, 7, "minecraft:dark_oak_log[axis=y]")
            s.set(gx, y, 8, "minecraft:dark_oak_log[axis=y]")
        for z in range(5, 11):
            s.set(gx, 14, z, "minecraft:dark_oak_log[axis=z]")
    # Upturned storybook gable ridge horns at x=2 and x=16
    for gz in (7, 8):
        s.set(2, 19, gz, "minecraft:dark_oak_stairs[facing=east,half=bottom]")
        s.set(2, 20, gz, "minecraft:spruce_slab[type=bottom]")
        s.set(16, 19, gz, "minecraft:dark_oak_stairs[facing=west,half=bottom]")
        s.set(16, 20, gz, "minecraft:spruce_slab[type=bottom]")

    # 5. Projecting Front Right Cross-Gable Roof (x=11..16, z=10..15, axis='z', y_base=14)
    s.pitched_roof(
        11, 10, 16, 15, y_base=14,
        axis="z",
        stair_block="minecraft:spruce_stairs",
        slab_block="minecraft:spruce_slab",
        full_block="minecraft:spruce_planks",
        ridge_block="minecraft:dark_oak_slab[type=bottom]",
        gable_blocks=BAKERY_PLASTER,
        trim_stair="minecraft:dark_oak_stairs",
        overhang=1,
        steep=False,
        add_soffit=True,
        carve_attic=True,
    )
    # Keep internal valley between main hall and right-wing attic open & clean
    s.carve(12, 10, 10, 14, 15, 12)
    s.set(13, 17, 16, "minecraft:dark_oak_stairs[facing=north,half=bottom]")
    s.set(14, 17, 16, "minecraft:dark_oak_stairs[facing=north,half=bottom]")
    # Clean plaster gable over wing front at z=15
    for x in (13, 14):
        s.set(x, 14, 15, "minecraft:dark_oak_log[axis=y]")
        s.set(x, 15, 15, "minecraft:yellow_stained_glass_pane[east=true,west=true]")

    # 6. Storybook Pitched Roof Dormer Window on front roof slope (x=5..8, z=10..13, y=15..19)
    for y in (15, 16):
        s.set(5, y, 12, "minecraft:dark_oak_planks")
        s.set(8, y, 12, "minecraft:dark_oak_planks")
    s.set(6, 15, 12, "minecraft:spruce_slab[type=top]")
    s.set(7, 15, 12, "minecraft:spruce_slab[type=top]")
    s.set(6, 16, 12, "minecraft:yellow_stained_glass_pane[east=true,west=true]")
    s.set(7, 16, 12, "minecraft:yellow_stained_glass_pane[east=true,west=true]")
    # Carve behind dormer so natural light pours down into the open bakery atrium!
    s.carve(6, 15, 10, 7, 16, 11)
    # Dormer pitched roof
    for dz in (10, 11, 12, 13):
        s.set(5, 17, dz, "minecraft:dark_oak_stairs[facing=east,half=bottom]")
        s.set(8, 17, dz, "minecraft:dark_oak_stairs[facing=west,half=bottom]")
        s.set(6, 17, dz, "minecraft:spruce_planks" if dz < 13 else "minecraft:dark_oak_stairs[facing=east,half=bottom]")
        s.set(7, 17, dz, "minecraft:spruce_planks" if dz < 13 else "minecraft:dark_oak_stairs[facing=west,half=bottom]")
        s.set(6, 18, dz, "minecraft:dark_oak_slab[type=bottom]")
        s.set(7, 18, dz, "minecraft:dark_oak_slab[type=bottom]")

    # 7. Tall Weathered Brick Baking Chimney along North Wall (x=9..11, z=4, rising to y=21!)
    # Wide brick hearth hood (y=5..8)
    for y in range(5, 9):
        for x in (9, 10, 11):
            s.set(x, y, 4, _pick_weighted(CHIMNEY_BRICK, 321, x, y, 4))
    # Tapered flue rising cleanly through mezzanine back wall & roof (x=10, z=4, y=9..20)
    s.set(9, 9, 4, "minecraft:brick_stairs[facing=east,half=bottom]")
    s.set(11, 9, 4, "minecraft:brick_stairs[facing=west,half=bottom]")
    for y in range(9, 21):
        s.set(10, y, 4, _pick_weighted(CHIMNEY_BRICK, 325, 10, y, 4))
        if y <= 16:
            s.set(10, y, 3, _pick_weighted(CHIMNEY_BRICK, 326, 10, y, 3))
    # Lit smoking campfire crown at y=21!
    s.set(10, 21, 4, "minecraft:campfire[facing=south,lit=true,signal_fire=true]")
    s.set(9, 21, 4, "minecraft:spruce_trapdoor[facing=west,open=true]")
    s.set(11, 21, 4, "minecraft:spruce_trapdoor[facing=east,open=true]")
    s.set(10, 21, 3, "minecraft:spruce_trapdoor[facing=north,open=true]")
    s.set(10, 21, 5, "minecraft:spruce_trapdoor[facing=south,open=true]")
    # Brick baking ovens built into the hearth base (y=5..6) — keep z=5 walkable floor 100% clear!
    s.set(9, 5, 4, "minecraft:smoker[facing=south,lit=true]")
    s.set(10, 5, 4, "minecraft:furnace[facing=south,lit=true]")
    s.set(11, 5, 4, "minecraft:smoker[facing=south,lit=true]")
    s.set(10, 6, 4, "minecraft:campfire[facing=south,lit=true]")
    s.set(10, 6, 3, "minecraft:bricks")
    s.set(9, 7, 4, "minecraft:brick_stairs[facing=east,half=top]")
    s.set(10, 7, 4, "minecraft:iron_bars[east=true,west=true]")
    s.set(11, 7, 4, "minecraft:brick_stairs[facing=west,half=top]")

    # 8. Open Timber Mezzanine Loft (y=9) + Exposed Vaulted Roof Rafters!
    # Mezzanine deck spans North half (x=4..13, z=4..7) + Right Wing Nook (x=12..15, z=12..14),
    # leaving a grand OPEN CENTRAL ATRIUM (x=4..13, z=8..11) soaring from y=5 up to y=18!
    for x in range(4, 14):
        for z in range(4, 8):
            if x == 10 and z == 4:
                continue  # chimney flue
            s.set(x, 9, z, "minecraft:spruce_planks")
    # Dark-oak fascia ceiling beam along mezzanine overhang edge (z=7)
    for x in range(4, 14):
        s.set(x, 9, 7, "minecraft:dark_oak_log[axis=x]")
        # Balcony balustrade railing (leave stairwell entry clear at x=13)
        if x < 13:
            s.set(x, 10, 7, "minecraft:dark_oak_fence")
    # Ceiling cross-beams spanning the right wing at y=9 -> loft reading nook!
    for x in range(12, 16):
        for z in range(12, 15):
            s.set(x, 9, z, "minecraft:spruce_planks")
    # Connecting catwalk along East wall (x=14, z=7..12) at y=9? Wait: staircase runs along x=14!
    # Let's run the clean dark-oak staircase along the East wall (x=14, z=11 -> z=7, y=5..9):
    # z=11: y=5, z=10: y=6, z=9: y=7, z=8: y=8, landing at (14, 9, 7) -> steps onto mezzanine (13, 9, 7)!
    s.set(14, 9, 7, "minecraft:spruce_planks")
    s.set(14, 9, 6, "minecraft:spruce_planks")
    s.set(14, 9, 5, "minecraft:spruce_planks")
    s.set(14, 9, 4, "minecraft:spruce_planks")
    # Bridge along x=13..14 from mezzanine to right-wing nook? Keep right-wing open atrium for huge spacious entry!
    # Wait: carving right wing open (no y=9 deck in right wing, only exposed dark-oak tie beams at y=9 along z=11)
    # makes walking through the front door feel IMMEDIATELY airy and breathtaking (10 blocks up to the cross-gable!).
    s.carve(12, 9, 12, 15, 14, 14)
    # Exposed vaulted dark-oak timber rafters across the soaring central atrium (x=6, 10, 12 at y=14..17)
    for rx in (6, 10):
        s.set(rx, 14, 4, "minecraft:dark_oak_stairs[facing=north,half=top]")
        s.set(rx, 14, 11, "minecraft:dark_oak_stairs[facing=south,half=top]")
        s.set(rx, 15, 5, "minecraft:dark_oak_stairs[facing=north,half=top]")
        s.set(rx, 15, 10, "minecraft:dark_oak_stairs[facing=south,half=top]")
        for z in range(6, 10):
            s.set(rx, 16, z, "minecraft:dark_oak_slab[type=top]")

    # Staircase climbing East wall (x=14, z=11 -> 8, facing north, stepping y=5..8 onto landing y=9 at z=7!)
    stair_steps = [(14, 5, 11), (14, 6, 10), (14, 7, 9), (14, 8, 8)]
    for sx, sy, sz in stair_steps:
        s.set(sx, sy, sz, "minecraft:dark_oak_stairs[facing=north,half=bottom]")
        # Solid timber stringer support underneath
        for uy in range(5, sy):
            s.set(sx, uy, sz, "minecraft:spruce_planks")
        # Carve generous headroom above each stair step
        s.carve(sx, sy + 1, sz, sx, min(13, sy + 4), sz)
    # Handrail along stair opening at mezzanine landing
    s.set(13, 10, 8, "minecraft:dark_oak_fence")
    s.set(13, 9, 8, "minecraft:dark_oak_slab[type=top]")

    # 9. Framed Glowing Windows with Solid Sills, Shutters & Flower Boxes (ZERO wall holes!)
    # Ground floor front window under awning (x=5..8, z=12, y=6..7) — solid stone wall y=4..5 below!
    for wx in (5, 6, 8):
        s.set(wx, 6, 12, "minecraft:yellow_stained_glass_pane[east=true,west=true]")
        s.set(wx, 7, 12, "minecraft:white_stained_glass_pane[east=true,west=true]")
    # Upper front plaster window (x=5..6 & 8..9, z=12, y=11..12) — solid plaster y=10 below!
    for wx in (5, 6, 8, 9):
        s.set(wx, 11, 12, "minecraft:yellow_stained_glass_pane[east=true,west=true]")
        s.set(wx, 12, 12, "minecraft:white_stained_glass_pane[east=true,west=true]")
    s.set(4, 11, 13, "minecraft:spruce_trapdoor[facing=south,open=true]")
    s.set(4, 12, 13, "minecraft:spruce_trapdoor[facing=south,open=true]")
    s.set(10, 11, 13, "minecraft:spruce_trapdoor[facing=south,open=true]")
    s.set(10, 12, 13, "minecraft:spruce_trapdoor[facing=south,open=true]")

    # Right wing front upper window + flower box (x=13..14, z=15, y=11..12)
    for wx in (13, 14):
        s.set(wx, 11, 15, "minecraft:yellow_stained_glass_pane[east=true,west=true]")
        s.set(wx, 12, 15, "minecraft:white_stained_glass_pane[east=true,west=true]")
        s.set(wx, 10, 16, "minecraft:spruce_trapdoor[facing=south,half=top,open=false]")
    s.set(12, 11, 16, "minecraft:spruce_trapdoor[facing=south,open=true]")
    s.set(15, 11, 16, "minecraft:spruce_trapdoor[facing=south,open=true]")
    # Right wing ground-floor side window (x=16, z=13, y=6..7)
    s.set(16, 6, 13, "minecraft:yellow_stained_glass_pane[north=true,south=true]")
    s.set(16, 7, 13, "minecraft:white_stained_glass_pane[north=true,south=true]")

    # West wall ground & upper windows + flower boxes (x=3, z=5..6 & 8..9)
    for wz in (5, 6, 8, 9):
        s.set(3, 6, wz, "minecraft:yellow_stained_glass_pane[north=true,south=true]")
        s.set(3, 7, wz, "minecraft:white_stained_glass_pane[north=true,south=true]")
        s.set(3, 11, wz, "minecraft:yellow_stained_glass_pane[north=true,south=true]")
        s.set(3, 12, wz, "minecraft:white_stained_glass_pane[north=true,south=true]")
    for wz in (5, 6):
        s.set(2, 10, wz, "minecraft:composter")
        s.set(2, 11, wz, "minecraft:poppy" if wz == 5 else "minecraft:dandelion")
    s.set(2, gy, 5, "minecraft:moss_block")
    s.set(2, gy + 1, 5, "minecraft:sweet_berry_bush[age=3]")
    s.set(2, gy, 9, "minecraft:moss_block")
    s.set(2, gy + 1, 9, "minecraft:poppy")

    # East & North framed windows (solid stone y=4..5 below, solid plaster y=10 below!)
    for wz in (5, 6, 8, 9):
        s.set(15, 11, wz, "minecraft:glass_pane[north=true,south=true]")
        s.set(15, 12, wz, "minecraft:glass_pane[north=true,south=true]")
    for wx in (5, 6, 12, 13):
        s.set(wx, 6, 3, "minecraft:glass_pane[east=true,west=true]")
        s.set(wx, 7, 3, "minecraft:glass_pane[east=true,west=true]")
        s.set(wx, 11, 3, "minecraft:glass_pane[east=true,west=true]")
        s.set(wx, 12, 3, "minecraft:glass_pane[east=true,west=true]")

    # 10. Iconic Red-and-White Striped Awning + Outdoor Display Counter (x=3..10, z=13..15)
    for idx, ax in enumerate(range(3, 11)):
        wool = "minecraft:red_wool" if (idx % 2 == 0) else "minecraft:white_wool"
        s.set(ax, 8, 13, wool)
        s.set(ax, 7, 14, wool)
        s.set(ax, 7, 15, "minecraft:spruce_trapdoor[facing=south,half=top,open=false]")
    for px in (3, 10):
        for py in (4, 5, 6):
            s.set(px, py, 14, "minecraft:spruce_fence")
    # Outdoor bread/cake/barrel counter under awning
    s.set(4, 4, 13, "minecraft:barrel[facing=up]")
    s.set(9, 4, 13, "minecraft:barrel[facing=up]")
    for x in (5, 6, 7, 8):
        s.set(x, 4, 13, "minecraft:spruce_slab[type=top]")
    s.set(5, 5, 13, "minecraft:cake")
    s.set(7, 5, 13, "minecraft:flower_pot")
    s.set(8, 5, 13, "minecraft:lantern[hanging=false]")

    # Front Entrance Doorway in Right Wing (x=13, z=15, y=5..6) + Stone Entry Steps!
    s.carve(13, 5, 15, 13, 6, 16)
    s.door(13, 5, 15, "minecraft:spruce_door", facing="south", hinge="left")
    s.set(13, 7, 15, "minecraft:stone_brick_stairs[facing=north,half=top]")
    # Clean wide stone steps from courtyard y=3 up to floor y=4
    for sx in (12, 13, 14):
        s.set(sx, 4, 16, "minecraft:stone_brick_stairs[facing=north,half=bottom]")
    s.set(15, 4, 16, "minecraft:flower_pot")

    # Warm street lantern posts flanking bakery courtyard
    for lx, arm_x in ((2, 3), (16, 15)):
        s.set(lx, 4, 16, "minecraft:cobblestone_wall")
        s.set(lx, 5, 16, "minecraft:spruce_fence")
        s.set(lx, 6, 16, "minecraft:spruce_fence")
        s.set(lx, 7, 16, "minecraft:spruce_fence")
        s.set(arm_x, 7, 16, "minecraft:spruce_fence")
        s.set(arm_x, 6, 16, "minecraft:lantern[hanging=true]")

    # 11. Rich Cozy Bakery Interior Furnishings!
    # Dark-oak L-shaped serving counter (x=4..8, z=10 and x=8, z=8..9) — floor y=4, counter y=5
    for x in (4, 5, 6, 7, 8):
        s.set(x, 5, 10, "minecraft:dark_oak_stairs[facing=south,half=top]")
    for z in (8, 9):
        s.set(8, 5, z, "minecraft:dark_oak_stairs[facing=east,half=top]")
    s.set(4, 5, 11, "minecraft:barrel[facing=up]")
    s.set(5, 5, 11, "minecraft:crafting_table")
    s.set(6, 5, 11, "minecraft:barrel[facing=north]")
    s.set(5, 6, 10, "minecraft:cake")
    s.set(7, 6, 10, "minecraft:flower_pot")
    s.set(8, 6, 8, "minecraft:lantern[hanging=false]")
    # Hanging lantern at y=8 over non-walkable counter!
    s.set(6, 8, 10, "minecraft:lantern[hanging=true]")
    s.set(6, 9, 10, "minecraft:chain[axis=y]")
    s.set(6, 10, 10, "minecraft:dark_oak_fence")
    # Actually hang counter lantern from the mezzanine fascia / timber beam cleanly at (6, 8, 10) from a wall bracket or atrium chandelier!
    # Clean hanging lanterns at y=8 over counter & hearth (non-walkable columns), plus atrium chandelier at y=11!
    s.set(6, 9, 10, "minecraft:air")
    s.set(6, 10, 10, "minecraft:air")
    s.set(6, 8, 10, "minecraft:air")
    s.hanging_lantern(6, 15, 9, chain_len=4, lantern="minecraft:lantern")   # Atrium chandelier hanging down to y=11 (6 blocks clear below!)
    s.hanging_lantern(10, 15, 9, chain_len=4, lantern="minecraft:lantern")  # Second atrium chandelier at y=11
    s.hanging_lantern(13, 14, 13, chain_len=3, lantern="minecraft:lantern") # Right entry wing lantern at y=11
    # Hanging lanterns at y=8 directly beneath mezzanine beams OVER furniture (counter / table / oven!)
    s.set(8, 8, 8, "minecraft:lantern[hanging=true]")   # over counter corner (non-walkable)
    s.set(6, 8, 6, "minecraft:lantern[hanging=true]")   # over dining table (non-walkable)
    s.set(10, 8, 5, "minecraft:lantern[hanging=true]")  # over hearth apron? Keep hearth walkable -> put at (9,8,4) no, put over (11,8,4) or wall lantern at (4,7,7)!
    s.set(10, 8, 5, "minecraft:air")
    s.set(8, 8, 8, "minecraft:air")
    # Put mezzanine underside beam at z=7 -> hang warm lantern at y=8 OVER dining table (6, 8, 6) and over Sereth altar (4, 8, 4)!
    s.set(6, 8, 6, "minecraft:lantern[hanging=true]")
    s.set(4, 8, 4, "minecraft:lantern[hanging=true]")

    # Cozy dining table w/ flower pot & oak stair chairs under mezzanine (x=5..7, z=6)
    s.set(6, 5, 6, "minecraft:dark_oak_fence")
    s.set(6, 6, 6, "minecraft:spruce_pressure_plate")
    s.set(5, 5, 6, "minecraft:oak_stairs[facing=east,half=bottom]")
    s.set(7, 5, 6, "minecraft:oak_stairs[facing=west,half=bottom]")
    # Warm wool dining & bakery carpets (standing on carpet still has y=6..8 -> wait: let's keep carpet in atrium z=8..9 where ceiling is y=16 so carpet tiles have 9+ clear air blocks!)
    for cx in (9, 10, 11):
        for cz in (8, 9, 10):
            s.set(cx, 5, cz, "minecraft:red_carpet" if (cx + cz) % 2 == 0 else "minecraft:white_carpet")

    # shrine_sereth Hearth Altar (NW corner: gilded_blackstone + bell adjacent -> triggers Sereth!)
    s.set(4, 5, 4, "minecraft:gilded_blackstone")
    s.set(5, 5, 4, "minecraft:bell[attachment=floor,facing=south]")
    s.set(4, 6, 4, "minecraft:red_candle[candles=3,lit=true]")
    s.set(5, 5, 5, "minecraft:flower_pot")

    # Upstairs Open Timber Mezzanine Loft Furnishings (floor y=9, clear headroom y=10..14..17 = 5..8 blocks!)
    s.bed(5, 10, 5, "minecraft:red_bed", facing="west")
    s.set(4, 10, 4, "minecraft:bookshelf")
    s.set(4, 11, 4, "minecraft:bookshelf")
    s.set(5, 10, 4, "minecraft:bookshelf")
    s.set(5, 11, 4, "minecraft:bookshelf")
    s.set(4, 12, 4, "minecraft:lantern[hanging=false]")
    s.chest(4, 10, 6, facing="east", loot_table="minecraft:chests/village/village_plains_house")
    s.set(7, 10, 5, "minecraft:red_carpet")
    s.set(8, 10, 5, "minecraft:white_carpet")
    s.set(7, 10, 6, "minecraft:white_carpet")
    s.set(8, 10, 6, "minecraft:red_carpet")
    s.set(12, 10, 4, "minecraft:barrel[facing=up]")
    s.set(12, 11, 4, "minecraft:flower_pot")
    s.set(13, 10, 4, "minecraft:lectern[facing=south,has_book=true]")

    # Exact Manifest Anchors (preserving exact keys!)
    s.anchor("rosa", 6, 5, 9, facing="south")
    s.anchor("shrine_sereth", 4, 5, 4)
    s.anchor("entrance", 13, 4, 17, facing="north")

    # MANDATORY PROGRAMMATIC SELF-CHECK: >= 4 full blocks clear headroom in EVERY room!
    g_cnt, g_min, g_max = _assert_room_headroom(s, "ground_main", 4, 13, 4, 11, floor_y=4, min_clear=4)
    w_cnt, w_min, w_max = _assert_room_headroom(s, "ground_wing", 12, 15, 12, 14, floor_y=4, min_clear=4)
    m_cnt, m_min, m_max = _assert_room_headroom(s, "mezzanine_loft", 4, 13, 4, 6, floor_y=9, min_clear=4)

    return s, {
        "ground_y": gy,
        "verified_headroom": {
            "ground_main": {"tiles": g_cnt, "min": g_min, "max": g_max},
            "ground_wing": {"tiles": w_cnt, "min": w_min, "max": w_max},
            "mezzanine_loft": {"tiles": m_cnt, "min": m_min, "max": m_max},
        },
    }


# ===========================================================================
# 4. WREN'S CLOCKWORK WORKSHOP (21 x 22 x 19, ground_y = 3)
# ===========================================================================
def build_wren_workshop() -> Tuple[VoxelStructure, Dict]:
    """
    10-Year Master Builder industrial clockwork forge hall:
      - Solid layered deepslate/stone-brick walls (ZERO missing wall gaps!)
      - Minimum 5 FULL blocks clear interior headroom (7 blocks at eaves -> 12 blocks under ridge!)
      - Exposed dark-oak & copper vaulted roof trusses, overhead copper pipes/chains
      - Recessed framed industrial windows with proper stone sills & iron bars
      - Dramatic 7-wide 3D wooden-and-copper exterior gear wheel + oxidized-copper patina roof!
    """
    s = VoxelStructure(21, 22, 19, seed=404, name="wren_workshop")
    gy = 3

    # 1. Grounded foundation skirt under hall & outdoor forge yard
    s.foundation_skirt(2, 2, 18, 16, y_ground=gy, depth=3, palette=FOUNDATION_PALETTE)
    s.weathered_fill(2, gy, 11, 18, gy, 17, COURTYARD_COBBLE, seed=409)

    # 2. Solid Tall Industrial Forge Hall (x=3..15, z=2..11, floor y=3, solid walls y=4..11)
    # Floor at y=3 (polished & cobbled deepslate)
    s.weathered_fill(
        3, gy, 2, 15, gy, 11,
        [
            ("minecraft:polished_deepslate", 0.50),
            ("minecraft:cobbled_deepslate", 0.30),
            ("minecraft:stone_bricks", 0.20),
        ],
        seed=411,
    )
    # Carve full lofty interior air volume (y=4..11) — NO low ceiling!
    s.carve(4, 4, 3, 14, 11, 10)

    # Build 100% SOLID perimeter walls explicitly (y=4..11):
    #   y=4..6: heavy STONE_BASE_WALL / DEEPSLATE_MASONRY lower plinth
    #   y=7:    carved polished_deepslate stringcourse belt
    #   y=8..10: weathered WORKSHOP_UPPER_WALL
    #   y=11:   heavy dark-oak horizontal wall plate beam
    #   corners & mid-bays (x=3, 9, 15; z=2, 11): vertical dark-oak framing columns
    for x in range(3, 16):
        for z in range(2, 12):
            on_x = x in (3, 15)
            on_z = z in (2, 11)
            if not (on_x or on_z):
                continue
            is_post = (x in (3, 9, 15) and on_z) or (z in (2, 6, 11) and on_x)
            for y in range(4, 12):
                if is_post:
                    s.set(x, y, z, "minecraft:dark_oak_log[axis=y]")
                elif y == 11:
                    s.set(x, y, z, "minecraft:dark_oak_log[axis=x]" if on_z else "minecraft:dark_oak_log[axis=z]")
                elif y == 7:
                    s.set(x, y, z, "minecraft:polished_deepslate")
                elif y <= 6:
                    s.set(x, y, z, _pick_weighted(DEEPSLATE_MASONRY, 415, x, y, z))
                else:
                    s.set(x, y, z, _pick_weighted(WORKSHOP_UPPER_WALL, 416, x, y, z))

    # 3. Recessed Framed Industrial Windows with Proper Stone Sills (ZERO wall gaps under windows!)
    # Front wall (z=11): window at x=10..11, y=6..8 — solid deepslate wall at y=4, solid sill block at y=5!
    for wx in (10, 11):
        s.set(wx, 4, 11, "minecraft:deepslate_bricks")
        s.set(wx, 5, 11, "minecraft:polished_deepslate")  # FULL solid stone sill block!
        s.set(wx, 6, 11, "minecraft:glass_pane[east=true,west=true]")
        s.set(wx, 7, 11, "minecraft:glass_pane[east=true,west=true]")
        s.set(wx, 8, 11, "minecraft:iron_bars[east=true,west=true]")
        s.set(wx, 9, 11, "minecraft:polished_deepslate")  # solid stone lintel!
        # Exterior projecting sill ledge (z=12)
        s.set(wx, 5, 12, "minecraft:deepslate_brick_stairs[facing=north,half=top]")
        s.set(wx, 9, 12, "minecraft:deepslate_brick_stairs[facing=north,half=bottom]")

    # Secondary upper clerestory iron-bar vent on front wall left of post (x=7..8, z=11, y=8..9)
    for wx in (7, 8):
        s.set(wx, 7, 11, "minecraft:polished_deepslate")
        s.set(wx, 8, 11, "minecraft:glass_pane[east=true,west=true]")
        s.set(wx, 9, 11, "minecraft:iron_bars[east=true,west=true]")

    # Back wall (z=2): twin tall industrial factory windows (x=5..7 & x=11..13, y=6..8, solid sill y=5)
    for wx in (5, 6, 7, 11, 12, 13):
        s.set(wx, 5, 2, "minecraft:polished_deepslate")
        s.set(wx, 6, 2, "minecraft:glass_pane[east=true,west=true]")
        s.set(wx, 7, 2, "minecraft:glass_pane[east=true,west=true]")
        s.set(wx, 8, 2, "minecraft:iron_bars[east=true,west=true]")
        s.set(wx, 9, 2, "minecraft:polished_deepslate")

    # West wall (x=3): framed industrial windows (z=4..5 & z=8..9, y=6..8, solid sill y=5)
    for wz in (4, 5, 8, 9):
        s.set(3, 5, wz, "minecraft:polished_deepslate")
        s.set(3, 6, wz, "minecraft:glass_pane[north=true,south=true]")
        s.set(3, 7, wz, "minecraft:glass_pane[north=true,south=true]")
        s.set(3, 8, wz, "minecraft:iron_bars[north=true,south=true]")
        s.set(3, 9, wz, "minecraft:polished_deepslate")
        s.set(2, 5, wz, "minecraft:deepslate_brick_stairs[facing=east,half=top]")

    # Heavy Workshop Front Door (x=13, z=11, y=4..5) with solid arched lintel above!
    s.carve(13, 4, 11, 13, 5, 12)
    s.door(13, 4, 11, "minecraft:spruce_door", facing="south", hinge="right")
    s.set(13, 6, 11, "minecraft:deepslate_brick_stairs[facing=north,half=top]")
    s.set(13, 7, 11, "minecraft:chiseled_deepslate")
    s.set(14, 6, 12, "minecraft:lantern[hanging=false]")

    # 4. Steep Oxidized / Weathered Copper Pitched Roof (axis='x', x=3..15, z=2..11, y_base=12)
    # Spans z=1..12 (12 wide -> 6 steps -> ridge at z=6..7, y=17!)
    s.pitched_roof(
        3, 2, 15, 11, y_base=12,
        axis="x",
        stair_block="minecraft:oxidized_cut_copper_stairs",
        slab_block="minecraft:oxidized_cut_copper_slab",
        full_block="minecraft:oxidized_cut_copper",
        ridge_block="minecraft:oxidized_cut_copper_slab[type=bottom]",
        gable_blocks=WORKSHOP_UPPER_WALL,
        trim_stair="minecraft:oxidized_cut_copper_stairs",
        overhang=1,
        steep=False,
        add_soffit=True,
        carve_attic=True,
    )
    # Rich multi-stage copper oxidation patina across both roof slopes!
    for step in range(6):
        zl = 1 + step
        zh = 12 - step
        y_cur = 12 + step
        for x in range(3, 16):
            st_l = _pick_copper_patina(431, x, y_cur, zl, "stairs")
            st_h = _pick_copper_patina(431, x, y_cur, zh, "stairs")
            s.set(x, y_cur, zl, f"{st_l}[facing=south,half=bottom]")
            s.set(x, y_cur, zh, f"{st_h}[facing=north,half=bottom]")
    # Exposed fresh-copper skylight vent & 3 tall Copper Lightning Rods on roof ridge!
    s.set(10, 17, 7, "minecraft:cut_copper")
    s.set(10, 18, 7, "minecraft:cut_copper")
    s.set(10, 19, 7, "minecraft:lightning_rod[facing=up]")
    s.set(10, 20, 7, "minecraft:lightning_rod[facing=up]")
    s.set(10, 21, 7, "minecraft:lightning_rod[facing=up]")
    s.set(6, 17, 6, "minecraft:cut_copper")
    s.set(6, 18, 6, "minecraft:lightning_rod[facing=up]")
    s.set(6, 19, 6, "minecraft:lightning_rod[facing=up]")
    s.set(13, 17, 6, "minecraft:cut_copper")
    s.set(13, 18, 6, "minecraft:lightning_rod[facing=up]")
    s.set(13, 19, 6, "minecraft:lightning_rod[facing=up]")
    # Crisp raised gable parapet finials
    for gz in (6, 7):
        s.set(2, 17, gz, "minecraft:oxidized_cut_copper")
        s.set(16, 17, gz, "minecraft:oxidized_cut_copper")
    # Hanging warm lanterns from eaves corners
    for lx, lz in ((2, 12), (16, 12), (16, 1), (2, 1)):
        s.set(lx, 11, lz, "minecraft:lantern[hanging=true]")

    # 5. Exposed Dark-Oak & Copper Vaulted Roof Trusses + Overhead Pipes inside Main Hall!
    for tx in (6, 9, 12):
        # Diagonal knee braces rising from wall plate y=11 up into vaulted copper rafters!
        s.set(tx, 11, 3, "minecraft:dark_oak_stairs[facing=north,half=top]")
        s.set(tx, 11, 10, "minecraft:dark_oak_stairs[facing=south,half=top]")
        s.set(tx, 12, 4, "minecraft:dark_oak_stairs[facing=north,half=top]")
        s.set(tx, 12, 9, "minecraft:dark_oak_stairs[facing=south,half=top]")
        for z in range(5, 9):
            s.set(tx, 13, z, "minecraft:dark_oak_slab[type=top]")
        # Copper tie-rod accent along ridge collar
        s.set(tx, 14, 6, "minecraft:cut_copper_slab[type=bottom]")
        s.set(tx, 14, 7, "minecraft:cut_copper_slab[type=bottom]")

    # Overhead horizontal copper steam/power conduit pipe at y=11 along z=6 (7 blocks above floor!)
    for x in range(4, 15):
        s.set(x, 11, 6, "minecraft:lightning_rod[facing=east]" if x % 2 == 0 else "minecraft:cut_copper_slab[type=top]")
    # Hanging industrial forge lanterns suspended on iron chains down to y=9 (5 FULL blocks clear below!)
    s.hanging_lantern(6, 12, 6, chain_len=2, lantern="minecraft:lantern")
    s.hanging_lantern(9, 12, 7, chain_len=2, lantern="minecraft:lantern")
    s.hanging_lantern(12, 12, 6, chain_len=2, lantern="minecraft:lantern")

    # 6. Massive Stepped Deepslate Forge Chimney on Front-Left (x=4..6, z=11..13, y=4..20)
    s.weathered_fill(4, gy + 1, 11, 6, 8, 13, DEEPSLATE_MASONRY, seed=441)
    # Carve glowing outdoor forge mouth (x=5, y=4..5, z=12..13)
    s.carve(5, gy + 1, 12, 5, gy + 2, 13)
    s.set(5, gy, 12, "minecraft:magma_block")
    s.set(5, gy + 1, 12, "minecraft:campfire[facing=south,lit=true]")
    s.set(4, gy + 2, 13, "minecraft:deepslate_brick_stairs[facing=east,half=top]")
    s.set(6, gy + 2, 13, "minecraft:deepslate_brick_stairs[facing=west,half=top]")
    # Side timber rooflet over forge mouth
    for z in (11, 12, 13):
        s.set(2, 7, z, "minecraft:spruce_stairs[facing=east,half=bottom]")
        s.set(3, 7, z, "minecraft:spruce_stairs[facing=east,half=bottom]")
    for py in (4, 5, 6):
        s.set(2, py, 13, "minecraft:dark_oak_fence")
    s.set(2, 6, 12, "minecraft:lantern[hanging=true]")

    # Tapered chimney breast rising high above the copper roof (y=9..20)
    s.weathered_fill(4, 9, 11, 6, 13, 12, DEEPSLATE_MASONRY, seed=445)
    for x in (4, 5, 6):
        s.set(x, 9, 13, "minecraft:deepslate_brick_stairs[facing=north,half=bottom]")
    s.weathered_fill(4, 14, 11, 6, 18, 11, DEEPSLATE_MASONRY, seed=447)
    s.set(5, 14, 12, "minecraft:deepslate_brick_stairs[facing=north,half=bottom]")
    for x in (4, 5, 6):
        s.set(x, 16, 12, "minecraft:iron_bars")
        s.set(x, 17, 12, "minecraft:spruce_trapdoor[facing=south,open=true]")
    s.set(5, 19, 11, "minecraft:deepslate_bricks")
    s.set(4, 19, 11, "minecraft:deepslate_brick_wall")
    s.set(6, 19, 11, "minecraft:deepslate_brick_wall")
    s.set(5, 20, 11, "minecraft:campfire[facing=south,lit=true,signal_fire=true]")

    # 7. DRAMATIC 7-BLOCK-WIDE EXTERIOR 3D WOODEN-AND-COPPER GEAR WHEEL!
    # Mounted on East Gable Wall (x=15), protruding cleanly into x=16..18, centered at (y=8, z=6)
    gcy, gcz = 8, 6
    for dy in range(-3, 4):
        for dz in range(-3, 4):
            ay, az = abs(dy), abs(dz)
            y, z = gcy + dy, gcz + dz
            if dy == 0 and dz == 0:
                s.set(16, y, z, "minecraft:copper_block")
                s.set(17, y, z, "minecraft:cut_copper")
                s.set(18, y, z, "minecraft:lightning_rod[facing=east]")
            elif (ay == 3 and az == 0) or (az == 3 and ay == 0):
                s.set(16, y, z, "minecraft:copper_block")
                s.set(17, y, z, "minecraft:cut_copper")
            elif (ay == 0 and az in (1, 2)) or (az == 0 and ay in (1, 2)):
                s.set(16, y, z, "minecraft:stripped_spruce_log[axis=z]" if ay == 0 else "minecraft:stripped_spruce_log[axis=y]")
            elif (ay == 3 and az == 1) or (az == 3 and ay == 1):
                s.set(16, y, z, "minecraft:spruce_planks")
                s.set(17, y, z, "minecraft:spruce_planks")
            elif ay == 2 and az == 2:
                s.set(16, y, z, "minecraft:stripped_spruce_log[axis=x]")
                s.set(17, y, z, "minecraft:spruce_planks")
            elif (ay == 3 and az == 2) or (az == 3 and ay == 2):
                if dy == 3:
                    s.set(16, y, z, "minecraft:spruce_stairs[facing=north,half=bottom]" if dz > 0 else "minecraft:spruce_stairs[facing=south,half=bottom]")
                elif dy == -3:
                    s.set(16, y, z, "minecraft:spruce_stairs[facing=north,half=top]" if dz > 0 else "minecraft:spruce_stairs[facing=south,half=top]")
                elif dz == 3:
                    s.set(16, y, z, "minecraft:spruce_stairs[facing=north,half=bottom]" if dy < 0 else "minecraft:spruce_stairs[facing=north,half=top]")
                else:
                    s.set(16, y, z, "minecraft:spruce_stairs[facing=south,half=bottom]" if dy < 0 else "minecraft:spruce_stairs[facing=south,half=top]")

    # 8. Outdoor Anvil & Grindstone Forge Yard + Copper Pipe Gantry Arch (z=12..16)
    s.set(8, 4, 12, "minecraft:barrel[facing=south]")
    s.set(9, 4, 12, "minecraft:blast_furnace[facing=south,lit=true]")
    s.set(10, 4, 12, "minecraft:cut_copper")
    s.set(9, 5, 12, "minecraft:stone_brick_wall")

    # Copper Pipe Gantry Arch
    s.set(10, 5, 12, "minecraft:lightning_rod[facing=up]")
    s.set(10, 6, 12, "minecraft:lightning_rod[facing=up]")
    s.set(10, 7, 12, "minecraft:cut_copper")
    s.set(9, 7, 12, "minecraft:cut_copper_slab[type=top]")
    s.set(8, 7, 12, "minecraft:cut_copper_slab[type=top]")
    s.set(7, 7, 12, "minecraft:cut_copper")
    s.set(7, 6, 12, "minecraft:lantern[hanging=true]")

    # Twin Anvils & Grindstones in Yard
    s.set(6, 4, 14, "minecraft:anvil[facing=east]")
    s.set(8, 4, 14, "minecraft:anvil[facing=south]")
    s.set(10, 4, 15, "minecraft:grindstone[face=floor,facing=south]")
    s.set(12, 4, 15, "minecraft:grindstone[face=floor,facing=west]")
    s.set(14, 4, 14, "minecraft:cauldron")
    s.set(15, 4, 12, "minecraft:barrel[facing=up]")
    s.set(15, 5, 12, "minecraft:barrel[facing=up]")
    s.set(16, 4, 12, "minecraft:barrel[facing=south]")
    s.set(4, 4, 15, "minecraft:spruce_planks")
    s.set(4, 5, 15, "minecraft:spruce_trapdoor[half=bottom,open=false]")
    s.set(5, 4, 15, "minecraft:spruce_fence")

    # 9. Rich Furnished Industrial Workshop Interior (x=4..14, z=3..10, floor y=3, clear y=4..11+)
    # West wall industrial furnace bank, smithing table, crafting bench & vertical copper riser pipe
    s.set(4, 4, 4, "minecraft:blast_furnace[facing=east,lit=true]")
    s.set(4, 4, 5, "minecraft:blast_furnace[facing=east,lit=true]")
    s.set(4, 4, 6, "minecraft:smithing_table")
    s.set(4, 4, 7, "minecraft:crafting_table")
    s.set(4, 4, 8, "minecraft:anvil[facing=east]")
    s.set(4, 4, 9, "minecraft:cauldron")
    s.set(4, 5, 4, "minecraft:copper_block")
    for py in range(6, 11):
        s.set(4, py, 4, "minecraft:lightning_rod[facing=up]")
    s.set(4, 5, 5, "minecraft:smoker[facing=east,lit=true]")
    s.set(4, 6, 5, "minecraft:deepslate_brick_wall")
    s.set(4, 7, 5, "minecraft:deepslate_brick_wall")

    # East wall storage barrels, weaponsmith chest & internal copper gearbox driving the exterior wheel!
    for z in (4, 5, 6, 7, 8, 9):
        s.set(14, 4, z, "minecraft:barrel[facing=west]")
    for py in (5, 6, 7, 8):
        s.set(14, py, 6, "minecraft:copper_block" if py in (5, 8) else "minecraft:cut_copper")
    s.set(14, 9, 6, "minecraft:copper_block")
    s.set(14, 10, 6, "minecraft:lightning_rod[facing=up]")
    s.set(13, 9, 6, "minecraft:lightning_rod[facing=west]")
    s.chest(14, 4, 3, facing="west", loot_table="minecraft:chests/village/village_weaponsmith")
    s.set(13, 4, 3, "minecraft:grindstone[face=floor,facing=south]")

    # shrine_veyra Ember Anvil Altar (North center: create:brass_block + soul_campfire adjacent -> triggers Veyra!)
    s.set(8, 4, 4, "minecraft:soul_campfire[facing=south,lit=true]")
    s.set(9, 4, 4, "create:brass_block")
    s.set(10, 4, 4, "minecraft:anvil[facing=south]")
    s.set(8, 4, 3, "minecraft:polished_deepslate")
    s.set(9, 4, 3, "minecraft:cut_copper")
    s.set(10, 4, 3, "minecraft:polished_deepslate")
    s.set(9, 5, 3, "minecraft:lightning_rod[facing=up]")
    s.set(9, 6, 3, "minecraft:lightning_rod[facing=up]")
    s.set(8, 5, 3, "minecraft:lantern[hanging=false]")
    s.set(10, 5, 3, "minecraft:lantern[hanging=false]")

    # Central workbench table (x=6..7, z=8) with blueprint lectern
    s.set(6, 4, 8, "minecraft:spruce_stairs[facing=south,half=top]")
    s.set(7, 4, 8, "minecraft:spruce_stairs[facing=south,half=top]")
    s.set(6, 5, 8, "minecraft:lantern[hanging=false]")
    s.set(7, 5, 8, "minecraft:lectern[facing=south,has_book=true]")

    # Exact Manifest Anchors (preserving exact keys!)
    s.anchor("wren", 9, 4, 7, facing="south")
    s.anchor("shrine_veyra", 9, 4, 4)
    s.anchor("entrance", 13, 4, 13, facing="north")

    # MANDATORY PROGRAMMATIC SELF-CHECK:
    # 1) >= 5 full blocks clear headroom across ENTIRE forge hall!
    h_cnt, h_min, h_max = _assert_room_headroom(s, "forge_hall", 4, 14, 3, 10, floor_y=3, min_clear=5)
    # 2) ZERO unintended missing wall holes on front wall (z=11, x=3..15, y=4..11)!
    front_wall_coords = [(x, y, 11) for x in range(3, 16) for y in range(4, 12)]
    front_allowed = {(13, 4, 11), (13, 5, 11)}  # only door opening (door blocks themselves are non-air anyway)
    _assert_solid_wall(s, "front_wall", front_wall_coords, front_allowed)

    return s, {
        "ground_y": gy,
        "verified_headroom": {
            "forge_hall": {"tiles": h_cnt, "min": h_min, "max": h_max},
        },
    }


# ===========================================================================
# 5. KAELEN'S HIDDEN OVERGROWN RUINED SHRINE GROVE (15 x 15 x 15, ground_y = 3)
# ===========================================================================
def build_kaelen_shrine() -> Tuple[VoxelStructure, Dict]:
    s = VoxelStructure(15, 15, 15, seed=505, name="kaelen_shrine")
    gy = 3
    cx = 7

    # 1. Grounded foundation skirt under shrine terrace & sunken mirror pool
    s.foundation_skirt(2, 2, 12, 12, y_ground=gy, depth=3, palette=FOUNDATION_PALETTE)

    # Organic mossy stone sanctuary terrace at ground level y=3 (carving central mirror pool!)
    for x in range(2, 13):
        for z in range(2, 13):
            dist = abs(x - cx) + abs(z - 7)
            if dist <= 8:
                s.set(x, gy, z, _pick_weighted([
                    ("minecraft:mossy_stone_bricks", 0.34),
                    ("minecraft:moss_block", 0.24),
                    ("minecraft:cracked_deepslate_bricks", 0.22),
                    ("minecraft:deepslate_bricks", 0.20),
                ], 511, x, gy, z))

    # 2. Sunken Purple-Stained Mirror Pool (x=4..10, z=5..10, y=1..3)
    for x in range(4, 11):
        for z in range(5, 11):
            # Deep obsidian & glowing amethyst pool bed (y=1)
            if (x + z) % 3 == 0:
                s.set(x, 1, z, "minecraft:amethyst_block")
            elif (x + z) % 4 == 1:
                s.set(x, 1, z, "minecraft:crying_obsidian")
            else:
                s.set(x, 1, z, "minecraft:obsidian")
            # Purple & magenta stained glass mirror layer (y=2)
            s.set(x, 2, z, "minecraft:purple_stained_glass" if (x + z) % 2 == 0 else "minecraft:magenta_stained_glass")
            # Sunken mirror pool surface (y=3): luminous purple stained glass + shallow dark mirror water inlay!
            if 5 <= x <= 9 and 6 <= z <= 9:
                if (x in (5, 9) or z in (6, 9)) and (x + z) % 2 == 0:
                    s.set(x, gy, z, "minecraft:purple_stained_glass")
                elif x in (6, 8) and z in (7, 8):
                    s.set(x, gy, z, "minecraft:magenta_stained_glass")
                else:
                    s.set(x, gy, z, "minecraft:water")
            else:
                s.set(x, gy, z, "minecraft:deepslate_brick_slab[type=bottom]")

    # Stepping stones leading across mirror pool to central altar (x=7, z=7..10)
    s.set(cx, gy, 10, "minecraft:mossy_stone_bricks")
    s.set(cx, gy, 9, "minecraft:mossy_stone_brick_slab[type=top]")
    s.set(cx, gy, 8, "minecraft:polished_deepslate_slab[type=top]")
    s.set(cx, gy, 7, "minecraft:mossy_stone_brick_slab[type=top]")

    # 3. Crumbled Gothic Twin Arches (Primary Rear Arch z=4 + Flanking Ruined Colonnade)
    # Primary tall pointed Gothic arch at z=4 (width=5: x=5..9, height=6: y=4..9)
    s.gothic_arch(
        cx, gy + 1, 4, width=5, height=6, axis="x", depth=1,
        block="minecraft:deepslate_bricks",
        stair_block="minecraft:polished_deepslate_stairs",
        slab_block="minecraft:polished_deepslate_slab",
        keystone_block="minecraft:chiseled_deepslate",
        fill_interior="minecraft:air",
    )
    # Weather & intentionally crumble the upper-right shoulder of the rear arch for authentic ruin silhouette!
    s.set(4, gy + 1, 4, "minecraft:mossy_stone_bricks")
    s.set(4, gy + 3, 4, "minecraft:cracked_deepslate_bricks")
    s.set(4, gy + 5, 4, "minecraft:mossy_stone_bricks")
    s.set(10, gy + 2, 4, "minecraft:cracked_deepslate_bricks")
    # Crumbled right crown (missing stone fallen into rubble!)
    s.clear_void(9, 9, 4, 10, 10, 4)
    s.set(10, 8, 4, "minecraft:deepslate_brick_stairs[facing=west,half=bottom]")
    s.set(8, 10, 4, "minecraft:deepslate_brick_slab[type=bottom]")
    # Fallen mossy rubble next to crumbled right pier
    s.set(11, gy + 1, 4, "minecraft:mossy_cobblestone")
    s.set(11, gy + 1, 5, "minecraft:deepslate_brick_slab[type=bottom]")
    s.set(12, gy + 1, 4, "minecraft:moss_carpet")

    # Second Parallel Ruined Arch framing the middle of the grove (z=8, broken open top!)
    # Left ruined pier & broken arch spring (x=3, z=8, y=4..8)
    s.pillar_with_base_cap(3, gy + 1, 8, height=5, shaft_block=DEEPSLATE_MASONRY, base_block="minecraft:chiseled_deepslate")
    s.set(4, 8, 8, "minecraft:polished_deepslate_stairs[facing=west,half=top]")
    s.set(4, 9, 8, "minecraft:deepslate_brick_slab[type=bottom]")
    # Right ruined pier (shorter, broken off at y=7)
    s.pillar_with_base_cap(11, gy + 1, 8, height=4, shaft_block=DEEPSLATE_MASONRY, base_block="minecraft:chiseled_deepslate")
    s.set(10, 7, 8, "minecraft:polished_deepslate_stairs[facing=east,half=top]")
    s.set(11, 8, 8, "minecraft:amethyst_cluster[facing=up]")

    # Flanking Cracked Low Side Colonnade Walls & Amethyst Clusters (x=3 and x=11, z=5..7)
    for sx in (3, 11):
        s.set(sx, gy + 1, 6, "minecraft:deepslate_brick_wall")
        s.set(sx, gy + 2, 6, "minecraft:deepslate_brick_wall")
        s.set(sx, gy + 1, 5, "minecraft:mossy_stone_bricks")
        s.set(sx, gy + 2, 5, "minecraft:amethyst_cluster[facing=up]")
        s.set(sx, gy + 1, 7, "minecraft:cracked_deepslate_bricks")
        s.set(sx, gy + 2, 7, "minecraft:moss_carpet")

    # Hanging vines & amethyst crystals on ruined piers
    for vy in (5, 6, 7):
        s.set(4, vy, 5, "minecraft:vine[north=true]")
        s.set(10, vy, 5, "minecraft:vine[north=true]")
    s.set(3, 5, 9, "minecraft:vine[north=true]")
    s.set(3, 6, 9, "minecraft:vine[north=true]")
    s.set(5, gy + 1, 4, "minecraft:amethyst_cluster[facing=up]")
    s.set(9, gy + 1, 4, "minecraft:amethyst_cluster[facing=up]")

    # 4. shrine_kaelen Mirror Altar (x=7, y=4, z=5 — crying_obsidian + amethyst_block adjacent -> triggers Kaelen!)
    s.fill(6, gy, 4, 8, gy, 6, "minecraft:polished_deepslate")
    s.set(cx, gy + 1, 5, "minecraft:crying_obsidian")
    s.set(cx - 1, gy + 1, 5, "minecraft:amethyst_block")
    s.set(cx + 1, gy + 1, 5, "minecraft:amethyst_block")
    s.set(cx, gy + 2, 5, "minecraft:purple_candle[candles=3,lit=true]")
    s.set(cx - 1, gy + 2, 5, "minecraft:amethyst_cluster[facing=up]")
    s.set(cx + 1, gy + 2, 5, "minecraft:amethyst_cluster[facing=up]")
    s.set(cx, gy + 1, 6, "minecraft:polished_deepslate_stairs[facing=north,half=bottom]")

    # 5. Ancient Twisted Dark-Oak Tree Overhanging the Ruin (NW corner arching to center!)
    # Gnarled roots at ground (x=1..3, z=2..4)
    for rx, rz in ((1, 3), (2, 2), (2, 3), (3, 2), (2, 4), (3, 3)):
        s.set(rx, gy, rz, "minecraft:moss_block")
        s.set(rx, gy + 1, rz, "minecraft:dark_oak_wood")
    # Curving gnarled trunk climbing up and leaning dramatically OVER the Gothic arch!
    trunk_pts = [
        (2, 4, 3), (2, 5, 3), (2, 6, 3), (2, 7, 3),
        (3, 7, 3), (3, 8, 3), (3, 9, 4),
        (4, 10, 4), (5, 10, 4), (5, 11, 5), (6, 11, 5), (7, 11, 6), (8, 11, 6),
        # Secondary West/South limb
        (3, 9, 5), (3, 10, 6), (4, 10, 7),
    ]
    for tx, ty, tz in trunk_pts:
        s.set(tx, ty, tz, "minecraft:dark_oak_wood")

    # Sculpted layered overhanging lush forest canopy (y=9..14)
    canopy_centers = [
        (3, 11, 3, 2),
        (5, 12, 5, 2),
        (7, 12, 6, 2),
        (9, 11, 6, 2),
        (4, 11, 7, 2),
        (6, 13, 5, 1),
    ]
    for lx, ly, lz, rad in canopy_centers:
        for dx in range(-rad, rad + 1):
            for dy in range(-1, 2):
                for dz in range(-rad, rad + 1):
                    if abs(dx) + abs(dy) * 2 + abs(dz) <= rad + 1:
                        px, py, pz = lx + dx, ly + dy, lz + dz
                        if s.in_bounds(px, py, pz) and s.get(px, py, pz) is None:
                            leaf = _pick_weighted([
                                ("minecraft:azalea_leaves[persistent=true]", 0.62),
                                ("minecraft:flowering_azalea_leaves[persistent=true]", 0.26),
                                ("minecraft:moss_block", 0.12),
                            ], 555, px, py, pz)
                            s.set(px, py, pz, leaf)

    # Hanging Vines, Glow Berries & Dim Soul Lanterns from Overhanging Branches!
    s.hanging_lantern(5, 10, 6, chain_len=2, lantern="minecraft:soul_lantern")
    s.hanging_lantern(9, 10, 6, chain_len=2, lantern="minecraft:soul_lantern")
    for vx, vz, y_top, y_bot in ((4, 8, 9, 6), (8, 7, 10, 7), (6, 7, 10, 8), (2, 5, 9, 6)):
        for vy in range(y_bot, y_top + 1):
            if s.get(vx, vy, vz) is None:
                s.set(vx, vy, vz, "minecraft:cave_vines" if vy == y_bot else "minecraft:cave_vines_plant")

    # 6. Front Ruined Entry Steps & Soul-Lantern Plinths (z=11..13)
    for x in (6, 7, 8):
        s.set(x, gy, 11, "minecraft:mossy_stone_brick_stairs[facing=north,half=bottom]")
        s.set(x, gy, 12, "minecraft:mossy_stone_brick_slab[type=bottom]")
    for lx in (4, 10):
        s.set(lx, gy, 11, "minecraft:mossy_stone_bricks")
        s.set(lx, gy + 1, 11, "minecraft:deepslate_brick_wall")
        s.set(lx, gy + 2, 11, "minecraft:soul_lantern[hanging=false]")
    s.set(3, gy + 1, 11, "minecraft:flowering_azalea")
    s.set(11, gy + 1, 11, "minecraft:flowering_azalea")
    s.set(5, gy + 1, 11, "minecraft:moss_carpet")
    s.set(9, gy + 1, 11, "minecraft:moss_carpet")

    # Anchors
    s.anchor("yara", cx, gy + 1, 9, facing="south")
    s.anchor("shrine_kaelen", cx, gy + 1, 5)
    s.anchor("entrance", cx, gy + 1, 13, facing="north")

    return s, {"ground_y": gy}


# ===========================================================================
# Main Pipeline: Build -> Validate -> Manifest -> 4-Angle Render
# ===========================================================================
BUILDERS = [
    ("village_chapel", build_village_chapel, "VILLAGE CHAPEL (AURETH)", "z", None, "south"),
    ("village_well", build_village_well, "VILLAGE WELL (7-LAYER SHAFT)", "z", 5, "south"),
    ("rosa_bakery", build_rosa_bakery, "ROSA'S BAKERY (SERETH)", "z", 8, "south"),
    ("wren_workshop", build_wren_workshop, "WREN'S CLOCKWORK WORKSHOP (VEYRA)", "z", 7, "south"),
    ("kaelen_shrine", build_kaelen_shrine, "KAELEN'S RUINED SHRINE GROVE", "z", 7, "south"),
]


def main(argv: Sequence[str] | None = None) -> int:
    import argparse

    parser = argparse.ArgumentParser(description="Build village structures.")
    parser.add_argument(
        "--only",
        nargs="+",
        default=None,
        help="Optional subset of structure names to build (e.g. --only rosa_bakery wren_workshop).",
    )
    args = parser.parse_args(argv)
    only_set = set(args.only) if args.only else None

    STRUCT_DIR.mkdir(parents=True, exist_ok=True)
    MANIFEST_DIR.mkdir(parents=True, exist_ok=True)
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    all_ok = True
    for name, fn, title, cut_axis, cut_pos, front in BUILDERS:
        if only_set is not None and name not in only_set:
            continue
        s, extra = fn()
        nbt_path = STRUCT_DIR / f"{name}.nbt"
        manifest_path = MANIFEST_DIR / f"{name}.json"
        preview_path = OUT_DIR / f"{name}_preview.png"

        rep = s.save_nbt(nbt_path, validate=True)
        manifest_extra = {k: v for k, v in extra.items() if k != "verified_headroom"}
        s.save_manifest(manifest_path, structure_id=f"abyssal:{name}", extra=manifest_extra)
        render_preview(
            nbt_path,
            preview_path,
            title=title,
            cut_axis=cut_axis,
            cut_pos=cut_pos,
            front=front,
        )

        st = s.stats()
        warns = rep.get("warnings", [])
        errs = rep.get("errors", [])
        status = "PASS" if rep["ok"] and st["clipped_writes"] == 0 else "WARN"
        hr = extra.get("verified_headroom")
        hr_str = f" | headroom={hr}" if hr else ""
        print(
            f"[{status}] {name:16s} | size={rep['size']} | ground_y={extra['ground_y']} "
            f"| solid={rep['solid_count']} | air={rep['air_count']} | pal={rep['palette_size']} "
            f"| clipped={st['clipped_writes']} | anchors={list(s.anchors.keys())}{hr_str}"
        )
        for w in warns:
            print(f"  WARN: {w}")
        for e in errs:
            print(f"  ERR : {e}")
            all_ok = False

    return 0 if all_ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
