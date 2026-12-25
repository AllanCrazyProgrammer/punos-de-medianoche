// Daño visible: cada zona golpeada abre heridas, se hincha y suelta vendas, cables o humo segun de que este hecho el monstruo
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), C = c => new THREE.Color(c);
// tex: piezas con mascara de daño. corte/orilla/tinte: colores de la herida, su borde y el moreton. luz: lo que brilla dentro
// bulto: hinchazon a cada lado de la cara [x, y, z, radio, cuanto]. ojo: altura del ojo que se cierra. cintas y fugas aparecen al pasar su nivel
export const DANO = {
  lobo: { tex: ['cabeza', 'mandibula', 'cuerpo'], cuello: 1.70, corte: '#8c1a14', orilla: '#a83a28', tinte: '#4a3432', luz: null, rug: .26, alto: .9, bulto: [.062, 1.922, .185, .042, .015], ojo: 1.897, fuga: 'aliento' },
  momia: { tex: ['cabeza', 'mascara', 'cuerpo'], cuello: 1.83, corte: '#2a180c', orilla: '#dcc896', tinte: '#6b543a', luz: '#ff6a14', brillo: .30, rug: .9, alto: 1.2, bulto: [.052, 1.925, .15, .036, -.012], fuga: 'polvo', cintas: [
    { z: 0, n: .22, h: 'head', p: [.082, 1.965, .10], l: .42, w: .017 }, { z: 1, n: .34, h: 'head', p: [-.074, 1.90, .12], l: .30, w: .015 }, { z: 2, n: .20, h: 'spine3', p: [.13, 1.56, .15], l: .50, w: .020 }, { z: 2, n: .38, h: 'spine2', p: [-.10, 1.44, .15], l: .55, w: .021 }, { z: 2, n: .52, h: 'uarmL', p: [.34, 1.62, .06], l: .46, w: .018 }, { z: 2, n: .60, h: 'uarmR', p: [-.34, 1.62, .06], l: .52, w: .018 }, { z: 0, n: .62, h: 'head', p: [.03, 2.05, .13], l: .50, w: .016 }, { z: 2, n: .72, h: 'spine1', p: [.05, 1.32, .16], l: .48, w: .020 }] },
  galvano: { tex: ['cabeza', 'cuerpo'], cuello: 1.89, corte: '#3a0e14', orilla: '#a8606a', tinte: '#5b3376', luz: '#4fb0ff', brillo: 1.5, rug: .3, alto: 1.1, bulto: [.054, 1.992, .150, .040, .019], ojo: 2.037, ojoSolo: 'ojoR', fuga: 'chispas', cintas: [
    { z: 2, n: .24, h: 'spine3', p: [.205, 1.80, .03], l: .46, w: .0085, cable: 1 }, { z: 2, n: .42, h: 'spine3', p: [-.20, 1.80, .03], l: .54, w: .0085, cable: 1 }, { z: 0, n: .46, h: 'head', p: [.088, 2.10, .05], l: .30, w: .007, cable: 1 }, { z: 1, n: .54, h: 'head', p: [-.088, 2.10, .05], l: .34, w: .007, cable: 1 }, { z: 2, n: .64, h: 'spine2', p: [.14, 1.44, .13], l: .40, w: .0085, cable: 1 }] },
  farol: { tex: ['cabeza', 'mandibula', 'cuerpo'], cuello: 1.78, corte: '#c4625c', orilla: '#e8cbb8', tinte: '#3f5a66', luz: '#18e8d8', brillo: .55, rug: .16, alto: 1.2, bulto: [.078, 1.952, .125, .044, .017], ojo: 1.985, rotura: .31, fuga: 'agua' },
  vesperia: { tex: ['cabeza', 'cuerpo'], cuello: 1.84, venas: 1, corte: '#5a0a1c', orilla: '#a04a62', tinte: '#8a5d92', luz: null, rug: .22, alto: .7, bulto: [.047, 1.966, .150, .030, .012], ojo: 1.995, rotura: .27, fuga: 'sangre' },
  umbra: { tex: ['mascara_risa', 'mascara_llanto', 'casaca'], cuello: 2.14, corte: '#05020a', orilla: '#8d7aa8', tinte: '#a99bbd', luz: '#7a34ff', brillo: 1.5, rug: .5, alto: 1.4, pieza: 1, fuga: 'humo' },
  tizon: { tex: ['cabeza', 'mandibula', 'cuerpo', 'chaleco'], cuello: 2.115, corte: '#2a0e05', orilla: '#f0b060', tinte: '#7a5a44', luz: '#ff5a0c', brillo: 1.25, rug: .9, alto: 1.2, bulto: [.098, 2.258, .150, .044, -.020], fuga: 'brasa' }
};
export const uniDano = () => ({ uDan: { value: new THREE.Vector4() }, uDanY: { value: 9 }, uDanC: { value: new THREE.Color() }, uDanO: { value: new THREE.Color() }, uDanB: { value: new THREE.Color(1, 1, 1) }, uDanE: { value: new THREE.Color(0, 0, 0) }, uDanR: { value: .4 }, uDanH: { value: 1 }, uBul: { value: new THREE.Vector4(0, -9, 0, .04) }, uBulA: { value: 0 }, uRoto: { value: 0 } });
export function iniciaUni(cu, id) {
  const d = DANO[id]; if (!d) return; cu.uDanY.value = d.cuello; cu.uDanC.value.set(d.corte); cu.uDanO.value.set(d.orilla); cu.uDanB.value.set(d.tinte); cu.uDanR.value = d.rug; cu.uDanH.value = d.alto; if (d.bulto) { cu.uBul.value.set(d.bulto[0], d.bulto[1], d.bulto[2], d.bulto[3]); cu.uBulA.value = d.bulto[4]; } cu.uRoto.value = d.rotura || 0;
}
// ---- trozos de shader que usan los materiales
export const DAN_V = 'uniform vec4 uDan,uBul;uniform float uBulA;';
export const DAN_BULTO = `
  {float hl=smoothstep(.18,.85,uDan.x),hr=smoothstep(.18,.85,uDan.y);vec3 a=position-uBul.xyz,b=position-vec3(-uBul.x,uBul.yz);float r2=uBul.w*uBul.w;
  float gl=hl*exp(-dot(a,a)/r2),gr=hr*exp(-dot(b,b)/r2);transformed+=normalize(vec3(sign(position.x)*.55,.05,1.))*uBulA*(gl+gr);}`;
