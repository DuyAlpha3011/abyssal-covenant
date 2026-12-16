"""
Build `false_vault.nbt` — Subterranean Gothic False Treasure Catacomb (7:3 Mimic Vault).

Dimensions: 21 x 12 x 29  (ground_y=1)
Reference: gothic_false_treasure_catacomb_cutaway blueprint.
Anchors: entrance, center, chest_0..chest_9 (5 West facing east, 5 East facing west).
"""

from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))

from nbt_builder import VoxelStructure  # noqa: E402
from voxel_preview import render_preview  # noqa: E402


VAULT_WALL = [
    ("minecraft:deepslate_bricks", 0.48),
    ("minecraft:cracked_deepslate_bricks", 0.24),
    ("minecraft:deepslate_tiles", 0.16),
    ("minecraft:cobbled_deepslate", 0.12),
]

FLOOR_AISLE = [
    ("minecraft:deepslate_bricks", 0.42),
    ("minecraft:cracked_deepslate_bricks", 0.26),
    ("minecraft:deepslate_tiles", 0.22),
    ("minecraft:polished_deepslate", 0.10),
]

ROOF_EXT = [
    ("minecraft:deepslate_bricks", 0.44),
    ("minecraft:cobbled_deepslate", 0.28),
    ("minecraft:deepslate_tiles", 0.18),
    ("minecraft:cracked_deepslate_bricks", 0.10),
]


def _vault_half_width(y: int) -> int:
    """Exterior half-width from cx=10 at each height y=0..11 for pointed Gothic vault."""
    profile = {
        0: 10, 1: 10, 2: 10, 3: 10, 4: 10, 5: 10, 6: 10,
        7: 9,
        8: 8,
        9: 6,
        10: 4,
        11: 2,
    }
    return profile.get(y, 0)


def _vault_inner_half_width(y: int) -> int:
    """Clear interior air half-width from cx=10 at each height y=2..10."""
    profile = {
        2: 7, 3: 7, 4: 7, 5: 7, 6: 7,
        7: 7,
        8: 6,
        9: 4,
        10: 2,
    }
    return profile.get(y, -1)


