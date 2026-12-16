#version 120

attribute vec4 mc_Entity;

varying vec2 texcoord;
varying vec2 lmcoord;
varying vec4 glcolor;
varying vec3 viewPos;
varying vec3 viewNormal;
varying float isWater;
varying float isIce;

void main() {
    vec4 vPos = gl_ModelViewMatrix * gl_Vertex;
    viewPos = vPos.xyz;
    gl_Position = gl_ProjectionMatrix * vPos;

    texcoord = (gl_TextureMatrix[0] * gl_MultiTexCoord0).xy;
    lmcoord  = (gl_TextureMatrix[1] * gl_MultiTexCoord1).xy;
    glcolor  = gl_Color;
    viewNormal = normalize(gl_NormalMatrix * gl_Normal);
    isWater  = (abs(mc_Entity.x - 10008.0) < 0.5) ? 1.0 : 0.0;
    isIce    = (abs(mc_Entity.x - 10032.0) < 0.5) ? 1.0 : 0.0;
}
