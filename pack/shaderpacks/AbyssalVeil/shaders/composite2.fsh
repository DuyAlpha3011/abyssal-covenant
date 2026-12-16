#version 120

#include "/lib/settings.glsl"

uniform sampler2D colortex3;
uniform sampler2D colortex4;
uniform float viewHeight;

varying vec2 texcoord;

/* DRAWBUFFERS:34 */
void main() {
    // 1. Fast 5-tap bilinear vertical Gaussian blur completing the separable HDR bloom pass -> colortex3
    vec3 bloomOut = vec3(0.0);
#ifdef ENABLE_BLOOM
    float dy = 1.0 / max(viewHeight, 1.0);
    bloomOut = texture2D(colortex3, texcoord).rgb * 0.28;
    bloomOut += texture2D(colortex3, clamp(texcoord + vec2(0.0,  dy * 2.0), 0.0, 1.0)).rgb * 0.24;
    bloomOut += texture2D(colortex3, clamp(texcoord - vec2(0.0,  dy * 2.0), 0.0, 1.0)).rgb * 0.24;
    bloomOut += texture2D(colortex3, clamp(texcoord + vec2(0.0,  dy * 4.5), 0.0, 1.0)).rgb * 0.12;
    bloomOut += texture2D(colortex3, clamp(texcoord - vec2(0.0,  dy * 4.5), 0.0, 1.0)).rgb * 0.12;
#endif

    // 2. Wide-radius Vertical Colored Light Field Diffusion -> colortex4
    vec4 lightField = vec4(0.0);
#ifdef COLORED_BLOCK_LIGHT
#if COLORED_LIGHT_QUALITY >= 1
    vec4 s = texture2D(colortex4, texcoord) * 1.00;
    s += (texture2D(colortex4, clamp(texcoord + vec2(0.0, 0.008), 0.0, 1.0)) +
          texture2D(colortex4, clamp(texcoord - vec2(0.0, 0.008), 0.0, 1.0))) * 0.88;
    s += (texture2D(colortex4, clamp(texcoord + vec2(0.0, 0.019), 0.0, 1.0)) +
          texture2D(colortex4, clamp(texcoord - vec2(0.0, 0.019), 0.0, 1.0))) * 0.70;
    s += (texture2D(colortex4, clamp(texcoord + vec2(0.0, 0.036), 0.0, 1.0)) +
          texture2D(colortex4, clamp(texcoord - vec2(0.0, 0.036), 0.0, 1.0))) * 0.50;
    s += (texture2D(colortex4, clamp(texcoord + vec2(0.0, 0.060), 0.0, 1.0)) +
          texture2D(colortex4, clamp(texcoord - vec2(0.0, 0.060), 0.0, 1.0))) * 0.32;
    s += (texture2D(colortex4, clamp(texcoord + vec2(0.0, 0.092), 0.0, 1.0)) +
          texture2D(colortex4, clamp(texcoord - vec2(0.0, 0.092), 0.0, 1.0))) * 0.18;
    lightField = max(s * (1.0 / 6.16), vec4(0.0));
#else
    // POTATO: fast 7-tap vertical diffusion
    vec4 s = texture2D(colortex4, texcoord) * 1.00;
    s += (texture2D(colortex4, clamp(texcoord + vec2(0.0, 0.012), 0.0, 1.0)) +
          texture2D(colortex4, clamp(texcoord - vec2(0.0, 0.012), 0.0, 1.0))) * 0.80;
    s += (texture2D(colortex4, clamp(texcoord + vec2(0.0, 0.034), 0.0, 1.0)) +
          texture2D(colortex4, clamp(texcoord - vec2(0.0, 0.034), 0.0, 1.0))) * 0.52;
    s += (texture2D(colortex4, clamp(texcoord + vec2(0.0, 0.072), 0.0, 1.0)) +
          texture2D(colortex4, clamp(texcoord - vec2(0.0, 0.072), 0.0, 1.0))) * 0.24;
    lightField = max(s * (1.0 / 4.12), vec4(0.0));
#endif
#endif

    gl_FragData[0] = vec4(max(bloomOut, vec3(0.0)), 1.0);
    gl_FragData[1] = lightField;
}
