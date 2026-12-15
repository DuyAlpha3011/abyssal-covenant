#version 120

#include "/lib/settings.glsl"
#include "/lib/atmosphere.glsl"

uniform sampler2D colortex0;

uniform float currentPlayerHealth;
uniform float maxPlayerHealth;
uniform float darknessFactor;
uniform float blindness;
uniform float sunAngle;
uniform float frameTimeCounter;
uniform int moonPhase;
uniform ivec2 eyeBrightnessSmooth;

varying vec2 texcoord;

/* DRAWBUFFERS:0 */
void main() {
    float healthRatio = calcHealthRatio(currentPlayerHealth, maxPlayerHealth);
    float lowHealth = 0.0;
#ifdef LOW_HEALTH_EFFECTS
    lowHealth = smoothstep(0.45, 0.10, healthRatio);
#endif

    float darkPulse = 0.0;
#ifdef DARKNESS_HEARTBEAT
    darkPulse = clamp(max(darknessFactor, blindness), 0.0, 1.0);
#endif

    float urgency = max(lowHealth, darkPulse);
    float beat = (urgency > 0.001) ? calcHeartbeat(frameTimeCounter, urgency) : 0.0;

    // Zero-cost fast path when healthy and not blinded; 2 extra taps only when chromatic aberration triggers
    vec3 color;
#ifdef ENABLE_CHROMATIC_ABERRATION
    float aberration = lowHealth * (0.0045 + 0.0035 * beat) + darkPulse * 0.0020 * beat;
    if (aberration > 0.0001) {
        vec2 dir = texcoord - 0.5;
        float edge = dot(dir, dir) * 4.0;
        vec2 offset = dir * aberration * edge;
        float r = texture2D(colortex0, clamp(texcoord + offset, 0.0, 1.0)).r;
        float g = texture2D(colortex0, texcoord).g;
        float b = texture2D(colortex0, clamp(texcoord - offset, 0.0, 1.0)).b;
        color = vec3(r, g, b);
    } else {
        color = texture2D(colortex0, texcoord).rgb;
    }
#else
    color = texture2D(colortex0, texcoord).rgb;
#endif

    // Vignette (atmospheric framing + amplified low-health / darkness heartbeat pulse)
    float nightFactor = calcNightFactor(sunAngle);
    float skyLight = calcSkyLightFactor(eyeBrightnessSmooth);
    float underground = calcUndergroundFactor(skyLight);
    float newMoon = calcNewMoonFactor(moonPhase, nightFactor);

    vec2 centered = texcoord - 0.5;
    float radial = dot(centered, centered) * 2.2;
    float baseVig = clamp(VIGNETTE_STRENGTH, 0.0, 1.5) * (0.28 + 0.10 * nightFactor + 0.10 * underground + 0.08 * newMoon);
    float panicVig = lowHealth * (0.36 + 0.24 * beat) + darkPulse * (0.44 + 0.26 * beat);
    float vigAmount = clamp(radial * (baseVig + panicVig), 0.0, 0.92);

    vec3 vigColor = mix(vec3(0.01, 0.015, 0.02), vec3(0.005, 0.012, 0.024), newMoon);
    float crimsonMix = clamp(lowHealth * (0.65 + 0.35 * beat) + darkPulse * beat * 0.35, 0.0, 1.0);
    vigColor = mix(vigColor, vec3(0.28, 0.015, 0.02), crimsonMix);
    color = mix(color, vigColor, vigAmount);

    // Subtle film grain (stronger in shadows, clean in highlights)
    float grainCfg = clamp(GRAIN_STRENGTH, 0.0, 0.15);
    if (grainCfg > 0.0005) {
        float lum = getLuminance(color);
        float noise = hash12(gl_FragCoord.xy + fract(frameTimeCounter * 17.31) * 512.0) - 0.5;
        color += noise * grainCfg * mix(1.15, 0.40, clamp(lum, 0.0, 1.0));
    }

    // Final 1-bit dither
    float dither = (hash12(gl_FragCoord.xy + vec2(13.7, 29.3)) - 0.5) / 255.0;
    gl_FragData[0] = vec4(clamp(color + dither, 0.0, 1.0), 1.0);
}
