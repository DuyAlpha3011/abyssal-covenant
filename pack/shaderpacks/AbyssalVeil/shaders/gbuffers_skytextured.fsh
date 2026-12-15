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
    float bloodMoon = calcBloodMoonFactor(moonPhase, nightFactor, skyLight, skyColor, fogColor);

    if (bloodMoon > 0.01) {
        vec3 bloodTint = vec3(1.25, 0.22, 0.18);
        color.rgb = mix(color.rgb, color.rgb * bloodTint, bloodMoon * 0.90);
    }

    gl_FragData[0] = color;
}
