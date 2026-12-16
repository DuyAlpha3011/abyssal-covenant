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
    float newMoon = calcNewMoonFactor(moonPhase, nightFactor);
    float fullMoon = calcFullMoonFactor(moonPhase, nightFactor);
    vec3 phaseTint = calcMoonPhaseTint(moonPhase);

    vec3 lin = srgbToLinear(color.rgb);
    lin = adjustSaturation(lin, 0.72) * mix(0.88, 0.35, nightFactor);
    // Warm sunlit rim at sunrise/sunset
    lin = mix(lin, lin * vec3(1.38, 0.72, 0.44), dawnDusk * (1.0 - nightFactor * 0.65) * 0.65);
    // 8 Moon Phase cloud tinting
    lin *= mix(vec3(1.0), phaseTint, nightFactor * 0.85);
    lin *= mix(1.0, 1.32, fullMoon);
    lin = mix(lin, lin * vec3(0.38, 0.54, 0.82), newMoon * 0.82);
    lin = mix(lin, lin * vec3(1.65, 0.28, 0.24), overheatMoon * 0.75);

    gl_FragData[0] = vec4(max(lin, vec3(0.0)), color.a);
}
