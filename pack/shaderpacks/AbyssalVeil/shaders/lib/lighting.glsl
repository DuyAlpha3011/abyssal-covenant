// Shared realistic lighting and handheld dynamic light helpers for AbyssalVeil.
// All light calculations operate in Linear HDR space (tone-mapped via ACES in final.fsh).

#ifndef ABYSSAL_LIGHTING_GLSL
#define ABYSSAL_LIGHTING_GLSL

vec2 normalizeLightmap(vec2 lm) {
    return clamp((lm - vec2(0.03125)) / 0.9375, 0.0, 1.0);
}

// Gentle multi-frequency flame flicker (~+/-4% organic warmth, zero seizure flicker)
float calcFlameFlicker(float timeSec, float seed) {
    float f = sin(timeSec * 6.4 + seed) * 0.50
            + sin(timeSec * 11.7 + seed * 2.3) * 0.30
            + sin(timeSec * 19.3 + seed * 0.7) * 0.20;
    return 1.0 + f * 0.045;
}

// Evaluate one held light source (main-hand or off-hand) in view space
void evalSingleHandLight(
    int lightVal,
    int itemId,
    vec3 handOffsetView,
    vec3 viewPos,
    vec3 viewNormal,
    vec3 viewDir,
    float timeSec,
    float seed,
    float smoothness,
    inout vec3 diffuseOut,
    inout vec3 specOut
) {
    if (lightVal <= 0) {
        return;
    }

    float level = clamp(float(lightVal) / 15.0, 0.0, 1.0);
    float maxRange = 3.5 + float(lightVal) * 1.15;

    vec3 toLight = handOffsetView - viewPos;
    float dist = length(toLight);
    if (dist >= maxRange) {
        return;
    }

    vec3 L = toLight / max(dist, 0.001);
    float normD = clamp(dist / maxRange, 0.0, 1.0);
    float edgeFade = 1.0 - normD * normD;
    edgeFade *= edgeFade;

    // Smooth physical quadratic attenuation tuned so caves light up naturally without blowing out nearby blocks
    float atten = edgeFade / (1.0 + 0.14 * dist * dist);

    // Subtle organic flame flicker
    float flicker = calcFlameFlicker(timeSec, seed);
    float coreMix = clamp(1.0 - dist / (maxRange * 0.52), 0.0, 1.0);

    vec3 coreCol;
    vec3 falloffCol;
    if (itemId == 10050) {
        // Soul torch / soul lantern / sea lantern / sculk: crisp haunted cyan
        coreCol = vec3(0.22, 0.88, 1.00);
        falloffCol = vec3(0.08, 0.46, 0.74);
        flicker = 1.0 + sin(timeSec * 3.8 + seed) * 0.035;
    } else if (itemId == 10051) {
        // Redstone torch / lamp: deep crimson-amber
        coreCol = vec3(1.00, 0.28, 0.20);
        falloffCol = vec3(0.75, 0.12, 0.07);
    } else if (itemId == 10052) {
        // Lava bucket / blaze / magma: warm molten amber
        coreCol = vec3(1.08, 0.56, 0.22);
        falloffCol = vec3(0.95, 0.32, 0.08);
    } else if (itemId == 10053) {
        // Amethyst / crying obsidian / respawn anchor / end rod: ethereal violet-silver
        coreCol = vec3(0.72, 0.45, 1.00);
        falloffCol = vec3(0.42, 0.20, 0.78);
        flicker = 1.0 + sin(timeSec * 2.9 + seed) * 0.030;
    } else {
        // Torch / lantern / campfire / glowstone: balanced warm candlelight (preserves real wood grain)
        coreCol = vec3(1.00, 0.78, 0.50);
        falloffCol = vec3(1.00, 0.64, 0.34);
    }

    vec3 lightCol = mix(falloffCol, coreCol, coreMix);
    float strength = clamp(HANDLIGHT_STRENGTH, 0.25, 2.0) * (1.15 + 0.85 * level) * flicker;

    // Normal-aware diffuse with soft wrap so cave walls have genuine 3D relief
    float ndotl = dot(viewNormal, L);
    float diffuseTerm = clamp(ndotl * 0.72 + 0.28, 0.08, 1.0);

    diffuseOut += lightCol * (atten * strength * diffuseTerm);

    // Subtle Blinn-Phong specular highlight on wet surfaces / metal / water
    if (smoothness > 0.01 && ndotl > 0.0) {
        vec3 H = normalize(L - viewDir);
        float ndoth = max(dot(viewNormal, H), 0.0);
        float specPow = mix(18.0, 96.0, smoothness);
        float spec = pow(ndoth, specPow) * (0.18 + 0.82 * smoothness);
        specOut += lightCol * (atten * strength * spec * 0.28);
    }
}

