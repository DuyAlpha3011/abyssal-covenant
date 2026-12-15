#version 120

#include "/lib/settings.glsl"
#include "/lib/atmosphere.glsl"

uniform float sunAngle;
uniform int moonPhase;
uniform ivec2 eyeBrightnessSmooth;
uniform vec3 skyColor;
uniform vec3 fogColor;
uniform float alphaTestRef;

varying vec4 glcolor;

/* DRAWBUFFERS:0 */
void main() {
    vec4 color = glcolor;
    if (color.a < alphaTestRef) {
        discard;
    }

    float nightFactor = calcNightFactor(sunAngle);
    float skyLight = calcSkyLightFactor(eyeBrightnessSmooth);
    float overheatMoon = calcOverheatMoonFactor(moonPhase, nightFactor, skyLight, skyColor, fogColor);
    float newMoon = calcNewMoonFactor(moonPhase, nightFactor);
    float fullMoon = calcFullMoonFactor(moonPhase, nightFactor);

    float lum = getLuminance(color.rgb);
    float starLo = mix(0.28, 0.14, newMoon);
    float starHi = mix(0.55, 0.34, newMoon);
    float isStar = smoothstep(starLo, starHi, lum) * nightFactor;

    // Sky grading: Aureth Full Moon clean/bright, New Moon deep blue-black + crisp stars, Overheat crimson
    vec3 skyTinted = adjustSaturation(color.rgb, mix(0.86, 0.65, nightFactor));
    skyTinted = mix(skyTinted, skyTinted * vec3(1.12, 1.12, 1.16) + vec3(0.010, 0.012, 0.018), fullMoon * 0.55);
    skyTinted = mix(skyTinted, skyTinted * vec3(0.52, 0.66, 0.88) + vec3(0.002, 0.006, 0.016), newMoon * 0.85);
    skyTinted = mix(skyTinted, skyTinted * vec3(1.55, 0.42, 0.36) + vec3(0.055, 0.006, 0.008), overheatMoon * 0.65);

    vec3 starColor = clamp(color.rgb * mix(vec3(1.0), vec3(1.30, 1.38, 1.52), newMoon), 0.0, 1.0);
    color.rgb = mix(skyTinted, starColor, isStar * mix(0.85, 1.0, newMoon));

    gl_FragData[0] = color;
}
