#version 120

#include "/lib/settings.glsl"
#include "/lib/atmosphere.glsl"
#include "/lib/lighting.glsl"

uniform sampler2D texture;
uniform sampler2D lightmap;
uniform float alphaTestRef;
uniform float frameTimeCounter;
uniform int heldBlockLightValue;
uniform int heldBlockLightValue2;
uniform int heldItemId;
uniform int heldItemId2;

varying vec2 texcoord;
varying vec2 lmcoord;
varying vec4 glcolor;
varying vec3 viewPos;

/* DRAWBUFFERS:0 */
void main() {
    vec4 color = texture2D(texture, texcoord) * glcolor;
    if (color.a < alphaTestRef) {
        discard;
    }

    vec3 albedo = srgbToLinear(color.rgb);
    vec3 lmCol = srgbToLinear(texture2D(lightmap, lmcoord).rgb);
    vec2 lmNorm = normalizeLightmap(lmcoord);

    // Natural warm candlelight & handheld dynamic light on particles without stacking blowout
    vec3 blockGlow = calcBlockLighting(lmNorm.x, frameTimeCounter, viewPos.x) * 0.35;
    vec3 handDiff;
    vec3 handSpec;
    calcHandheldLight(
        heldBlockLightValue, heldBlockLightValue2, heldItemId, heldItemId2,
        viewPos, normalize(-viewPos), frameTimeCounter, 0.0,
        handDiff, handSpec
    );

    vec3 artificial = combineArtificialLight(blockGlow, handDiff);
    vec3 lit = albedo * (lmCol * 0.75 + artificial);
    // Bright flame/ember particles stay gently luminous for bloom
    float brightMask = smoothstep(0.68, 0.96, getLuminance(color.rgb)) * lmNorm.x;
    lit += albedo * (brightMask * 1.65);

    gl_FragData[0] = vec4(max(lit, vec3(0.0)), color.a);
}
