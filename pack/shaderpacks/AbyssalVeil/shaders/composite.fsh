#version 120

#include "/lib/settings.glsl"
#include "/lib/atmosphere.glsl"
#include "/lib/lighting.glsl"
#include "/lib/water.glsl"

/*
const int colortex0Format = RGBA16F;
const int colortex1Format = RGBA8;
const int colortex2Format = RGBA8;
const int colortex3Format = RGBA16F;
const int colortex4Format = RGBA16F;
*/

uniform sampler2D colortex0;
uniform sampler2D colortex1;
uniform sampler2D colortex2;
uniform sampler2D colortex4;
uniform sampler2D depthtex0;
uniform sampler2D depthtex1;
uniform float viewWidth;
uniform float viewHeight;

#ifdef ENABLE_SHADOWS
uniform sampler2D shadowtex0;
uniform mat4 shadowModelView;
uniform mat4 shadowProjection;
#endif

uniform mat4 gbufferModelView;
uniform mat4 gbufferModelViewInverse;
uniform mat4 gbufferProjection;
uniform mat4 gbufferProjectionInverse;
uniform vec3 cameraPosition;
uniform vec3 sunPosition;
uniform vec3 moonPosition;
uniform vec3 shadowLightPosition;
uniform float far;
uniform float sunAngle;
uniform float rainStrength;
uniform float darknessFactor;
uniform float blindness;
uniform float frameTimeCounter;
uniform int moonPhase;
uniform int isEyeInWater;
uniform int heldBlockLightValue;
uniform int heldBlockLightValue2;
uniform int heldItemId;
uniform int heldItemId2;
uniform ivec2 eyeBrightnessSmooth;
uniform vec3 skyColor;
uniform vec3 fogColor;

varying vec2 texcoord;

#ifdef ENABLE_SHADOWS
float sampleShadow(vec3 viewPos, vec3 worldNormal, float skyLight, float blockLight) {
    vec4 worldPos = gbufferModelViewInverse * vec4(viewPos, 1.0);
    float shadowDist = length(worldPos.xz);
    float shadowFade = 1.0 - smoothstep(shadowDistance * 0.72, shadowDistance * 0.96, shadowDist);
    // Do not darken warm torch/lantern pools inside shadows
    float torchProtect = 1.0 - smoothstep(0.15, 0.85, blockLight) * 0.85;
    float weight = shadowFade * skyLight * torchProtect * (1.0 - rainStrength * 0.65);
    if (weight <= 0.001) {
        return 1.0;
    }

    // Normal-biased lookup prevents shadow acne cleanly
    vec4 biasedWorld = vec4(worldPos.xyz + worldNormal * 0.06, 1.0);
    vec4 shadowViewPos = shadowModelView * biasedWorld;
    vec4 shadowClipPos = shadowProjection * shadowViewPos;
    shadowClipPos.xy = distortShadowCoord(shadowClipPos.xy);
    shadowClipPos.z *= 0.25;
    vec3 shadowCoord = (shadowClipPos.xyz / shadowClipPos.w) * 0.5 + 0.5;

    if (shadowCoord.x <= 0.001 || shadowCoord.x >= 0.999 ||
        shadowCoord.y <= 0.001 || shadowCoord.y >= 0.999 ||
        shadowCoord.z >= 1.0) {
        return 1.0;
    }

    float bias = 0.00075;
    float lit = 0.0;
#if SHADOW_QUALITY >= 3
    // ULTRA: Smooth 9-tap (3x3) PCF shadow filtering
    float texel = 1.25 / float(shadowMapResolution);
    for (int sx = -1; sx <= 1; sx++) {
        for (int sy = -1; sy <= 1; sy++) {
            vec2 off = vec2(float(sx), float(sy)) * texel;
            lit += step(shadowCoord.z - bias, texture2D(shadowtex0, shadowCoord.xy + off).r);
        }
    }
    lit *= (1.0 / 9.0);
#elif SHADOW_QUALITY == 2
    float texel = 1.15 / float(shadowMapResolution);
    lit += step(shadowCoord.z - bias, texture2D(shadowtex0, shadowCoord.xy + vec2(-texel, -texel)).r);
    lit += step(shadowCoord.z - bias, texture2D(shadowtex0, shadowCoord.xy + vec2( texel, -texel)).r);
    lit += step(shadowCoord.z - bias, texture2D(shadowtex0, shadowCoord.xy + vec2(-texel,  texel)).r);
    lit += step(shadowCoord.z - bias, texture2D(shadowtex0, shadowCoord.xy + vec2( texel,  texel)).r);
    lit *= 0.25;
#else
    lit = step(shadowCoord.z - bias, texture2D(shadowtex0, shadowCoord.xy).r);
#endif
    return mix(1.0, mix(0.36, 1.0, lit), weight);
}
#endif

