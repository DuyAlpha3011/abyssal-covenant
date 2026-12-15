#version 120

uniform sampler2D texture;
uniform sampler2D lightmap;
uniform vec4 entityColor;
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
    color.rgb *= texture2D(lightmap, lmcoord).rgb;
    color.rgb = mix(color.rgb, entityColor.rgb, entityColor.a);
    gl_FragData[0] = color;
}
