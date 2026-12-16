"""
Abyssal Covenant — Starting Crypt & Gothic Mausoleum Structure Builder.

Generates:
  - pack/kubejs/data/abyssal/structures/starting_crypt.nbt
  - tools/structures/manifests/starting_crypt.json
  - tools/structures/out/starting_crypt_preview.png

Visual references:
  - Exterior: gothic_mausoleum_exterior_isometric (steep deepslate roof, stepped stone
    parapet gables, iron-bar ridge cresting, tall central belfry needle spire with hanging
    soul lanterns, 4 pairs of stepped flying buttresses, crenellated parapets + pinnacles,
    pointed Gothic lancet windows, monumental arched portico, mossy cobbled forecourt,
    low stone wall + iron railings, twin warm/soul lantern lamp posts, grand descending stair).
  - Interior: gothic_crypt_eight_moon_phases_voxel_blueprint_v3 (ribbed vaulted subterranean
    hall, 7 recessed iron-barred sleeper alcoves with hanging chains & soul lanterns, stepped
    central dais with abyssal:coffin_new, semicircle of 7 moon-phase coffins, weathered
    abyssal:tally_wall + twin plinths for memory_vial_chest & relic_chest, grand carved
    abyssal:seal_door flanked by 2 vertical columns of 6 glowing god seals, subterranean
    antechamber with Malyth's stepped altar).
"""

from __future__ import annotations

import hashlib
import struct
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))

from nbt_builder import VoxelStructure, validate_nbt
from voxel_preview import render_preview

# ---------------------------------------------------------------------------
# Structure Constants
# ---------------------------------------------------------------------------
SX, SY, SZ = 29, 36, 36
CX = 14
GROUND_Y = 10  # Local y=9 is flush ground/forecourt paving; y=10 is walkable surface

# ---------------------------------------------------------------------------
# Weathered Gothic Material Palettes
# ---------------------------------------------------------------------------
MAUSOLEUM_WALL = [
    ("minecraft:stone_bricks", 0.44),
    ("minecraft:cracked_stone_bricks", 0.22),
    ("minecraft:mossy_stone_bricks", 0.22),
    ("minecraft:andesite", 0.06),
    ("minecraft:cobblestone", 0.06),
]

MAUSOLEUM_BASE = [
    ("minecraft:mossy_stone_bricks", 0.40),
    ("minecraft:deepslate_bricks", 0.24),
    ("minecraft:mossy_cobblestone", 0.20),
    ("minecraft:cracked_stone_bricks", 0.16),
]

GABLE_WALL = [
    ("minecraft:stone_bricks", 0.46),
    ("minecraft:cracked_stone_bricks", 0.24),
    ("minecraft:mossy_stone_bricks", 0.20),
    ("minecraft:cobblestone", 0.10),
]

FORECOURT_PAVING = [
    ("minecraft:mossy_cobblestone", 0.34),
    ("minecraft:cobblestone", 0.26),
    ("minecraft:mossy_stone_bricks", 0.20),
    ("minecraft:gravel", 0.12),
    ("minecraft:cracked_stone_bricks", 0.08),
]

CRYPT_WALL = [
    ("minecraft:deepslate_bricks", 0.48),
    ("minecraft:cracked_deepslate_bricks", 0.24),
    ("minecraft:stone_bricks", 0.14),
    ("minecraft:mossy_stone_bricks", 0.08),
    ("minecraft:tuff", 0.06),
]

CRYPT_FLOOR = [
    ("minecraft:deepslate_tiles", 0.38),
    ("minecraft:polished_deepslate", 0.30),
    ("minecraft:deepslate_bricks", 0.22),
    ("minecraft:cracked_deepslate_tiles", 0.10),
]

TALLY_BACKDROP = [
    ("minecraft:stone_bricks", 0.45),
    ("minecraft:cracked_stone_bricks", 0.30),
    ("minecraft:mossy_stone_bricks", 0.25),
]

FOUNDATION_APRON = [
    ("minecraft:deepslate_bricks", 0.35),
    ("minecraft:cobbled_deepslate", 0.25),
    ("minecraft:mossy_cobblestone", 0.25),
    ("minecraft:tuff", 0.15),
]


def _h01(seed: int, x: int, y: int, z: int) -> float:
    h = hashlib.blake2b(struct.pack(">qiii", seed, x, y, z), digest_size=8).digest()
    return struct.unpack(">Q", h)[0] / float(1 << 64)


def _roof_stair(x: int, y: int, z: int, facing: str, half: str = "bottom") -> str:
    r = _h01(701, x, y, z)
    if r < 0.72:
        b = "minecraft:deepslate_tile_stairs"
    elif r < 0.90:
        b = "minecraft:deepslate_brick_stairs"
    else:
        b = "minecraft:cobbled_deepslate_stairs"
    return f"{b}[facing={facing},half={half}]"


def _roof_block(x: int, y: int, z: int) -> str:
    r = _h01(709, x, y, z)
    if r < 0.62:
        return "minecraft:deepslate_tiles"
    if r < 0.84:
        return "minecraft:cracked_deepslate_tiles"
    if r < 0.94:
        return "minecraft:deepslate_bricks"
    return "minecraft:mossy_cobblestone"


def _stone_stair(x: int, y: int, z: int, facing: str, half: str = "bottom") -> str:
    r = _h01(719, x, y, z)
    b = "minecraft:mossy_stone_brick_stairs" if r < 0.32 else "minecraft:stone_brick_stairs"
    return f"{b}[facing={facing},half={half}]"


def _stone_block(x: int, y: int, z: int) -> str:
    r = _h01(727, x, y, z)
    if r < 0.48:
        return "minecraft:stone_bricks"
    if r < 0.72:
        return "minecraft:cracked_stone_bricks"
    if r < 0.92:
        return "minecraft:mossy_stone_bricks"
    return "minecraft:cobblestone"


def _build_stepped_buttress(s: VoxelStructure, wall_x: int, z: int, side: str) -> None:
    """
    Build a crisp Gothic stepped flying buttress matching the hero blueprint:
    sweeps diagonally outward 3 blocks from wall parapet (y=17) down to a grounded
    stone pier (y=10..13) with stepped mossy toe, topped by a slender pinnacle.
    """
    dx = -1 if side == "west" else 1
    face_in = "east" if side == "west" else "west"
    face_out = "west" if side == "west" else "east"

    # Engaged vertical pier on the main wall face
    for y in range(10, 19):
        blk = "minecraft:chiseled_stone_bricks" if y in (10, 17) else _stone_block(wall_x, y, z)
        s.set(wall_x, y, z, blk)

    # Tall Gothic pinnacle rising above the crenellated parapet
    s.set(wall_x, 19, z, "minecraft:stone_brick_wall")
    s.set(wall_x, 20, z, "minecraft:stone_brick_wall")
    s.set(wall_x, 21, z, "minecraft:iron_bars")

    # Outer grounded buttress pier at offset 3 (sits cleanly inside courtyard walkway!)
    px = wall_x + dx * 3
    s.set(px, 9, z, "minecraft:mossy_stone_bricks")
    s.set(px, 10, z, "minecraft:chiseled_stone_bricks")
    s.set(px, 11, z, _stone_block(px, 11, z))
    s.set(px, 12, z, _stone_block(px, 12, z))
    s.set(px, 13, z, _stone_stair_safe(px, 13, z, face_in))
    # Stepped ground toe at offset 4
    s.set(px + dx, 10, z, f"minecraft:mossy_stone_brick_stairs[facing={face_in},half=bottom]")

    # Flying diagonal arch arm spanning offsets 2 and 1 cleanly over an open Gothic under-arch
    x2 = wall_x + dx * 2
    s.set(x2, 12, z, f"minecraft:stone_brick_stairs[facing={face_out},half=top]")
    s.set(x2, 13, z, _stone_block(x2, 13, z))
    s.set(x2, 14, z, _stone_block(x2, 14, z))
    s.set(x2, 15, z, _stone_stair_safe(x2, 15, z, face_in))

    x1 = wall_x + dx * 1
    s.set(x1, 14, z, f"minecraft:stone_brick_stairs[facing={face_out},half=top]")
    s.set(x1, 15, z, _stone_block(x1, 15, z))
    s.set(x1, 16, z, _stone_block(x1, 16, z))
    s.set(x1, 17, z, _stone_stair_safe(x1, 17, z, face_in))

    # Ground-level stepped base plinth against main wall
    s.set(x1, 10, z, f"minecraft:deepslate_brick_stairs[facing={face_in},half=bottom]")


