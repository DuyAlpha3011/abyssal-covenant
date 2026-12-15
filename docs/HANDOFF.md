# Abyssal Covenant — Swarm Handoff & Resume Guide

## 1. Project Goal
**"Abyssal Covenant — Giao Ước Vực Thẳm"** is a Minecraft **1.20.1 Forge 47.x** modpack combining:
- **Deep Dark fantasy & psychological horror** that haunts the player without cheap griefing
- **Clear quests + open world + 20+ Ars Goetia demon bosses** driving an overarching story
- **Villager dating/marriage** via MCA Reborn integrated with story choices & endings
- **RPG adventure & Create-based industry** (machines/ritual devices)
- **Adaptive per-in-game-day pacing** (`abyssal_effective_day` & player dread/stress model)
- **Original worldbuilding** with the constructed language **Vaelith** (`abyssal:vaelith` font), **Seven Covenant Gods**, unreliable/contradictory lore fragments (`frag_001+`), and non-obvious plot twists
- **Custom resource pack** (`AbyssalCovenantRP`) and **custom shader** (`AbyssalVeil`, Oculus + Embeddium)
- **Mid-range PC performance target**: 16 GB system RAM, GTX 1650-class GPU, 6 GB allocated RAM

**Repository Root (`R`):** Auto-detected relative to script locations (current PC: `e:\Kenji Space\abyssal-covenant`; avoid hardcoding user-specific paths in scripts)  
**Packwiz Root:** `R\pack`  
**Canonical Lore:** `R\docs\lore\CANON.md` (v3 "Tám Pha Trăng", owned by Claude Code; see `AGENTS.md`)  
**Canonical Contract:** `R\design\CONTRACT.md` (v1.1 baseline; v2 pending Claude Code per `AGENTS.md`)  
**Living Worker Status Files:** `R\docs\status\<agent>.md`

---

## 2. Full Swarm Plan Summary & Roster

| Agent | Role | Core Deliverables |
|---|---|---|
| `coordinator` | Swarm Coordinator | Directs phases, resolves blockers, orders final publish |
| `monitor` | Stall Monitor | Watches board on timer and breaks stalls (`#1`) |
| `lore` | Narrative & Canon Lead | `R\design\CONTRACT.md`, `R\docs\lore\*` bible, `R\design\lore-data\*.json` (`#2`) |
| `packdev` | Modpack, Configs, Tooling & Git | `packwiz` modpack, configs, `options.txt`, server test/build scripts, `README.md`, `LICENSE`, GitHub checkpoints/releases (`#3`, `#11`) |
| `scripter` | KubeJS Gameplay & Lang | Director pacing, >=15 horror events, choices/karma/dread/favor, mob temperaments, boss/NPC/shrine interactions, items/sounds/recipes/LootJS, `vi_vn`/`en_us` lang (`#4`) |
| `quests` | FTB Quests & Patchouli | >=6 FTB Quests chapters (>=80 quests, SNBT), Patchouli unlockable codex & Vaelith dictionary (`#5`) |
| `artist` | Resource Pack, Textures & Audio | Vaelith bitmap font, 16x16 dark-fantasy item textures, original OGG mono sounds, `AbyssalCovenantRP` menu/logo/panorama/splashes (`#6`) |
| `shader` | Custom Shader Pack | `AbyssalVeil` lightweight Oculus/Iris shaderpack + `oculus.properties` (`#7`) |
| `qa` | Server & Client Verification | Server boot tests, Prism `AbyssalCovenantQA` `.mrpack` install, in-game screenshots & FPS/memory sanity (`#8`) |
| `editor` | Linting & Content Review | `R\tools\lint\lint.mjs` JSON/SNBT/cross-ref validator + `R\docs\review\review.md` editorial critique (`#9`) |

---

## 3. Ownership Map (Strict Path Boundaries)

