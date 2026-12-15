// Shared atmospheric, timeline, moon, darkness, and health helpers for AbyssalVeil.

#ifndef ABYSSAL_ATMOSPHERE_GLSL
#define ABYSSAL_ATMOSPHERE_GLSL

float getLuminance(vec3 c) {
    return dot(c, vec3(0.2126, 0.7152, 0.0722));
}

vec3 adjustSaturation(vec3 c, float sat) {
    float l = getLuminance(c);
    return mix(vec3(l), c, sat);
}

// Smooth night factor derived from sunAngle (0.0=sunrise, 0.25=noon, 0.5=sunset, 0.75=midnight)
float calcNightFactor(float sunAngle) {
    float sunHeight = sin(sunAngle * 6.2831853);
    return smoothstep(0.08, -0.22, sunHeight);
}

// Sky exposure ratio (0 = deep caves/indoors, 1 = open sky)
float calcSkyLightFactor(ivec2 eyeBrightnessSmooth) {
    return clamp(float(eyeBrightnessSmooth.y) / 240.0, 0.0, 1.0);
}

// Underground factor (1 = deep underground / Deep Dark, 0 = surface)
float calcUndergroundFactor(float skyLight) {
    return 1.0 - smoothstep(0.06, 0.42, skyLight);
}

// Blood Moon factor: full moon (moonPhase == 0) at night, OR Enhanced Celestials crimson sky/fog
float calcBloodMoonFactor(int moonPhase, float nightFactor, float skyLight, vec3 skyCol, vec3 fogCol) {
#ifdef BLOOD_MOON_TINT
    float fullMoon = (moonPhase == 0) ? 1.0 : 0.0;
    float ecSky = step(max(skyCol.g, skyCol.b) * 1.40 + 0.02, skyCol.r) * step(0.15, skyLight);
    float ecFog = step(max(fogCol.g, fogCol.b) * 1.50 + 0.02, fogCol.r) * step(0.15, skyLight);
    float ecBlood = clamp(max(ecSky, ecFog), 0.0, 1.0);
    return clamp(max(fullMoon, ecBlood), 0.0, 1.0) * nightFactor;
#else
    return 0.0;
#endif
}

// Progressive Act weights from worldDay (0-indexed in MC -> +1.0 for 1-indexed days 11, 26, 46)
void calcActWeights(int worldDay, out float act2, out float act3, out float act4) {
#ifdef ACT_GRADING
    float dayNum = float(worldDay) + 1.0;
    act2 = smoothstep(9.5, 11.5, dayNum);
    act3 = smoothstep(24.5, 26.5, dayNum);
    act4 = smoothstep(44.5, 46.5, dayNum);
#else
    act2 = 0.0;
    act3 = 0.0;
    act4 = 0.0;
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

#endif