def _stone_stair_safe(x: int, y: int, z: int, facing: str) -> str:
    return _stone_stair(x, y, z, facing, "bottom")


def build_starting_crypt() -> VoxelStructure:
    s = VoxelStructure(SX, SY, SZ, seed=1201, name="starting_crypt")

    # =======================================================================
    # PART 1: SUBTERRANEAN CRYPT SHELL & FOUNDATION APRON (y = 0..9)
    # =======================================================================
    # Solid subterranean stone casing around Crypt Hall (x=1..25, z=1..16),
    # Antechamber + Malyth Shrine (x=9..24, z=16..20), and Stairwell (x=10..18, z=20..28)
    s.weathered_fill(1, 0, 1, 25, 9, 16, CRYPT_WALL, seed=101)
    s.weathered_fill(9, 0, 16, 24, 9, 20, CRYPT_WALL, seed=102)
    s.weathered_fill(10, 0, 20, 18, 9, 28, CRYPT_WALL, seed=103)

    # Solid sub-foundation apron under forecourt & Mausoleum perimeter (y=6..8)
    # so the Mausoleum & courtyard never float on sloped Overworld terrain
    for y in range(6, 9):
        s.weathered_fill(
            3, y, 5, 25, y, 34,
            FOUNDATION_APRON, seed=110 + y, overwrite=False,
        )

    # Bedrock / heavy deepslate subfloor at y=0
    s.fill(1, 0, 1, 25, 0, 16, "minecraft:deepslate_tiles")
    s.fill(9, 0, 16, 24, 0, 20, "minecraft:deepslate_tiles")

    # =======================================================================
    # PART 2: SUBTERRANEAN 8-MOON-PHASE CRYPT HALL (x=5..23, y=1..8, z=2..14)
    # =======================================================================
    # Carve main Crypt Hall interior cleanly
    s.carve(5, 2, 2, 23, 8, 14)

    # Patterned dark deepslate floor (y=1)
    s.weathered_fill(2, 1, 2, 23, 1, 14, CRYPT_FLOOR, seed=201)
    # Polished deepslate ceremonial aisle borders & cross-runner
    for z in range(2, 15):
        s.set(5, 1, z, "minecraft:polished_deepslate")
        s.set(23, 1, z, "minecraft:polished_deepslate")
        s.set(CX, 1, z, "minecraft:polished_deepslate")
    for x in range(5, 24):
        s.set(x, 1, 2, "minecraft:polished_deepslate")
        s.set(x, 1, 14, "minecraft:polished_deepslate")
        s.set(x, 1, 8, "minecraft:polished_deepslate")

    # Ribbed Gothic Vaulted Ceiling spanning Crypt Hall (x=4..24, z=1..15)
    # Transverse ribs at odd Z (1, 3, 5, 7, 9, 11, 13, 15) framing all 7 alcoves!
    rib_zs = [1, 3, 5, 7, 9, 11, 13, 15]
    for z in range(1, 16):
        is_rib = z in rib_zs
        for x in range(4, 25):
            dx_center = abs(x - CX)  # 0..10
            if dx_center >= 9:
                y_v = 6
            elif dx_center >= 7:
                y_v = 7
            elif dx_center >= 4:
                y_v = 8
            else:
                y_v = 9

            if is_rib:
                # Heavy dark deepslate arch rib + corbel underside stairs
                if x in (4, 24):
                    for py in range(2, 7):
                        blk = "minecraft:chiseled_deepslate" if py in (2, 6) else "minecraft:polished_deepslate"
                        s.set(x, py, z, blk)
                else:
                    s.set(x, min(8, y_v), z, "minecraft:deepslate_bricks")
                    if dx_center in (8, 6, 3):
                        facing = "west" if x < CX else "east"
                        s.set(x, min(8, y_v) - 1, z, f"minecraft:deepslate_brick_stairs[facing={facing},half=top]")
                    elif dx_center == 0:
                        s.set(x, 8, z, "minecraft:deepslate_brick_slab[type=top]")
                # Ensure solid ceiling cap at y=9
                s.set(x, 9, z, "minecraft:deepslate_bricks")
            else:
                # Vault web between ribs: keep air up to y_v-1, solid dark tiles above
                for y in range(y_v, 10):
                    s.set(x, y, z, "minecraft:deepslate_tiles" if y == 9 else "minecraft:deepslate_bricks")
                if dx_center == 0:
                    s.set(x, 8, z, "minecraft:polished_deepslate_slab[type=top]")

    # -----------------------------------------------------------------------
    # 7 Recessed Iron-Barred Sleeper Alcoves (West Wall x=2..4, z=2,4,6,8,10,12,14)
    # -----------------------------------------------------------------------
    alcove_zs = [2, 4, 6, 8, 10, 12, 14]
    for idx, az in enumerate(alcove_zs, start=1):
        # Carve recessed cell (2 blocks deep x=2..3, y=2..5)
        s.carve(2, 2, az, 3, 5, az)
        # Stone sleeping bier inside cell
        s.set(2, 2, az, "minecraft:deepslate_brick_slab[type=bottom]")
        s.set(3, 2, az, "minecraft:polished_deepslate_slab[type=bottom]")
        # Dark recessed back wall & ceiling
        s.set(1, 3, az, "minecraft:cracked_deepslate_bricks")
        s.set(2, 6, az, "minecraft:deepslate_bricks")
        s.set(3, 6, az, "minecraft:deepslate_bricks")
        # Iron-barred gate at x=4 with pointed Gothic arch crown
        s.set(4, 2, az, "minecraft:iron_bars[north=true,south=true]")
        s.set(4, 3, az, "minecraft:iron_bars[north=true,south=true]")
        s.set(4, 4, az, "minecraft:iron_bars[north=true,south=true]")
        s.set(4, 5, az, "minecraft:deepslate_brick_stairs[facing=west,half=top]")
        # Hanging iron chain + glowing cyan soul lantern directly in front of each alcove
        s.set(5, 6, az, "minecraft:chain[axis=y]")
        s.set(5, 5, az, "minecraft:soul_lantern[hanging=true]")
        # Record multiplayer Vessel clone spawn cleanly in front of alcove (unobstructed!)
        s.anchor(f"clone_{idx}", 5, 2, az, facing="east")

    # -----------------------------------------------------------------------
    # Raised Stepped Central Dais + abyssal:coffin_new
    # -----------------------------------------------------------------------
    # Tier 1 (y=2): x=11..17, z=6..10 (stepped deepslate stairs perimeter + polished core)
    s.fill(12, 2, 7, 16, 2, 9, "minecraft:polished_deepslate")
    for x in range(12, 17):
        s.set(x, 2, 6, "minecraft:deepslate_brick_stairs[facing=south,half=bottom]")
        s.set(x, 2, 10, "minecraft:deepslate_brick_stairs[facing=north,half=bottom]")
    for z in range(7, 10):
        s.set(11, 2, z, "minecraft:deepslate_brick_stairs[facing=east,half=bottom]")
        s.set(17, 2, z, "minecraft:deepslate_brick_stairs[facing=west,half=bottom]")
    for cx_c, cz_c in ((11, 6), (17, 6), (11, 10), (17, 10)):
        s.set(cx_c, 2, cz_c, "minecraft:deepslate_brick_slab[type=bottom]")

    # Tier 2 (y=3): x=12..16, z=7..9 (raised sarcophagus platform)
    s.fill(13, 3, 7, 15, 3, 9, "minecraft:polished_deepslate")
    for z in range(7, 10):
        s.set(12, 3, z, "minecraft:deepslate_brick_slab[type=bottom]")
        s.set(16, 3, z, "minecraft:deepslate_brick_slab[type=bottom]")

    # Central New Moon Coffin on top of dais (y=4) with subtle stone sarcophagus head/foot molding
    s.set(CX, 4, 8, "abyssal:coffin_new")
    s.set(CX, 4, 7, "minecraft:polished_deepslate_slab[type=bottom]")
    s.set(CX, 4, 9, "minecraft:polished_deepslate_slab[type=bottom]")
    s.anchor("coffin_new", CX, 4, 8)

    # Player spawn & Elin right at the South foot of the dais looking at coffin_new & Seal Door
    s.anchor("spawn", CX, 2, 11, facing="north")
    s.anchor("elin", CX + 2, 2, 11, facing="west")

    # -----------------------------------------------------------------------
    # Exact Semicircle of the 7 Moon-Phase Coffins (wrapping around dais)
    # -----------------------------------------------------------------------
    moon_coffins = [
        ("coffin_full",            (14, 2, 3),  (14, 2, 2)),
        ("coffin_waning_gibbous",  (10, 2, 4),  (9,  2, 4)),
        ("coffin_third_quarter",   (8,  2, 7),  (7,  2, 7)),
        ("coffin_waning_crescent", (9,  2, 11), (8,  2, 11)),
        ("coffin_waxing_crescent", (18, 2, 11), (19, 2, 11)),
        ("coffin_first_quarter",   (20, 2, 7),  (21, 2, 7)),
        ("coffin_waxing_gibbous",  (18, 2, 4),  (19, 2, 4)),
    ]
    for cid, (mx, my, mz), (fx, fy, fz) in moon_coffins:
        s.set(mx, my, mz, f"abyssal:{cid}")
        # Sculpted stone bier extension slab so each reads as a monumental stone sarcophagus
        s.set(fx, fy, fz, "minecraft:stone_brick_slab[type=bottom]")
        s.anchor(cid, mx, my, mz)

    # -----------------------------------------------------------------------
    # East Wall: Weathered Tally Wall + Twin Stepped Stone Plinths (2 Chests)
    # -----------------------------------------------------------------------
    # Light weathered stone brick accent wall on SE flank (matching blueprint!)
    s.weathered_fill(24, 2, 9, 24, 6, 14, TALLY_BACKDROP, seed=241)
    # Embed abyssal:tally_wall[count=7] at eye height
    s.set(24, 4, 12, "abyssal:tally_wall[count=7]")
    s.anchor("tally_wall", 24, 4, 12, facing="west")

    # Plinth 1: Memory Vial Chest (x=22..23, z=10..11)
    s.set(23, 2, 10, "minecraft:polished_deepslate")
    s.set(23, 2, 11, "minecraft:polished_deepslate")
    s.set(22, 2, 10, "minecraft:deepslate_brick_stairs[facing=east,half=bottom]")
    s.set(22, 2, 11, "minecraft:deepslate_brick_stairs[facing=east,half=bottom]")
    s.set(23, 2, 9, "minecraft:deepslate_brick_stairs[facing=south,half=bottom]")
    s.set(23, 3, 10, "abyssal:memory_vial_chest")
    s.anchor("memory_vial_chest", 23, 3, 10, facing="west")

    # Plinth 2: Relic Chest (x=22..23, z=13..14)
    s.set(23, 2, 13, "minecraft:polished_deepslate")
    s.set(23, 2, 14, "minecraft:polished_deepslate")
    s.set(22, 2, 13, "minecraft:deepslate_brick_stairs[facing=east,half=bottom]")
    s.set(22, 2, 14, "minecraft:deepslate_brick_stairs[facing=east,half=bottom]")
    s.set(23, 2, 12, "minecraft:deepslate_brick_slab[type=bottom]")
    s.set(23, 3, 13, "abyssal:relic_chest")
    s.anchor("relic_chest", 23, 3, 13, facing="west")

    # Hanging soul lanterns on East side illuminating Tally Wall & chests
    s.set(22, 6, 10, "minecraft:chain[axis=y]")
    s.set(22, 5, 10, "minecraft:soul_lantern[hanging=true]")
    s.set(22, 6, 13, "minecraft:chain[axis=y]")
    s.set(22, 5, 13, "minecraft:soul_lantern[hanging=true]")
    # North wall twin soul lanterns
    s.set(11, 7, 3, "minecraft:chain[axis=y]")
    s.set(11, 6, 3, "minecraft:soul_lantern[hanging=true]")
    s.set(17, 7, 3, "minecraft:chain[axis=y]")
    s.set(17, 6, 3, "minecraft:soul_lantern[hanging=true]")

    # -----------------------------------------------------------------------
    # Grand Carved Seal Door Archway & 2 Vertical Columns of 6 God Seals (z=15)
    # -----------------------------------------------------------------------
    # Heavy solid seal wall at z=15
    s.weathered_fill(10, 2, 15, 18, 8, 15, CRYPT_WALL, seed=255)
    # Monumental dark ribbed archway framing z=14..16
    for z_arch in (14, 15, 16):
        s.pillar_with_base_cap(12, 2, z_arch, height=6, shaft_block="minecraft:polished_deepslate", base_block="minecraft:chiseled_deepslate")
        s.pillar_with_base_cap(16, 2, z_arch, height=6, shaft_block="minecraft:polished_deepslate", base_block="minecraft:chiseled_deepslate")
    # Pointed arch voussoirs over the 3x4 seal door opening
    for z_arch in (14, 16):
        s.set(13, 6, z_arch, "minecraft:deepslate_brick_stairs[facing=west,half=top]")
        s.set(15, 6, z_arch, "minecraft:deepslate_brick_stairs[facing=east,half=top]")
        s.set(14, 7, z_arch, "minecraft:chiseled_deepslate")
        s.set(13, 7, z_arch, "minecraft:deepslate_bricks")
        s.set(15, 7, z_arch, "minecraft:deepslate_bricks")
        s.set(12, 7, z_arch, "minecraft:deepslate_brick_stairs[facing=east,half=bottom]")
        s.set(16, 7, z_arch, "minecraft:deepslate_brick_stairs[facing=west,half=bottom]")

    # Exact 3x4 abyssal:seal_door panel (matches 02_director.js dx=-1..1, dy=0..3!)
    for dx in (-1, 0, 1):
        for dy in range(0, 4):
            s.set(CX + dx, 2 + dy, 15, "abyssal:seal_door")
    s.set(13, 6, 15, "minecraft:polished_deepslate")
    s.set(14, 6, 15, "minecraft:chiseled_deepslate")
    s.set(15, 6, 15, "minecraft:polished_deepslate")
    s.anchor("seal_door", CX, 2, 15)

    # Outer flanking pillars framing the 2 vertical seal columns
    s.pillar_with_base_cap(10, 2, 15, height=5, shaft_block="minecraft:polished_deepslate", base_block="minecraft:chiseled_deepslate")
    s.pillar_with_base_cap(18, 2, 15, height=5, shaft_block="minecraft:polished_deepslate", base_block="minecraft:chiseled_deepslate")

    # Left vertical column of 3 glowing God Seals (x=11, z=15)
    left_seals = [("aureth", 5), ("thalor", 4), ("veyra", 3)]
    for gid, sy in left_seals:
        s.set(11, sy, 15, f"abyssal:seal_{gid}[broken=false]")
        s.set(11, sy, 14, "minecraft:air")  # Ensure completely visible from Crypt Hall
        s.anchor(f"seal_{gid}", 11, sy, 15)
    s.set(11, 2, 15, "minecraft:chiseled_deepslate")
    s.set(11, 6, 15, "minecraft:deepslate_brick_stairs[facing=west,half=top]")

    # Right vertical column of 3 glowing God Seals (x=17, z=15)
    right_seals = [("nyxar", 5), ("kaelen", 4), ("sereth", 3)]
    for gid, sy in right_seals:
        s.set(17, sy, 15, f"abyssal:seal_{gid}[broken=false]")
        s.set(17, sy, 14, "minecraft:air")
        s.anchor(f"seal_{gid}", 17, sy, 15)
    s.set(17, 2, 15, "minecraft:chiseled_deepslate")
    s.set(17, 6, 15, "minecraft:deepslate_brick_stairs[facing=east,half=top]")

    # =======================================================================
    # PART 3: SUBTERRANEAN ANTECHAMBER & MALYTH SHRINE (z=16..19, y=1..8)
    # =======================================================================
    # Carve main antechamber landing behind seal door
    s.carve(11, 2, 16, 17, 7, 19)
    s.weathered_fill(11, 1, 16, 17, 1, 19, CRYPT_FLOOR, seed=261)
    # Vaulted ceiling ribs over Antechamber
    for x in (11, 17):
        for z in (16, 19):
            s.set(x, 7, z, "minecraft:deepslate_bricks")
    for z in range(16, 20):
        s.set(11, 6, z, "minecraft:deepslate_brick_stairs[facing=west,half=top]")
        s.set(17, 6, z, "minecraft:deepslate_brick_stairs[facing=east,half=top]")
        s.set(CX, 8, z, "minecraft:deepslate_bricks")
    s.set(CX, 7, 17, "minecraft:chain[axis=y]")
    s.set(CX, 6, 17, "minecraft:soul_lantern[hanging=true]")

    # Malyth's Vaulted Shrine Alcove (East side of Antechamber: x=18..23, z=16..19)
    s.carve(18, 2, 17, 22, 7, 19)
    s.weathered_fill(18, 1, 17, 22, 1, 19, CRYPT_FLOOR, seed=271)
    # Pointed arch doorway into Malyth's alcove at x=18
    s.set(18, 5, 17, "minecraft:deepslate_brick_stairs[facing=north,half=top]")
    s.set(18, 5, 19, "minecraft:deepslate_brick_stairs[facing=south,half=top]")
    s.set(18, 6, 17, "minecraft:deepslate_bricks")
    s.set(18, 6, 18, "minecraft:chiseled_deepslate")
    s.set(18, 6, 19, "minecraft:deepslate_bricks")
    s.set(18, 7, 17, "minecraft:deepslate_bricks")
    s.set(18, 7, 18, "minecraft:deepslate_bricks")
    s.set(18, 7, 19, "minecraft:deepslate_bricks")
    # Stepped altar matching upper-right blueprint chamber
    s.set(20, 2, 17, "minecraft:stone_brick_stairs[facing=east,half=bottom]")
    s.set(20, 2, 18, "minecraft:stone_brick_stairs[facing=east,half=bottom]")
    s.set(20, 2, 19, "minecraft:stone_brick_stairs[facing=east,half=bottom]")
    s.fill(21, 2, 17, 22, 2, 19, "minecraft:polished_deepslate")
    s.set(21, 3, 18, "minecraft:chiseled_stone_bricks")
    s.set(22, 3, 17, "minecraft:stone_brick_wall")
    s.set(22, 3, 19, "minecraft:stone_brick_wall")
    s.set(22, 4, 17, "minecraft:stone_brick_stairs[facing=north,half=top]")
    s.set(22, 4, 18, "minecraft:chiseled_stone_bricks")
    s.set(22, 4, 19, "minecraft:stone_brick_stairs[facing=south,half=top]")
    s.set(22, 5, 18, "minecraft:stone_brick_slab[type=bottom]")
    # Hanging cyan soul lantern over Malyth's altar
    s.set(21, 7, 18, "minecraft:chain[axis=y]")
    s.set(21, 6, 18, "minecraft:soul_lantern[hanging=true]")
    s.anchor("shrine_malyth", 21, 3, 18, facing="west")

    # =======================================================================
    # PART 4: ABOVE-GROUND GOTHIC MAUSOLEUM (x=8..20, z=7..28, y=9..35)
    # =======================================================================
    # Clear air cleanly inside Mausoleum nave & courtyard airspace (only within cleared zone;
    # exterior outside remains structure_void so hills/trees around the forecourt blend naturally)
    s.carve(9, 10, 8, 19, 22, 27)
    s.carve(3, 10, 29, 25, 16, 34)

    # Mausoleum ground floor slab (y=9)
    s.weathered_fill(8, 9, 7, 20, 9, 28, CRYPT_FLOOR, seed=301)

    # Main Gothic Nave Side Walls (West x=8, East x=20; z=7..27; y=10..17)
    for wall_x in (8, 20):
        s.weathered_fill(wall_x, 10, 7, wall_x, 11, 27, MAUSOLEUM_BASE, seed=310 + wall_x)
        s.weathered_fill(wall_x, 12, 7, wall_x, 17, 27, MAUSOLEUM_WALL, seed=320 + wall_x)

    # North Rear Gable Wall (z=7, x=8..20, y=10..17)
    s.weathered_fill(8, 10, 7, 20, 11, 7, MAUSOLEUM_BASE, seed=330)
    s.weathered_fill(8, 12, 7, 20, 17, 7, MAUSOLEUM_WALL, seed=331)

    # South Front Portico Wall (z=27..28, x=8..20, y=10..17) — monumental 2-block-thick facade!
    s.weathered_fill(8, 10, 27, 20, 11, 28, MAUSOLEUM_BASE, seed=340)
    s.weathered_fill(8, 12, 27, 20, 17, 28, MAUSOLEUM_WALL, seed=341)

    # -----------------------------------------------------------------------
    # Grand Descending Stone Staircase (x=12..16, z=20..27, y=2..9)
    # Carves cleanly down through Mausoleum floor into Subterranean Antechamber!
    # -----------------------------------------------------------------------
    for step in range(8):
        z_st = 20 + step      # 20 (y=2) -> 27 (y=9)
        y_st = 2 + step
        # Carve wide headroom from step up to y=17
        s.carve(12, y_st + 1, z_st, 16, 17, z_st)
        # Solid masonry support underneath each step
        for x in range(12, 17):
            for y_sub in range(1, y_st):
                s.set(x, y_sub, z_st, "minecraft:deepslate_bricks")
            # Walkable stair tread (facing=south ascends as you walk South +Z out of crypt!)
            stair_b = "minecraft:mossy_stone_brick_stairs" if x in (12, 16) and (step % 2 == 0) else "minecraft:deepslate_brick_stairs"
            s.set(x, y_st, z_st, f"{stair_b}[facing=south,half=bottom]")
        # Stepped dark parapet walls flanking the stairwell
        for x_side in (11, 17):
            s.set(x_side, y_st, z_st, "minecraft:polished_deepslate")
            if y_st + 1 <= 10:
                s.set(x_side, y_st + 1, z_st, "minecraft:deepslate_brick_wall")

    # Upper Mausoleum safety balustrade around the stairwell opening (y=10)
    for z in range(19, 27):
        s.set(11, 10, z, "minecraft:stone_brick_wall")
        s.set(17, 10, z, "minecraft:stone_brick_wall")
    for x in range(11, 18):
        s.set(x, 10, 19, "minecraft:stone_brick_wall")
    # Decorative corner stone bollards at stairwell rim
    for bx, bz in ((11, 19), (17, 19), (11, 26), (17, 26)):
        s.set(bx, 10, bz, "minecraft:chiseled_stone_bricks")
        s.set(bx, 11, bz, "minecraft:soul_lantern[hanging=false]")

    # Hanging cyan soul lanterns descending down the stairwell (visible from Portico!)
    s.set(CX, 16, 26, "minecraft:chain[axis=y]")
    s.set(CX, 15, 26, "minecraft:chain[axis=y]")
    s.set(CX, 14, 26, "minecraft:soul_lantern[hanging=true]")
    s.set(CX, 14, 23, "minecraft:chain[axis=y]")
    s.set(CX, 13, 23, "minecraft:chain[axis=y]")
    s.set(CX, 12, 23, "minecraft:soul_lantern[hanging=true]")
    s.set(CX, 11, 20, "minecraft:chain[axis=y]")
    s.set(CX, 10, 20, "minecraft:soul_lantern[hanging=true]")

    # -----------------------------------------------------------------------
    # Monumental Pointed Gothic Front Portico Archway (South Facade z=27..28)
    # -----------------------------------------------------------------------
    # Inner wide arch opening (x=12..16, y=10..16, pointed apex at y=16..17)
    s.gothic_arch(
        CX, 10, 27, width=5, height=7, axis="x", depth=1,
        block="minecraft:polished_deepslate",
        stair_block="minecraft:deepslate_brick_stairs",
        slab_block="minecraft:deepslate_brick_slab",
        fill_interior="minecraft:air",
        keystone_block="minecraft:chiseled_stone_bricks",
    )
    # Outer deeper recessed stone arch surround at z=28 (width=5, height=7 -> layered Gothic portal!)
    s.gothic_arch(
        CX, 10, 28, width=5, height=7, axis="x", depth=1,
        block="minecraft:stone_bricks",
        stair_block="minecraft:stone_brick_stairs",
        slab_block="minecraft:stone_brick_slab",
        fill_interior="minecraft:air",
        keystone_block="minecraft:chiseled_stone_bricks",
    )
    # Stepping buttressed corner piers flanking the South Portico (x=8..9 and x=19..20, z=28..29)
    for px_pair, side_out in (((8, 9), "west"), ((20, 19), "east")):
        px_out, px_in = px_pair
        # Heavy stone corner pier projecting forward to z=29
        for y in range(10, 18):
            s.set(px_out, y, 28, "minecraft:chiseled_stone_bricks" if y in (10, 17) else _stone_block(px_out, y, 28))
            if y <= 15:
                s.set(px_out, y, 29, "minecraft:chiseled_stone_bricks" if y == 10 else _stone_block(px_out, y, 29))
        s.set(px_out, 16, 29, "minecraft:stone_brick_stairs[facing=north,half=bottom]")
        s.set(px_out, 18, 28, "minecraft:stone_bricks")
        s.set(px_out, 19, 28, "minecraft:stone_brick_wall")
        s.set(px_out, 20, 28, "minecraft:iron_bars")
        # Side stepped pier toe on outer corner
        dx_o = -1 if side_out == "west" else 1
        s.set(px_out + dx_o, 10, 28, f"minecraft:mossy_stone_brick_stairs[facing={'east' if side_out == 'west' else 'west'},half=bottom]")
        s.set(px_out, 10, 30, "minecraft:mossy_stone_brick_stairs[facing=north,half=bottom]")
        # Inner portal jamb molding
        s.set(px_in, 10, 29, "minecraft:deepslate_brick_stairs[facing=north,half=bottom]")

    # Interior doorway arch & hanging sanctuary lanterns in upper Mausoleum chapel (z=8..18)
    s.set(CX, 20, 12, "minecraft:chain[axis=y]")
    s.set(CX, 19, 12, "minecraft:chain[axis=y]")
    s.set(CX, 18, 12, "minecraft:soul_lantern[hanging=true]")
    # Small memorial stone lectern/altar at the North end of upper Mausoleum chapel
    s.fill(12, 10, 8, 16, 10, 9, "minecraft:polished_deepslate_slab[type=bottom]")
    s.set(CX, 10, 8, "minecraft:chiseled_deepslate")
    s.set(CX, 11, 8, "minecraft:soul_lantern[hanging=false]")

    # -----------------------------------------------------------------------
    # 4 Pairs of Stepped Flying Buttresses + Corner Buttresses + Lancet Windows
    # -----------------------------------------------------------------------
    buttress_zs = [11, 15, 19, 23]
    for bz in buttress_zs:
        _build_stepped_buttress(s, 8, bz, "west")
        _build_stepped_buttress(s, 20, bz, "east")

    # Rear North corner buttresses (z=7)
    for px_c, side_c in ((8, "west"), (20, "east")):
        dx_c = -1 if side_c == "west" else 1
        face_in = "east" if side_c == "west" else "west"
        for y in range(10, 18):
            s.set(px_c, y, 7, "minecraft:chiseled_stone_bricks" if y in (10, 17) else _stone_block(px_c, y, 7))
            if y <= 15:
                s.set(px_c, y, 6, _stone_block(px_c, y, 6))
                s.set(px_c + dx_c, y, 7, _stone_block(px_c + dx_c, y, 7))
        s.set(px_c, 16, 6, "minecraft:stone_brick_stairs[facing=south,half=bottom]")
        s.set(px_c + dx_c, 16, 7, f"minecraft:stone_brick_stairs[facing={face_in},half=bottom]")
        s.set(px_c, 18, 7, "minecraft:stone_bricks")
        s.set(px_c, 19, 7, "minecraft:stone_brick_wall")
        s.set(px_c, 20, 7, "minecraft:iron_bars")
        # Rear corner hanging cyan soul lantern accent
        s.set(px_c + dx_c, 12, 6, "minecraft:soul_lantern[hanging=true]")

    # 5 Recessed Pointed Gothic Lancet Windows along EACH flank (z=9, 13, 17, 21, 25)
    window_zs = [9, 13, 17, 21, 25]
    for wz in window_zs:
        for wall_x in (8, 20):
            s.stained_window(
                wall_x, 12, wz, width=1, height=4, axis="z",
                pane_block="minecraft:cyan_stained_glass_pane",
                frame_stair="minecraft:polished_deepslate_stairs",
                sill_slab="minecraft:stone_brick_slab",
                mullion_block=None,
                arch_top=False,
            )
            # Pointed Gothic top hood & iron bar lattice in front of recessed glass
            s.set(wall_x, 16, wz, "minecraft:polished_deepslate_slab[type=top]")
            s.set(wall_x, 15, wz, "minecraft:iron_bars[north=true,south=true]")
            # Flanking beveled jamb stairs for deep Gothic window reveal
            out_dx = -1 if wall_x == 8 else 1
            s.set(wall_x + out_dx, 11, wz, "minecraft:stone_brick_slab[type=top]")

    # Rear North Lancet Rose/Triple Window (z=7, centered at CX=14)
    s.stained_window(
        CX, 12, 7, width=3, height=5, axis="x",
        pane_block="minecraft:cyan_stained_glass_pane",
        accent_pane="minecraft:light_blue_stained_glass_pane",
        frame_stair="minecraft:polished_deepslate_stairs",
        sill_slab="minecraft:stone_brick_slab",
        mullion_block="minecraft:iron_bars",
        arch_top=True,
    )

    # Crenellated Stone-Brick Parapets along both eaves (x=8 & x=20, y=18, z=7..27)
    for wall_x in (8, 20):
        for z in range(8, 28):
            if z in buttress_zs:
                continue  # Buttress pinnacle occupies this spot
            if z % 2 == 0:
                s.set(wall_x, 18, z, _stone_block(wall_x, 18, z))
                s.set(wall_x, 19, z, "minecraft:stone_brick_slab[type=bottom]")
            else:
                s.set(wall_x, 18, z, "minecraft:stone_brick_slab[type=bottom]")

    # -----------------------------------------------------------------------
    # Steep Pitched Gothic Deepslate Roof (y=17..24) + Stepped Parapet Gables
    # -----------------------------------------------------------------------
    # Steep ~55-degree Gothic roof spanning x=8..20 (inside parapet walls) from z=7..28
    # Profile across half-span dx = 0..6 from CX=14:
    #   dx=6 (x=8,20): wall eaves at y=17
    #   dx=5 (x=9,19): y=18 (stair) + y=17 backing
    #   dx=4 (x=10,18): y=19 (block) + y=20 (stair)
    #   dx=3 (x=11,17): y=21 (stair) + y=20 backing
    #   dx=2 (x=12,16): y=22 (block) + y=23 (stair) -> wait, let's check smooth 7-block pitch:
    # Let's make a crisp continuous stepped Gothic roof profile:
    roof_profile = [
        # (dx, y_base_block, y_top_stair)
        (5, 17, 18),  # x=9, 19
        (4, 18, 19),  # x=10, 18
        (3, 19, 20),  # x=11, 17
        (2, 20, 21),  # x=12, 16
        (1, 22, 23),  # x=13, 15 (steep Gothic upper pitch!)
    ]
    # First fill triangular gable walls at North (z=7) and South (z=28)
    for z_g in (7, 28):
        for dx, y_b, y_t in roof_profile:
            for side_sign in (-1, 1):
                gx = CX + side_sign * dx
                for y in range(17, y_t + 1):
                    s.set(gx, y, z_g, _stone_block(gx, y, z_g))
                # Stepped stone-brick parapet gable coping rising 1 block proud of roof!
                f_in = "east" if side_sign == -1 else "west"
                s.set(gx, y_t + 1, z_g, _stone_stair(gx, y_t + 1, z_g, f_in))
        # Center gable apex column + tall stone finial
        for y in range(17, 25):
            s.set(CX, y, z_g, _stone_block(CX, y, z_g))
        s.set(CX, 25, z_g, "minecraft:chiseled_stone_bricks")
        s.set(CX, 26, z_g, "minecraft:stone_brick_wall")
        s.set(CX, 27, z_g, "minecraft:iron_bars")

    # Pointed upper gable lancet window on South front facade (above portico!) & North facade
    for z_g in (7, 28):
        s.set(CX, 19, z_g, "minecraft:cyan_stained_glass_pane[east=true,west=true]")
        s.set(CX, 20, z_g, "minecraft:iron_bars[east=true,west=true]")
        s.set(CX, 21, z_g, "minecraft:cyan_stained_glass_pane[east=true,west=true]")
        s.set(CX, 22, z_g, "minecraft:polished_deepslate_slab[type=top]")
        s.set(CX, 18, z_g, "minecraft:stone_brick_slab[type=top]")

    # Fill dark weathered deepslate roof slopes between the two stepped parapet gables (z=8..27)
    for z in range(8, 28):
        # Carve tall vaulted interior attic space cleanly under the steep roof
        s.carve(10, 17, z, 18, 21, z)
        for dx, y_b, y_t in roof_profile:
            for side_sign in (-1, 1):
                rx = CX + side_sign * dx
                f_in = "east" if side_sign == -1 else "west"
                f_out = "west" if side_sign == -1 else "east"
                s.set(rx, y_b, z, _roof_block(rx, y_b, z))
                s.set(rx, y_t, z, _roof_stair(rx, y_t, z, f_in, "bottom"))
                # For dx=1 steep step, fill intermediate block so no gap
                if y_t - y_b >= 1 and dx == 1:
                    s.set(rx, 21, z, _roof_block(rx, 21, z))
                # Underside corbel soffit along interior vault ribs
                if z in buttress_zs:
                    s.set(rx, y_b - 1, z, f"minecraft:deepslate_brick_stairs[facing={f_out},half=top]", overwrite=False)
        # Roof ridge beam (x=14, y=23..24)
        s.set(CX, 23, z, _roof_block(CX, 23, z))
        s.set(CX, 24, z, "minecraft:deepslate_tile_slab[type=bottom]")
        # Iron-bar Gothic ridge cresting along entire roof spine!
        s.set(CX, 25, z, "minecraft:iron_bars[north=true,south=true]")

    # Subtle weathered moss flecks on roof slopes (like Reference Image 1)
    for z in (10, 14, 21, 25):
        s.set(9, 18, z, "minecraft:mossy_cobblestone_stairs[facing=east,half=bottom]")
        s.set(19, 18, z, "minecraft:mossy_cobblestone_stairs[facing=west,half=bottom]")

    # -----------------------------------------------------------------------
    # Tall Pointed Central Bell/Moon Spire (centered at CX=14, z=17, y=23..35)
    # Rises 11+ blocks above the roof ridge with open belfry & hanging soul lanterns!
    # -----------------------------------------------------------------------
    sz_c = 17
    # Stone belfry base (3x3 footprint x=13..15, z=16..18, y=23..26)
    s.weathered_fill(13, 23, 16, 15, 24, 18, MAUSOLEUM_WALL, seed=401)
    # Open belfry lantern chamber (y=25..26) with 4 corner stone pillars + iron bars + bell/soul lantern
    s.carve(13, 25, 16, 15, 26, 18)
    for bx in (13, 15):
        for bz in (16, 18):
            s.set(bx, 25, bz, "minecraft:stone_brick_wall")
            s.set(bx, 26, bz, "minecraft:stone_bricks")
    # Hanging golden bell / glowing cyan soul lantern inside belfry
    s.set(CX, 26, sz_c, "minecraft:chain[axis=y]")
    s.set(CX, 25, sz_c, "minecraft:soul_lantern[hanging=true]")

    # Flared dark deepslate spire eaves skirt (5x5 cross at y=27)
    s.fill(13, 27, 16, 15, 27, 18, "minecraft:deepslate_tiles")
    for dx in (-1, 0, 1):
        s.set(CX + dx, 27, sz_c - 2, "minecraft:deepslate_tile_stairs[facing=south,half=bottom]")
        s.set(CX + dx, 27, sz_c + 2, "minecraft:deepslate_tile_stairs[facing=north,half=bottom]")
    for dz in (-1, 0, 1):
        s.set(CX - 2, 27, sz_c + dz, "minecraft:deepslate_tile_stairs[facing=east,half=bottom]")
        s.set(CX + 2, 27, sz_c + dz, "minecraft:deepslate_tile_stairs[facing=west,half=bottom]")
    # Corner stair eaves
    for sx_e, sz_e, f_e in (
        (CX - 2, sz_c - 2, "east"), (CX + 2, sz_c - 2, "west"),
        (CX - 2, sz_c + 2, "east"), (CX + 2, sz_c + 2, "west"),
    ):
        s.set(sx_e, 27, sz_e, "minecraft:deepslate_tile_slab[type=bottom]")

    # Steep tapered dark spire body (y=28..32)
    # y=28: 3x3 with corner stairs
    s.set(CX, 28, sz_c, "minecraft:deepslate_tiles")
    s.set(CX - 1, 28, sz_c, "minecraft:deepslate_tile_stairs[facing=east,half=bottom]")
    s.set(CX + 1, 28, sz_c, "minecraft:deepslate_tile_stairs[facing=west,half=bottom]")
    s.set(CX, 28, sz_c - 1, "minecraft:deepslate_tile_stairs[facing=south,half=bottom]")
    s.set(CX, 28, sz_c + 1, "minecraft:deepslate_tile_stairs[facing=north,half=bottom]")
    for cx_c in (CX - 1, CX + 1):
        for cz_c in (sz_c - 1, sz_c + 1):
            s.set(cx_c, 28, cz_c, "minecraft:deepslate_tile_slab[type=bottom]")

    # y=29: compact cross
    s.set(CX, 29, sz_c, "minecraft:deepslate_tiles")
    s.set(CX - 1, 29, sz_c, "minecraft:deepslate_tile_wall")
    s.set(CX + 1, 29, sz_c, "minecraft:deepslate_tile_wall")
    s.set(CX, 29, sz_c - 1, "minecraft:deepslate_tile_wall")
    s.set(CX, 29, sz_c + 1, "minecraft:deepslate_tile_wall")

    # y=30..32: needle shaft
    s.set(CX, 30, sz_c, "minecraft:deepslate_tiles")
    s.set(CX, 31, sz_c, "minecraft:deepslate_tile_wall")
    s.set(CX, 32, sz_c, "minecraft:deepslate_tile_wall")

    # Ornate iron-bar Gothic moon/cross finial (y=33..35) with hanging twin cyan soul lanterns!
    s.set(CX, 33, sz_c, "minecraft:iron_bars[east=true,west=true]")
    s.set(CX - 1, 33, sz_c, "minecraft:iron_bars[east=true,west=true]")
    s.set(CX + 1, 33, sz_c, "minecraft:iron_bars[east=true,west=true]")
    s.set(CX, 34, sz_c, "minecraft:iron_bars")
    s.set(CX, 35, sz_c, "minecraft:lightning_rod")
    # Twin soul lanterns dangling on chains from spire crossbars (hero blueprint signature!)
    s.set(CX - 1, 32, sz_c, "minecraft:chain[axis=y]")
    s.set(CX - 1, 31, sz_c, "minecraft:soul_lantern[hanging=true]")
    s.set(CX + 1, 32, sz_c, "minecraft:chain[axis=y]")
    s.set(CX + 1, 31, sz_c, "minecraft:soul_lantern[hanging=true]")

    # =======================================================================
    # PART 5: MOSSY COBBLED FORECOURT, LOW WALLS, IRON RAILINGS & LAMP POSTS
    # =======================================================================
    # Natural grass/moss turf cap over subterranean Crypt areas outside the Mausoleum
    # and courtyard (so zero flat gray stone rectangles poke out of forest grass!)
    GRASS_TURF = [
        ("minecraft:grass_block", 0.58),
        ("minecraft:moss_block", 0.24),
        ("minecraft:coarse_dirt", 0.12),
        ("minecraft:mossy_cobblestone", 0.06),
    ]
    s.weathered_fill(1, 9, 1, 25, 9, 5, GRASS_TURF, seed=495)
    s.weathered_fill(1, 9, 6, 3, 9, 17, GRASS_TURF, seed=496)
    s.weathered_fill(25, 9, 6, 25, 9, 17, GRASS_TURF, seed=497)

    # Cobbled courtyard paving wrapping front (z=28..33) & side walkways around buttresses (x=3..25)
    s.weathered_fill(3, 9, 28, 25, 9, 33, FORECOURT_PAVING, seed=501)
    # Narrow mossy cobbled side walkways & rear path around the Mausoleum
    s.weathered_fill(4, 9, 6, 7, 9, 28, FORECOURT_PAVING, seed=502)
    s.weathered_fill(21, 9, 6, 24, 9, 28, FORECOURT_PAVING, seed=503)
    s.weathered_fill(7, 9, 5, 21, 9, 6, FORECOURT_PAVING, seed=504)

    # Low stone-brick perimeter courtyard wall (y=10) + iron-bar railings (y=11)
    # Front courtyard wall at z=33 (left x=3..10, right x=18..25; wide entry opening x=11..17)
    for x in list(range(3, 11)) + list(range(18, 26)):
        s.set(x, 10, 33, _stone_block(x, 10, 33))
        if x not in (3, 10, 18, 25):
            s.set(x, 11, 33, "minecraft:iron_bars[east=true,west=true]")

    # Side courtyard walls along x=3 and x=25 from z=25..33 (wrapping around front courtyard)
    for wall_x in (3, 25):
        for z in range(25, 34):
            s.set(wall_x, 10, z, _stone_block(wall_x, 10, z))
            if z not in (25, 29, 33):
                s.set(wall_x, 11, z, "minecraft:iron_bars[north=true,south=true]")
        # Heavy stone perimeter pillars at corners & mid-posts
        for pz in (25, 29, 33):
            s.set(wall_x, 10, pz, "minecraft:chiseled_stone_bricks")
            s.set(wall_x, 11, pz, _stone_block(wall_x, 11, pz))
            s.set(wall_x, 12, pz, "minecraft:stone_brick_slab[type=bottom]")

    # Side courtyard exit stairs (East & West flanks at z=29..31? Keep West & East continuous,
    # add low mossy stepped side-entry cheek at East x=25, z=27 for organic asymmetry like ref!)
    s.set(25, 10, 27, "minecraft:mossy_stone_brick_stairs[facing=west,half=bottom]")
    s.set(25, 11, 27, "minecraft:air")
    s.set(26, 9, 27, "minecraft:mossy_cobblestone")

    # Wide Grand Forecourt Entry Steps at z=34 (x=11..17) + side flank step at x=26? Keep clean front steps!
    for x in range(11, 18):
        s.set(x, 9, 34, _stone_stair(x, 9, 34, "north", "bottom"))
        s.set(x, 8, 34, "minecraft:mossy_cobblestone")
    # Flanking low cheek plinths beside front steps
    for sx_c in (10, 18):
        s.set(sx_c, 9, 34, "minecraft:mossy_stone_bricks")
        s.set(sx_c, 10, 34, "minecraft:stone_brick_slab[type=bottom]")

    # Twin Ornate Gothic Lantern Lamp Posts flanking forecourt entry (x=10 & x=18, z=33)
    # Matching Reference Image 1: each holds BOTH a warm lantern AND a cyan soul lantern!
    for lx, warm_dx, soul_dx in ((10, -1, 1), (18, 1, -1)):
        s.set(lx, 10, 33, "minecraft:chiseled_stone_bricks")
        s.set(lx, 11, 33, "minecraft:stone_brick_wall")
        s.set(lx, 12, 33, "minecraft:iron_bars")
        s.set(lx, 13, 33, "minecraft:iron_bars")
        s.set(lx, 14, 33, "minecraft:iron_bars[east=true,west=true]")
        s.set(lx + warm_dx, 14, 33, "minecraft:iron_bars[east=true,west=true]")
        s.set(lx + soul_dx, 14, 33, "minecraft:iron_bars[east=true,west=true]")
        s.set(lx, 15, 33, "minecraft:iron_bars")
        # Dual warm + soul lanterns hanging from crossbar
        s.set(lx + warm_dx, 13, 33, "minecraft:lantern[hanging=true]")
        s.set(lx + soul_dx, 13, 33, "minecraft:soul_lantern[hanging=true]")

    # Road start anchor right in front of the grand forecourt steps (z=35, y=GROUND_Y=10)
    s.set(CX, 9, 35, "minecraft:mossy_cobblestone")
    s.set(CX - 1, 9, 35, "minecraft:cobblestone")
    s.set(CX + 1, 9, 35, "minecraft:mossy_cobblestone")
    s.anchor("road_start", CX, GROUND_Y, 35, facing="south")

    # =======================================================================
    # PART 6: ORGANIC GOTHIC WEATHERING (MOSS, BUSHES & DELICATE VINES)
    # =======================================================================
    # Subtle mossy patches & low overgrown bush tufts tucked between buttresses at base (y=10)
    moss_spots = [
        (7, 10, 9), (6, 10, 13), (7, 10, 17), (6, 10, 21), (7, 10, 25),
        (21, 10, 9), (22, 10, 13), (21, 10, 17), (22, 10, 21), (21, 10, 25),
        (4, 10, 34), (24, 10, 34),
    ]
    for mx, my, mz in moss_spots:
        if s.get(mx, my, mz) is None or s.get(mx, my, mz)[0] == "minecraft:air":
            s.set(mx, my, mz, "minecraft:moss_block" if (mx + mz) % 2 == 0 else "minecraft:spruce_leaves[persistent=true]")
            s.set(mx, my - 1, mz, "minecraft:moss_block", overwrite=False)

    # Moss carpet flecks around courtyard edge & buttress feet (flat organic moss without blocky bulk)
    for mx, mz in (
        (5, 30), (6, 32), (22, 31), (23, 32), (5, 16), (23, 18),
        (7, 13), (7, 21), (21, 13), (21, 21), (9, 30), (19, 30),
    ):
        if s.get(mx, 10, mz) is None or s.get(mx, 10, mz)[0] == "minecraft:air":
            s.set(mx, 10, mz, "minecraft:moss_carpet")

    # Delicate creeping vines (short 2-block wisps tucked into wall corners so they enhance
    # without obscuring the Gothic buttress silhouette)
    vine_runs = [
        (7, 26, "east", 14, 15),
        (7, 14, "east", 13, 14),
        (21, 24, "west", 14, 15),
        (21, 12, "west", 13, 14),
        (9, 29, "north", 15, 16),
        (19, 29, "north", 14, 15),
    ]
    for vx, vz, dir_prop, y_lo, y_hi in vine_runs:
        for vy in range(y_lo, y_hi + 1):
            cur = s.get(vx, vy, vz)
            if cur is None or cur[0] == "minecraft:air":
                s.set(vx, vy, vz, f"minecraft:vine[{dir_prop}=true]")

    return s


