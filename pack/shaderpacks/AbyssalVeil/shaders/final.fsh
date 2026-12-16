#version 120

#include "/lib/settings.glsl"
#include "/lib/atmosphere.glsl"

uniform sampler2D colortex0;
uniform sampler2D colortex3;

uniform float viewWidth;
uniform float viewHeight;
uniform float currentPlayerHealth;
uniform float maxPlayerHealth;
uniform float darknessFactor;
uniform float blindness;
uniform float sunAngle;
uniform float frameTimeCounter;
uniform int moonPhase;
uniform ivec2 eyeBrightnessSmooth;

varying vec2 texcoord;

// Deep Dark Fantasy exposure + Narkowicz ACES Filmic tone map + sRGB encoding
vec3 toneMapToSrgb(vec3 hdr) {
    vec3 mapped = acesToneMap(hdr * 0.96);
    // Gentle dark-fantasy S-curve contrast deepening shadows without crushing midtones
    mapped = mix(mapped, mapped * mapped * (3.0 - 2.0 * mapped), 0.15);
    // Restrained cinematic saturation so timber, stone & candlelight stay natural
    mapped = adjustSaturation(mapped, 0.97);
    return linearToSrgb(mapped);
}

/* DRAWBUFFERS:0 */
void main() {
    vec2 px = vec2(1.0 / max(viewWidth, 1.0), 1.0 / max(viewHeight, 1.0));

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
    vec3 hdrColor;
#ifdef ENABLE_CHROMATIC_ABERRATION
    float aberration = lowHealth * (0.0045 + 0.0035 * beat) + darkPulse * 0.0020 * beat;
    if (aberration > 0.0001) {
        vec2 dir = texcoord - 0.5;
        float edge = dot(dir, dir) * 4.0;
        vec2 offset = dir * aberration * edge;
        float r = texture2D(colortex0, clamp(texcoord + offset, 0.0, 1.0)).r;
        float g = texture2D(colortex0, texcoord).g;
        float b = texture2D(colortex0, clamp(texcoord - offset, 0.0, 1.0)).b;
        hdrColor = vec3(r, g, b);
    } else {
        hdrColor = texture2D(colortex0, texcoord).rgb;
    }
#else
    hdrColor = texture2D(colortex0, texcoord).rgb;
#endif

    // Add wide creamy separable HDR bloom (torches, lanterns, soul flames, stained glass, moon & sun)
    vec3 bloomAdd = vec3(0.0);
#ifdef ENABLE_BLOOM
    float bloomAmt = clamp(BLOOM_STRENGTH, 0.0, 1.0);
    if (bloomAmt > 0.001) {
        vec3 bloomCore = texture2D(colortex3, texcoord).rgb;
        // Soft 4-tap wide halo around the separable blur for cinematic glow radius
        vec3 bloomWide = (
            texture2D(colortex3, clamp(texcoord + px * vec2( 3.5,  3.5), 0.0, 1.0)).rgb +
            texture2D(colortex3, clamp(texcoord + px * vec2(-3.5,  3.5), 0.0, 1.0)).rgb +
            texture2D(colortex3, clamp(texcoord + px * vec2( 3.5, -3.5), 0.0, 1.0)).rgb +
            texture2D(colortex3, clamp(texcoord + px * vec2(-3.5, -3.5), 0.0, 1.0)).rgb
        ) * 0.25;
        bloomAdd = (bloomCore * 0.50 + bloomWide * 0.50) * (bloomAmt * 0.72);
        hdrColor += bloomAdd;
    }
#endif

    vec3 color = toneMapToSrgb(hdrColor);

    // Authentic 5-tap AMD FidelityFX CAS (Contrast Adaptive Sharpening) in perceptual [0..1] space:
    // Razor-sharp voxel edges & texture detail with ZERO dark/bright ringing halos (runs before vignette/grain).
#ifdef CAS_SHARPEN
    float casSharp = clamp(CAS_STRENGTH, 0.0, 1.0);
    if (casSharp > 0.001) {
        vec3 e = color;
        vec3 b = toneMapToSrgb(texture2D(colortex0, clamp(texcoord + vec2(0.0, -px.y), 0.0, 1.0)).rgb + bloomAdd);
        vec3 d = toneMapToSrgb(texture2D(colortex0, clamp(texcoord + vec2(-px.x, 0.0), 0.0, 1.0)).rgb + bloomAdd);
        vec3 f = toneMapToSrgb(texture2D(colortex0, clamp(texcoord + vec2( px.x, 0.0), 0.0, 1.0)).rgb + bloomAdd);
        vec3 h = toneMapToSrgb(texture2D(colortex0, clamp(texcoord + vec2(0.0,  px.y), 0.0, 1.0)).rgb + bloomAdd);

        vec3 mnRGB = min(min(min(d, e), min(f, b)), h);
        vec3 mxRGB = max(max(max(d, e), max(f, b)), h);

        vec3 rcpMRGB = 1.0 / max(mxRGB, vec3(0.0001));
        vec3 ampRGB = sqrt(clamp(min(mnRGB, 1.0 - mxRGB) * rcpMRGB, 0.0, 1.0));

        float peak = -1.0 / mix(8.0, 5.0, casSharp);
        vec3 wRGB = ampRGB * peak;
        vec3 rcpWeightRGB = 1.0 / (1.0 + 4.0 * wRGB);
        color = clamp(((b + d + f + h) * wRGB + e) * rcpWeightRGB, 0.0, 1.0);
    }
#endif

    // Vignette (atmospheric framing + amplified low-health / darkness heartbeat pulse)
    float nightFactor = calcNightFactor(sunAngle);
    float skyLight = calcSkyLightFactor(eyeBrightnessSmooth);
    float underground = calcUndergroundFactor(skyLight);
    float newMoon = calcNewMoonFactor(moonPhase, nightFactor);

    vec2 centered = texcoord - 0.5;
    float radial = dot(centered, centered) * 2.2;
    float baseVig = clamp(VIGNETTE_STRENGTH, 0.0, 1.5) * (0.25 + 0.09 * nightFactor + 0.09 * underground + 0.08 * newMoon);
    float panicVig = lowHealth * (0.36 + 0.24 * beat) + darkPulse * (0.44 + 0.26 * beat);
    float vigAmount = clamp(radial * (baseVig + panicVig), 0.0, 0.92);

    vec3 vigColor = mix(vec3(0.01, 0.015, 0.022), vec3(0.005, 0.012, 0.026), newMoon);
    float crimsonMix = clamp(lowHealth * (0.65 + 0.35 * beat) + darkPulse * beat * 0.35, 0.0, 1.0);
    vigColor = mix(vigColor, vec3(0.28, 0.015, 0.02), crimsonMix);
    color = mix(color, vigColor, vigAmount);

    // Subtle film grain (stronger in shadows, clean in highlights)
    float grainCfg = clamp(GRAIN_STRENGTH, 0.0, 0.15);
    if (grainCfg > 0.0005) {
        float lum = getLuminance(color);
        float noise = hash12(gl_FragCoord.xy + fract(frameTimeCounter * 17.31) * 512.0) - 0.5;
        color += noise * grainCfg * mix(1.10, 0.35, clamp(lum, 0.0, 1.0));
    }

    // Final 1-bit dither
    float dither = (hash12(gl_FragCoord.xy + vec2(13.7, 29.3)) - 0.5) / 255.0;
    gl_FragData[0] = vec4(clamp(color + dither, 0.0, 1.0), 1.0);
}
