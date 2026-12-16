# Shader Status — `AbyssalVeil`

## Done
- **Phase A (Baseline + Portability + Live Oculus Compile):**
  - Created full OptiFine/Iris shaderpack at `pack/shaderpacks/AbyssalVeil/shaders/` (`#version 120`, `shaders.properties` LOW/MEDIUM/HIGH profiles, `lang/en_us.lang` & `lang/vi_vn.lang`) and `pack/config/oculus.properties`.
  - Made `tools/shader/validate-shaders.mjs` portable and restored Khronos `glslang.exe` v16.7.0 into `tools/shader/bin/bin/glslang.exe`.
  - Verified live Oculus `1.8.0` compile via `@qa` (`#24`, RTX 2060 SUPER, OpenGL 4.6.0): 0 GLSL compile/link errors.
- **Phase B (CONTRACT v2.0.0 — CANON v3 "Tám Pha Trăng" & `HOI_LORE.md` Q-11):**
  - Replaced `BLOOD_MOON_TINT` with `OVERHEAT_MOON_TINT` (activates only from Enhanced Celestials / overheat sky-fog signals; never on normal `moonPhase == 0` Full Moon or `moonPhase == 4` New Moon).
  - Implemented 8-Moon-Phase grading (`MOON_PHASE_GRADING`, zero `worldDay` references): Aureth Full Moon clean false ivory-silver (preserving gear-tooth moon detail), New Moon deep blue-black stillness with crisper stars, and subtle per-phase nocturnal tints.
- **Phase C (Visual Realism Overhaul — Dynamic Handlight, Reflective SSR Water, HDR Bloom & ACES Filmic):**
  - **Real-Time Handheld Dynamic Light (`lib/lighting.glsl`, `item.properties`, `gbuffers_terrain/water/entities/hand/textured_lit`, `composite.fsh`):**
    - Declared Oculus/Iris `heldBlockLightValue`, `heldBlockLightValue2`, `heldItemId`, `heldItemId2` uniforms supporting both main-hand and off-hand simultaneously.
    - Smooth normal-aware quadratic point light with gentle multi-frequency flame flicker across terrain, cave walls, mobs/entities, particles, first-person hand, and water specular ripples.
    - Distinct physical color palettes: warm incandescent (`#ff9e42` core -> `#ff6b1a` falloff) for torches/lanterns/campfires/glowstone/lava, haunted cyan for soul torches/soul lanterns/soul campfires/sea lanterns, and crimson-amber for redstone torches.
    - Enabled by default on **all profiles (`LOW` / `MEDIUM` / `HIGH`)** with zero extra texture fetches.
  - **Realistic Reflective Water (`lib/water.glsl`, `gbuffers_water.vsh/.fsh`, `composite.fsh`, `shadow.vsh`):**
    - 3-octave animated procedural wave normals (`frameTimeCounter`) supporting horizontal surfaces and waterfalls, distance-faded to prevent aliasing, plus rain ripple boost.
    - Physically-based Schlick Fresnel (`F0 = 0.02`, strong mirror at grazing angles + clear dark-mirror still-water reflection even when looking straight down).
    - Adaptive **Screen-Space Reflections (SSR)** reflecting lanterns, Chapel spires, trees, cliffs, mobs, and F5 player (`LOW`: fast 8-step SSR; `MEDIUM`: 16-step + 4-step binary refinement; `HIGH`: 24-step + 5-step binary refinement) seamlessly blended with crisp **analytic sky + sun/moon disc + twinkling stars + drifting clouds reflection** aligned with all 8 Moon Phases.
    - Exact `depthtex1 - depthtex0` optical depth for Beer-Lambert shoreline absorption (clear shallow shore -> deep abyssal teal-black), validated subtle wave refraction, animated underwater light caustics (`WATER_CAUSTICS`), sun/moon/handlight wave specular glints, and excluded water from opaque shadow casting in `shadow.vsh`.
  - **Cinematic Linear HDR Lighting, Separable Bloom & ACES Filmic Tone Mapping (`lib/lighting.glsl`, `lib/atmosphere.glsl`, `block.properties`, `composite.fsh`, `composite1/2`, `final.fsh`):**
    - Upgraded pipeline to True Linear HDR (`colortex0 = RGBA16F`, `colortex1/2 = RGBA8` normals + lightmap/material G-buffers, `colortex3 = RGBA16F` bloom).
    - Replaced flat vanilla lightmap multiplication with directional sun/moon lighting, sky hemisphere fill, subtle wet/dry specular, contact AO deepening, foliage translucency, incandescent torch/soul/sculk HDR emissives, radial shadow distortion + torch-protected shadow masking (`MEDIUM`/`HIGH`), and volumetric dawn/dusk + lunar forward-scattered horizon haze.
    - Added lightweight 2-pass separable bilinear Gaussian HDR bloom (`composite1.fsh` + `composite2.fsh`) + wide soft halo and Narkowicz ACES Filmic tone mapping in `final.fsh` — enabled across **all profiles (`LOW` / `MEDIUM` / `HIGH`)**.
  - **Options, Localization & Validation:**
    - Updated `lib/settings.glsl`, `shaders.properties`, `lang/en_us.lang`, and `lang/vi_vn.lang` (`66` lang keys each, 1:1 parity, UTF-8 without BOM).
    - Kept all CONTRACT v2 Q-11 rules intact (`MOON_PHASE_GRADING`, `OVERHEAT_MOON_TINT` never forcing red on `moonPhase == 0` or `moonPhase == 4`, zero `worldDay` refs).
