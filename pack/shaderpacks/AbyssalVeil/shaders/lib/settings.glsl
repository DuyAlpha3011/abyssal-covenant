// AbyssalVeil Shader Settings (OptiFine / Iris / Oculus 1.20.1)
// Default defines match the LOW profile for GTX 1650-class performance (<15% cost).

#ifndef ABYSSAL_SETTINGS_GLSL
#define ABYSSAL_SETTINGS_GLSL

// --- Shadows (OFF by default on LOW profile) ---
//#define ENABLE_SHADOWS
#define SHADOW_QUALITY 0 // [0 1 2]
const int shadowMapResolution = 1024; // [512 1024 1536 2048]
const float shadowDistance = 88.0; // [64.0 88.0 112.0 144.0]
const float shadowIntervalSize = 4.0;
const bool shadowHardwareFiltering = false;

// --- Atmosphere & Fog ---
#define FOG_DENSITY 1.0 // [0.4 0.6 0.8 1.0 1.2 1.5 2.0]
#define SCULK_FOG_TINT 1.0 // [0.0 0.5 0.8 1.0 1.3 1.6]
#define WATER_DARKENING 1.0 // [0.0 0.5 0.8 1.0 1.2 1.5]

// --- Horror & Moon Phases ---
#define NIGHT_COLD_GRADE 1.0 // [0.0 0.5 0.8 1.0 1.3]
#define OVERHEAT_MOON_TINT
#define MOON_PHASE_GRADING
#define DARKNESS_HEARTBEAT
#define LOW_HEALTH_EFFECTS
#define ENABLE_CHROMATIC_ABERRATION

// --- Post-Processing ---
#define VIGNETTE_STRENGTH 0.65 // [0.0 0.25 0.45 0.65 0.85 1.0 1.25]
#define GRAIN_STRENGTH 0.035 // [0.0 0.015 0.025 0.035 0.05 0.075 0.10]

// --- Pipeline Constants ---
const float sunPathRotation = -30.0;
const float ambientOcclusionLevel = 0.85;
const float wetnessHalflife = 70.0;
const float drynessHalflife = 70.0;

#endif
