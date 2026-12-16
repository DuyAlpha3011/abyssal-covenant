#version 120

#include "/lib/atmosphere.glsl"

uniform sampler2D texture;
uniform sampler2D lightmap;
uniform float alphaTestRef;

varying vec2 texcoord;
varying vec2 lmcoord;
varying vec4 glcolor;

/* DRAWBUFFERS:0 */
void main() {
    vec4 color = texture2D(texture, texcoord) * glcolor;
    if (color.a < alphaTestRef) {
        discard;
    }
    vec3 albedo = srgbToLinear(color.rgb);
    vec3 lmCol = srgbToLinear(texture2D(lightmap, lmcoord).rgb);
    gl_FragData[0] = vec4(albedo * lmCol * vec3(0.75, 0.88, 1.08), color.a * 0.72);
}
