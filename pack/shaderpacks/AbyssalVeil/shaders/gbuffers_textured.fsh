#version 120

#include "/lib/atmosphere.glsl"

uniform sampler2D texture;
uniform float alphaTestRef;

varying vec2 texcoord;
varying vec4 glcolor;

/* DRAWBUFFERS:0 */
void main() {
    vec4 color = texture2D(texture, texcoord) * glcolor;
    if (color.a < alphaTestRef) {
        discard;
    }
    gl_FragData[0] = vec4(srgbToLinear(color.rgb), color.a);
}
