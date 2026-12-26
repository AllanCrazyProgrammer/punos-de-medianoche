// Actor: pose actual + movimiento en curso + resortes de impacto + accesorios con inercia
import * as THREE from 'three';
import { Rig, STANCE, KEYS, K, NK, mk, mirrorObj, lerpPose } from './rig.js';
import { LIBRES, MIA } from './guardias.js';
import { Cara } from './cara.js';
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t;
const D = Math.PI / 180, media = g => ((g + 180) % 360 + 360) % 360 - 180; // si un giro se corta a la mitad, regresa por el camino corto
export const ease = {
  lin: t => t, in: t => t * t, in3: t => t * t * t, out: t => 1 - (1 - t) * (1 - t), out3: t => 1 - (1 - t) ** 3, io: t => t * t * (3 - 2 * t),
  back: t => { t = t ** 1.35; return 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2; }, snap: t => 1 - (1 - t) ** 4, hold: () => 0,
  medio: t => (t * t * (3 - 2 * t) + 1 - (1 - t) * (1 - t)) * .5   // arranque menos seco que out
};
// movimiento = lista de [segundos, pose parcial, curva]; lo no indicado vuelve a la guardia
export function mirrorMove(m) { return { ...m, keys: m.keys.map(([t, p, e]) => [t, mirrorObj(p), e]), hand: m.hand === 'l' ? 'r' : m.hand === 'r' ? 'l' : m.hand, side: m.side ? -m.side : m.side }; }

