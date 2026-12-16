#version 120

#include "/lib/atmosphere.glsl"

attribute vec4 mc_Entity;

varying vec2 texcoord;

void main() {
    texcoord = (gl_TextureMatrix[0] * gl_MultiTexCoord0).xy;

    // Exclude water from casting opaque shadows so sunlight/moonlight reaches the riverbed for caustics
    if (abs(mc_Entity.x - 10008.0) < 0.5) {
        gl_Position = vec4(10.0, 10.0, 10.0, 1.0);
        return;
    }

    vec4 clipPos = ftransform();
    clipPos.xy = distortShadowCoord(clipPos.xy);
    // Compress Z slightly to avoid shadow near/far clipping
    clipPos.z *= 0.25;
    gl_Position = clipPos;
}
