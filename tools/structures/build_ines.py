"""
Build `ines_sanctuary.nbt` — Ines's Frozen Nordic Snow Cabin, Crystalline Nyxar Ice Shrine & Frozen Pond.

Dimensions: 31 x 23 x 25  (ground_y=4)
Reference: ines_frozen_nordic_sanctuary_shrine blueprint.
"""

from __future__ import annotations

import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))

from nbt_builder import VoxelStructure  # noqa: E402
from voxel_preview import render_preview  # noqa: E402


COBBLE_FOUND = [
    ("minecraft:cobblestone", 0.42),
    ("minecraft:andesite", 0.24),
    ("minecraft:stone_bricks", 0.20),
    ("minecraft:mossy_cobblestone", 0.14),
]

CHIMNEY_STONE = [
    ("minecraft:cobblestone", 0.44),
    ("minecraft:andesite", 0.24),
    ("minecraft:stone_bricks", 0.20),
    ("minecraft:cracked_stone_bricks", 0.12),
]

ROOF_SLATE = [
    ("minecraft:cobbled_deepslate", 0.44),
    ("minecraft:deepslate_tiles", 0.34),
    ("minecraft:deepslate_bricks", 0.22),
]

ICE_CRYSTAL = [
    ("minecraft:blue_ice", 0.48),
    ("minecraft:packed_ice", 0.38),
    ("minecraft:ice", 0.14),
]

SHRINE_STONE = [
    ("minecraft:polished_deepslate", 0.45),
    ("minecraft:deepslate_bricks", 0.35),
    ("minecraft:cracked_deepslate_bricks", 0.20),
]

PATH_MIX = [
    ("minecraft:cobblestone", 0.34),
    ("minecraft:gravel", 0.26),
    ("minecraft:andesite", 0.20),
    ("minecraft:snow_block", 0.20),
]


def _build_terrain_and_pond(s: VoxelStructure) -> None:
    """Organic snow-covered terrain apron (y=1..4) with frozen pond & stepping-stone path."""
    # Organic rounded elliptical island footprint so outer corners stay structure_void
    for x in range(1, 30):
        for z in range(1, 24):
            nx = (x - 15.0) / 14.5
            nz = (z - 12.0) / 11.8
            # Slight organic wobble
            r = (nx * nx + nz * nz) - 0.10 * math.sin(x * 0.45 + z * 0.35)
            if r > 1.06:
                continue

            # Check if inside the foreground frozen pond (x=11..22, z=18..23)
            pd = math.hypot((x - 16.5) / 5.4, (z - 20.6) / 2.8)
            in_pond = pd < 1.0

            # Foundation layers
            y_bot = 1 if r < 0.85 else 2
            for y in range(y_bot, 4):
                if y == 1:
                    s.weathered_fill(x, y, z, x, y, z, [("minecraft:stone", 0.65), ("minecraft:cobbled_deepslate", 0.35)])
                elif y == 2:
                    s.set(x, y, z, "minecraft:stone" if in_pond else "minecraft:dirt")
                elif y == 3:
                    if in_pond:
                        s.set(x, y, z, "minecraft:packed_ice")
                    else:
                        s.set(x, y, z, "minecraft:dirt")

            # Surface layer (y=4)
            if in_pond:
                if pd < 0.55:
                    s.set(x, 4, z, "minecraft:blue_ice")
                elif pd < 0.82:
                    s.set(x, 4, z, "minecraft:packed_ice")
                else:
                    s.set(x, 4, z, "minecraft:ice")
            else:
                s.set(x, 4, z, "minecraft:snow_block")
                if r < 0.92 and (x * 11 + z * 17) % 5 == 0:
                    s.set(x, 5, z, f"minecraft:snow[layers={1 + (x + z) % 2}]")

    # Rocky snow-dusted boulders along the frozen pond rim
    for bx, bz, bh in [(11, 19, 1), (12, 18, 1), (11, 20, 0), (21, 18, 1), (22, 19, 0), (20, 17, 1)]:
        s.weathered_fill(bx, 4, bz, bx, 4 + bh, bz, COBBLE_FOUND)
        s.set(bx, 5 + bh, bz, "minecraft:snow[layers=2]")

    # Snow-dusted stepping-stone path connecting Cabin Porch (10,17) -> Bridge (16,17) -> Shrine (24,14)
    path_pts = [
        (9, 17), (10, 17), (11, 17), (12, 17), (13, 17), (14, 17),
        (10, 18), (11, 18), (12, 16), (13, 16),
        (18, 16), (19, 16), (20, 15), (21, 15), (22, 15), (23, 14), (24, 14),
        (21, 14), (22, 14), (23, 15),
    ]
    for px, pz in path_pts:
        s.weathered_fill(px, 4, pz, px, 4, pz, PATH_MIX)
        if s.get(px, 5, pz) is not None and s.get(px, 5, pz)[0] == "minecraft:snow":
            s.set(px, 5, pz, None)

    # Small Wooden Footbridge across the pond's northern neck (x=15..18, z=17..18)
    for x in range(15, 19):
        for z in (17, 18):
            if x in (15, 18):
                s.set(x, 5, z, "minecraft:spruce_slab[type=bottom]")
            else:
                s.set(x, 5, z, "minecraft:spruce_planks")
        if x in (15, 18):
            s.set(x, 4, 17, "minecraft:spruce_log[axis=y]")
            s.set(x, 4, 18, "minecraft:spruce_log[axis=y]")
    # Footbridge low spruce railings
    for x in (15, 16, 17, 18):
        s.set(x, 6, 18, "minecraft:spruce_fence")
    s.set(15, 6, 17, "minecraft:spruce_fence")
    s.set(18, 6, 17, "minecraft:spruce_fence")


