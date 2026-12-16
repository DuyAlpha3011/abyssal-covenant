// Realistic animated water waves, Fresnel, caustics, analytic sky/moon/stars/clouds reflection,
// and adaptive Screen-Space Reflections (SSR) for AbyssalVeil.

#ifndef ABYSSAL_WATER_GLSL
#define ABYSSAL_WATER_GLSL

// Smooth 2D value noise for organic water ripples and clouds
float waterHash(vec2 p) {
    vec2 h = fract(p * vec2(0.1031, 0.1030));
    h += dot(h, h.yx + 33.33);
    return fract((h.x + h.y) * h.x);
}

float waterNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = waterHash(i);
    float b = waterHash(i + vec2(1.0, 0.0));
    float c = waterHash(i + vec2(0.0, 1.0));
    float d = waterHash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

// Multi-layer animated procedural water height field (3 smooth directional octaves)
float calcWaterHeight(vec2 pos, float timeSec, float rainStrength) {
    float t = timeSec * 0.75;
    // Octave 1: slow rolling swells
    vec2 p1 = pos * 0.42 + vec2(t * 0.45, t * 0.28);
    float w1 = sin(p1.x * 1.9 + sin(p1.y * 1.4)) * 0.45 + waterNoise(p1 * 1.35) * 0.55;

    // Octave 2: cross-ripples
    vec2 p2 = pos * 1.05 + vec2(-t * 0.62, t * 0.54);
    float w2 = waterNoise(p2) * 0.36;

    // Octave 3: fine surface shimmer
    vec2 p3 = pos * 2.35 + vec2(t * 0.95, -t * 0.82);
    float w3 = waterNoise(p3) * (0.14 + rainStrength * 0.14);

    return w1 + w2 + w3;
}

// Compute perturbed world-space water normal using central finite differences
vec3 calcWaterNormalWorld(vec3 worldPos, vec3 baseNormalWorld, float dist, float timeSec, float rainStrength) {
    // Support horizontal ponds/oceans AND vertical waterfalls
    vec2 samplePos = (abs(baseNormalWorld.y) > 0.5)
        ? worldPos.xz
        : vec2(worldPos.x + worldPos.z, worldPos.y + timeSec * 2.2);

    float eps = 0.08;
    float hC = calcWaterHeight(samplePos, timeSec, rainStrength);
    float hX = calcWaterHeight(samplePos + vec2(eps, 0.0), timeSec, rainStrength);
    float hZ = calcWaterHeight(samplePos + vec2(0.0, eps), timeSec, rainStrength);

    // Distance fade prevents noisy high-frequency aliasing on distant oceans
    float distFade = 1.0 / (1.0 + dist * 0.030);
    float amp = (0.13 + rainStrength * 0.07) * distFade;
    vec2 grad = vec2(hX - hC, hZ - hC) * (amp / eps);

    // Construct tangent frame around baseNormalWorld
    vec3 refUp = (abs(baseNormalWorld.y) < 0.92) ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 tangent = normalize(cross(refUp, baseNormalWorld));
    vec3 bitangent = normalize(cross(baseNormalWorld, tangent));

    return normalize(baseNormalWorld - tangent * grad.x - bitangent * grad.y);
}

// Animated underwater light caustics projected onto the riverbed
float calcWaterCaustics(vec2 worldXZ, float timeSec) {
    float t = timeSec * 0.65;
    vec2 uv1 = worldXZ * 0.85 + vec2(t * 0.35, t * 0.22);
    vec2 uv2 = worldXZ * 1.15 + vec2(-t * 0.28, t * 0.40);
    float n1 = waterNoise(uv1 * 2.2);
    float n2 = waterNoise(uv2 * 2.2);
    float ridge = 1.0 - abs(n1 - n2) * 2.4;
    return pow(clamp(ridge, 0.0, 1.0), 3.2);
}

// Physically-based Schlick Fresnel (F0 = 0.02) + still dark-mirror clarity when looking straight down
float calcWaterFresnel(float ndotv, float waterDepth, float waterDarkening) {
    float f0 = 0.02;
    float schlick = f0 + (1.0 - f0) * pow(clamp(1.0 - ndotv, 0.0, 1.0), 5.0);
    // Dark still water reflects sky/moon/overhangs clearly even at steep downward angles
    float stillMirror = mix(0.13, 0.23, clamp(waterDarkening, 0.0, 1.0)) * smoothstep(0.0, 0.65, waterDepth + 0.15);
    return clamp(max(schlick, mix(stillMirror, 0.96, schlick)), 0.0, 0.97);
}

