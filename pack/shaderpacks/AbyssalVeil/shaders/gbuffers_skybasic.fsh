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
    float bloodMoon = calcBloodMoonFactor(moonPhase, nightFactor, skyLight, skyColor, fogColor);

    float lum = getLuminance(color.rgb);
    float isStar = smoothstep(0.28, 0.55, lum) * nightFactor;

    // Subtle cold gloom by day/night, crimson undertone on full/blood moon (preserve bright stars)
    vec3 skyTinted = adjustSaturation(color.rgb, mix(0.86, 0.65, nightFactor));
    skyTinted = mix(skyTinted, skyTinted * vec3(1.55, 0.42, 0.36) + vec3(0.055, 0.006, 0.008), bloodMoon * 0.65);
    color.rgb = mix(skyTinted, color.rgb, isStar * 0.85);

    gl_FragData[0] = color;
}