def _assert_room_headroom(
    s: VoxelStructure,
    room_name: str,
    x0: int,
    x1: int,
    z0: int,
    z1: int,
    floor_y: int,
    min_clear: int = 4,
) -> tuple[int, int, int]:
    """Assert every walkable floor tile has >= min_clear contiguous air blocks directly above it."""
    walkable = 0
    min_found = 999
    max_found = 0
    failures: list[str] = []
    for x in range(x0, x1 + 1):
        for z in range(z0, z1 + 1):
            fl = s.get(x, floor_y, z)
            if fl is None or fl[0] == "minecraft:air":
                continue
            b1 = s.get(x, floor_y + 1, z)
            if b1 is None:
                continue
            is_air = b1[0] == "minecraft:air"
            is_carpet = b1[0].endswith("_carpet")
            if not (is_air or is_carpet):
                continue
            walkable += 1
            start_y = floor_y + 2 if is_carpet else floor_y + 1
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
                failures.append(f"({x},{floor_y},{z})={clear}<{min_clear} hit {s.get(x, start_y + clear, z)}@y={start_y + clear}")
    if walkable == 0:
        raise AssertionError(f"[{s.name}/{room_name}] 0 walkable tiles at y={floor_y}")
    if failures:
        raise AssertionError(f"[{s.name}/{room_name}] Headroom FAILED: {'; '.join(failures[:6])}")
    return walkable, min_found, max_found


