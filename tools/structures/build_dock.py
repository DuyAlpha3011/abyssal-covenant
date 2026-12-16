"""
Build `oda_harbor.nbt` — Oda's Harbor, Curved Sailing Galleon, Beacon Lighthouse & Thalor Tide Shrine.

Dimensions: 39 x 30 x 35  (ground_y=6, water_y=5)
Reference: oda_harbor_galleon_isometric blueprint.
"""

from __future__ import annotations

import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))

from nbt_builder import VoxelStructure, validate_nbt  # noqa: E402
from voxel_preview import render_preview  # noqa: E402


STONE_WALL = [
    ("minecraft:stone_bricks", 0.44),
    ("minecraft:mossy_stone_bricks", 0.24),
    ("minecraft:cracked_stone_bricks", 0.16),
    ("minecraft:cobblestone", 0.10),
    ("minecraft:andesite", 0.06),
]

CLIFF_ROCK = [
    ("minecraft:stone", 0.34),
    ("minecraft:cobblestone", 0.24),
    ("minecraft:mossy_cobblestone", 0.18),
    ("minecraft:andesite", 0.14),
    ("minecraft:tuff", 0.10),
]

QUAY_FLOOR = [
    ("minecraft:cobblestone", 0.30),
    ("minecraft:mossy_cobblestone", 0.18),
    ("minecraft:stone_bricks", 0.24),
    ("minecraft:gravel", 0.16),
    ("minecraft:andesite", 0.12),
]

SHRINE_STONE = [
    ("minecraft:mossy_stone_bricks", 0.40),
    ("minecraft:stone_bricks", 0.28),
    ("minecraft:cracked_stone_bricks", 0.18),
    ("minecraft:mossy_cobblestone", 0.14),
]

DARK_WOOD = [
    ("minecraft:dark_oak_planks", 0.72),
    ("minecraft:stripped_dark_oak_wood", 0.28),
]

SPRUCE_DECK = [
    ("minecraft:spruce_planks", 0.68),
    ("minecraft:stripped_spruce_wood", 0.18),
    ("minecraft:oak_planks", 0.14),
]


def _draw_chain_line(s: VoxelStructure, p0: tuple[int, int, int], p1: tuple[int, int, int]) -> None:
    x0, y0, z0 = p0
    x1, y1, z1 = p1
    steps = max(abs(x1 - x0), abs(y1 - y0), abs(z1 - z0), 1)
    for i in range(1, steps):
        t = i / float(steps)
        x = int(round(x0 + (x1 - x0) * t))
        y = int(round(y0 + (y1 - y0) * t))
        z = int(round(z0 + (z1 - z0) * t))
        dx, dy, dz = abs(x1 - x0), abs(y1 - y0), abs(z1 - z0)
        if dy >= dx and dy >= dz:
            axis = "y"
        elif dx >= dz:
            axis = "x"
        else:
            axis = "z"
        if s.get(x, y, z) is None:
            s.set(x, y, z, f"minecraft:chain[axis={axis}]")


def _build_rocky_shore(s: VoxelStructure) -> None:
    """Organic rocky coastal bluff & quay terrace along North shore (z=1..14)."""
    # Base rocky landmass sloping cleanly underwater (y=1..6), void outside coastline
    for x in range(1, 34):
        for z in range(1, 16):
            # Organic southern coastline edge
            coast_z = 13.5 + 1.3 * math.sin(x * 0.28) - (0.09 * max(0, x - 22) ** 1.35)
            # Rounded west/east edges
            if x <= 2 and z >= 12:
                continue
            if x >= 31 and z >= 9:
                continue
            if z > coast_z + 1.2:
                continue

            # Determine top elevation: flat harbor quay at y=6 on west/center, craggy bluff on far-east & back-west
            top_y = 6
            if x >= 24 and z <= 8:
                # Rugged rocky sea crag behind Thalor shrine
                d = math.hypot((x - 28.5) / 4.2, (z - 3.5) / 3.8)
                if d < 1.15:
                    top_y = 6 + int(round(6.2 * max(0.0, 1.0 - d * 0.85)))
            elif x <= 4 and z <= 6:
                # Small mossy rocky knoll behind far-left boathouse
                d = math.hypot((x - 2.2) / 3.0, (z - 3.2) / 3.0)
                if d < 1.1:
                    top_y = 6 + int(round(3.5 * max(0.0, 1.0 - d * 0.85)))

            # Taper shoreline downward at outer edge so it blends into ocean floor
            edge_dist = coast_z - z
            if edge_dist < 0:
                top_y = max(3, 5 + int(round(edge_dist * 1.6)))
            elif edge_dist < 0.8 and x < 14:
                top_y = min(top_y, 6)

            # Bottom skirt depth (extends down to y=1 near shore, y=2 on fringes)
            y_bot = 1 if edge_dist > 0.3 else 2
            for y in range(y_bot, top_y + 1):
                if y == top_y and top_y > 6:
                    # Mossy grass / stone crag top
                    if (x * 7 + z * 13) % 5 < 2:
                        s.set(x, y, z, "minecraft:moss_block")
                    elif (x * 3 + z * 5) % 4 == 0:
                        s.set(x, y, z, "minecraft:grass_block")
                    else:
                        s.weathered_fill(x, y, z, x, y, z, CLIFF_ROCK)
                elif y == 6 and top_y == 6 and z <= 13:
                    s.weathered_fill(x, y, z, x, y, z, QUAY_FLOOR)
                else:
                    s.weathered_fill(x, y, z, x, y, z, CLIFF_ROCK)

    # Moss carpet tufts & stone boulders on cliffs
    for bx, bz in [(26, 3), (28, 4), (29, 2), (27, 5), (30, 4), (2, 3), (3, 4), (4, 2)]:
        for y in range(13, 6, -1):
            if s.get(bx, y, bz) is not None:
                if y + 1 < s.sy and s.get(bx, y + 1, bz) is None:
                    if (bx + bz) % 2 == 0:
                        s.set(bx, y + 1, bz, "minecraft:moss_carpet")
                break

    # Quay stone retaining curb & low fence railing along waterfront (x=2..8, z=13)
    for x in range(3, 9):
        s.set(x, 6, 13, "minecraft:stone_bricks")
        if x % 2 == 1:
            s.set(x, 7, 13, "minecraft:spruce_fence")
    s.set(8, 7, 13, "minecraft:spruce_fence")
    s.set(8, 8, 13, "minecraft:lantern[hanging=false]")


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


