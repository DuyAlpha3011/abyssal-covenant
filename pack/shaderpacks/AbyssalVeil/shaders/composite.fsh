#version 120

#include "/lib/settings.glsl"
#include "/lib/atmosphere.glsl"

uniform sampler2D colortex0;
uniform sampler2D depthtex0;

#ifdef ENABLE_SHADOWS
uniform sampler2D shadowtex0;
uniform mat4 gbufferModelViewInverse;
uniform mat4 shadowModelView;
uniform mat4 shadowProjection;
#endif

uniform mat4 gbufferProjectionInverse;
uniform float far;
uniform float sunAngle;
uniform float rainStrength;
uniform float darknessFactor;
uniform float blindness;
uniform float frameTimeCounter;
uniform int moonPhase;
uniform int worldDay;
uniform int isEyeInWater;
uniform ivec2 eyeBrightnessSmooth;
uniform vec3 skyColor;
uniform vec3 fogColor;

varying vec2 texcoord;

#ifdef ENABLE_SHADOWS
float sampleShadow(vec3 viewPos, float skyLight) {
    vec4 worldPos = gbufferModelViewInverse * vec4(viewPos, 1.0);
    float shadowDist = length(worldPos.xz);
    float shadowFade = 1.0 - smoothstep(shadowDistance * 0.72, shadowDistance * 0.96, shadowDist);
    float weight = shadowFade * skyLight * (1.0 - rainStrength * 0.65);
    if (weight <= 0.001) {
        return 1.0;
    }

    vec4 shadowViewPos = shadowModelView * worldPos;
    vec4 shadowClipPos = shadowProjection * shadowViewPos;
    vec3 shadowCoord = (shadowClipPos.xyz / shadowClipPos.w) * 0.5 + 0.5;

    if (shadowCoord.x <= 0.001 || shadowCoord.x >= 0.999 ||
        shadowCoord.y <= 0.001 || shadowCoord.y >= 0.999 ||
        shadowCoord.z >= 1.0) {
        return 1.0;
    }

    float bias = 0.0020;
    float lit = 0.0;
#if SHADOW_QUALITY >= 2
    float texel = 1.25 / float(shadowMapResolution);
    lit += step(shadowCoord.z - bias, texture2D(shadowtex0, shadowCoord.xy + vec2(-texel, -texel)).r);
    lit += step(shadowCoord.z - bias, texture2D(shadowtex0, shadowCoord.xy + vec2( texel, -texel)).r);
    lit += step(shadowCoord.z - bias, texture2D(shadowtex0, shadowCoord.xy + vec2(-texel,  texel)).r);
    lit += step(shadowCoord.z - bias, texture2D(shadowtex0, shadowCoord.xy + vec2( texel,  texel)).r);
    lit *= 0.25;
#else
    lit = step(shadowCoord.z - bias, texture2D(shadowtex0, shadowCoord.xy).r);
#endif
    return mix(1.0, mix(0.60, 1.0, lit), weight);
}
#endif

