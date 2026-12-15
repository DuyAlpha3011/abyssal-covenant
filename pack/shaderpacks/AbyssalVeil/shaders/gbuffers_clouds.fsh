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
    float newMoon = calcNewMoonFactor(moonPhase, nightFactor);
    float fullMoon = calcFullMoonFactor(moonPhase, nightFactor);

    color.rgb = adjustSaturation(color.rgb, 0.65) * mix(0.82, 0.68, nightFactor);
    color.rgb *= mix(1.0, 1.12, fullMoon);
    color.rgb = mix(color.rgb, color.rgb * vec3(0.55, 0.68, 0.86), newMoon * 0.75);
    color.rgb = mix(color.rgb, color.rgb * vec3(1.35, 0.38, 0.34), overheatMoon * 0.72);

    gl_FragData[0] = color;
}