// regreso al reposo: cada parte llega a su tiempo y con su propia inercia. [rapidez, amortiguacion]
const FRE = new Float32Array(NK).fill(11), AMO = new Float32Array(NK).fill(.92);
for (const [ks, f, z] of [[['lx', 'ly', 'lz'], 16, .66], [['rx', 'ry', 'rz'], 14, .66], [['le', 're', 'lr', 'rr', 'lw', 'rw'], 13, .9], [['hyaw', 'hpit', 'hrol'], 14, .80], [['syaw', 'spit', 'srol', 'shrug'], 12, .82], [['px', 'py', 'pz', 'pyaw', 'ppit', 'prol'], 11, .86], [['jaw', 'ear'], 14, 1], [['cal', 'cue'], 12, 1], [['cgi'], 9, 1], [['lfx', 'lfy', 'lfz', 'lfr', 'lfp', 'rfx', 'rfy', 'rfz', 'rfr', 'rfp'], 13, 1]]) for (const k of ks) { FRE[K[k]] = f; AMO[K[k]] = z; }
// partes que conservan su impulso al empezar otro movimiento, para que nada arranque en seco
const INER = ['px', 'py', 'pz', 'pyaw', 'ppit', 'prol', 'syaw', 'spit', 'srol', 'hyaw', 'hpit', 'hrol', 'lx', 'ly', 'lz', 'rx', 'ry', 'rz', 'le', 're', 'shrug', 'jaw'].map(k => [K[k], ['px', 'py', 'pz', 'lx', 'ly', 'lz', 'rx', 'ry', 'rz'].includes(k) ? 3.2 : 420]);
const TRONCO = ['px', 'py', 'pz', 'pyaw', 'ppit', 'prol', 'syaw', 'spit', 'srol', 'hyaw', 'hpit', 'hrol', 'shrug', 'lfx', 'lfy', 'lfz', 'lfp', 'rfx', 'rfy', 'rfz', 'rfp', 'wx', 'wy', 'wz', 'x3'].map(k => K[k]);
const MANO = [['lx', 'ly', 'lz'], ['rx', 'ry', 'rz']];
// Respuesta relativa del cuello, la cadera y los brazos al mismo impulso.
const MOVILIDAD = {
  lobo: [1.05, .98, .93], momia: [.94, .89, 1.35], galvano: [.51, .56, .84],
  farol: [1.07, 1.13, 1.28], vesperia: [1.10, 1.27, .95], umbra: [1.16, .86, 1.20], tizon: [.86, 1, .88]
};
export class Actor {
  constructor(ch, { height, stance = {}, idle = {}, facing = 1, ghost = false }) {
    this.ch = ch; this.rig = new Rig(ch, height); this.root = ch.root; this.facing = facing; this.stance = mk(stance, STANCE); this.idle = { bob: .018, sway: .02, f: 1.5, ...idle };
    this.cur = new Float32Array(this.stance); this.from = new Float32Array(NK); this.tmp = new Float32Array(NK); this.a = new Float32Array(NK); this.b = new Float32Array(NK); this.out = new Float32Array(NK);
    this.move = null; this.mt = 0; this.speed = 1; this.time = Math.random() * 9; this.base = new THREE.Vector3(); this.off = new THREE.Vector3();
    // resortes: [valor, velocidad] de cabeza y torso
    this.sp = {}; for (const k of ['hyaw', 'hpit', 'hrol', 'syaw', 'spit', 'srol', 'px', 'pz', 'py', 'lx', 'ly', 'lz', 'rx', 'ry', 'rz']) this.sp[k] = [0, 0];
    this.vel = new Float32Array(NK); this.v0 = new Float32Array(NK); this.ant = new Float32Array(this.cur); this.gk = 0; this.ka = 0; this.kb = 0; this.gz = null; this.est = null; this.va = 0; this.vb = 0; this.lq = new THREE.Vector4(0, 0, 0, 0); this.w1 = new Float32Array(NK); this.anc = new THREE.Vector3(); this.po = { L: new THREE.Vector3(0, -1, 0), R: new THREE.Vector3(0, -1, 0) };
    this.choque = { p: new THREE.Vector3(), c: new THREE.Vector3(), fijo: false, ex: 0 };
    this.aim = null; this.aimW = 0; this.breath = 1; this.jawAdd = 0; this.earT = 0; this.wind = new THREE.Vector3(); this.pv = new THREE.Vector3(); this.wings = 0; this.wingT = 0; this.ribbons = []; this.lure = null; this.setup();
  }
  setup() {
    const { bones: b, meshes, meta } = this.ch;
    this.cara = this.ch.caraK ? new Cara(this.ch, this.rig) : null;
    const formas = meshes.cuerpo?.morphTargetDictionary;
    if (formas?.tensionL !== undefined && formas.tensionR !== undefined) {
      this.brazos = { pesos: meshes.cuerpo.morphTargetInfluences, l: formas.tensionL, r: formas.tensionR };
    }
    if (b.cadenaL || b.nemesL) {
      this.colgantes = ['L', 'R'].map(lado => new Colgante(b['cadena' + lado] || b['nemes' + lado], !!b.cadenaL));
    }
    if (b.luz0) { this.lure = [0, 1, 2, 3].map(i => ({ b: b['luz' + i], ax: 0, az: 0, vx: 0, vz: 0 })); this.lurePrev = new THREE.Vector3(); this.lureBias = 0; }
    if (b.pelo0) { this.hair = [0, 1, 2].map(i => ({ b: b['pelo' + i], ax: 0, az: 0, vx: 0, vz: 0 })); }
    if (meta.cintas) for (const c of meta.cintas) this.ribbons.push(new Ribbon(this.ch, c));
    if (meshes.ropeHint) { }
  }
  // Las vendas conservan su inercia en coordenadas del mundo. Al cambiar
  // de esquina de golpe, la tela debe partir de los nuevos anclajes.
  reiniciaTela() {
    for (const r of this.ribbons) r.init = false;
    for (const p of this.colgantes || []) {
      p.listo = false;
      p.vx = p.vz = 0;
    }
  }
  play(move, { speed = 1, aim = null, onEnd = null, blend = 0 } = {}) {
    if (this.lu) this.lq.copy(this.lu); // lo que el cuerpo ya se habia lanzado se conserva y se va soltando
    // El seguimiento de la caída se aplica después de muestrear la pose.
    // Partir de la mirada visible al recuperar la guardia o al provocar.
    if (this.move?.derribo) {
      this.cur[K.hyaw] = this.ant[K.hyaw] = this.tmp[K.hyaw];
      this.cur[K.hpit] = this.ant[K.hpit] = this.tmp[K.hpit];
    }
    this.cur[K.root] = media(this.cur[K.root]); this.from.set(this.cur); if (this.ad) for (let i = 0; i < 6; i++) this.from[MAN[i]] += this.ad[i];
    // Al rebotar o encadenar otro golpe se parte de la muñeca real. La IK
    // puede haber separado el guante de la posición escrita en la clave.
    if (this.postura?.pelea && this.move?.golpe) {
      // Conservar también la flexión y el giro si se corta la acción.
      for (let i = 0; i < NK; i++) this.from[i] += this.postura.cambio[i];
    }
    if (this.choque.fijo || this.postura?.pelea && this.move?.golpe) {
      for (const sd of ['L', 'R']) {
        const i = sd === 'L' ? K.lx : K.rx, w = this.rig.wp['hand' + sd];
        this.from[i] = w.x / this.rig.s; this.from[i+1] = w.y / this.rig.s; this.from[i+2] = w.z / this.rig.s;
      }
      this.choque.fijo = false;
    }
    for (const [i, m] of INER) this.v0[i] = clamp(this.vel[i], -m, m); this.move = move; this.mt = 0; this.mspeed = speed; this.aim = aim; this.onEnd = onEnd; this.comp = move.keys.map(([t, p, e], i) => [t, mk(p, move.free ? this.from : this.stance), !i && (e === 'out' || (e === 'snap' && move.hand)) && t < .13 ? ease.medio : ease[e || 'io']]); this.otra = move.hand && move.hand !== 'h' && !move.both && !move.wind ? (move.hand === 'l' ? 3 : 0) : -1; this.tb = move.hand && this.comp[0][0] < .16 ? .19 : 0;
    this.mdur = move.keys[move.keys.length - 1][0]; return this.mdur / speed;
  }
  stop() { if (this.lu) this.lq.copy(this.lu); this.move = null; this.cur[K.root] = media(this.cur[K.root]); this.ant[K.root] = this.cur[K.root]; this.vel[K.root] = 0; }
  tpK = 0; tpZ = null;
  // ---- guardia: ver guardias.js
  ponGuardias(e, mia) { this.est = mia ? { ...e, altaT: e.mia || MIA } : e; this.rig.pu = e.pu; this.base0 = new Float32Array(this.stance); this.gz = null; }
  guardia(z) { // cambia la postura de reposo; el cuerpo va hacia ella solo
    if (this.gz === z || !this.est) return; const g = LIBRES[z] || this.est[z], st = this.stance; this.gz = z; st.set(this.base0); for (const n in g.t) st[K[n]] += g.t[n];
    if (g.abs) { for (const n in g.abs) st[K[n]] = g.abs[n]; } else { this.pone(st, g, z, st); this.anc.copy(gA); } this.retoma();
  }
  retoma() { // el movimiento en curso termina en la postura nueva; si ya venia de regreso, el cuerpo lo hace solo desde donde va
    const m = this.move, n = m && !m.loop && !m.hold ? this.comp.length - 1 : -1; if (n < 0) return; if (n && this.mt > this.comp[n - 1][0]) this.stop(); else this.comp[n][1] = mk(m.keys[n][1], this.stance);
  }
  ancla(P, z) { // punto del que cuelgan los guantes: el frente de la cara o el de la panza
    const r = this.rig, s = r.s; if (z[0] === 'a' && this.est.pecho) return gA.set(0, this.est.pecho[0] * s, this.est.pecho[1] * s).applyQuaternion(r.wq.spine3).add(r.wp.spine3); if (z[0] === 'a') return gA.set(0, .035 * s, this.est.cara * s).applyQuaternion(r.wq.head).add(r.wp.head); return gA.set(0, 0, .170 * s).applyQuaternion(r.wq.spine2).add(gB.copy(r.wp.spine1).lerp(r.wp.spine3, .42));
  }
  pone(P, g, z, out) { // muñecas para esa guardia con el torso de P
    const r = this.rig, s = r.s; r.torso(P); this.ancla(P, z); for (const sd of ['L', 'R']) { const o = g[sd], p = sd === 'L' ? 'l' : 'r'; r.muneca(sd, P, gG.set(o[0] * s, o[1] * s, o[2] * s).add(gA), gC.fromArray(g['c' + sd]), gW); out[K[p + 'x']] = gW.x / s; out[K[p + 'y']] = gW.y / s; out[K[p + 'z']] = gW.z / s; out[K[p + 'r']] = g['r' + sd]; }
  }
  cubre(P, dt) { // en reposo los guantes siguen a la cara o a la panza; si viene un golpe se cierran
    const E = this.est, z = this.gz, rp = !this.move && z && !LIBRES[z] ? 1 : 0, sale = this.move && this.move.hand ? 26 : 13; this.gk += (rp - this.gk) * (1 - Math.exp(-dt * (rp ? 9 : 20)));
    for (const [k, v, q] of [['ka', 'va', this.tpZ === 'alta'], ['kb', 'vb', this.tpZ === 'baja']]) { const w = q ? (this.gk > .5 ? 36 : 27) : this.tpZ ? 28 : sale, m = q ? 1 : 0, j0 = this[k] - m, j1 = this[v] + j0 * w, e = Math.exp(-w * dt); this[k] = m + (j0 + j1 * dt) * e; this[v] = (this[v] - j1 * w * dt) * e; if (!q && this[k] < .004) { this[k] = 0; this[v] = 0; } }
    const kc = this.tpK = Math.min(1, this.ka + this.kb), r = this.rig, s = r.s, cL = r.codo.L, cR = r.codo.R; cL.w = cR.w = this.gk + kc - this.gk * kc; if (cL.w < .01) return;
    if (kc > 0) { for (const [q, g] of [[this.ka, E.altaT], [this.kb, E.bajaT]]) if (q) for (const n in g.t) P[K[n]] += g.t[n] * q; P[K.jaw] *= 1 - .85 * kc; }
    const gr = z && !LIBRES[z] ? E[z] : null; for (const sd of ['L', 'R']) { gC.set(0, 0, 0); if (gr) gC.fromArray(gr['c' + sd]).multiplyScalar(1 - kc); if (this.ka) gC.addScaledVector(gG.fromArray(E.altaT['c' + sd]), this.ka); if (this.kb) gC.addScaledVector(gG.fromArray(E.bajaT['c' + sd]), this.kb); if (gC.lengthSq() < .01) gC.set(0, -1, 0); this.po[sd].lerp(gC.normalize(), this.gk + kc < .1 ? 1 : 1 - Math.exp(-dt * 14)); r.codo[sd].v.copy(this.po[sd]); }
    if (gr && this.gk > .01) { r.torso(P); this.ancla(P, z); const q = this.gk * (1 - kc) / s, x = (gA.x - this.anc.x) * q, y = (gA.y - this.anc.y) * q, w = (gA.z - this.anc.z) * q; for (const m of MANO) { P[K[m[0]]] += x; P[K[m[1]]] += y; P[K[m[2]]] += w; } }
    if (kc > 0) { const W = this.w1; for (const [q, g, zz] of this.ka >= this.kb ? [[this.kb, E.bajaT, 'baja'], [this.ka, E.altaT, 'alta']] : [[this.ka, E.altaT, 'alta'], [this.kb, E.bajaT, 'baja']]) if (q) { this.pone(P, g, zz, W); for (const n of CUB) P[n] = lerp(P[n], W[n], q); } }
  }
  // pasitos en guardia: cambia el peso de pie, siempre uno a la vez
  pasitos(P, dt) {
    const q = this.ps || (this.ps = { t: .5 + Math.random(), u: -1, i: 0, x0: 0, z0: 0, x: 0, z: 0, w: 0, a: [0, 0, 0, 0], cola: 0 }), [am, mi, ma] = this.est.paso, rp = !this.move && this.tpK < .4, a = q.a, k = this.facing < 0 ? .6 : 1; q.w += ((rp ? 1 : 0) - q.w) * (1 - Math.exp(-dt * 9));
    if (q.u < 0) { if (q.cola) { q.cola = 0; q.i = 1 - q.i; q.u = 0; } else if (rp && (q.t -= dt) <= 0) { q.t = mi + Math.random() * (ma - mi); q.x = (Math.random() * 2 - 1) * am * k; q.z = (Math.random() * 2 - 1) * am * .8 * k; q.i = q.x > a[0] ? 0 : 1; q.cola = 1; q.u = 0; } if (q.u === 0) { q.x0 = a[q.i * 2]; q.z0 = a[q.i * 2 + 1]; } }
    if (q.u >= 0) { q.u = Math.min(1, q.u + dt / .18); const e = ease.io(q.u), s = Math.sin(q.u * Math.PI) * q.w, i = q.i; a[i * 2] = lerp(q.x0, q.x, e); a[i * 2 + 1] = lerp(q.z0, q.z, e); P[i ? K.rfy : K.lfy] += .038 * s; P[i ? K.rfp : K.lfp] += 13 * s; P[K.px] += (i ? .016 : -.016) * s; P[K.prol] += (i ? 1.4 : -1.4) * s; if (q.u >= 1) { q.u = -1; if (q.w > .7 && q.cola && this.alPisar) this.alPisar(); } }
    P[K.lfx] += a[0] * q.w; P[K.lfz] += a[1] * q.w; P[K.rfx] += a[2] * q.w; P[K.rfz] += a[3] * q.w; P[K.px] += (a[0] + a[2]) * .5 * q.w; P[K.pz] += (a[1] + a[3]) * .5 * q.w;
  }
  // no te quita la vista de encima: la cabeza sigue al otro con un poco de retraso
  sigue(P, dt) {
    const o = this.mira, m = this.move, w = o && (!m || (m.wind && this.mt < m.wind)) ? 1 : 0; this.mw = (this.mw || 0) + (w - (this.mw || 0)) * (1 - Math.exp(-dt * (w ? 7 : 18))); if (o) { const h = this.world('head', v1), c = Math.cos(this.root.rotation.y), s = Math.sin(this.root.rotation.y), x = o.x - h.x, z = o.z - h.z; const y = clamp(Math.atan2(x * c - z * s, x * s + z * c) / D, -38, 38); this.my = (this.my || 0) + (y - (this.my || 0)) * (1 - Math.exp(-dt * 8)); } if (this.mw > .01) { P[K.hyaw] += (this.my || 0) * .8 * this.mw; P[K.syaw] += (this.my || 0) * .14 * this.mw; }
  }
  sacude() { const s = Math.random() < .5 ? 1 : -1; this.sp.hyaw[1] += 430 * s; this.sp.hrol[1] -= 170 * s; this.sp.hpit[1] += 120; this.sp.py[1] -= .8; }   // se quita el mareo con la cabeza
  lado(s) { return (this.rig.puno.L.x - this.rig.puno.R.x) * (s || 1) >= 0 ? 'L' : 'R'; }   // que guante queda de ese lado (hay guardias cruzadas)
  rebota(k = .55) { for (const [i] of INER) this.v0[i] *= -k; }                            // el golpe rebota: el impulso se regresa
  desvia(s) { const h = this.sp, g = this.lado(s) === 'L' ? 'l' : 'r', o = g === 'l' ? 'r' : 'l'; h[g + 'x'][1] += s * 4.2; h[g + 'z'][1] += 3.4; h[g + 'y'][1] += 1.2; h[o + 'z'][1] += 1.6; h.syaw[1] -= 170 * s; h.pz[1] += 1.4; h.spit[1] += 90; }   // parada: el guante aparta el golpe hacia afuera
  // un golpe se estrella en la guardia: s lado del que llega (+ su izquierda), f fuerza
  bloquea(t, s, f = 1) {
    s *= this.facing;
    f *= Math.sqrt(MOVILIDAD[this.personaje]?.[1] || 1);
    const h = this.sp, g = this.lado(s), a = g === 'L' ? 'l' : 'r', b = a === 'l' ? 'r' : 'l', p = (k, v) => { h[k][1] += v; }, S = s || 1;
    if (t === 'cuerpo') {
      if (this.personaje === 'momia') {
        // Los brazos cruzados ceden juntos. Absorber con el torso para
        // que el antebrazo izquierdo no se hunda en el guante derecho.
        p('lz', -.1 * f); p('rz', -1.1 * f); p('pz', -2.7 * f);
      } else {
        p(a + 'z', -3.4 * f); p(b + 'z', -2.4 * f); p('pz', -2 * f);
      }
      p(a + 'y', -1.3 * f); p(b + 'y', -.7 * f); p('spit', 290 * f);
      p('py', -1.9 * f); p('hpit', 150 * f); p('syaw', 110 * S * f); p('hrol', -60 * S * f);
    }
    else if (t === 'gancho') { p(a + 'x', -S * 4.4 * f); p(b + 'x', -S * 2.6 * f); p(a + 'z', -1.6 * f); p('syaw', -150 * S * f); p('srol', -120 * S * f); p('hrol', -150 * S * f); p('hyaw', -120 * S * f); p('px', -1.3 * S * f); p('py', -.6 * f); }
    else if (t === 'upper') { p('ly', 2.5 * f); p('ry', 2.5 * f); p('lx', 1.2 * f); p('rx', -1.2 * f); p('lz', -1.4 * f); p('rz', -1.4 * f); p('hpit', -260 * f); p('spit', -170 * f); p('py', 1.5 * f); p('pz', -1.2 * f); }
    else { p(a + 'z', -4.4 * f); p(b + 'z', -2.0 * f); p(a + 'x', -S * 1.3 * f); p(a + 'y', -1.5 * f); p('hpit', -150 * f); p('spit', -130 * f); p('syaw', 170 * S * f); p('pz', -1.6 * f); p('py', -.9 * f); p('hrol', -70 * S * f); }
    this.aplasta(g, .8 * f); if (f > .8 && t !== 'jab') this.avienta(0, -.75 * f * this.facing);
  }
  // El lado viene en espacio del ring. Los huesos y muñecas están en
  // espacio del actor y el desplazamiento completo vuelve al del ring.
  absorbe(tipo, lado, fuerza, abajo = false) {
    const [cuello, masa, brazo] = MOVILIDAD[this.personaje] || [1, 1, 1];
    const s = lado * this.facing, f = clamp(fuerza, .18, 1.7);
    const cabeza = f * cuello, cadera = f * masa;
    if (abajo) this.hit({ spit: 225 * cadera, hpit: 184 * cabeza, py: -2.1 * cadera, pz: -1.4 * cadera });
    else if (tipo === 'cuerpo') this.hit({ spit: 238 * cadera, py: -1.55 * cadera, pz: -2.7 * cadera,
      syaw: -110 * s * cadera, hpit: 92 * cabeza, srol: -73 * s * cadera });
    else if (tipo === 'upper') this.hit({ hpit: -259 * cabeza, spit: -121 * cadera, py: 1.35 * cadera,
      pz: -1.85 * cadera, hrol: 52 * s * cabeza, hyaw: -58 * s * cabeza });
    else {
      const gancho = tipo !== 'jab';
      this.hit({ hyaw: -(gancho ? 360 : 157) * s * cabeza, hrol: (gancho ? 227 : 77) * s * cabeza,
        hpit: -129 * cabeza, syaw: -119 * s * cadera, srol: 122 * s * cadera,
        px: -(gancho ? 2.05 : .55) * s * cadera, pz: -(gancho ? 1.75 : 1.52) * cadera });
    }
    // Los guantes tardan un instante en seguir al pecho, con más
    // recorrido en el lado contrario al golpe.
    const k = f * brazo, y = (tipo === 'upper' ? -1.34 : tipo === 'cuerpo' ? .72 : -.50) * k;
    this.hit({ lx: s * k, rx: s * k, ly: y, ry: y, lz: (.90 - s * .55) * k, rz: (.90 + s * .55) * k });
    if (tipo !== 'jab' && cadera > .56) {
      this.avienta(tipo === 'upper' && !abajo ? .79 * cadera : 0, -.81 * cadera * this.facing);
    }
  }
  cinta(c) { const q = new Ribbon(this.ch, c); q.oculta = c.oculta || 0; this.ribbons.push(q); return q; }
  hit(imp) { for (const k in imp) this.sp[k][1] += imp[k]; }          // impulso
  // golpe recibido en un punto del mundo: la carne se hunde y vibra, pegada al hueso mas cercano
  carne(p, dir, amp, rad, bone, col) { const b = this.ch.bones[bone] || this.ch.bones.head, cu = this.ch.cu, k = this.rig.k; this.gol = { b, p: b.worldToLocal(p.clone()), d: dir.clone().applyAxisAngle(UP, -this.root.rotation.y).multiplyScalar(1 / k), a: amp, t: 0 }; cu.uGolR.value = rad / k; cu.uGolF.value.copy(col); }
  aplasta(side, k = 1) {
    if (side !== 'L' && side !== 'R') return;
    const q = Math.min(1.35, k), d = this.rig.arm[side].dF;
    (this.apl || (this.apl = { L: 0, R: 0 }))[side] = q;
    // El cuero cede a lo largo del antebrazo y se ensancha un poco por los lados.
    const a = 1 + .05 * q, b = .15 * q;
    this.ch.bones['hand' + side].scale.set(a - b * d.x * d.x, a - b * d.y * d.y, a - b * d.z * d.z);
  }
  comprime(sd, fuerza, m = this.move) {
    if (m?.hand === 'h' || m?.libre) return;
    if (m?.both) { this.aplasta('L', fuerza); this.aplasta('R', fuerza); }
    else this.aplasta(sd, fuerza);
  }
  get busy() { return !!this.move; }
  sample(t, out) {
    const c = this.comp; let prev = this.from, pt = 0;
    for (let i = 0; i < c.length; i++) { const [kt, p, e] = c[i]; if (t <= kt) { return lerpPose(out, prev, p, e(clamp((t - pt) / Math.max(kt - pt, 1e-4), 0, 1))); } prev = p; pt = kt; }
    out.set(prev); return out;
  }
  update(dt, contacto = false) {
    if (!this.move) this.choque.fijo = false;
    this.time += dt; const T = this.time, P = this.tmp, id = this.idle;
    if (this.move) {
      // El contacto se dibuja en la clave de impacto, incluso si un fotograma lento se la salta.
      this.mt = contacto && this.move.hit ? this.move.hit : this.mt + dt * this.mspeed;
      this.sample(this.mt, P); if (this.mt < .40) { const q = this.mt / this.mspeed, e = q * Math.exp(-q * 15); for (const [i] of INER) P[i] += this.v0[i] * e; }
      if (this.mt < this.tb) { // si el golpe sale desde agachado, de lado o de otro golpe, el cuerpo se acomoda en el camino y no de un brinco
        const [t0, , e0] = this.comp[0], d = 1 - ease.io(this.mt / this.tb) - (this.mt < t0 ? 1 - e0(this.mt / t0) : 0); for (const i of TRONCO) P[i] += (this.from[i] - this.stance[i]) * d; }
      if (this.otra >= 0 && this.mt < .18) { const q = ease.io(this.mt / .18); for (let i = this.otra; i < this.otra + 3; i++) P[MAN[i]] = lerp(this.from[MAN[i]], P[MAN[i]], q); } // la mano que no pega regresa con calma
      if (this.mt >= this.mdur && !this.move.loop) { if (!this.move.hold) this.move = null; const f = this.onEnd; this.onEnd = null; f && f(); }
      else if (this.move && this.move.loop && this.mt >= this.mdur) { this.mt -= this.mdur; this.from.set(this.comp[this.comp.length - 1][1]); }
      this.cur.set(P);
    } else { const h = Math.min(dt, .033), c = this.cur, v = this.vel, st = this.stance; for (let i = 0; i < NK; i++) { const w = FRE[i]; v[i] += (w * w * (st[i] - c[i]) - 2 * AMO[i] * w * v[i]) * h; c[i] += v[i] * h; } P.set(c); }
    if (dt > 1e-4) { if (this.move) for (let i = 0; i < NK; i++) this.vel[i] = (this.cur[i] - this.ant[i]) / dt; this.ant.set(this.cur); }
    const live = this.move && this.move.still ? 0 : this.breath, w = T * id.f * 6.283 / 2;
    // respiracion y balanceo
    P[K.py] -= (id.bob * (.5 + .5 * Math.cos(w * 2))) * live; P[K.px] += Math.sin(w) * id.sway * live; P[K.srol] += Math.sin(w + .5) * 1.6 * live; P[K.spit] += Math.sin(w * 2 + 1) * .8 * live;
    P[K.ly] += Math.sin(w * 2 + .4) * .012 * live; P[K.ry] += Math.sin(w * 2 + 1.5) * .012 * live; P[K.lx] += Math.sin(w) * .012 * live; P[K.rx] += Math.sin(w) * .012 * live; P[K.shrug] += Math.sin(T * 2.1) * 1.4 * live; P[K.hrol] += Math.sin(w - .4) * 1.2 * live;
    this.postura?.tronco(P, this, live);
    if (id.fn) id.fn(P, T, live, this);
    if (this.est) { this.pasitos(P, dt); this.sigue(P, dt); }
    // resortes
    const sp = this.sp, h = Math.min(dt, .033); for (const k in sp) { const s = sp[k]; const m = k[0] === 'l' || k[0] === 'r', st = m ? 270 : k[0] === 'p' ? 190 : 230, da = m ? 18 : k[0] === 'p' ? 17 : 15; s[1] += (-st * s[0] - da * s[1]) * h; s[0] += s[1] * h; if (!m) P[K[k]] += s[0]; }
    if (this.est) this.cubre(P, dt); else this.rig.codo.L.w = this.rig.codo.R.w = 0;
    this.postura?.guantes(P, this);
    for (const m of MANO) for (const k of m) P[K[k]] += sp[k][0];
    P[K.hpit] = clamp(P[K.hpit], this.move?.cuello ?? -48, 52); P[K.hyaw] = clamp(P[K.hyaw], -75, 75);
    P[K.jaw] += this.jawAdd; P[K.ear] += this.earT; if (this.cara) this.cara.update(dt, P, K, this.move, this.mt);
    if (this.vy || this.off.y > 0) { this.off.y += this.vy * dt; this.vy -= 9.5 * dt; if (this.off.y <= 0) { this.off.y = 0; this.vy = 0; } } if (this.vz || Math.abs(this.off.z) > .001) { this.off.z += this.vz * dt; this.vz *= Math.exp(-dt * 7); this.off.z *= Math.exp(-dt * 3.2); if (Math.abs(this.vz) < .01) this.vz = 0; }
    // raiz: inclinacion para caidas
    const RP = this.root.position; this.root.rotation.set(P[K.x1] * D, (this.facing > 0 ? 0 : Math.PI) + P[K.root] * D + (this.yaw || 0), P[K.x2] * D, 'YXZ');
    // En la lona la separación del cuerpo respecto al suelo depende de su
    // talla. El mismo modelo es más pequeño en la esquina del jugador.
    const escala = this.move?.caida || this.move?.levanta ? this.rig.s * this.rig.k : 1;
    RP.set(this.base.x + this.off.x + P[K.wx] * this.facing, this.base.y + this.off.y + P[K.x3] * escala, this.base.z + this.off.z + P[K.wz] * this.facing);
    // apuntar el puño a un blanco del mundo; si el brazo no alcanza, el cuerpo se lanza (avanza, se estira y salta)
    const lu = this.lu || (this.lu = new THREE.Vector4(0, 0, 0, 0)), lq = this.lq, B0 = v7.copy(RP), py0 = P[K.py]; this.salto = 0;
    if (lq.lengthSq() > 1e-7) { lq.multiplyScalar(Math.exp(-dt * (this.move && this.move.hand && this.aim && this.mt < this.move.hit ? 4 : 11))); RP.x += lq.x; RP.y += lq.y; RP.z += lq.z; P[K.py] += lq.w; } else lq.set(0, 0, 0, 0); const ad = this.ad || (this.ad = new Float32Array(6)); ad.fill(0);
    if (this.aim && this.move && this.move.gira) { // da vueltas: el cuerpo se arrima y los brazos pasan estirados a la altura del blanco
      const m = this.move, t = this.mt, g0 = m.gira[0], g1 = m.gira[1], w = t < g0 ? ease.io(clamp(t / g0, 0, 1)) : 1 - ease.io(clamp((t - g1 - .04) / .20, 0, 1));
      if (w > .001) {
        const r = this.rig, ks = r.k * r.s, T = v5.copy(this.aim()), al = (r.arm.L.a + r.arm.L.b) / r.s * 1.02, h = 1.45 + P[K.py]; let y = (T.y - RP.y) / ks; const up = Math.max(0, y - h - .58); RP.y += up * ks * w; y -= up; if (up > .02) { const u = Math.min(1, up / .2) * w; P[K.lfp] += 36 * u; P[K.rfp] += 36 * u; }
        const rad = Math.sqrt(Math.max(.2, al * al - (y - h) ** 2)) + .17, R = (rad + .07) * ks, lat = .30 * ks, S = this.facing, mx = Math.max(P[K.ly], P[K.ry]); // un poco de lado, para no tapar la cara que golpea
        RP.x += (T.x + S * lat - RP.x) * w; RP.z += clamp(T.z - S * Math.sqrt(R * R - lat * lat) - RP.z, -1, 1) * w; this.root.rotation.y -= Math.asin(lat / R) * w;
        for (const p of ['l', 'r']) { const X = K[p + 'x'], Y = K[p + 'y'], Z = K[p + 'z'], q = rad / Math.max(.2, Math.hypot(P[X], P[Z])); P[Y] = lerp(P[Y], y + (P[Y] - mx) * 1.6, w); P[X] = lerp(P[X], P[X] * q, w); P[Z] = lerp(P[Z], P[Z] * q, w); }
      }
    } else if (this.aim && this.move && this.move.hand && !this.move.libre) {
      const m = this.move, t = this.mt, a0 = m.aim ? m.aim[0] : 0, a1 = m.hit, a2 = m.aim ? m.aim[1] : m.hit + .08;
      const ataque = m.golpe ? ease.io : ease.in;
      const entra = m.golpe ? Math.max(0, a0 - (m.wind ? .013 : .044)) : a0;
      const regreso = m.golpe ? Math.max(.11, a2 - a1 + .044) : a2 - a1;
      const wA = t < a1 ? ataque(clamp((t - entra) / (a1 - entra), 0, 1))
        : 1 - ease.io(clamp((t - a1 - (m.golpe ? .005 : .03)) / regreso, 0, 1));
      const s0 = Math.max(0, a0 - .05), wL = t < a1 ? ease.io(clamp((t - s0) / (a1 - s0), 0, 1)) : 1 - ease.io(clamp((t - a1 - .05) / .17, 0, 1));
      if (wA > .001 || wL > .001) {
        const p = m.hand, r = this.rig, k = r.k, ks = k * r.s, marca = this.choque;
        // La mano puede seguir al blanco hasta el contacto. Después conserva
        // el punto del ring, aunque la cabeza gire o la calabaza salga volando.
        const T = v5.copy(marca.fijo ? marca.p : this.aim());
        if (m.golpe && t >= m.hit && !marca.fijo) {
          marca.p.copy(T); marca.ex = this.aim.ex || 0; marca.fijo = true;
          if (this.aim.c) marca.c.copy(this.aim.c);
        }
        const blanco = marca.fijo ? marca : this.aim;
        const ascenso = m.golpe === 'upper' && t < m.hit
          ? (m.wind ? .33 : .17) * ks * clamp((m.hit - t) / ((m.hit - entra) * .55), 0, 1) : 0;
        T.y -= ascenso;
        r.torso(P);
        if (p === 'h') { // embestida o mordida: el cuerpo lleva la cabeza hasta el blanco
          const H = v0.copy(r.wp.head).multiplyScalar(k).applyQuaternion(this.root.quaternion).add(RP);
          H.y += (m.golpe ? .12 : .05) * ks;
          const d = v6.copy(T).sub(H), h = clamp(d.y / ks, m.golpe ? -.59 : -.34, .22) * wL;
          // En la embestida, frenar con la frente incluso si la guardia se acerca.
          const frente = (this.facing > 0 ? .084 : .115 - .095 * (blanco.ex || 0)) * ks;
          const fz = (m.golpe ? clamp(d.z - this.facing * frente, -.85, .85)
            : clamp(Math.abs(d.z) - .17 * ks, -.25, .85) * Math.sign(d.z)) * wL;
          RP.z += fz; RP.x += clamp(d.x, -.3, .3) * wL; P[K.py] += h; const s = this.salto = clamp(d.y - .22 * ks, 0, .5) * wL; if (s > .01) { RP.y += s; const u = Math.min(1, s / .25); P[K.lfp] += 40 * u; P[K.rfp] += 50 * u; P[K.rfz] -= .20 * u; P[K.rfy] += .14 * u; P[K.lfy] += .06 * u; }
        } else {
          const sd = p === 'l' ? 'L' : 'R', Sh = r.hombro(sd, P, gG.set(P[K[p + 'x']], P[K[p + 'y']], P[K[p + 'z']]).multiplyScalar(r.s), v0); Sh.multiplyScalar(k).applyQuaternion(this.root.quaternion).add(RP);
          const d = v6.copy(T).sub(Sh), L = d.length(), G = (.15 + (m.g || 0)) * ks, al = (r.arm[sd].a + r.arm[sd].b) * k * 1.05; d.multiplyScalar(1 / Math.max(L, 1e-4)); const falta = clamp(L - al * (m.recto ? .96 : 1) - G - (m.lejos || 0) * ks, m.recto ? -.42 : 0, .85) * wL;
          if (falta < 0) { RP.z += d.z * falta; RP.x += d.x * falta * .5; } else if (falta > 0) { RP.x += d.x * falta * .8; RP.z += d.z * falta; const up = d.y * falta; if (up > 0) { const h = Math.min(up / ks, Math.max(0, .03 - P[K.py])); P[K.py] += h; const s = this.salto = Math.min(.42, up - h * ks); RP.y += s; const u = Math.min(1, s / .22); P[K.lfp] += 34 * u; P[K.rfp] += 46 * u; P[K.rfz] -= .14 * u; P[K.rfy] += .10 * u; } else P[K.py] += up / ks * .7; }
          if (wA > .001) {
            // Si el blanco queda más cerca que el brazo plegado, hacer sitio antes
            // de girar el codo. Es especialmente visible al sujetar la calabaza.
            if (m.golpe && !m.both) {
              if (m.rev) {
                // En el revés se cruza la cara. Hacer sitio para todo el
                // antebrazo, también si el rival adelanta la guardia.
                const cara = gC.copy(r.wp.head).multiplyScalar(k).applyQuaternion(this.root.quaternion).add(RP);
                RP.z -= this.facing * clamp(.36 * ks - (T.z - cara.z) * this.facing, 0, .24) * wL;
              }
              const brazo = r.arm[sd], cal = r.cal && m.g && P[K.cal] > .5;
              const tope = Math.abs(brazo.a - brazo.b - (cal ? r.cal.mango : r.pu * r.s)) + .12 * r.s;
              const dz = (T.z - Sh.z) * this.facing;
              const radio = Math.sqrt(Math.max(0, (tope * k) ** 2 - (T.x - Sh.x) ** 2 - (T.y - Sh.y) ** 2));
              const margen = cal ? .11 * k : .055 * ks;
              RP.z -= this.facing * clamp(radio + margen - dz, 0, .42) * wL * ease.io(Math.min(1, radio / (.10 * ks)));
            }
            // El aletazo de Farol ya baja por debajo de la barbilla.
            const aletazo = this.personaje === 'farol' && m.golpe === 'jab';
            if (m.golpe && !m.rev && !aletazo && !r.cal && this.facing < 0 && blanco.ex > .01) {
              // Una guardia adelantada puede cerrar el espacio del propio puño.
              // Cargar el peso sobre la pierna trasera sin deslizar los pies.
              const cara = gC.copy(r.wp.head).multiplyScalar(k).applyQuaternion(this.root.quaternion).add(RP);
              cara.y += .10 * ks;
              const libre = (.32 * ks) ** 2 - (T.x - cara.x) ** 2 - (T.y - cara.y) ** 2;
              if (libre > 0) {
                const freno = clamp((Math.sqrt(libre) - (cara.z - T.z)) / ks, 0, .165) * wL * blanco.ex;
                P[K.pz] -= freno;
                if (this.postura?.pelea) this.postura.cambio[K.pz] -= freno;
              }
            }
            for (let i = 0; i < 6; i++) ad[i] = -P[MAN[i]]; // lo que mueve la punteria: si otro movimiento la interrumpe, sale desde donde se ve el puño
            const q = v0.copy(T).addScaledVector(d, -G).sub(RP); q.applyQuaternion(iq.copy(this.root.quaternion).invert()).multiplyScalar(1 / ks);
            const ex = blanco.ex || 0;
            if (m.golpe) {
              // Apuntar con la parte que golpea. El codo se resuelve después con su
              // rotación de este cuadro, incluso en el revés y los golpes a dos manos.
              const centro = gB.copy(T);
              if (this.facing > 0 && ex > .01) { centro.copy(blanco.c); centro.y -= ascenso; }
              else centro.z -= this.facing * (.055 * ks) * (1 - ex);
              const cal = r.cal && m.g && P[K.cal] > .5;
              if (cal) centro.z -= this.facing * .05 * k;
              centro.sub(RP).applyQuaternion(iq).multiplyScalar(1 / k);
              r.apunta(sd, centro, q, wA, cal && sd === 'L');
              if (m.both) r.apunta(sd === 'L' ? 'R' : 'L', centro, q, wA, cal && sd === 'R');
            } else if (ex > .01) {
              // El antebrazo gira mucho en un gancho. Resolver la muñeca para el codo actual
              // evita reutilizar la dirección del fotograma anterior al chocar los guantes.
              const G = gB.copy(blanco.c).sub(RP).applyQuaternion(iq).multiplyScalar(1 / k);
              r.muneca(sd, P, G, r.polo[sd], gW);
              q.lerp(gW.multiplyScalar(1 / r.s), ex);
            }
            const g = m.both ? (m.junto ? .218 : m.cruz ? -.16 : .22) * (p === 'l' ? .5 : -.5) : 0, o = p === 'l' ? 'r' : 'l'; P[K[p + 'x']] = lerp(P[K[p + 'x']], q.x + g, wA); P[K[p + 'y']] = lerp(P[K[p + 'y']], q.y, wA); P[K[p + 'z']] = lerp(P[K[p + 'z']], q.z, wA);
            if (m.both) { P[K[o + 'x']] = lerp(P[K[o + 'x']], q.x - g, wA); P[K[o + 'y']] = lerp(P[K[o + 'y']], q.y + (m.cruz ? .07 : 0), wA); P[K[o + 'z']] = lerp(P[K[o + 'z']], q.z, wA); }
            if (m.golpe && !m.both && t < a1) {
              const arco = 4 * wA * (1 - wA);
              P[K[p + 'z']] += (m.wind ? .20 : .04) * arco;
              if (m.golpe === 'gancho') P[K[p + 'x']] += (p === 'l' ? .15 : -.15) * arco;
            }
            for (let i = 0; i < 6; i++) ad[i] += P[MAN[i]];
          }
        }
      }
    }
    lu.set(RP.x - B0.x, RP.y - B0.y, RP.z - B0.z, P[K.py] - py0);
    this.postura?.recoge(P, this);
    this.rig.apply(P, dt, this.postura?.pelea && !this.move?.still); this.out.set(P); this.root.updateMatrixWorld(true); this.extras(dt, P);
  }
  extras(dt, P) {
    const g = this.gol, cu = this.ch.cu; if (g) { g.t += dt; const e = Math.exp(-g.t * 11); cu.uGolP.value.copy(this.root.worldToLocal(g.b.localToWorld(v5.copy(g.p)))); cu.uGolD.value.copy(g.d); cu.uGolA.value = g.a * e * Math.cos(g.t * 40); cu.uGolF.value.multiplyScalar(Math.exp(-dt * 26)); if (e < .01) { cu.uGolA.value = 0; cu.uGolP.value.y = -9; this.gol = null; } }
    if (this.apl) for (const s of ['L', 'R']) { const q = this.apl[s]; if (q) this.aplasta(s, q > .004 ? q * Math.exp(-dt * 18) : 0); }
    const h = this.world('head', v1), v = v2.copy(h).sub(this.pv).multiplyScalar(1 / Math.max(dt, .008)); if (this.pv.lengthSq() === 0) v.set(0, 0, 0); this.pv.copy(h);
    // el pelo se retrasa respecto al movimiento
    v.clampLength(0, 5); const loc = v3.copy(v).applyAxisAngle(UP, -this.root.rotation.y); const k = 1 - Math.exp(-dt * 9); this.wind.lerp(v4.set(-loc.x * .010, -loc.y * .006 - .004 * Math.sin(this.time * 2.2), -loc.z * .010), k); this.ch.cu.uWind.value.copy(this.wind);
    const chain = (arr, st, da, gain, bias) => { for (let i = 0; i < arr.length; i++) { const c = arr[i], s = Math.min(dt, .033), g = gain * (.5 + .35 * i); c.vx += (-st * c.ax - da * c.vx + loc.z * g) * s; c.vz += (-st * (c.az - bias) - da * c.vz - loc.x * g) * s; c.ax = clamp(c.ax + c.vx * s, -1.1, 1.1); c.az = clamp(c.az + c.vz * s, -1.1, 1.1); c.b.rotation.set(c.ax, 0, c.az); } };
    if (this.lure) chain(this.lure, 60, 4.2, 9, this.lureBias * .28 + .05 * Math.sin(this.time * 1.7));
    if (this.hair) chain(this.hair, 46, 6, -7, .02 * Math.sin(this.time * 1.3));
    if (this.colgantes) for (const pieza of this.colgantes) pieza.update(dt);
    if (this.brazos) {
      // El músculo se contrae antes de extender el codo. En una interrupción
      // o un combo, se relaja desde el peso que tenía en el último fotograma.
      const { pesos, l, r } = this.brazos, m = this.move;
      let izq = 0, der = 0;
      if (m?.hand && m.hit && m.hand !== 'h') {
        const t = this.mt - m.hit, jab = m.golpe === 'jab';
        const prepara = ease.io(clamp(1 + t / Math.min(m.hit, jab ? .11 : .22), 0, 1));
        const suelta = 1 - ease.io(clamp(t / (jab ? .115 : .21), 0, 1));
        const fuerza = prepara * suelta * (jab ? .72 : 1);
        izq = m.both || m.hand === 'l' ? fuerza : fuerza * .18;
        der = m.both || m.hand === 'r' ? fuerza : fuerza * .18;
      }
      const cae = Math.exp(-dt * 27);
      pesos[l] = Math.max(izq, pesos[l] * cae);
      pesos[r] = Math.max(der, pesos[r] * cae);
    }
    if (this.ch.meshes.alaL) {
      // El impulso abre las alas de Vesperia. Si la interrumpen, se pliegan con ella.
      const m = this.move, golpe = m?.golpe, fuerte = golpe === 'upper' || golpe === 'gancho';
      const aleteo = fuerte ? clamp(1 + (this.mt - m.hit) / .27, 0, 1) * clamp(1 - (this.mt - m.hit - .11) / .25, 0, 1) : 0;
      const freno = m?.alas ? m.alas * Math.sin(Math.PI * clamp(this.mt / this.mdur, 0, 1)) : m?.despliegue?.(this.mt) || 0;
      this.wings += (Math.max(this.wingT, aleteo, freno) - this.wings) * (1 - Math.exp(-dt * 11)); const w = clamp(this.wings + .05 * Math.sin(this.time * 2.4) * (.3 + this.wings), 0, 1.15); for (const n of ['alaL', 'alaR']) this.ch.meshes[n].morphTargetInfluences[0] = w; }
    for (const r of this.ribbons) r.update(dt, this); if (this.jin) this.jin.update(dt);
  }
  world(bone, out = new THREE.Vector3()) { return out.setFromMatrixPosition(this.ch.bones[bone].matrixWorld); }
  // punto fijo respecto a la mano: sirve para que cada garra deje su propia estela
  handTip(side, loc, out = new THREE.Vector3()) { return out.copy(loc).applyMatrix4(this.ch.bones['hand' + side].matrixWorld); }
  garras(sd) {
    const c = this._gar || (this._gar = {});
    if (!c[sd]) {
      const puntas = this.ch.meshes['garras' + sd]?.userData.p?.puntas;
      const h = this.ch.bones['hand' + sd].userData.h, m = this.rig.arm[sd];
      c[sd] = puntas ? puntas.map(p => new THREE.Vector3(...p).sub(h))
        : [-1, 0, 1].map(i => m.dF.clone().multiplyScalar(.20).addScaledVector(m.n, i * .052));
    }
    return c[sd];
  }
  // sale despedido: sube un poco, retrocede y vuelve solo
  avienta(vy, vz = 0) { this.vy = Math.max(this.vy || 0, vy); this.vz = (this.vz || 0) + vz; }
  puno(side, out = new THREE.Vector3()) { return out.copy(this.rig.puno[side]).applyMatrix4(this.root.matrixWorld); }          // centro del guante
  handPos(side, out = new THREE.Vector3()) { return out.copy(this.rig.hand[side]).applyMatrix4(this.root.matrixWorld); }
  headC(out = new THREE.Vector3()) { const cb = this.rig.cal; if (cb && cb.v > .25) { this.world('neck', out); out.y += .06 * this.rig.k; return out; } if (cb) return this.ch.bones.head.localToWorld(out.copy(cb.d)); this.world('head', out); const s = this.rig.k * this.rig.s; out.y += .12 * s; return out; }
  chest(out = new THREE.Vector3()) { this.world('spine3', out); out.y += .16 * this.rig.k * this.rig.s; return out; }
  belly(out = new THREE.Vector3()) { this.world('spine1', out); return out; }
}
const gA = new THREE.Vector3(), gB = new THREE.Vector3(), gC = new THREE.Vector3(), gG = new THREE.Vector3(), gW = new THREE.Vector3(), MAN = ['lx', 'ly', 'lz', 'rx', 'ry', 'rz'].map(k => K[k]), CUB = [...MAN, K.lr, K.rr];
const iq = new THREE.Quaternion(), hq = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), v5 = new THREE.Vector3(), v6 = new THREE.Vector3(), v7 = new THREE.Vector3();

