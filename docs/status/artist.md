# Artist Status (`@artist`)

**Last updated:** 2026-12-15
**Status:** DONE (Phase B — CONTRACT v2.0.0 + False Treasure Room Audio) — All CONTRACT v2.0.0 ("Tám Pha Trăng") visual assets, custom block models & blockstates, 32 mono OGG Vorbis sound events (30 CONTRACT v2 + 2 False Treasure Room Mimic Vault events `mimic_creak`/`mimic_ambush`), fixed 7 Slim-3px Ael Vessel skins (per `HOI_LORE.md` Q-10 & CONTRACT §6.1), and subtle gear-tooth moon (per Q-10 & CONTRACT §14) generated, verified (`verify_assets.py` exit 0), and visually inspected via `tools/art/out/contact.png` & `tools/art/out/contact_canon_v3.png`.

## Local Art Tooling
- **Venv:** `tools/art/.venv` (Python 3.14 `--system-site-packages` + `soundfile 0.14.0`, gitignored).
- **Verify command:** `tools/art/.venv/Scripts/python.exe tools/art/verify_assets.py`
- **Generator scripts:** `tools/art/gen_font.py`, `gen_items.py`, `gen_patchouli_art.py`, `gen_sounds.py`, `gen_rp_title.py`, `gen_rp_extra.py`, `gen_canon_v3.py`, `verify_assets.py`.
- **Contact sheets:** `tools/art/out/contact.png`, `tools/art/out/contact_canon_v3.png`.

## Completed Deliverables — CONTRACT v2.0.0

### 1. Seven Vessel Skins (7 × 64x64 RGBA, SLIM 3px Arms — CONTRACT §6.1 & Q-10)
All 7 share **Ael's unified pale lunar-ivory face, moon-silver grey hair, and pale grey eyes**, differentiated strictly by each god's mark and role outfit (Slim 3px arm UV layout verified transparent on unused cols 54..55 / 46..47):
- `pack/kubejs/assets/abyssal/textures/entity/vessels/elin.png` — Dark tomb-keeper hood with muted sculk-teal trim, waxing-gibbous chest crest, memory vial & tomb key.
- `pack/kubejs/assets/abyssal/textures/entity/vessels/lucia.png` — Cloudy milky-white blind eyes beneath ivory-gold blindfold, golden halo circlet, full-moon breastplate, crimson sash, steel pauldrons.
- `pack/kubejs/assets/abyssal/textures/entity/vessels/oda.png` — Sun-tanned Ael skin, wet salt-matted darker silver-grey hair, navy sea-captain greatcoat, brass buttons, sea-foam scarf.
- `pack/kubejs/assets/abyssal/textures/entity/vessels/wren.png` — Cropped singed silver-grey hair with charcoal tips & cheek soot, brass goggles, exposed brass clockwork heart engraved with half-moon, Slim 3px mechanical brass left arm.
- `pack/kubejs/assets/abyssal/textures/entity/vessels/ines.png` — Braided silver-grey hair with frozen ice-crystal tips, wolf-fur winter healer mantle, waning-crescent pin, apothecary phials.
- `pack/kubejs/assets/abyssal/textures/entity/vessels/yara.png` — Long wild tangled silver-grey hair falling unevenly across face, sleepless undereye shadows, pale dream-shroud nightgown, barefoot.
- `pack/kubejs/assets/abyssal/textures/entity/vessels/rosa.png` — Silver-grey hair tucked under arched cream linen baker's headscarf, flour-dusted apron over terracotta dress, gold wedding ring on left hand.

### 2. Subtle Gear-Tooth False Moon & True Whole Moon (CONTRACT §14 & Q-10)
- `pack/resourcepacks/AbyssalCovenantRP/assets/minecraft/textures/environment/moon_phases.png` (128x64 RGBA) — Replaced v1.1 blood-slit moon with the **subtle gear-tooth moon** (clean cool ivory-silver full moon with zero red tint; 16 low-alpha micro-serrations + whisper-faint concentric ring only noticeable on close inspection; New Moon phase 4 is a dark slate hollow ring). Mirrored at `pack/resourcepacks/AbyssalCovenantRP/assets/abyssal/textures/environment/moon_phases_gear.png`.
- `pack/resourcepacks/AbyssalCovenantRP/assets/abyssal/textures/environment/true_moon.png` (64x64 RGBA) — Pure, luminous, completely smooth, organic whole full moon of Ael with **zero** gear teeth for True Ending `"Tên"`.