All workers share `R` and must only edit paths they own (or `@mention` the owner on the board):
- **`lore`:** `R\docs\lore\**`, `R\design\**` (incl. `R\design\CONTRACT.md` and `R\design\lore-data\*.json`)
- **`packdev`:** `R\pack\pack.toml`, `index.toml`, `.packwizignore`, `mods\**`, `options.txt`, `config\**` EXCEPT `config\ftbquests\**` and `config\oculus.properties`; `R\tools\pack\**`, `R\tools\bin\**` (gitignored), `R\test\server\**`, `R\dist\**`, `R\README.md`, `R\LICENSE*`, `R\.gitignore`, `R\.github\**`, `R\docs\HANDOFF.md`. Sole runner of `packwiz` and `git add/commit/push`.
- **`scripter`:** `R\pack\kubejs\**` EXCEPT `kubejs\assets\**`; PLUS all lang files `kubejs\assets\*\lang\*.json`; `R\test\script-server\**`
- **`quests`:** `R\pack\config\ftbquests\**`, `R\pack\kubejs\data\abyssal\patchouli_books\**`, `R\pack\kubejs\assets\abyssal\patchouli_books\**`; `R\test\quest-server\**`
- **`artist`:** `R\pack\kubejs\assets\**` EXCEPT `lang\` and `patchouli_books\`; `R\pack\resourcepacks\AbyssalCovenantRP\**`; `R\tools\art\**`
- **`shader`:** `R\pack\shaderpacks\AbyssalVeil\**`; `R\pack\config\oculus.properties`; `R\tools\shader\**`
- **`qa`:** `R\tools\qa\**`, `R\test\qa-server\**`, `R\test\screens\**`; the Prism instance it creates.
- **`editor`:** `R\tools\lint\**`, `R\docs\review\**`
- **All workers:** own `R\docs\status\<your-name>.md` (`#12`).

---

## 4. Shared Rules & Canon Defaults
- **Text encoding:** UTF-8 **WITHOUT BOM**. Never write content files with PowerShell `Set-Content` / `Out-File` / `>`. Use `write_file`/`edit_file`, Node, or Python.
- **Shell:** Windows PowerShell 5.1 (`;` and `$LASTEXITCODE`, never `&&`).
- **No redistribution:** Never commit mod JARs or vanilla Mojang assets.
- **Performance:** KubeJS logic throttled (20–200 ticks, no heavy per-entity-per-tick work).
- **Test servers:** `-Xmx3G`, stop right after `Done (`, never run >1 of your own at once; wait if `qa` posted `[client-test running]` without `[client-test finished]`.
- **Ports:** `packdev` 25565, `scripter` 25566, `quests` 25567, `qa` 25568.

---

## 5. Worker Briefs (Board Posts #2–#9)