def build_false_vault() -> VoxelStructure:
    s = VoxelStructure(21, 12, 29, seed=703, name="false_vault")
    cx = 10
    niche_zs = [5, 9, 13, 17, 21]
    rib_zs = [3, 7, 11, 15, 19, 23]

    # 1. Subfloor Foundation (y=0) & Main Catacomb Floor (y=1) for hall z=1..24
    s.weathered_fill(0, 0, 1, 20, 0, 24, [("minecraft:cobbled_deepslate", 0.6), ("minecraft:deepslate_bricks", 0.4)])
    s.weathered_fill(0, 1, 1, 20, 1, 24, FLOOR_AISLE)

    # Ornate Central Mosaic Floor Runner (x=8..12, z=3..24, y=1)
    for z in range(3, 25):
        # Gilded blackstone & chiseled deepslate border rails
        s.set(8, 1, z, "minecraft:gilded_blackstone" if z % 2 == 1 else "minecraft:chiseled_deepslate")
        s.set(12, 1, z, "minecraft:gilded_blackstone" if z % 2 == 1 else "minecraft:chiseled_deepslate")
        # Inner mosaic runner (x=9..11)
        for x in (9, 10, 11):
            if x == 10 and z in niche_zs:
                s.set(x, 1, z, "minecraft:gilded_blackstone")
            elif x == 10 and z in rib_zs:
                s.set(x, 1, z, "minecraft:chiseled_deepslate")
            elif (x + z) % 2 == 0:
                s.set(x, 1, z, "minecraft:deepslate_tiles")
            else:
                s.set(x, 1, z, "minecraft:cracked_deepslate_bricks" if z % 3 == 0 else "minecraft:polished_deepslate")
    # Center focal floor medallion at (10, 1, 13)
    s.set(10, 1, 13, "minecraft:chiseled_deepslate")
    for dx, dz in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
        s.set(10 + dx, 1, 13 + dz, "minecraft:gilded_blackstone")

    # 2. Pointed Gothic Vaulted Shell & Carved Air Interior (z=1..24, y=2..11)
    # Leave everything outside the curved vault roof as structure_void!
    for z in range(1, 25):
        is_end_wall = z in (1, 24)
        for y in range(2, 12):
            hw_ext = _vault_half_width(y)
            hw_in = _vault_inner_half_width(y)
            for dx in range(-hw_ext, hw_ext + 1):
                x = cx + dx
                adx = abs(dx)
                if is_end_wall:
                    # Solid Gothic masonry end walls (North back z=1, South portal wall z=24)
                    if adx == hw_ext and y >= 7:
                        f = "east" if dx < 0 else "west"
                        s.set(x, y, z, f"minecraft:deepslate_brick_stairs[facing={f},half=bottom]")
                    else:
                        s.weathered_fill(x, y, z, x, y, z, VAULT_WALL)
                else:
                    if adx <= hw_in:
                        # Explicitly carve interior hall air
                        s.set(x, y, z, "minecraft:air")
                    elif y >= 7 and adx == hw_ext:
                        # Crisp stepped exterior pointed vault slope
                        f = "east" if dx < 0 else "west"
                        s.set(x, y, z, f"minecraft:deepslate_brick_stairs[facing={f},half=bottom]")
                    else:
                        s.weathered_fill(x, y, z, x, y, z, ROOF_EXT if y >= 7 else VAULT_WALL)

        # Vault crest ridge spine along x=10, y=11
        s.set(cx, 11, z, "minecraft:polished_deepslate")
        if z in rib_zs:
            s.set(cx - 1, 11, z, "minecraft:polished_deepslate")
            s.set(cx + 1, 11, z, "minecraft:polished_deepslate")

    # 3. Massive Wall Buttress Columns & Pointed Transverse Gothic Vault Ribs (z = 3,7,11,15,19,23)
    for rz in rib_zs:
        for side, face_in, face_out in [(-1, "east", "west"), (1, "west", "east")]:
            # Buttress pier projecting inward to x=3 (West) and x=17 (East)
            px = cx + side * 7
            s.set(px, 2, rz, "minecraft:chiseled_deepslate")
            for y in range(3, 7):
                s.set(px, y, rz, "minecraft:polished_deepslate")
            s.set(px, 7, rz, "minecraft:chiseled_deepslate")
            # Warm amber wall lantern/torch sconce on inner rib buttresses (contrast to blue crypt fire!)
            if rz in (7, 11, 15, 19):
                s.set(px - side, 4, rz, f"minecraft:wall_torch[facing={face_in}]")

            # Pointed Gothic transverse vault rib climbing smoothly from (x=3/17, y=7) -> apex (x=10, y=10)
            rib_steps = [
                (7, 7, False),
                (6, 8, True),
                (5, 8, False),
                (4, 9, True),
                (3, 9, False),
                (2, 10, True),
                (1, 10, False),
            ]
            for dist, ry, is_stair in rib_steps:
                rx = cx + side * dist
                if is_stair:
                    s.set(rx, ry, rz, f"minecraft:polished_deepslate_stairs[facing={face_out},half=top]")
                else:
                    s.set(rx, ry, rz, "minecraft:polished_deepslate")
        # Vault rib apex keystone boss at (10, 10, rz)
        s.set(cx, 10, rz, "minecraft:chiseled_deepslate")

    # Longitudinal vault ceiling spine along x=10, y=10
    for z in range(2, 24):
        if z not in rib_zs:
            s.set(cx, 10, z, "minecraft:polished_deepslate_slab[type=top]")

    # 4. Recessed Iron-Barred Side Crypt Niches with Flickering Blue Soul Campfires + Upper Clerestory Arcade
    for nz in niche_zs:
        for side, face_in, face_out in [(-1, "east", "west"), (1, "west", "east")]:
            wall_x = cx + side * 8      # x=2 (West), x=18 (East) — iron bar screen plane
            recess_x = cx + side * 9    # x=1 (West), x=19 (East) — recessed crypt chamber
            back_x = cx + side * 10     # x=0 (West), x=20 (East) — solid dark masonry back

            # Carve pointed crypt niche interior (z-1..z+1, y=2..5)
            for dz in (-1, 0, 1):
                z = nz + dz
                for y in range(2, 6):
                    s.set(recess_x, y, z, "minecraft:air")
                    s.set(back_x, y, z, "minecraft:chiseled_deepslate" if (dz == 0 and y == 3) else "minecraft:deepslate_bricks")
                    # Outer pointed arch screen at wall_x
                    if y == 5 and abs(dz) == 1:
                        s.set(wall_x, y, z, f"minecraft:deepslate_brick_stairs[facing={'north' if dz < 0 else 'south'},half=top]")
                        s.set(recess_x, y, z, f"minecraft:deepslate_brick_stairs[facing={'north' if dz < 0 else 'south'},half=top]")
                    else:
                        s.set(wall_x, y, z, "minecraft:iron_bars[north=true,south=true]")

            # Flickering blue soul campfire inside the iron-barred crypt niche at y=3 (chest-eye height)!
            s.set(recess_x, 2, nz, "minecraft:soul_soil")
            s.set(recess_x, 3, nz, "minecraft:soul_campfire[facing=east,lit=true,signal_fire=false]")
            s.set(wall_x, 2, nz, "minecraft:polished_deepslate_slab[type=bottom]")

            # Upper Clerestory Triforium Blind Arcade (y=6..7) right above each crypt niche!
            for dz in (-1, 0, 1):
                z = nz + dz
                # Keep exterior wall solid at y=6..7 on recess_x; carve recessed arcade on wall_x!
                s.set(recess_x, 6, z, "minecraft:deepslate_bricks")
                s.set(recess_x, 7, z, "minecraft:deepslate_bricks")
                if dz == 0:
                    s.set(wall_x, 6, z, "minecraft:air")
                    s.set(wall_x, 7, z, "minecraft:polished_deepslate_slab[type=top]")
                else:
                    s.set(wall_x, 6, z, "minecraft:deepslate_brick_wall")
                    s.set(wall_x, 7, z, f"minecraft:deepslate_brick_stairs[facing={'north' if dz < 0 else 'south'},half=top]")

    # 5. North End Sanctuary Wall (z=1..2): Grand Recessed Iron-Barred Crypt Arch + Flanking Soul Alcoves
    # Central pointed iron-bar niche (x=8..12, z=2, y=2..6)
    for x in range(8, 13):
        for y in range(2, 7):
            if y == 6 and x in (8, 12):
                s.set(x, y, 2, f"minecraft:deepslate_brick_stairs[facing={'west' if x == 8 else 'east'},half=top]")
            elif y == 6 and x in (9, 11):
                s.set(x, y, 2, f"minecraft:deepslate_brick_stairs[facing={'west' if x == 9 else 'east'},half=top]")
            elif x in (9, 10, 11) and y <= 5:
                s.set(x, y, 2, "minecraft:iron_bars[east=true,west=true]")
            else:
                s.set(x, y, 2, "minecraft:polished_deepslate")
    # Recessed sanctuary soul fire behind North iron grille (z=1)
    s.carve(9, 2, 1, 11, 5, 1)
    s.set(10, 1, 1, "minecraft:soul_soil")
    s.set(10, 2, 1, "minecraft:soul_campfire[facing=south,lit=true,signal_fire=false]")
    s.set(8, 2, 3, "minecraft:polished_deepslate_wall")
    s.set(8, 3, 3, "minecraft:soul_lantern[hanging=false]")
    s.set(12, 2, 3, "minecraft:polished_deepslate_wall")
    s.set(12, 3, 3, "minecraft:soul_lantern[hanging=false]")
    # Back seal behind North soul niche (z=0)
    s.weathered_fill(8, 1, 0, 12, 6, 0, VAULT_WALL)

    # Flanking North corner alcoves (x=5 and x=15, z=2)
    for ax in (5, 15):
        s.set(ax, 2, 2, "minecraft:soul_campfire[facing=south,lit=true,signal_fire=false]")
        s.set(ax, 3, 2, "minecraft:iron_bars[east=true,west=true]")
        s.set(ax, 4, 2, "minecraft:iron_bars[east=true,west=true]")
        s.set(ax, 5, 2, "minecraft:deepslate_brick_slab[type=top]")

    # 6. 10 SYMMETRICAL RAISED STEPPED DEEPSLATE-STAIR PEDESTALS + CHESTS (`chest_0..chest_9`)
    # chest_0..4 on West side (x=5, facing east); chest_5..9 on East side (x=15, facing west)
    chest_idx = 0
    for px, facing in [(5, "east"), (15, "west")]:
        for pz in niche_zs:
            # 3x3 stepped deepslate pedestal at y=2
            s.set(px, 2, pz, "minecraft:chiseled_deepslate")
            s.set(px - 1, 2, pz, "minecraft:deepslate_brick_stairs[facing=east,half=bottom]")
            s.set(px + 1, 2, pz, "minecraft:deepslate_brick_stairs[facing=west,half=bottom]")
            s.set(px, 2, pz - 1, "minecraft:deepslate_brick_stairs[facing=south,half=bottom]")
            s.set(px, 2, pz + 1, "minecraft:deepslate_brick_stairs[facing=north,half=bottom]")
            for cdx in (-1, 1):
                for cdz in (-1, 1):
                    s.set(px + cdx, 2, pz + cdz, "minecraft:deepslate_brick_slab[type=bottom]")

            # Treasure chest centered atop pedestal at y=3, facing inward toward central mosaic runner!
            s.chest(px, 3, pz, facing=facing, chest_type="single")
            s.anchor(f"chest_{chest_idx}", px, 3, pz, facing=facing, side="west" if px == 5 else "east")
            chest_idx += 1

    # 7. 3 Hanging Iron-Chain Gothic Chandeliers (alternating warm lantern & blue soul_lantern!)
    for cz in (7, 13, 19):
        # Vertical chain dropping from vault keystone boss (y=9..8)
        s.set(cx, 9, cz, "minecraft:chain[axis=y]")
        s.set(cx, 8, cz, "minecraft:chain[axis=y]")
        # Wrought-iron cross frame at y=7
        s.set(cx, 7, cz, "minecraft:iron_bars[north=true,south=true,east=true,west=true]")
        s.set(cx - 1, 7, cz, "minecraft:iron_bars[east=true]")
        s.set(cx + 1, 7, cz, "minecraft:iron_bars[west=true]")
        s.set(cx, 7, cz - 1, "minecraft:iron_bars[south=true]")
        s.set(cx, 7, cz + 1, "minecraft:iron_bars[north=true]")
        # Alternating warm gold & eerie cyan hanging lanterns at y=6!
        s.set(cx - 1, 6, cz, "minecraft:lantern[hanging=true]")
        s.set(cx + 1, 6, cz, "minecraft:lantern[hanging=true]")
        s.set(cx, 6, cz - 1, "minecraft:soul_lantern[hanging=true]")
        s.set(cx, 6, cz + 1, "minecraft:soul_lantern[hanging=true]")

    # 8. Scattered Atmospheric Cobwebs in Upper Vault Corners & Rib Intersections
    cobwebs = [
        (4, 8, 4), (16, 8, 6), (5, 9, 10), (15, 9, 12),
        (4, 8, 16), (16, 8, 18), (6, 9, 22), (14, 9, 20),
        (7, 9, 3), (13, 9, 15), (5, 7, 23), (15, 7, 3),
    ]
    for wx, wy, wz in cobwebs:
        if s.get(wx, wy, wz) == ("minecraft:air", ()):
            s.set(wx, wy, wz, "minecraft:cobweb")

    # 9. Grand Stepped Pointed Gothic Archway Entrance Vestibule (z=24..28, x=6..14)
    # Base floor & subfloor under entrance vestibule
    s.weathered_fill(6, 0, 25, 14, 0, 28, [("minecraft:cobbled_deepslate", 0.6), ("minecraft:deepslate_bricks", 0.4)])
    s.weathered_fill(6, 1, 25, 14, 1, 27, FLOOR_AISLE)
    for x in range(8, 13):
        s.set(x, 1, 25, "minecraft:polished_deepslate")
        s.set(x, 1, 26, "minecraft:polished_deepslate")

    # Carve grand portal passage through South wall (z=24..26)
    s.carve(8, 2, 24, 12, 6, 26)
    s.carve(9, 7, 24, 11, 7, 26)

    # Projecting Pointed Gothic Vestibule Gable Arch (z=25..26, x=6..14, y=2..9)
    for vz in (25, 26):
        # Heavy side piers
        for y in range(2, 6):
            s.weathered_fill(6, y, vz, 7, y, vz, VAULT_WALL)
            s.weathered_fill(13, y, vz, 14, y, vz, VAULT_WALL)
        # Stepped pointed Gothic gable crown
        gable_steps = [
            (6, 6, "east"), (7, 7, "east"), (8, 8, "east"), (9, 9, "east"),
            (14, 6, "west"), (13, 7, "west"), (12, 8, "west"), (11, 9, "west"),
        ]
        for gx, gy, gf in gable_steps:
            s.set(gx, gy, vz, f"minecraft:deepslate_brick_stairs[facing={gf},half=bottom]")
            if gy - 1 >= 5 and gx in (7, 8, 9, 11, 12, 13):
                s.set(gx, gy - 1, vz, "minecraft:polished_deepslate")
        s.set(cx, 9, vz, "minecraft:chiseled_deepslate")
        s.set(cx, 8, vz, "minecraft:polished_deepslate")

    # Heavy Iron-Bars Portcullis Gate Framing (open 3x3 walkable passage x=9..11, y=2..4!)
    for ix in range(8, 13):
        # Upper portcullis teeth (y=5..7)
        y_top = 7 if 9 <= ix <= 11 else 6
        for y in range(5, y_top + 1):
            s.set(ix, y, 26, "minecraft:iron_bars[east=true,west=true]")
    # Flanking vertical iron-bar sidelights (x=8 & x=12, y=2..4)
    for y in range(2, 5):
        s.set(8, y, 26, "minecraft:iron_bars[east=true,west=true]")
        s.set(12, y, 26, "minecraft:iron_bars[east=true,west=true]")
    # Inner portal pointed arch trim at z=24
    s.set(8, 5, 24, "minecraft:polished_deepslate_stairs[facing=west,half=top]")
    s.set(12, 5, 24, "minecraft:polished_deepslate_stairs[facing=east,half=top]")
    s.set(9, 6, 24, "minecraft:polished_deepslate_stairs[facing=west,half=top]")
    s.set(11, 6, 24, "minecraft:polished_deepslate_stairs[facing=east,half=top]")
    s.set(10, 7, 24, "minecraft:chiseled_deepslate")

    # Stepped Exterior Threshold Stairs & Cheek Walls (z=27..28)
    for x in range(7, 14):
        s.set(x, 1, 27, "minecraft:deepslate_brick_stairs[facing=north,half=bottom]")
        s.set(x, 0, 28, "minecraft:deepslate_brick_stairs[facing=north,half=bottom]")
    for sx in (6, 14):
        s.set(sx, 2, 27, "minecraft:deepslate_brick_stairs[facing=north,half=bottom]")
        s.set(sx, 1, 27, "minecraft:polished_deepslate")
        s.set(sx, 1, 28, "minecraft:deepslate_brick_stairs[facing=north,half=bottom]")
        # Flanking entrance soul lanterns
        s.set(sx, 3, 26, "minecraft:polished_deepslate_wall", overwrite=False)
    s.set(7, 3, 27, "minecraft:lantern[hanging=false]")
    s.set(13, 3, 27, "minecraft:lantern[hanging=false]")

    # Exact Anchors
    s.anchor("entrance", cx, 2, 27, facing="north")
    s.anchor("center", cx, 2, 13, facing="north")

    return s


def main() -> int:
    s = build_false_vault()
    nbt_path = ROOT / "pack/kubejs/data/abyssal/structures/false_vault.nbt"
    manifest_path = ROOT / "tools/structures/manifests/false_vault.json"
    preview_path = ROOT / "tools/structures/out/false_vault_preview.png"

    rep = s.save_nbt(nbt_path, validate=True)
    s.save_manifest(
        manifest_path,
        structure_id="abyssal:false_vault",
        extra={"ground_y": 1},
    )
    render_preview(
        nbt_path,
        preview_path,
        title="FALSE TREASURE CATACOMB",
        manifest_path=manifest_path,
        cut_axis="x",
        cut_pos=10,
        front="south",
    )
    print(
        f"[OK] false_vault.nbt | size={rep['size']} | solid={rep['solid_count']} "
        f"| air={rep['air_count']} | palette={rep['palette_size']} | anchors={list(s.anchors.keys())}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
