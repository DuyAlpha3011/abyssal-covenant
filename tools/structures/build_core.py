"""
Abyssal Covenant — Core Sanctum (Eighth Axle Clockwork-Sculk Cathedral) Builder.

Generates:
  - pack/kubejs/data/abyssal/structures/core_sanctum.nbt
  - tools/structures/manifests/core_sanctum.json
  - tools/structures/out/core_sanctum_preview.png

Visual reference:
  - eighth_axle_core_sanctum: Subterranean octagonal clockwork-sculk domed cathedral
    (29x19x29, ground_y=3) with 8 towering cut_copper/oxidized_cut_copper/deepslate_tiles
    vertical clockwork ribs curving inward into a grand vaulted dome, recessed lower
    clockwork arches + upper triforium gallery, 4 giant hanging 3D voxel diamond copper
    gears on iron chains with dangling cyan soul lanterns, creeping sculk/sculk_vein/
    sculk_sensor/sculk_catalyst around pillar bases and sunken pit, raised octagonal
    walkway with copper-rimmed sunken pit, sculpted copper-and-deepslate central cage
    housing abyssal:machine_core, flanked by abyssal:ledger_table (left) and
    abyssal:eighth_axle (right).
"""

from __future__ import annotations

import hashlib
import math
import struct
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))

from nbt_builder import VoxelStructure
from voxel_preview import render_preview

# ---------------------------------------------------------------------------
# Structure Constants
# ---------------------------------------------------------------------------
SX, SY, SZ = 29, 19, 29
CX, CZ = 14, 14
GROUND_Y = 3

# ---------------------------------------------------------------------------
# Material Palettes (100% valid Minecraft 1.20.1)
# ---------------------------------------------------------------------------
DOME_SHELL = [
    ("minecraft:deepslate_tiles", 0.45),
    ("minecraft:cracked_deepslate_tiles", 0.18),
    ("minecraft:deepslate_bricks", 0.25),
    ("minecraft:cobbled_deepslate", 0.12),
]

FLOOR_TILES = [
    ("minecraft:deepslate_tiles", 0.44),
    ("minecraft:deepslate_bricks", 0.28),
    ("minecraft:polished_deepslate", 0.18),
    ("minecraft:cracked_deepslate_tiles", 0.10),
]

SCULK_PIT = [
    ("minecraft:sculk", 0.62),
    ("minecraft:deepslate_tiles", 0.20),
    ("minecraft:sculk_catalyst", 0.10),
    ("minecraft:polished_deepslate", 0.08),
]


def _h01(seed: int, x: int, y: int, z: int) -> float:
    h = hashlib.blake2b(struct.pack(">qiii", seed, x, y, z), digest_size=8).digest()
    return struct.unpack(">Q", h)[0] / float(1 << 64)


def _oct_dist(dx: float, dz: float) -> float:
    ax, az = abs(dx), abs(dz)
    return max(ax, az, (ax + az) * 0.70710678)


def _dome_inner_radius(y: int) -> float:
    """Smooth octagonal/domed interior profile rising from y=2 to apex y=17."""
    if y <= 10:
        return 11.4
    t = (y - 10.0) / 7.6
    if t >= 1.0:
        return 0.0
    return 11.4 * math.sqrt(max(0.0, 1.0 - (t ** 1.55)))