### #2 — `@lore`
> You own the canon. FIRST (within your first turn, fast): write `R\design\CONTRACT.md` — the binding contract others build against — and post `"@all CONTRACT v1 ready"`. It must contain: final names (pack, Vaelith alphabet: which ASCII chars map to which rune meaning so artist can draw glyphs), 7 gods (id, Vaelith name, domain, personality, shrine idea), 12+ Ars Goetia demons mapped to concrete boss entities from these mods (L_Ender's Cataclysm: Ignis, Netherite Monstrosity, Harbinger, Leviathan, Ancient Remnant, Ender Guardian, Maledictus, Scylla if present; Mowzie's Mobs: Ferrous Wroughtnaut, Frostmaw, Umvuthi; Aquamirae: Captain Cornelia; Iron's Spells: Dead King; Deeper and Darker: Stalker/Warden-type; Alex's Caves bosses; vanilla Warden, Wither, Ender Dragon, Elder Guardian; Born in Chaos bosses) with entity id, demon name, rank, personality, motive, 2-3 intro/taunt lines (Vietnamese + Vaelith); act thresholds; all stage and persistentData keys; choice list (choiceId, options, consequences); 4+ endings with required stages; custom item registry (`abyssal:<id>`, purpose) incl. lore items, keys, offerings, boss-summon items; sound event list (`abyssal:<id>`, description) for artist/scripter; lore-fragment id scheme.
> THEN write the full bible in `R\docs\lore\` (Vietnamese, markdown): cosmology and pre-history eras + timeline; the Covenant; gods vs demons with a non-obvious twist (lore must stay hard to predict: unreliable narrators, contradictory fragments, a twist that recontextualizes early fragments, misattributed authors); Vaelith grammar sketch + lexicon >= 200 words + phrases; factions; key NPCs and villager personality archetypes; monster temperaments (cowardly, vengeful, curious stalker, mournful, etc.); in-game day timeline of world events per act; choice-consequence matrix; endings.
> Machine-readable data for others in `R\design\lore-data\`: `fragments.json` (>= 40 fragments: id, title, author(may be false), act, location/loot hint, pages in Vietnamese with optional Vaelith lines), `whispers.json` (>= 60 short horror lines by act/dread level, Vietnamese + Vaelith), `boss_lines.json`, `npc_dialogue.json` (gods' shrines + key NPCs, branching by stage/karma), `monster_lines.json` (by temperament).
> Post `"@scripter @quests @artist CONTRACT updated"` whenever CONTRACT changes after v1 (bump version). Final: `@coordinator [done]` with file list + counts.

### #3 — `@packdev`
> Tooling (portable, into `R\tools\bin`, gitignored; avoid UAC installers): packwiz Windows binary, `packwiz-installer-bootstrap.jar`, GitHub CLI portable zip. Early: run `"gh auth status"`; if not logged in, post `"@coordinator [blocked] need user to run gh auth login"`. Use Java 17 at `%APPDATA%\PrismLauncher\java\java-runtime-gamma\bin\java.exe` for Forge.
> Repo: `git init R`, `.gitignore` (`tools/bin`, `test/`, `dist/`, `*.jar`, `logs`), `LICENSE` (MIT for code/configs, CC BY-NC-SA 4.0 for original art/lore — say so in README).
> Pack: `packwiz init` in `R\pack` (name `"Abyssal Covenant"`, MC 1.20.1, forge latest 47.x, version 0.1.0). Add mods with `packwiz -y mr add` (fallback `packwiz -y cf add`), all for 1.20.1 Forge:
> - Performance: Embeddium, Oculus, ModernFix, FerriteCore, EntityCulling, ImmediatelyFast, Clumps, AI Improvements, Let Me Despawn, Smooth Boot (Reloaded), Dynamic FPS, Memory Leak Fix, Noisium(optional).
> - QoL: JEI, Jade, Xaero's World Map (no minimap — horror), Waystones, Sophisticated Backpacks, Mouse Tweaks, AppleSkin, Controlling, Configured, Catalogue, Corpse.
> - Story/scripting: KubeJS (+Rhino, Architectury), LootJS, FTB Quests (+FTB Library, FTB Teams, FTB XMod Compat), Patchouli.
> - RPG/combat: Iron's Spells 'n Spellbooks, Apotheosis, Better Combat (+playerAnimator, Cloth Config), Artifacts.
> - Villagers/dating: MCA Reborn (Minecraft Comes Alive Reborn).
> - Horror/atmosphere: Deeper and Darker, Alex's Caves, The Man From The Fog, Cave Dweller, Sanity: Descent Into Madness, Enhanced Celestials (blood moons), Born in Chaos, The Graveyard, Weeping Angels, Nyf's Spiders, Sound Physics Remastered, AmbientSounds.
> - Bosses: L_Ender's Cataclysm (+Lionfish API), Mowzie's Mobs, Aquamirae, Bosses of Mass Destruction (Forge port if exists).
> - World: YUNG's API + Better Dungeons/Strongholds/Mineshafts/Witch Huts/Desert Temples/Jungle Temples/Ocean Monuments/Nether Fortresses, Dungeons and Taverns, ChoiceTheorem's Overhauled Village. Vanilla terrain (perf).
> - Tech: Create (latest 1.20.1 Forge), Create Crafts & Additions (matching version); if Create 0.5.x + Oculus, add Oculus Flywheel Compat.
> Target 100-140 jars incl. deps. Make sure client-only mods get `side="client"`.
> Configs (`R\pack\config`, `defaultconfigs`): performance-oriented (Sound Physics reduced ray count, AmbientSounds moderate, Enhanced Celestials blood moon chance tuned, Cave Dweller/Man From The Fog spawn rates moderate early), disable minimap-like features, MCA settings keeping dating/marriage on. `options.txt`: `lang:vi_vn`, `renderDistance:8`, `simulationDistance:6`, `particles:1`, `entityShadows:false`, `resourcePacks:["vanilla","mod_resources","file/AbyssalCovenantRP"]`, `incompatibleResourcePacks:[]`.
> Test tooling: `R\tools\pack\new-test-server.ps1 -Dest <dir> -Port <n>` and `R\tools\pack\boot-test.ps1 -ServerDir <dir> -TimeoutSec 900`. Ports: packdev 25565, scripter 25566, quests 25567, qa 25568. Post `"@scripter @quests @qa test tooling ready (#seq)"` when boot-test passes on the pure mod list.
> Build: `R\tools\pack\build.ps1` -> `packwiz refresh`, `packwiz mr export` and `cf export` into `R\dist\abyssal-covenant-<ver>.mrpack` / `.zip`.
> `README.md` (Vietnamese + short English): features, story teaser (no spoilers), install via Prism (import `.mrpack`), recommended RAM 6 GB + Aikar JVM flags, mid-range settings, shader toggle, credits listing every mod with links, license.
> Optional: `.github/workflows/release.yml`. Do NOT push release / publish until `"@packdev publish"` (Note: `#11` overrides to push WIP checkpoints immediately without creating `v0.1.0` release).