// Softly combine placed blocklight and handheld dynamic light so holding a torch
// inside a lit room adds gentle warmth instead of doubling into clipped yellow-white,
// while keeping dark caves (blockLight == 0) brightly illuminated.
vec3 combineArtificialLight(vec3 blockLightCol, vec3 handLightCol) {
    vec3 merged = max(blockLightCol, handLightCol) + 0.35 * min(blockLightCol, handLightCol);
    float peak = max(merged.r, max(merged.g, merged.b));
    if (peak > 1.25) {
        float compressed = 1.25 + 0.55 * (1.0 - exp(-(peak - 1.25) * 1.15));
        merged *= compressed / peak;
    }
    return merged;
}

// Compute combined main-hand + off-hand dynamic lighting without dual-hand blowout
void calcHandheldLight(
    int heldLight1,
    int heldLight2,
    int itemId1,
    int itemId2,
    vec3 viewPos,
    vec3 viewNormal,
    float timeSec,
    float smoothness,
    out vec3 handDiffuse,
    out vec3 handSpec
) {
    handDiffuse = vec3(0.0);
    handSpec = vec3(0.0);
#ifdef DYNAMIC_HANDLIGHT
    if (heldLight1 <= 0 && heldLight2 <= 0) {
        return;
    }
    vec3 viewDir = normalize(viewPos);
    vec3 d1 = vec3(0.0);
    vec3 s1 = vec3(0.0);
    vec3 d2 = vec3(0.0);
    vec3 s2 = vec3(0.0);
    evalSingleHandLight(
        heldLight1, itemId1, vec3(0.24, -0.14, -0.22),
        viewPos, viewNormal, viewDir, timeSec, 1.7, smoothness,
        d1, s1
    );
    evalSingleHandLight(
        heldLight2, itemId2, vec3(-0.24, -0.14, -0.22),
        viewPos, viewNormal, viewDir, timeSec, 5.1, smoothness,
        d2, s2
    );
    handDiffuse = max(d1, d2) + 0.35 * min(d1, d2);
    handSpec = max(s1, s2) + 0.35 * min(s1, s2);
#endif
}

// Natural warm candlelit placed blocklight baseline (re-tinted to true RGB in composite3.fsh)
vec3 calcDefaultBlockLightColor(float blockLight) {
    float bl = clamp(blockLight, 0.0, 1.0);
    vec3 edgeCol = vec3(1.00, 0.66, 0.36);
    vec3 coreCol = vec3(1.00, 0.78, 0.50);
    return mix(edgeCol, coreCol, smoothstep(0.18, 0.90, bl));
}

float calcBlockLightCurve(float blockLight) {
    float bl = clamp(blockLight, 0.0, 1.0);
    return pow(bl, 2.25) * 1.28 + bl * bl * 0.20;
}

vec3 calcBlockLighting(float blockLight, float timeSec, float phaseOffset) {
    float curve = calcBlockLightCurve(blockLight);
    float flicker = calcFlameFlicker(timeSec, phaseOffset);
    vec3 col = calcDefaultBlockLightColor(blockLight);
    return col * (curve * flicker);
}

