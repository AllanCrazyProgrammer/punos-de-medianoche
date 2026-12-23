// Lumbre dibujada en el sombreador: aros encendidos, la llama del cuello, la crin y la cola del caballo
import * as THREE from 'three';
import { U } from './look.js';
export const LT = U.time;   // reloj comun de todas las llamas
export const RUIDO = `
float lh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ln(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(lh(i),lh(i+vec2(1,0)),f.x),mix(lh(i+vec2(0,1)),lh(i+vec2(1,1)),f.x),f.y);}
float lf(vec2 p){return ln(p)*.54+ln(p*2.03+7.1)*.29+ln(p*4.11+3.7)*.17;}
vec3 lc(float q,float hot){q=clamp(q,0.,1.4);vec3 c=mix(vec3(.55,.045,.0),vec3(1.25,.26,.018),smoothstep(.05,.42,q));c=mix(c,vec3(1.55,.70,.13),smoothstep(.42,.82,q));c=mix(c,vec3(1.7,1.18,.46),smoothstep(.85,1.25,q));return mix(c,c.zyx*vec3(.9,1.25,1.5),hot);}`;
// un cuadro que siempre mira a la camara; f forma: 0 llama con base, 1 aro
const VQ = `uniform vec2 uS;uniform float uZ;varying vec2 v;void main(){v=uv*2.-1.;vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.);float e=1.+(.02+uZ)/min(m.z,-.2);m.xyz*=e;m.xy+=v*uS*e;gl_Position=projectionMatrix*m;}`;
const FLL = RUIDO + `uniform float t,k,uSem,uAnc,uFrio;uniform vec2 uVi;varying vec2 v;
void main(){float y=v.y*.5+.5;vec2 p=v;p.x-=uVi.x*y*y*1.2+(lf(vec2(y*2.2-t*1.7,uSem*3.1))-.5)*y*.95;float n=lf(vec2(p.x*2.3+uSem*9.,y*2.5-t*2.35)),n2=lf(vec2(p.x*5.2-uSem*4.,y*5.6-t*4.4));
float w=uAnc*(1.-.70*y)*(1.+.35*(n-.5));float b=1.-smoothstep(w*.35,w,abs(p.x));float q=b*(1.25-y*1.35)+(n-.5)*1.15+(n2-.5)*.55-.10;q*=smoothstep(0.,.10,y)*smoothstep(1.,.72,y);q*=k;float a=smoothstep(.04,.42,q);
gl_FragColor=vec4(lc(q*1.10,uFrio)*a*1.15,1.);}`;
export function matLlama(o = {}) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: LT, k: { value: o.k === undefined ? 1 : o.k }, uS: { value: new THREE.Vector2(...(o.s || [.2, .3])) }, uSem: { value: o.sem || Math.random() }, uAnc: { value: o.anc || .62 }, uVi: { value: new THREE.Vector2() }, uFrio: { value: 0 }, uZ: { value: 0 } }, vertexShader: VQ, fragmentShader: FLL });
}
// aro encendido: la lumbre sube desde todo el aro; uInc lo aplasta cuando el aro gira
const FLA = RUIDO + `uniform float t,k,uSem,uFrio;uniform vec2 uInc,uVi;varying vec2 v;
void main(){vec2 p=v*2.0;p.y+=.42;float n0=lf(vec2(p.x*1.5+uSem*7.,p.y*1.3-t*1.5)),q=0.;for(int i=0;i<7;i++){float f=float(i)/6.;vec2 r=p-vec2((ln(vec2(p.y*2.4-t*2.3+uSem*3.,uSem*5.+f*2.3))-.5)*.55*f+uVi.x*f*f,f*.98*(.40+1.05*n0)+uVi.y*f*f);r/=uInc;float d=length(r)-1.;q=max(q,exp(-d*d*(74.+f*52.))*(1.-f*.88));}
float n=lf(vec2(p.x*3.3+uSem*3.,p.y*2.7-t*3.1)),n2=ln(vec2(p.x*8.+uSem,p.y*7.-t*6.));q=q*1.10+((n-.52)*.95+(n2-.5)*.28)*smoothstep(0.,.30,q);q*=k;float a=smoothstep(.10,.52,q);float h=exp(-pow(length(p/uInc)-1.,2.)*7.)*.10*k;gl_FragColor=vec4(lc(q*1.02,uFrio)*a*1.05+vec3(1.,.26,.03)*h,1.);}`;
export function matAro(o = {}) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: LT, k: { value: 1 }, uS: { value: new THREE.Vector2(.25, .25) }, uSem: { value: o.sem || Math.random() }, uInc: { value: new THREE.Vector2(1, 1) }, uVi: { value: new THREE.Vector2() }, uFrio: { value: 0 }, uZ: { value: 0 } }, vertexShader: VQ, fragmentShader: FLA });
}
const PL = new THREE.PlaneGeometry(1, 1).translate(.5, .5, 0).toNonIndexed(); { const p = PL.attributes.position, u = PL.attributes.uv; for (let i = 0; i < p.count; i++) { u.setXY(i, p.getX(i), p.getY(i)); p.setXYZ(i, 0, 0, 0); } }
export function cuadro(m, orden = 7) { const q = new THREE.Mesh(PL, m); q.frustumCulled = false; q.renderOrder = orden; return q; }
export function llama(o) { const m = new THREE.Mesh(PL, matLlama(o)); m.frustumCulled = false; m.renderOrder = o.orden || 7; return m; }
// cintas de lumbre pegadas a una malla: u a lo largo, w de la raiz (0) a la punta (1)
export function matCrin(o = {}) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: LT, k: { value: 1 }, uFrio: { value: 0 }, uLar: { value: o.lar || 3 }, uAlt: { value: o.alt || .2 }, uVi: { value: new THREE.Vector3() } }, vertexShader: `#include <common>
    #include <skinning_pars_vertex>
    ${RUIDO}
    attribute vec3 dir;attribute vec2 lw;uniform float t,uAlt,k;uniform vec3 uVi;varying vec2 v;void main(){
    #include <skinbase_vertex>
    vec3 transformed=position;
    #include <skinning_vertex>
    vec4 w=modelMatrix*vec4(transformed,1.);vec3 d=normalize(mat3(modelMatrix)*mat3(boneMatX*skinWeight.x+boneMatY*skinWeight.y+boneMatZ*skinWeight.z+boneMatW*skinWeight.w)*dir);d=normalize(d*(1.-.45*lw.y)+vec3(0.,.55*lw.y,0.));float h=uAlt*(.62+.75*ln(vec2(lw.x*9.,t*.9)));vec3 o=d*h*lw.y*k+uVi*lw.y*lw.y;o+=vec3(ln(vec2(t*1.7+lw.x*5.,2.))-.5,0.,ln(vec2(t*1.5+lw.x*6.,5.))-.5)*uAlt*.7*lw.y;w.xyz+=o;v=lw;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: RUIDO + `uniform float t,k,uLar,uFrio;varying vec2 v;void main(){float y=v.y;float n=lf(vec2(v.x*uLar*2.2,y*2.0-t*1.9)),n2=lf(vec2(v.x*uLar*5.4+4.,y*4.2-t*3.6));float q=(1.22-y*1.40)+(n-.5)*1.35+(n2-.5)*.7-.12;q*=smoothstep(0.,.05,v.x)*smoothstep(1.,.95,v.x)*k;float a=smoothstep(.06,.46,q);gl_FragColor=vec4(lc(q*.86,uFrio)*a*.44,1.);}` });
}
// tira con huesos a lo largo de una linea. P puntos en reposo, D hacia donde crece, B hueso de cada punto
export function tiraCrin(skel, P, D, B, mat, sub = 5, hojas = 3) {
  const n = P.length, pos = [], dir = [], lw = [], si = [], sw = [], ix = [], L = new THREE.Vector3(), T = new THREE.Vector3(), S = new THREE.Vector3(), H = 6; let o = 0; const nm = skel.bones.map(b => b.name);
  for (let h = 0; h < hojas; h++) { const ab = hojas > 1 ? (h / (hojas - 1) - .5) * 1.1 : 0; for (let i = 0; i < (n - 1) * sub + 1; i++) { const q = Math.min(n - 2, Math.floor(i / sub)), f = i / sub - q; L.copy(P[q]).lerp(P[q + 1], f); T.copy(P[Math.min(q + 1, n - 1)]).sub(P[Math.max(q, 0)]).normalize(); const d = D[q].clone().lerp(D[q + 1], f).normalize(); S.crossVectors(T, d).normalize(); d.addScaledVector(S, ab).normalize(); for (let j = 0; j <= H; j++) { pos.push(L.x, L.y, L.z); dir.push(d.x, d.y, d.z); lw.push(i / ((n - 1) * sub), j / H); si.push(nm.indexOf(B[q]), nm.indexOf(B[q + 1]), 0, 0); sw.push(1 - f, f, 0, 0); if (i < (n - 1) * sub && j < H) { const a = o + i * (H + 1) + j, b = a + H + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } } } o = pos.length / 3; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(dir, 3)); g.setAttribute('dir', new THREE.Float32BufferAttribute(dir, 3)); g.setAttribute('lw', new THREE.Float32BufferAttribute(lw, 2)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(ix);
  const m = new THREE.SkinnedMesh(g, mat); m.bind(skel, new THREE.Matrix4()); m.frustumCulled = false; m.renderOrder = 6; return m;
}
