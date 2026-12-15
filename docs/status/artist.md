# Artist Status (`@artist`)

**Last updated:** 2026-12-15
**Status:** DONE (Phase B Anti-Slop Visual & 3D Model Overhaul) — Audited and upgraded all 21 non-wall story blocks from flat cubes to multi-element sculpted 3D JSON models, replaced generic diamond god seals with 6 distinct hand-drawn heraldic emblems, removed procedural noise static from all 7 Slim-3px Ael Vessel skins, gave all bottle/seal/almanac/chalice/blueprint items distinct silhouettes, fixed `tomb_eight_coffins.png` title typography, and verified everything via `verify_assets.py` (with new automated 3D model geometry/UV validation) + `lint.mjs` + visual contact-sheet inspection.

## Local Art Tooling
- **Venv:** `tools/art/.venv` (Python 3.14 `--system-site-packages` + `soundfile 0.14.0`, gitignored).
- **Verify command:** `tools/art/.venv/Scripts/python.exe tools/art/verify_assets.py`
- **Generator scripts:** `tools/art/gen_font.py`, `gen_items.py`, `gen_patchouli_art.py`, `gen_sounds.py`, `gen_rp_title.py`, `gen_rp_extra.py`, `gen_canon_v3.py`, `verify_assets.py`.
- **Contact sheets:** `tools/art/out/contact.png`, `tools/art/out/contact_canon_v3.png`.

## Anti-Slop Overhaul Upgrades (`#85` / `#90`)
1. **Multi-Element Sculpted 3D JSON Block Models (21/22 story blocks; `tally_wall` remains wall cube w/ `count=7..15`):**
   - **8 Moon-Phase Coffins (`coffin_*.json`, 4 elements each):** stepped base plinth, tapered stone sarcophagus body, overhanging beveled lid cornice, and raised carved moon-phase stone inlay tablet (`[2,13,2]-[14,14,14]`) with chiseled directional relief shading on all 8 lids.
   - **6 God Seals (`seal_<godId>.json` & `*_broken.json`, 3–4 elements each):** replaced identical recolored diamond cubes with **6 distinct hand-drawn 16x16 heraldic pixel emblems** (Aureth solar eye, Thalor abyssal trident & wave, Veyra 8-tooth ember cog, Nyxar 6-point ice crystal, Kaelen amethyst dream eye, Sereth crimson hearth-flame oath ring) on sculpted 3D bas-relief stone tablets (top cap removed & emblem shattered on `broken=true`).
   - **`seal_door.json` (2 elements):** heavy sculpted vault slab with recessed outer frame & brass/teal hollow-circle lock.
   - **`heart_lever.json` (5 elements):** stone plinth, brass mounting housing, fulcrum bracket, angled brass rod (`-22.5°`), and glowing brass-core lever knob.
   - **`ledger_table.json` (4 elements):** stepped Gothic base, central pedestal column, beveled tabletop, and a **3D slanted open Cycle Ledger book** (`+22.5°`) on top.
   - **`eighth_axle.json` (9 elements):** heavy lower base, 4 raised rim walls enclosing a **true recessed hollow axle well**, and 4 raised brass corner gear lugs.
   - **`machine_core.json` (8 elements):** top/bottom containment plates, 4 corner cage pillars, horizontal brass gyro ring, and a **45°-rotated floating inner cyan-white energy core**.
   - **`memory_vial_chest.json` & `relic_chest.json` (3 elements each):** true 14×14×14 sculpted chests (`[1,0,1]-[15,10,15]`) with overhanging lid (`[0.5,10,0.5]-[15.5,14,15.5]`) and protruding 3D front clasp (`[7,7,0]-[9,11,1]`).
2. **Item Silhouette & Texture Polish (`gen_items.py` + `gen_canon_v3.py`):**
   - Differentiated the 3 previously blocky bottle items: `memory_vial.png` (teardrop glass vial), `sculk_antidote.png` (tall slender corked phial), `lantern_oil_mute.png` (spouted brass oil can with handle).
   - Refined `blood_seal_wax.png` into a circular crimson wax seal with gold rune impression & wax drip.
   - Polished `old_almanac.png` (stitched leather lunar book w/ crescent clasp), `brass_compass_blueprint.png` (rolled corner drafting scroll), `ines_mercy_cup.png` (curved Gothic silver chalice w/ frost wisps), `cycle5_note.png` (torn singed parchment w/ wax smudge), `sky_memory.png` (teardrop cobalt star prism), and `boss_core.png`.
3. **7 Slim-3px Ael Vessel Skins (`textures/entity/vessels/*.png`):**
   - Replaced noisy random pixel jitter with clean directional top-down fabric shading, vertical cloak/skirt folds, belt buckles, and laced boots while strictly keeping Ael's unified moon-silver hair & pale grey eyes (CONTRACT §6.1 & Q-10).
   - Fixed Elin's hood edge (smooth draped Gothic mourning hood, removed blocky teal cheek dots), cleaned Yara's tangled hair so both pale grey eyes & sleepless circles read clearly, and refined Wren's articulated Slim brass left arm & iron-riveted half-moon heart.
4. **Codex Plate Typography:** Upgraded `_make_frame` to TrueType bold font (`segoeuib.ttf`), fixing `"TOMB OF EIGHT PHASES"` spacing in `tomb_eight_coffins.png`.
5. **Automated 3D Geometry Gate (`verify_assets.py`):** Added strict validation checking `>=2` elements on all 21 sculpted story blocks, `[from, to]` bounds, valid rotation angles, UV bounds `[0..16]`, and `#texture` ref resolution.

## Complete Asset Manifest Summary
- **Vaelith Font (`abyssal:vaelith`):** `vaelith.json` + `vaelith.png` (256x64, 28 glyphs + `A-Z`).
- **7 Vessel Skins (64x64 RGBA Slim 3px):** `textures/entity/vessels/{elin,lucia,oda,wren,ines,yara,rosa}.png`.
- **23 CONTRACT v2 Items (16x16 RGBA):** 14 kept (incl. `vessel_zero_tag.png` synced to hollow-circle tag) + 9 new (`cycle5_note`, `old_almanac`, `brass_compass_blueprint`, `brass_compass`, `ines_mercy_cup`, `ines_frost_needle`, `core_extractor`, `sky_memory`, `boss_core`).
- **22 CONTRACT v2 Blocks:** 22 blockstates, 35 sculpted/variant block models, 22 item models, 45 unique 16x16 RGBA block textures.
- **32 Mono 44.1 kHz OGG Vorbis Sound Events (`sounds.json`):** 21 v1.1 + 9 CANON v3 + 2 False Treasure Room (`mimic_creak.ogg`, `mimic_ambush.ogg`).
- **`AbyssalCovenantRP` (`pack_format: 15`):** 19 verified RP assets incl. subtle 16-micro-tooth `moon_phases.png` (mirrored at `abyssal:environment/moon_phases_gear.png`), smooth toothless `true_moon.png`, 6-face panorama, title logos, and stereo `abyssal_menu.ogg`.
- **8 Codex Plates (200x200 RGBA):** 5 Patchouli diagrams + 3 CANON v3 plates (`hollow_circle_emblem`, `gear_vs_true_moon`, `tomb_eight_coffins`).