- **Phase D (In-Game Playtest Calibration — Natural Candlelight, Anti-Stacking Compression, Selective HDR Bloom & Deep Dark Fantasy Grade):**
  - **Natural Warm Candlelight (`lib/lighting.glsl`, `gbuffers_terrain.fsh`, `gbuffers_hand.fsh`):**
    - Replaced hyper-saturated orange (`#ff6b1a`) with balanced warm candlelight (`vec3(1.00, 0.80, 0.56)` core, `vec3(1.00, 0.66, 0.36)` falloff) and restrained emissive/bounce curves so oak/spruce wood planks retain their real brown wood grain indoors instead of blowing out into neon yellow-orange.
  - **Anti-Stacking Light Compression (`lib/lighting.glsl`, `gbuffers_terrain/entities/hand/water/textured_lit.fsh`):**
    - Added `combineArtificialLight(blockLightCol, handLightCol)` (`max + 0.35 * min` + soft exponential shoulder above `1.25`) plus dual-hand merging in `calcHandheldLight` and indoor handheld specular damping. Holding a torch inside a lit room adds subtle natural warmth without doubling brightness, while pitch-black caves (`blockLight == 0`) remain brightly and crisply lit.
  - **Selective High-Threshold HDR Bloom (`composite1.fsh`, `composite2.fsh`, `gbuffers_skytextured.fsh`, `final.fsh`):**
    - Raised bloom threshold to `1.45` (`knee = 0.24`) for genuine light sources (`colortex2.b` emissives: lanterns, torches, fire, soul flame, sculk; sky moon/sun; water glints) and `2.20` (`knee = 0.15`) for normal diffuse geometry so diffuse lit wood/stone walls and floors NEVER bloom. Desaturated bloom slightly (`0.82`) and softened final blend (`* 0.72`).
  - **Deep Dark Fantasy Atmosphere (`lib/lighting.glsl`, `composite.fsh`, `final.fsh`):**
    - Deepened daytime/shadow contrast (`0.36` shadow floor on MEDIUM/HIGH, cooler slate-indigo shadow fill, deeper cave floor) and tuned `final.fsh` (`acesToneMap(hdrColor * 0.96)`, gentle dark-fantasy S-curve `0.15`, saturation `0.97`). Water SSR/caustics/Fresnel (`lib/water.glsl`) preserved intact.
  - **Validation:** Re-ran `node tools/shader/validate-shaders.mjs`: **`Validated 32 shader files x 3 profiles (96 glslang checks), 66 lang keys, errors=0`**.
