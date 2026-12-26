// Lo que acompaña a Tizón: siete anillos de fuego que cuentan su vida, la lumbre del cuello, las brasas de la calabaza y su vuelo
import * as THREE from 'three';
import { matAro, llama, cuadro } from './lumbre.js';
import { K } from './rig.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (x, a, b) => x < a ? a : x > b ? b : x, io = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, rnd = (a, b) => a + Math.random() * (b - a), PI2 = Math.PI * 2;
export const NAN = 7; const GT = new THREE.TorusGeometry(1, .082, 8, 44), E0 = new THREE.Color('#ff3c08'), E1 = new THREE.Color('#0a68ff'), NEGRO = new THREE.Color(0, 0, 0), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), eu = new THREE.Euler(), v0 = V(), v1 = V(), v2 = V();
class Aro {
  constructor(g, i) {
    this.i = i; this.sem = i * .37 + .11; this.m = new THREE.Mesh(GT, new THREE.MeshStandardMaterial({ color: '#4a3f39', metalness: .88, roughness: .46, envMapIntensity: 1.2, emissive: '#000000' })); this.m.castShadow = true; this.f = cuadro(matAro({ sem: this.sem }), 7); g.add(this.m, this.f); this.p = V(); this.v = V(); this.w = V(); this.on = 1; this.k = 1; this.a = i / NAN * PI2; this.cal = 1; this.t = 0; this.fl = 0; this.s = 1; this.bote = 0;
  }
}
// el camino por donde va a pasar el caballo: dos hileras de lumbre que se prenden desde el fondo hacia quien juega
export class Surco {
  constructor(scene, fx) { this.fx = fx; this.g = new THREE.Group(); this.L = []; for (let i = 0; i < 10; i++) for (const s of [-1, 1]) { const m = llama({ s: [.075, .15], anc: .8, sem: i * .31 + s * .17 + .5, k: 0 }); m.userData.i = i; m.userData.s = s; m.userData.k = 0; this.L.push(m); this.g.add(m); } scene.add(this.g); this.g.visible = false; this.on = 0; }
  pone(x, z0, z1, frio = 0) { this.on = 1; this.g.visible = true; for (const m of this.L) { const { i, s } = m.userData; m.position.set(x + s * .25, .12, z0 + (z1 - z0) * i / 9); m.userData.k = 0; m.material.uniforms.k.value = 0; m.material.uniforms.uFrio.value = frio; } }
  va(q) { for (const m of this.L) { const d = m.userData, k = cl((q * 1.6 - d.i / 10) * 7, 0, 1); d.k = k * (.95 + .25 * q); m.material.uniforms.k.value = d.k; } }
  apaga() { if (!this.on) return; this.on = 0; this.fx.job(.55, u => { if (this.on || !this.g.parent) return; for (const m of this.L) m.material.uniforms.k.value = m.userData.k * (1 - u); if (u >= 1) this.g.visible = false; }); }
  quita() { this.g.parent && this.g.parent.remove(this.g); for (const m of this.L) m.material.dispose(); }
}
export class Jinete {
  // yo: lo maneja quien juega y se ve de espaldas; los anillos van chicos y bajos para no tapar al rival
  constructor(actor, { scene, cam, fx = null, yo = false, son = {} } = {}) {
    this.A = actor; this.cam = cam; actor.jin = this; this.fx = fx; this.yo = yo; this.son = son; this.g = new THREE.Group(); scene.add(this.g); this.c = V(); this.ini = 1; this.n = NAN; this.gi = rnd(0, 6); this.fu = 0; this.fuT = 0; this.t = 0; this.fl = 0; this.tiem = 0; this.vis = 1; this.lev = 1; this.pv = V(); this.vel = V(); this.ganas = 1; this.an = 1;
    this.aros = Array.from({ length: NAN }, (_, i) => new Aro(this.g, i)); const cu = actor.ch.cu; this.lum0 = actor.ch.lum0 ? actor.ch.lum0.clone() : cu.uLum.value.clone(); const me = actor.ch.meta; this.pc = V(...me.cuello).sub(actor.rig.h.neck);
    this.cue = llama({ s: [.17, .27], anc: .74, sem: .31 }); this.cu2 = llama({ s: [.10, .17], anc: .7, sem: .77 }); this.cor = llama({ s: [.075, .11], anc: .8, sem: .53, k: .6 }); this.g.add(this.cue, this.cu2, this.cor); this.vu = null;
  }
  get ks() { return this.A.rig.k * this.A.rig.s; }
  // cuantos quedan encendidos; de donde vino el golpe decide cual se apaga
  fija(n, p = null) {
    n = cl(Math.ceil(n), 0, NAN);
    const antes = this.vivos.length;
    // Un solo chasquido por golpe aunque se apaguen varios aros a la vez.
    // Cada uno conserva su trayectoria. La entrada sigue sonando en pasos.
    for (let i = antes; i > n; i--) this.apaga(p, i === n + 1);
    for (let i = antes; i < n; i++) this.prende(i === n - 1);
    this.n = n;
  }
  get vivos() { return this.aros.filter(a => a.on); }
  apaga(p, sonar = true) {
    const L = this.vivos; if (!L.length) return; let m = L[0], b = -9; for (const a of L) { const q = Math.abs(Math.sin(a.a)) + .35 * Math.cos(a.a) + (p ? -.5 * Math.abs(a.p.x - p.x) : 0); if (q > b) { b = q; m = a; } } m.on = 0; m.t = 0; m.fl = 1.5; m.bote = 0; const s = Math.sign(m.p.x - this.c.x) || 1, k = this.ks; m.v.set(s * rnd(.5, 1.0), rnd(1.1, 1.7), (this.yo ? -.2 : .45) + rnd(-.2, .2)).multiplyScalar(k); m.w.set(rnd(-6, 6), rnd(-5, 5), rnd(-9, 9)); this.fl = 1; this.tiem = 0;
    if (this.fx) { const f = this.fx, c = m.p; f.add.add({ cell: 1, pos: c.clone(), s: .16, s1: .46 * k, a: rnd(0, 6), life: .16, c: '#ffb050', b: 1.3, zo: .1, es: 1 }); f.add.add({ cell: 2, pos: c.clone(), s: .14, s1: .62 * k, life: .26, c: '#ff7a20', b: .7, es: 1 }); for (let i = 0; i < 16 * f.lowq; i++) { const a = rnd(0, 6.28); f.add.add({ cell: 5, pos: c.clone().add(V(Math.cos(a) * .11 * k, Math.sin(a) * .11 * k, 0)), v: V(Math.cos(a) * rnd(.6, 2.2), Math.sin(a) * rnd(.6, 2.2) + .8, rnd(-.4, .8)), g: 6, dr: .8, s: rnd(.012, .022), life: rnd(.3, .7), c: Math.random() < .7 ? '#ff8a2a' : '#ffd27a', b: 2.6, streak: .7, floor: .02 }); } for (let i = 0; i < 8 * f.lowq; i++) f.alp.add({ cell: i % 2 ? 3 : 4, pos: c.clone().add(V(rnd(-.08, .08), rnd(-.06, .1), 0)), v: V(rnd(-.2, .2), rnd(.3, .8), rnd(-.1, .2)), dr: 1.2, s: .07, s1: rnd(.22, .40), a: rnd(0, 6), va: rnd(-1, 1), life: rnd(.7, 1.3), wait: rnd(0, .10), c: '#2c2624', al: .5, in: .15 }); }
    if (sonar) this.son.apaga?.(L.length - 1);
  }
  prende(sonar = true) { const a = this.aros.find(x => !x.on); if (!a) return; const L = this.vivos; a.on = 1; a.t = 0; a.k = 0; a.fl = 1; a.nace = .5; a.s = 0; a.a = L.length ? L[L.length - 1].a + .5 : 0; this.sitio(a, a.p); if (sonar) this.son.prende?.(L.length); }
  // al entrar se prenden uno por uno
  entrada(d = 0) { this.aros.forEach((a, i) => { a.on = 0; a.t = 9; a.s = 0; a.k = 0; a.f.visible = a.m.visible = false; a.a = i / NAN * PI2; }); this.esp = Array.from({ length: NAN }, (_, i) => d + i * .115); }
  sitio(a, out) { const y = this.yo, k = this.ks, f = (1 + .10 * this.fu) * this.an, s = Math.sin(a.a), c = Math.cos(a.a), l = this.lev; return out.set(this.c.x + s * (y ? .56 : .84) * k * f, this.c.y + ((y ? .90 : 1.24) - c * (y ? .05 : .56) + .035 * Math.sin(this.t * 1.9 + a.i * 1.7)) * k * (.35 + .65 * l), this.c.z + c * (y ? .34 : .60) * k * f); }
  // la calabaza sale volando: ruta(u) da el punto en el mundo; al volver la recibe la mano
  vuela(ruta, dur, { gira = 0, fin = null, al = null, espera = 0 } = {}) { this.vu = { ruta, dur, t: 0, gira, fin, al, espera, x: 0 }; this.rec = 0; this.A.jawAdd = 0; }
  suelta() { this.vu = null; this.A.jawAdd = 0; if (this.A.rig.cal) this.A.rig.cal.v = 0; }
  // los anillos encendidos salen uno por uno contra ese punto y vuelven; avisa en cada golpe
  dispara(to, paso, al, d = .17) { const L = this.vivos.slice().sort((a, b) => a.p.x - b.p.x); L.forEach((a, i) => { a.vu = { t: -i * paso, d, to, al: () => al(i, L.length), a: V() }; }); return L.length; }
  // tirada en la lona: rueda y se queda ahi
  rueda(s = 1) { const h = this.A.headC(V()), k = this.ks, r = .138 * this.A.rig.k, bz = this.A.base.z, z1 = this.yo ? bz - .50 : bz - .42, x1 = s * (this.yo ? .60 : .46), y0 = h.y; this.vuela(u => { const q = 1 - (1 - u) ** 2, y = u < .30 ? y0 + (r - y0) * (u / .30) ** 2 : r + Math.abs(Math.sin((u - .30) / .70 * Math.PI * 2.5)) * .20 * k * (1 - u) ** 2; return v2.set(h.x + (x1 - h.x) * q, y, h.z + (z1 - h.z) * q); }, 1.25, { al: 'suelo' }); this.vu.queda = 1; this.vu.regT = 1.0; }
  // vuelve sola a su mano
  recoge(t = 0) { this.rec = Math.max(.001, t); }
  vuelve(d = .55) { const c = this.A.rig.cal, a = this.A.root.localToWorld(c.vp.clone()); this.vuela(k => { const m = this.A.handPos('L', V()); return V(a.x + (m.x - a.x) * k, a.y + (m.y + .1 - a.y) * k + Math.sin(k * Math.PI) * .55, a.z + (m.z + .1 - a.z) * k); }, d, { gira: -2 }); }
  furia(k) { this.fuT = k; }
  brasa(k = 1) { this.fl = Math.max(this.fl, k); }
  quita() { this.g.parent && this.g.parent.remove(this.g); this.suelta(); for (const a of this.aros) { a.m.material.dispose(); a.f.material.dispose(); } for (const l of [this.cue, this.cu2, this.cor]) l.material.dispose(); }
  update(dt) {
    const cam = this.cam, vis = this.vis, A = this.A, k = this.ks, T = this.t += dt, B = A.root.position; this.g.visible = vis && A.root.visible; if (!this.yo && cam.aspect < 1.1) { const d = Math.abs(cam.position.z - this.c.z), hw = Math.tan(cam.fov * Math.PI / 360) * cam.aspect * d; this.an = cl((hw - .19 * k) / (.84 * k), .60, 1); } else this.an = 1; this.fu += (this.fuT - this.fu) * (1 - Math.exp(-dt * 3)); this.fl *= Math.exp(-dt * 4.2); if (this.ini) { this.c.copy(B); this.pv.copy(B); this.ini = 0; } this.vel.lerp(v0.copy(B).sub(this.pv).multiplyScalar(1 / Math.max(dt, .008)).clampLength(0, 4), 1 - Math.exp(-dt * 9)); this.pv.copy(B); v0.copy(B); v0.y = 0; this.c.lerp(v0, 1 - Math.exp(-dt * 6.5));
    if (this.esp) { for (let i = 0; i < this.esp.length; i++) this.esp[i] -= dt; while (this.esp.length && this.esp[0] <= 0) { this.esp.shift(); const n = this.aros.find(a => !a.on); if (n) { this.prende(); n.a = n.i / NAN * PI2 + this.gi; } } if (!this.esp.length) this.esp = null; }
    // se reparten el circulo entre los que quedan
    this.gi += dt * (.42 + 1.5 * this.fu); const L = this.vivos, N = Math.max(1, L.length); L.forEach((a, i) => { const m = this.gi + i / N * PI2; let d = (m - a.a) % PI2; if (d > Math.PI) d -= PI2; if (d < -Math.PI) d += PI2; a.a += d * (1 - Math.exp(-dt * 3.2)); }); if (L.length > 1) L.sort((p, q) => (p.a % PI2) - (q.a % PI2));
    const fr = A.ch.frio || 0, Ec = fr ? E1 : E0, ult = L.length ? L.reduce((m, a) => Math.abs(Math.sin(a.a)) > Math.abs(Math.sin(m.a)) ? a : m, L[0]) : null, tam = (this.yo ? .060 : .102) * k; if (ult !== this.ult && (!this.ult || !this.ult.on || Math.abs(Math.sin(this.ult.a)) < .35)) this.ult = ult;
    for (const a of this.aros) {
      a.t += dt; a.fl *= Math.exp(-dt * 6); const M = a.m, F = a.f, u = F.material.uniforms; if (a.on) { a.nace = Math.max(0, (a.nace || 0) - dt); a.s += (1 - a.s) * (1 - Math.exp(-dt * 11)); this.sitio(a, v1); if (a.vu) { const q = a.vu; if (q.t < 0) q.a.copy(a.p); q.t += dt; if (q.t > 0) { const u = q.t / q.d; if (u < 1) v1.copy(q.a).lerp(q.to(), u * u); else { if (!q.ya) { q.ya = 1; a.fl = 1.6; q.al(); } v1.lerp(q.to(), Math.max(0, 1 - (u - 1) * .8)); if (u > 2.25) a.vu = null; } a.p.copy(v1); if (this.fx && u < 1.2) this.fx.add.add({ cell: 0, pos: a.p.clone(), s: .13 * k, s1: .02, life: .20, c: '#ff7a20', b: 1.1 }); } } else a.p.lerp(v1, 1 - Math.exp(-dt * 13)); const wx = .30 * Math.sin(T * 1.1 + a.i * 2.1), wy = .42 * Math.sin(T * .83 + a.i * 1.3); qa.copy(cam.quaternion); qb.setFromEuler(eu.set(wx, wy, 0)); M.quaternion.copy(qa).multiply(qb); u.uInc.value.set(Math.cos(wy), Math.cos(wx)); const tb = a === this.ult ? this.tiem : 0, fk = (.78 + .18 * this.fu + .10 * Math.sin(T * 7 + a.i * 3)) * (1 - tb * (.45 + .40 * Math.sin(T * 23) * Math.sin(T * 9.1))) + a.fl * .6 + this.fl * .12; a.k += (fk - a.k) * (1 - Math.exp(-dt * 14)); a.cal = 1; }
      else { a.k *= Math.exp(-dt * 15); a.cal *= Math.exp(-dt * 1.15); if (a.t < 5) { a.v.y -= 7.5 * dt; a.p.addScaledVector(a.v, dt); const r = tam * .12; if (a.p.y < r + tam * .2 && a.v.y < 0) { a.bote++; if (a.bote < 5) this.son.cae && this.son.cae(Math.min(1, -a.v.y / 3)); a.p.y = r + tam * .2; a.v.y *= -.42; a.v.x *= .6; a.v.z *= .6; a.w.multiplyScalar(.5); if (Math.abs(a.v.y) < .25) a.v.set(0, 0, 0); } if (a.bote > 1) { qb.setFromEuler(eu.set(Math.PI / 2 + .02, 0, 0)); M.quaternion.slerp(qb, 1 - Math.exp(-dt * 9)); } else { qb.setFromEuler(eu.set(a.w.x * dt, a.w.y * dt, a.w.z * dt)); M.quaternion.multiply(qb); } a.s = 1 - io(3.6, 4.6, a.t); } else a.s = 0; }
      M.visible = a.s > .01; M.position.copy(a.p); const ta = tam * (a.on && a.vu && a.vu.t > 0 ? 1 + (this.yo ? 1.1 : .5) * io(0, .5, a.vu.t / a.vu.d) * (1 - io(1, 2.2, a.vu.t / a.vu.d)) : 1); M.scale.setScalar(Math.max(.001, ta * a.s)); u.uFrio.value = fr; M.material.emissive.copy(NEGRO).lerp(Ec, cl(a.cal, 0, 1)); M.material.emissiveIntensity = a.on ? .75 + a.fl * 1.5 : 1.5 * a.cal; F.visible = a.k > .03 && a.s > .01; F.position.copy(a.p); const z = ta * 2.0 * a.s * (1 + .10 * this.fu); u.uS.value.set(z, z); u.uZ.value = ta * .9; F.position.y += z * .21; u.k.value = a.k; u.uVi.value.set(cl(-this.vel.x * .16, -.5, .5), 0); }
    // lumbre del cuello: baja cuando trae la cabeza puesta
    for (const l of [this.cue, this.cu2, this.cor]) l.material.uniforms.uFrio.value = fr; if (A.ch.meshes.herraduraL) A.ch.meshes.herraduraL.visible = !(A.out[K.cal] > .5 && A.out[K.cue] < .5 && A.rig.cal.v < .5); const P = A.out, cue = A.rig.cal ? P[K.cue] : 0, cr = A.cara, lu = cr ? cr.luz : 1, fv = this.ganas * (this.yo ? .85 : 1), nk = A.ch.bones.neck, vx = this.vel.x * .22; for (const [q, s, b] of [[this.cue, [.150, .25], 1], [this.cu2, [.088, .165], 1.25]]) { const h = (1 + .55 * this.fu + .35 * this.fl) * (1 - .55 * cue) * (this.yo ? .74 : 1), w = 1 + .25 * this.fu; q.material.uniforms.uS.value.set(s[0] * k * w, s[1] * k * h); nk.localToWorld(q.position.copy(this.pc)); q.position.y += s[1] * k * h * .80; q.material.uniforms.k.value = (.80 + .22 * this.fu + .4 * this.fl) * b * .85 * (1 - .35 * cue) * fv; q.material.uniforms.uVi.value.set(cl(-vx, -.7, .7), 0); }
    // brasas: laten con los gestos; se avivan al reir, con la furia y al recibir un golpe
    const cu = A.ch.cu, la = .80 + .12 * Math.sin(T * 2.7) * Math.sin(T * 1.3 + 1) + .55 * (lu - 1) + .55 * this.fu + 1.0 * this.fl; cu.uLum.value.copy(A.ch.lumC || this.lum0).multiplyScalar(Math.max(.08, la) * (A.ch.lumC ? 1.15 : 1)); if (A.rig.cal) { const h = A.ch.bones.head; h.localToWorld(this.cor.position.copy(A.rig.cal.d).add(v0.set(.075, .115, .035))); const kk = cl(.10 + .55 * (lu - 1.05) + .55 * this.fu + .8 * this.fl, 0, 1.15); this.cor.position.y += .07 * k; this.cor.material.uniforms.k.value = kk; this.cor.visible = kk > .08; this.cor.material.uniforms.uVi.value.set(cl(-vx, -.5, .5), 0); }
    this.vuelo(dt);
  }
  vuelo(dt) {
    const c = this.A.rig.cal, q = this.vu; if (!c) return; if (this.rec > 0 && (this.rec -= dt) <= 0) { this.rec = 0; if (q && q.queda) { this.vuelve(.6); return; } } if (!q) { if (c.v > 0) c.v = Math.max(0, c.v - dt * 4.5); return; } q.t += dt; const u = Math.min(1, q.t / q.dur), p = q.ruta(u); this.A.root.worldToLocal(c.vp.copy(p)); if (q.queda) { // rueda, se para derecha viendo a la camara y regaña a su cuerpo
      const e = 1 - (1 - u) ** 2.4, yw = Math.atan2(this.cam.position.x - p.x, this.cam.position.z - p.z); const jw = Math.max(0, this.A.out[K.jaw]) * Math.PI / 180; this.A.jawAdd = -80; eu.set(e * PI2 * 2 - .10 - jw * .92 * e, yw, .14, 'YXZ'); if (u >= 1) { p.y += Math.sin(jw) * .035 * this.ks; this.A.root.worldToLocal(c.vp.copy(p)); } c.vq.setFromEuler(eu); eu.order = 'XYZ'; if (u >= 1 && (q.regT -= dt) < 0) { q.regT = rnd(.75, 1.25); if (this.A.cara) this.A.cara.gesto(Math.random() < .6 ? 'grito' : 'coraje', { d: .42, a: .06, s: .14, pri: 9 }); this.fl = Math.max(this.fl, .9); this.son.regana && this.son.regana(); }
    } else { q.x += dt * q.gira * 6.28; c.vq.setFromEuler(eu.set(q.x, 0, 0)); } c.vq.premultiply(this.A.root.getWorldQuaternion(qa).invert()); c.v = Math.min(1, c.v + dt * 14); if (this.fx && !q.queda && Math.random() < .8) { const f = this.fx; f.add.add({ cell: 0, pos: p.clone().add(V(rnd(-.06, .06), rnd(-.06, .06), 0)), v: V(rnd(-.2, .2), rnd(.1, .6), 0), s: rnd(.05, .11), s1: .01, life: rnd(.25, .5), c: Math.random() < .6 ? '#ff7a20' : '#ffb850', b: 1.5 }); }
    if (q.al === 'suelo' && u > .30 && !q.ya) { q.ya = 1; this.son.golpe && this.son.golpe(); if (this.fx) this.fx.hit(p.clone(), .7, '#ff8a2a', 0, 'brasa'); } if (u >= 1 && !q.queda && !q.espera) { const f = q.fin; this.vu = null; f && f(); }
  }
}
