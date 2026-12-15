#version 120

#include "/lib/settings.glsl"
#include "/lib/atmosphere.glsl"

uniform sampler2D texture;
uniform float sunAngle;
uniform int moonPhase;
uniform ivec2 eyeBrightnessSmooth;
uniform vec3 skyColor;
uniform vec3 fogColor;
uniform float alphaTestRef;

varying vec2 texcoord;
varying vec4 glcolor;

/* DRAWBUFFERS:0 */
void main() {
    vec4 color = texture2D(texture, texcoord) * glcolor;
    if (color.a < alphaTestRef) {
        discard;
    }

    float nightFactor = calcNightFactor(sunAngle);
    float skyLight = calcSkyLightFactor(eyeBrightnessSmooth);
    float overheatMoon = calcOverheatMoonFactor(moonPhase, nightFactor, skyLight, skyColor, fogColor);
    float fullMoon = calcFullMoonFactor(moonPhase, nightFactor);

    // Aureth Full Moon (phase 0): crisp clean pale ivory-silver sheen (no red, preserves subtle gear teeth)
    if (fullMoon > 0.01 && overheatMoon <= 0.01) {
        color.rgb = mix(color.rgb, clamp(color.rgb * vec3(1.06, 1.04, 0.99), 0.0, 1.0), fullMoon * 0.55);
    }

    // Overheat Red Moon (Heat >= 50%, never on New Moon): heated gear crimson tint
    if (overheatMoon > 0.01) {
        vec3 overheatTint = vec3(1.25, 0.28, 0.22);
        color.rgb = mix(color.rgb, color.rgb * overheatTint, overheatMoon * 0.82);
    }

    gl_FragData[0] = color;
}