def _build_dockside_shed(s: VoxelStructure, x0: int, z0: int, facing: str = "south") -> None:
    """Spacious pitched-roof timber dockside boathouse/shed (5x5 footprint, >= 4 full blocks clear headroom!)."""
    x1, z1 = x0 + 4, z0 + 4
    y0 = 6
    # Cobblestone perimeter plinth & warm spruce interior floor flush at y=6 (zero step-up head-bonk!)
    s.weathered_fill(x0, y0, z0, x1, y0, z1, [("minecraft:cobblestone", 0.6), ("minecraft:mossy_cobblestone", 0.4)])
    s.fill(x0 + 1, y0, z0 + 1, x1 - 1, y0, z1 - 1, "minecraft:spruce_planks")
    # Explicit solid timber walls y=7..10 (4 full blocks tall!) & carved interior air
    s.carve(x0 + 1, y0 + 1, z0 + 1, x1 - 1, y0 + 5, z1 - 1)
    for y in range(y0 + 1, y0 + 5):
        for x in range(x0, x1 + 1):
            for z in range(z0, z1 + 1):
                on_x = x in (x0, x1)
                on_z = z in (z0, z1)
                if not (on_x or on_z):
                    continue
                if on_x and on_z:
                    s.set(x, y, z, "minecraft:spruce_log[axis=y]")
                elif y == y0 + 4:
                    s.set(x, y, z, "minecraft:spruce_log[axis=x]" if on_z else "minecraft:spruce_log[axis=z]")
                else:
                    s.set(x, y, z, "minecraft:spruce_planks" if (x + y + z) % 3 != 0 else "minecraft:oak_planks")
    # Pitched spruce roof starting at y_base=11 (carved vaulted attic -> 4-6 full blocks clear!)
    s.pitched_roof(
        x0, z0, x1, z1, y_base=y0 + 5, axis="x",
        stair_block="minecraft:spruce_stairs",
        slab_block="minecraft:spruce_slab",
        trim_stair="minecraft:dark_oak_stairs",
        gable_blocks="minecraft:spruce_planks",
        overhang=1, steep=False,
        add_soffit=True, carve_attic=True,
    )
    # Entrance door (y=7..8, clear walk-in!) & warm lantern
    mx = (x0 + x1) // 2
    mz = z1 if facing == "south" else z0
    s.carve(mx, y0 + 1, mz, mx, y0 + 2, mz)
    s.door(mx, y0 + 1, mz, "minecraft:spruce_door", facing=facing)
    s.set(mx, y0 + 3, mz, "minecraft:spruce_stairs[facing=north,half=top]" if facing == "south" else "minecraft:spruce_stairs[facing=south,half=top]")
    dz = 1 if facing == "south" else -1
    s.set(mx - 1, y0 + 2, mz + dz, "minecraft:lantern[hanging=false]", overwrite=False)
    s.set(mx + 1, y0 + 1, mz + dz, "minecraft:barrel[facing=up]", overwrite=False)
    # Framed side windows (solid wall y=7 below!)
    s.set(x1, y0 + 2, (z0 + z1) // 2, "minecraft:yellow_stained_glass_pane[north=true,south=true]")
    s.set(x0, y0 + 2, (z0 + z1) // 2, "minecraft:glass_pane[north=true,south=true]")
    # Boathouse interior barrels tucked in back corner + high ridge lantern (at y=11 -> 4 full blocks clear below!)
    s.set(x0 + 1, y0 + 1, z0 + 1, "minecraft:barrel[facing=up]")
    s.set(x1 - 1, y0 + 1, z0 + 1, "minecraft:crafting_table")
    s.set(mx, y0 + 5, (z0 + z1) // 2, "minecraft:lantern[hanging=true]")

    cnt, hmin, hmax = _assert_room_headroom(s, f"boathouse_{x0}_{z0}", x0 + 1, x1 - 1, z0 + 1, z1 - 1, floor_y=y0, min_clear=4)
    print(f"  [headroom] oda_harbor/boathouse_{x0}_{z0}: walkable={cnt}, clear={hmin}..{hmax} blocks (PASS >=4)")


def _build_lighthouse(s: VoxelStructure) -> None:
    """Harbor Beacon Lighthouse Tower at (cx=9, cz=5), rising from y=6 to y=26."""
    cx, cz = 9, 5
    # Stepped chamfered stone base (y=6..9, 5x5 core + 7x7 buttressed plinth)
    for y in range(6, 10):
        r = 2
        for dx in range(-r, r + 1):
            for dz in range(-r, r + 1):
                if abs(dx) == r and abs(dz) == r and y >= 8:
                    continue
                if abs(dx) == r or abs(dz) == r:
                    s.weathered_fill(cx + dx, y, cz + dz, cx + dx, y, cz + dz, STONE_WALL)
                else:
                    s.set(cx + dx, y, cz + dz, "minecraft:stone_bricks" if y == 6 else "minecraft:air")

    # Plinth flare stairs at y=7 around base
    for d in (-1, 0, 1):
        s.set(cx + d, 7, cz + 3, "minecraft:stone_brick_stairs[facing=north,half=bottom]")
        s.set(cx + d, 7, cz - 3, "minecraft:stone_brick_stairs[facing=south,half=bottom]")
        s.set(cx + 3, 7, cz + d, "minecraft:stone_brick_stairs[facing=west,half=bottom]")
        s.set(cx - 3, 7, cz + d, "minecraft:stone_brick_stairs[facing=east,half=bottom]")
    # Reinforce lower plinth blocks under stairs
    for dx in range(-3, 4):
        for dz in range(-3, 4):
            if abs(dx) + abs(dz) <= 4:
                s.weathered_fill(cx + dx, 6, cz + dz, cx + dx, 6, cz + dz, STONE_WALL, overwrite=False)

    # Entrance doorway on South side (z = cz+2)
    s.carve(cx, 7, cz + 2, cx, 8, cz + 3)
    s.door(cx, 7, cz + 2, "minecraft:dark_oak_door", facing="south")
    s.set(cx, 9, cz + 2, "minecraft:chiseled_stone_bricks")
    s.set(cx - 1, 8, cz + 3, "minecraft:lantern[hanging=false]")

    # Main tapered stone shaft (y=10..15, 5x5 chamfered octagon)
    for y in range(10, 16):
        for dx in range(-2, 3):
            for dz in range(-2, 3):
                if abs(dx) == 2 and abs(dz) == 2:
                    continue
                if abs(dx) == 2 or abs(dz) == 2:
                    s.weathered_fill(cx + dx, y, cz + dz, cx + dx, y, cz + dz, STONE_WALL)
                else:
                    s.set(cx + dx, y, cz + dz, "minecraft:air")
        # Stone band molding at y=10 and y=14
        if y in (10, 14):
            for d in (-1, 1):
                s.set(cx + d, y, cz + 2, "minecraft:chiseled_stone_bricks")
                s.set(cx + d, y, cz - 2, "minecraft:chiseled_stone_bricks")

    # Narrow recessed iron-bar arrow slit windows
    for wy in (11, 12):
        s.set(cx, wy, cz + 2, "minecraft:iron_bars[east=true,west=true]")
        s.set(cx, wy, cz - 2, "minecraft:iron_bars[east=true,west=true]")
        s.set(cx + 2, wy, cz, "minecraft:iron_bars[north=true,south=true]")
        s.set(cx - 2, wy, cz, "minecraft:iron_bars[north=true,south=true]")

    # Interior ladder up to lantern room
    for y in range(7, 17):
        s.set(cx, y, cz - 1, "minecraft:ladder[facing=south]")

    # Cantilevered Gallery Balcony (y=15 corbels, y=16 deck, y=17 stone railing)
    for dx in range(-3, 4):
        for dz in range(-3, 4):
            if abs(dx) == 3 and abs(dz) == 3:
                continue
            if abs(dx) == 3 or abs(dz) == 3:
                # Corbel stair at y=15
                if dx == -3:
                    f = "east"
                elif dx == 3:
                    f = "west"
                elif dz == -3:
                    f = "south"
                else:
                    f = "north"
                s.set(cx + dx, 15, cz + dz, f"minecraft:stone_brick_stairs[facing={f},half=top]")
                s.set(cx + dx, 16, cz + dz, "minecraft:polished_andesite")
                # Balcony parapet wall / fence
                if abs(dx) + abs(dz) == 5 or (abs(dx) == 3 and dz == 0) or (abs(dz) == 3 and dx == 0):
                    s.set(cx + dx, 17, cz + dz, "minecraft:stone_brick_wall")
                else:
                    s.set(cx + dx, 17, cz + dz, "minecraft:iron_bars")
            else:
                s.set(cx + dx, 16, cz + dz, "minecraft:stone_bricks")

    # Glowing Beacon Lantern Chamber (y=17..19)
    for y in range(17, 20):
        for dx in range(-2, 3):
            for dz in range(-2, 3):
                if abs(dx) == 2 and abs(dz) == 2:
                    # Corner dark-oak timber columns
                    s.set(cx + dx, y, cz + dz, "minecraft:dark_oak_fence")
                elif abs(dx) == 2 or abs(dz) == 2:
                    if y == 17 and (dx == 0 or dz == 0):
                        s.set(cx + dx, y, cz + dz, "minecraft:yellow_stained_glass_pane")
                    else:
                        s.set(cx + dx, y, cz + dz, "minecraft:glass_pane")
                elif abs(dx) <= 1 and abs(dz) <= 1:
                    if dx == 0 and dz == 0:
                        s.set(cx, y, cz, "minecraft:glowstone" if y != 18 else "minecraft:ochre_froglight")
                    elif y == 18 and (abs(dx) + abs(dz) == 1):
                        s.set(cx + dx, y, cz + dz, "minecraft:glowstone")
                    else:
                        s.set(cx + dx, y, cz + dz, "minecraft:air")

    # Dramatic Overhanging Pitched Dark-Oak & Deepslate Pyramidal Cap (y=20..26)
    # Wide flared eaves at y=20 (7x7)
    for dx in range(-3, 4):
        for dz in range(-3, 4):
            if abs(dx) == 3 and abs(dz) == 3:
                s.set(cx + dx, 20, cz + dz, "minecraft:dark_oak_slab[type=bottom]")
            elif abs(dx) == 3:
                f = "east" if dx < 0 else "west"
                s.set(cx + dx, 20, cz + dz, f"minecraft:dark_oak_stairs[facing={f},half=bottom]")
            elif abs(dz) == 3:
                f = "south" if dz < 0 else "north"
                s.set(cx + dx, 20, cz + dz, f"minecraft:dark_oak_stairs[facing={f},half=bottom]")
            else:
                s.set(cx + dx, 20, cz + dz, "minecraft:dark_oak_planks")

    # Steep pyramidal deepslate-tile cap (y=21..24)
    for step, y in enumerate(range(21, 24)):
        r = 2 - step // 2
        if step == 0:
            # 5x5 stairs
            for dx in range(-2, 3):
                for dz in range(-2, 3):
                    if abs(dx) == 2 and abs(dz) == 2:
                        s.set(cx + dx, y, cz + dz, "minecraft:deepslate_tile_slab[type=bottom]")
                    elif abs(dx) == 2:
                        s.set(cx + dx, y, cz + dz, f"minecraft:deepslate_tile_stairs[facing={'east' if dx < 0 else 'west'},half=bottom]")
                    elif abs(dz) == 2:
                        s.set(cx + dx, y, cz + dz, f"minecraft:deepslate_tile_stairs[facing={'south' if dz < 0 else 'north'},half=bottom]")
                    else:
                        s.set(cx + dx, y, cz + dz, "minecraft:deepslate_tiles")
        elif step == 1:
            # 3x3 dark-oak / deepslate tier
            for dx in range(-1, 2):
                for dz in range(-1, 2):
                    if dx == 0 and dz == 0:
                        s.set(cx, y, cz, "minecraft:dark_oak_planks")
                    elif abs(dx) + abs(dz) == 1:
                        f = "east" if dx < 0 else ("west" if dx > 0 else ("south" if dz < 0 else "north"))
                        s.set(cx + dx, y, cz + dz, f"minecraft:dark_oak_stairs[facing={f},half=bottom]")
                    else:
                        s.set(cx + dx, y, cz + dz, "minecraft:deepslate_tiles")
        else:
            # 3x3 tapered neck
            s.set(cx, y, cz, "minecraft:deepslate_tiles")
            for dx, dz, f in [(-1, 0, "east"), (1, 0, "west"), (0, -1, "south"), (0, 1, "north")]:
                s.set(cx + dx, y, cz + dz, f"minecraft:deepslate_tile_stairs[facing={f},half=bottom]")

    # Spire pinnacle finial (y=24..26)
    s.set(cx, 24, cz, "minecraft:deepslate_tile_wall")
    s.set(cx, 25, cz, "minecraft:dark_oak_fence")
    s.set(cx, 26, cz, "minecraft:lightning_rod[facing=up]")


def _build_thalor_shrine(s: VoxelStructure) -> None:
    """Mossy Gothic Stone Tide Shrine Archway (`shrine_thalor`) at x=13..21, z=5..7."""
    cx, cz = 17, 6
    y0 = 6
    # Raised mossy stone dais
    for x in range(cx - 4, cx + 5):
        for z in range(cz - 1, cz + 3):
            s.weathered_fill(x, y0, z, x, y0, z, SHRINE_STONE)
    for x in range(cx - 2, cx + 3):
        s.set(x, y0, cz + 3, "minecraft:mossy_stone_brick_stairs[facing=north,half=bottom]")

    # Pointed Gothic stone archway (depth 3, clear span 5, height 9)
    s.gothic_arch(
        cx, y0 + 1, cz, width=5, height=9, axis="x", depth=3,
        block="minecraft:mossy_stone_bricks",
        stair_block="minecraft:mossy_stone_brick_stairs",
        slab_block="minecraft:mossy_stone_brick_slab",
        fill_interior="minecraft:air",
        keystone_block="minecraft:chiseled_stone_bricks",
    )

    # Outer weathered arch masonry & stepped flying-buttress shoulders
    for d in (-1, 0, 1):
        # Thick outer jamb piers
        for y in range(y0 + 1, y0 + 9):
            s.weathered_fill(cx - 4, y, cz + d, cx - 4, y, cz + d, SHRINE_STONE)
            s.weathered_fill(cx + 4, y, cz + d, cx + 4, y, cz + d, SHRINE_STONE)
        # Stepped arched silhouette crown above the gothic arch
        arch_steps = [(-4, 9), (-3, 10), (-2, 11), (-1, 11), (0, 11), (1, 11), (2, 11), (3, 10), (4, 9)]
        for dx, dy in arch_steps:
            if abs(d) == 1 and abs(dx) >= 3 and dy >= 10:
                continue
            s.weathered_fill(cx + dx, y0 + dy, cz + d, cx + dx, y0 + dy, cz + d, SHRINE_STONE)
        # Crown stairs for organic curved silhouette
        s.set(cx - 3, y0 + 11, cz, "minecraft:mossy_stone_brick_stairs[facing=east,half=bottom]")
        s.set(cx + 3, y0 + 11, cz, "minecraft:mossy_stone_brick_stairs[facing=west,half=bottom]")
        s.set(cx - 4, y0 + 10, cz, "minecraft:mossy_stone_brick_stairs[facing=east,half=bottom]")
        s.set(cx + 4, y0 + 10, cz, "minecraft:mossy_stone_brick_stairs[facing=west,half=bottom]")

    # Hanging rusty iron-bars portcullis grille in upper arch
    for dx in (-2, -1, 0, 1, 2):
        top_bar = y0 + 8 if abs(dx) <= 1 else y0 + 7
        bot_bar = y0 + 6 if dx == 0 else (y0 + 5 if abs(dx) == 1 else y0 + 6)
        for y in range(bot_bar, top_bar + 1):
            if s.get(cx + dx, y, cz) == ("minecraft:air", ()):
                s.set(cx + dx, y, cz, "minecraft:iron_bars[east=true,west=true]")

    # Tide Altar inside archway
    s.set(cx, y0 + 1, cz, "minecraft:chiseled_stone_bricks")
    s.set(cx - 1, y0 + 1, cz, "minecraft:mossy_stone_brick_stairs[facing=east,half=bottom]")
    s.set(cx + 1, y0 + 1, cz, "minecraft:mossy_stone_brick_stairs[facing=west,half=bottom]")
    s.set(cx, y0 + 2, cz, "minecraft:soul_lantern[hanging=false]")
    # Flanking warm shrine lanterns on mossy plinths
    s.set(cx - 3, y0 + 1, cz + 2, "minecraft:mossy_stone_brick_wall")
    s.set(cx - 3, y0 + 2, cz + 2, "minecraft:lantern[hanging=false]")
    s.set(cx + 3, y0 + 1, cz + 2, "minecraft:mossy_stone_brick_wall")
    s.set(cx + 3, y0 + 2, cz + 2, "minecraft:lantern[hanging=false]")

    # Lush draping vines & moss blocks on the ruined arch
    for vx, vy_top, vy_bot, vz, face in [
        (cx - 3, y0 + 10, y0 + 2, cz + 2, "north"),
        (cx - 2, y0 + 10, y0 + 5, cz + 2, "north"),
        (cx + 2, y0 + 10, y0 + 4, cz + 2, "north"),
        (cx + 3, y0 + 9, y0 + 3, cz + 2, "north"),
        (cx - 4, y0 + 8, y0 + 2, cz + 1, "north"),
    ]:
        for y in range(vy_bot, vy_top + 1):
            if s.get(vx, y, vz) is None or s.get(vx, y, vz) == ("minecraft:air", ()):
                s.set(vx, y, vz, f"minecraft:vine[{face}=true]")
    for mx in (cx - 2, cx, cx + 2):
        s.set(mx, y0 + 12, cz, "minecraft:moss_carpet", overwrite=False)

    s.anchor("shrine_thalor", cx, y0 + 1, cz + 1, facing="south", god="thalor")


def _build_pier_and_crane(s: VoxelStructure) -> None:
    """Sturdy dark-oak timber pier on pilings, cargo crane, barrels & gangplank."""
    y_deck = 6
    # Pier footprint:
    # - Main trunk from shore quay: x=8..13, z=14..25
    # - West cargo wharf extension: x=2..8, z=21..26
    pier_cells: set[tuple[int, int]] = set()
    for x in range(8, 14):
        for z in range(14, 26):
            pier_cells.add((x, z))
    for x in range(2, 9):
        for z in range(21, 27):
            pier_cells.add((x, z))

    # Timber decking (spruce/dark-oak weathered planks + cross beams)
    for x, z in pier_cells:
        if x in (2, 8, 13) or z in (21, 26):
            s.set(x, y_deck, z, "minecraft:dark_oak_planks")
        else:
            s.weathered_fill(x, y_deck, z, x, y_deck, z, SPRUCE_DECK)

    # Sturdy dark-oak log pilings down to seabed (y=1..7)
    pilings = [
        (2, 21), (2, 26), (5, 21), (5, 26), (8, 21), (8, 26),
        (13, 25), (13, 21), (13, 17), (13, 14),
        (8, 17), (8, 14),
    ]
    for px, pz in pilings:
        for y in range(1, y_deck + 2):
            s.set(px, y, pz, "minecraft:dark_oak_log[axis=y]")
        # Mooring cap slab or lantern on key corner bollards
        if (px, pz) in ((2, 26), (8, 26), (13, 25), (2, 21)):
            s.set(px, y_deck + 2, pz, "minecraft:dark_oak_slab[type=bottom]")

    # Underwater cross-bracing between pilings at y=5
    for x in range(3, 13):
        if (x, 26) in pier_cells:
            s.set(x, y_deck - 1, 26, "minecraft:dark_oak_slab[type=top]")
    for z in range(15, 25):
        s.set(13, y_deck - 1, z, "minecraft:dark_oak_slab[type=top]")

    # Pier lanterns on dark-oak fence posts
    for lx, lz in [(2, 24), (8, 19), (13, 15)]:
        s.set(lx, y_deck + 1, lz, "minecraft:dark_oak_fence")
        s.set(lx, y_deck + 2, lz, "minecraft:dark_oak_fence")
        s.set(lx, y_deck + 3, lz, "minecraft:lantern[hanging=false]")

    # Cargo barrels, crates & timber clutter on pier
    barrels = [
        (3, 7, 22, "up"), (4, 7, 22, "south"), (3, 8, 22, "up"),
        (3, 7, 25, "east"), (4, 7, 25, "up"),
        (6, 7, 25, "up"), (9, 7, 16, "east"), (9, 7, 15, "up"),
        (9, 8, 15, "up"),
    ]
    for bx, by, bz, bf in barrels:
        s.set(bx, by, bz, f"minecraft:barrel[facing={bf}]")
    # Wooden cargo crate (composter / oak plank wrapped in trapdoors)
    s.set(6, 7, 22, "minecraft:oak_planks")
    s.set(6, 8, 22, "minecraft:spruce_trapdoor[facing=north,half=bottom,open=false]")
    s.set(7, 7, 22, "minecraft:hay_block[axis=y]")

    # Wooden Harbor Cargo Crane at (x=11, z=18), swinging East-South over harbor!
    cx, cz = 11, 18
    for y in range(y_deck + 1, y_deck + 8):
        s.set(cx, y, cz, "minecraft:dark_oak_log[axis=y]")
    # Base tripod braces
    for dx, dz, f in [(-1, 0, "east"), (1, 0, "west"), (0, -1, "south"), (0, 1, "north")]:
        s.set(cx + dx, y_deck + 1, cz + dz, f"minecraft:spruce_stairs[facing={f},half=bottom]")
    # Horizontal crane boom extending East (+X) out to x=15 at y=13
    for x in range(cx - 1, cx + 5):
        s.set(x, y_deck + 7, cz, "minecraft:dark_oak_slab[type=bottom]" if x == cx - 1 else "minecraft:stripped_dark_oak_log[axis=x]")
    # Diagonal crane jib brace
    s.set(cx + 1, y_deck + 5, cz, "minecraft:spruce_stairs[facing=west,half=top]")
    s.set(cx + 2, y_deck + 6, cz, "minecraft:spruce_stairs[facing=west,half=top]")
    s.set(cx + 3, y_deck + 6, cz, "minecraft:spruce_fence")
    # Hanging iron chain & suspended cargo barrel crate
    hx, hz = cx + 4, cz
    for y in range(y_deck + 4, y_deck + 7):
        s.set(hx, y, hz, "minecraft:chain[axis=y]")
    s.set(hx, y_deck + 3, hz, "minecraft:barrel[facing=up]")
    s.set(hx, y_deck + 2, hz, "minecraft:spruce_trapdoor[facing=north,half=top,open=false]")

    # Timber Gangplank bridging pier (x=13..18, z=21..23) onto ship's port waist deck!
    for x in range(13, 19):
        for z in (21, 22):
            gy = y_deck if x <= 14 else (y_deck + 1)
            if x == 15:
                s.set(x, y_deck + 1, z, "minecraft:spruce_slab[type=bottom]")
            else:
                s.set(x, gy, z, "minecraft:spruce_planks")
    # Gangplank rope handrails
    for x in (14, 16, 18):
        s.set(x, y_deck + 2, 20, "minecraft:spruce_fence", overwrite=False)

    # Quay-to-pier stone/wood steps at z=14
    for x in range(9, 13):
        s.set(x, 6, 13, "minecraft:cobblestone")
    s.anchor("pier_entry", 10, 7, 14, facing="south")


def _hull_half_beam(x: int, y: int) -> float:
    """
    Smooth parametric half-beam width of Oda's 26-block galleon hull (x=11..36, y=2..12).
    Bow at x=11 (West), widest midships around x=22..26, graceful raised stern at x=36 (East).
    """
    if x < 11 or x > 36:
        return -1.0
    t = (x - 11) / 25.0  # 0.0 at bow stem, 1.0 at stern transom

    # Longitudinal beam curve: sharp pointed bow, full belly midships, tulip stern
    if t < 0.45:
        u = t / 0.45
        beam = 4.35 * math.sin(u * math.pi * 0.5) ** 0.72
    else:
        u = (t - 0.45) / 0.55
        beam = 4.35 - 1.15 * (u ** 1.55)

    # Vertical bilge curvature (narrows smoothly toward keel y=2, slight tumblehome/flare at upper decks)
    if y <= 2:
        v_scale = 0.18 if 0.12 <= t <= 0.88 else 0.0
    elif y <= 6:
        v_scale = math.sqrt(max(0.05, (y - 1.65) / 4.35))
    elif y <= 9:
        v_scale = 1.0 + 0.05 * (y - 6) * (0.4 + 0.6 * t)
    else:
        # Upper stern castle / forecastle flare
        v_scale = 1.08 if t > 0.65 else 0.96

    return beam * v_scale


def _sheer_deck_y(x: int) -> int:
    """Deck sheer line: forecastle at bow (y=8), waist (y=7), quarterdeck/cabin floor (y=8)."""
    if x <= 16:
        return 8
    if x >= 28:
        return 8
    return 7


def _gunwale_top_y(x: int) -> int:
    """Upper sheer rail height curving gracefully up at bow and stern (4-block clear stern cabin!)."""
    if x <= 14:
        return 10
    if x <= 16:
        return 9
    if x <= 26:
        return 8
    if x == 27:
        return 9
    if x <= 35:
        return 13
    return 14


def _build_curved_sail(
    s: VoxelStructure,
    mast_x: int,
    zc: int,
    y_bot: int,
    y_top: int,
    half_w: int,
    belly: float,
    *,
    yard_y: int,
) -> None:
    """Build a true 3D billowing curved wool sail bulging forward (-X) in the wind."""
    # Timber yardarm spar
    for z in range(zc - half_w - 1, zc + half_w + 2):
        if abs(z - zc) == half_w + 1:
            s.set(mast_x - 1, yard_y, z, "minecraft:spruce_fence")
        else:
            s.set(mast_x - 1, yard_y, z, "minecraft:dark_oak_slab[type=top]")

    h = max(1, y_top - y_bot)
    for y in range(y_bot, y_top + 1):
        v = (y - y_bot) / float(h)  # 0 at bottom foot, 1 at yard head
        # Slight upward curve at sail foot (bunt) & tapering at top corners
        row_hw = half_w if v > 0.15 else max(1, half_w - 1)
        for dz in range(-row_hw, row_hw + 1):
            u = 0.5 + dz / float(max(1, 2 * row_hw))  # 0..1 across width
            # True wind-filled parabolic bulge forward (-X)
            bulge = belly * math.sin(math.pi * max(0.05, min(0.95, u))) * math.sin(math.pi * max(0.08, min(0.92, v)))
            sx = mast_x - 1 - int(round(bulge))
            sz = zc + dz
            # Subtle sailcloth shading: white wool sunlit center, light_gray wool shadow seams & edges
            is_edge = (abs(dz) == row_hw) or (y == y_bot) or (abs(dz) % 2 == 0 and y == y_bot + 1)
            blk = "minecraft:light_gray_wool" if is_edge else "minecraft:white_wool"
            s.set(sx, y, sz, blk)
            # Fill diagonal shear step so sail looks continuous with zero holes
            if bulge >= 1.4 and y < y_top:
                s.set(sx + 1, y, sz, "minecraft:white_wool", overwrite=False)


def _build_galleon(s: VoxelStructure) -> None:
    """Hero 28-block Curved-Hull Sailing Galleon centered at zc=25, x=11..36, waterline y=5."""
    zc = 25

    # 1. Curved Mathematical Voxel Hull & Hold Interior Air
    for x in range(11, 37):
        top_y = _gunwale_top_y(x)
        deck_y = _sheer_deck_y(x)
        for y in range(2, top_y + 1):
            hb = _hull_half_beam(x, y)
            if hb < 0.05:
                continue
            iz = int(round(hb))

            # Keel spine at y=2
            if y == 2:
                if 13 <= x <= 34:
                    s.set(x, 2, zc, "minecraft:dark_oak_log[axis=x]")
                continue

            # Bow stempost curving up at x=11..12
            if x == 11 and y >= 4:
                s.set(11, y, zc, "minecraft:dark_oak_log[axis=y]")
                continue

            for dz in range(-iz, iz + 1):
                z = zc + dz
                is_outer = (abs(dz) == iz) or (x in (11, 12, 36))
                if y == deck_y and not is_outer:
                    # Walkable planked deck
                    s.weathered_fill(x, y, z, x, y, z, SPRUCE_DECK)
                elif is_outer:
                    # Hull planking strakes: dark-oak below waterline/rubbing wale, warm spruce upper strake
                    if y <= 5:
                        blk = "minecraft:dark_oak_planks"
                    elif y == 6 or y == 9:
                        blk = "minecraft:stripped_dark_oak_log[axis=x]" if x < 36 else "minecraft:dark_oak_planks"
                    else:
                        blk = "minecraft:spruce_planks"
                    s.set(x, y, z, blk)
                elif y < deck_y:
                    # Explicitly carve below-deck hold with air so ocean water stays out!
                    s.set(x, y, z, "minecraft:air")
                elif x >= 29 and deck_y < y < 13:
                    # Carve stern captain's cabin interior (y=9..12 -> 4 FULL blocks clear headroom!)
                    s.set(x, y, z, "minecraft:air")

            # Smooth upside-down curved hull stairs along lower bilge (y=3..5)
            if y in (3, 4, 5) and iz >= 1 and 13 <= x <= 35:
                next_hb = _hull_half_beam(x, y + 1)
                if int(round(next_hb)) > iz:
                    s.set(x, y, zc - iz - 1, "minecraft:dark_oak_stairs[facing=south,half=top]", overwrite=False)
                    s.set(x, y, zc + iz + 1, "minecraft:dark_oak_stairs[facing=north,half=top]", overwrite=False)

    # 2. Pointed Bow Stem & Angled Bowsprit (x=11 -> x=5, y=8 -> y=11)
    bow_curve = [
        (11, 5, "minecraft:dark_oak_stairs[facing=east,half=top]"),
        (11, 6, "minecraft:dark_oak_planks"),
        (11, 7, "minecraft:dark_oak_planks"),
        (11, 8, "minecraft:dark_oak_log[axis=x]"),
        (10, 7, "minecraft:dark_oak_stairs[facing=east,half=top]"),
        (10, 8, "minecraft:dark_oak_stairs[facing=west,half=bottom]"),
        (10, 9, "minecraft:dark_oak_slab[type=bottom]"),
        (9, 9, "minecraft:dark_oak_planks"),
        (8, 9, "minecraft:dark_oak_slab[type=top]"),
        (7, 10, "minecraft:dark_oak_slab[type=bottom]"),
        (6, 10, "minecraft:spruce_fence"),
        (5, 11, "minecraft:spruce_fence"),
    ]
    for bx, by, blk in bow_curve:
        s.set(bx, by, zc, blk)
    # Bow decorative figurehead rails
    for dz in (-1, 1):
        s.set(12, 9, zc + dz, "minecraft:spruce_stairs[facing=east,half=bottom]")
        s.set(11, 9, zc + dz, "minecraft:spruce_trapdoor[facing=west,half=top,open=false]")
        s.set(10, 9, zc + dz, "minecraft:spruce_fence")

    # 3. Forecastle & Main Waist Gunwale Railings, Gunports, Hatch & Deck Props
    for x in range(13, 28):
        hb = int(round(_hull_half_beam(x, 8)))
        gy = _gunwale_top_y(x)
        for side, face in [(-1, "north"), (1, "south")]:
            rz = zc + side * hb
            # Leave clear gangplank boarding gap on port (North) waist at x=16..18
            if side == -1 and 16 <= x <= 18:
                s.set(x, 8, rz, "minecraft:spruce_slab[type=bottom]")
                continue
            if x % 3 == 0:
                s.set(x, gy + 1, rz, "minecraft:dark_oak_fence")
            else:
                s.set(x, gy + 1, rz, f"minecraft:spruce_stairs[facing={'south' if side < 0 else 'north'},half=bottom]")
            # Decorative gunport trapdoors along hull side at y=7
            if x in (17, 20, 23, 26):
                s.set(x, 7, rz + side, f"minecraft:dark_oak_trapdoor[facing={face},half=bottom,open=true]", overwrite=False)

    # Forecastle steps down to waist deck
    for dz in (-1, 0, 1):
        s.set(17, 8, zc + dz, "minecraft:spruce_stairs[facing=west,half=bottom]")
    # Main cargo hatch grating & deck clutter
    for hx in (20, 21):
        for hz in (zc - 1, zc + 1):
            s.set(hx, 8, hz, "minecraft:oak_trapdoor[facing=north,half=bottom,open=false]")
    s.set(19, 8, zc + 2, "minecraft:barrel[facing=up]")
    s.set(20, 8, zc + 2, "minecraft:barrel[facing=north]")
    s.set(23, 8, zc - 2, "minecraft:barrel[facing=up]")
    s.set(24, 8, zc - 2, "minecraft:chest[facing=south,type=single]")
    # Warm deck lantern posts
    for lx, lz in [(16, zc + 3), (27, zc - 3), (27, zc + 3)]:
        s.set(lx, 9, lz, "minecraft:dark_oak_fence")
        s.set(lx, 10, lz, "minecraft:lantern[hanging=false]")

    # 4. Ornate Lofty Stern Captain's Cabin (x=28..36, z=22..28, floor y=8, ceiling y=13 -> 4 FULL blocks clear!)
    # Cabin front bulkhead wall at x=28 (y=9..12)
    for dz in range(-3, 4):
        for y in range(9, 13):
            if dz == 0 and y in (9, 10):
                continue
            if abs(dz) == 2 and y in (10, 11):
                s.set(28, y, zc + dz, "minecraft:yellow_stained_glass_pane[north=true,south=true]")
            elif dz == 0 and y == 11:
                s.set(28, y, zc, "minecraft:yellow_stained_glass_pane[north=true,south=true]")
            elif dz == 0 and y == 12:
                s.set(28, y, zc, "minecraft:dark_oak_stairs[facing=east,half=top]")
            else:
                s.set(28, y, zc + dz, "minecraft:dark_oak_planks" if (abs(dz) == 3 or y == 12) else "minecraft:spruce_planks")
    # Captain's cabin door (clear head-bonk-free entry from waist deck y=7 -> step y=8 -> door y=9..10!)
    s.carve(27, 9, zc, 28, 10, zc)
    s.carve(27, 11, zc, 27, 12, zc)
    s.door(28, 9, zc, "minecraft:dark_oak_door", facing="west")
    s.set(27, 8, zc, "minecraft:spruce_stairs[facing=east,half=bottom]")

    # Twin side staircases climbing up to the raised Poop Deck (y=13) along x=25..29, z=zc±3
    for dz in (-3, 3):
        s.set(25, 8, zc + dz, "minecraft:spruce_stairs[facing=east,half=bottom]")
        s.set(26, 9, zc + dz, "minecraft:spruce_stairs[facing=east,half=bottom]")
        s.set(27, 10, zc + dz, "minecraft:spruce_stairs[facing=east,half=bottom]")
        s.set(28, 11, zc + dz, "minecraft:spruce_stairs[facing=east,half=bottom]")
        s.set(29, 12, zc + dz, "minecraft:spruce_stairs[facing=east,half=bottom]")

    # Tall Arched Warm Glowing Stern Gallery Windows (East transom x=36, y=9..11, arched cornice y=12!)
    for dz in (-2, -1, 0, 1, 2):
        for y in (9, 10, 11):
            if y == 11 and abs(dz) == 2:
                s.set(36, y, zc + dz, f"minecraft:dark_oak_stairs[facing={'south' if dz < 0 else 'north'},half=top]")
            elif dz in (-2, 0, 2) or y == 11:
                s.set(36, y, zc + dz, "minecraft:yellow_stained_glass_pane[north=true,south=true]")
            else:
                s.set(36, y, zc + dz, "minecraft:orange_stained_glass_pane[north=true,south=true]")
        s.set(36, 12, zc + dz, "minecraft:dark_oak_stairs[facing=west,half=top]")
        s.set(36, 8, zc + dz, "minecraft:dark_oak_stairs[facing=west,half=bottom]")
    # Tall Glowing Side Gallery Windows on cabin walls (y=10..11)
    for x in (30, 31, 33, 34):
        for side in (-1, 1):
            wz = zc + side * int(round(_hull_half_beam(x, 10)))
            s.set(x, 10, wz, "minecraft:yellow_stained_glass_pane[east=true,west=true]")
            s.set(x, 11, wz, "minecraft:orange_stained_glass_pane[east=true,west=true]")

    # Poop Deck Ceiling / Floor at y=13 (x=28..36) — gives FULL 4 blocks clear headroom (y=9..12) inside cabin!
    for x in range(28, 37):
        hb = int(round(_hull_half_beam(x, 13)))
        for dz in range(-hb, hb + 1):
            s.weathered_fill(x, 13, zc + dz, x, 13, zc + dz, SPRUCE_DECK)
        # Ornate carved poop deck railing at y=14
        s.set(x, 14, zc - hb, "minecraft:dark_oak_fence" if x % 2 == 0 else "minecraft:spruce_stairs[facing=south,half=bottom]")
        s.set(x, 14, zc + hb, "minecraft:dark_oak_fence" if x % 2 == 0 else "minecraft:spruce_stairs[facing=north,half=bottom]")
    # Curved Stern Taffrail Crown & 3 Glowing Stern Lanterns
    for dz in range(-3, 4):
        s.set(36, 14, zc + dz, "minecraft:dark_oak_stairs[facing=west,half=bottom]")
    for dz in (-2, 0, 2):
        s.set(36, 15, zc + dz, "minecraft:dark_oak_fence")
        s.set(36, 16, zc + dz, "minecraft:lantern[hanging=false]")
    # Ship's Wheel & Helm Pedestal on Poop Deck
    s.set(30, 14, zc, "minecraft:dark_oak_fence")
    s.set(30, 15, zc, "minecraft:spruce_trapdoor[facing=west,half=bottom,open=true]")
    s.set(31, 14, zc, "minecraft:lectern[facing=west,has_book=true]")

    # Captain's Cabin Interior Furnishings (floor y=8, FULL 4 blocks clear air y=9..12!)
    for x in range(29, 36):
        for dz in (-2, -1, 0, 1, 2):
            # Flush inlaid crimson wool captain's rug in cabin floor at y=8 so headroom stays 4 FULL blocks!
            if abs(dz) <= 1 and 30 <= x <= 34:
                s.set(x, 8, zc + dz, "minecraft:red_wool")
            else:
                s.set(x, 8, zc + dz, "minecraft:spruce_planks")
            # Ensure clean air y=9..12 before placing furniture
            for y in range(9, 13):
                s.set(x, y, zc + dz, "minecraft:air")
    # ODA'S RED BED (`oda_bed`) for the "sea" ending!
    s.bed(33, 9, zc - 2, "minecraft:red_bed", facing="east")
    # Central Captain's Map Desk (x=32, z=zc) with Lantern Chandelier suspended directly above it!
    s.set(32, 9, zc, "minecraft:cartography_table")
    s.set(32, 12, zc, "minecraft:lantern[hanging=true]")
    # Stern window bench + glowing lantern chandelier over bench (x=35, z=zc)
    s.set(35, 9, zc, "minecraft:spruce_stairs[facing=east,half=bottom]")
    s.set(35, 12, zc, "minecraft:lantern[hanging=true]")
    # Starboard map desk, bookshelves, chest & barrels
    s.set(32, 9, zc + 2, "minecraft:spruce_stairs[facing=north,half=top]")
    s.set(33, 9, zc + 2, "minecraft:crafting_table")
    s.set(34, 9, zc + 2, "minecraft:bookshelf")
    s.set(34, 10, zc + 2, "minecraft:bookshelf")
    s.set(34, 11, zc + 2, "minecraft:bookshelf")
    s.set(33, 10, zc + 2, "minecraft:lantern[hanging=false]")
    s.set(30, 9, zc + 2, "minecraft:chest[facing=north,type=single]")
    s.set(30, 9, zc - 2, "minecraft:barrel[facing=up]")

    # MANDATORY PROGRAMMATIC SELF-CHECK: >= 4 full blocks clear headroom in Oda's stern cabin!
    cnt, hmin, hmax = _assert_room_headroom(s, "captains_cabin", 29, 35, zc - 2, zc + 2, floor_y=8, min_clear=4)
    print(f"  [headroom] oda_harbor/captains_cabin: walkable={cnt}, clear={hmin}..{hmax} blocks (PASS >=4)")

    # 5. Tall Timber Masts, Crow's Nests, 3D Billowing Wool Sails & Rigging
    # Foremast (x=18, y=7..25)
    for y in range(7, 23):
        s.set(18, y, zc, "minecraft:dark_oak_log[axis=y]" if y <= 16 else "minecraft:spruce_log[axis=y]")
    s.set(18, 23, zc, "minecraft:spruce_fence")
    s.set(18, 24, zc, "minecraft:spruce_fence")
    s.set(18, 25, zc, "minecraft:spruce_fence")
    # Foremast crow's nest (y=22)
    for dx in (-1, 0, 1):
        for dz in (-1, 0, 1):
            if dx == 0 and dz == 0:
                continue
            s.set(18 + dx, 22, zc + dz, "minecraft:spruce_slab[type=top]")
            s.set(18 + dx, 23, zc + dz, "minecraft:spruce_trapdoor[facing=north,half=bottom,open=false]", overwrite=False)

    # Mainmast (x=25, y=7..27)
    for y in range(7, 25):
        s.set(25, y, zc, "minecraft:dark_oak_log[axis=y]" if y <= 17 else "minecraft:spruce_log[axis=y]")
    s.set(25, 25, zc, "minecraft:spruce_fence")
    s.set(25, 26, zc, "minecraft:spruce_fence")
    s.set(25, 27, zc, "minecraft:lightning_rod[facing=up]")
    # Mainmast crow's nest platform (y=23..24)
    for dx in (-1, 0, 1):
        for dz in (-1, 0, 1):
            if dx == 0 and dz == 0:
                continue
            s.set(25 + dx, 23, zc + dz, "minecraft:dark_oak_slab[type=top]")
            if abs(dx) + abs(dz) == 1:
                f = "west" if dx < 0 else ("east" if dx > 0 else ("north" if dz < 0 else "south"))
                s.set(25 + dx, 24, zc + dz, f"minecraft:spruce_trapdoor[facing={f},half=bottom,open=true]")
            else:
                s.set(25 + dx, 24, zc + dz, "minecraft:spruce_fence")

    # Mizzen / Aft Spanker Mast (x=33, y=13..26 — seated on raised poop deck y=13!)
    for y in range(13, 24):
        s.set(33, y, zc, "minecraft:dark_oak_log[axis=y]" if y <= 18 else "minecraft:spruce_log[axis=y]")
    s.set(33, 24, zc, "minecraft:spruce_fence")
    s.set(33, 25, zc, "minecraft:spruce_fence")
    s.set(33, 26, zc, "minecraft:spruce_fence")

    # 2 Tiers of Grand 3D Billowing Sails on Foremast & Mainmast
    _build_curved_sail(s, 18, zc, y_bot=10, y_top=15, half_w=3, belly=2.3, yard_y=16)
    _build_curved_sail(s, 18, zc, y_bot=17, y_top=20, half_w=3, belly=1.9, yard_y=21)
    _build_curved_sail(s, 25, zc, y_bot=10, y_top=16, half_w=4, belly=2.8, yard_y=17)
    _build_curved_sail(s, 25, zc, y_bot=18, y_top=21, half_w=3, belly=2.2, yard_y=22)

    # Triangular Bowsprit Jib Sail (x=7..14, y=10..16)
    for step in range(8):
        jx = 7 + step
        jy_lo = 11 + step // 3
        jy_hi = 11 + int(round(step * 0.85))
        for y in range(jy_lo, jy_hi + 1):
            curve_z = zc - (1 if (step in (3, 4, 5) and y > jy_lo) else 0)
            blk = "minecraft:light_gray_wool" if (y == jy_hi or step == 7) else "minecraft:white_wool"
            s.set(jx, y, curve_z, blk)

    # Aft Triangular / Gaff Spanker Sail on Mizzen Mast (x=33..36, y=16..23)
    for step in range(4):
        mx = 33 + step
        my_lo = 16
        my_hi = 19 + step
        for y in range(my_lo, my_hi + 1):
            sz = zc - (1 if (step in (1, 2) and y > my_lo) else 0)
            blk = "minecraft:light_gray_wool" if (y == my_hi or step == 3) else "minecraft:white_wool"
            s.set(mx, y, sz, blk)
        # Gaff boom & spar
        s.set(mx, 15, zc, "minecraft:dark_oak_slab[type=top]")
        s.set(mx, my_hi + 1, zc, "minecraft:spruce_fence")

    # Iron-Chain Forestays & Topmast Rigging
    _draw_chain_line(s, (6, 11, zc), (18, 22, zc))
    _draw_chain_line(s, (18, 23, zc), (25, 25, zc))
    _draw_chain_line(s, (18, 17, zc), (25, 22, zc))
    _draw_chain_line(s, (25, 25, zc), (33, 24, zc))
    _draw_chain_line(s, (25, 19, zc), (33, 21, zc))
    # Oak-fence / Ladder Shrouds from gunwales up to mastheads
    for mx, top_y in [(18, 16), (25, 18)]:
        for side in (-1, 1):
            for y in range(9, top_y):
                t = (y - 9) / float(max(1, top_y - 9))
                z_shroud = zc + side * max(1, int(round(3.5 * (1.0 - t * 0.72))))
                s.set(mx, y, z_shroud, "minecraft:oak_fence", overwrite=False)

    # Exact Anchors
    s.anchor("oda", 21, 8, zc, facing="west")
    s.anchor("oda_bed", 34, 9, zc - 2, part="head", foot=[33, 9, zc - 2], facing="east")
    s.anchor("ship_deck", 22, 8, zc, facing="west")


def build_oda_harbor() -> VoxelStructure:
    s = VoxelStructure(39, 30, 35, seed=108, name="oda_harbor")
    _build_rocky_shore(s)
    _build_dockside_shed(s, x0=2, z0=8, facing="south")
    _build_dockside_shed(s, x0=23, z0=8, facing="south")
    _build_lighthouse(s)
    _build_thalor_shrine(s)
    _build_pier_and_crane(s)
    _build_galleon(s)
    return s


def main() -> int:
    s = build_oda_harbor()
    nbt_path = ROOT / "pack/kubejs/data/abyssal/structures/oda_harbor.nbt"
    manifest_path = ROOT / "tools/structures/manifests/oda_harbor.json"
    preview_path = ROOT / "tools/structures/out/oda_harbor_preview.png"

    rep = s.save_nbt(nbt_path, validate=True)
    s.save_manifest(
        manifest_path,
        structure_id="abyssal:oda_harbor",
        extra={"ground_y": 6, "water_y": 5},
    )
    render_preview(
        nbt_path,
        preview_path,
        title="ODA HARBOR & CURVED GALLEON",
        manifest_path=manifest_path,
        cut_axis="z",
        cut_pos=25,
        front="south",
    )
    print(
        f"[OK] oda_harbor.nbt | size={rep['size']} | solid={rep['solid_count']} "
        f"| air={rep['air_count']} | palette={rep['palette_size']} | anchors={list(s.anchors.keys())}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