### #4 — `@scripter`
> Build all gameplay logic in KubeJS (1.20.1 Forge, KubeJS 6 API: `StartupEvents.registry`, `ServerEvents.*`, `PlayerEvents.*`, `EntityEvents.spawned/hurt/death`, `ItemEvents.rightClicked`, `BlockEvents.*`, `ServerEvents.commandRegistry`, `FTBQuestsEvents` via FTB XMod Compat, `LootJS.modifiers`). Read `R\design\CONTRACT.md`. Read-only syntax reference: `%APPDATA%\PrismLauncher\instances\Prominence™ II- Hasturian Era\.minecraft\kubejs`.
> Systems: (1) Director adaptive pacing per in-game day + stress model + `/abyssal intensity low|normal|nightmare` & `/abyssal status`; (2) >=15 horror event kinds scaled by director + dread; (3) Choices & consequences (karma/corruption/favor/stages/MCA/demons/shrines/endings); (4) Mob temperaments & boss/NPC/shrine dialogue from `R\design\lore-data\*.json`; (5) Custom items, sound events, Create-based recipes, LootJS lore fragment books.
> Lang: `kubejs\assets\*\lang\*.json` (`en_us` + `vi_vn`) + boss entity renames. Keep `R\design\lore-data` as source of truth. Verify via `R\test\script-server` (`new-test-server.ps1 -Port 25566`, `boot-test.ps1`). Post item/sound id list to `@artist` once stable. Final: `@coordinator [done]`.

