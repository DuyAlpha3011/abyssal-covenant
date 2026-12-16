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
varying float isWater;
varying float isIce;

/* DRAWBUFFERS:012 */
void main() {
    vec4 color = texture2D(texture, texcoord) * glcolor;
    if (color.a < alphaTestRef) {
        discard;
    }

    vec3 norm = normalize(viewNormal);
    vec2 lmNorm = normalizeLightmap(lmcoord);

    if (isWater > 0.5) {
        // Leave underwater riverbed/entities crisp in colortex0 (tiny non-zero alpha prevents zero-alpha culling).
        // Encode water surface normal in colortex1 and water flag (b = 1.0) + lightmap in colortex2 for composite SSR & caustics.
        gl_FragData[0] = vec4(0.0, 0.0, 0.0, 0.004);
        gl_FragData[1] = vec4(norm * 0.5 + 0.5, 1.0);
        gl_FragData[2] = vec4(lmNorm.x, lmNorm.y, 1.0, 1.0);
        return;
    }

    // Stained glass, ice, slime, portals: realistic translucent shading + glossy Fresnel specular + stained-glass glow
    vec3 albedo = srgbToLinear(color.rgb);
    vec3 lightDir = normalize(shadowLightPosition);
    vec3 upDir = normalize(upPosition);
    float skyExposure = calcSkyLightFactor(eyeBrightnessSmooth);

    vec3 handDiff;
    vec3 handSpec;
    calcHandheldLight(
        heldBlockLightValue, heldBlockLightValue2, heldItemId, heldItemId2,
        viewPos, norm, frameTimeCounter, 0.85,
        handDiff, handSpec
    );

    vec3 worldSpec;
    vec3 worldLight = calcWorldLighting(
        viewPos, norm, upDir, lightDir, lmNorm,
        sunAngle, rainStrength, wetness, moonPhase,
        skyExposure, skyColor, fogColor, nightVision,
        0.0, frameTimeCounter, handDiff, worldSpec
    );

    vec3 viewDir = normalize(viewPos);
    float ndotv = clamp(dot(norm, -viewDir), 0.0, 1.0);
    float glassFresnel = 0.05 + 0.70 * pow(1.0 - ndotv, 4.0);

    // Subtle luminous transmission on colored stained glass (e.g. Chapel windows catching sunlight/moonlight/lanterns)
    float chroma = max(albedo.r, max(albedo.g, albedo.b)) - min(albedo.r, min(albedo.g, albedo.b));
    vec3 stainedGlow = albedo * (chroma * 0.55 * (lmNorm.y * 0.70 + lmNorm.x * 0.95));

    vec3 lit = albedo * worldLight + stainedGlow + (worldSpec * 2.0 + handSpec * 1.4);
    float outAlpha = clamp(color.a + glassFresnel * (isIce > 0.5 ? 0.30 : 0.22), 0.0, 0.96);

    gl_FragData[0] = vec4(max(lit, vec3(0.0)), outAlpha);
    // Alpha 0.0 on buffers 1 & 2 leaves underlying opaque normals/materials intact under blending
    gl_FragData[1] = vec4(0.0, 0.0, 0.0, 0.0);
    gl_FragData[2] = vec4(0.0, 0.0, 0.0, 0.0);
}