// Péndulo corto en el punto de anclaje de cada cadena o pliegue del nemes.
// El impulso depende de los cambios de velocidad, incluido el freno al acertar.
class Colgante {
  constructor(hueso, metal) {
    this.hueso = hueso; this.metal = metal;
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3();
    this.vx = this.vz = 0;
  }
  update(dt) {
    const b = this.hueso, p = v1.setFromMatrixPosition(b.matrixWorld);
    if (!this.listo || dt <= 0 || dt > .1) {
      this.pos.copy(p); this.vel.setScalar(0); this.listo = true;
      return;
    }
    const vel = v2.subVectors(p, this.pos).divideScalar(dt).clampLength(0, 5);
    const impulso = v3.subVectors(vel, this.vel).applyQuaternion(b.parent.getWorldQuaternion(hq).invert());
    this.pos.copy(p); this.vel.copy(vel);
    const k = this.metal ? 1.35 : 2.1, rigidez = this.metal ? 255 : 164;
    this.vx += impulso.z * k; this.vz -= impulso.x * k;
    const pasos = Math.ceil(dt * 120), h = dt / pasos, r = b.rotation;
    for (let i = 0; i < pasos; i++) {
      this.vx -= (rigidez * r.x + 13 * this.vx) * h;
      this.vz -= (rigidez * r.z + 13 * this.vz) * h;
      // El pecho limita el recorrido hacia dentro.
      r.x = clamp(r.x + this.vx * h, -.32, .065);
      r.z = clamp(r.z + this.vz * h, -.24, .24);
    }
    b.updateMatrixWorld(true);
  }
}

