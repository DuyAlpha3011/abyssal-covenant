#version 120

#include "/lib/settings.glsl"
#include "/lib/atmosphere.glsl"

uniform sampler2D colortex0;
uniform sampler2D colortex2;
uniform sampler2D colortex4;
uniform sampler2D depthtex0;
uniform float viewWidth;
uniform float viewHeight;

varying vec2 texcoord;

#ifdef ENABLE_BLOOM
vec3 extractBloom(vec2 uv) {
    // Clamp extreme fireflies so single bright pixels never explode into blocks
    vec3 safeHdr = min(texture2D(colortex0, uv).rgb, vec3(5.5));
    float lum = getLuminance(safeHdr);

    float depth = texture2D(depthtex0, uv).r;
    float matTag = texture2D(colortex2, uv).b;
    bool isSky = (depth >= 0.9999);
    // Genuine bloom sources: emissive blocks (lanterns, torches, fire, soul flame, sculk, amethyst), sky (moon/sun), or water glints
    bool isBloomSource = (isSky || (matTag > 0.45 && matTag < 0.75) || matTag > 0.90);

    // High HDR threshold: normal diffuse lit wood/stone/floors NEVER bloom; only real light sources softly glow
    float threshold = isBloomSource ? 1.45 : 2.20;
    float knee = isBloomSource ? 0.24 : 0.15;
    float soft = clamp(lum - threshold + knee, 0.0, 2.0 * knee);
    soft = (soft * soft) / (4.0 * knee + 0.0001);
    float contrib = max(lum - threshold, soft) / max(lum, 0.0001);

    vec3 bloom = safeHdr * clamp(contrib, 0.0, 1.25);
    // Keep bloom halo soft and atmospheric instead of oversaturated neon orange
    return adjustSaturation(bloom, 0.82);
}
#endif

/* DRAWBUFFERS:34 */
void main() {
    // 1. Selective HDR Bloom horizontal Gaussian pass -> colortex3
    vec3 bloomOut = vec3(0.0);
#ifdef ENABLE_BLOOM
    float dx = 1.0 / max(viewWidth, 1.0);
    bloomOut = extractBloom(texcoord) * 0.28;
    bloomOut += extractBloom(clamp(texcoord + vec2( dx * 2.0, 0.0), 0.0, 1.0)) * 0.24;
    bloomOut += extractBloom(clamp(texcoord - vec2( dx * 2.0, 0.0), 0.0, 1.0)) * 0.24;
    bloomOut += extractBloom(clamp(texcoord + vec2( dx * 4.5, 0.0), 0.0, 1.0)) * 0.12;
    bloomOut += extractBloom(clamp(texcoord - vec2( dx * 4.5, 0.0), 0.0, 1.0)) * 0.12;
#endif

    // 2. Wide-radius Horizontal Colored Light Field Diffusion -> colortex4 (resolution-independent)
    vec4 lightField = vec4(0.0);
#ifdef COLORED_BLOCK_LIGHT
    float aspectInv = max(viewHeight, 1.0) / max(viewWidth, 1.0);
#if COLORED_LIGHT_QUALITY >= 1
    vec4 s = texture2D(colortex4, texcoord) * 1.00;
    s += (texture2D(colortex4, clamp(texcoord + vec2( 0.008 * aspectInv, 0.0), 0.0, 1.0)) +
          texture2D(colortex4, clamp(texcoord - vec2( 0.008 * aspectInv, 0.0), 0.0, 1.0))) * 0.88;
    s += (texture2D(colortex4, clamp(texcoord + vec2( 0.019 * aspectInv, 0.0), 0.0, 1.0)) +
          texture2D(colortex4, clamp(texcoord - vec2( 0.019 * aspectInv, 0.0), 0.0, 1.0))) * 0.70;
    s += (texture2D(colortex4, clamp(texcoord + vec2( 0.036 * aspectInv, 0.0), 0.0, 1.0)) +
          texture2D(colortex4, clamp(texcoord - vec2( 0.036 * aspectInv, 0.0), 0.0, 1.0))) * 0.50;
    s += (texture2D(colortex4, clamp(texcoord + vec2( 0.060 * aspectInv, 0.0), 0.0, 1.0)) +
          texture2D(colortex4, clamp(texcoord - vec2( 0.060 * aspectInv, 0.0), 0.0, 1.0))) * 0.32;
    s += (texture2D(colortex4, clamp(texcoord + vec2( 0.092 * aspectInv, 0.0), 0.0, 1.0)) +
          texture2D(colortex4, clamp(texcoord - vec2( 0.092 * aspectInv, 0.0), 0.0, 1.0))) * 0.18;
    lightField = max(s * (1.0 / 6.16), vec4(0.0));
#else
    // POTATO: fast 7-tap horizontal diffusion
    vec4 s = texture2D(colortex4, texcoord) * 1.00;
    s += (texture2D(colortex4, clamp(texcoord + vec2( 0.012 * aspectInv, 0.0), 0.0, 1.0)) +
          texture2D(colortex4, clamp(texcoord - vec2( 0.012 * aspectInv, 0.0), 0.0, 1.0))) * 0.80;
    s += (texture2D(colortex4, clamp(texcoord + vec2( 0.034 * aspectInv, 0.0), 0.0, 1.0)) +
          texture2D(colortex4, clamp(texcoord - vec2( 0.034 * aspectInv, 0.0), 0.0, 1.0))) * 0.52;
    s += (texture2D(colortex4, clamp(texcoord + vec2( 0.072 * aspectInv, 0.0), 0.0, 1.0)) +
          texture2D(colortex4, clamp(texcoord - vec2( 0.072 * aspectInv, 0.0), 0.0, 1.0))) * 0.24;
    lightField = max(s * (1.0 / 4.12), vec4(0.0));
#endif
#endif

    gl_FragData[0] = vec4(max(bloomOut, vec3(0.0)), 1.0);
    gl_FragData[1] = lightField;
}
