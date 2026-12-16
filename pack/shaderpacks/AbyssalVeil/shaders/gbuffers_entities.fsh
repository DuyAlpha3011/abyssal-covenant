#version 120

#include "/lib/settings.glsl"
#include "/lib/atmosphere.glsl"
#include "/lib/lighting.glsl"

uniform sampler2D texture;
uniform vec4 entityColor;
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

/* DRAWBUFFERS:012 */
void main() {
    vec4 color = texture2D(texture, texcoord) * glcolor;
    if (color.a < alphaTestRef) {
        discard;
    }

    vec3 albedo = srgbToLinear(color.rgb);
    vec3 norm = normalize(viewNormal);
    vec3 lightDir = normalize(shadowLightPosition);
    vec3 upDir = normalize(upPosition);
    vec2 lmNorm = normalizeLightmap(lmcoord);
    float skyExposure = calcSkyLightFactor(eyeBrightnessSmooth);

    vec3 handDiff;
    vec3 handSpec;
    calcHandheldLight(
        heldBlockLightValue, heldBlockLightValue2, heldItemId, heldItemId2,
        viewPos, norm, frameTimeCounter, 0.25,
        handDiff, handSpec
    );

    vec3 worldSpec;
    vec3 worldLight = calcWorldLighting(
        viewPos, norm, upDir, lightDir, lmNorm,
        sunAngle, rainStrength, wetness, moonPhase,
        skyExposure, skyColor, fogColor, nightVision,
        0.0, frameTimeCounter, handDiff, worldSpec
    );

    float handSpecScale = 1.0 - smoothstep(0.35, 0.95, lmNorm.x) * 0.55;
    vec3 lit = albedo * worldLight + worldSpec + handSpec * handSpecScale;
    // Apply Minecraft damage/TNT flash cleanly in linear space
    vec3 flashCol = srgbToLinear(entityColor.rgb) * 1.4;
    lit = mix(lit, flashCol, clamp(entityColor.a, 0.0, 1.0));

    float opaqueMask = step(0.5, color.a);
    gl_FragData[0] = vec4(max(lit, vec3(0.0)), color.a);
    gl_FragData[1] = vec4(norm * 0.5 + 0.5, opaqueMask);
    gl_FragData[2] = vec4(lmNorm.x, lmNorm.y, 0.0, opaqueMask);
}
