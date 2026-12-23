// El caballo de Tizón: espera entre las tumbas, relincha y se encabrita cuando a su jinete le entra la furia, y embiste en su poder
import * as THREE from 'three';
import { buildChar, dropTex } from './look.js';
import { matCrin, tiraCrin, llama } from './lumbre.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), D = Math.PI / 180, cl = (x, a, b) => x < a ? a : x > b ? b : x, io = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, rnd = (a, b) => a + Math.random() * (b - a);
const HUE = ['cadera', 'lomo', 'pecho', 'cue1', 'cue2', 'cab', 'quij', 'oreL', 'oreR', 'braL', 'canL', 'casL', 'musL', 'pieL', 'corL', 'cacL', 'braR', 'canR', 'casR', 'musR', 'pieR', 'corR', 'cacR', 'cola'];
export const FONDO = { x: 2.95, y: -1.1, z: -7.0, yaw: -1.12 };
export class Caballo {
  constructor(ch) {
    this.ch = ch; this.g = new THREE.Group(); this.g.add(ch.root); const b = this.b = ch.bones; this.t = Math.random() * 9; this.x = {}; this.v = {}; this.o = {}; for (const n of HUE) { this.x[n] = 0; this.v[n] = 0; this.o[n] = 0; } this.xz = { cab: 0, cue2: 0, cadera: 0 }; this.y0 = b.cadera.position.y; this.alto = 0; this.est = 'calma'; this.et = 0; this.k = 1.02; ch.root.scale.setScalar(this.k); this.pata = rnd(3, 6); this.vi = V(); this.pp = V();
    const P = (...a) => V(...a).multiplyScalar(.1), sk = ch.skel; this.mc = matCrin({ alt: .34, lar: 3.2 }); this.ml = matCrin({ alt: .42, lar: 3.4 });
    ch.root.add(tiraCrin(sk, [P(0, 21.7, 9.6), P(0, 21.3, 8.3), P(0, 20.0, 6.5), P(0, 18.0, 4.9), P(0, 16.3, 3.4)], [V(0, .9, -.1), V(0, .85, -.5), V(0, .65, -.75), V(0, .6, -.8), V(0, .5, -.9)], ['cab', 'cab', 'cue2', 'cue1', 'pecho'], this.mc, 6, 3));
    ch.root.add(tiraCrin(sk, [P(0, 15.3, -7.7), P(0, 14.6, -8.9), P(0, 12.7, -9.6), P(0, 10.2, -9.9), P(0, 7.6, -9.8)], [V(0, .5, -.9), V(0, .3, -1), V(0, -.1, -1), V(0, -.35, -.9), V(0, -.8, -.6)], ['cola', 'cola', 'cola', 'cola', 'cola'], this.ml, 5, 3));
    this.ll = []; for (const n of ['casL', 'casR', 'cacL', 'cacR']) { const q = llama({ s: [.13, .17], anc: .75, k: .85 }); const d = b[n].userData.t.clone().sub(b[n].userData.h); q.position.copy(d).multiplyScalar(.72).add(V(0, .10, -.05)); b[n].add(q); this.ll.push(q); }
    const so = this.sombra = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.5), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: .75 } }, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float k;varying vec2 v;void main(){float d=length(v);gl_FragColor=vec4(0.,0.,0.,k*smoothstep(1.,.15,d));}' })); so.rotation.set(-Math.PI / 2, 0, Math.PI / 2); so.position.y = .02; so.renderOrder = 1; this.g.add(so);
    for (const n in ch.meshes) { ch.meshes[n].castShadow = false; ch.meshes[n].receiveShadow = false; }
    const cu = ch.cu; cu.uTint.value.setRGB(.86, .92, .92); cu.uRim.value.setRGB(.050, .085, .082); cu.uRimP.value = 2.2; this.lum = cu.uLum.value.clone(); this.enFondo();
  }
  quita() { this.g.parent && this.g.parent.remove(this.g); this.g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); this.ch.skel.dispose(); }
  static async crea(o = {}) { return new Caballo(await buildChar('caballo', { layers: 0, ...o })); }
  enFondo(sc) { if (sc) sc.add(this.g); this.modo = 'fondo'; const F = FONDO; this.g.position.set(F.x, F.y, F.z); this.g.rotation.y = F.yaw; this.sombra.visible = true; this.g.visible = true; this.est = 'calma'; this.et = 0; }
  // se para en dos patas y relincha; avisa cuando cae
  relincha(al = null) { if (this.est === 'alza') return; this.est = 'alza'; this.et = 0; this.cae = al; }
  resopla() { if (this.est === 'calma') { this.est = 'resopla'; this.et = 0; } }
  // embestida: pasa de a hasta b en d segundos, a galope
  embiste(a, b, d, { fin = null, paso = null } = {}) { this.modo = 'carga'; this.a = a.clone(); this.bf = b.clone(); this.dur = d; this.ct = 0; this.fin = fin; this.paso = paso; this.g.visible = true; this.sombra.visible = false; this.g.position.copy(a); this.g.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); this.est = 'galope'; this.et = 0; this.pp.copy(a); }
  pose(o) { for (const n in o) this.o[n] = o[n]; }
  update(dt, brillo = 1) {
    if (!this.g.visible) return; const T = this.t += dt, o = this.o, b = this.b; this.et += dt; for (const n of HUE) o[n] = 0; let r = 0, y = 0, zr = 0, cz = 0, boca = 0, rig = 1;
    if (this.modo === 'carga') { this.ct += dt; const u = Math.min(1, this.ct / this.dur); this.g.position.lerpVectors(this.a, this.bf, u); if (this.paso) this.paso(u, this.g.position); if (u >= 1) { const f = this.fin; this.fin = null; this.g.visible = false; f && f(); } }
    const w = T * 1.35, br = Math.sin(w * 1.6); // respira, mueve la cabeza y las orejas
    if (this.est === 'galope') {
      const f = this.et * 13.5, s = q => Math.sin(f + q), c = q => Math.max(0, Math.sin(f + q)); rig = 3; y = .10 * s(.6); r = -.10 + .13 * s(1.9);
      o.braL = -8 - 46 * s(0); o.canL = 12 + 78 * c(1.5); o.casL = 34 * c(1.3); o.braR = -8 - 46 * s(.55); o.canR = 12 + 78 * c(2.05); o.casR = 34 * c(1.85); o.musL = -4 - 42 * s(2.7); o.pieL = 10 + 42 * c(4.2); o.corL = -8 - 34 * c(4.2); o.musR = -4 - 42 * s(3.2); o.pieR = 10 + 42 * c(4.7); o.corR = -8 - 34 * c(4.7); o.cue1 = 22 + 7 * s(2.2); o.cue2 = 4 + 6 * s(2.4); o.cab = -12 + 6 * s(2.8); boca = 7; o.oreL = o.oreR = -46; o.cola = 52 + 9 * s(1.2);
    } else {
      o.cue1 = 2.2 * br + 3 * Math.sin(T * .37); o.cue2 = 2 * Math.sin(T * .53 + 1); o.cola = 4 + 5 * Math.sin(T * .9); o.cab = 4 * Math.sin(T * .47 + 2) + (Math.sin(T * .31) > .92 ? 9 * Math.sin(T * 7) : 0); o.oreL = 16 * Math.max(0, Math.sin(T * 1.9)) ** 6 - 6; o.oreR = 18 * Math.max(0, Math.sin(T * 1.7 + 2)) ** 6 - 6; cz = .9 * Math.sin(T * .43);
      this.pata -= dt; if (this.pata < 0 && this.est === 'calma') { const u = -this.pata; if (u > 1.5) this.pata = rnd(4, 9); const s = io(0, .3, u) * io(1.5, 1.1, u), g = Math.sin(Math.max(0, u - .25) * 9); o.braL = -26 * s - 12 * g * s; o.canL = 52 * s + 16 * g * s; o.casL = 22 * s; o.cue1 += 8 * s; }
      if (this.est === 'resopla') { const u = this.et, s = io(0, .15, u) * io(1.3, .9, u); o.cab += 16 * s * Math.sin(u * 17); o.cue2 += 9 * s; boca = 9 * s; o.oreL = o.oreR = -34 * s; if (u > 1.3) this.est = 'calma'; }
      if (this.est === 'alza') {
        const u = this.et, ag = io(0, .30, u) * io(.52, .34, u), sube = io(.30, .82, u), baja = io(1.95, 2.32, u), k = sube * (1 - baja), pe = k * Math.sin((u - .8) * 12.5); r = -k * .98 - (u > .8 && u < 1.95 ? .05 * Math.sin((u - .8) * 6) : 0); rig = 2; y = -.06 * ag; o.cola = 48 * k + 10 * k * Math.sin(u * 6);
        o.musL = 30 * k - 8 * ag; o.musR = 22 * k - 8 * ag; o.pieL = 30 * k + 14 * ag; o.pieR = 40 * k + 14 * ag; o.corL = -14 * k - 10 * ag; o.corR = -20 * k - 10 * ag; o.lomo = -7 * k; o.pecho = -6 * k; o.braL = -44 * k + 24 * pe; o.braR = -26 * k - 24 * pe; o.canL = 92 * k + 26 * pe; o.canR = 78 * k - 26 * pe; o.casL = 40 * k; o.casR = 34 * k; o.cue1 = 26 * k + 14 * ag; o.cue2 = 20 * k + 10 * ag; o.cab = 6 * k + 15 * k * Math.sin(u * 11) * io(.7, 1, u); zr = 7 * k * Math.sin(u * 7); boca = 13 * io(.42, .62, u) * io(2.05, 1.8, u); o.oreL = o.oreR = -42 * io(.1, .3, u) * io(2.6, 2.2, u);
        if (u > 2.18 && this.cae) { const f = this.cae; this.cae = null; f(); } if (u > 2.32 && u < 2.62) { const s = Math.sin((u - 2.32) / .3 * Math.PI); y -= .10 * s; o.cue1 += 16 * s; o.braL -= 10 * s; o.braR -= 10 * s; o.canL += 20 * s; o.canR += 20 * s; } if (u > 3.0) this.est = 'calma';
      }
    }
    o.quij = boca; o.cadera = 0; const kk = 1 - Math.exp(-dt * (this.est === 'calma' ? 9 : 26)); for (const n of HUE) { if (n === 'cadera') continue; this.x[n] += (o[n] - this.x[n]) * kk; b[n].rotation.x = this.x[n] * D; } this.xz.cab += ((zr + cz * 3) - this.xz.cab) * kk; b.cab.rotation.z = this.xz.cab * D; b.cue2.rotation.y = this.xz.cab * .8 * D; b.cadera.rotation.x = r; b.pecho.scale.setScalar(1 + .006 * br * rig);
    // las patas de atras no se despegan del suelo
    b.cadera.position.y = this.y0 + y; this.ch.root.updateMatrixWorld(true); if (this.modo !== 'carga') { let m = 9; for (const n of ['cacL', 'cacR', 'casL', 'casR']) { const p = V().copy(b[n].userData.t).sub(b[n].userData.h); b[n].localToWorld(p); m = Math.min(m, p.y - this.g.position.y); } if (m !== 0) { b.cadera.position.y -= m / this.k; this.ch.root.updateMatrixWorld(true); } }
    const gp = this.g.position; this.vi.lerp(V().copy(gp).sub(this.pp).multiplyScalar(-1 / Math.max(dt, .008) * .055), 1 - Math.exp(-dt * 10)); this.pp.copy(gp); const al = this.est === 'alza' || this.est === 'galope' ? 1.35 : 1; this.mc.uniforms.k.value += (al * brillo - this.mc.uniforms.k.value) * .1; this.ml.uniforms.k.value = this.mc.uniforms.k.value; this.mc.uniforms.uVi.value.copy(this.vi); this.ml.uniforms.uVi.value.copy(this.vi).add(V(.05 * Math.sin(T * 1.3), 0, .05 * Math.sin(T * 1.1))); this.ch.cu.uLum.value.copy(this.lum).multiplyScalar((.8 + .2 * Math.sin(T * 2.3) * Math.sin(T * 1.1 + 1)) * (al > 1 ? 1.6 : 1));
  }
  boca(out = V()) { return this.b.cab.localToWorld(out.copy(this.b.cab.userData.t).sub(this.b.cab.userData.h)); }
}
// el caballo se carga una vez y lo usan su arena, la furia y el poder
export const cuadra = { c: null, p: null, trae(o) { return this.p || (this.p = Caballo.crea(o).then(c => { c.g.visible = false; return this.c = c; }).catch(e => { this.p = null; throw e; })); }, suelta() { if (this.c) { this.c.quita(); dropTex(['/caballo_']); } this.c = this.p = null; } };