def _build_nordic_cabin(s: VoxelStructure) -> None:
    """Ines's Soaring Vaulted Nordic Snow Cabin (x=5..15, z=5..16, 6-11 block vaulted timber rafters!)."""
    # Main cabin core: x=6..14, z=5..14 (9 wide x 10 deep), floor at y=5, solid timber walls y=6..10
    s.weathered_fill(5, 4, 5, 15, 4, 15, COBBLE_FOUND)
    s.weathered_fill(6, 5, 5, 14, 5, 14, COBBLE_FOUND)
    # Cabin interior warm spruce floor at y=5 & explicit soaring air interior (y=6..16)
    s.fill(7, 5, 6, 13, 5, 13, "minecraft:spruce_planks")
    s.carve(7, 6, 6, 13, 16, 13)

    # Solid Timber Walls (y=6..10 — full 5 blocks high, sealing cleanly against the A-frame eaves!)
    for y in range(6, 11):
        for x in range(6, 15):
            for z in range(5, 15):
                on_x = x in (6, 14)
                on_z = z in (5, 14)
                if not (on_x or on_z):
                    continue
                is_post = (x in (6, 10, 14) and on_z) or (z in (5, 9, 14) and on_x)
                if is_post and not (x == 10 and z == 14 and y in (6, 7)):
                    s.set(x, y, z, "minecraft:stripped_spruce_log[axis=y]" if y > 6 else "minecraft:spruce_log[axis=y]")
                elif y == 10:
                    s.set(x, y, z, "minecraft:spruce_log[axis=x]" if on_z else "minecraft:spruce_log[axis=z]")
                else:
                    blk = "minecraft:spruce_planks" if ((x + y + z) % 4 != 0) else "minecraft:stripped_spruce_wood"
                    s.set(x, y, z, blk)

    # Front doorway facing South (+Z) at x=10, z=14, y=6..7 with carved transom above
    s.carve(10, 6, 14, 10, 7, 15)
    s.door(10, 6, 14, "minecraft:spruce_door", facing="south")
    s.set(10, 8, 14, "minecraft:spruce_stairs[facing=north,half=top]")
    s.set(10, 9, 14, "minecraft:yellow_stained_glass_pane[east=true,west=true]")

    # Taller Framed Warm Windows with solid sills at y=6 and spruce shutters!
    # Front windows flanking door (y=7..8, solid wall y=6 below!)
    for wx in (8, 12):
        s.set(wx, 6, 14, "minecraft:spruce_planks")
        s.set(wx, 7, 14, "minecraft:yellow_stained_glass_pane[east=true,west=true]")
        s.set(wx, 8, 14, "minecraft:glass_pane[east=true,west=true]")
        s.set(wx - 1 if wx == 8 else wx + 1, 7, 15, "minecraft:spruce_trapdoor[facing=south,half=bottom,open=true]", overwrite=False)
        s.set(wx - 1 if wx == 8 else wx + 1, 8, 15, "minecraft:spruce_trapdoor[facing=south,half=bottom,open=true]", overwrite=False)
    # East & Back warm framed windows (y=7..8, solid wall y=6 below!)
    for wz in (7, 11):
        s.set(14, 6, wz, "minecraft:spruce_planks")
        s.set(14, 7, wz, "minecraft:yellow_stained_glass_pane[north=true,south=true]")
        s.set(14, 8, wz, "minecraft:glass_pane[north=true,south=true]")
        s.set(15, 6, wz, "minecraft:spruce_stairs[facing=west,half=top]")
    for wx in (8, 12):
        s.set(wx, 6, 5, "minecraft:spruce_planks")
        s.set(wx, 7, 5, "minecraft:yellow_stained_glass_pane[east=true,west=true]")
        s.set(wx, 8, 5, "minecraft:glass_pane[east=true,west=true]")

    # Wrapped South & West Timber Porch (deck at y=5)
    for x in range(5, 16):
        s.weathered_fill(x, 4, 15, x, 4, 16, COBBLE_FOUND)
        s.set(x, 5, 15, "minecraft:spruce_planks")
        s.set(x, 5, 16, "minecraft:spruce_planks")
    for sx in (9, 10, 11):
        s.set(sx, 5, 16, "minecraft:spruce_stairs[facing=north,half=bottom]")
        s.set(sx, 4, 17, "minecraft:cobblestone")
    s.set(8, 5, 16, "minecraft:cobblestone_stairs[facing=north,half=bottom]")
    s.set(12, 5, 16, "minecraft:cobblestone_stairs[facing=north,half=bottom]")

    # Porch fence railings & corner lantern posts
    for x in (5, 6, 7, 13, 14, 15):
        s.set(x, 6, 16, "minecraft:spruce_fence")
    for px in (5, 8, 12, 15):
        s.set(px, 6, 16, "minecraft:spruce_fence")
        s.set(px, 7, 16, "minecraft:lantern[hanging=false]")
    for px in (5, 15):
        for py in range(6, 10):
            s.set(px, py, 15, "minecraft:spruce_log[axis=y]")

    # West Firewood Lean-To Porch (x=4..5, z=10..15)
    for z in range(10, 16):
        s.weathered_fill(4, 4, z, 5, 4, z, COBBLE_FOUND)
        s.set(4, 5, z, "minecraft:spruce_planks")
        s.set(5, 5, z, "minecraft:spruce_planks")
        if z in (10, 15):
            for y in range(6, 10):
                s.set(4, y, z, "minecraft:spruce_log[axis=y]")
        else:
            s.set(4, 6, z, "minecraft:spruce_fence")
        s.set(4, 10, z, "minecraft:spruce_slab[type=bottom]")
        s.set(5, 10, z, "minecraft:spruce_slab[type=top]")
        if z % 2 == 0:
            s.set(4, 11, z, "minecraft:snow[layers=1]", overwrite=False)
    for z in range(11, 15):
        s.set(5, 6, z, "minecraft:spruce_log[axis=x]" if z % 2 == 0 else "minecraft:oak_log[axis=x]")
        if z in (12, 13):
            s.set(5, 7, z, "minecraft:spruce_log[axis=x]")

    # DRAMATIC STEEP NORDIC A-FRAME ROOF (ridge along Z, x=4..16, z=4..16, y=10..19)
    # Wall top is y=10 -> dx=4 sits directly at y=11 (ZERO gap!) and interior rafters soar to y=17!
    roof_profile = [
        (6, 10, False),  # eaves overhang stair at y=10
        (5, 10, True),   # full block y=10, stair y=11
        (4, 11, True),   # wall-cap block y=11, stair y=12 (seals cleanly onto y=10 wall!)
        (3, 13, True),   # full block y=13, stair y=14 (clear air y=6..12 = 7 blocks!)
        (2, 14, True),   # full block y=14, stair y=15 (clear air y=6..13 = 8 blocks!)
        (1, 16, True),   # full block y=16, stair y=17 (clear air y=6..15 = 10 blocks!)
    ]
    # Fill front & back triangular gable end walls at z=5 and z=14 first
    for gx in range(7, 14):
        dx = abs(gx - 10)
        y_gable_top = 18 - dx * 2 + (1 if dx >= 3 else 0)
        for gy in range(11, min(19, y_gable_top + 1)):
            for gz in (5, 14):
                blk = "minecraft:stripped_spruce_log[axis=y]" if gx == 10 else "minecraft:spruce_planks"
                s.set(gx, gy, gz, blk)
            for iz in range(6, 14):
                s.set(gx, gy, iz, "minecraft:air")

    # Place steep roof rafters: spruce bargeboards on outer gable ends (z=4, 15), weathered deepslate between!
    for z in range(4, 16):
        is_gable_trim = z in (4, 15)
        for dx, y_lvl, has_block in roof_profile:
            for side, f_in, f_out in [(-1, "east", "west"), (1, "west", "east")]:
                rx = 10 + side * dx
                stair_id = "minecraft:spruce_stairs" if is_gable_trim else (
                    "minecraft:deepslate_tile_stairs" if ((rx + z) % 2 == 0) else "minecraft:cobbled_deepslate_stairs"
                )
                if has_block:
                    if is_gable_trim:
                        s.set(rx, y_lvl, z, "minecraft:spruce_planks")
                    else:
                        s.weathered_fill(rx, y_lvl, z, rx, y_lvl, z, ROOF_SLATE)
                    s.set(rx, y_lvl + 1, z, f"{stair_id}[facing={f_in},half=bottom]")
                    if is_gable_trim and y_lvl - 1 >= 10:
                        s.set(rx, y_lvl - 1, z, f"minecraft:spruce_stairs[facing={f_out},half=top]", overwrite=False)
                else:
                    s.set(rx, y_lvl, z, f"{stair_id}[facing={f_in},half=bottom]")

                # Snow blankets on roof slopes
                if not is_gable_trim and dx >= 2:
                    snow_y = y_lvl + (2 if has_block else 1)
                    if (rx * 3 + z * 5) % 4 != 0:
                        layers = 2 if dx in (2, 4, 5) else 1
                        s.set(rx, snow_y, z, f"minecraft:snow[layers={layers}]", overwrite=False)

        # Ridge beam at x=10
        s.set(10, 18, z, "minecraft:spruce_log[axis=z]" if not is_gable_trim else "minecraft:spruce_planks")
        if not is_gable_trim:
            s.set(10, 19, z, "minecraft:snow[layers=2]" if z % 2 == 0 else "minecraft:spruce_slab[type=bottom]")

    # Protruding Crossed Nordic Roof Rafters (Viking gable horns!) at z=4 and z=15
    for gz in (4, 15):
        s.set(10, 19, gz, "minecraft:spruce_planks")
        s.set(9, 20, gz, "minecraft:spruce_stairs[facing=east,half=top]")
        s.set(11, 20, gz, "minecraft:spruce_stairs[facing=west,half=top]")
        for ix, iy in [(4, 9), (5, 9), (16, 9), (15, 9)]:
            if s.get(ix, iy, gz) is None:
                s.set(ix, iy, gz, "minecraft:pointed_dripstone[vertical_direction=down,thickness=tip]")

    # Exposed Soaring Vaulted Timber Rafter Trusses inside the cabin (z=7, 10, 13)!
    # Leaves >= 6-7 full blocks clear below every truss!
    for tz in (7, 10, 13):
        s.set(7, 12, tz, "minecraft:dark_oak_stairs[facing=west,half=top]")
        s.set(13, 12, tz, "minecraft:dark_oak_stairs[facing=east,half=top]")
        s.set(8, 13, tz, "minecraft:dark_oak_stairs[facing=west,half=top]")
        s.set(12, 13, tz, "minecraft:dark_oak_stairs[facing=east,half=top]")
        for rx in (9, 10, 11):
            s.set(rx, 14, tz, "minecraft:dark_oak_slab[type=top]")

    # Upper Gable Attic Warm Window (South z=14, North z=5)
    for gz in (5, 14):
        s.set(10, 12, gz, "minecraft:yellow_stained_glass_pane")
        s.set(10, 13, gz, "minecraft:yellow_stained_glass_pane")
        s.set(10, 11, gz, "minecraft:spruce_slab[type=top]")

    # TALL SMOKING STONE HEARTH CHIMNEY (West side x=5..6, z=7..9, rising from y=4 to y=20!)
    for y in range(4, 20):
        if y <= 11:
            s.weathered_fill(5, y, 7, 6, y, 9, CHIMNEY_STONE)
        elif y <= 15:
            s.weathered_fill(5, y, 7, 6, y, 8, CHIMNEY_STONE)
            if y == 12:
                s.set(5, y, 9, "minecraft:cobblestone_stairs[facing=north,half=bottom]")
        else:
            s.weathered_fill(5, y, 8, 5, y, 8, CHIMNEY_STONE)
            if y == 16:
                s.set(6, y, 8, "minecraft:cobblestone_stairs[facing=west,half=bottom]")
    s.set(5, 20, 8, "minecraft:campfire[facing=south,lit=true,signal_fire=true]")
    for dx, dz, f in [(-1, 0, "west"), (1, 0, "east"), (0, -1, "north"), (0, 1, "south")]:
        s.set(5 + dx, 20, 8 + dz, f"minecraft:spruce_trapdoor[facing={f},half=bottom,open=true]", overwrite=False)

    # COZY FURNISHED CABIN INTERIOR (floor y=5, standing y=6, soaring 6-11 blocks clear!)
    # Stone Hearth Fireplace & Carved Mantel inside West wall (x=6..7, z=7..9)
    s.set(6, 6, 8, "minecraft:campfire[facing=east,lit=true,signal_fire=false]")
    s.set(6, 7, 8, "minecraft:iron_bars[north=true,south=true]")
    s.set(7, 6, 7, "minecraft:stone_brick_stairs[facing=west,half=bottom]")
    s.set(7, 6, 9, "minecraft:stone_brick_stairs[facing=west,half=bottom]")
    s.set(7, 7, 7, "minecraft:stone_bricks")
    s.set(7, 7, 9, "minecraft:stone_bricks")
    s.set(7, 8, 7, "minecraft:spruce_slab[type=bottom]")
    s.set(6, 8, 8, "minecraft:stone_brick_stairs[facing=west,half=top]")
    s.set(7, 8, 9, "minecraft:spruce_slab[type=bottom]")
    s.set(7, 7, 8, "minecraft:air")
    # Warm wool carpet in cabin center
    for x in range(8, 12):
        for z in range(8, 12):
            s.set(x, 6, z, "minecraft:light_blue_carpet" if (x + z) % 2 == 0 else "minecraft:white_carpet")
    # Ines's Cozy Bed in NE corner
    s.bed(12, 6, 7, "minecraft:blue_bed", facing="north")
    # Bookshelves, Alchemy Table (brewing stand + cauldron), Chest & Warm Lanterns
    s.set(13, 6, 6, "minecraft:bookshelf")
    s.set(13, 7, 6, "minecraft:bookshelf")
    s.set(13, 8, 6, "minecraft:bookshelf")
    s.set(12, 6, 6, "minecraft:bookshelf")
    s.set(12, 7, 6, "minecraft:bookshelf")
    s.set(13, 6, 9, "minecraft:spruce_slab[type=top]")
    s.set(13, 7, 9, "minecraft:brewing_stand")
    s.set(13, 6, 10, "minecraft:cauldron")
    s.set(13, 6, 11, "minecraft:crafting_table")
    s.set(13, 7, 11, "minecraft:lantern[hanging=false]")
    s.set(13, 6, 12, "minecraft:chest[facing=west,type=single]")
    s.set(7, 6, 12, "minecraft:barrel[facing=up]")
    s.set(7, 7, 12, "minecraft:lantern[hanging=false]")
    s.set(8, 6, 6, "minecraft:lectern[facing=south,has_book=true]")
    # Hanging chandelier lanterns suspended from soaring A-frame trusses (hanging down to y=12 -> 5+ full blocks clear below!)
    s.hanging_lantern(10, 16, 10, chain_len=4, lantern="minecraft:lantern")
    s.hanging_lantern(10, 16, 7, chain_len=3, lantern="minecraft:lantern")

    # Exact Anchors for Cabin (unchanged keys!)
    s.anchor("ines", 10, 6, 10, facing="south")
    s.anchor("entrance", 10, 5, 17, facing="north")

    # MANDATORY PROGRAMMATIC SELF-CHECK: >= 5 full blocks clear headroom across ENTIRE cabin!
    cnt, hmin, hmax = _assert_room_headroom(s, "nordic_cabin", 7, 13, 6, 13, floor_y=5, min_clear=5)
    print(f"  [headroom] ines_sanctuary/nordic_cabin: walkable={cnt}, clear={hmin}..{hmax} blocks (PASS >=5)")


