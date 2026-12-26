// Caras vivas: párpados, cejas, mejillas, labios, quijada, lengua y mirada de cada monstruo
import * as THREE from 'three';
import { GESTOS, PROPIOS } from './gestos.js';
const D = Math.PI / 180, cl = (x, a, b) => x < a ? a : x > b ? b : x, mez = (a, b, t) => a + (b - a) * t, paso = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, rnd = (a, b) => a + Math.random() * (b - a);

// Medidas en metros de la malla en reposo (x positivo: su izquierda). Cada punto mueve la piel que tiene cerca: [x, y, z, radio]
// bI bE ceja por dentro y por fuera, me mejilla, ls labio de arriba, co comisura, li labio de abajo, oS borde del ojo, na nariz, fr frente
// ojos: c centro, r radios del casquete del párpado, gi hacia afuera, ro inclinacion, a b aberturas de reposo, ci donde se juntan
export const CARAS = {
  lobo: {
    esc: 1.5, p: { bI: [.034, 1.922, .224, .020], bE: [.074, 1.930, .185, .025], me: [.074, 1.872, .200, .030], ls: [.036, 1.848, .275, .028], co: [.062, 1.834, .185, .026], li: [.030, 1.806, .262, .022], oS: [.047, 1.908, .222, .011], na: [0, 1.892, .285, .026], fr: [0, 1.950, .195, .030] },
    k: { bI: [1, 1.25, 1.5], bE: [1, 1.15, 1.2], ls: [1, 1.7, 1.2], co: [1.1, .9, 1], na: [1, 2.2, 2.2] },
    ojos: [{ m: 'ojoL', c: [.0435, 1.9015, .2025], r: [.0204, .0204, .0204], gi: 9, ro: 22, a: 24, b: -22, ci: -4, piel: '#231a17', borde: '#070504' }], espejo: 1, giro: 1,
    ja: 34, jn: -7, jk: 1, boca: { c: [0, 1.820, .215], r: [.040, .029, .100], k: [.10, .012, .016] }, lengua: { malla: 'lengua', y: 1.815, z0: .175, z1: .294, zt: .291, alto: .012, rho: .020, largo: .090 }, crin: ['mechonK', 'mechonJ'], crinC: [0, 1.70, .02], crinA: .046, crinY: 1.92
  },
  momia: {
    esc: 1.35, p: { bI: [.018, 1.989, .158, .017], bE: [.056, 1.990, .130, .020], me: [.046, 1.934, .134, .022], ls: [.014, 1.898, .158, .015], co: [.031, 1.880, .140, .016], li: [.014, 1.858, .152, .015], oS: [.034, 1.977, .142, .011], na: [0, 1.925, .172, .018], fr: [0, 2.022, .165, .030] },
    ojos: [{ m: 'ojoL', c: [.034, 1.967, .125], r: [.0160, .0160, .0160], gi: 0, ro: 0, a: 32, b: -32, ci: -4, piel: '#3b2c1e', borde: '#120b06' }, { m: 'ojoR', c: [-.034, 1.967, .125], r: [.0160, .0160, .0160], gi: 0, ro: 0, a: 32, b: -32, ci: -4, piel: '#a8691f', borde: '#4a2808' }], giro: 0, luz: 1,
    ja: 27, jn: -15, jk: .62, pesos: [.05, .33], boca: { z: [.070, .160], k: [.05, .018, .008] }, copia: ['mascara'], hueco: [.030, .037, .10]
  },
  galvano: {
    esc: 1.35, p: { bI: [.020, 2.058, .180, .018], bE: [.060, 2.061, .152, .022], me: [.052, 1.988, .152, .024], ls: [.015, 1.965, .180, .015], co: [.032, 1.949, .166, .017], li: [.015, 1.934, .180, .016], oS: [.034, 2.047, .160, .011], na: [0, 1.985, .193, .020], fr: [0, 2.085, .172, .028] },
    k: { bIL: [.5, .5, .5], bEL: [.45, .45, .45], oSL: [0, 0, 0] },
    ojos: [{ m: 'ojoL', c: [.0355, 2.0365, .1625], r: [.0212, .0212, .0112], gi: 0, ro: 0, a: 84, b: -84, ci: -3, piel: '#6b4a24', borde: '#c08a3a', metal: 1 }, { m: 'ojoR', c: [-.0345, 2.0365, .1435], r: [.0193, .0193, .0193], gi: 0, ro: 0, a: 27, b: -38, ci: -8, piel: '#8d8496', borde: '#3c3244' }], giro: 1, luz: 1,
    ja: 24, jn: -8, jk: .55, pesos: [.05, .33], boca: { z: [.085, .180], k: [.09, .02, .05] }, lengua: { y: 1.9330, z0: .090, z1: .160, w: .0165, h: .0060, zt: .182, alto: .017, rho: .015, largo: .062, c0: '#12060e', c1: '#54283f' }
  },
  farol: {
    esc: 1.9, p: { bI: [.048, 2.008, .152, .022], bE: [.088, 2.022, .114, .026], me: [.098, 1.945, .132, .030], ls: [.034, 1.934, .195, .032], co: [.104, 1.905, .122, .028], li: [.042, 1.862, .212, .028], oS: [.070, 1.998, .152, .013], na: [0, 1.990, .185, .030], fr: [0, 2.025, .155, .030] },
    k: { co: [.6, .9, 1], ls: [.5, .7, .8], li: [.5, .6, .8] },
    ojos: [{ m: 'ojoL', c: [.066, 1.9845, .1435], r: [.0178, .0178, .0178], gi: 35, ro: 0, a: 56, b: -56, ci: -6, piel: '#12302f', borde: '#2c5a55' }], espejo: 1, giro: 1,
    ja: 34, jn: -10, jk: .9, boca: { c: [0, 1.895, .120], r: [.085, .040, .078], k: [.24, .05, .09] }, lengua: { y: 1.8730, z0: .080, z1: .182, w: .030, h: .0085, zt: .234, alto: .030, rho: .024, largo: .125, c0: '#12050b', c1: '#6a2436' }, aletas: 1, papada: { x: [.105, .070], y: [1.765, 1.825], z: [.090, .130], alto: 1.878 }
  },
  vesperia: {
    esc: 1.12, p: { bI: [.020, 2.019, .164, .0145], bE: [.054, 2.031, .145, .019], me: [.043, 1.957, .150, .020], ls: [.012, 1.928, .172, .0125], co: [.030, 1.9195, .155, .0145], li: [.012, 1.905, .168, .0125], oS: [.036, 2.0025, .153, .0095], na: [0, 1.955, .182, .014], fr: [0, 2.046, .162, .022] },
    ojos: [{ m: 'ojoL', c: [.035, 1.9935, .138], r: [.0181, .0181, .0181], gi: 0, ro: 5, a: 22, b: -27, ci: -10, piel: '#b88088', borde: '#1a070c', pest: 1 }], espejo: 1, giro: 1,
    ja: 23, jn: -5, jk: .5, pesos: [.05, .33], boca: { z: [.080, .168], k: [.16, .012, .025] }, lengua: { y: 1.8995, z0: .085, z1: .147, w: .0145, h: .0050, zt: .169, alto: .019, rho: .012, largo: .058, c0: '#1c0308', c1: '#8e2a3a' }, crin: ['cabello'], crinC: [0, 1.99, .02], crinA: .035, limpia: { n: 'cabello', c: [0, 1.915, .080], r: [.048, .060, .090] }
  },
  umbra: {
    esc: 1.5, p: { bI: [.017, 2.351, .208, .0155], bE: [.056, 2.360, .186, .020], me: [.054, 2.296, .195, .022], ls: [.014, 2.270, .212, .016], co: [.038, 2.270, .195, .017], li: [.014, 2.247, .210, .016], oS: [.036, 2.346, .205, .012], na: [0, 2.300, .230, .016], fr: [0, 2.392, .195, .030] },
    ojos: [{ m: 'ojoL', c: [.0350, 2.3325, .1950], r: [.0245, .0168, .0165], gi: 18, ro: 0, a: 76, b: -76, ci: -8, piel: '#ddd3c8', borde: '#2c1648', ru: 60, av: .0120, ez: .84 }], espejo: 1, giro: 0, luz: 1,
    ja: 25, jn: 0, jk: .5, mascara: { cy: 2.320, e: .1 }, hueco: [.0345, .0385, .15], crin: ['melena'], crinC: [0, 2.36, .04], crinA: .085
  },
  tizon: { // la cascara de la calabaza se dobla como si estuviera viva
    esc: 2.5, p: { bI: [.036, 2.290, .184, .034], bE: [.092, 2.310, .142, .042], me: [.100, 2.232, .152, .044], ls: [.036, 2.216, .190, .038], co: [.126, 2.243, .124, .042], li: [.034, 2.180, .176, .038], oS: [.066, 2.300, .168, .022], na: [0, 2.262, .194, .034], fr: [0, 2.318, .178, .048] },
    k: { bI: [1, 1.2, 1], ls: [1, .8, 1], co: [1, .8, 1], li: [1, .7, 1] },
    ojos: [{ m: 'ojoL', c: [.0508, 2.2774, .1370], r: [.056, .040, .026], gi: 28, ro: 6, a: 64, b: -64, ci: -6, piel: '#7a3a12', borde: '#1a0c05', ru: 120 }, { m: 'ojoR', c: [-.0508, 2.2734, .1370], r: [.052, .032, .026], gi: -28, ro: -4, a: 64, b: -64, ci: -6, piel: '#6a3010', borde: '#1a0c05', ru: 120 }], giro: 0, luz: 1, mira: .24,
    ja: 27, jn: 0, jk: .85
  }
};
export const NG = 16; const PT = ['bI', 'bE', 'me', 'ls', 'co', 'li', 'oS']; // dos lados de cada uno, y al final nariz y frente
const LADO = { ls: 1, li: -1, oS: 1, bI: 1, bE: 1 };
export const uniCara = () => ({ uGc: { value: Array.from({ length: NG }, () => new THREE.Vector4(0, -9, 0, 1)) }, uGd: { value: Array.from({ length: NG }, () => new THREE.Vector4()) }, uJw: { value: 6 }, uVol: { value: 1 } });