### 3. Custom Item Textures (23/23 CONTRACT v2.0.0 §12.1 & §12.3, 16x16 RGBA)
- **Kept (14):** `lore_tablet_fragment`, `covenant_codex`, `true_lexicon`, `vessel_zero_tag` (**updated from `hollow_circle_tag.png` per §12.1**), `ash_cog_offering`, `memory_vial`, `blood_seal_wax`, `abyssal_pearl_offering`, `solar_cinder`, `frost_marrow_offering`, `dream_incense`, `hearth_charm`, `sculk_antidote`, `lantern_oil_mute`.
- **New in v2 (9):** `cycle5_note`, `old_almanac`, `brass_compass_blueprint`, `brass_compass`, `ines_mercy_cup`, `ines_frost_needle`, `core_extractor`, `sky_memory`, `boss_core`.
- *(Note: 13 removed v1.1 item PNGs + `hollow_circle_tag.png` remain archived in `textures/item/` per §12.2.)*

### 4. Custom Block Textures, Models & Blockstates (22/22 CONTRACT v2.0.0 §12.4)
All JSONs UTF-8 without BOM under `pack/kubejs/assets/abyssal/{blockstates,models/block,models/item}/`, synced to `@scripter` `#46` properties (`45` unique 16x16 RGBA block textures under `textures/block/`):
- **8 Moon-Phase Coffins (sculpted sarcophagus 3D models, default `""` variant):** `coffin_full`, `coffin_waning_gibbous`, `coffin_third_quarter`, `coffin_waning_crescent`, `coffin_waxing_crescent`, `coffin_first_quarter`, `coffin_waxing_gibbous`, `coffin_new` (textures in `textures/block/coffin/`).
- **`tally_wall` (`count=7..15` blockstate variants):** `tally_wall_7.png` .. `tally_wall_15.png` (plus `tally_wall.png`), 9 models (`tally_wall_7..15.json`).
- **`seal_door` (default `""` variant):** `seal_door.png`.
- **6 God Seals (`broken=false` / `broken=true` variants):** `seal_aureth`, `seal_thalor`, `seal_veyra`, `seal_nyxar`, `seal_kaelen`, `seal_sereth` (12 intact/broken textures + 12 block models).
- **6 Interactive Story Blocks (default `""` variant):**
  - `heart_lever` (3D angled brass lever model + half-moon plate)
  - `ledger_table` (`cube_bottom_top`: `ledger_table_top/side`)
  - `eighth_axle` (`cube_bottom_top`: `eighth_axle_top/side`)
  - `machine_core` (`cube_all`: `machine_core`)
  - `memory_vial_chest` (`orientable`: `memory_vial_chest_top/front/side`)
  - `relic_chest` (`orientable`: `relic_chest_top/front/side` with engraved hollow circle)

### 5. Positional Mono OGG Sound Events (32/32: 30 CONTRACT v2.0.0 §12.6 + 2 False Treasure Room)
All 44.1 kHz MONO OGG Vorbis under `pack/kubejs/assets/abyssal/sounds/` + `sounds.json` (UTF-8 without BOM):
- **Kept (21 v1.1 events, 34 OGG files):** intact.
- **New in v2 (9 events, 9 OGG files):** `bell_opening` (`bell/opening.ogg`), `bell_self_toll` (`bell/self_toll.ogg`), `bell_heat_toll` (`bell/heat_toll.ogg`), `bell_reset` (`bell/reset.ogg`), `string_snap` (`ritual/string_snap.ogg`), `seal_crack` (`ritual/seal_crack.ogg`), `spirit_wake` (`ritual/spirit_wake.ogg`), `memory_flood` (`ritual/memory_flood.ogg`), `true_moon_rise` (`ritual/true_moon_rise.ogg`).
- **False Treasure Room (7:3 Mimic Vault, 2 events, 2 OGG files):**
  - `mimic_creak` (`pack/kubejs/assets/abyssal/sounds/mimic_creak.ogg`, subtitle `subtitles.abyssal.mimic_creak`) — eerie low wooden chest lid creak + faint metallic latch rattle for the 36.88s frozen tension window.
  - `mimic_ambush` (`pack/kubejs/assets/abyssal/sounds/mimic_ambush.ogg`, subtitle `subtitles.abyssal.mimic_ambush`) — sharp wooden jaw snap + deep guttural lunge + low dread sting for room-wide Mimic ambush.

### 6. Font, Resource Pack Branding & Codex Plates
- **Vaelith Font (`abyssal:vaelith`):** intact (`vaelith.json` + `vaelith.png`, 28 glyphs + `A-Z`).
- **`AbyssalCovenantRP` (`pack_format: 15`):** `pack.mcmeta`, `pack.png`, title logos, 6-face panorama + overlay, `splashes.txt`, `options_background.png`, 4 block accents, subtle gear `moon_phases.png` + `true_moon.png`, seamless stereo `abyssal_menu.ogg`.
- **200x200 Codex Plates (8 total):** 5 Patchouli diagrams (`textures/gui/patchouli/`) + 3 CANON v3 plates (`textures/gui/canon_v3/{hollow_circle_emblem,gear_vs_true_moon,tomb_eight_coffins}.png`).