// Crisp analytic sky + moon/sun disc + twinkling stars + drifting clouds reflection fallback
vec3 calcAnalyticSkyReflection(
    vec3 reflWorldDir,
    vec3 sunWorldDir,
    vec3 moonWorldDir,
    float sunAngle,
    float rainStrength,
    int moonPhase,
    float skyExposure,
    vec3 skyCol,
    vec3 fogCol,
    float timeSec
) {
    float nightFactor = calcNightFactor(sunAngle);
    float dawnDusk = calcDawnDuskFactor(sunAngle);
    float overheatMoon = calcOverheatMoonFactor(moonPhase, nightFactor, skyExposure, skyCol, fogCol);
    float newMoon = calcNewMoonFactor(moonPhase, nightFactor);
    float fullMoon = calcFullMoonFactor(moonPhase, nightFactor);
    vec3 phaseTint = calcMoonPhaseTint(moonPhase);

    float upAmt = clamp(reflWorldDir.y, 0.0, 1.0);
    float horizon = pow(1.0 - upAmt, 3.2);

    // Day sky gradient (Linear HDR)
    vec3 dayZenith = vec3(0.10, 0.26, 0.64);
    vec3 dayHorizon = vec3(0.42, 0.58, 0.78);
    vec3 dawnHorizon = vec3(1.15, 0.42, 0.16);
    vec3 daySky = mix(dayZenith, dayHorizon, horizon);
    daySky = mix(daySky, dawnHorizon, dawnDusk * horizon * 0.85);
    daySky = mix(daySky, vec3(0.16, 0.20, 0.25), rainStrength * 0.72);

    // Night sky gradient aligned with the 8 Moon Phases
    vec3 nightZenith = vec3(0.008, 0.015, 0.036) * phaseTint;
    vec3 nightHorizon = vec3(0.024, 0.038, 0.072) * phaseTint;
    // Aureth Full Moon: clean bright pale silver-blue night sky
    nightZenith = mix(nightZenith, vec3(0.026, 0.034, 0.056), fullMoon * 0.75);
    nightHorizon = mix(nightHorizon, vec3(0.068, 0.078, 0.098), fullMoon * 0.70);
    // Player New Moon: deep blue-black stillness
    nightZenith = mix(nightZenith, vec3(0.002, 0.005, 0.016), newMoon * 0.88);
    nightHorizon = mix(nightHorizon, vec3(0.007, 0.016, 0.038), newMoon * 0.85);
    // Overheat Red Moon (never on normal Full Moon or New Moon)
    nightZenith = mix(nightZenith, vec3(0.075, 0.010, 0.014), overheatMoon * 0.75);
    nightHorizon = mix(nightHorizon, vec3(0.20, 0.025, 0.028), overheatMoon * 0.75);

    vec3 nightSky = mix(nightZenith, nightHorizon, horizon);
    vec3 reflSky = mix(daySky, nightSky, nightFactor);

    // Reflected Sun disc + atmospheric halo (daytime / dawn / dusk)
    float sunCos = max(dot(reflWorldDir, sunWorldDir), 0.0);
    float sunVis = (1.0 - nightFactor) * (1.0 - rainStrength * 0.85);
    if (sunVis > 0.01) {
        vec3 sunGlowCol = mix(vec3(1.5, 1.32, 1.02), vec3(1.8, 0.62, 0.18), dawnDusk);
        float sunHalo = pow(sunCos, 16.0) * 0.55 + pow(sunCos, 180.0) * 2.4;
        float sunDisc = smoothstep(0.9982, 0.9994, sunCos) * 4.5;
        reflSky += sunGlowCol * ((sunHalo + sunDisc) * sunVis);
    }

    // Reflected Moon disc + lunar halo (nighttime, respecting 8 Moon Phases)
    float moonVis = nightFactor * (1.0 - rainStrength * 0.85);
    if (moonVis > 0.01) {
        float moonCos = max(dot(reflWorldDir, moonWorldDir), 0.0);
        // Moon brightness by phase: brightest on Full Moon (0), dim dark void on New Moon (4)
        float phaseBright = (moonPhase == 0) ? 1.45 : ((moonPhase == 4) ? 0.06 : 0.75);
        vec3 moonCol = vec3(0.88, 0.94, 1.06) * phaseTint;
        moonCol = mix(moonCol, vec3(1.12, 1.08, 0.98), fullMoon);
        moonCol = mix(moonCol, vec3(1.45, 0.24, 0.18), overheatMoon * 0.88);
        float moonHalo = pow(moonCos, 24.0) * 0.28 + pow(moonCos, 160.0) * 0.95;
        float moonDisc = smoothstep(0.9985, 0.9994, moonCos) * 2.6;
        reflSky += moonCol * ((moonHalo + moonDisc) * moonVis * phaseBright);

        // Crisp reflected stars (brighter & sharper on New Moon!)
        if (upAmt > 0.04) {
            vec2 starUV = reflWorldDir.xz / (reflWorldDir.y + 0.18) * 34.0;
            vec2 cell = floor(starUV);
            vec2 fracPos = fract(starUV) - 0.5;
            float rnd = waterHash(cell);
            float starThresh = mix(0.972, 0.945, newMoon);
            if (rnd > starThresh) {
                float d = length(fracPos);
                float twinkle = 0.78 + 0.22 * sin(timeSec * 3.1 + rnd * 90.0);
                float starDot = smoothstep(0.24, 0.02, d) * twinkle;
                vec3 starTint = mix(vec3(0.82, 0.90, 1.12), vec3(1.05, 0.96, 0.88), fract(rnd * 37.0));
                float starGain = mix(0.85, 1.95, newMoon) * smoothstep(0.04, 0.28, upAmt);
                reflSky += starTint * (starDot * starGain * moonVis);
            }
        }
    }

    // Soft reflected clouds (2-octave projected cloud layer)
    if (upAmt > 0.03) {
        vec2 cloudUV = (reflWorldDir.xz / (reflWorldDir.y + 0.22)) * 1.35 + vec2(timeSec * 0.012, timeSec * 0.005);
        float c1 = waterNoise(cloudUV * 2.0);
        float c2 = waterNoise(cloudUV * 4.2 + vec2(2.3, -1.7));
        float cloudMask = smoothstep(0.52 - rainStrength * 0.18, 0.82, c1 * 0.65 + c2 * 0.35);
        cloudMask *= smoothstep(0.03, 0.24, upAmt) * 0.55;

        vec3 dayCloudCol = mix(vec3(0.68, 0.74, 0.82), vec3(0.98, 0.56, 0.34), dawnDusk * 0.70);
        dayCloudCol = mix(dayCloudCol, vec3(0.22, 0.25, 0.30), rainStrength * 0.65);
        vec3 nightCloudCol = mix(vec3(0.035, 0.048, 0.075), vec3(0.088, 0.095, 0.115), fullMoon * 0.65);
        nightCloudCol = mix(nightCloudCol, vec3(0.014, 0.024, 0.048), newMoon * 0.80);
        nightCloudCol = mix(nightCloudCol, vec3(0.18, 0.032, 0.034), overheatMoon * 0.72);
        vec3 cloudCol = mix(dayCloudCol, nightCloudCol, nightFactor);

        reflSky = mix(reflSky, cloudCol, cloudMask);
    }

    // Smoothly darken reflections pointing below horizon (cave/enclosed water fallback)
    float belowMask = smoothstep(-0.35, 0.04, reflWorldDir.y);
    reflSky *= mix(0.22, 1.0, belowMask);
    return reflSky;
}

