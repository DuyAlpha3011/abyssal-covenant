#version 120

uniform sampler2D texture;

varying vec2 texcoord;

/* DRAWBUFFERS:0 */
void main() {
    if (texture2D(texture, texcoord).a < 0.1) {
        discard;
    }
    gl_FragData[0] = vec4(1.0);
}