// tela de lino para las cintas: trama, manchas y orillas deshilachadas
let TEJ = null;
function tejido() {
  if (TEJ) return TEJ; const w = 96, h = 512, d = new Uint8Array(w * h * 4); let s = 11; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647; const fl = [], fr = []; let a = 5, b = 5; for (let y = 0; y < h; y++) { a += (rn() - .5) * 1.5; b += (rn() - .5) * 1.5; a = clamp(a, 2, 13); b = clamp(b, 2, 13); fl.push(a + (rn() < .06 ? 3 : 0)); fr.push(b + (rn() < .06 ? 3 : 0)); }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = (y * w + x) * 4, t = .86 + .14 * Math.sin(x * 2.1 + Math.sin(y * .7) * .6) * .5 + .16 * Math.sin(y * 2.0 + Math.sin(x * .9)) * .5 + (rn() - .5) * .16 - .22 * Math.max(0, Math.sin(y * .05 + x * .03 + 1)) ** 3, v = clamp(t, 0, 1) * 255; d[k] = v; d[k + 1] = v * .98; d[k + 2] = v * .94; const cut = y > h - 14 && rn() < (y - h + 14) / 15; d[k + 3] = cut ? 0 : clamp(Math.min(x - fl[y], w - 1 - fr[y] - x) * .35 + .5, 0, 1) * 255; }
  const t = TEJ = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
