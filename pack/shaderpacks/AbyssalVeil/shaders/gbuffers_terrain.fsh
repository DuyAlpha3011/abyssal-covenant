#version 120

#include "/lib/settings.glsl"
#include "/lib/atmosphere.glsl"
#include "/lib/lighting.glsl"

uniform sampler2D texture;
uniform float alphaTestRef;
uniform float sunAngle;
uniform float rainStrength;
uniform float wetness;
uniform float frameTimeCounter;
uniform float nightVision;
uniform int moonPhase;
uniform int heldBlockLightValue;
uniform int heldBlockLightValue2;
uniform int heldItemId;
uniform int heldItemId2;
uniform ivec2 eyeBrightnessSmooth;
uniform vec3 shadowLightPosition;
uniform vec3 upPosition;
uniform vec3 skyColor;
uniform vec3 fogColor;

varying vec2 texcoord;
varying vec2 lmcoord;
varying vec4 glcolor;
varying vec3 viewPos;
varying vec3 viewNormal;
varying float blockId;

/* DRAWBUFFERS:0124 */
void main() {
    vec4 tex = texture2D(texture, texcoord);
    vec4 color = tex * glcolor;
    if (color.a < alphaTestRef) {
        discard;
    }

    float isFoliage = (abs(blockId - 10010.0) < 0.5) ? 1.0 : 0.0;
    float isWarmEmissive = (abs(blockId - 10020.0) < 0.5) ? 1.0 : 0.0;
    float isSoulEmissive = (abs(blockId - 10024.0) < 0.5) ? 1.0 : 0.0;
    float isAmethystEmissive = (abs(blockId - 10026.0) < 0.5) ? 1.0 : 0.0;
    float isRedEmissive = (abs(blockId - 10028.0) < 0.5) ? 1.0 : 0.0;

    // Linearize albedo + crisp contact AO deepening on non-foliage crevices
    vec3 albedo = srgbToLinear(color.rgb);
    if (isFoliage < 0.5) {
        float aoProxy = clamp(max(glcolor.r, max(glcolor.g, glcolor.b)), 0.35, 1.0);
        albedo *= mix(1.0, pow(aoProxy, 0.45), 0.72);
    }

    vec3 norm = normalize(viewNormal);
    vec3 lightDir = normalize(shadowLightPosition);
    vec3 upDir = normalize(upPosition);
    vec2 lmNorm = normalizeLightmap(lmcoord);
    float skyExposure = calcSkyLightFactor(eyeBrightnessSmooth);

    // Real-time handheld dynamic light (0 extra texture fetches)
    vec3 handDiff;
    vec3 handSpec;
    float surfSmooth = clamp(wetness * 0.65 * lmNorm.y + 0.08, 0.0, 0.75) * (1.0 - isFoliage);
    calcHandheldLight(
        heldBlockLightValue, heldBlockLightValue2, heldItemId, heldItemId2,
        viewPos, norm, frameTimeCounter, surfSmooth,
        handDiff, handSpec
    );

    vec3 worldSpec;
    vec3 worldLight = calcWorldLighting(
        viewPos, norm, upDir, lightDir, lmNorm,
        sunAngle, rainStrength, wetness, moonPhase,
        skyExposure, skyColor, fogColor, nightVision,
        isFoliage, frameTimeCounter, handDiff, worldSpec
    );

    // Damp handheld specular indoors where placed torches already light the room
    float handSpecScale = 1.0 - smoothstep(0.35, 0.95, lmNorm.x) * 0.55;
    vec3 lit = albedo * worldLight + worldSpec + handSpec * handSpecScale;

    // HDR Emissive radiance + True Emitted RGB Light Field written to colortex4 for colored placed-block lighting
    float matTag = isFoliage * 0.25;
    vec4 emitField = vec4(0.0);

    if (isWarmEmissive > 0.5) {
        float texLum = getLuminance(albedo);
        float glowMask = smoothstep(0.08, 0.45, texLum);
        float flicker = calcFlameFlicker(frameTimeCounter, viewPos.x + viewPos.z);
        vec3 warmGlow = max(albedo, vec3(0.52, 0.34, 0.16)) * vec3(2.55, 1.98, 1.24) * flicker;
        lit = mix(lit, warmGlow, glowMask * 0.88) + albedo * vec3(0.45, 0.32, 0.16) * 0.35;
        matTag = 0.50;
        float w = 0.45 + 0.55 * glowMask;
        emitField = vec4(vec3(1.00, 0.78, 0.50) * w, w);
    } else if (isSoulEmissive > 0.5) {
        float texLum = getLuminance(albedo);
        float blueDominance = clamp(albedo.b + albedo.g * 0.6 - albedo.r * 0.8, 0.0, 1.0);
        float glowMask = clamp(smoothstep(0.06, 0.35, texLum) * 0.6 + blueDominance * 1.4, 0.0, 1.0);
        float pulse = 0.92 + 0.08 * sin(frameTimeCounter * 3.2 + viewPos.x);
        vec3 soulGlow = max(albedo, vec3(0.04, 0.28, 0.42)) * vec3(0.55, 2.35, 3.10) * pulse;
        lit = mix(lit, soulGlow, glowMask * 0.85);
        matTag = 0.65;
        float w = 0.60 + 0.80 * glowMask;
        emitField = vec4(vec3(0.22, 0.88, 1.00) * w, w);
    } else if (isAmethystEmissive > 0.5) {
        float texLum = getLuminance(albedo);
        float violetDominance = clamp(albedo.b * 0.9 + albedo.r * 0.6 - albedo.g * 0.8, 0.0, 1.0);
        float glowMask = clamp(smoothstep(0.06, 0.38, texLum) * 0.55 + violetDominance * 1.35, 0.0, 1.0);
        float pulse = 0.93 + 0.07 * sin(frameTimeCounter * 2.6 + viewPos.z);
        vec3 voidGlow = max(albedo, vec3(0.24, 0.12, 0.42)) * vec3(1.75, 1.12, 2.65) * pulse;
        lit = mix(lit, voidGlow, glowMask * 0.82);
        matTag = 0.60;
        float w = 0.55 + 0.70 * glowMask;
        emitField = vec4(vec3(0.72, 0.45, 1.00) * w, w);
    } else if (isRedEmissive > 0.5) {
        float redMask = clamp(albedo.r - max(albedo.g, albedo.b) * 0.75, 0.0, 1.0);
        lit += vec3(2.20, 0.32, 0.18) * (redMask * 1.35 + 0.24);
        matTag = 0.55;
        float w = 0.55 + 0.65 * redMask;
        emitField = vec4(vec3(1.00, 0.28, 0.20) * w, w);
    }

    gl_FragData[0] = vec4(max(lit, vec3(0.0)), color.a);
    gl_FragData[1] = vec4(norm * 0.5 + 0.5, 1.0);
    gl_FragData[2] = vec4(lmNorm.x, lmNorm.y, matTag, 1.0);
    gl_FragData[3] = emitField;
}
