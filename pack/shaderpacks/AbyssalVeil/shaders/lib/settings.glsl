// AbyssalVeil Shader Settings (OptiFine / Iris / Oculus 1.20.1)
// Default defines match the LOW profile (GTX 1650 60fps with handlight, colored placed light, fast SSR, bloom & CAS ON).

#ifndef ABYSSAL_SETTINGS_GLSL
#define ABYSSAL_SETTINGS_GLSL

// --- Shadows (OFF on POTATO/LOW; ON on MEDIUM/HIGH/ULTRA) ---
//#define ENABLE_SHADOWS
#define SHADOW_QUALITY 0 // [0 1 2 3]
const int shadowMapResolution = 1024; // [512 1024 1536 2048 3072]
const float shadowDistance = 88.0; // [64.0 88.0 112.0 144.0]
const float shadowIntervalSize = 4.0;
const bool shadowHardwareFiltering = false;

// --- Lighting, Handheld Dynamic Light & Colored Placed-Block Lighting (ON across POTATO..ULTRA) ---
#define DYNAMIC_HANDLIGHT
#define HANDLIGHT_STRENGTH 1.0 // [0.5 0.75 1.0 1.25 1.5]
#define COLORED_BLOCK_LIGHT
#define COLORED_LIGHT_QUALITY 1 // [0 1 2]

// --- Water & Reflections (0=Sky Only/Potato, 1=8-step/Low, 2=16-step/Med, 3=24-step/High, 4=32-step/Ultra) ---
#define WATER_REFLECTIONS
#define SSR_QUALITY 1 // [0 1 2 3 4]
#define WATER_CAUSTICS
#define WATER_DARKENING 1.0 // [0.0 0.5 0.8 1.0 1.2 1.5]

// --- Atmosphere & Fog ---
#define FOG_DENSITY 1.0 // [0.4 0.6 0.8 0.9 1.0 1.15 1.25 1.5 2.0]
#define SCULK_FOG_TINT 1.0 // [0.0 0.5 0.8 1.0 1.3 1.6]
#define NIGHT_COLD_GRADE 1.0 // [0.0 0.5 0.8 1.0 1.3]

// --- Horror & Moon Phases ---
#define OVERHEAT_MOON_TINT
#define MOON_PHASE_GRADING
#define DARKNESS_HEARTBEAT
#define LOW_HEALTH_EFFECTS
#define ENABLE_CHROMATIC_ABERRATION

// --- Post-Processing, Bloom & FidelityFX CAS Sharpening ---
#define ENABLE_BLOOM
#define BLOOM_STRENGTH 0.36 // [0.0 0.20 0.30 0.36 0.38 0.42 0.46 0.55 0.65]
#define CAS_SHARPEN
#define CAS_STRENGTH 0.45 // [0.0 0.25 0.35 0.45 0.55 0.70 0.85]
#define VIGNETTE_STRENGTH 0.65 // [0.0 0.25 0.45 0.60 0.65 0.85 1.0 1.25]
#define GRAIN_STRENGTH 0.035 // [0.0 0.015 0.025 0.035 0.05 0.075 0.10]

// --- Pipeline Constants ---
const float sunPathRotation = -30.0;
const float ambientOcclusionLevel = 0.88;
const float wetnessHalflife = 70.0;
const float drynessHalflife = 70.0;

#endif
