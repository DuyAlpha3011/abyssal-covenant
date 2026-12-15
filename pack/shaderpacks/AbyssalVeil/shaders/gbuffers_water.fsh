#version 120

#include "/lib/settings.glsl"

uniform sampler2D texture;
uniform sampler2D lightmap;
uniform float alphaTestRef;

varying vec2 texcoord;
varying vec2 lmcoord;
varying vec4 glcolor;
varying float isWater;

/* DRAWBUFFERS:0 */
void main() {
    vec4 color = texture2D(texture, texcoord) * glcolor;
    if (color.a < alphaTestRef) {
        discard;
    }
    color.rgb *= texture2D(lightmap, lmcoord).rgb;

    if (isWater > 0.5) {
        float wd = clamp(WATER_DARKENING, 0.0, 1.5);
        vec3 abyssalWater = color.rgb * vec3(0.24, 0.38, 0.42);
        color.rgb = mix(color.rgb, abyssalWater, clamp(wd, 0.0, 1.0));
        if (wd > 1.0) {
            color.rgb *= mix(1.0, 0.72, wd - 1.0);
        }
        color.a = clamp(color.a + 0.14 * clamp(wd, 0.0, 1.0), 0.0, 0.92);
    }

    gl_FragData[0] = color;
}