def main() -> int:
    struct = build_starting_crypt()

    nbt_path = ROOT / "pack" / "kubejs" / "data" / "abyssal" / "structures" / "starting_crypt.nbt"
    manifest_path = ROOT / "tools" / "structures" / "manifests" / "starting_crypt.json"
    preview_path = ROOT / "tools" / "structures" / "out" / "starting_crypt_preview.png"

    rep = struct.save_nbt(nbt_path, validate=True)
    struct.save_manifest(
        manifest_path,
        structure_id="abyssal:starting_crypt",
        extra={"ground_y": GROUND_Y},
    )
    # Render 4-angle inspection sheet with Z-slice at z=14 (just inside the Seal Door)
    # so the entire subterranean Crypt Hall (7 barred alcoves + central dais + 7 moon coffins
    # + East Tally Wall + twin plinth chests) AND the Mausoleum above are wide open!
    render_preview(
        nbt_path,
        preview_path,
        title="STARTING CRYPT & GOTHIC MAUSOLEUM",
        manifest_path=manifest_path,
        cut_axis="z",
        cut_pos=13,
        front="south",
    )

    print(f"[starting_crypt] PASS={rep['ok']} size={rep['size']} solid={rep['solid_count']} air={rep['air_count']} palette={rep['palette_size']} anchors={len(struct.anchors)}")
    if rep["warnings"]:
        for w in rep["warnings"]:
            print(f"  WARN: {w}")
    return 0 if rep["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