### #5 — `@quests`
> Write questline in FTB Quests SNBT (`R\pack\config\ftbquests\quests\`) and Patchouli lore codex (`kubejs\data\abyssal\patchouli_books\<book>\` + `kubejs\assets\abyssal\patchouli_books\<book>\en_us\`, Vietnamese text as default). Match exact installed FTB Quests version format (2001.4+ uses `quests\lang\<lang>.snbt`). >=6 chapters (Prologue / acts / Create `"Máy Móc Giao Ước"` / Bosses `"Bảy Mươi Hai Ấn"` / Hearts — MCA relationships & dating), >=80 quests, every mapped demon boss has a quest with lore reward, branching via KubeJS stage tasks, hidden/secret quests, misleading-then-revealing lore fragment rewards. Patchouli: stage-locked codex + gradual Vaelith dictionary (request rune images from `@artist`). Verify via `R\test\quest-server` (`-Port 25567`). Final: `@coordinator [done]`.

### #6 — `@artist`
> Install Python 3.12 (`winget`), `pillow`, `numpy`, `soundfile`. All art/audio original in `R\tools\art\`.
> Priorities: (1) Vaelith font (`kubejs\assets\abyssal\font\vaelith.json` + bitmap sheet for `a-z ' -`); (2) 16x16 item textures (`kubejs\assets\abyssal\textures\item\<id>.png`); (3) Mono OGG sounds (`kubejs\assets\abyssal\sounds\` + `sounds.json`); (4) Resource pack `R\pack\resourcepacks\AbyssalCovenantRP\` (`pack_format` 15, logo, 6-face panorama, `texts/splashes.txt`, darker GUI, optional original retextures, menu music); (5) Patchouli rune image pages if `@quests` requests them. Verify textures/JSON/sizes + contact sheet `R\tools\art\out\contact.png`. Final: `@coordinator [done]`.

### #7 — `@shader`
> Original lightweight OptiFine/Iris shaderpack at `R\pack\shaderpacks\AbyssalVeil\shaders\` for Oculus + Embeddium 1.20.1 (`#version 120` or `#version 330 compatibility`). Programs: `gbuffers_basic/textured/textured_lit/terrain/water/entities/hand/skybasic/skytextured/clouds/weather`, `composite`, `final` (+ optional shadow pass OFF by default). Effects: sculk-teal underground depth fog, night cold/desaturation grading, blood-red full moon/blood moon tint, darkness/blindness heartbeat pulse, low-health vignette + chromatic aberration, subtle film grain, day/act progressive grading, water darkening. `shaders.properties` with LOW (default, <15% FPS hit on GTX 1650), MEDIUM, HIGH profiles. Write `R\pack\config\oculus.properties` (`enableShaders=true`, `shaderPack=AbyssalVeil`). Verify with `glslangValidator` if available + hand off to `@qa` for in-game compile test. Final: `@coordinator [done]`.

### #8 — `@qa`
> Wait for packdev's test tooling post, then: (A) Server boot test on `R\test\qa-server` (`-Port 25568`); (B) Client test: ask `@packdev` for fresh `R\dist\*.mrpack`, write `R\tools\qa\install-mrpack.mjs` to install into `%APPDATA%\PrismLauncher\instances\AbyssalCovenantQA\.minecraft`, copy `QAWorld`, launch Prism (`[client-test running]` -> screenshots in `R\test\screens\` -> stop only `AbyssalCovenantQA` `javaw` -> `[client-test finished]`), inspect screenshots; (C) Perf sanity (6 GB mid-range). Final gate before publish: clean server + clean client boot with shader active. Final: `@coordinator [done]`.

### #9 — `@editor`
> Build `R\tools\lint\lint.mjs` (validates JSON/no BOM under `R\pack` & `R\design`, SNBT brace/quote balance in `ftbquests`, cross-checks `abyssal:<id>` items/textures/lang/sounds/stages against `CONTRACT.md`). Run on `[done]` posts. Write editorial content review in `R\docs\review\review.md`. Final: `@coordinator [done]`.

---

## 6. How to Resume
1. **Portable CLI Tools (`R\tools\bin\`, gitignored):**
   - `packwiz.exe` (pack management & `.mrpack` / `.zip` export)
   - `packwiz-installer-bootstrap.jar` (server mod sync)
   - `gh.exe` (GitHub CLI, authenticated as `DuyAlpha3011`)
   - **Java 17:** Auto-discovered by `R\tools\pack\_common.ps1` (`-JavaExe` / `$env:ABYSSAL_JAVA17` / `$env:JAVA_HOME` / `%APPDATA%\PrismLauncher\java\*` / standard Windows JDK paths / `PATH`)
2. **Pack Management (`R\pack`):**
   - `..\tools\bin\packwiz.exe refresh` after manual config/script edits
   - `..\tools\pack\build.ps1` exports `.mrpack` and `.zip` into `R\dist\`
3. **Server Boot Verification:**
   - `R\tools\pack\new-test-server.ps1 -Dest <dir> -Port <port>`
   - `R\tools\pack\boot-test.ps1 -ServerDir <dir> -TimeoutSec 900`
4. **Git Checkpoints:**
   - Only `packdev` runs `git add`, `git commit`, `git push`. Checkpoints pushed to `https://github.com/DuyAlpha3011/abyssal-covenant` whenever workers finish milestones or update `R\docs\status\*.md`.
