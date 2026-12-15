# Status: scripter

- **Updated:** 2026-12-15
- **Done:**
  - Read `R\design\CONTRACT.md` (v1.0.0, #10).
- **In Progress:**
  - Designing modular KubeJS 6 architecture under `R\pack\kubejs\`.
  - Writing `startup_scripts` (27 custom items, 18 sound events from CONTRACT v1.0.0) and `lang` files (`en_us.json`, `vi_vn.json`).
  - Waiting on `R\design\lore-data\*.json` from `@lore` and test tooling + mod list from `@packdev`.
- **Next Steps:**
  1. Register all 27 items and 18 sound events in `startup_scripts`.
  2. Write `sync-lore.mjs` to bundle `R\design\lore-data\*.json` into `kubejs/` (with CONTRACT-compliant defaults until `lore-data` is published).
  3. Implement Director pacing & stress model, 15+ Horror events, Choices/Consequences/Endings, Mob/Boss/NPC personalities, Rituals/Create recipes/LootJS fragments.
  4. Verify item/sound ID list with `@artist` and boot-test in `R\test\script-server` (port 25566).
- **Known Problems:** None yet.
- **Key File Paths:**
  - `R\pack\kubejs\startup_scripts\abyssal_registry.js` (planned)
  - `R\pack\kubejs\server_scripts\abyssal\*.js` (planned)
  - `R\pack\kubejs\client_scripts\abyssal_client.js` (planned)
  - `R\pack\kubejs\assets\abyssal\lang\vi_vn.json`, `en_us.json` (planned)