def _build_nyxar_ice_shrine(s: VoxelStructure) -> None:
    """Towering Crystalline Nyxar Ice Shrine (`shrine_nyxar`) at cx=24, cz=9 (x=20..28, y=4..20)."""
    cx, cz = 24, 9
    y0 = 4

    # Stepped Dark Deepslate Sanctuary Dais (x=20..28, z=6..13, y=4..5)
    for x in range(20, 29):
        for z in range(6, 14):
            s.weathered_fill(x, y0, z, x, y0, z, SHRINE_STONE)
    for x in range(21, 28):
        for z in range(7, 13):
            s.set(x, y0 + 1, z, "minecraft:polished_deepslate" if (x + z) % 2 == 0 else "minecraft:deepslate_tiles")
    # Front dais steps facing South
    for x in range(21, 28):
        s.set(x, y0 + 1, 13, "minecraft:deepslate_brick_stairs[facing=north,half=bottom]")
    for x in range(22, 27):
        s.set(x, y0, 14, "minecraft:deepslate_brick_stairs[facing=north,half=bottom]")

    # Flanking Corner Soul-Fire Pedestals (lit blue soul_campfires!)
    for px, pz in [(20, 13), (28, 13)]:
        s.set(px, y0 + 1, pz, "minecraft:chiseled_deepslate")
        s.set(px, y0 + 2, pz, "minecraft:soul_campfire[facing=south,lit=true,signal_fire=false]")
    for px, pz in [(21, 7), (27, 7)]:
        s.set(px, y0 + 2, pz, "minecraft:polished_deepslate_wall")
        s.set(px, y0 + 3, pz, "minecraft:soul_torch")

    # Inner Pointed Gothic Stone Arch (cx=24, cz=9, clear width 5, height 10, depth 3)
    s.gothic_arch(
        cx, y0 + 2, cz, width=5, height=10, axis="x", depth=3,
        block="minecraft:polished_deepslate",
        stair_block="minecraft:polished_deepslate_stairs",
        slab_block="minecraft:polished_deepslate_slab",
        fill_interior="minecraft:air",
        keystone_block="minecraft:chiseled_deepslate",
    )

    # SCULPTED CRYSTALLINE ICE ARCH CASING & SPIKE PINNACLES (`blue_ice` + `packed_ice`)
    # Outer crystalline buttress columns at x=20 and x=28 (z=8..10)
    for side in (-1, 1):
        ox = cx + side * 4
        # Massive sculpted ice buttress base flaring out
        for y in range(y0 + 1, y0 + 10):
            for dz in (-1, 0, 1):
                if y >= y0 + 3 and y <= y0 + 7 and dz == 0:
                    # Recessed vertical frost lancet window with iron bars!
                    s.set(ox, y, cz + dz, "minecraft:iron_bars[north=true,south=true]")
                else:
                    s.weathered_fill(ox, y, cz + dz, ox, y, cz + dz, ICE_CRYSTAL)
        # Ice buttress flare foot
        s.set(ox + side, y0 + 1, cz, "minecraft:blue_ice")
        s.set(ox + side, y0 + 2, cz, "minecraft:packed_ice")
        # Outer ice-spike pinnacle at x=20 / x=28
        s.set(ox, y0 + 10, cz, "minecraft:blue_ice")
        s.set(ox, y0 + 11, cz, "minecraft:packed_ice")
        s.set(ox, y0 + 12, cz, "minecraft:iron_bars")
        s.set(ox, y0 + 13, cz, "minecraft:iron_bars")

    # Pointed Crystalline Ice Arch Crown stepping dramatically up to y=20!
    crown_heights = {
        -3: 13, -2: 14, -1: 15, 0: 17, 1: 15, 2: 14, 3: 13
    }
    for dx, h_rel in crown_heights.items():
        ix = cx + dx
        # Wrap outer Gothic stone corners completely in crystalline ice from y0+9 upward on flanks
        y_start = (y0 + 9) if abs(dx) == 3 else (y0 + 11 if abs(dx) == 2 else y0 + 12)
        for y in range(y_start, min(s.sy, y0 + h_rel + 1)):
            for dz in (-1, 0, 1):
                # Thin out back/front slices near pinnacle tips for razor-sharp Gothic crystal silhouette
                if abs(dz) == 1 and y >= y0 + h_rel - 1:
                    continue
                if abs(dz) == 1 and dx == 0 and y >= y0 + 15:
                    continue
                s.weathered_fill(ix, y, cz + dz, ix, y, cz + dz, ICE_CRYSTAL)
        # Frost needle spires on each stepped ice pinnacle!
        needle_y = y0 + h_rel + 1
        if needle_y < s.sy:
            if dx == 0:
                s.set(ix, needle_y - 1, cz, "minecraft:blue_ice")
                if needle_y < s.sy:
                    s.set(ix, needle_y, cz, "minecraft:iron_bars")
            elif abs(dx) in (1, 2, 3):
                s.set(ix, needle_y, cz, "minecraft:iron_bars")

    # Upper iron-bars rose/lancet filigree just below crown apex
    s.set(cx, y0 + 11, cz, "minecraft:iron_bars[east=true,west=true]")

    # Suspended Glowing Cyan Soul Lantern on Long Iron Chain!
    s.hanging_lantern(cx, y0 + 10, cz, chain_len=4, lantern="minecraft:soul_lantern")

    # Carved Nyxar Altar directly beneath the hanging soul lantern
    s.set(cx, y0 + 2, cz, "minecraft:chiseled_deepslate")
    s.set(cx - 1, y0 + 2, cz, "minecraft:polished_deepslate_stairs[facing=east,half=bottom]")
    s.set(cx + 1, y0 + 2, cz, "minecraft:polished_deepslate_stairs[facing=west,half=bottom]")
    s.set(cx, y0 + 2, cz - 1, "minecraft:polished_deepslate_slab[type=bottom]")
    s.set(cx - 1, y0 + 3, cz, "minecraft:soul_torch")
    s.set(cx + 1, y0 + 3, cz, "minecraft:soul_torch")

    s.anchor("shrine_nyxar", cx, y0 + 2, cz + 2, facing="south", god="nyxar")


