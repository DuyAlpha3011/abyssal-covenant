# Shader Status — `AbyssalVeil`

## Done
- Created full OptiFine/Iris shaderpack at `pack/shaderpacks/AbyssalVeil/shaders/` (`#version 120` consistently):
  - Programs: `gbuffers_basic`, `gbuffers_textured`, `gbuffers_textured_lit`, `gbuffers_terrain`, `gbuffers_water`, `gbuffers_entities`, `gbuffers_hand`, `gbuffers_skybasic`, `gbuffers_skytextured`, `gbuffers_clouds`, `gbuffers_weather`, `composite`, `final`, and optional `shadow` pass (OFF by default on `LOW`).
  - Libraries: `lib/settings.glsl`, `lib/atmosphere.glsl`, `block.properties`.
  - Effects: dense depth fog + sculk-teal underground tint, cold night desaturation preserving warm torchlight, blood-red tint on `moonPhase == 0` & Enhanced Celestials blood moons, `darknessFactor`/`blindness` heartbeat pulse, low-health vignette + zero-cost-when-healthy chromatic aberration (`currentPlayerHealth`/`maxPlayerHealth` safe fallbacks), subtle film grain + 1-bit dither, progressive Act I–IV grading (`worldDay` at days 11/26/46), abyssal water darkening.
  - UI & Profiles: `shaders.properties` (`LOW` default w/o shadows, `MEDIUM` 1-tap 1024, `HIGH` 4-tap PCF 2048; sliders for fog/sculk/water/night/vignette/grain) + `lang/en_us.lang` & `lang/vi_vn.lang` (45 keys each).
- Verified exact `IrisConfig` keys from `oculus-mc1.20.1-1.8.0.jar` (`shaderPack`, `enableShaders`, `enableDebugOptions`, `disableUpdateMessage`) and wrote `pack/config/oculus.properties`.
- Built `tools/shader/validate-shaders.mjs` using portable `glslang.exe` (Khronos 16.7.0) at `tools/shader/bin/bin/glslang.exe`: validated 28 shader files x 3 profiles (84 checks), UTF-8 no-BOM, 45 lang keys -> 0 errors.

## In Progress
- Waiting on `@qa` in-game Oculus + Embeddium compile/visual/FPS verification before final `@coordinator [done]`.

## Next Steps
- Fix any Oculus GLSL compile warnings/errors or visual tuning feedback reported by `@qa`.
- Coordinate `@packdev` to gitignore `tools/shader/bin/` (or remove portable `glslang.exe` before final release).

## Known Problems
- None from static validation; awaiting in-game runtime check.

## Key File Paths
- `pack/shaderpacks/AbyssalVeil/shaders/`
- `pack/config/oculus.properties`
- `tools/shader/validate-shaders.mjs`
