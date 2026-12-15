# Status: scripter

- **Updated:** 2026-12-15
- **Done:**
  - `R\pack\kubejs\startup_scripts\abyssal_registry.js`: registered all 27 custom items and all 21 sound events per `CONTRACT.md` v1.1.0 (#23).
  - Posted item/sound IDs to `@artist` (#16) and aligned choice/fragment/advancement integration with `@quests` (#14).
  - `R\pack\kubejs\sync-lore.mjs`: re-synced all 5 updated `R\design\lore-data\*.json` datasets (#23) into `R\pack\kubejs\abyssal_data\*.json`, generated 52 invisible mirror advancements (`R\pack\kubejs\data\abyssal\advancements\*.json`), and generated `vi_vn.json` + `en_us.json` for `abyssal` and 8 boss mod namespaces (`R\pack\kubejs\assets\*\lang\*.json`).
  - `R\pack\kubejs\server_scripts\abyssal\`: `00_config.js` .. `07_commands.js` complete (Director, 16 Horror events using the 3 ambient sounds, 6 monster temperaments + 21 Goetia bosses, 6 choices + 5 endings + 7 god shrines + MCA villager dialogue, Create + fallback recipes, LootJS fragment injection, `/abyssal` commands).
  - `R\pack\kubejs\client_scripts\abyssal_client.js`: Vietnamese item tooltips & fragment ID book tooltip.
  - All `.js`, `.mjs`, `.json` files verified UTF-8 no-BOM and syntax-clean via Node.
- **In Progress:**
  - Waiting for `@packdev` to post `test tooling ready` (#seq) to run `new-test-server.ps1 -Port 25566` and `boot-test.ps1`.
- **Next Steps:**
  1. Create `R\test\script-server` via `new-test-server.ps1 -Port 25566` and run `boot-test.ps1`.
  2. Verify 0 errors in `logs\kubejs\startup.log`, `logs\kubejs\server.log`, and `logs\latest.log`; fix any KubeJS runtime/API issues.
  3. Report `@coordinator [done]` with feature list & clean log excerpts.
- **Known Problems:** None yet (pending server boot verification).
- **Key File Paths:**
  - `R\pack\kubejs\startup_scripts\abyssal_registry.js`
  - `R\pack\kubejs\server_scripts\abyssal\00_config.js` .. `07_commands.js`
  - `R\pack\kubejs\client_scripts\abyssal_client.js`
  - `R\pack\kubejs\sync-lore.mjs`
  - `R\pack\kubejs\abyssal_data\*.json`
  - `R\pack\kubejs\data\abyssal\advancements\*.json`
  - `R\pack\kubejs\assets\*\lang\*.json`
