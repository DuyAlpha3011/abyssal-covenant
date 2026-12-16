# Abyssal Covenant — Minecraft 1.20.1 Structure `.nbt` Toolkit

Pure-Python pipeline for authoring AAA-detail Minecraft 1.20.1 `StructureTemplate` `.nbt` files (`DataVersion = 3465`), exporting relative anchor manifests, and rendering 1600×1200 4-angle 3D isometric inspection sheets.

## Files

- `tools/structures/nbt_builder.py` — Stdlib-only Big-Endian gzipped `.nbt` serializer, reader, round-trip validator, and `VoxelStructure` Gothic/medieval builder class.
- `tools/structures/voxel_preview.py` — Fast (`~0.3s`) PIL + NumPy 4-angle 3D isometric voxel renderer (`tools/art/.venv/Scripts/python.exe`).

## Quick Usage (Architects)

```python
import sys
from pathlib import Path

sys.path.insert(0, "tools/structures")
from nbt_builder import VoxelStructure
from voxel_preview import render_preview

s = VoxelStructure(25, 28, 25, seed=42, name="village_chapel")

wall_pal = [
    ("minecraft:deepslate_bricks", 0.50),
    ("minecraft:cracked_deepslate_bricks", 0.25),
    ("minecraft:mossy_stone_bricks", 0.15),
    ("minecraft:tuff", 0.10),
]

# Grounded base apron + weathered walls + interior air carving
s.foundation_skirt(4, 4, 20, 20, y_ground=3, depth=3)
s.hollow_box(4, 3, 4, 20, 12, 20, wall_pal, floor_block="minecraft:polished_deepslate", ceiling_block="minecraft:air")

# Architectural helpers
s.pillar_with_base_cap(4, 3, 4, height=10)
s.flying_buttress(4, 3, 12, direction="west", height=9, reach=3)
s.ribbed_vault(5, 5, 19, 19, y_spring=10, arch_height=4, axis="z", rib_spacing=4)
y_top = s.pitched_roof(
    4, 4, 20, 20, y_base=12, axis="z",
    stair_block="minecraft:deepslate_tile_stairs",
    slab_block="minecraft:deepslate_tile_slab",
    trim_stair="minecraft:polished_deepslate_stairs",
    gable_blocks=wall_pal, overhang=1, steep=False,
)
s.spire(12, y_top, 8, base_radius=2, height=8)
s.gothic_arch(12, 4, 20, width=3, height=5, axis="x")
s.stained_window(12, 6, 4, width=3, height=4, axis="x", pane_block="minecraft:blue_stained_glass_pane")
s.hanging_lantern(12, 13, 12, chain_len=2, lantern="minecraft:soul_lantern")
s.door(12, 4, 20, "minecraft:dark_oak_door", facing="south")
s.chest(12, 4, 6, facing="south", loot_table="minecraft:chests/simple_dungeon")

# Record exact relative coordinates for KubeJS placement/binding
s.anchor("npc_hollis", 12, 4, 10, facing="south")
s.anchor("entrance_door", 12, 4, 20)

# Save gzipped 1.20.1 .nbt (auto round-trip validated) + manifest + 4-angle render
nbt_path = Path("pack/kubejs/data/abyssal/structures/village_chapel.nbt")
s.save_nbt(nbt_path, validate=True)
s.save_manifest("tools/structures/manifests/village_chapel.json", structure_id="abyssal:village_chapel")
render_preview(nbt_path, "tools/structures/out/village_chapel.png", title="VILLAGE CHAPEL")
```

## Key Conventions

- **Unset voxels (`None` / `minecraft:structure_void`)** are omitted from `.nbt` so existing world terrain is preserved.
- **Explicit `"minecraft:air"`** (via `s.carve(...)` or `hollow_box(..., interior="minecraft:air")`) IS written into `.nbt` so subterranean rooms and building interiors carve cleanly out of hills/stone.
- **Block spec syntax:** `"minecraft:deepslate_brick_stairs[facing=north,half=bottom]"` or shorthand `"deepslate_bricks"` or custom `"abyssal:coffin_new"` / `"abyssal:tally_wall[count=7]"`.
- **Available helpers on `VoxelStructure`:**
  - Core: `set`, `get`, `fill`, `carve`, `clear_void`, `hollow_box`, `weathered_fill`
  - Architecture: `pitched_roof`, `gothic_arch`, `ribbed_vault`, `flying_buttress`, `pillar_with_base_cap`, `stained_window`, `hanging_lantern`, `spiral_staircase`, `foundation_skirt`, `spire`, `door`, `bed`, `chest`
  - Metadata & IO: `anchor`, `save_manifest`, `save_nbt`, `from_nbt`, `stats`

## CLI Usage

Run with the project Python venv (`tools/art/.venv/Scripts/python.exe`):

```powershell
# Validate one or more .nbt templates (round-trip 1.20.1 DataVersion/palette/bounds check)
tools/art/.venv/Scripts/python.exe tools/structures/nbt_builder.py pack/kubejs/data/abyssal/structures/*.nbt

# Render a 1600x1200 4-angle architectural inspection sheet PNG
tools/art/.venv/Scripts/python.exe tools/structures/voxel_preview.py `
  pack/kubejs/data/abyssal/structures/starting_crypt.nbt `
  tools/structures/out/starting_crypt.png `
  --title "STARTING CRYPT" --cut-axis z --front south
```

### 4-Angle Inspection Sheet Panels
1. **Top-Left:** Front-Left Isometric Exterior (SW → NE, showing South `+Z` + West `-X` + Top)
2. **Top-Right:** Back-Right Isometric Exterior (NE → SW, showing North `-Z` + East `+X` + Top)
3. **Bottom-Left:** Front Orthographic Elevation (straight-on silhouette & roof pitch check + `Y` ruler)
4. **Bottom-Right:** Interior Cross-Section Cutaway (slices front half away along `--cut-axis` / `--cut-pos`; red-tinted edges mark sliced walls)
