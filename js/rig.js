// Esqueleto procedural: una pose son ~46 numeros; brazos y piernas se resuelven con IK de dos huesos
import * as THREE from 'three';
import { abreCodo, aparta, despejaSien, frena, recogeCodo } from './espacio.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), D = Math.PI / 180;
export const KEYS = ['px', 'py', 'pz', 'pyaw', 'ppit', 'prol', 'syaw', 'spit', 'srol', 'hyaw', 'hpit', 'hrol',
  'lx', 'ly', 'lz', 'le', 'lr', 'lw', 'rx', 'ry', 'rz', 're', 'rr', 'rw', 'jaw', 'ear',
  'lfx', 'lfy', 'lfz', 'lfr', 'lfp', 'rfx', 'rfy', 'rfz', 'rfr', 'rfp', 'shrug', 'root', 'rooty', 'lk', 'rk', 'x1', 'x2', 'x3', 'wx', 'wy', 'wz', 'cal', 'cue', 'cgi'];
export const K = Object.fromEntries(KEYS.map((k, i) => [k, i])); export const NK = KEYS.length;
export function mk(o, base) { const a = base ? new Float32Array(base) : new Float32Array(NK); for (const k in o) { if (!(k in K)) throw new Error('pose ' + k); a[K[k]] = o[k]; } return a; }
const SW = [['lx', 'rx'], ['ly', 'ry'], ['lz', 'rz'], ['le', 're'], ['lr', 'rr'], ['lw', 'rw'], ['lfx', 'rfx'], ['lfy', 'rfy'], ['lfz', 'rfz'], ['lfr', 'rfr'], ['lfp', 'rfp'], ['lk', 'rk']];
const NEG = ['px', 'pyaw', 'prol', 'syaw', 'srol', 'hyaw', 'hrol', 'lx', 'rx', 'lfx', 'rfx', 'lfr', 'rfr', 'root', 'x1', 'wx'];
export function mirrorObj(o) {
  const r = { ...o }; for (const [a, b] of SW) { delete r[a]; delete r[b]; if (a in o) r[b] = o[a]; if (b in o) r[a] = o[b]; }
  for (const k of NEG) if (k in r) r[k] = -r[k]; return r;
}
export function lerpPose(out, a, b, t) { for (let i = 0; i < NK; i++) out[i] = a[i] + (b[i] - a[i]) * t; return out; }

// guardia base (metros para un cuerpo de 2.05 m, personaje mirando a +z)
export const STANCE = mk({
  py: -.13, ppit: 6, spit: 10, pyaw: -14, syaw: -6, hyaw: 0, hpit: 2,
  lx: .15, ly: 1.50, lz: .50, le: 22, lr: 62, rx: -.17, ry: 1.47, rz: .40, re: 22, rr: 62,
  lfx: .20, lfz: .24, lfr: 6, rfx: -.24, rfz: -.20, rfr: -32, root: 0
});