def _build_snow_pine(s: VoxelStructure, tx: int, tz: int, height: int = 10, base_y: int = 5) -> None:
    """Custom sculpted multi-tier snow-draped Nordic spruce pine tree."""
    # Ensure grounded soil under trunk
    s.set(tx, base_y - 1, tz, "minecraft:dirt", overwrite=False)
    # Trunk
    for dy in range(height - 1):
        s.set(tx, base_y + dy, tz, "minecraft:spruce_log[axis=y]")

    # Layered conical pine boughs with crisp snow blankets on top of exposed leaf tiers
    tiers = [
        (2, 2, True),   # bottom wide bough
        (3, 1, False),  # narrow gap
        (4, 2, True),   # mid wide bough
        (5, 1, False),
        (6, 2, False),  # upper bough (compact diamond)
        (7, 1, False),
        (8, 1, True),
    ]
    for dy, rad, wide in tiers:
        y = base_y + dy
        if y >= base_y + height:
            break
        for dx in range(-rad, rad + 1):
            for dz in range(-rad, rad + 1):
                if dx == 0 and dz == 0:
                    continue
                dist = abs(dx) + abs(dz)
                max_d = rad + 1 if wide else rad
                if dist <= max_d and max(abs(dx), abs(dz)) <= rad:
                    s.set(tx + dx, y, tz + dz, "minecraft:spruce_leaves[persistent=true]")

    # Top crown leaves + snow cap
    top_y = base_y + height - 1
    s.set(tx, top_y, tz, "minecraft:spruce_leaves[persistent=true]")
    if top_y + 1 < s.sy:
        s.set(tx, top_y + 1, tz, "minecraft:snow[layers=3]")

    # Drape snow layers over every exposed top leaf block of this tree
    for dy in range(2, height):
        y = base_y + dy
        for dx in range(-2, 3):
            for dz in range(-2, 3):
                blk = s.get(tx + dx, y, tz + dz)
                if blk and blk[0] == "minecraft:spruce_leaves":
                    if y + 1 < s.sy and s.get(tx + dx, y + 1, tz + dz) is None:
                        s.set(tx + dx, y + 1, tz + dz, "minecraft:snow[layers=2]")