// Project a view-space point into screen UV + depth [0..1]
vec3 projectToScreen(vec3 viewPos, mat4 proj) {
    vec4 clip = proj * vec4(viewPos, 1.0);
    return (clip.xyz / max(clip.w, 0.0001)) * 0.5 + 0.5;
}

// Reconstruct view-space Z from depth buffer sample
float depthToViewZ(float depth, mat4 projInv) {
    float ndcZ = depth * 2.0 - 1.0;
    vec4 v = projInv * vec4(0.0, 0.0, ndcZ, 1.0);
    return v.z / v.w;
}

// Adaptive Screen-Space Reflections (SSR) scaled cleanly across POTATO / LOW / MEDIUM / HIGH / ULTRA:
// - POTATO (SSR_QUALITY == 0): Sky-only reflection (0 SSR raymarch steps — 60fps on Intel UHD / Vega)
// - LOW    (SSR_QUALITY == 1): 8-step adaptive raymarch (GTX 1650 60fps)
// - MEDIUM (SSR_QUALITY == 2): 16-step raymarch + 4-step binary refinement (RTX 2060S 60+fps)
// - HIGH   (SSR_QUALITY == 3): 24-step raymarch + 5-step binary refinement
// - ULTRA  (SSR_QUALITY == 4): 32-step raymarch + 6-step binary refinement
vec4 traceWaterSSR(
    vec3 startViewPos,
    vec3 reflViewDir,
    sampler2D colorTex,
    sampler2D depthTex,
    mat4 proj,
    mat4 projInv,
    float dither
) {
#if SSR_QUALITY <= 0
    return vec4(0.0);
#else
#if SSR_QUALITY >= 4
    const int MAX_STEPS = 32;
    const int REFINE_STEPS = 6;
    float stepLen = 0.22;
    float stepGrow = 1.10;
#elif SSR_QUALITY == 3
    const int MAX_STEPS = 24;
    const int REFINE_STEPS = 5;
    float stepLen = 0.28;
    float stepGrow = 1.13;
#elif SSR_QUALITY == 2
    const int MAX_STEPS = 16;
    const int REFINE_STEPS = 4;
    float stepLen = 0.34;
    float stepGrow = 1.17;
#else
    const int MAX_STEPS = 8;
    const int REFINE_STEPS = 0;
    float stepLen = 0.52;
    float stepGrow = 1.28;
#endif

    // Ray moving strongly behind camera cannot hit on-screen geometry
    if (reflViewDir.z > 0.35) {
        return vec4(0.0);
    }

    vec3 rayPos = startViewPos + reflViewDir * (0.08 + stepLen * dither);
    vec3 prevPos = startViewPos;

    for (int i = 0; i < MAX_STEPS; i++) {
        vec3 screenPos = projectToScreen(rayPos, proj);
        if (screenPos.x < 0.0 || screenPos.x > 1.0 || screenPos.y < 0.0 || screenPos.y > 1.0 || screenPos.z >= 1.0 || screenPos.z <= 0.0) {
            return vec4(0.0);
        }

        float sampledDepth = texture2D(depthTex, screenPos.xy).r;
        // Skip sky pixels during geometry hit test (sky is rendered cleanly via analytic fallback)
        if (sampledDepth < 0.9999) {
            float sceneZ = depthToViewZ(sampledDepth, projInv);
            float rayZ = rayPos.z;
            // In view space, -Z is forward: ray is behind geometry when rayZ < sceneZ
            float zDiff = sceneZ - rayZ;
            float thickness = max(0.35, stepLen * 1.45);

            // Reject first-person hand (very close to camera) while allowing overhangs, lanterns, spires & F5 player
            if (zDiff > 0.0 && zDiff < thickness && sceneZ < -0.55) {
                vec3 hitUV = screenPos;

#if SSR_QUALITY >= 2
                // Binary search refinement for razor-sharp structure / lantern / player reflections
                vec3 lo = prevPos;
                vec3 hi = rayPos;
                for (int r = 0; r < REFINE_STEPS; r++) {
                    vec3 mid = (lo + hi) * 0.5;
                    vec3 midScreen = projectToScreen(mid, proj);
                    float midDepth = texture2D(depthTex, midScreen.xy).r;
                    float midSceneZ = depthToViewZ(midDepth, projInv);
                    if (midDepth < 0.9999 && (midSceneZ - mid.z) > 0.0) {
                        hi = mid;
                        hitUV = midScreen;
                    } else {
                        lo = mid;
                    }
                }
#endif

                // Smooth screen-edge fade so reflections blend seamlessly into analytic sky
                vec2 edgeDist = min(hitUV.xy, vec2(1.0) - hitUV.xy);
                float edgeFade = smoothstep(0.0, 0.08, min(edgeDist.x, edgeDist.y));
                // Gently fade rays pointing back toward the viewer
                float dirFade = smoothstep(0.35, -0.05, reflViewDir.z);
                float confidence = clamp(edgeFade * dirFade, 0.0, 1.0);

                vec3 hitColor = texture2D(colorTex, hitUV.xy).rgb;
                return vec4(hitColor, confidence);
            }
        }

        prevPos = rayPos;
        rayPos += reflViewDir * stepLen;
        stepLen *= stepGrow;
    }

    return vec4(0.0);
#endif
}

#endif