// ---- trozos de shader
const CARA_V = `
uniform vec4 uGc[${NG}],uGd[${NG}];uniform float uJw,uVol;vec3 gesD;
void gestos(vec3 p,inout vec3 n,float q){gesD=vec3(0.);if(p.y<uGc[10].y-.10)return;vec3 dn=vec3(0.);
  for(int i=0;i<${NG};i++){vec3 v=p-uGc[i].xyz;float e=dot(v,v)*uGc[i].w;if(e<5.){float k=exp(-e)*(uGd[i].w>.5?1.-q:uGd[i].w<-.5?q:1.);gesD+=uGd[i].xyz*k;dn+=v*(2.*uGc[i].w*k*dot(uGd[i].xyz,n));}}
  n=normalize(n+dn);}`;
// piel que se mueve con los gestos. boca: por dentro es oscura y no refleja como metal
export function conCara(sh, cu, c) {
  for (const k of ['uGc', 'uGd', 'uJw', 'uVol']) sh.uniforms[k] = cu[k];
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + CARA_V)
    .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\ngestos(position,objectNormal,dot(skinWeight,vec4(lessThan(abs(skinIndex-vec4(uJw)),vec4(.5)))));')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed+=gesD;' + (c.mascara ? 'transformed.x*=uVol;' : ''));
  if (c.mitad) sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uMit;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nif(uMit>.5&&vRest.x*${c.mitad > 0 ? '1.' : '-1.'}<0.)discard;`); // furiosa: media cara ríe y media llora
  if (c.hueco) { // lo que se estira entre los labios es puro hueco
    const [a, b, z] = c.hueco.map(v => v.toFixed(4)); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vQj,vDen;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQj=dot(skinWeight,vec4(lessThan(abs(skinIndex-vec4(uJw)),vec4(.5))));vDen=max(smoothstep(.02,-.18,normal.z),smoothstep(.35,.55,-normal.x*sign(position.x))*smoothstep(.50,.30,normal.z));');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vQj,vDen;').replace('#include <opaque_fragment>', `{outgoingLight=mix(outgoingLight,min(outgoingLight,vec3(.8))*.05,vDen);float hu=smoothstep(.08,.20,vQj)*smoothstep(.95,.84,vQj)*smoothstep(${b},${a},abs(vRest.x))*step(${z},vRest.z);if(!gl_FrontFacing)outgoingLight=min(outgoingLight,vec3(.8))*.06;outgoingLight=mix(outgoingLight,vec3(.004,.001,.003),hu);}\n#include <opaque_fragment>`); }
  if (c.boca && sh.fragmentShader.includes('vRest')) { // d: que tan adentro va ese punto; b: si es parte de la boca
    const f = v => v.map(q => q.toFixed(4)).join(','), b = c.boca, dn = b.z ? `float bi=step(.55,vMapUv.x)*step(vMapUv.y,.30),bd=smoothstep(${f(b.z)},vRest.z);` : `vec3 bq=(vRest-vec3(${f(b.c)}))/vec3(${f(b.r)});float bi=smoothstep(1.05,.85,length(bq)),bd=smoothstep(-.85,1.05,bq.z);`;
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `{${dn}float bl=dot(totalDiffuse,vec3(.33))/max(dot(diffuseColor.rgb,vec3(.33)),.02);outgoingLight=mix(outgoingLight,((totalDiffuse+min(totalSpecular,vec3(.6))*.10)+vec3(${f(b.k)})*bl)*(.05+.95*bd*bd),bi);}\n#include <opaque_fragment>`); }
}
// los dientes acompañan de lado a la boca para no salirse por el cachete
export function conDientes(mt, cu) {
  const old = mt.onBeforeCompile, k0 = mt.customProgramCacheKey(); mt.onBeforeCompile = sh => { old(sh); for (const k of ['uGc', 'uGd', 'uJw', 'uVol']) sh.uniforms[k] = cu[k]; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + CARA_V)
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n{vec3 nn=vec3(0.,0.,1.);gestos(position+vec3(0.,0.,.006),nn,dot(skinWeight,vec4(lessThan(abs(skinIndex-vec4(uJw)),vec4(.5)))));transformed.x+=gesD.x;}'); }; mt.customProgramCacheKey = () => k0 + 'diente';
}
// ojo que gira para mirar; los que son pura luz se corren un poco
export function conOjo(mt, u, luz) {
  const old = mt.onBeforeCompile, k0 = mt.customProgramCacheKey(); mt.onBeforeCompile = sh => {
    old(sh); Object.assign(sh.uniforms, u); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uOjQ;uniform vec3 uOjC,uOjT;uniform float uOjE;vec3 gira(vec3 v){return v+2.*cross(uOjQ.xyz,cross(uOjQ.xyz,v)+uOjQ.w*v);}')
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal=gira(objectNormal);').replace('#include <morphtarget_vertex>', '#include <morphtarget_vertex>\ntransformed=uOjC+uOjT+gira(transformed-uOjC)*uOjE;');
    if (luz) sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uOjL;').replace('#include <opaque_fragment>', 'outgoingLight*=uOjL;\n#include <opaque_fragment>');
  }; mt.customProgramCacheKey = () => k0 + 'mira' + (luz ? 'l' : '');
}
export function conLuz(mt, u) { const old = mt.onBeforeCompile, k0 = mt.customProgramCacheKey(); mt.onBeforeCompile = sh => { old(sh); sh.uniforms.uOjL = u; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uOjL;').replace('#include <opaque_fragment>', 'outgoingLight*=uOjL;\n#include <opaque_fragment>'); }; mt.customProgramCacheKey = () => k0 + 'luz'; }
// crines y cabelleras que se erizan o se caen; aletas que se abren
export function conCrin(mt, u, c, a, tope) {
  const old = mt.onBeforeCompile, k0 = mt.customProgramCacheKey(); mt.onBeforeCompile = sh => { old(sh); sh.uniforms.uEri = u; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uEri;').replace('#include <morphtarget_vertex>', `#include <morphtarget_vertex>
    {float tp=1.-uv.y;vec3 q=normalize(position-vec3(${c.map(v => v.toFixed(3)).join(',')}));transformed+=(uEri>0.?q*uEri*${a.toFixed(3)}:vec3(q.x*.3,1.,q.z*.3)*uEri*${a.toFixed(3)})*tp*tp${tope ? `*smoothstep(${(tope + .04).toFixed(3)},${(tope - .04).toFixed(3)},position.y)` : ''};}`); }; mt.customProgramCacheKey = () => k0 + 'crin' + a + c;
}
export function conAletas(mt, u) {
  const old = mt.onBeforeCompile, k0 = mt.customProgramCacheKey(); mt.onBeforeCompile = sh => { old(sh); sh.uniforms.uEri = u; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uEri;').replace('#include <morphtarget_vertex>', `#include <morphtarget_vertex>
    if(position.y>1.80&&abs(position.x)>.075&&abs(position.x)<.20){float sx=sign(position.x),an=-uEri*1.05*smoothstep(.090,.125,abs(position.x));vec2 q=vec2(abs(position.x)-.095,position.z-.030);float cc=cos(an),ss=sin(an);transformed.x=sx*(.095+q.x*cc+q.y*ss);transformed.z=.030-q.x*ss+q.y*cc;}
    else if(position.y>2.04&&abs(position.x)<.03){transformed.y+=uEri*.45*(position.y-2.045);transformed.z+=uEri*.30*(position.y-2.045);}`); }; mt.customProgramCacheKey = () => k0 + 'aleta';
}

// ---- preparacion de la malla al cargar
const indice = (mon, n) => mon.bones.findIndex(b => b.n === n);
function ponPeso(g, i, j, h, w) { // deja w en la quijada y reparte lo demas como estaba
  const si = g.attributes.skinIndex.array, sw = g.attributes.skinWeight.array, o = i * 4; let a = 0, s = -1, m = 0; for (let k = 0; k < 4; k++) if (si[o + k] === j && sw[o + k]) { a += sw[o + k] / 255; s = k; } else if (sw[o + k] < sw[o + m] || (s === m)) m = k;
  if (s < 0) { if (w <= 0) return; s = m; si[o + s] = j; sw[o + s] = 0; } const f = a < .999 ? (1 - w) / (1 - a) : 0; let t = 0; for (let k = 0; k < 4; k++) if (k !== s) { sw[o + k] = Math.round(sw[o + k] * f); t += sw[o + k]; } if (a >= .999 && w < .999) { const k = (s + 1) % 4; si[o + k] = h; sw[o + k] = Math.round(255 * (1 - w)); t = sw[o + k]; } sw[o + s] = Math.max(0, 255 - t);
}
// el piso de la boca venia pegado al cuerpo, con piel de cuello: se pasa a la cabeza para que se oscurezca con el resto
function sueloBoca(P) {
  const a = P.cuerpo.geo, b = P.cabeza.geo, n = P.cuerpo.nv, q = a.attributes.position.array, ix = a.index.array, R = Int32Array.from({ length: n }, (_, i) => i), f = i => { while (R[i] !== i) i = R[i] = R[R[i]]; return i; }, M = new Map();
  for (let i = 0; i < n; i++) { const k = [0, 1, 2].map(k => Math.round(q[i * 3 + k] * 2e4)).join(); if (M.has(k)) R[f(i)] = f(M.get(k)); else M.set(k, i); } for (let i = 0; i < ix.length; i += 3) { R[f(ix[i])] = f(ix[i + 1]); R[f(ix[i + 1])] = f(ix[i + 2]); }
  const C = {}; for (let i = 0; i < n; i++) (C[f(i)] = C[f(i)] || []).push(i); const V = Object.values(C).filter(v => v.length < 200).flat(); if (!V.length) return; const m0 = P.cabeza.nv, N = new Map(V.map((v, i) => [v, m0 + i])), T = [];
  for (let i = 0; i < ix.length; i += 3) if (N.has(ix[i])) { T.push(N.get(ix[i]), N.get(ix[i + 1]), N.get(ix[i + 2])); ix[i + 1] = ix[i + 2] = ix[i]; } a.index.needsUpdate = true;
  for (const k in b.attributes) { const A = b.attributes[k], O = a.attributes[k], z = A.itemSize, w = new A.array.constructor((m0 + V.length) * z); w.set(A.array.subarray(0, m0 * z)); const e = k === 'uv' ? [.763, .10].map(v => A.normalized ? v * 65535 : v) : null; V.forEach((v, i) => { for (let j = 0; j < z; j++) w[(m0 + i) * z + j] = e ? e[j] : O ? O.array[v * z + j] : 0; }); b.setAttribute(k, new THREE.BufferAttribute(w, z, A.normalized)); }
  // Los vértices añadidos siguen la mandíbula, sin desplazamiento de la expresión.
  if (b.morphAttributes.position) b.morphAttributes.position = b.morphAttributes.position.map(a => {
    const datos = new Float32Array((m0 + V.length) * 3);
    datos.set(a.array.subarray(0, m0 * 3));
    const forma = new THREE.BufferAttribute(datos, 3);
    forma.name = a.name;
    return forma;
  });
  b.setIndex([...b.index.array, ...T]); P.cabeza.nv = m0 + V.length;
}
const LIM = [[0, 0], [1, 0], [0, 1], [.5, 0], [.5, .5], [0, .5], [.33, .33], [.25, 0], [.75, 0], [.75, .25], [.25, .75], [0, .25], [0, .75]];
export function pesosCara(mon, id) {
  const c = CARAS[id]; if (!c) return; const j = indice(mon, 'jaw'), h = indice(mon, 'head'), P = Object.fromEntries(mon.parts.map(p => [p.name, p]));
  const lee = (g, i) => { const si = g.attributes.skinIndex.array, sw = g.attributes.skinWeight.array; let a = 0; for (let k = 0; k < 4; k++) if (si[i * 4 + k] === j) a += sw[i * 4 + k]; return a / 255; };
  if (c.pesos) sueloBoca(P); if (P.mascara) { // la mascara no necesita su propia boca por dentro: tapaba los dientes y brillaba
    const g = P.mascara.geo, u = g.attributes.uv, ix = g.index.array, d = i => u.getX(i) > .55 && u.getY(i) < .30; for (let i = 0; i < ix.length; i += 3) if (d(ix[i]) && d(ix[i + 1]) && d(ix[i + 2])) ix[i + 1] = ix[i + 2] = ix[i]; g.index.needsUpdate = true; }
  // el centro del labio de abajo venia pegado a la cara y dejaba un pico al abrir la boca: ahora baja parejo con la quijada
  if (c.pesos) for (const n of ['cabeza', 'cuerpo']) { const g = P[n].geo, q = g.attributes.position.array, [lo, hi] = c.pesos, yl = c.p.li[1]; for (let i = 0; i < P[n].nv; i++) { const a = lee(g, i); if (a > .004) { const y = q[i * 3 + 1], k = paso(yl - .032, yl - .014, y) * (1 - Math.min(1, Math.abs(q[i * 3]) / .021) ** 1.6); ponPeso(g, i, j, h, paso(lo, hi - (hi - .15) * k, a)); } } }
  if (c.papada) for (const n of ['cabeza', 'cuerpo']) { // la papada baja con la quijada; antes atravesaba la lengua con la boca muy abierta
    const g = P[n].geo, q = g.attributes.position.array, { x, y, z, alto } = c.papada; for (let i = 0; i < P[n].nv; i++) if (q[i * 3 + 1] < alto) { const w = paso(x[0], x[1], Math.abs(q[i * 3])) * paso(y[0], y[1], q[i * 3 + 1]) * paso(z[0], z[1], q[i * 3 + 2]); if (w > lee(g, i) + .004) ponPeso(g, i, j, h, w); } }
  if (c.limpia && P[c.limpia.n]) { // mechones que cruzaban la cabeza y se asomaban por la boca abierta
    const { n, c: o, r } = c.limpia, g = P[n].geo, q = g.attributes.position.array, ix = g.index.array, d = (a, b, e, u, v) => { let t = 0; for (let k = 0; k < 3; k++) t += ((q[a * 3 + k] * (1 - u - v) + q[b * 3 + k] * u + q[e * 3 + k] * v - o[k]) / r[k]) ** 2; return t < 1; };
    for (let i = 0; i < ix.length; i += 3) for (const [u, v] of LIM) if (d(ix[i], ix[i + 1], ix[i + 2], u, v)) { ix[i + 1] = ix[i + 2] = ix[i]; break; } g.index.needsUpdate = true; }
  for (const n of c.copia || []) if (P[n]) { // la mascara de oro se mueve igual que la cara que cubre
    const g = P[n].geo, q = g.attributes.position.array, H = P.cabeza.geo, r = H.attributes.position.array; for (let i = 0; i < P[n].nv; i++) { let b = 9, m = 0; for (let k = 0; k < r.length; k += 3) { const x = q[i * 3] - r[k], y = q[i * 3 + 1] - r[k + 1], z = q[i * 3 + 2] - r[k + 2], e = x * x + y * y + z * z; if (e < b) { b = e; m = k / 3; } } ponPeso(g, i, j, h, lee(H, m)); } }
  if (c.mascara) for (const [n, s] of [['mascara_risa', 1], ['mascara_llanto', -1]]) if (P[n]) { // quijada de muñeco: se separa por la rendija de la boca
    const g = P[n].geo, q = g.attributes.position.array, { cy, e } = c.mascara; for (let i = 0; i < P[n].nv; i++) { const x = Math.abs(q[i * 3]) / e, y = (q[i * 3 + 1] - cy) / e, u = x / .36, ym = -.60 + s * (.17 * Math.min(u, 1.4) ** 2 - .05), f = .012 + .30 * paso(.30, .55, x); ponPeso(g, i, j, h, paso(f, -f, y - ym) * paso(.66, .34, x)); } }
}

const NU = 13, NV = 7, FI = [...Array(NU)].map((_, i) => (i / (NU - 1) * 2 - 1) * 88 * D), SF = FI.map(Math.sin), CF = FI.map(Math.cos), lin = c => { const q = new THREE.Color(c); return [q.r, q.g, q.b].map(v => Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055))); };
class Parpados { // casquetes que cierran sobre el ojo, con su canto
  constructor(ojos, hi) {
    this.o = ojos; const f = NV + 2, n = ojos.length * 2 * f * NU, P = this.P = new Float32Array(n * 3), N = this.N = new Float32Array(n * 3), C = new Uint8Array(n * 4), SI = new Uint8Array(n * 4), SW = new Uint8Array(n * 4), I = []; let o = 0;
    for (const e of ojos) { const a = lin(e.piel), b = lin(e.borde); e.cg = Math.cos(e.gi * D); e.sg = Math.sin(e.gi * D); e.cr = Math.cos(e.ro * D); e.sr = Math.sin(e.ro * D); for (const up of [1, -1]) { const b0 = o; for (let v = 0; v < f; v++) for (let u = 0; u < NU; u++) { const m = paso(up > 0 ? .62 : .72, 1, Math.min(1, v / NV)); for (let k = 0; k < 3; k++) C[o * 4 + k] = mez(a[k], b[k], m); C[o * 4 + 3] = e.ru || (e.metal ? 78 : 118); SI[o * 4] = hi; SW[o * 4] = 255; if (v < f - 1 && u < NU - 1) { const q = b0 + v * NU + u; if (up > 0) I.push(q, q + NU, q + 1, q + 1, q + NU, q + NU + 1); else I.push(q, q + 1, q + NU, q + 1, q + NU + 1, q + NU); } o++; } } }
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('vcol', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4, false)); g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4, true)); g.setIndex(I); g.attributes.position.setUsage(THREE.DynamicDrawUsage); g.attributes.normal.setUsage(THREE.DynamicDrawUsage);
    for (const e of ojos) this.pon(e, 0, 0, 0, 1); g.computeBoundingSphere();
  }
  // pa cierra el de arriba, pb sube el de abajo, ti los inclina hacia la nariz (enojo) o hacia afuera (pena), z agranda
  pon(e, pa, pb, ti, z) {
    const up0 = mez(e.a, e.ci, pa), lo0 = mez(e.b, e.ci, pb), s = e.s; let o = this.o.indexOf(e) * 2 * (NV + 2) * NU; const P = this.P, N = this.N, TI = ti * 17 * s;
    for (const up of [1, -1]) for (let v = 0; v < NV + 2; v++) for (let u = 0; u < NU; u++) {
      let a = up0 + TI * SF[u], b = lo0 + TI * .55 * SF[u]; if (a < b) { const m = (a + b) / 2; a = b = m; } const t = Math.min(1, v / NV), th = mez(up * 104, up > 0 ? a : b, t) * D, w = v > NV, k = z * (w ? .93 : 1 + .035 * Math.exp(-(((1 - t) / .16) ** 2)) + (e.pest && up > 0 && v === NV ? .07 : 0));
      const nx = SF[u], ny = CF[u] * Math.sin(th), nz = CF[u] * Math.cos(th); let x = nx * e.r[0] * k, y = ny * e.r[1] * k, q = nz * e.r[2] * k; const X = x * e.cr - y * e.sr, Y = x * e.sr + y * e.cr; P[o * 3] = e.c[0] + X * e.cg + q * e.sg; P[o * 3 + 1] = e.c[1] + Y; P[o * 3 + 2] = e.c[2] - X * e.sg + q * e.cg;
      const A = w ? nx * .3 : nx, B = w ? -up : ny, G = w ? .4 : nz, XA = A * e.cr - B * e.sr, YA = A * e.sr + B * e.cr; N[o * 3] = XA * e.cg + G * e.sg; N[o * 3 + 1] = YA; N[o * 3 + 2] = -XA * e.sg + G * e.cg; o++;
    }
  }
  listo() { this.g.attributes.position.needsUpdate = true; this.g.attributes.normal.needsUpdate = true; }
}
function mallaLengua(l, j) { // lengua sencilla sobre la quijada
  const A = 12, B = 9, n = A * B, P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Uint8Array(n * 4), SI = new Uint8Array(n * 4), SW = new Uint8Array(n * 4), I = [], a = lin(l.c0), b = lin(l.c1);
  for (let i = 0; i < A; i++) for (let k = 0; k < B; k++) { const t = 1 - (1 - i / (A - 1)) ** 1.8, an = k / (B - 1) * Math.PI * 2, w = l.w * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - .35) / .65) ** 2.6)) * mez(1.05, 1, t), h = l.h * Math.sqrt(Math.max(0.0001, 1 - Math.max(0, (t - .7) / .3) ** 2.5)), o = i * B + k, sx = Math.sin(an), cy = Math.cos(an); P[o * 3] = sx * w; P[o * 3 + 1] = l.y + cy * h * (cy > 0 ? 1 - .35 * Math.exp(-((sx / .22) ** 2)) : .8) + .003 * Math.sin(t * Math.PI); P[o * 3 + 2] = mez(l.z0, l.z1, t); N[o * 3] = sx * .5; N[o * 3 + 1] = cy; N[o * 3 + 2] = .1 + .6 * paso(.70, 1, t); for (let q = 0; q < 3; q++) C[o * 4 + q] = mez(a[q], b[q], paso(.05, .75, t)); C[o * 4 + 3] = 96; SI[o * 4] = j; SW[o * 4] = 255; if (i < A - 1 && k < B - 1) I.push(o, o + B, o + 1, o + 1, o + B, o + B + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('vcol', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4, false)); g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4, true)); g.setIndex(I); g.computeBoundingSphere(); return g;
}
// arma párpados y lengua; devuelve lo que Cara necesita para moverlos
export function armaCara(id, mon, cu, meshes, add, vcolMat, U) {
  const c = CARAS[id]; if (!c) return null; const h = indice(mon, 'head'), j = indice(mon, 'jaw'); cu.uJw.value = j; let ojos = c.ojos.map(e => ({ ...e, s: e.c[0] > 0 ? 1 : -1, ro: e.ro * (e.c[0] > 0 ? 1 : -1) })); if (c.espejo) ojos.push({ ...ojos[0], m: 'ojoR', c: [-ojos[0].c[0], ojos[0].c[1], ojos[0].c[2]], s: -1, gi: -ojos[0].gi, ro: -ojos[0].ro });
  const K = [ojos.filter(e => !e.metal), ojos.filter(e => e.metal)], P = K.filter(o => o.length).map((o, i) => { const p = new Parpados(o, h), m = add(p.g, vcolMat({ cu, side: THREE.DoubleSide, metal: o[0].metal ? .85 : 0, liso: 1 }), 'parpados' + i); m.receiveShadow = true; for (const e of o) e.p = p; return p; });
  let le = null; if (c.lengua) { const l = c.lengua, me = l.malla ? meshes[l.malla] : add(mallaLengua(l, j), vcolMat({ cu, side: THREE.DoubleSide, liso: 1 }), 'lengua'); if (me) { const at = me.geometry.attributes.position; le = { at, b: new Float32Array(at.array), l, v: -1 }; } }
  return { c, ojos, P, le, U, farol: { value: 1 } };
}

// ---- lo que se puede mover en una cara: de 0 a 1 (o de -1 a 1). Sin lado, vale para los dos
const DOS = ['ci', 'ce', 'pa', 'pb', 'so', 'mu', 'gr', 'me'], UNO = ['fr', 'ti', 'an', 'li', 'ja', 'jx', 'ld', 'gx', 'gy', 'le', 'or', 'al', 'pe', 'lu'], CL = [...DOS.flatMap(k => [k + 'L', k + 'R']), ...UNO], IX = Object.fromEntries(CL.map((k, i) => [k, i])), NC = CL.length;
const RAP = new Float32Array(NC).fill(24), AMO = new Float32Array(NC).fill(.85); for (const [ks, w, z] of [[['pa', 'pb'], 46, .95], [['ti'], 30, 1], [['ja'], 30, .72], [['jx', 'ld'], 34, .42], [['gx', 'gy'], 40, .95], [['le'], 13, .55], [['or', 'al'], 17, .5], [['pe'], 10, .6], [['lu'], 18, .8], [['so', 'mu', 'gr', 'me', 'an', 'li'], 26, .68]]) for (const k of ks) for (const q of DOS.includes(k) ? [k + 'L', k + 'R'] : [k]) { RAP[IX[q]] = w; AMO[IX[q]] = z; }
const compila = o => { const v = new Float32Array(NC), m = new Uint8Array(NC); for (const k in o) for (const q of DOS.includes(k) ? [k + 'L', k + 'R'] : [k]) { if (!(q in IX)) throw new Error('gesto ' + k); if (DOS.includes(k) && (k + (q.endsWith('L') ? 'L' : 'R')) in o && q !== k) { if (o[q] !== undefined) { v[IX[q]] = o[q]; m[IX[q]] = 1; continue; } } v[IX[q]] = o[k]; m[IX[q]] = 1; } return { v, m }; };
const espejo = g => { const v = new Float32Array(g.v), m = new Uint8Array(g.m); for (const k of DOS) { const a = IX[k + 'L'], b = IX[k + 'R']; v[a] = g.v[b]; v[b] = g.v[a]; m[a] = g.m[b]; m[b] = g.m[a]; } for (const k of ['jx', 'ld', 'gx']) v[IX[k]] = -v[IX[k]]; return { v, m }; };
const cache = {};
export function tabla(id) { if (cache[id]) return cache[id]; const t = {}, p = PROPIOS[id] || {}; for (const n of new Set([...Object.keys(GESTOS), ...Object.keys(p)])) { t[n] = compila({ ...GESTOS[n], ...p[n] }); t[n + '_'] = espejo(t[n]); } return cache[id] = t; }

export class Cara {
  constructor(ch, rig) {
    const k = this.k = ch.caraK; this.c = k.c; this.id = ch.name; this.ch = ch; this.cu = ch.cu; this.rig = rig; this.g = tabla(ch.name); this.x = new Float32Array(NC); this.v = new Float32Array(NC); this.t = new Float32Array(NC); this.x[IX.lu] = 1; this.T = Math.random() * 20;
    this.an = { foco: 1 }; this.am = {}; this.ev = null; this.pp = rnd(1, 3); this.pt = 9; this.sx = 0; this.sy = 0; this.st = 0; this.mx = 0; this.my = 0; this.rie = 0; this.jad = 0; this.mar = 0; this.tem = 0; this.vuelta = 0;
    const e = .001 * k.c.esc, p = k.c.p; this.H = []; PT.forEach((n, i) => { for (const s of [1, -1]) { const [x, y, z, r] = p[n], q = i * 2 + (s < 0 ? 1 : 0); this.cu.uGc.value[q].set(x * s, y, z, 1 / (r * r)); this.cu.uGd.value[q].set(0, 0, 0, LADO[n] || 0); const f = (k.c.k && (k.c.k[n + (s > 0 ? 'L' : 'R')] || k.c.k[n])) || [1, 1, 1]; this.H.push({ n, s, q, f: f.map(v => v * e) }); } });
    ['na', 'fr'].forEach((n, i) => { const [x, y, z, r] = p[n], q = 14 + i; this.cu.uGc.value[q].set(x, y, z, 1 / (r * r)); this.cu.uGd.value[q].set(0, 0, 0, 1); const f = (k.c.k && k.c.k[n]) || [1, 1, 1]; this.H.push({ n, s: 0, q, f: f.map(v => v * e) }); });
    rig.jmin = k.c.jn;
    // La máscara y la cara de Neferkal comparten la misma expresión esculpida.
    this.formas = [];
    for (const m of [ch.meshes.cabeza, ch.meshes.mascara]) {
      const i = m?.morphTargetDictionary?.[ch.name === 'lobo' ? 'grunido' : 'sentencia'];
      if (i !== undefined) this.formas.push([m.morphTargetInfluences, i]);
    }
  }
  // animo de fondo: { nombre: cuanto }. Se mezcla despacio
  animo(o) { this.an = o; }
  // gesto pasajero. d dura, a entra, s sale, f fuerza, lado -1 lo voltea, tras espera
  gesto(n, { d = .5, a = .05, s = .22, f = 1, lado = 1, tras = 0, sigue = null, pri = 0 } = {}) { const g = this.g[lado < 0 ? n + '_' : n]; if (!g) return; const e = { n, g, d, a, s, f, t: -tras, sigue, pri }; if (tras) { this.cola = e; return; } if (this.manda(pri)) return; this.ev = e; this.cola = null; }
  manda(p) { const e = this.ev; return e && e.pri > p && e.t < e.d - e.s; } // el gesto en curso pesa mas
  suelta() { this.ev = null; this.cola = null; }
  mira(x, y) { this.mx = x; this.my = y; }
  seco() { this.x.set(this.t); this.v.fill(0); } // sin transicion
  update(dt, P, K, movimiento, tiempo) {
    const T = this.T += dt, t = this.t, x = this.x, g = this.g, am = this.am; t.fill(0); t[IX.lu] = 1; const q0 = 1 - Math.exp(-dt * 7);
    for (const n in this.an) if (!(n in am)) am[n] = 0; for (const n in am) { am[n] += ((this.an[n] || 0) - am[n]) * q0; if (am[n] < .003 && !this.an[n]) { delete am[n]; continue; } const e = g[n]; if (e) for (let i = 0; i < NC; i++) if (e.m[i]) t[i] += (i === IX.lu ? e.v[i] - 1 : e.v[i]) * am[n]; }
    if (this.cola) { this.cola.t += dt; if (this.cola.t >= 0 && !this.manda(this.cola.pri)) { this.ev = this.cola; this.ev.t = 0; this.cola = null; } }
    let w = 0; const E = this.ev; if (E) { E.t += dt; w = E.f * Math.min(paso(0, E.a, E.t + 1e-4), 1 - paso(E.d - E.s, E.d, E.t)); for (let i = 0; i < NC; i++) if (E.g.m[i]) t[i] = mez(t[i], E.g.v[i], w); if (E.t >= E.d) { this.ev = null; if (E.sigue) E.sigue(); } }
    const act = E ? E.n : '', ri = (act === 'risa' || act === 'triunfo' ? w : 0) + (am.risa || 0), ja = Math.max(am.cansancio || 0, act === 'jadeo' ? w : 0), ma = Math.max(am.mareo || 0, act === 'mareo' ? w : 0);
    if (ri > .02) { const o = Math.sin(T * 37), u = Math.sin(T * 5.1); t[IX.ja] += (.26 * o + .10 * u) * ri; t[IX.meL] += .22 * o * ri; t[IX.meR] += .22 * o * ri; P[K.hpit] += (-5 + 2.6 * o) * ri; P[K.shrug] += (3 + 3 * o) * ri; P[K.spit] += (-2 + 1.6 * o) * ri; }
    if (ja > .02) { const o = Math.sin(T * 5.2); t[IX.ja] += .16 * o * ja; t[IX.le] += .22 * o * ja; }
    if (ma > .02) { t[IX.gx] = mez(t[IX.gx], Math.cos(T * 7.4), ma); t[IX.gy] = mez(t[IX.gy], .8 * Math.sin(T * 7.4), ma); t[IX.jx] += .5 * Math.sin(T * 3.1) * ma; t[IX.paL] += .22 * Math.sin(T * 2.3) * ma; t[IX.paR] += .22 * Math.sin(T * 2.3 + 2) * ma; t[IX.lu] *= 1 - ma * (.45 + .35 * Math.sin(T * 19) * Math.sin(T * 7)); }
    if (/^dolor|aprieta|esfuerzo/.test(act)) { const o = Math.sin(T * 71) * .05 * w; t[IX.ciL] += o; t[IX.ciR] -= o; t[IX.muL] += o; t[IX.muR] += o; }
    // mirada: busca al otro, con brincos pequeños
    if (!ma) { this.st -= dt; if (this.st < 0) { this.st = rnd(.35, 1.5); const k = Math.random() < .25 ? .5 : .16; this.sx = rnd(-k, k); this.sy = rnd(-k, k) * .6; } const k = 1 - Math.min(1, w * (E && E.g.m[IX.gx] ? 1 : .3)); t[IX.gx] += (this.mx + this.sx) * k; t[IX.gy] += (this.my + this.sy) * k; }
    // parpadeo; el ojo golpeado se queda a medio cerrar
    this.pp -= dt; if (this.pp < 0) { this.pt = 0; this.pp = Math.random() < .16 ? .24 : rnd(1.6, 4.6); } let bl = 0; if (this.pt < .30) { this.pt += dt; bl = paso(0, .05, this.pt) * (1 - paso(.09, .24, this.pt)); }
    const dn = this.cu.uDan.value; for (const [i, d] of [[IX.paL, dn.x], [IX.paR, dn.y]]) t[i] = Math.max(t[i] + paso(.30, .85, d) * .42 * (1 - Math.max(0, t[i])), Math.min(1, bl * 1.02 + t[i] * .2)); for (const [i, d] of [[IX.pbL, dn.x], [IX.pbR, dn.y]]) t[i] += paso(.30, .85, d) * .30;
    movimiento?.rostro?.(tiempo, t, IX, P, K);
    const h = Math.min(dt, .05), nn = Math.max(1, Math.ceil(h / .009)), hh = h / nn, V = this.v; for (let r = 0; r < nn; r++) for (let i = 0; i < NC; i++) { const f = RAP[i]; V[i] = (V[i] + f * f * (t[i] - x[i]) * hh) / (1 + 2 * AMO[i] * f * hh + f * f * hh * hh); x[i] += V[i] * hh; }
    this.pinta(P, K, w);
  }
  pinta(P, K, w = 0) {
    const x = this.x, c = this.c, G = this.cu.uGd.value, v = k => x[IX[k]], fr = v('fr'), an = v('an'), anP = Math.max(0, an), anN = Math.max(0, -an), li = v('li'), ld = v('ld'), jx = v('jx'), cr = this.k.ojos;
    if (this.formas.length) {
      const gesto = cl(.36 * fr + .32 * (v('grL') + v('grR')), 0, 1);
      for (const [pesos, i] of this.formas) pesos[i] = gesto;
    }
    for (const h of this.H) {
      const L = h.s >= 0 ? 'L' : 'R', s = h.s, f = h.f; let a = 0, b = 0, z = 0; const so = s ? v('so' + L) : 0, mu = s ? v('mu' + L) : 0, gr = s ? v('gr' + L) : (v('grL') + v('grR')) / 2, me = s ? v('me' + L) : 0, ci = s ? v('ci' + L) : (v('ciL') + v('ciR')) / 2, ce = s ? v('ce' + L) : (v('ceL') + v('ceR')) / 2, pa = s ? v('pa' + L) : 0;
      if (h.n === 'bI') { a = -5.5 * fr * s; b = 9.5 * ci - 2 * fr + .6 * ce; z = 3 * fr + 1.2 * Math.abs(ci); } else if (h.n === 'bE') { a = -1.2 * fr * s; b = 9.5 * ce + 1.5 * ci; z = .8 * fr; } else if (h.n === 'me') { a = (1.6 * so + 1 * me) * s + 6 * ld; b = 7.5 * me + 5 * so + 2 * gr - 2.5 * mu; z = 5 * me + 3 * so - 1.5 * anN; }
      else if (h.n === 'ls') { a = (1.4 * gr + 2.4 * so - 3 * anN + 1.5 * anP) * s + 9 * ld; b = 8.5 * gr + 1.8 * so - 1.2 * mu; z = 2 * gr + 4.5 * anN - 1.2 * anP; } else if (h.n === 'co') { a = (7.5 * so + 3.5 * mu + 6 * anP - 9 * anN) * s + 9 * ld + 4 * jx; b = 9.5 * so - 9.5 * mu + 2.2 * gr; z = -4 * so - 2 * mu - 3 * anP + 4 * anN; }
      else if (h.n === 'li') { a = (-2.5 * anN + 1.5 * anP) * s + 7 * ld + 3 * jx; b = -6.5 * li + 1.2 * so; z = 1.2 * li + 4 * anN - 1 * anP; } else if (h.n === 'oS') { b = 4 * Math.max(0, -pa) - 1.6 * Math.max(0, pa); z = 1.2 * Math.max(0, -pa); } else if (h.n === 'na') { a = 5 * ld; b = 3.2 * gr; z = -1.2 * gr; } else { b = 2.5 * (ci + ce) * .5; }
      const g = G[h.q]; g.x = a * f[0]; g.y = b * f[1]; g.z = z * f[2];
    }
    // ojos y párpados
    for (const e of cr) { const L = e.s > 0 ? 'L' : 'R', pa = v('pa' + L), pb = v('pb' + L), ab = cl(-pa, 0, 1), gz = 1 + .12 * ab, u = e.u; e.p.pon(e, cl(pa, -.8, 1.04), cl(pb, -.4, 1), cl(v('ti'), -1.3, 1.3), gz); if (u) { const gx = cl(v('gx'), -1.2, 1.2), gy = cl(v('gy'), -1.2, 1.2); if (c.giro && !e.metal) { const y = gx * 24 * D / 2, p = -gy * 18 * D / 2, cy = Math.cos(y), sy = Math.sin(y), cp = Math.cos(p), sp = Math.sin(p); u.uOjQ.value.set(sp * cy, cp * sy, -sp * sy, cp * cy); } else { u.uOjT.value.set(gx * e.r[0] * (c.mira || .10), gy * e.r[1] * (c.mira || .10), e.av || 0); u.uOjQ.value.set(0, Math.sin(e.gi * D / 2), 0, Math.cos(e.gi * D / 2)); } u.uOjE.value = gz * (e.ez || 1); u.uOjL.value = c.luz ? Math.max(.02, v('lu')) : cl(.45 + .55 * v('lu'), .5, 1.5); } } for (const p of this.k.P) p.listo();
    // quijada, orejas, lengua, crin y aletas
    const jw = v('ja'), jd = jw > 0 ? jw * c.ja : -jw * c.jn; P[K.jaw] = cl(Math.max(0, P[K.jaw]) * c.jk * (1 - .65 * Math.min(1, w)) + jd, c.jn, c.ja * 1.12); this.rig.jy = jx * 9 * D; this.rig.jz = -jx * 4 * D; P[K.ear] += v('or') * 42;
    const l = this.k.le; if (l) { const e = cl(v('le'), 0, 1.15); if (Math.abs(e - l.v) > .004) { l.v = e; const a = l.at.array, b = l.b, { y, z0, z1, zt, alto, rho, largo } = l.l, L = z1 - z0 + e * largo, at = zt - z0; // avanza, sube sobre los dientes y se dobla hacia abajo
      for (let i = 0; i < a.length; i += 3) { const s = (b[i + 2] - z0) / (z1 - z0); if (s <= 0) continue; const q = s * L, dy = b[i + 1] - y; let Y = y + alto * Math.min(1, e * 1.6) * paso(0, at, q), Z = z0 + q, th = 0; if (q > at) { th = Math.min((q - at) / rho, 1.42); const r = q - at - th * rho; Z = zt + rho * Math.sin(th) + r * Math.cos(th); Y -= rho * (1 - Math.cos(th)) + r * Math.sin(th); } a[i] = b[i] * (1 + .14 * e * s); a[i + 1] = Y + dy * Math.cos(th); a[i + 2] = Z + dy * Math.sin(th); } l.at.needsUpdate = true; } }
    this.luz = Math.max(.05, v('lu')); if (this.k.farol) this.k.farol.value = .25 + .75 * this.luz; if (this.k.U) { const a = v('al'); this.k.U.value = this.k.c.aletas ? (a > 0 ? mez(-.38, .10, a) : mez(-.38, -1.1, -a)) : v('pe'); }
  }
}