def _place_hanging_diamond_gear(
    s: VoxelStructure,
    gx: int,
    gy: int,
    gz: int,
    tangent: tuple[int, int],
    ceiling_y: int,
) -> None:
    """
    Build a giant 5x5 3D voxel diamond copper gear suspended on iron chains
    with a glowing cyan soul lantern dangling underneath (matching blueprint!).
    `tangent` is (tx, tz) unit-ish diagonal direction along the gear plane:
    e.g., (1, 1) or (1, -1).
    """
    tx, tz = tangent
    # 5x5 rotated diamond in (u, dy) where |u| + |dy| <= 2
    for u in range(-2, 3):
        for dy in range(-2, 3):
            manh = abs(u) + abs(dy)
            if manh > 2:
                continue
            bx = gx + u * tx
            by = gy + dy
            bz = gz + u * tz
            if manh == 0:
                # Dark mechanical axle hub
                s.set(bx, by, bz, "minecraft:polished_deepslate")
            elif manh == 1:
                # Inner oxidized/weathered bronze spider ring (open spokes on diagonals)
                if u == 0 or dy == 0:
                    s.set(bx, by, bz, "minecraft:oxidized_cut_copper")
                else:
                    s.set(bx, by, bz, "minecraft:exposed_cut_copper")
            else:
                # Outer gleaming copper gear teeth
                if abs(u) == 2 or abs(dy) == 2:
                    s.set(bx, by, bz, "minecraft:cut_copper")
                else:
                    s.set(bx, by, bz, "minecraft:exposed_cut_copper")

    # Hanging chain from top of diamond (gy + 2) up to dome ceiling
    for cy in range(gy + 3, ceiling_y + 1):
        cur = s.get(gx, cy, gz)
        if cur is None or cur[0] == "minecraft:air":
            s.set(gx, cy, gz, "minecraft:chain[axis=y]")
        else:
            break

    # Dangling chain + glowing cyan soul lantern below bottom tooth (gy - 2)
    s.set(gx, gy - 3, gz, "minecraft:chain[axis=y]")
    s.set(gx, gy - 4, gz, "minecraft:soul_lantern[hanging=true]")