// Cinta colgante (vendas): cadena verlet dibujada como tira
class Ribbon {
  constructor(ch, c) {
    this.nuca = c.h === 'head' && !!ch.meshes.nemes;
    this.b = ch.bones[c.h]; this.l0 = new THREE.Vector3(...c.p).sub(this.b.userData.h); const n = this.n = 12; this.seg = c.l * 1.15 / (n - 1); this.p = Array.from({ length: n }, () => new THREE.Vector3()); this.q = this.p.map(x => x.clone()); this.init = false; this.w = c.w || .019;
    const g = new THREE.BufferGeometry(); this.pos = new THREE.BufferAttribute(new Float32Array(n * 6), 3); this.pos.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.pos); this.nor = new THREE.BufferAttribute(new Float32Array(n * 6), 3); g.setAttribute('normal', this.nor);
    const uv = new Float32Array(n * 4); for (let i = 0; i < n; i++) uv.set([0, i / (n - 1), 1, i / (n - 1)], i * 4); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); const col = new Float32Array(n * 6), ix = []; for (let i = 0; i < n; i++) { const t = i / (n - 1), c0 = new THREE.Color(c.c0 || '#cbb588').lerp(new THREE.Color(c.c1 || '#6b4d2a'), t * .8 + .15 * Math.random()); for (let k = 0; k < 2; k++) col.set([c0.r, c0.g, c0.b], (i * 2 + k) * 3); if (i < n - 1) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(ix);
    this.mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial(c.cable ? { vertexColors: true, roughness: .45, metalness: .3, side: THREE.DoubleSide } : { vertexColors: true, roughness: .95, side: THREE.DoubleSide, map: tejido(), alphaTest: .45 })); this.mesh.frustumCulled = false; this.mesh.castShadow = true;
  }
  update(dt, A) {
    if (!this.mesh.parent && A.root.parent) A.root.parent.add(this.mesh); this.mesh.visible = A.root.visible && !this.oculta; if (this.oculta) return; const p = this.p, q = this.q, n = this.n, s = A.rig.k * A.rig.s, seg = this.seg * s; const r = v0.copy(this.l0).applyMatrix4(this.b.matrixWorld);
    if (!this.init) { for (let i = 0; i < n; i++) { p[i].copy(r); p[i].y -= i * seg; q[i].copy(p[i]); } this.init = true; }
    const h = Math.min(dt, .033); p[0].copy(r); for (let i = 1; i < n; i++) { const vx = (p[i].x - q[i].x) * .955, vy = (p[i].y - q[i].y) * .955, vz = (p[i].z - q[i].z) * .955; q[i].copy(p[i]); p[i].x += vx + Math.sin(A.time * 2.1 + i * .7) * .5 * h * h; p[i].y += vy - 7.5 * h * h; p[i].z += vz + Math.cos(A.time * 1.6 + i) * .4 * h * h; }
    for (let k = 0; k < 4; k++) for (let i = 1; i < n; i++) { const a = p[i - 1], b = p[i], d = v1.copy(b).sub(a), l = d.length() || 1e-5, f = (l - seg) / l; if (i === 1) b.addScaledVector(d, -f); else { a.addScaledVector(d, f * .5); b.addScaledVector(d, -f * .5); } if (b.y < .02) b.y = .02; }
    // La tela suelta del broche cae por fuera del tocado y del lomo.
    if (this.nuca) {
      const pecho = A.world('spine3', v3), eje = A.world('neck', v4).sub(pecho);
      const l2 = Math.max(1e-6, eje.lengthSq());
      for (let i = 1; i < n; i++) {
        const d = v1.subVectors(p[i], pecho), t = clamp(d.dot(eje) / l2, 0, 1);
        d.addScaledVector(eje, -t);
        const radio = (.105 + .10 * t) * s;
        if (d.lengthSq() < radio * radio) p[i].copy(pecho).addScaledVector(eje, t).add(d.setLength(radio));
      }
    }
    // Cuando el puño sube deprisa, las cuatro pasadas anteriores pueden
    // dejar el lino estirado, sobre todo a 30 FPS. Tensarlo desde el broche.
    if (A.personaje === 'momia') {
      const limite = seg * 1.025;
      for (let i = 1; i < n; i++) {
        const d = v1.subVectors(p[i], p[i - 1]);
        if (d.lengthSq() > limite * limite) p[i].copy(p[i - 1]).add(d.setLength(limite));
      }
    }
    const w = this.w * s; for (let i = 0; i < n; i++) { const t = v1.copy(p[Math.min(i + 1, n - 1)]).sub(p[Math.max(i - 1, 0)]).normalize(), sd = v2.set(Math.cos(i * .35 + this.l0.x * 9), .1, Math.sin(i * .35 + this.l0.x * 9)); sd.addScaledVector(t, -sd.dot(t)).normalize(); const ww = w * (i === n - 1 ? .55 : 1); this.pos.setXYZ(i * 2, p[i].x + sd.x * ww, p[i].y + sd.y * ww, p[i].z + sd.z * ww); this.pos.setXYZ(i * 2 + 1, p[i].x - sd.x * ww, p[i].y - sd.y * ww, p[i].z - sd.z * ww); const nn = v3.crossVectors(sd, t); this.nor.setXYZ(i * 2, nn.x, nn.y, nn.z); this.nor.setXYZ(i * 2 + 1, nn.x, nn.y, nn.z); } this.pos.needsUpdate = this.nor.needsUpdate = true;
  }
  dispose() { this.mesh.parent && this.mesh.parent.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