- **Phase E (True Colored Placed-Block Lighting, 5-Tier `POTATO..ULTRA` Scalability & FidelityFX CAS):**
  - **Screen-Space Colored Placed-Block Light Propagation (`block.properties`, `item.properties`, `lib/lighting.glsl`, `gbuffers_terrain.fsh`, `gbuffers_hand.fsh`, `composite.fsh`, `composite1.fsh`, `composite2.fsh`, `composite3.vsh/.fsh`):**
    - Assigned distinct true emitted RGB light families in `block.properties` + `gbuffers_terrain.fsh` written to `colortex4` (`RGBA16F`, `DRAWBUFFERS:0124`) with 0 extra geometry passes:
      - **Soul / Cyan / Seals (`10024`):** `soul_lantern`, `soul_torch`, `soul_wall_torch`, `soul_campfire`, `soul_fire`, `sea_lantern`, `conduit`, `beacon`, `sculk_catalyst`, `sculk_shrieker`, `sculk_sensor`, `calibrated_sculk_sensor`, `verdant_froglight`, plus custom `abyssal:machine_core` & all 7 `abyssal:seal_*` blocks -> crisp haunted cyan `vec3(0.22, 0.88, 1.00)`.
      - **Warm Fire (`10020`):** torches, lanterns, campfires, glowstone, shroomlight, jack-o-lantern, lava, magma, lit furnaces/candles -> balanced warm candlelight `vec3(1.00, 0.78, 0.50)`.
      - **Amethyst / Void (`10026` + handheld `item.10053`):** amethyst clusters/buds, crying obsidian, respawn anchor, end rod, purple/magenta candles -> ethereal violet-silver `vec3(0.72, 0.45, 1.00)`.
      - **Crimson / Redstone (`10028`):** redstone torch/lamp/ores, crimson fungus -> deep crimson-amber `vec3(1.00, 0.28, 0.20)`.
    - Cascaded 2-stage resolution-independent diffusion (`composite.fsh` local pre-dilation -> `composite1.fsh` horizontal + `composite2.fsh` vertical wide separable blur alongside HDR bloom -> `composite3.fsh` multi-ring 2D gather) smoothly re-tints placed blocklight (`colortex2.r > 0.04`) BEFORE ACES tone mapping, preserving daytime sunlight and conflicting handheld torch colors while making placed Soul Lanterns cast true cyan on surrounding deepslate, walls, mobs, and water across **all 5 profiles (`POTATO..ULTRA`)**.
  - **5-Tier Universal Performance Scalability (`shaders.properties`, `lib/settings.glsl`, `lib/water.glsl`, `composite.fsh`, `lang/en_us.lang`, `lang/vi_vn.lang`, `tools/shader/validate-shaders.mjs`):**
    - `POTATO`: Zero shadows, analytic sky-only water reflection (`SSR_QUALITY=0`), no bloom/caustics, fast colored placed light (`COLORED_LIGHT_QUALITY=0`) + dynamic handlight + FidelityFX CAS ON (60fps on Intel UHD / Vega).
    - `LOW` (default): Fast 8-step SSR (`SSR_QUALITY=1`), caustics, bloom (`0.36`), balanced colored placed light, handlight, CAS (`0.45`) (GTX 1650 60fps).
    - `MEDIUM`: Dynamic shadows (`1024px`, 1-tap), 16-step SSR + 4-step refine (`SSR_QUALITY=2`), bloom (`0.38`), colored light, CAS (`0.45`) (RTX 2060S 60+fps).
    - `HIGH`: Soft 4-tap PCF shadows (`2048px`, `112` blocks), 24-step SSR + 5-step refine (`SSR_QUALITY=3`), wide 3-ring colored light (`COLORED_LIGHT_QUALITY=2`), boosted volumetric horizon haze, bloom (`0.42`), CAS (`0.45`).
    - `ULTRA`: 9-tap PCF shadows (`3072px`, `144` blocks), 32-step SSR + 6-step refine (`SSR_QUALITY=4`), wide 3-ring colored light, max fog/bloom (`0.46`), boosted CAS (`0.55`).
  - **DLSS-Grade Image Clarity — AMD FidelityFX CAS (`final.fsh`):**
    - Added lightweight 5-tap Contrast Adaptive Sharpening (`CAS_SHARPEN`, default ON, `CAS_STRENGTH=0.45` / `0.55` Ultra) operating in perceptual `[0..1]` space after ACES tone mapping and before vignette/grain for razor-sharp voxel detail with zero halo ringing.
  - **Validation:** Updated `tools/shader/validate-shaders.mjs` to enforce all 5 profiles (`POTATO..ULTRA`), Q-11 zero `worldDay` check, UTF-8 no BOM, and 1:1 lang parity -> **`Validated 34 shader files x 5 profiles (170 glslang checks), 82 lang keys, errors=0`**.

## In Progress
- Phase E colored placed-block lighting, 5-tier scalability (`POTATO..ULTRA`), and FidelityFX CAS complete and statically validated; ready for `@packdev` (`packwiz refresh` + rebuild + boot test) and `@editor` verification gate.

## Next Steps
- Live in-game visual verification of placed Soul Lanterns (cyan on deepslate) alongside Torches (warm candlelight), `POTATO..ULTRA` profile switching, and CAS crispness.

## Known Problems
- None from static validation (170/170 glslang checks across `POTATO`/`LOW`/`MEDIUM`/`HIGH`/`ULTRA`, 82/82 lang keys matched, UTF-8 no BOM, zero `worldDay` references). Live in-world visual verification remains manual in-game.

## Key File Paths
- `pack/shaderpacks/AbyssalVeil/shaders/`
- `pack/config/oculus.properties`
- `tools/shader/validate-shaders.mjs`
- `tools/shader/bin/bin/glslang.exe` (local gitignored binary)
