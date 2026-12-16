// Shared atmospheric, color space, moon phase, darkness, and health helpers for AbyssalVeil.

#ifndef ABYSSAL_ATMOSPHERE_GLSL
#define ABYSSAL_ATMOSPHERE_GLSL

vec3 srgbToLinear(vec3 c) {
    return pow(max(c, vec3(0.0)), vec3(2.2));
}

vec3 linearToSrgb(vec3 c) {
    return pow(max(c, vec3(0.0)), vec3(1.0 / 2.2));
}

float getLuminance(vec3 c) {
    return dot(c, vec3(0.2126, 0.7152, 0.0722));
}

vec3 adjustSaturation(vec3 c, float sat) {
    float l = getLuminance(c);
    return mix(vec3(l), c, sat);
}

// ACES Filmic tone mapping (Narkowicz fit)
vec3 acesToneMap(vec3 x) {
    const float a = 2.51;
    const float b = 0.03;
    const float c = 2.43;
    const float d = 0.59;
    const float e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

// Smooth night factor derived from sunAngle (0.0=sunrise, 0.25=noon, 0.5=sunset, 0.75=midnight)
float calcNightFactor(float sunAngle) {
    float sunHeight = sin(sunAngle * 6.2831853);
    return smoothstep(0.10, -0.20, sunHeight);
}

// Dawn / Dusk golden-hour factor peaking near horizon transitions
float calcDawnDuskFactor(float sunAngle) {
    float sunHeight = sin(sunAngle * 6.2831853);
    return exp(-pow((sunHeight - 0.02) * 5.2, 2.0));
}

// Sky exposure ratio (0 = deep caves/indoors, 1 = open sky)
float calcSkyLightFactor(ivec2 eyeBrightnessSmooth) {
    return clamp(float(eyeBrightnessSmooth.y) / 240.0, 0.0, 1.0);
}

// Underground factor (1 = deep underground / Deep Dark, 0 = surface)
float calcUndergroundFactor(float skyLight) {
    return 1.0 - smoothstep(0.06, 0.42, skyLight);
}

// Overheat Red Moon factor (CONTRACT v2 §7/§14, Q-11):
// - Never forces crimson on moonPhase == 0 (Full Moon is Aureth's clean false light).
// - Never triggers on moonPhase == 4 (New Moon is the Player's deep blue-black night).
// - Activates only from Enhanced Celestials / overheat crimson sky or fog at night.
float calcOverheatMoonFactor(int moonPhase, float nightFactor, float skyLight, vec3 skyCol, vec3 fogCol) {
#ifdef OVERHEAT_MOON_TINT
    if (moonPhase == 4) {
        return 0.0;
    }
    float ecSky = step(max(skyCol.g, skyCol.b) * 1.40 + 0.02, skyCol.r) * step(0.15, skyLight);
    float ecFog = step(max(fogCol.g, fogCol.b) * 1.50 + 0.02, fogCol.r) * step(0.15, skyLight);
    float ecRed = clamp(max(ecSky, ecFog), 0.0, 1.0);
    return ecRed * nightFactor;
#else
    return 0.0;
#endif
}

// New Moon factor (moonPhase == 4: darker, colder, deep blue-black stillness, clearer stars)
float calcNewMoonFactor(int moonPhase, float nightFactor) {
#ifdef MOON_PHASE_GRADING
    return ((moonPhase == 4) ? 1.0 : 0.0) * nightFactor;
#else
    return 0.0;
#endif
}

// Full Moon factor (moonPhase == 0: Aureth's bright, clean, deceptively pure false light)
float calcFullMoonFactor(int moonPhase, float nightFactor) {
#ifdef MOON_PHASE_GRADING
    return ((moonPhase == 0) ? 1.0 : 0.0) * nightFactor;
#else
    return 0.0;
#endif
}

// Subtle per-phase nocturnal tint aligned with the 8 Moon Phases (CONTRACT v2 §5/§14)
vec3 calcMoonPhaseTint(int moonPhase) {
#ifdef MOON_PHASE_GRADING
    if (moonPhase == 0) {
        return vec3(1.06, 1.03, 0.97); // Aureth (Full): clean false ivory-silver
    } else if (moonPhase == 1) {
        return vec3(0.90, 0.98, 1.06); // Thalor (Waning Gibbous): deep sea slate-teal
    } else if (moonPhase == 2) {
        return vec3(1.03, 0.96, 0.91); // Veyra (Third Quarter): faint forge-ash brass
    } else if (moonPhase == 3) {
        return vec3(0.89, 0.97, 1.08); // Nyxar (Waning Crescent): pale frost-cyan
    } else if (moonPhase == 4) {
        return vec3(0.72, 0.83, 1.08); // Player (New Moon): deep blue-black stillness
    } else if (moonPhase == 5) {
        return vec3(0.95, 0.93, 1.07); // Kaelen (Waxing Crescent): faint dream-veil indigo
    } else if (moonPhase == 6) {
        return vec3(1.03, 0.99, 0.95); // Sereth (First Quarter): dim hearth dusk
    } else {
        return vec3(0.90, 0.98, 1.00); // Malyth (Waxing Gibbous): hushed sculk-ash
    }
#else
    return vec3(1.0);
#endif
}

// Double-thump heartbeat pulse ("lub-dub ... pause")
float calcHeartbeat(float timeSec, float urgency) {
    float rate = 0.92 + 0.65 * clamp(urgency, 0.0, 1.0);
    float phase = fract(timeSec * rate);
    float lub = exp(-pow((phase - 0.12) * 18.0, 2.0));
    float dub = exp(-pow((phase - 0.28) * 22.0, 2.0)) * 0.72;
    return clamp(lub + dub, 0.0, 1.0);
}

// Safe normalized player health (returns 1.0 in creative/spectator or if uniforms are unpopulated)
float calcHealthRatio(float currentHealth, float maxHealth) {
    if (maxHealth > 0.001 && currentHealth >= 0.0) {
        if (currentHealth <= 1.001) {
            return clamp(currentHealth, 0.0, 1.0);
        }
        return clamp(currentHealth / maxHealth, 0.0, 1.0);
    }
    return 1.0;
}

// Fast screen-space hash noise in [0, 1]
float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
}

// Radial shadow-map distortion for 3x sharper near-player shadows
vec2 distortShadowCoord(vec2 pos) {
    float dist = length(pos);
    float factor = 0.82 * dist + 0.18;
    return pos / factor;
}

#endif
