# Artist Status (`@artist`)

**Last updated:** 2026-12-15
**Python environment:** `C:\Users\duyhi\AppData\Local\Programs\Python\Python312\python.exe` (`pillow`, `numpy`, `soundfile` with OGG Vorbis verified).

## Done
- `R\pack\resourcepacks\AbyssalCovenantRP\pack.mcmeta` (`pack_format: 15`)
- `R\pack\resourcepacks\AbyssalCovenantRP\assets\minecraft\texts\splashes.txt` (30 unsettling Vietnamese splash lines)

## In Progress
- Generating Vaelith bitmap glyph sheet (`vaelith.png` + `vaelith.json`) per `CONTRACT.md` §2.

## Next Steps
1. Run `R\tools\art\gen_font.py` to produce `R\pack\kubejs\assets\abyssal\textures\font\vaelith.png` and `R\pack\kubejs\assets\abyssal\font\vaelith.json`.
2. Write and run `R\tools\art\gen_items.py` for all 27 `abyssal:<id>` 16x16 item textures (`CONTRACT.md` §9).
3. Write and run `R\tools\art\gen_sounds.py` for all 18 mono OGG sound events + `sounds.json` (`CONTRACT.md` §10).
4. Write and run `R\tools\art\gen_rp.py` for `AbyssalCovenantRP` (`pack.png`, `minecraft.png`, `edition.png`, 6-face seamless cubemap panorama, `options_background.png`, `widgets.png`, `moon_phases.png`, menu music OGG + `sounds.json`).
5. Write and run `R\tools\art\verify_assets.py` + generate `R\tools\art\out\contact.png`.
6. Check with `@quests` on any Patchouli rune image pages needed, and post `@coordinator [done]`.

## Key File Paths
- `R\tools\art\` (generator & verification scripts, output contact sheet at `R\tools\art\out\contact.png`)
- `R\pack\kubejs\assets\abyssal\` (font, item textures, sounds, `sounds.json`)
- `R\pack\resourcepacks\AbyssalCovenantRP\` (resource pack)
