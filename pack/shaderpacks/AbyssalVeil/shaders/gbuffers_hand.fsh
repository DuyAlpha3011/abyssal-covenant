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

    // Warm/soul self-illumination bounce on the held item & arm when carrying a light source
    vec3 selfBounce = vec3(0.0);
    vec3 flameGlow = vec3(0.0);
#ifdef DYNAMIC_HANDLIGHT
    int bestLight = (heldBlockLightValue >= heldBlockLightValue2) ? heldBlockLightValue : heldBlockLightValue2;
    if (bestLight > 0) {
        float lvl = clamp(float(bestLight) / 15.0, 0.0, 1.0);
        int activeId = (heldBlockLightValue >= heldBlockLightValue2) ? heldItemId : heldItemId2;
        float flick = calcFlameFlicker(frameTimeCounter, 2.3);
        vec3 bounceCol = (activeId == 10050)
            ? vec3(0.22, 0.88, 1.00)
            : ((activeId == 10051)
                ? vec3(1.00, 0.28, 0.20)
                : ((activeId == 10053) ? vec3(0.72, 0.45, 1.00) : vec3(1.00, 0.78, 0.50)));
        selfBounce = bounceCol * (lvl * 0.65 * flick * clamp(HANDLIGHT_STRENGTH, 0.25, 2.0));
        // Only the hottest flame pixels on the held torch/lantern gently glow
        float texLum = getLuminance(albedo);
        float flameBoost = smoothstep(0.48, 0.90, texLum) * lvl * 1.35;
        flameGlow = albedo * bounceCol * flameBoost;
    }
#endif

    vec3 worldSpec;
    vec3 worldLight = calcWorldLighting(
        viewPos, norm, upDir, lightDir, lmNorm,
        sunAngle, rainStrength, wetness, moonPhase,
        skyExposure, skyColor, fogColor, nightVision,
        0.0, frameTimeCounter, selfBounce, worldSpec
    );

    vec3 lit = albedo * worldLight + flameGlow + worldSpec;

    gl_FragData[0] = vec4(max(lit, vec3(0.0)), color.a);
    gl_FragData[1] = vec4(norm * 0.5 + 0.5, 1.0);
    // Tag hand pixels with b = 0.15 so composite.fsh skips world shadow projection on the held item
    gl_FragData[2] = vec4(lmNorm.x, lmNorm.y, 0.15, 1.0);
}