/* DRAWBUFFERS:04 */
void main() {
    vec3 color = texture2D(colortex0, texcoord).rgb;
    float depth0 = texture2D(depthtex0, texcoord).r;
    bool isSky = (depth0 >= 0.9999);

    vec3 ndcPos = vec3(texcoord, depth0) * 2.0 - 1.0;
    vec4 viewPos4 = gbufferProjectionInverse * vec4(ndcPos, 1.0);
    vec3 viewPos = viewPos4.xyz / viewPos4.w;
    float dist = length(viewPos);
    vec3 viewDir = viewPos / max(dist, 0.0001);

    vec4 gbuf1 = texture2D(colortex1, texcoord);
    vec4 gbuf2 = texture2D(colortex2, texcoord);
    float blockLight = gbuf2.r;
    float skyLightTex = gbuf2.g;
    float matTag = gbuf2.b;

    bool isWater = (!isSky && matTag > 0.90);
    bool isHand = (!isSky && matTag > 0.10 && matTag < 0.20);
    bool isEmissive = (!isSky && matTag > 0.45 && matTag < 0.75);

    vec3 viewNormal = (gbuf1.a > 0.05) ? normalize(gbuf1.rgb * 2.0 - 1.0) : vec3(0.0, 1.0, 0.0);
    vec3 worldNormal = normalize(mat3(gbufferModelViewInverse) * viewNormal);

    float nightFactor = calcNightFactor(sunAngle);
    float dawnDusk = calcDawnDuskFactor(sunAngle);
    float skyLight = calcSkyLightFactor(eyeBrightnessSmooth);
    float underground = calcUndergroundFactor(skyLight);
    float overheatMoon = calcOverheatMoonFactor(moonPhase, nightFactor, skyLight, skyColor, fogColor);
    float newMoon = calcNewMoonFactor(moonPhase, nightFactor);
    float fullMoon = calcFullMoonFactor(moonPhase, nightFactor);
    vec3 phaseTint = calcMoonPhaseTint(moonPhase);

    // 1. Optional Dynamic Shadows (MEDIUM / HIGH only, skipped for sky, hand, water surface & emissives)
#ifdef ENABLE_SHADOWS
    if (!isSky && !isHand && !isWater && !isEmissive && skyLightTex > 0.02) {
        color *= sampleShadow(viewPos, worldNormal, skyLightTex, blockLight);
    }
#endif

    // 2. Realistic Reflective Water (animated waves, Fresnel, SSR, analytic sky/moon/stars/clouds, caustics & shoreline absorption)
    if (isWater) {
        vec3 waterWorldPos = (gbufferModelViewInverse * vec4(viewPos, 1.0)).xyz + cameraPosition;
        vec3 waveWorldNorm = calcWaterNormalWorld(waterWorldPos, worldNormal, dist, frameTimeCounter, rainStrength);
        vec3 waveViewNorm = normalize(mat3(gbufferModelView) * waveWorldNorm);

        vec3 sunViewDir = normalize(sunPosition);
        vec3 moonViewDir = normalize(moonPosition);
        vec3 sunWorldDir = normalize(mat3(gbufferModelViewInverse) * sunViewDir);
        vec3 moonWorldDir = normalize(mat3(gbufferModelViewInverse) * moonViewDir);
        vec3 activeLightView = normalize(shadowLightPosition);

        float wd = clamp(WATER_DARKENING, 0.0, 1.5);

        if (isEyeInWater == 0) {
            // Reconstruct underwater riverbed position from depthtex1 (opaque geometry behind water)
            float depth1 = texture2D(depthtex1, texcoord).r;
            vec3 ndc1 = vec3(texcoord, depth1) * 2.0 - 1.0;
            vec4 uwView4 = gbufferProjectionInverse * vec4(ndc1, 1.0);
            vec3 uwViewPos = uwView4.xyz / uwView4.w;
            vec3 uwWorldPos = (gbufferModelViewInverse * vec4(uwViewPos, 1.0)).xyz + cameraPosition;
            float waterDepth = max(length(uwViewPos) - dist, 0.0);

            // Subtle wave refraction (validated so foreground geometry above water never bleeds)
            vec2 refractOffset = (waveViewNorm.xy - viewNormal.xy) * clamp(waterDepth * 0.012, 0.0, 0.018);
            vec2 refractUV = clamp(texcoord + refractOffset, 0.002, 0.998);
            float refractDepth0 = texture2D(depthtex0, refractUV).r;
            vec3 underwaterCol = (refractDepth0 >= depth0 - 0.002)
                ? texture2D(colortex0, refractUV).rgb
                : color;

            // Underwater light caustics shimmering on shallow riverbeds
#ifdef WATER_CAUSTICS
            float causticsFade = exp(-waterDepth * 0.22) * smoothstep(0.05, 0.35, waterDepth) * (1.0 - rainStrength * 0.65);
            if (causticsFade > 0.01 && skyLightTex > 0.05) {
                float caust = calcWaterCaustics(uwWorldPos.xz, frameTimeCounter);
                vec3 caustCol = mix(vec3(0.45, 0.85, 0.92), vec3(0.14, 0.24, 0.38) * phaseTint, nightFactor);
                caustCol = mix(caustCol, vec3(0.32, 0.36, 0.42), fullMoon * 0.65);
                underwaterCol += underwaterCol * caustCol * (caust * causticsFade * skyLightTex * 1.15);
            }
#endif

            // Physically-based Beer-Lambert shoreline absorption (clear shallow shore -> deep abyssal teal-black)
            float absorbScale = 0.55 + wd * 0.65;
            vec3 transmittance = exp(-waterDepth * vec3(0.46, 0.19, 0.14) * absorbScale);
            vec3 deepScatter = vec3(0.008, 0.042, 0.058) * mix(1.0, 0.28, nightFactor) * mix(1.0, 0.45, clamp(wd, 0.0, 1.0));
            deepScatter *= mix(0.25, 1.0, skyLightTex);
            deepScatter = mix(deepScatter, vec3(0.004, 0.014, 0.026), newMoon * 0.70);
            deepScatter = mix(deepScatter, vec3(0.032, 0.008, 0.010), overheatMoon * 0.65);

            // Underwater torch/lantern warm glow through water
            vec3 waterTorchGlow = calcBlockLighting(blockLight, frameTimeCounter, waterWorldPos.x + waterWorldPos.z) * 0.18;
            vec3 refractedWater = underwaterCol * transmittance + (deepScatter + waterTorchGlow) * (1.0 - transmittance);

            // Physically-based Schlick Fresnel (F0 = 0.02) + still-water dark mirror clarity
            float ndotv = clamp(dot(waveViewNorm, -viewDir), 0.0, 1.0);
            float fresnel = calcWaterFresnel(ndotv, waterDepth, wd);

            // Reflections (SSR + crisp analytic sky/moon/stars/clouds fallback)
            vec3 waterCol = refractedWater;
#ifdef WATER_REFLECTIONS
            vec3 reflViewDir = reflect(viewDir, waveViewNorm);
            vec3 reflWorldDir = normalize(mat3(gbufferModelViewInverse) * reflViewDir);

            // Analytic sky, moon/sun disc, twinkling stars & clouds (works even looking straight down!)
            vec3 skyRefl = calcAnalyticSkyReflection(
                reflWorldDir, sunWorldDir, moonWorldDir,
                sunAngle, rainStrength, moonPhase,
                skyLight, skyColor, fogColor, frameTimeCounter
            );
            // Attenuate outdoor sky reflection in sealed underground caves (keep subtle dark wet sheen)
            float caveSkyMask = smoothstep(0.04, 0.62, skyLightTex);
            vec3 caveRefl = vec3(0.006, 0.012, 0.018) + waterTorchGlow * 0.35;
            vec3 envRefl = mix(caveRefl, skyRefl, caveSkyMask);

            // Screen-Space Reflections: skipped on POTATO (SSR_QUALITY == 0) for 60fps integrated GPUs
#if SSR_QUALITY > 0
            float ssrDither = hash12(gl_FragCoord.xy + fract(frameTimeCounter * 7.13) * 128.0);
            vec4 ssr = traceWaterSSR(
                viewPos, reflViewDir, colortex0, depthtex0,
                gbufferProjection, gbufferProjectionInverse, ssrDither
            );
            vec3 finalRefl = mix(envRefl, ssr.rgb, ssr.a);
#else
            vec3 finalRefl = envRefl;
#endif
            waterCol = mix(refractedWater, finalRefl, fresnel);
#endif

            // Crisp Sun/Moon GGX-style specular glints on animated ripples
            vec3 H = normalize(activeLightView - viewDir);
            float ndoth = max(dot(waveViewNorm, H), 0.0);
            float glint = pow(ndoth, 140.0) * 2.2 + pow(ndoth, 28.0) * 0.14;
            vec3 glintCol = mix(
                mix(vec3(1.4, 1.22, 0.95), vec3(1.8, 0.58, 0.18), dawnDusk),
                mix(vec3(0.55, 0.68, 0.95) * phaseTint, vec3(1.05, 1.02, 0.96), fullMoon),
                nightFactor
            );
            glintCol = mix(glintCol, vec3(1.25, 0.22, 0.16), overheatMoon * 0.85);
            glintCol *= (1.0 - newMoon * 0.82) * (1.0 - rainStrength * 0.85) * smoothstep(0.05, 0.55, skyLightTex);
            waterCol += glintCol * glint;

            // Real-time Handheld Torch/Lantern shimmering specular reflection on water ripples!
            vec3 handWaterDiff;
            vec3 handWaterSpec;
            calcHandheldLight(
                heldBlockLightValue, heldBlockLightValue2, heldItemId, heldItemId2,
                viewPos, waveViewNorm, frameTimeCounter, 0.94,
                handWaterDiff, handWaterSpec
            );
            waterCol += handWaterSpec * 1.45 + handWaterDiff * (0.10 * (1.0 - fresnel));

            color = waterCol;
        } else {
            // Underwater looking up at surface: clean Snell's window refraction + gentle dark total internal reflection
            float upDot = clamp(dot(-waveViewNorm, -viewDir), 0.0, 1.0);
            float snell = smoothstep(0.25, 0.72, upDot);
            vec3 skyAbove = mix(vec3(0.28, 0.52, 0.68), vec3(0.03, 0.06, 0.11) * phaseTint, nightFactor);
            vec3 tirCol = vec3(0.008, 0.036, 0.048) * mix(1.0, 0.45, nightFactor);
            color = mix(tirCol, mix(color, skyAbove, 0.42), snell);
        }
    }

    // 3. Deep Dark Fantasy Atmospheric Night & 8-Moon-Phase Color Grading (Linear HDR)
    // Skip sky pixels so gbuffers_skybasic / skytextured keep crisp stars & moon textures
    if (!isSky) {
        float lum = getLuminance(color);
        float shadowMask = 1.0 - smoothstep(0.14, 0.78, lum);
        float torchProtect = 1.0 - smoothstep(0.22, 0.82, blockLight) * 0.78;

        float nightGradeAmt = nightFactor * clamp(NIGHT_COLD_GRADE, 0.0, 1.3);
        float sat = 1.0 - (0.06 + 0.16 * nightGradeAmt + 0.12 * newMoon - 0.05 * fullMoon) * torchProtect;
        sat = mix(sat, 1.01, (1.0 - shadowMask) * 0.45);
        color = adjustSaturation(color, clamp(sat, 0.56, 1.02));

        // Subtle cool-slate shadow balance outdoors + 8-Moon-Phase nocturnal grading
        float dayShadowCool = (1.0 - nightFactor) * shadowMask * torchProtect * skyLight * 0.24;
        vec3 coldTint = mix(vec3(1.0), vec3(0.84, 0.92, 1.10), clamp(nightGradeAmt * shadowMask * torchProtect * 0.78 + dayShadowCool, 0.0, 0.85));
        vec3 moonTint = mix(vec3(1.0), phaseTint, nightFactor * shadowMask * torchProtect * 0.68);
        color *= coldTint * moonTint;

        // Aureth Full Moon (phase 0): clean, deceptively bright moonlight on open surfaces (zero red)
        if (fullMoon > 0.01) {
            color *= mix(1.0, 1.08, fullMoon * skyLight * shadowMask);
        }

        // Player New Moon (phase 4): darker, colder deep blue-black stillness
        if (newMoon > 0.01) {
            color *= mix(1.0, 0.76, newMoon * skyLight * shadowMask * torchProtect);
        }

        // Overheat Red Moon crimson cast at night (Heat >= 50%, never on normal Full Moon or New Moon)
        if (overheatMoon > 0.01) {
            vec3 overheatCast = color * vec3(1.25, 0.72, 0.70);
            color = mix(color, overheatCast, overheatMoon * 0.52 * mix(0.30, 1.0, skyLight) * torchProtect);
        }
    }

    // 4. Depth Fog + Volumetric Dawn/Dusk & Moon Horizon Glow (skipped for sky and held hand)
    if (!isSky && !isHand) {
        float fogMul = clamp(FOG_DENSITY, 0.2, 2.5);
        float phaseFog = 1.0 + newMoon * 0.16 - fullMoon * 0.12;

        if (isEyeInWater == 1) {
            float waterDist = max(dist - 1.0, 0.0);
            float waterFog = 1.0 - exp(-waterDist * 0.075 * fogMul * clamp(WATER_DARKENING, 0.5, 1.5));
            waterFog = clamp(waterFog, 0.0, 0.94);
            vec3 waterCol = vec3(0.008, 0.044, 0.062) * mix(1.0, 0.35, nightFactor);
            // Subtle volumetric underwater sunlight scattering
            float uwSun = pow(max(dot(viewDir, normalize(shadowLightPosition)), 0.0), 4.0) * (1.0 - nightFactor);
            waterCol += vec3(0.04, 0.14, 0.18) * (uwSun * skyLight);
            color = mix(color, waterCol, waterFog);
        } else if (isEyeInWater == 2 || isEyeInWater == 3) {
            float specialDist = max(dist - 1.5, 0.0);
            float specialFog = clamp(1.0 - exp(-specialDist * 0.12), 0.0, 0.92);
            color = mix(color, srgbToLinear(fogColor), specialFog);
        } else {
            float effectiveFar = max(far, 48.0);
            float fogDist = max(dist - 10.0, 0.0);
            float baseRate = mix(0.0068, 0.0145, nightFactor) + underground * 0.0135 + rainStrength * 0.006;
            baseRate *= fogMul * phaseFog;

            float expFog = 1.0 - exp(-fogDist * baseRate);
            float borderFog = smoothstep(effectiveFar * 0.70, effectiveFar * 0.98, dist) * 0.88;
            float maxFog = mix(0.76, 0.84, nightFactor);
            maxFog = mix(maxFog, 0.88, underground);
            float fogAmt = clamp(max(expFog, borderFog), 0.0, maxFog);

            vec3 linFog = srgbToLinear(fogColor);
            vec3 dayFogCol = mix(linFog, vec3(0.18, 0.24, 0.32), 0.32);
            dayFogCol = mix(dayFogCol, vec3(0.55, 0.24, 0.12), dawnDusk * 0.52);

            vec3 nightFogCol = mix(linFog, vec3(0.012, 0.018, 0.034) * phaseTint, 0.78);
            nightFogCol = mix(nightFogCol, vec3(0.032, 0.038, 0.052), fullMoon * 0.65);
            nightFogCol = mix(nightFogCol, vec3(0.003, 0.007, 0.020), newMoon * 0.85);
            vec3 surfaceFogCol = mix(dayFogCol, nightFogCol, nightFactor);

            if (overheatMoon > 0.01) {
                surfaceFogCol = mix(surfaceFogCol, vec3(0.11, 0.012, 0.016), overheatMoon * 0.72);
            }

            // Volumetric forward-scattered dawn/dusk sun glow & subtle lunar haze in distance fog
            vec3 sunDir = normalize(sunPosition);
            vec3 moonDir = normalize(moonPosition);
            float sunScatter = pow(max(dot(viewDir, sunDir), 0.0), 6.0) * (1.0 - rainStrength * 0.85) * skyLight;
            vec3 volSun = mix(vec3(0.28, 0.24, 0.18), vec3(0.85, 0.32, 0.10), dawnDusk) * (sunScatter * (1.0 - nightFactor) * (0.28 + dawnDusk * 0.75));
            float moonScatter = pow(max(dot(viewDir, moonDir), 0.0), 8.0) * (1.0 - rainStrength * 0.85) * skyLight * nightFactor;
            vec3 volMoonCol = mix(vec3(0.06, 0.09, 0.15) * phaseTint, vec3(0.14, 0.14, 0.16), fullMoon);
            volMoonCol = mix(volMoonCol, vec3(0.18, 0.025, 0.02), overheatMoon * 0.85);
            vec3 volMoon = volMoonCol * (moonScatter * (1.0 - newMoon * 0.80));
#if SSR_QUALITY >= 3
            float volBoost = 1.05;
#else
            float volBoost = 0.85;
#endif
            surfaceFogCol += (volSun + volMoon) * volBoost;

            vec3 sculkFogCol = vec3(0.006, 0.042, 0.055);
            float sculkAmt = underground * clamp(SCULK_FOG_TINT, 0.0, 1.6);
            vec3 finalFogCol = mix(surfaceFogCol, sculkFogCol, clamp(sculkAmt * 0.85, 0.0, 0.92));

            color = mix(color, finalFogCol, fogAmt);
        }
    }

    // 5. Darkness / Blindness amplification with heartbeat pulse
#ifdef DARKNESS_HEARTBEAT
    float darkPulse = clamp(max(darknessFactor, blindness), 0.0, 1.0);
    if (darkPulse > 0.001) {
        float beat = calcHeartbeat(frameTimeCounter, darkPulse);
        if (!isSky) {
            float closeDist = max(dist - 2.5, 0.0);
            float crushFog = 1.0 - exp(-closeDist * (0.14 + 0.10 * beat) * darkPulse);
            color = mix(color, vec3(0.004, 0.002, 0.004), clamp(crushFog, 0.0, 0.97));
        } else {
            color *= mix(1.0, 0.12, darkPulse);
        }
        color *= 1.0 - 0.18 * darkPulse * beat;
    }
#endif

    // 6. Local pre-dilation of placed emissive RGB light field (colortex4) so small lanterns seed smoothly
    vec4 emitSeed = vec4(0.0);
#ifdef COLORED_BLOCK_LIGHT
    vec2 c4Px = vec2(1.0 / max(viewWidth, 1.0), 1.0 / max(viewHeight, 1.0));
    vec4 c4Sum = texture2D(colortex4, texcoord) * 2.0;
    c4Sum += texture2D(colortex4, clamp(texcoord + c4Px * vec2( 3.5,  3.5), 0.0, 1.0));
    c4Sum += texture2D(colortex4, clamp(texcoord + c4Px * vec2(-3.5,  3.5), 0.0, 1.0));
    c4Sum += texture2D(colortex4, clamp(texcoord + c4Px * vec2( 3.5, -3.5), 0.0, 1.0));
    c4Sum += texture2D(colortex4, clamp(texcoord + c4Px * vec2(-3.5, -3.5), 0.0, 1.0));
#if COLORED_LIGHT_QUALITY >= 1
    c4Sum += texture2D(colortex4, clamp(texcoord + c4Px * vec2( 8.5,  0.0), 0.0, 1.0)) * 0.75;
    c4Sum += texture2D(colortex4, clamp(texcoord + c4Px * vec2(-8.5,  0.0), 0.0, 1.0)) * 0.75;
    c4Sum += texture2D(colortex4, clamp(texcoord + c4Px * vec2( 0.0,  8.5), 0.0, 1.0)) * 0.75;
    c4Sum += texture2D(colortex4, clamp(texcoord + c4Px * vec2( 0.0, -8.5), 0.0, 1.0)) * 0.75;
    emitSeed = max(c4Sum * (1.0 / 9.0), vec4(0.0));
#else
    emitSeed = max(c4Sum * (1.0 / 6.0), vec4(0.0));
#endif
#endif

    // Write unclamped Linear HDR to RGBA16F colortex0 + dilated colored light field to colortex4
    gl_FragData[0] = vec4(max(color, vec3(0.0)), 1.0);
    gl_FragData[1] = emitSeed;
}
