#version 120

#include "/lib/settings.glsl"
#include "/lib/atmosphere.glsl"
#include "/lib/lighting.glsl"

uniform sampler2D colortex0;
uniform sampler2D colortex2;
uniform sampler2D colortex4;
uniform sampler2D depthtex0;

uniform mat4 gbufferProjectionInverse;
uniform float viewWidth;
uniform float viewHeight;
uniform float sunAngle;
uniform float rainStrength;
uniform int heldBlockLightValue;
uniform int heldBlockLightValue2;
uniform int heldItemId;
uniform int heldItemId2;

varying vec2 texcoord;

vec3 getHeldApproxColor(int itemId) {
    if (itemId == 10050) return vec3(0.22, 0.88, 1.00);
    if (itemId == 10051) return vec3(1.00, 0.28, 0.20);
    if (itemId == 10052) return vec3(1.08, 0.56, 0.22);
    if (itemId == 10053) return vec3(0.72, 0.45, 1.00);
    return vec3(1.00, 0.78, 0.50);
}

/* DRAWBUFFERS:0 */
void main() {
    vec3 color = texture2D(colortex0, texcoord).rgb;

#ifdef COLORED_BLOCK_LIGHT
    float depth0 = texture2D(depthtex0, texcoord).r;
    bool isSky = (depth0 >= 0.9999);

    vec4 gbuf2 = texture2D(colortex2, texcoord);
    float blockLight = gbuf2.r;
    float skyLightTex = gbuf2.g;
    float matTag = gbuf2.b;

    bool isWater = (matTag > 0.90);
    bool isHand = (matTag > 0.10 && matTag < 0.20);
    bool isEmissive = (matTag > 0.45 && matTag < 0.75);
    bool hasHeldLight = (heldBlockLightValue > 0 || heldBlockLightValue2 > 0);

    // Early out for sky, unlit dark surfaces, self-emissive light blocks, and glowing held hands
    if (!isSky && !isEmissive && blockLight > 0.04 && !(isHand && hasHeldLight)) {
        float aspectInv = max(viewHeight, 1.0) / max(viewWidth, 1.0);
        vec2 sc = vec2(aspectInv, 1.0);

        // Wide multi-ring 2D gather on the pre-diffused colortex4 field (smoothly spans ~40-50% of screen)
        vec4 field = texture2D(colortex4, texcoord) * 2.40;

        // Ring 1 (4 diagonals, radius ~0.096 UV)
        field += texture2D(colortex4, clamp(texcoord + vec2( 0.068,  0.068) * sc, 0.002, 0.998)) * 0.78;
        field += texture2D(colortex4, clamp(texcoord + vec2(-0.068,  0.068) * sc, 0.002, 0.998)) * 0.78;
        field += texture2D(colortex4, clamp(texcoord + vec2( 0.068, -0.068) * sc, 0.002, 0.998)) * 0.78;
        field += texture2D(colortex4, clamp(texcoord + vec2(-0.068, -0.068) * sc, 0.002, 0.998)) * 0.78;

        // Ring 2 (4 cardinals, radius 0.185 UV)
        field += texture2D(colortex4, clamp(texcoord + vec2( 0.185,  0.000) * sc, 0.002, 0.998)) * 0.30;
        field += texture2D(colortex4, clamp(texcoord + vec2(-0.185,  0.000) * sc, 0.002, 0.998)) * 0.30;
        field += texture2D(colortex4, clamp(texcoord + vec2( 0.000,  0.185) * sc, 0.002, 0.998)) * 0.30;
        field += texture2D(colortex4, clamp(texcoord + vec2( 0.000, -0.185) * sc, 0.002, 0.998)) * 0.30;

#if COLORED_LIGHT_QUALITY >= 2
        // Ring 3 (HIGH/ULTRA: 4 wide diagonals, radius ~0.304 UV for huge room-spanning pools)
        field += texture2D(colortex4, clamp(texcoord + vec2( 0.215,  0.215) * sc, 0.002, 0.998)) * 0.12;
        field += texture2D(colortex4, clamp(texcoord + vec2(-0.215,  0.215) * sc, 0.002, 0.998)) * 0.12;
        field += texture2D(colortex4, clamp(texcoord + vec2( 0.215, -0.215) * sc, 0.002, 0.998)) * 0.12;
        field += texture2D(colortex4, clamp(texcoord + vec2(-0.215, -0.215) * sc, 0.002, 0.998)) * 0.12;
#endif

        float diffusedWeight = field.a;
        if (diffusedWeight > 0.0003) {
            vec3 targetCol = field.rgb / diffusedWeight;
            vec3 warmRef = calcDefaultBlockLightColor(blockLight);
            vec3 tintRatio = clamp(targetCol / max(warmRef, vec3(0.05)), vec3(0.18), vec3(2.35));

            float fieldConfidence = smoothstep(0.0003, 0.0065, diffusedWeight);
            float blPresence = smoothstep(0.04, 0.22, blockLight);

            // Estimate placed-blocklight dominance vs sky illumination so sunlit daytime blocks stay natural
            float nightFactor = calcNightFactor(sunAngle);
            float blockEnergy = calcBlockLightCurve(blockLight);
            float skyEnergy = pow(skyLightTex, 1.62) * mix(1.15, 0.14, nightFactor) * (1.0 - rainStrength * 0.55);

            // Protect conflicting handheld light color (e.g. holding a warm torch beside a placed soul lantern)
            float handProtectEnergy = 0.0;
            if (hasHeldLight) {
                int bestLvl = (heldBlockLightValue >= heldBlockLightValue2) ? heldBlockLightValue : heldBlockLightValue2;
                int bestId = (heldBlockLightValue >= heldBlockLightValue2) ? heldItemId : heldItemId2;
                vec3 heldCol = getHeldApproxColor(bestId);
                float colorMismatch = clamp(length(heldCol - targetCol) * 0.95, 0.0, 1.0);
                if (colorMismatch > 0.12) {
                    vec3 ndcPos = vec3(texcoord, depth0) * 2.0 - 1.0;
                    vec4 vPos4 = gbufferProjectionInverse * vec4(ndcPos, 1.0);
                    float dist = length(vPos4.xyz / vPos4.w);
                    float maxR = 3.5 + float(bestLvl) * 1.15;
                    float nd = clamp(dist / maxR, 0.0, 1.0);
                    float fade = 1.0 - nd * nd;
                    float hAtten = (fade * fade) / (1.0 + 0.14 * dist * dist);
                    handProtectEnergy = hAtten * colorMismatch * 1.45;
                }
            }

            float blockShare = blockEnergy / max(blockEnergy + skyEnergy + handProtectEnergy + 0.015, 0.0001);
            float reTintWeight = clamp(blockShare * fieldConfidence * blPresence, 0.0, 1.0);
            if (isWater) {
                reTintWeight *= 0.60;
            } else if (isHand) {
                reTintWeight *= 0.72;
            }

            color *= mix(vec3(1.0), tintRatio, reTintWeight);
        }
    }
#endif

    gl_FragData[0] = vec4(max(color, vec3(0.0)), 1.0);
}