export const DAN_F = `
uniform sampler2D uDanT;uniform vec4 uDan;uniform vec3 uDanC,uDanO,uDanB,uDanE;uniform float uDanY,uDanR,uDanH;
vec4 danos(vec2 uv,vec3 q,out float n,out vec3 dm){dm=texture2D(uDanT,uv).rgb;float l=smoothstep(-.014,.014,q.x),c=smoothstep(uDanY-.05,uDanY+.05,q.y);n=mix(uDan.z,mix(uDan.y,uDan.x,l),c);
  float a=smoothstep(dm.r-.035,dm.r+.035,n);return vec4(a,smoothstep(dm.r-.11,dm.r-.02,n)*(1.-a),smoothstep(dm.g-.08,dm.g+.30,n),0.);}
vec3 danBulto(vec3 p,vec3 N,float h){vec3 sx=normalize(dFdx(p)),sy=normalize(dFdy(p)),r1=cross(sy,N),r2=cross(N,sx);float d=dot(sx,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*N-g);}`;
// aplica el daño a un material con texturas. pieza: el canal azul dice cuando se cae ese trozo
export function conDano(sh, cu, tex, pieza, luzBorde, venas) {
  sh.uniforms.uDanT = { value: tex }; for (const k of ['uDanY', 'uDanC', 'uDanO', 'uDanB', 'uDanE', 'uDanR', 'uDanH']) sh.uniforms[k] = cu[k];
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + DAN_F)
    .replace('#include <map_fragment>', `#include <map_fragment>
      float dn=0.,dp=0.;vec3 dm=vec3(1.);vec4 dq=vec4(0.);if(uDan.x+uDan.y+uDan.z>.002){dq=danos(vMapUv,vRest,dn,dm);${pieza ? 'dp=smoothstep(dm.b-.10,dm.b-.01,dn);if(dn>dm.b)discard;' : ''}}
      diffuseColor.rgb*=mix(vec3(1.),uDanB,dq.z);diffuseColor.rgb=mix(diffuseColor.rgb,uDanO,dq.y*.62);${venas ? 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.006,.040),smoothstep(dm.b-.05,dm.b+.10,dn)*.80);' : ''}diffuseColor.rgb=mix(diffuseColor.rgb,uDanC*${pieza ? '1.' : venas ? '.85' : '(.35+1.3*dm.b)'},max(dq.x,dp));`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,uDanR,dq.x);')
    .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor*=1.-max(dq.x,dp);')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(uDan.x+uDan.y+uDan.z>.001)normal=danBulto(-vViewPosition,normal,(dq.y*.45-dq.x)*uDanH);')
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uDanE*(${luzBorde ? 'dq.y*.22+dq.x*(.05+.55*dm.b)' : pieza ? 'dq.x*.8+dp*.35' : venas ? '0.' : 'dq.x*dm.b*dm.b*1.5+dq.y*.22'});`);
}

// ---- estado de las heridas de un personaje durante la pelea
export class Heridas {
  constructor(actor, id) {
    this.a = actor; this.d = DANO[id]; this.x = [0, 0, 0]; this.n = [0, 0, 0]; this.o = [0, 0, 0]; this.t = 0; this.ft = 0; this.canso = 0; this.cu = actor.ch.cu; iniciaUni(this.cu, id); this.cu.uDan.value.set(0, 0, 0, 0); this.cu.uDanE.value.set(0, 0, 0);
    this.cin = (this.d.cintas || []).map(c => ({ c, r: actor.cinta({ h: c.h, p: c.p, l: c.l, w: c.w, cable: c.cable, c0: c.cable ? '#6a4a30' : '#d3bf92', c1: c.cable ? '#20150e' : '#7a5a34', oculta: 1 }) }));
  }
  // zona: 'L' o 'R' lado propio de la cara, 'C' centro de la cara, 'T' torso. f = daño / vida maxima
  golpe(zona, f) { const x = this.x; if (zona === 'L') { x[0] += f; x[1] += f * .18; } else if (zona === 'R') { x[1] += f; x[0] += f * .18; } else if (zona === 'C') { x[0] += f * .62; x[1] += f * .62; } else x[2] += f; x[2] += zona === 'T' ? 0 : f * .12; for (let i = 0; i < 3; i++) this.o[i] = .90 * (1 - Math.exp(-3.1 * x[i])); }
  sueltaVendas() {
    for (const { r } of this.cin) if (r.oculta) { r.oculta = 0; r.init = false; }
  }
  agrieta() {
    // La grieta se limita a la máscara incluso si el último golpe fue al cuerpo.
    this.o[0] = Math.max(this.o[0], .82); this.o[1] = Math.max(this.o[1], .66);
  }
  get total() { return Math.max((this.n[0] + this.n[1]) * .5, this.n[2], (this.n[0] + this.n[1] + this.n[2]) / 3); }
  punto(c, k = 0) { const q = c.r; return k ? q.p[q.n - 1] : q.p[0]; }
  update(dt, fx, vida, vis = true) {
    this.t += dt; const n = this.n, e = 1 - Math.exp(-dt * 16), cu = this.cu, d = this.d; for (let i = 0; i < 3; i++) n[i] += (this.o[i] - n[i]) * e; const tot = this.total; cu.uDan.value.set(n[0], n[1], n[2], tot);
    if (d.luz) { const f = d.fuga === 'chispas' ? (Math.sin(this.t * 31) * Math.sin(this.t * 13.7) > .1 ? 1 : .28) : .72 + .28 * Math.sin(this.t * 3.1) * Math.sin(this.t * 1.7 + 1); cu.uDanE.value.set(d.luz).multiplyScalar(d.brillo * f); }
    for (const c of this.cin) if (c.r.oculta && n[c.c.z] >= c.c.n) { c.r.oculta = 0; c.r.init = false; if (fx && vis) { const p = this.a.world(c.c.h); fx.hit(p, .35, '#fff', 0, c.c.cable ? 'cobre' : 'lino'); } }
    const tc = vida < .5 ? (.5 - vida) / .5 : 0; this.canso += (tc - this.canso) * (1 - Math.exp(-dt * 1.2)); this.a.canso = this.canso;
    if (!fx || !vis || tot < .30) return; this.ft -= dt; if (this.ft > 0) return; this.fuga(fx, tot);
  }
  fuga(fx, tot) { // lo que se le escapa por las heridas
    const A = this.a, k = this.d.fuga, h = A.headC(), c = A.chest(), hd = this.n[0] > this.n[1] ? 1 : -1, g = A.facing, B = fx.alp, D = fx.add, s = A.rig.k; const cara = () => h.clone().add(V(hd * .07 * s * g, rnd(-.05, .05) * s, .12 * s * g)), pecho = () => c.clone().add(V(rnd(-.14, .14) * s, rnd(-.16, .04) * s, .14 * s * g)), p = this.n[2] > Math.max(this.n[0], this.n[1]) || Math.random() < .35 ? pecho() : cara();
    if (k === 'polvo') { this.ft = rnd(.10, .26) / tot; B.add({ cell: Math.random() < .5 ? 3 : 4, pos: p, v: V(rnd(-.1, .1), -.18, .05 * g), g: .5, dr: 1, s: .05, s1: rnd(.14, .24), a: rnd(0, 6.28), life: rnd(.6, 1.1), c: '#cdb384', al: .22 * tot, in: .2 }); for (let i = 0; i < 2; i++) B.add({ cell: 6, pos: p.clone(), v: V(rnd(-.2, .2), rnd(-.1, .2), rnd(0, .3) * g), g: 4, s: .005, life: .7, c: '#e0c78c', al: .8, floor: .02 }); }
    else if (k === 'chispas') { this.ft = rnd(.35, 1.1) / tot; let q = p; const v = this.cin.filter(x => !x.r.oculta && x.r.init); if (v.length && Math.random() < .7) q = this.punto(v[Math.random() * v.length | 0], 1).clone(); const n = 3 + 6 * tot * Math.random(); for (let i = 0; i < n; i++) D.add({ cell: 5, pos: q.clone(), v: V(rnd(-1.4, 1.4), rnd(-.2, 1.6), rnd(-.4, 1) * g), g: 7, s: rnd(.010, .018), life: rnd(.18, .45), c: Math.random() < .6 ? '#bfe2ff' : '#ffb257', b: 2.6, streak: .8, floor: .02 }); D.add({ cell: 0, pos: q.clone(), s: .16, life: .10, c: '#8fcaff', b: .8 }); }
    else if (k === 'agua') { this.ft = rnd(.10, .28) / tot; B.add({ cell: 6, pos: p, v: V(rnd(-.1, .1), 0, .1 * g), g: 5, s: rnd(.006, .011), life: .8, c: '#7ff5ea', al: .75, floor: .02, streak: .3 }); }
    else if (k === 'brasa') { this.ft = rnd(.10, .26) / tot; for (let i = 0; i < 2; i++) D.add({ cell: i ? 5 : 0, pos: p.clone().add(V(rnd(-.04, .04), rnd(-.04, .04), 0)), v: V(rnd(-.25, .25), rnd(.2, .7), .1 * g), g: -.4, dr: .8, s: i ? .014 : rnd(.03, .06), s1: .008, life: rnd(.5, 1), c: Math.random() < .6 ? '#ff7a20' : '#ffb850', b: 2, streak: i ? .4 : 0 }); if (Math.random() < .35) B.add({ cell: 3, pos: p.clone(), v: V(rnd(-.08, .08), .3, 0), dr: .6, s: .05, s1: rnd(.14, .24), a: rnd(0, 6.28), life: rnd(.7, 1.2), c: '#241c1a', al: .4 * tot, in: .2 }); }
    else if (k === 'sangre') { this.ft = rnd(.12, .30) / tot; B.add({ cell: Math.random() < .5 ? 3 : 4, pos: p, v: V(rnd(-.08, .08), .22, .04 * g), dr: .6, s: .04, s1: rnd(.12, .22), a: rnd(0, 6.28), va: rnd(-1, 1), life: rnd(.7, 1.2), c: '#4a0a1a', al: .34 * tot, in: .2 }); }
    else if (k === 'humo') { this.ft = rnd(.05, .14) / tot; B.add({ cell: Math.random() < .5 ? 3 : 4, pos: p, v: V(rnd(-.1, .1), .35, .04 * g), dr: .5, s: .05, s1: rnd(.16, .30), a: rnd(0, 6.28), va: rnd(-1, 1), life: rnd(.7, 1.3), c: '#1c0c38', al: .5 * tot, in: .15 }); if (Math.random() < .3) D.add({ cell: 0, pos: p.clone(), v: V(rnd(-.1, .1), .4, 0), s: .03, s1: 0, life: .8, c: '#b98aff', b: 1.4 }); }
    else { this.ft = .85; const m = h.clone().add(V(0, -.05 * s, .22 * s * g)); for (let i = 0; i < 3; i++) B.add({ cell: i % 2 ? 3 : 4, pos: m.clone(), v: V(rnd(-.12, .12), .10, .5 * g), dr: 1.6, s: .04, s1: rnd(.18, .28), a: rnd(0, 6.28), life: rnd(.6, .9), wait: i * .05, c: '#aab8cc', al: .16 * tot, in: .25 }); }
  }
}