def build_core_sanctum() -> VoxelStructure:
    s = VoxelStructure(SX, SY, SZ, seed=2026, name="core_sanctum")

    # =======================================================================
    # PART 1: OCTAGONAL DOMED CATHEDRAL SHELL & INTERIOR CARVING (y = 0..18)
    # =======================================================================
    for y in range(SY):
        r_in = _dome_inner_radius(y)
        r_out = (r_in + 2.1) if y >= 11 else 13.4
        for x in range(SX):
            for z in range(SZ):
                dx, dz = x - CX, z - CZ
                od = _oct_dist(dx, dz)

                if y == 0:
                    if od <= 13.4:
                        s.set(x, y, z, "minecraft:deepslate_tiles")
                elif y == 1:
                    if od <= 13.4:
                        # Subfloor & sunken pit floor (pit at od < 4.6)
                        if od < 4.6:
                            r = _h01(901, x, y, z)
                            if r < 0.65:
                                s.set(x, y, z, "minecraft:sculk")
                            elif r < 0.78:
                                s.set(x, y, z, "minecraft:sculk_catalyst")
                            else:
                                s.set(x, y, z, "minecraft:deepslate_tiles")
                        else:
                            s.set(x, y, z, "minecraft:deepslate_bricks")
                elif y == 2:
                    if od < 4.6:
                        s.set(x, y, z, "minecraft:air")
                    elif od <= 11.4:
                        # Main lower cathedral floor ring
                        r = _h01(902, x, y, z)
                        if r < 0.44:
                            s.set(x, y, z, "minecraft:deepslate_tiles")
                        elif r < 0.72:
                            s.set(x, y, z, "minecraft:deepslate_bricks")
                        elif r < 0.88:
                            s.set(x, y, z, "minecraft:polished_deepslate")
                        else:
                            s.set(x, y, z, "minecraft:sculk")
                    elif od <= 13.4:
                        s.set(x, y, z, "minecraft:deepslate_bricks")
                elif y <= 17:
                    if od < r_in:
                        s.set(x, y, z, "minecraft:air")
                    elif od <= r_out:
                        r = _h01(910 + y, x, y, z)
                        if r < 0.48:
                            s.set(x, y, z, "minecraft:deepslate_tiles")
                        elif r < 0.72:
                            s.set(x, y, z, "minecraft:deepslate_bricks")
                        elif r < 0.88:
                            s.set(x, y, z, "minecraft:cracked_deepslate_tiles")
                        else:
                            s.set(x, y, z, "minecraft:cobbled_deepslate")
                else:
                    # Top dome crown cap at y=18
                    if od <= 4.6:
                        s.set(x, y, z, "minecraft:deepslate_tiles")

    # =======================================================================
    # PART 2: UPPER GALLERY / TRIFORIUM LEDGE & RECESSED WALL ARCHES
    # =======================================================================
    # Recessed gallery ledge around the perimeter at y=9..10 (between pillars)
    for x in range(SX):
        for z in range(SZ):
            od = _oct_dist(x - CX, z - CZ)
            if 9.9 <= od <= 11.4:
                s.set(x, 9, z, "minecraft:polished_deepslate")
                if od <= 10.6:
                    s.set(x, 10, z, "minecraft:deepslate_brick_wall")

    # 4 Cardinal Lower Clockwork Wall Arches (North z=2, South z=26, West x=2, East x=26)
    # Framed in gleaming oxidized_cut_copper with dark bronze sealed vault doors
    # (South wall stays open as grand entrance portal into the sanctum!)
    cardinal_specs = [
        ("north", 0, -1, 1, 0),
        ("south", 0, 1, 1, 0),
        ("west", -1, 0, 0, 1),
        ("east", 1, 0, 0, 1),
    ]
    for cname, dx_n, dz_n, tx, tz in cardinal_specs:
        # Arch wall plane sits at radius 11..12
        wx = CX + dx_n * 11
        wz = CZ + dz_n * 11
        bx = CX + dx_n * 12
        bz = CZ + dz_n * 12
        is_entrance = (cname == "south")

        for u in range(-3, 4):
            ax = wx + u * tx
            az = wz + u * tz
            rx = bx + u * tx
            rz = bz + u * tz
            au = abs(u)

            # Lower arch frame (y=3..8)
            for y in range(3, 9):
                if au == 3 and y <= 7:
                    s.set(ax, y, az, "minecraft:oxidized_cut_copper")
                elif au == 2 and y == 7:
                    s.set(ax, y, az, "minecraft:oxidized_cut_copper")
                elif au <= 1 and y == 8:
                    s.set(ax, y, az, "minecraft:oxidized_cut_copper")
                elif (au <= 2 and y <= 6) or (au <= 1 and y == 7):
                    if is_entrance:
                        # Open South grand entry arch carved all the way through
                        s.set(ax, y, az, "minecraft:air")
                        s.set(rx, y, rz, "minecraft:air")
                        s.set(CX + dx_n * 13 + u * tx, y, CZ + dz_n * 13 + u * tz, "minecraft:air")
                    else:
                        # Recessed sealed clockwork copper vault door
                        s.set(ax, y, az, "minecraft:air")
                        if au == 0 and y in (4, 5):
                            s.set(rx, y, rz, "minecraft:exposed_cut_copper")
                        elif (au + y) % 2 == 0:
                            s.set(rx, y, rz, "minecraft:cut_copper")
                        else:
                            s.set(rx, y, rz, "minecraft:dark_oak_planks")

            # Open South entrance outer sculpted copper portal frame (z=26..27)
            if is_entrance:
                ox = CX + dx_n * 13 + u * tx
                oz = CZ + dz_n * 13 + u * tz
                if au == 3 and y <= 7:
                    s.set(ox, y, oz, "minecraft:oxidized_cut_copper" if y in (3, 6, 7) else "minecraft:cut_copper")
                elif au == 2 and y == 7:
                    s.set(ox, y, oz, "minecraft:oxidized_cut_copper")
                elif au <= 1 and y == 8:
                    s.set(ox, y, oz, "minecraft:cut_copper")
                elif au == 0 and y == 9:
                    s.set(ox, y, oz, "minecraft:oxidized_cut_copper")
            # Upper triforium arch surround above gallery (y=11..13)
            if au == 3:
                s.set(ax, 11, az, "minecraft:polished_deepslate")
                s.set(ax, 12, az, "minecraft:oxidized_cut_copper")
            elif au == 2:
                s.set(ax, 12, az, "minecraft:deepslate_brick_stairs[facing=north,half=top]" if tx else "minecraft:deepslate_brick_stairs[facing=west,half=top]")
                s.set(ax, 13, az, "minecraft:oxidized_cut_copper")
            elif au <= 1:
                s.set(ax, 13, az, "minecraft:oxidized_cut_copper")

    # =======================================================================
    # PART 3: 8 TOWERING CLOCKWORK RIBS CURVING INWARD INTO THE VAULTED DOME
    # =======================================================================
    # Exact 8 octagonal pier anchors flanking the 4 cardinal arches
    rib_piers = [
        (10, 4), (18, 4),
        (24, 10), (24, 18),
        (18, 24), (10, 24),
        (4, 18), (4, 10),
    ]

    for px, pz in rib_piers:
        # Unit inward vector toward (CX, CZ)
        vx = CX - px
        vz = CZ - pz
        vlen = math.hypot(vx, vz)
        ux, uz = vx / vlen, vz / vlen
        # Perpendicular tangent for 2-block-thick monumental pier flanks
        px_t, pz_t = -uz, ux

        # Vertical clockwork pier shaft (y = 2..11)
        for y in range(2, 12):
            # Core dark deepslate pier behind the copper face
            s.set(px, y, pz, "minecraft:deepslate_tiles")
            # Flank thickening blocks for massive Gothic cathedral pier profile
            fx1 = int(round(px + px_t))
            fz1 = int(round(pz + pz_t))
            fx2 = int(round(px - px_t))
            fz2 = int(round(pz - pz_t))
            for fx, fz in ((fx1, fz1), (fx2, fz2)):
                if y <= 3:
                    s.set(fx, y, fz, "minecraft:sculk")
                elif y in (6, 10):
                    s.set(fx, y, fz, "minecraft:oxidized_cut_copper")
                else:
                    s.set(fx, y, fz, "minecraft:deepslate_bricks")

            # Gleaming inward-facing vertical copper rib stripe!
            ix = int(round(px + ux * 1.1))
            iz = int(round(pz + uz * 1.1))
            if y == 2:
                s.set(ix, y, iz, "minecraft:sculk")
            elif y == 3:
                s.set(ix, y, iz, "minecraft:sculk_catalyst" if (px + pz) % 4 == 0 else "minecraft:sculk")
            elif y in (6, 10):
                # Signature horizontal verdigris oxidized copper bands!
                s.set(ix, y, iz, "minecraft:oxidized_cut_copper")
            elif y == 11:
                s.set(ix, y, iz, "minecraft:cut_copper")
            else:
                s.set(ix, y, iz, "minecraft:cut_copper" if (y % 2 == 0) else "minecraft:exposed_cut_copper")

            # External structural clockwork buttress rib along outside of dome (y=2..12)
            ex = int(round(px - ux * 2.1))
            ez = int(round(pz - uz * 2.1))
            if s.in_bounds(ex, y, ez):
                if y in (2, 6, 10):
                    s.set(ex, y, ez, "minecraft:oxidized_cut_copper")
                elif y % 2 == 1:
                    s.set(ex, y, ez, "minecraft:cut_copper")
                else:
                    s.set(ex, y, ez, "minecraft:polished_deepslate")

        # Curving vaulted clockwork dome rib (y = 11..17) arcing from pier to central oculus!
        for step in range(1, 16):
            frac = step / 15.0  # 0 at pier -> 1 at oculus ring (r=2.0)
            y_f = 11.0 + 6.4 * math.sin(frac * math.pi * 0.5)
            r_f = (vlen - 0.8) * (1.0 - frac * 0.82)
            rx = int(round(CX - ux * r_f))
            rz = int(round(CZ - uz * r_f))
            ry = min(17, int(round(y_f)))

            # Alternating copper & oxidized copper vault rib blocks
            if step in (4, 8, 12, 15):
                rib_mat = "minecraft:oxidized_cut_copper"
            elif step % 2 == 0:
                rib_mat = "minecraft:cut_copper"
            else:
                rib_mat = "minecraft:exposed_cut_copper"
            s.set(rx, ry, rz, rib_mat)
            # External matching copper spine ridge over dome exterior
            er_f = r_f + 1.8
            erx = int(round(CX - ux * er_f))
            erz = int(round(CZ - uz * er_f))
            ery = min(18, ry + 1)
            if s.in_bounds(erx, ery, erz):
                s.set(erx, ery, erz, "minecraft:oxidized_cut_copper" if step in (4, 8, 12, 15) else "minecraft:exposed_cut_copper")
            # Dark deepslate backing right behind/above the copper rib
            if ry + 1 <= 18:
                s.set(rx, ry + 1, rz, "minecraft:deepslate_tiles", overwrite=False)

    # Central Vault Dome Oculus Ring (y = 17, r ≈ 2..3) + Exterior Copper Crown Ring (y = 18)
    for dx in range(-3, 4):
        for dz in range(-3, 4):
            od = _oct_dist(dx, dz)
            if 1.6 <= od <= 2.6:
                mat = "minecraft:oxidized_cut_copper" if (abs(dx) + abs(dz)) % 2 == 0 else "minecraft:cut_copper"
                s.set(CX + dx, 17, CZ + dz, mat)
                s.set(CX + dx, 18, CZ + dz, mat)
            elif od < 1.6:
                s.set(CX + dx, 17, CZ + dz, "minecraft:deepslate_tiles")
                s.set(CX + dx, 18, CZ + dz, "minecraft:polished_deepslate_slab[type=bottom]")
    s.set(CX, 17, CZ, "minecraft:sea_lantern")
    s.set(CX, 18, CZ, "minecraft:oxidized_cut_copper")
    s.set(CX, 16, CZ, "minecraft:chain[axis=y]")
    s.set(CX, 15, CZ, "minecraft:soul_lantern[hanging=true]")

    # =======================================================================
    # PART 4: RAISED OCTAGONAL WALKWAY, COPPER-RIMMED SUNKEN PIT & ENTRY STAIRS
    # =======================================================================
    # Raised octagonal inner deck (y = 3, od in [4.5, 8.2])
    for x in range(CX - 9, CX + 10):
        for z in range(CZ - 9, CZ + 10):
            dx, dz = x - CX, z - CZ
            od = _oct_dist(dx, dz)
            if 4.5 <= od <= 8.2:
                # Inner octagonal copper lip framing the sunken sculk pit!
                if od <= 5.35:
                    mat = "minecraft:cut_copper" if (x + z) % 3 != 0 else "minecraft:exposed_cut_copper"
                    s.set(x, 3, z, mat)
                else:
                    r = _h01(950, x, 3, z)
                    if r < 0.45:
                        s.set(x, 3, z, "minecraft:deepslate_bricks")
                    elif r < 0.72:
                        s.set(x, 3, z, "minecraft:deepslate_tiles")
                    elif r < 0.88:
                        s.set(x, 3, z, "minecraft:polished_deepslate")
                    else:
                        s.set(x, 3, z, "minecraft:sculk")
                # Solid base under raised deck
                s.set(x, 2, z, "minecraft:deepslate_bricks")

    # Wide Monumental Entry Steps up onto the Raised Octagonal Deck (all 4 cardinal sides!)
    # South foreground wide 5-block staircase (matching blueprint foreground!)
    for x in range(CX - 2, CX + 3):
        s.set(x, 3, CZ + 9, "minecraft:deepslate_brick_stairs[facing=north,half=bottom]")
        s.set(x, 2, CZ + 9, "minecraft:deepslate_bricks")
        s.set(x, 2, CZ + 10, "minecraft:polished_deepslate")
    # North, West, East 3-block entry staircases
    for u in range(-1, 2):
        s.set(CX + u, 3, CZ - 9, "minecraft:deepslate_brick_stairs[facing=south,half=bottom]")
        s.set(CX - 9, 3, CZ + u, "minecraft:deepslate_brick_stairs[facing=east,half=bottom]")
        s.set(CX + 9, 3, CZ + u, "minecraft:deepslate_brick_stairs[facing=west,half=bottom]")
    # Cheek plinths flanking South grand steps
    for sx_c in (CX - 3, CX + 3):
        s.set(sx_c, 3, CZ + 9, "minecraft:polished_deepslate")
        s.set(sx_c, 4, CZ + 9, "minecraft:deepslate_brick_slab[type=bottom]")

    # Copper trim steps descending slightly into pit edge on N/S/E/W
    s.set(CX, 2, CZ + 4, "minecraft:cut_copper_stairs[facing=south,half=bottom]")
    s.set(CX, 2, CZ - 4, "minecraft:cut_copper_stairs[facing=north,half=bottom]")
    s.set(CX - 4, 2, CZ, "minecraft:cut_copper_stairs[facing=west,half=bottom]")
    s.set(CX + 4, 2, CZ, "minecraft:cut_copper_stairs[facing=east,half=bottom]")

    # =======================================================================
    # PART 5: CENTRAL SCULPTED COPPER-AND-DEEPSLATE CORE CAGE (14, y, 14)
    # =======================================================================
    # Base plinth rising out of the sunken sculk pit (y=1..2)
    s.fill(CX - 1, 1, CZ - 1, CX + 1, 2, CZ + 1, "minecraft:polished_deepslate")
    # 4 corner oxidized copper plinth piers + cardinal copper flange stairs
    for cx_c in (CX - 1, CX + 1):
        for cz_c in (CZ - 1, CZ + 1):
            s.set(cx_c, 2, cz_c, "minecraft:oxidized_cut_copper")
    s.set(CX, 2, CZ - 2, "minecraft:cut_copper_stairs[facing=south,half=bottom]")
    s.set(CX, 2, CZ + 2, "minecraft:cut_copper_stairs[facing=north,half=bottom]")
    s.set(CX - 2, 2, CZ, "minecraft:cut_copper_stairs[facing=east,half=bottom]")
    s.set(CX + 2, 2, CZ, "minecraft:cut_copper_stairs[facing=west,half=bottom]")
    # Cardinal oxidized copper knee posts framing the cage
    for ox, oz in ((CX, CZ - 2), (CX, CZ + 2), (CX - 2, CZ), (CX + 2, CZ)):
        s.set(ox, 1, oz, "minecraft:deepslate_bricks")

    # THE MACHINE CORE glowing brilliantly cyan at exact center (14, 3, 14)!
    s.set(CX, 3, CZ, "abyssal:machine_core")
    s.anchor("machine_core", CX, 3, CZ)
    # Suspended cyan soul lantern inside upper cage amplifying the core radiance
    s.set(CX, 4, CZ, "minecraft:soul_lantern[hanging=true]")

    # Sculpted open 4-corner cage lattice (y=3..4) so machine_core shines from all 4 sides!
    for cx_c in (CX - 1, CX + 1):
        for cz_c in (CZ - 1, CZ + 1):
            s.set(cx_c, 3, cz_c, "minecraft:deepslate_brick_wall")
            s.set(cx_c, 4, cz_c, "minecraft:iron_bars")
    # Subtle copper cage bars on upper half (y=4) on cardinal sides while leaving y=3 open to click core
    s.set(CX, 4, CZ - 1, "minecraft:iron_bars[east=true,west=true]")
    s.set(CX, 4, CZ + 1, "minecraft:iron_bars[east=true,west=true]")
    s.set(CX - 1, 4, CZ, "minecraft:iron_bars[north=true,south=true]")
    s.set(CX + 1, 4, CZ, "minecraft:iron_bars[north=true,south=true]")

    # Sculpted Copper Canopy Hood (y=5..6) matching Reference Image 3!
    s.fill(CX - 1, 5, CZ - 1, CX + 1, 5, CZ + 1, "minecraft:cut_copper")
    s.set(CX, 5, CZ - 2, "minecraft:cut_copper_stairs[facing=south,half=top]")
    s.set(CX, 5, CZ + 2, "minecraft:cut_copper_stairs[facing=north,half=top]")
    s.set(CX - 2, 5, CZ, "minecraft:cut_copper_stairs[facing=east,half=top]")
    s.set(CX + 2, 5, CZ, "minecraft:cut_copper_stairs[facing=west,half=top]")
    for cx_c in (CX - 1, CX + 1):
        for cz_c in (CZ - 1, CZ + 1):
            s.set(cx_c, 6, cz_c, "minecraft:cut_copper_slab[type=bottom]")
    s.set(CX, 6, CZ, "minecraft:oxidized_cut_copper")
    s.set(CX, 6, CZ - 1, "minecraft:cut_copper_stairs[facing=south,half=bottom]")
    s.set(CX, 6, CZ + 1, "minecraft:cut_copper_stairs[facing=north,half=bottom]")
    s.set(CX - 1, 6, CZ, "minecraft:cut_copper_stairs[facing=east,half=bottom]")
    s.set(CX + 1, 6, CZ, "minecraft:cut_copper_stairs[facing=west,half=bottom]")
    s.set(CX, 7, CZ, "minecraft:lightning_rod")

    # =======================================================================
    # PART 6: LEDGER TABLE (LEFT), EIGHTH AXLE (RIGHT) & SPAWN ANCHOR
    # =======================================================================
    # Left (West-South) on raised octagonal deck: abyssal:ledger_table
    s.set(9, 3, 17, "minecraft:polished_deepslate")
    s.set(9, 4, 17, "abyssal:ledger_table")
    s.anchor("ledger_table", 9, 4, 17, facing="east")

    # Right (East-South) on raised octagonal deck: abyssal:eighth_axle
    s.set(19, 3, 17, "minecraft:polished_deepslate")
    s.set(19, 4, 17, "abyssal:eighth_axle")
    s.anchor("eighth_axle", 19, 4, 17, facing="west")

    # Spawn anchor at top of South grand entry steps facing North straight at Machine Core!
    s.set(CX, 3, 21, "minecraft:polished_deepslate")
    s.anchor("spawn", CX, 4, 21, facing="north")

    # =======================================================================
    # PART 7: 4 GIANT HANGING 3D VOXEL DIAMOND COPPER GEARS & SOUL LANTERNS
    # =======================================================================
    # Suspended in all 4 diagonal bays facing the central core (y=9..13, lanterns at y=7)!
    gear_configs = [
        (9,  11, 9,  (1, -1)),  # NW bay
        (19, 11, 9,  (1,  1)),  # NE bay
        (9,  11, 19, (1,  1)),  # SW bay
        (19, 11, 19, (1, -1)),  # SE bay
    ]
    for gx, gy, gz, tang in gear_configs:
        _place_hanging_diamond_gear(s, gx, gy, gz, tang, ceiling_y=16)

    # 4 Tall Perimeter Hanging Cyan Soul Lanterns in cardinal arches
    for lx, lz in ((CX, 6), (CX, 22), (6, CZ), (22, CZ)):
        for cy in range(10, 16):
            cur = s.get(lx, cy, lz)
            if cur is None or cur[0] == "minecraft:air":
                s.set(lx, cy, lz, "minecraft:chain[axis=y]")
            else:
                break
        s.set(lx, 9, lz, "minecraft:soul_lantern[hanging=true]")

    # =======================================================================
    # PART 8: CREEPING SCULK, SCULK VEINS, SENSORS & CATALYSTS
    # =======================================================================
    # Sculk sensors & catalysts nestled in the sunken pit (y=2) and outer floor ring (y=3)
    pit_sculk_props = [
        (12, 2, 11, "minecraft:sculk_sensor"),
        (16, 2, 11, "minecraft:sculk_catalyst"),
        (11, 2, 16, "minecraft:sculk_catalyst"),
        (17, 2, 16, "minecraft:sculk_sensor"),
        (12, 2, 17, "minecraft:sculk_vein[down=true]"),
        (16, 2, 17, "minecraft:sculk_vein[down=true]"),
    ]
    for sx_p, sy_p, sz_p, bspec in pit_sculk_props:
        cur = s.get(sx_p, sy_p, sz_p)
        if cur is None or cur[0] == "minecraft:air":
            s.set(sx_p, sy_p, sz_p, bspec)

    # Outer cathedral ring creeping sculk patches + sensors + catalysts around pillar bases
    outer_sculk_clusters = [
        (8, 3, 6, "minecraft:sculk_sensor"),
        (20, 3, 6, "minecraft:sculk_catalyst"),
        (6, 3, 9, "minecraft:sculk_catalyst"),
        (22, 3, 9, "minecraft:sculk_sensor"),
        (6, 3, 20, "minecraft:sculk_sensor"),
        (22, 3, 20, "minecraft:sculk_catalyst"),
        (9, 3, 22, "minecraft:sculk_catalyst"),
        (19, 3, 22, "minecraft:sculk_sensor"),
        (11, 3, 4, "minecraft:sculk"),
        (17, 3, 4, "minecraft:sculk"),
        (4, 3, 12, "minecraft:sculk"),
        (24, 3, 12, "minecraft:sculk"),
    ]
    for sx_p, sy_p, sz_p, bspec in outer_sculk_clusters:
        cur = s.get(sx_p, sy_p, sz_p)
        if cur is None or cur[0] == "minecraft:air":
            s.set(sx_p, sy_p, sz_p, bspec)
            s.set(sx_p, sy_p - 1, sz_p, "minecraft:sculk")

    # Organic sculk veins creeping across floor tiles & raised octagonal deck edges
    for x in range(4, SX - 4):
        for z in range(4, SZ - 4):
            od = _oct_dist(x - CX, z - CZ)
            # Pit veins (y=2)
            if 2.2 <= od <= 4.3 and _h01(977, x, 2, z) < 0.28:
                cur = s.get(x, 2, z)
                if cur is not None and cur[0] == "minecraft:air":
                    s.set(x, 2, z, "minecraft:sculk_vein[down=true]")
            # Outer floor ring veins (y=3)
            elif 8.5 <= od <= 10.6 and _h01(983, x, 3, z) < 0.24:
                cur = s.get(x, 3, z)
                if cur is not None and cur[0] == "minecraft:air":
                    # Keep South entry walkway clean
                    if not (11 <= x <= 17 and z >= 21):
                        s.set(x, 3, z, "minecraft:sculk_vein[down=true]")
            # Subtle sculk veins on raised deck corners (avoiding anchors & spawn)
            elif 6.0 <= od <= 7.8 and _h01(991, x, 4, z) < 0.12:
                if (x, z) not in ((9, 17), (19, 17), (14, 21), (14, 20)):
                    cur = s.get(x, 4, z)
                    if cur is not None and cur[0] == "minecraft:air":
                        s.set(x, 4, z, "minecraft:sculk_vein[down=true]")

    return s


