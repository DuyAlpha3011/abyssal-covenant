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
    float dawnDusk = calcDawnDuskFactor(sunAngle);
    float skyLight = calcSkyLightFactor(eyeBrightnessSmooth);
    float overheatMoon = calcOverheatMoonFactor(moonPhase, nightFactor, skyLight, skyColor, fogColor);
    float newMoon = calcNewMoonFactor(moonPhase, nightFactor);
    float fullMoon = calcFullMoonFactor(moonPhase, nightFactor);
    vec3 phaseTint = calcMoonPhaseTint(moonPhase);

    float lum = getLuminance(color.rgb);
    float starLo = mix(0.28, 0.14, newMoon);
    float starHi = mix(0.55, 0.34, newMoon);
    float isStar = smoothstep(starLo, starHi, lum) * nightFactor;

    // Linearize sky for HDR pipeline
    vec3 skyLin = srgbToLinear(color.rgb);

    // Rich daytime sky + subtle golden-amber dusk + 8-Moon-Phase nocturnal grading
    vec3 skyTinted = adjustSaturation(skyLin, mix(1.05, 0.72, nightFactor));
    skyTinted *= mix(vec3(0.96, 1.00, 1.06), vec3(0.75, 0.85, 1.05) * phaseTint, nightFactor);
    skyTinted += vec3(0.22, 0.08, 0.03) * (dawnDusk * (1.0 - nightFactor * 0.65) * 0.45);

    // Aureth Full Moon (phase 0): clean, bright false ivory-silver night sky (zero red)
    skyTinted = mix(skyTinted, skyTinted * vec3(1.22, 1.24, 1.30) + vec3(0.012, 0.015, 0.024), fullMoon * 0.65);
    // Player New Moon (phase 4): darker, colder deep blue-black stillness
    skyTinted = mix(skyTinted, skyTinted * vec3(0.32, 0.48, 0.82) + vec3(0.001, 0.004, 0.012), newMoon * 0.88);
    // Overheat Red Moon (Heat >= 50%, never on normal Full Moon or New Moon)
    skyTinted = mix(skyTinted, skyTinted * vec3(1.75, 0.28, 0.22) + vec3(0.048, 0.005, 0.006), overheatMoon * 0.70);

    // Crisp HDR starlight (extra bright & sharp on New Moon)
    vec3 starColor = srgbToLinear(color.rgb) * mix(vec3(1.45, 1.55, 1.85), vec3(2.25, 2.50, 3.10), newMoon);
    color.rgb = mix(skyTinted, starColor, isStar * mix(0.88, 1.0, newMoon));

    gl_FragData[0] = vec4(max(color.rgb, vec3(0.0)), color.a);
}