// Cinematic Deep Dark Fantasy directional Sun/Moon + Hemisphere Sky + Calibrated Cave Ambient lighting
vec3 calcWorldLighting(
    vec3 viewPos,
    vec3 viewNormal,
    vec3 upViewDir,
    vec3 lightDir,
    vec2 lmNorm,
    float sunAngle,
    float rainStrength,
    float wetness,
    int moonPhase,
    float skyExposure,
    vec3 skyCol,
    vec3 fogCol,
    float nightVision,
    float isFoliage,
    float timeSec,
    vec3 handDiffuse,
    out vec3 specularOut
) {
    float blockLight = lmNorm.x;
    float skyLight = lmNorm.y;
    float skyCurve = pow(skyLight, 1.62);

    float nightFactor = calcNightFactor(sunAngle);
    float dawnDusk = calcDawnDuskFactor(sunAngle);
    float overheatMoon = calcOverheatMoonFactor(moonPhase, nightFactor, skyExposure, skyCol, fogCol);
    float newMoon = calcNewMoonFactor(moonPhase, nightFactor);
    float fullMoon = calcFullMoonFactor(moonPhase, nightFactor);
    vec3 phaseTint = calcMoonPhaseTint(moonPhase);

    // Directional Sun/Moon shading
    float rawNdotL = dot(viewNormal, lightDir);
    float ndotl = max(rawNdotL, 0.0);
    // Soft subsurface translucency for foliage (leaves/grass glowing in sun/moonlight)
    float wrapDiffuse = mix(ndotl, max(rawNdotL * 0.55 + 0.45, 0.0) * 0.90, isFoliage);

    // Sun & Moon direct colors (Linear HDR — grounded dark-fantasy contrast, never pastel vanilla)
    vec3 noonSunCol = vec3(1.16, 1.05, 0.92) * 1.28;
    vec3 sunsetSunCol = vec3(1.38, 0.58, 0.24) * 1.12;
    vec3 dayDirectCol = mix(noonSunCol, sunsetSunCol, dawnDusk * 0.82);

    vec3 moonDirectCol = vec3(0.17, 0.25, 0.44) * phaseTint;
    // Aureth Full Moon (phase 0): bright, crisp silver-ivory false light
    moonDirectCol = mix(moonDirectCol, vec3(0.36, 0.39, 0.45), fullMoon * 0.80);
    // Player New Moon (phase 4): darker, colder blue-black stillness
    moonDirectCol = mix(moonDirectCol, vec3(0.045, 0.075, 0.155), newMoon * 0.86);
    // Overheat Red Moon (Heat >= 50%, never on normal Full Moon or New Moon)
    moonDirectCol = mix(moonDirectCol, vec3(0.44, 0.09, 0.08), overheatMoon * 0.78);

    vec3 directCol = mix(dayDirectCol, moonDirectCol, nightFactor);
    directCol *= (1.0 - rainStrength * 0.74);

    // Sky hemisphere ambient (deeper underside shadows for unmistakable dark-fantasy relief)
    float hemi = clamp(dot(viewNormal, upViewDir) * 0.5 + 0.5, 0.0, 1.0);
    vec3 daySkyAmb = mix(vec3(0.11, 0.13, 0.17), vec3(0.19, 0.29, 0.48), hemi);
    daySkyAmb = mix(daySkyAmb, vec3(0.24, 0.16, 0.18), dawnDusk * 0.42);
    daySkyAmb = mix(daySkyAmb, vec3(0.13, 0.16, 0.21), rainStrength * 0.68);

    vec3 nightSkyAmb = mix(vec3(0.011, 0.016, 0.029), vec3(0.026, 0.042, 0.076), hemi) * phaseTint;
    nightSkyAmb = mix(nightSkyAmb, vec3(0.058, 0.064, 0.078), fullMoon * 0.65);
    nightSkyAmb = mix(nightSkyAmb, vec3(0.005, 0.010, 0.024), newMoon * 0.80);
    nightSkyAmb = mix(nightSkyAmb, vec3(0.075, 0.014, 0.016), overheatMoon * 0.62);

    vec3 skyAmb = mix(daySkyAmb, nightSkyAmb, nightFactor);

    // Calibrated cave / shadow floor: deep atmospheric indigo-charcoal
    vec3 caveFloor = mix(vec3(0.005, 0.007, 0.012), vec3(0.009, 0.012, 0.020), hemi);
    // Respect Night Vision potion cleanly
    caveFloor = mix(caveFloor, vec3(0.22, 0.24, 0.28), clamp(nightVision, 0.0, 1.0));

    // Subtle specular highlight on sunlit/moonlit surfaces (stronger when raining/wet)
    vec3 viewDir = normalize(viewPos);
    vec3 H = normalize(lightDir - viewDir);
    float ndoth = max(dot(viewNormal, H), 0.0);
    float wetBoost = clamp(wetness * 0.75 + rainStrength * 0.35, 0.0, 1.0) * skyLight;
    float specPower = mix(24.0, 72.0, wetBoost);
    float specAmt = pow(ndoth, specPower) * mix(0.04, 0.24, wetBoost) * smoothstep(0.0, 0.15, ndotl);
    specularOut = directCol * (specAmt * skyCurve * (1.0 - isFoliage * 0.8));

    // Combine sky lighting with soft-compressed blocklight + held dynamic light
    vec3 skyTotal = (directCol * wrapDiffuse + skyAmb) * skyCurve;
    vec3 blockTotal = calcBlockLighting(blockLight, timeSec, (viewPos.x + viewPos.z) * 0.35);
    vec3 artificialTotal = combineArtificialLight(blockTotal, handDiffuse);

    return caveFloor + skyTotal + artificialTotal;
}

#endif