def main() -> int:
    struct = build_core_sanctum()

    nbt_path = ROOT / "pack" / "kubejs" / "data" / "abyssal" / "structures" / "core_sanctum.nbt"
    manifest_path = ROOT / "tools" / "structures" / "manifests" / "core_sanctum.json"
    preview_path = ROOT / "tools" / "structures" / "out" / "core_sanctum_preview.png"

    rep = struct.save_nbt(nbt_path, validate=True)
    struct.save_manifest(
        manifest_path,
        structure_id="abyssal:core_sanctum",
        extra={"ground_y": GROUND_Y},
    )
    # Cutaway at z=19 slices away the South front dome wall so the ENTIRE interior cathedral
    # is on full display: copper ribs, 4 hanging diamond gears, sunken copper-rimmed pit,
    # glowing cyan Machine Core cage, Ledger Table, Eighth Axle & creeping sculk!
    render_preview(
        nbt_path,
        preview_path,
        title="EIGHTH AXLE CORE SANCTUM",
        manifest_path=manifest_path,
        cut_axis="z",
        cut_pos=19,
        front="south",
    )

    print(f"[core_sanctum] PASS={rep['ok']} size={rep['size']} solid={rep['solid_count']} air={rep['air_count']} palette={rep['palette_size']} anchors={len(struct.anchors)}")
    if rep["warnings"]:
        for w in rep["warnings"]:
            print(f"  WARN: {w}")
    return 0 if rep["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