const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), eu = new THREE.Euler(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4();
const v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), v6 = V(), v7 = V(), v8 = V(), v9 = V();
function basisQ(out, d0, n0, d1, n1) { // rota base (d0,n0) a (d1,n1)
  v7.crossVectors(d0, n0).normalize(); v8.crossVectors(v7, d0).normalize(); m1.makeBasis(d0, v8, v7);
  v7.crossVectors(d1, n1).normalize(); v8.crossVectors(v7, d1).normalize(); m2.makeBasis(d1, v8, v7);
  return out.setFromRotationMatrix(m2.multiply(m1.transpose()));
}
export class Rig {
  constructor(ch, height = 2.05) {
    this.ch = ch; const b = this.b = ch.bones; for (const n in b) { const u = b[n].userData; if (u.p0) { b[n].position.copy(u.p0); b[n].quaternion.copy(u.q0); } else { u.p0 = b[n].position.clone(); u.q0 = b[n].quaternion.clone(); } } this.s = (b.uarmL.userData.h.y + b.uarmR.userData.h.y) / 2 / 1.63; this.k = height / (2.05 * this.s);
    ch.root.scale.setScalar(this.k); this.h = {}; for (const n in b) this.h[n] = b[n].userData.h;
    this.arm = {}; this.leg = {};
    for (const s of ['L', 'R']) {
      const S = this.h['uarm' + s], E = this.h['farm' + s], H = this.h['hand' + s], dU = E.clone().sub(S), dF = H.clone().sub(E);
      this.arm[s] = { a: dU.length(), b: dF.length(), dU: dU.clone().normalize(), dF: dF.clone().normalize(), n: V().crossVectors(dU, dF).normalize(), fp: b['farm' + s].position.clone(), hp: b['hand' + s].position.clone() };
      const T = this.h['thigh' + s], C = this.h['calf' + s], F = this.h['foot' + s], dT = C.clone().sub(T), dC = F.clone().sub(C);
      this.leg[s] = { a: dT.length(), b: dC.length(), dT: dT.clone().normalize(), dC: dC.clone().normalize(), n: V(1, 0, 0), ank: F.y };
      this.leg[s].n.addScaledVector(this.leg[s].dT, -this.leg[s].n.dot(this.leg[s].dT)).normalize();
    }
    this.wq = {}; for (const n in b) this.wq[n] = new THREE.Quaternion(); this.wp = {}; for (const n in b) this.wp[n] = V();
    this.pu = .115; this.pel = b.pelvis.position.clone(); this.extra = {}; this.hand = { L: V(), R: V() }; this.headPos = V(); this.chestPos = V(); this.sq = { L: 1, R: 1 };
    this.punta = { L: { d: V(), largo: 0 }, R: { d: V(), largo: 0 } };
    // codos: hacia donde apuntan cuando la guardia los manda (w cuanto) y donde quedaron en el cuadro anterior
    this.codo = { L: { v: V(0, -1, 0), w: 0 }, R: { v: V(0, -1, 0), w: 0 } }; this.polo = { L: V(), R: V() };
    // cabeza suelta: d del hueso al centro; v cuanto va volando, vp y vq donde anda (en espacio del personaje)
    const cb = ch.meta && ch.meta.calabaza; this.cal = cb ? { r: cb.r, mango: .335, d: V(...cb.c).sub(b.head.userData.h), x: V(), q: new THREE.Quaternion(), v: 0, vp: V(), vq: new THREE.Quaternion() } : null;
  }
  // fija rotacion mundial (en espacio del personaje) y actualiza posicion mundial
  setW(n, q, parent) { this.wq[n].copy(q); const b = this.b[n]; if (parent) { b.quaternion.copy(q1.copy(this.wq[parent]).invert()).multiply(q); this.wp[n].copy(b.position).applyQuaternion(this.wq[parent]).add(this.wp[parent]); } else { b.quaternion.copy(q); this.wp[n].copy(b.position); } }
  apply(P, dt = 0, pelea = false) {
    const izq = this.punta.L.largo, der = this.punta.R.largo;
    this.torso(P);
    this.limb('L', P, dt, pelea); this.limb('R', P, dt, pelea);
    this.legs('L', P, pelea); this.legs('R', P, pelea); if (this.cal) this.calabaza(P);
    if (pelea) {
      if (this.despeja('L', 'R', P, K.lx, izq) && this.cal) this.calabaza(P);
      this.despeja('R', 'L', P, K.rx, der);
    }
    this.headPos.copy(this.b.head.position).applyQuaternion(this.wq.neck).add(this.wp.neck); this.chestPos.copy(this.wp.spine3);
  }
  // cadera, espalda, cuello y cabeza
  torso(P) {
    const g = k => P[K[k]], s = this.s, b = this.b;
    b.pelvis.position.set(this.pel.x + g('px') * s, this.pel.y + g('py') * s, this.pel.z + g('pz') * s);
    const Q = this._Q || (this._Q = new THREE.Quaternion()), Q2 = this._Q2 || (this._Q2 = new THREE.Quaternion());
    eu.set(g('ppit') * D, g('pyaw') * D, g('prol') * D, 'YXZ'); Q.setFromEuler(eu); this.setW('pelvis', Q);
    let par = 'pelvis'; const sp = [['spine1', .25], ['spine2', .35], ['spine3', .40]];
    for (const [n, w] of sp) { eu.set(g('spit') * w * D, g('syaw') * w * D, g('srol') * w * D, 'YXZ'); q2.setFromEuler(eu); Q2.copy(this.wq[par]).multiply(q2); this.setW(n, Q2, par); par = n; }
    // cabeza: orientacion absoluta, el cuello reparte
    eu.set(g('hpit') * D, g('hyaw') * D, g('hrol') * D, 'YXZ'); q3.setFromEuler(eu); const Hq = this._H || (this._H = new THREE.Quaternion()); Hq.copy(q3);
    Q2.copy(this.wq.spine3).slerp(Hq, .45); this.setW('neck', Q2, 'spine3'); this.setW('head', Hq, 'neck');
    if (this.cal) { b.head.position.copy(b.head.userData.p0); this.setW('head', Hq, 'neck'); }
    if (b.jaw) b.jaw.rotation.set(Math.max(this.jmin || 0, g('jaw')) * D, this.jy || 0, this.jz || 0);
    for (const sd of ['L', 'R']) if (b['oreja' + sd]) b['oreja' + sd].rotation.set(-g('ear') * D * .6, 0, (sd === 'L' ? -1 : 1) * g('ear') * D * .5);
    for (const n in this.extra) this.extra[n](b[n], P);
  }
  // la calabaza de Tizón: sentada en el antebrazo izquierdo (cal 0), pegada al puño (cal 1), en el cuello (cue 1) o volando
  calabaza(P) {
    const c = this.cal, s = this.s, b = this.b, W = this.wp.handL, E = this.wp.farmL, u = P[K.cue], X = c.x, Q = c.q.copy(this._H), f = v1.copy(W).sub(E).normalize(), al = THREE.MathUtils.smoothstep(f.y, .45, .80), k = Math.max(P[K.cal], al * (1 - u));   // con el brazo en alto la levanta como trofeo
    X.copy(E).lerp(W, .86); v2.set(0, 1, 0).addScaledVector(f, -f.y).normalize(); X.addScaledVector(v2, .150); v3.copy(this.wp.spine3).sub(X); v3.y = 0; X.addScaledVector(v3.normalize(), -.012); q1.setFromAxisAngle(v4.set(0, 0, 1), 7 * D); Q.multiply(q1);
    if (k > .001) { // en el puño mira hacia donde va el golpe
      const d = v2.copy(this.arm.L.dF).applyQuaternion(this.wq.handL).normalize(); v3.copy(W).addScaledVector(d, c.mango + (.05 + .0017 * Math.max(0, P[K.jaw])) * al * (1 - P[K.cal])); const up = v4.set(0, 1, 0); if (Math.abs(d.y) > .75) up.set(0, .25, -1).applyQuaternion(this.wq.spine3); v5.crossVectors(up, d).normalize(); v6.crossVectors(d, v5); m1.makeBasis(v5, v6, d); q2.setFromRotationMatrix(m1); q3.copy(this._H).slerp(q2, .62 * (1 - .82 * al)); X.lerp(v3, k); Q.slerp(q3, k); }
    if (u > .001) { v3.copy(b.head.userData.p0).applyQuaternion(this.wq.neck).add(this.wp.neck).add(v4.copy(c.d).applyQuaternion(this._H)); X.lerp(v3, u); X.z += Math.sin(Math.min(1, u) * Math.PI) * .07 * s; Q.slerp(this._H, u); }
    if (P[K.cgi]) { q1.setFromAxisAngle(v4.set(0, 1, 0), P[K.cgi] * D); Q.multiply(q1); }
    if (c.v > 0) { X.lerp(c.vp, c.v); Q.slerp(c.vq, c.v); }
    const H = this.wp.head.copy(X).sub(v3.copy(c.d).applyQuaternion(Q)); this.wq.head.copy(Q); q1.copy(this.wq.neck).invert(); b.head.position.copy(H).sub(this.wp.neck).applyQuaternion(q1); b.head.quaternion.copy(q1).multiply(Q);
  }
  // la clavicula sigue a la mano; deja en out el centro del hombro
  hombro(sd, P, tgt, out) {
    const m = sd === 'L' ? 1 : -1, s = this.s, cl = 'clav' + sd, fwd = THREE.MathUtils.clamp((tgt.z / s - .45) * 34, -8, 26), up = THREE.MathUtils.clamp((tgt.y / s - 1.45) * 34, -6, 26) + P[K.shrug];
    eu.set(0, -m * fwd * D, m * up * D, 'YXZ'); q2.setFromEuler(eu); this._c = this._c || new THREE.Quaternion(); this._c.copy(this.wq.spine3).multiply(q2); this.setW(cl, this._c, 'spine3');
    return out.copy(this.b['uarm' + sd].position).applyQuaternion(this.wq[cl]).add(this.wp[cl]);
  }
  // donde va la muñeca para que el centro del guante quede en G con el codo hacia ese polo
  muneca(sd, P, G, polo, out) {
    const A = this.arm[sd], a = A.a, b = A.b, s = this.s; out.copy(G); for (let i = 0; i < 4; i++) {
      const Sh = this.hombro(sd, P, out, v2), dir = v3.copy(out).sub(Sh), L = THREE.MathUtils.clamp(dir.length(), Math.abs(a - b) + .08 * s, (a + b) * .992); dir.normalize(); const po = v4.copy(polo).addScaledVector(dir, -polo.dot(dir)).normalize(), x = (a * a - b * b + L * L) / (2 * L), h = Math.sqrt(Math.max(a * a - x * x, 0));
      const E = v5.copy(Sh).addScaledVector(dir, x).addScaledVector(po, h), W = v6.copy(Sh).addScaledVector(dir, L); out.copy(G).addScaledVector(W.sub(E).normalize(), -this.pu * s); } return out;
  }
  // Resolver los dos huesos hasta el centro del guante o la calabaza.
  // El tramo rígido acompaña al antebrazo y conserva su longitud al estirar.
  apunta(sd, destino, muneca, peso, calabaza) {
    const p = this.punta[sd];
    p.peso = peso;
    p.largo = peso * (calabaza ? this.cal.mango : this.pu * this.s);
    p.d.copy(destino).addScaledVector(muneca, -this.s).multiplyScalar(peso);
  }
  despeja(sd, op, P, i, extra, repasa = true) {
    // Al fijar el puño al blanco se desvanece la corrección. Aplicarla
    // de golpe al soltarlo producía un tirón al recoger el brazo.
    const punta = this.punta[sd], k = extra ? 1 - THREE.MathUtils.smoothstep(punta.peso, .35, .95) : 1;
    if (!k) return false;
    const d = aparta(this, sd, op).multiplyScalar(k);
    if (d.lengthSq() < .000004 * this.s * this.s) return false;
    const revisar = repasa && d.lengthSq() > .0016 * this.s * this.s;
    const h = this.wp['hand' + sd];
    if (extra) {
      // Corregir desde la mano resuelta, sin deshacer el límite de velocidad.
      punta.largo = extra;
      d.addScaledVector(v1.subVectors(this.puno[sd], h), extra / (this.s * this.pu)).sub(punta.d);
    }
    P[i] = (h.x + d.x) / this.s; P[i+1] = (h.y + d.y) / this.s; P[i+2] = (h.z + d.z) / this.s;
    this.limb(sd, P, 0, true, true);
    if (revisar) this.despeja(sd, op, P, i, extra, false);
    return true;
  }
  limb(sd, P, dt, pelea = false, corrige = false) {
    const l = sd === 'L', m = l ? 1 : -1, s = this.s, A = this.arm[sd], b = this.b, p = l ? 'l' : 'r', g = k => P[K[p + k]];
    const tgt = v1.set(g('x') * s, g('y') * s, g('z') * s);
    const cl = 'clav' + sd, Sh = this.hombro(sd, P, tgt, v2);
    const punta = this.punta[sd], extra = punta.largo;
    if (extra) tgt.add(punta.d);
    if (pelea && dt > 0) frena(this, sd, tgt, punta, dt);
    punta.largo = 0;
    const dir = v3.copy(tgt).sub(Sh); let L = dir.length(); dir.multiplyScalar(1 / Math.max(L, 1e-5));
    const limite = pelea ? 1.085 + .135 * THREE.MathUtils.smoothstep(extra / s, 0, .10) : 1.22;
    const mx = (A.a + A.b) * .992, k = THREE.MathUtils.clamp((L - extra) / mx, 1, limite);
    const a = A.a * k, bb = A.b * k + extra;
    L = THREE.MathUtils.clamp(L, Math.abs(a - bb) + .08 * s, mx * k + extra);
    this.sq[sd] = k;
    b['farm' + sd].position.copy(A.fp).multiplyScalar(k); b['hand' + sd].position.copy(A.hp).multiplyScalar(k);
    // polo del codo: 0 abajo, 90 afuera
    const e = g('e') * D, pole = v4.set(m * Math.sin(e), -Math.cos(e), -.28).applyAxisAngle(v9.set(0, 1, 0), (P[K.pyaw] + P[K.syaw] * .6) * D); const cd = this.codo[sd]; if (cd.w > .001) pole.normalize().lerp(v9.copy(cd.v).normalize(), cd.w); pole.addScaledVector(dir, -pole.dot(dir)); if (pole.lengthSq() < 1e-4) pole.set(m, 0, 0).addScaledVector(dir, -m * dir.x); pole.normalize();
    const x = (a * a - bb * bb + L * L) / (2 * L), h = Math.sqrt(Math.max(a * a - x * x, 0));
    // el codo gira rapido pero nunca salta de un lado a otro en un solo cuadro
    const pv = this.polo[sd];
    if (corrige) {
      v9.copy(pv).addScaledVector(dir, -pv.dot(dir));
      if (v9.lengthSq() > .001) pole.copy(v9).normalize();
    }
    if (dt > 0 && pv.lengthSq() > .5) {
      // Con la mano cerca del hombro, proyectar solo el polo puede
      // invertir el brazo. Buscar el arco más corto desde el codo real.
      if (pelea) v9.subVectors(this.wp['farm' + sd], Sh);
      else v9.copy(pv);
      v9.addScaledVector(dir, -v9.dot(dir));
      if (v9.lengthSq() > .001) {
        v9.normalize();
        const an = v9.angleTo(pole), giro = dt * (pelea ? 15 : 24);
        if (an > giro) {
          const sg = dir.dot(v7.crossVectors(v9, pole)) < 0 ? -1 : 1;
          pole.copy(v9).applyAxisAngle(dir, sg * giro);
        }
      }
    }
    if (pelea && !corrige) abreCodo(this, Sh, dir, pole, x, h);
    const El = v5.copy(Sh).addScaledVector(dir, x).addScaledVector(pole, h), Ha = v6.copy(Sh).addScaledVector(dir, L);
    if (pelea && dt > 0) recogeCodo(this, sd, dt, extra ? punta.peso : 0, Sh, El, Ha, a, bb, dir, pole);
    if (pelea) despejaSien(this, Sh, El, dir, pole);
    pv.copy(pole);
    const n = this._n || (this._n = V()); n.crossVectors(pole, dir).normalize(); const dU = this._dU || (this._dU = V()), dF = this._dF || (this._dF = V()); dU.copy(El).sub(Sh).normalize(); dF.copy(Ha).sub(El).normalize();
    basisQ(q2, A.dU, A.n, dU, n); this._u = (this._u || new THREE.Quaternion()).copy(q2); this.setW('uarm' + sd, this._u, cl);
    basisQ(q2, A.dF, A.n, dF, n); const rq = this._r || (this._r = new THREE.Quaternion()), fq = this._f || (this._f = new THREE.Quaternion()), hq = this._h || (this._h = new THREE.Quaternion());
    const ro = g('r') * m * D; rq.setFromAxisAngle(dF, ro * .45); fq.copy(rq).multiply(q2); this.setW('farm' + sd, fq, 'uarm' + sd);
    rq.setFromAxisAngle(dF, ro); hq.copy(rq).multiply(q2); if (g('w')) { rq.setFromAxisAngle(n, g('w') * D); hq.premultiply(rq); } this.setW('hand' + sd, hq, 'farm' + sd); this.hand[sd].copy(this.wp['hand' + sd]).addScaledVector(dF, .14 * s); (this.puno || (this.puno = { L: V(), R: V() }))[sd].copy(this.wp['hand' + sd]).addScaledVector(dF, this.pu * s);
  }
  legs(sd, P, pelea) {
    const l = sd === 'L', m = l ? 1 : -1, s = this.s, A = this.leg[sd], b = this.b, p = l ? 'l' : 'r', g = k => P[K[p + k]];
    const fr = g('fr') * D, fp = g('fp') * D, th = b['thigh' + sd]; const Hp = v2.copy(th.position).applyQuaternion(this.wq.pelvis).add(this.wp.pelvis);
    // Elevar el talón alrededor de la punta del pie según el tamaño de
    // la bota real. Un salto conserva la altura que trae de su propia clave.
    let y = A.ank + g('fy') * s;
    if (pelea && fp > 0) {
      const dedo = b['toe' + sd].position;
      y = Math.max(y, .012 * s + Math.sin(fp) * dedo.z - Math.cos(fp) * dedo.y);
    }
    const tgt = v1.set(g('fx') * s, y, g('fz') * s); const dir = v3.copy(tgt).sub(Hp); let L = dir.length(); dir.multiplyScalar(1 / L); L = Math.min(L, (A.a + A.b) * .995);
    const kn = fr * .7 + m * g('k') * D, pole = v4.set(Math.sin(kn), 0, Math.cos(kn)); pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    const x = (A.a * A.a - A.b * A.b + L * L) / (2 * L), h = Math.sqrt(Math.max(A.a * A.a - x * x, 0)); const Kn = v5.copy(Hp).addScaledVector(dir, x).addScaledVector(pole, h), An = v6.copy(Hp).addScaledVector(dir, L);
    const n = this._n || (this._n = V()); n.crossVectors(dir, pole).normalize().negate(); const dT = this._dU || (this._dU = V()), dC = this._dF || (this._dF = V()); dT.copy(Kn).sub(Hp).normalize(); dC.copy(An).sub(Kn).normalize();
    this._u = this._u || new THREE.Quaternion(); basisQ(q2, A.dT, A.n, dT, n); this._u.copy(q2); this.setW('thigh' + sd, this._u, 'pelvis');
    basisQ(q2, A.dC, A.n, dC, n); this._u.copy(q2); this.setW('calf' + sd, this._u, 'thigh' + sd);
    eu.set(fp, fr, 0, 'YXZ'); this._u.setFromEuler(eu); this.setW('foot' + sd, this._u, 'calf' + sd); this.b['toe' + sd].rotation.set(-Math.min(fp, 0) * 0 - Math.max(fp, 0) * .8, 0, 0);
  }
}