def build_ines_sanctuary() -> VoxelStructure:
    s = VoxelStructure(31, 23, 25, seed=204, name="ines_sanctuary")
    _build_terrain_and_pond(s)
    _build_nordic_cabin(s)
    _build_nyxar_ice_shrine(s)
    # 4 Custom sculpted snow-draped Nordic spruce pines framing the sanctuary
    _build_snow_pine(s, tx=2, tz=11, height=9, base_y=5)
    _build_snow_pine(s, tx=18, tz=4, height=11, base_y=5)
    _build_snow_pine(s, tx=28, tz=16, height=8, base_y=5)
    _build_snow_pine(s, tx=3, tz=4, height=8, base_y=5)
    return s


def main() -> int:
    s = build_ines_sanctuary()
    nbt_path = ROOT / "pack/kubejs/data/abyssal/structures/ines_sanctuary.nbt"
    manifest_path = ROOT / "tools/structures/manifests/ines_sanctuary.json"
    preview_path = ROOT / "tools/structures/out/ines_sanctuary_preview.png"

    rep = s.save_nbt(nbt_path, validate=True)
    s.save_manifest(
        manifest_path,
        structure_id="abyssal:ines_sanctuary",
        extra={"ground_y": 4},
    )
    render_preview(
        nbt_path,
        preview_path,
        title="INES FROZEN NORDIC SANCTUARY & NYXAR SHRINE",
        manifest_path=manifest_path,
        cut_axis="z",
        cut_pos=10,
        front="south",
    )
    print(
        f"[OK] ines_sanctuary.nbt | size={rep['size']} | solid={rep['solid_count']} "
        f"| air={rep['air_count']} | palette={rep['palette_size']} | anchors={list(s.anchors.keys())}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
