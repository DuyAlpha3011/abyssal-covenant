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
    float dawnDusk = calcDawnDuskFactor(sunAngle);
    float skyLight = calcSkyLightFactor(eyeBrightnessSmooth);
    float overheatMoon = calcOverheatMoonFactor(moonPhase, nightFactor, skyLight, skyColor, fogColor);
    float fullMoon = calcFullMoonFactor(moonPhase, nightFactor);
    vec3 phaseTint = calcMoonPhaseTint(moonPhase);

    // Convert sun/moon texture to Linear HDR so bloom gives a crisp celestial halo without washing out details
    vec3 lin = srgbToLinear(color.rgb);

    // Daytime Sun HDR glow
    vec3 daySun = lin * mix(vec3(2.4, 2.15, 1.75), vec3(2.8, 1.45, 0.72), dawnDusk * 0.75);
    // Nighttime Moon HDR glow (cleanly above 1.45 bloom threshold while preserving gear-tooth detail)
    vec3 nightMoon = lin * phaseTint * 1.85;

    // Aureth Full Moon (phase 0): crisp clean pale ivory-silver sheen (zero red, gear teeth intact)
    if (fullMoon > 0.01 && overheatMoon <= 0.01) {
        nightMoon = mix(nightMoon, lin * vec3(2.12, 2.06, 1.92), fullMoon * 0.75);
    }

    // Overheat Red Moon (Heat >= 50%, never on normal Full Moon or New Moon): heated gear crimson glow
    if (overheatMoon > 0.01) {
        nightMoon = mix(nightMoon, lin * vec3(2.40, 0.24, 0.16), overheatMoon * 0.85);
    }

    color.rgb = mix(daySun, nightMoon, nightFactor);
    gl_FragData[0] = vec4(max(color.rgb, vec3(0.0)), color.a);
}
