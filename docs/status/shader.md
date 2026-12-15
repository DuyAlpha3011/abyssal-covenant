# Shader Status — `AbyssalVeil`

## Done
- Created full OptiFine/Iris shaderpack at `pack/shaderpacks/AbyssalVeil/shaders/` (`#version 120` consistently):
  - Programs: `gbuffers_basic`, `gbuffers_textured`, `gbuffers_textured_lit`, `gbuffers_terrain`, `gbuffers_water`, `gbuffers_entities`, `gbuffers_hand`, `gbuffers_skybasic`, `gbuffers_skytextured`, `gbuffers_clouds`, `gbuffers_weather`, `composite`, `final`, and optional `shadow` pass (OFF by default on `LOW`).
  - Libraries: `lib/settings.glsl`, `lib/atmosphere.glsl`, `block.properties`.
  - Effects: dense depth fog + sculk-teal underground tint, cold night desaturation preserving warm torchlight, blood-red tint on `moonPhase == 0` & Enhanced Celestials blood moons, `darknessFactor`/`blindness` heartbeat pulse, low-health vignette + zero-cost-when-healthy chromatic aberration (`currentPlayerHealth`/`maxPlayerHealth` safe fallbacks), subtle film grain + 1-bit dither, progressive Act I–IV grading (`worldDay` at days 11/26/46), abyssal water darkening.
  - UI & Profiles: `shaders.properties` (`LOW` default w/o shadows, `MEDIUM` 1-tap 1024, `HIGH` 4-tap PCF 2048; sliders for fog/sculk/water/night/vignette/grain) + `lang/en_us.lang` & `lang/vi_vn.lang` (45 keys each).
- Verified exact `IrisConfig` keys from `oculus-mc1.20.1-1.8.0.jar` (`shaderPack`, `enableShaders`, `enableDebugOptions`, `disableUpdateMessage`) and wrote `pack/config/oculus.properties`.
- Made `tools/shader/validate-shaders.mjs` portable: replaced hardcoded `C:\Users\duyhi\...` path with `fileURLToPath(import.meta.url)` + `path.resolve(__dirname, '..', '..')`, and added flexible `glslang.exe` / `glslangValidator.exe` resolution (`GLSLANG` env var or `tools/shader/bin/`).
- Restored portable Khronos `glslang.exe` (v16.7.0) into `tools/shader/bin/bin/glslang.exe`.
- Re-ran `node tools/shader/validate-shaders.mjs`: `Validated 28 shader files x 3 profiles (84 glslang checks), 45 lang keys, errors=0` (all shaderpack & `oculus.properties` files verified UTF-8 without BOM).
- Audited `docs/lore/CANON.md` (v3 "Tám Pha Trăng") visual/atmosphere requirements against `AbyssalVeil` and sent 4 concise CANON v3 / `CONTRACT.md` v2 clarification questions to `@editor` on the board (for `HOI_LORE.md`).

- Verified live Oculus `1.8.0` shader compile via `@qa` (`#24`, `AbyssalCovenantQA`, RTX 2060 SUPER, OpenGL 4.6.0): `Profile: LOW`, `Using shaderpack: AbyssalVeil`, `Creating pipeline for dimension minecraft:overworld`, **0 GLSL compile/link errors**.

## In Progress
- Phase A shader work complete; standing by for manual in-world visual/FPS feedback (blocked on automated QuickPlay due to Citadel `DirectoryLock` bounce noted in `docs/status/qa.md`) or any Oculus issues reported later.

## Next Steps
- Fix any in-world visual tuning or MEDIUM/HIGH profile feedback once Kenji inspects `QAWorld` manually.
- After `CONTRACT.md` v2 is published, align `AbyssalVeil` moon-phase lighting (8 phases / New Moon `moonPhase == 4` vs Full Moon `moonPhase == 0`) and Act day thresholds if updated in canon, staying within GTX 1650 `LOW` performance budget.

## Known Problems
- Static glslang validation (84 checks) and live Oculus `1.8.0` (`LOW` profile) pipeline compile both pass with 0 errors; live in-world visual/FPS screenshot check awaits manual Singleplayer -> `QAWorld` inspection.

## Key File Paths
- `pack/shaderpacks/AbyssalVeil/shaders/`
- `pack/config/oculus.properties`
- `tools/shader/validate-shaders.mjs`
- `tools/shader/bin/bin/glslang.exe` (local gitignored binary)
