// ink.js — an engraver's shading for round things: parallel lines that swell
// where the form turns from the light, a drawn edge, and a thin wash of tint.
// inside: the far wall of a globe seen through the front, shaded toward the rim.
import * as THREE from '../../lib/three.module.min.js';
const raw = c => new THREE.Color(c).convertLinearToSRGB();
export function engraved({ paper = '#efe3c8', ink = '#24170e', tint = paper, lines = 12, inside = false, wash = .55 } = {}) {
  return new THREE.ShaderMaterial({
    side: inside ? THREE.BackSide : THREE.FrontSide, transparent: inside, depthWrite: !inside,
    uniforms: { uPaper: { value: raw(paper) }, uInk: { value: raw(ink) }, uTint: { value: raw(tint) }, uN: { value: lines }, uWash: { value: wash } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); vV=normalize(-p.xyz); vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*p; }',
    fragmentShader: `uniform vec3 uPaper,uInk,uTint; uniform float uN,uWash; varying vec3 vN; varying vec3 vV;
      void main(){ vec3 n=normalize(vN); float f=abs(dot(n,normalize(vV))); float lit=dot(n,normalize(vec3(-.5,.6,.62)));
        ${inside ? 'float d=clamp((.52-f)*.95+max(0.,n.x*.3-n.y*.4)*(1.-f)*.7,0.,.5);' : 'float d=clamp(.5-lit*.95,0.,.8);'}
        float y=(n.y+n.x*n.x*n.y*.12)*uN*.5, w=max(fwidth(y),1e-4), t=abs(fract(y)-.5)*2.; float l=1.-smoothstep(d-w,d+w,t); l*=step(.02,d);
        ${inside ? 'float e=1.-smoothstep(.05,.09,f); float a=max(l*.5,e); if(a<.01) discard; gl_FragColor=vec4(uInk,a);'
      : 'float e=1.-smoothstep(.2,.34,f); gl_FragColor=vec4(mix(mix(uPaper,uTint,uWash),uInk,max(l*.85,e)),1.);'} }`,
  });
}
