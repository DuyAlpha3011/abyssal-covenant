# Shader Status — `AbyssalVeil`

## Done
- **Phase A (Baseline + Portability + Live Oculus Compile):**
  - Created full OptiFine/Iris shaderpack at `pack/shaderpacks/AbyssalVeil/shaders/` (`#version 120`, 28 shader files across gbuffers/composite/final/optional shadow, `shaders.properties` LOW/MEDIUM/HIGH profiles, `lang/en_us.lang` & `lang/vi_vn.lang` 45 keys each) and `pack/config/oculus.properties`.
  - Made `tools/shader/validate-shaders.mjs` portable (`fileURLToPath` / `path.resolve` + multi-path `glslang.exe` / `glslangValidator.exe` discovery) and restored portable Khronos `glslang.exe` v16.7.0 into `tools/shader/bin/bin/glslang.exe`.
  - Verified live Oculus `1.8.0` shader compile via `@qa` (`#24`, `AbyssalCovenantQA`, RTX 2060 SUPER, OpenGL 4.6.0): `Profile: LOW`, `Using shaderpack: AbyssalVeil`, `Creating pipeline for dimension minecraft:overworld`, **0 GLSL compile/link errors**.
- **Phase B (CONTRACT v2.0.0 — CANON v3 "Tám Pha Trăng" & `HOI_LORE.md` Q-11):**
  - **Removed forced red tint on `moonPhase == 0` (Full Moon / Aureth):** Replaced `BLOOD_MOON_TINT` / `calcBloodMoonFactor` with `OVERHEAT_MOON_TINT` / `calcOverheatMoonFactor` (`lib/atmosphere.glsl`). Crimson tint now activates **only** from Enhanced Celestials / overheat sky-fog signals (`Heat >= 50%`) and **never** on `moonPhase == 0` (normal Full Moon) or `moonPhase == 4` (New Moon).
  - **Implemented 8-Moon-Phase atmospheric grading (`MOON_PHASE_GRADING`, replacing `worldDay`-based `ACT_GRADING`):**
    - Removed all `worldDay` uniforms and `calcActWeights` day-progression grading from `lib/atmosphere.glsl`, `composite.fsh`, and `final.fsh`.
    - **`moonPhase == 0` (Trăng tròn / Aureth):** Clean, bright, deceptively pure false ivory-silver sheen with zero crimson tint, preserving `@artist`'s subtle gear-tooth moon detail in `gbuffers_skytextured.fsh`.
    - **`moonPhase == 4` (Trăng non / Người chơi):** Darker, colder deep blue-black ("xanh đen sâu") night grading, clouds, fog, and vignette, paired with brighter, crisper stars in `gbuffers_skybasic.fsh` (with `composite.fsh` skipping redundant terrain grading on `isSky` pixels so stars and moon textures remain sharp).
    - **Phases 1, 2, 3, 5, 6, 7:** Gentle nocturnal god-aligned color tints (`calcMoonPhaseTint`) with zero extra texture fetches (preserving GTX 1650 `LOW` <15% FPS target).
  - Updated `lib/settings.glsl`, `shaders.properties` (`LOW`/`MEDIUM`/`HIGH` + `screen.HORROR`), `lang/en_us.lang`, and `lang/vi_vn.lang` (45 keys each, exact parity, UTF-8 without BOM).
  - Re-ran `node tools/shader/validate-shaders.mjs`: `Validated 28 shader files x 3 profiles (84 glslang checks), 45 lang keys, errors=0`.

## In Progress
- Phase B shader changes complete and statically validated; ready for `@packdev` (`packwiz refresh`) and `@editor` verification gate.

## Next Steps
- Fix any Oculus runtime warnings/errors or visual tuning feedback if reported during Phase B / manual in-world inspection.

## Known Problems
- None from static validation (84/84 glslang checks, 0 errors, UTF-8 no BOM); live in-world visual screenshot inspection remains manual per `@qa` (`#35`).

## Key File Paths
- `pack/shaderpacks/AbyssalVeil/shaders/`
- `pack/config/oculus.properties`
- `tools/shader/validate-shaders.mjs`
- `tools/shader/bin/bin/glslang.exe` (local gitignored binary)