/* DRAWBUFFERS:0 */
void main() {
    vec3 color = texture2D(colortex0, texcoord).rgb;
    float depth = texture2D(depthtex0, texcoord).r;
    bool isSky = (depth >= 0.9999);

    vec3 ndcPos = vec3(texcoord, depth) * 2.0 - 1.0;
    vec4 viewPos4 = gbufferProjectionInverse * vec4(ndcPos, 1.0);
    vec3 viewPos = viewPos4.xyz / viewPos4.w;
    float dist = length(viewPos);

    float nightFactor = calcNightFactor(sunAngle);
    float skyLight = calcSkyLightFactor(eyeBrightnessSmooth);
    float underground = calcUndergroundFactor(skyLight);
    float bloodMoon = calcBloodMoonFactor(moonPhase, nightFactor, skyLight, skyColor, fogColor);

    float act2, act3, act4;
    calcActWeights(worldDay, act2, act3, act4);

    // Optional Shadows (MEDIUM / HIGH only)
#ifdef ENABLE_SHADOWS
    if (!isSky && skyLight > 0.02) {
        color *= sampleShadow(viewPos, skyLight);
    }
#endif

    // Preserve warm highlights (torches/lanterns) while grading cold shadows at night & across Acts
    float lum = getLuminance(color);
    float shadowMask = 1.0 - smoothstep(0.28, 0.78, lum);

    float nightGradeAmt = nightFactor * clamp(NIGHT_COLD_GRADE, 0.0, 1.3);
    float sat = 1.0 - (0.26 * nightGradeAmt + 0.06 * act2 + 0.08 * act3 + 0.08 * act4);
    sat = mix(sat, 1.0, (1.0 - shadowMask) * 0.45);
    color = adjustSaturation(color, clamp(sat, 0.45, 1.05));

    // Cold slate night tint + progressive Act sculk/ash tint
    vec3 coldTint = mix(vec3(1.0), vec3(0.84, 0.91, 1.06), nightGradeAmt * (0.45 + 0.55 * shadowMask));
    vec3 actTint = vec3(1.0);
    actTint = mix(actTint, vec3(0.94, 1.00, 1.02), act2 * 0.65);
    actTint = mix(actTint, vec3(0.90, 0.98, 1.02), act3 * 0.70);
    actTint = mix(actTint, vec3(0.92, 0.94, 0.98), act4 * 0.75);
    color *= coldTint * actTint;

    // Subtle Act IV shadow contrast
    if (act4 > 0.01) {
        vec3 contrasted = pow(max(color, vec3(0.0)), vec3(1.0 + 0.08 * act4));
        color = mix(color, contrasted, 0.65 * act4);
    }

    // Blood Moon crimson cast at night
    if (bloodMoon > 0.01 && !isSky) {
        vec3 bloodCast = color * vec3(1.18, 0.78, 0.76);
        color = mix(color, bloodCast, bloodMoon * 0.48 * mix(0.35, 1.0, skyLight));
    }

    // Depth Fog (surface, sculk-teal underground, underwater murk)
    if (!isSky) {
        float fogMul = clamp(FOG_DENSITY, 0.2, 2.5);
        float actFog = 1.0 + act2 * 0.08 + act3 * 0.10 + act4 * 0.12;

        if (isEyeInWater == 1) {
            float waterDist = max(dist - 1.2, 0.0);
            float waterFog = 1.0 - exp(-waterDist * 0.085 * fogMul * clamp(WATER_DARKENING, 0.5, 1.5));
            waterFog = clamp(waterFog, 0.0, 0.94);
            vec3 waterColor = vec3(0.012, 0.052, 0.068) * mix(1.0, 0.65, nightFactor);
            color = mix(color, waterColor, waterFog);
        } else if (isEyeInWater == 2 || isEyeInWater == 3) {
            float specialDist = max(dist - 1.5, 0.0);
            float specialFog = clamp(1.0 - exp(-specialDist * 0.12), 0.0, 0.92);
            color = mix(color, fogColor, specialFog);
        } else {
            float effectiveFar = max(far, 48.0);
            float fogDist = max(dist - 8.0, 0.0);
            float baseRate = mix(0.0085, 0.0175, nightFactor) + underground * 0.0145 + rainStrength * 0.006;
            baseRate *= fogMul * actFog;

            float expFog = 1.0 - exp(-fogDist * baseRate);
            float borderFog = smoothstep(effectiveFar * 0.68, effectiveFar * 0.98, dist) * 0.85;
            float maxFog = mix(0.78, 0.86, nightFactor);
            maxFog = mix(maxFog, 0.90, underground);
            float fogAmt = clamp(max(expFog, borderFog), 0.0, maxFog);

            vec3 dayFogCol = mix(fogColor, vec3(0.16, 0.20, 0.24), 0.35);
            vec3 nightFogCol = mix(fogColor, vec3(0.028, 0.036, 0.058), 0.72);
            vec3 surfaceFogCol = mix(dayFogCol, nightFogCol, nightFactor);

            if (bloodMoon > 0.01) {
                surfaceFogCol = mix(surfaceFogCol, vec3(0.14, 0.022, 0.028), bloodMoon * 0.70);
            }

            vec3 sculkFogCol = vec3(0.018, 0.095, 0.112);
            float sculkAmt = underground * clamp(SCULK_FOG_TINT, 0.0, 1.6);
            vec3 finalFogCol = mix(surfaceFogCol, sculkFogCol, clamp(sculkAmt * 0.85, 0.0, 0.92));

            color = mix(color, finalFogCol, fogAmt);
        }
    }

    // Darkness / Blindness amplification with heartbeat pulse
#ifdef DARKNESS_HEARTBEAT
    float darkPulse = clamp(max(darknessFactor, blindness), 0.0, 1.0);
    if (darkPulse > 0.001) {
        float beat = calcHeartbeat(frameTimeCounter, darkPulse);
        if (!isSky) {
            float closeDist = max(dist - 2.5, 0.0);
            float crushFog = 1.0 - exp(-closeDist * (0.14 + 0.10 * beat) * darkPulse);
            color = mix(color, vec3(0.012, 0.006, 0.010), clamp(crushFog, 0.0, 0.97));
        } else {
            color *= mix(1.0, 0.15, darkPulse);
        }
        color *= 1.0 - 0.16 * darkPulse * beat;
    }
#endif

    // Subtle dither before 8-bit colortex0 storage to avoid fog banding
    float dither = (hash12(gl_FragCoord.xy) - 0.5) / 255.0;
    gl_FragData[0] = vec4(clamp(color + dither, 0.0, 1.0), 1.0);
}
