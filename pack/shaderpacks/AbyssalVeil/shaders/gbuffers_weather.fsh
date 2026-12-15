#version 120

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
    color.rgb *= texture2D(lightmap, lmcoord).rgb * vec3(0.85, 0.92, 1.0);
    gl_FragData[0] = color;
}
