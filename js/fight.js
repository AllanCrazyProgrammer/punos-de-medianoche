// Logica del combate: estados, impactos, inteligencia del rival, caidas, asaltos y poderes
import * as THREE from 'three';
import { M } from './moves.js';
import { APOYO, RESPIRO } from './vukan.js';
import { GOLPES, COMBOS, ESTILO } from './golpes.js';
import { clamp, lerp } from './actor.js';
import { CHARS, tir, vue } from './chars.js';
import { cuadra } from './caballo.js';
import { S, intensity, music, precarga } from './audio.js';
import { Heridas } from './dano.js';
import { GUARDIAS } from './guardias.js';
import { Caida } from './lona.js';
import { Repeticion } from './repeticion.js';
import { Furia } from './furia.js';
import { Estrategia } from './estrategia.js';
import { Postura } from './postura.js';
const ESPECIAL_R = { frenesi: 'Frenesí', vendas: 'Vendas malditas', descarga: 'Descarga', apagon: 'Apagón', vals: 'Vals oscuro', telon: 'Telón', suelta: 'Cabeza suelta' };
const CONTRA = ['acecho', 'estatua', 'sombras'], TIPO = { rDirecto: 'jab', rGancho: 'gancho', rCuerpo: 'cuerpo', rUpper: 'upper', rMazo: 'upper' };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const TMPC = new THREE.Color(), COSTO = { jab: 5, cuerpo: 7, gancho: 12, upper: 20 }, DANO = { jab: 3.4, cuerpo: 4.0, gancho: 6.8, upper: 11.5 };
const RET = { coraje: 1, amenaza: 1, grito: 1, esfuerzo: 1, aprieta: 1, dolorL: 2, dolorC: 2, dolorA: 2, dolorB: 2, burla: 3, cansancio: 4, jadeo: 4, miedo: 4, triste: 4, ko: 5, mareo: 6, sorpresa: 6, risa: 7, triunfo: 7 }; // numero de carita en assets/gestos_*.webp
export const NIVEL = { suave: { w: 1.25, d: .7, hp: .85, esp: 1.25, n: 'Suave' }, normal: { w: 1, d: 1, hp: 1, esp: 1, n: 'Normal' }, brutal: { w: .80, d: 1.3, hp: 1.2, esp: .72, n: 'Brutal' } };

// Dos brazos a distinta altura dejan un hueco en el centro de la guardia.
// Si el punto de choque cae en el hueco, acercarlo al guante más próximo.
function apoya(p, a, b, radio) {
  const g = p.distanceToSquared(a) < p.distanceToSquared(b) ? a : b;
  const d = p.distanceTo(g);
  return d > radio ? p.lerp(g, 1 - radio / d) : p;
}

export class Fight {
  constructor(o) { // {idJ, idR, aJ, aR, fx, arena, pipe, cam, ui, nivel, practica, asaltos}
    Object.assign(this, o); const rg = this.rg = { hpR: 1, dr: 1, dj: 1, w: 1, esp: 1, caidasR: 3, unaJ: 0, sinG: 0, oscuro: 0, reloj: 90, furia: 0, sed: 0, ...(o.reglas || {}) }, N0 = NIVEL[o.nivel || 'normal']; this.nv = { ...N0, w: N0.w * rg.w, d: N0.d * rg.dr, hp: N0.hp * rg.hpR, esp: N0.esp * rg.esp }; const cj = this.cj = CHARS[o.idJ], cr = this.cr = CHARS[o.idR]; this.t = 0; this.slowT = 0; this.slowK = 1; this.stop = 0; this.seqs = []; this.asalto = 1; this.nAs = rg.asaltos || o.asaltos || 3; this.reloj = rg.reloj; this.bai = 0; this.ultG = ''; this.colG = o.colG || CHARS[o.idJ].guantes; this.fase = 'intro'; this.inBuf = null; this.fila = []; this.held = {};
    this.estrategia = o.canal || o.practica ? null : new Estrategia(o.idR, o.nivel);
    this.aJ.personaje = o.idJ; this.aR.personaje = o.idR;
    this.aJ.postura = new Postura(o.idJ); this.aR.postura = new Postura(o.idR);
    this.aJ.alPisar = () => { if (this.fase === 'pelea') S.paso(cj.voz, .60); };
    this.aR.alPisar = () => { if (this.fase === 'pelea') S.paso(cr.voz, .46); };
    this.J = { hp: rg.hpJ ? Math.min(cj.hp, rg.hpJ) : cj.hp, max: cj.hp, st: 100, furia: rg.furiaJ || 0, estado: 'libre', t: 0, dir: 0, caidas: 0, rev: o.idJ === 'momia' && !rg.sinRev ? 1 : 0, lado: 1, dano: 0, crit: 0, vuln: 1, cansado: 0, ultAt: 0, combo: 0, comboT: 0, inv: 0, sombra: 0, sec: [], secT: -9, hd: 'L', toco: 0 };
    const hp = cr.rival.hp * this.nv.hp; this.R = { hp, max: hp, estado: 'espera', t: 0, espera: 1.6, guardia: 'alta', caidas: 0, fase: 0, abierto: 0, golpes: 0, cola: [], atk: null, dano: 0, lento: 1, lentoT: 0, esp: 0, recGuard: 0, off: 0, rev: o.idR === 'momia' ? 1 : 0, ultZona: null, zonaN: 0, invis: 0, dot: null, sinG: 0, arco: 0, remT: -9 };
    this.stats = { golpes: 0, fallos: 0, esquives: 0, perfectos: 0, contras: 0, recibidos: 0, maxCombo: 0, combos: 0, tiempo: 0, furias: 0, paradas: 0, perfE: 0, uG: 0, cans: 0, rem: {}, tec: 0, pod: 0, devuelto: 0, fin: '', corta: 0, cubre: {}, esq: {}, toc: {}, baile: 0, apag: 0, rev: 0 };
    this.aJ.base.set(0, 0, .52); this.aR.base.set(0, 0, -.56 - (cr.alto - 2.05) * .35); this.aJ.off.set(0, 0, 0); this.aR.off.set(0, 0, 0); this.aJ.yaw = this.aR.yaw = 0; if (o.idJ === 'umbra') this.fx.preparaDobles(this.aJ); this.setMask(1); this.hJ = new Heridas(this.aJ, o.idJ); this.hR = new Heridas(this.aR, o.idR);
    this.aR.ponGuardias(GUARDIAS[o.idR]); this.aJ.ponGuardias(GUARDIAS[o.idJ], 1); this.fu = new Furia(this);
    // linea de vista: la camara sube lo necesario para que tu personaje nunca tape la cara del rival
    const cab = (x, s) => { x.rig.apply(x.stance); const c = x.rig.cal && s < 0, h = c ? x.rig.wp.neck : x.rig.headPos, k = x.rig.k; return [h.y * k + (c ? -.05 : .12) * k * x.rig.s, x.base.z + s * h.z * k]; }, [yj, zj] = cab(this.aJ, -1), [yr, zr] = cab(this.aR, 1); this.vista = { cy: yj, yj: yj + (cj.tope || .15), zj, yr: yr - (this.aR.rig.cal ? .29 : .42), yc: this.aR.rig.cal ? (this.aR.rig.wp.neck.y + .36 * this.aR.rig.s) * this.aR.rig.k : yr + .20 * this.aR.rig.k, zr };
    // En la cámara de combate el jugador tiene una escala distinta.
    // Conservar la altura de referencia incluso si luego se agacha.
    this.aR.postura.menton = yj - .06;
    this.aR.postura.pecho = 1.02 * this.aJ.rig.k;
    this.repeticion = new Repeticion(this);
  }
  // ---- utilidades
  get idm() { return this.idR === 'tizon' && this.fu.on ? 'tizonF' : this.idR; } mR(n) { return M[this.idm + '_' + n] || M[n]; } mJ(n) { return M[this.idJ + '_' + n] || M[n]; }
  en(t, f) { this.seqs.push({ t, f }); }
  seq(list) { for (const [t, f] of list) this.seqs.push({ t, f }); }
  slow(k, d) { this.slowK = k; this.slowT = d; }
  hitstop(d) { this.stop = Math.max(this.stop, d); }
  aimHead = () => { const p = this.aR.headC(this._ah || (this._ah = V())), k = this.aR.rig.k * this.aR.rig.s; p.z += .13 * k; p.y -= .05 * k; return p; }; aimBody = () => { const p = this.aR.belly(this._ab || (this._ab = V())); p.y += .10; p.z += .10; return p; };
  // cada golpe busca su lado: la mejilla con el recto, el costado de la cara con el gancho, el menton con el upper
  blanco(t, s) {
    const k = this.aR.rig.k * this.aR.rig.s, [dx, dy, dz] = { jab: [.055, -.01, .0], gancho: [.115, 0, -.055], upper: [.03, -.155, .035], cuerpo: [.10, .02, .02], centro: [0, .02, .02] }[t], o = V(), g = V(), g2 = V(), c = V(); const fn = () => {
      const cuerpo = t === 'cuerpo', hueco = this.R.hueco;
      // La mano sigue hacia donde estaba el rival al iniciar el paso.
      // Durante el regreso recupera su blanco sin saltar de un lado al otro.
      o.copy(cuerpo ? this.aimBody() : this.aimHead());
      if (hueco && this.t < hueco.fin) o.lerp(cuerpo ? hueco.pecho : hueco.cara, clamp((hueco.fin - this.t) / .06, 0, 1));
      o.x += s * dx * k; o.y += dy * k; o.z += dz * k; const A = this.aR, w = fn.ex = A.tpK; if (w < .01) return o;
      // si se cubre, mi guante llega al suyo: de frente, por fuera o por debajo, sin atravesarlo
      const S = s || 1, L = A.puno('L', g), R = A.puno('R', g2), a = (L.x - R.x) * S >= 0 ? L : R, b = a === L ? R : L, mx = (a.x + b.x) / 2, zf = Math.max(a.z, b.z); if (t === 'gancho') c.set(a.x + S * .165 * k, a.y - .01 * k, a.z + .05 * k); else if (t === 'upper') {
        // Subir por debajo del guante de ese lado aunque el rival no cierre los dos a la misma altura.
        c.set(s ? a.x * .72 + mx * .28 : mx, (s ? a.y : Math.min(a.y, b.y)) - .16 * k, (s ? a.z : zf) + .045 * k);
      } else c.set(s ? a.x * .65 + mx * .35 : mx, s ? a.y * .7 + b.y * .3 : (a.y + b.y) / 2, (s ? Math.max(a.z, zf - .06 * k) : zf) + .165 * k);
      apoya(c, a, b, .182 * k);
      return o.lerp(c, w);
    };
    fn.c = c; return fn;
  }
  cubre(z) { const R = this.R; return this.fase === 'pelea' && R.guardia === z && !(R.inv > 0) && !(R.sinG > 0) && !['cae', 'intro', 'fuera', 'sube', 'abierto', 'mareado', 'aviso', 'golpea', 'atrapado'].includes(R.estado); }
  pg() { // donde da el golpe del rival: el guante de ese lado, o los dos si viene por el centro
    const A = this.aJ, k = A.rig.k * A.rig.s, a = A.puno('L'), b = A.puno('R');
    const s = this.R.sd === 'L' ? 1 : this.R.sd === 'R' ? -1 : 0;
    if (this.R.mv?.both || !s) {
      const p = a.clone().lerp(b, .5);
      p.z -= .12 * k;
      return apoya(p, a, b, .158 * k);
    }
    if ((a.x - b.x) * s < 0) a.copy(b);
    a.x += s * .02 * k; a.z -= .13 * k; return a;
  }
  aimJ = () => {
    const p = this._aj || (this._aj = V()), k = this.aJ.rig.k * this.aJ.rig.s, q = this.vista;
    // Si esquiva, el ataque sigue hacia el hueco que dejó.
    if (this.J.estado === 'libre') { p.copy(this.pj()); if (!this.R.mv?.both) p.x += (this.R.atk?.s || 0) * .05; }
    else p.set(0, q.cy - .04 * k, q.zj - .13 * k);
    if (this.gjK > .01) p.lerp(this.pg(), this.gjK);
    const mv = this.R.mv, a = this.R.atk, fn = this.aimJ;
    fn.ex = 0;
    if (a && !a.sp && mv?.golpe && !mv.both && (mv.hand === 'l' || mv.hand === 'r')) {
      // La muñeca se orienta al punto de contacto con la cara o los guantes.
      const c = fn.c || (fn.c = V()); fn.ex = 1;
      c.copy(p); c.z -= .072 * k;
      if (a.m === 'rUpper') c.y -= .055 * k;
      if (a.m === 'rGancho') c.x -= (a.s || 0) * .065 * k;
    }
    return p;
  };
  aimJlow = () => {
    const p = this._al || (this._al = V());
    p.set(0, 1.02 * this.aJ.rig.k, this.aJ.base.z - .04);
    if (this.gjK > .01) p.lerp(this.pg(), this.gjK);
    return p;
  };
  // el golpe se estrella en los guantes del otro y la mano se regresa
  rebote(A, sd, r = .55) { A.play(M[sd === 'L' ? 'reboteI' : sd === 'R' ? 'reboteD' : 'reboteC']); A.rebota(r); this.fx.trailOff(A); }
  setMask(risa) { const m = this.aR.ch.meshes; if (m.mascara_risa) { m.mascara_risa.visible = !!risa; m.mascara_llanto.visible = !risa; } const k = this.aJ.ch.meshes; if (k.mascara_risa && this.fase === 'intro') { k.mascara_risa.visible = true; k.mascara_llanto.visible = false; } }
  furia(x) { const J = this.J; if (this.cj === CHARS.lobo && J.hp < J.max * .35) x *= 1.3; const a = Math.floor(J.furia); J.furia = clamp(J.furia + x, 0, 3); if (Math.floor(J.furia) > a) { this.ui.furia(Math.floor(J.furia)); S.perfect(); } }
  get spd() { const J = this.J; return this.cj.sp * (this.cj === CHARS.lobo && J.hp < J.max * .35 ? 1.2 : 1) * (J.cansado > 0 ? .68 : 1); }
  rVoice(k = 1) { S.growl(this.cr.voz, k); } setR(e) { this.R.estado = e; this.R.t = 0; if (e === 'abierto' || e === 'mareado' || e === 'atrapado') { this.aR.guardia('abierta'); this.seqR = null; } } setJ(e) { this.J.estado = e; this.J.t = 0; }
  // ---- entrada
  input(a, down = true) {
    this.held[a] = down; if (this.fase === 'furia') { if (down) this.fu.salta(); return; } if (this.fase === 'cuentaJ' && down) { this.mash(); return; } if (this.J.estado === 'atrapado' && down) { this.zafar(); return; } if (this.fase !== 'pelea') return; const J = this.J;
    if (!down) { if (a === 'guardia' && J.estado === 'guardia') { this.setJ('libre'); this.aJ.stop(); } return; }
    // con el rival abierto los golpes se forman en fila, para que un combo tocado rapido salga completo y en orden
    const ab = this.R.estado === 'abierto' || this.R.estado === 'mareado', g = !!COSTO[a]; if (!g) this.fila.length = 0; if (g && ab && this.fila.length) { this.fila.push({ a, t: .75 }); if (this.fila.length > 4) this.fila.shift(); return; }
    if (!this.act(a)) { if (g && ab) this.fila.push({ a, t: .75 }); else this.inBuf = { a, t: .24 }; }
  }
  esquiva(A, dir) {
    const id = A === this.aJ ? this.idJ : this.idR;
    const nombre = dir < 0 ? 'esquivaI' : dir > 0 ? 'esquivaD' : 'agacha';
    if (A === this.aR) this.R.hueco = { cara: this.aimHead().clone(), pecho: this.aimBody().clone(), fin: this.t + (dir ? .32 : .36) };
    A.play(M[id + '_' + nombre]);
    S.esquiva(id, dir * -A.facing);
  }
  act(a) {
    const J = this.J, A = this.aJ, e = J.estado; const canDef = e === 'libre' || e === 'guardia' || (e === 'ataca' && J.t > J.hitT + .02) || (e === 'ataca' && J.t < .05) || (e === 'esquiva' && J.t > .32) || (e === 'agacha' && J.t > .36);
    if (a === 'izq' || a === 'der') { if (!canDef) return false; J.dir = a === 'izq' ? -1 : 1; this.setJ('esquiva'); J.usado = 0; this.esquiva(A, J.dir); return true; }
    if (a === 'abajo') { if (!canDef) return false; this.setJ('agacha'); J.usado = 0; this.esquiva(A, 0); return true; }
    if (a === 'guardia') { if (this.rg.sinG) { if (!(this.pistaT > this.t)) { this.pistaT = this.t + 3; this.ui.aviso('Hoy no hay guardia', 'gris'); } return true; } if (!canDef) return false; this.stats.uG++; this.setJ('guardia'); A.play(M.guardia); return true; }
    if (COSTO[a]) { if (!(e === 'libre' || e === 'guardia' || (e === 'ataca' && J.t > J.durT * (J.toco ? .56 : .74)) || (e === 'esquiva' && J.t > .20) || (e === 'agacha' && J.t > .24))) return false; this.golpe(a); return true; }
    if (a === 'tecnica') { if (J.furia < 1 || !canDef || this.R.estado === 'cae') return J.furia < 1; J.furia -= 1; this.tecnica(); return true; }
    if (a === 'poder') { if (J.furia < 3 || !canDef || this.R.estado === 'cae') return J.furia < 3; J.furia = 0; this.poder(); return true; }
    return true;
  }
  golpe(tipo) {
    const J = this.J, A = this.aJ, c = this.busca(tipo); if (c) { this.remate(c); return; } this.ultG = tipo;
    const gp = GOLPES[this.idJ][tipo], costo = COSTO[tipo] * gp[2]; J.lado = J.estado === 'esquiva' ? (J.dir < 0 ? -1 : 1) : -J.lado; const mv = M[this.idJ + '_' + tipo + (J.lado < 0 ? 'I' : 'D')], sp = this.spd * (J.st < costo ? .7 : 1); this.setJ('ataca'); J.tipo = tipo; J.toco = 0; J.hitT = mv.hit / sp; J.durT = mv.keys[mv.keys.length - 1][0] / sp; J.dado = 0; J.st = Math.max(0, J.st - costo / this.cj.st); J.pausa = this.t - (J.finG || -9); J.finG = this.t + J.durT; J.ultAt = this.t; if (J.st <= 0 && J.cansado <= 0) { J.cansado = 1.5; this.stats.cans++; S.tired(); this.ui.aviso('Sin aguante', 'gris'); }
    J.hd = mv.hand === 'l' ? 'L' : mv.hand === 'r' ? 'R' : J.lado < 0 ? 'L' : 'R'; J.bl = this.blanco(tipo, mv.hand === 'h' || mv.both ? 0 : J.lado); A.play(mv, { speed: sp, aim: J.bl }); J.sono = 0; ESTILO[this.idJ].sale(this.ctx(A, J.lado, J.hd, tipo, J.hitT, J.bl)); this.trailJ = J.hitT + .12 / sp; this.stats.golpes++; this.cara(A, 'esfuerzo', { d: J.durT * .8, a: .04, s: .10 });
  }
  ctx(A, s, sd, t, h, T) { return { fx: this.fx, A, s, sd, t, h, T, en: (q, f) => this.en(q, f) }; }
  // ---- combos: solo cuentan los golpes que entran con el rival abierto o mareado
  suma(t) { const J = this.J; if (this.t - J.secT > .95) J.sec = []; J.sec = J.sec.concat(t).slice(-5); J.secT = this.t; J.toco = 1; this.guiaCombo(); }
  corta() { const J = this.J; if (!J.sec.length) return; J.sec = []; this.ui.ruta(null); }
  busca(t) {
    const J = this.J, R = this.R; if (!J.sec.length || this.t - J.secT > .95 || R.inv > 0 || (R.estado !== 'abierto' && R.estado !== 'mareado')) return null; const q = J.sec.concat(t); let m = null;
    for (const c of COMBOS[this.idJ]) { const n = c.s.length; if (n <= q.length && (!m || n > m.s.length) && c.s.every((x, i) => x === q[q.length - n + i])) m = c; } return m;
  }
  guiaCombo() { // el combo mas adelantado: cuantos golpes lleva y cual sigue
    const q = this.J.sec; let m = null, a = 0; for (const c of COMBOS[this.idJ]) for (let n = Math.min(q.length, c.s.length - 1); n > a; n--) if (c.s.slice(0, n).every((x, i) => x === q[q.length - n + i])) { m = c; a = n; break; } this.ui.ruta(m, a);
  }
  mueve(nm, s = 0, sp = 1, cuerpo = 0) {
    const J = this.J, A = this.aJ; if (J.estado !== 'remate') return; const mv = M[nm + (M[nm] ? '' : s < 0 ? 'I' : 'D')], hs = mv.hand === 'l' ? -1 : mv.hand === 'r' ? 1 : 0, t = cuerpo ? 'cuerpo' : /upper|luna/.test(nm) ? 'upper' : /jab/.test(nm) ? 'jab' : mv.both || mv.hand === 'h' ? 'centro' : 'gancho';
    J.hd = mv.hand === 'r' ? 'R' : 'L'; J.bl = this.blanco(t, mv.both || mv.hand === 'h' ? 0 : mv.rev ? -hs : hs); A.play(mv, { speed: sp, aim: J.bl }); this.trailJ = mv.keys[mv.keys.length - 1][0] / sp;
  }
  da(d, t, k = 1, s = this.J.lado, o = {}) { // un impacto del remate
    const R = this.R, q = this.aR.rig.k * this.aR.rig.s, p = (t === 'cuerpo' ? this.aimBody() : this.aimHead()).clone(); p.z += .03; p.x += s * (t === 'upper' ? 0 : .07) * q; if (t === 'upper' && !o.abajo) p.y -= .10 * q; if (o.al) p.add(V(rnd(-.12, .12), rnd(-.24, .06), 0)); if (this.fase !== 'pelea' || ['cae', 'fuera', 'sube'].includes(R.estado)) return p;
    this.J.lado = s || 1; if (o.fin) { R.finBloq = 0; this.slow(.42, .16); this.cam.golpe(1); } this.conecta(d * this.cj.pw * (this.critR || 1) * (R.estado === 'mareado' ? 1.14 : 1.05), t, p, k, 0, o.quieto ? 1 : 0, o); if (o.fin && R.estado !== 'cae') S.crowd(1.2, 1.4, .14); return p;
  }
  remate(c) {
    const J = this.J, R = this.R, s = J.lado = -J.lado; this.setJ('remate'); this.critR = 1; if (J.crit) { this.critR = 1.35; J.crit = 0; this.aJ.ch.cu.uFade.value = 1; } J.sec = []; J.ultAt = this.t; J.st = Math.max(0, J.st - 9); this.inBuf = null; this.fila.length = 0; this.stats.combos++; this.stats.rem[c.n] = (this.stats.rem[c.n] || 0) + 1; this.ultG = c.n; R.finBloq = 1; R.cola = []; this.ui.ruta(null); this.ui.remate(c); this.cara(this.aJ, 'grito', { d: .9, a: .06, pri: 1 }); S.remate(this.idJ); const dur = c.f(this, s); R.abierto = Math.max(R.abierto, dur + .3); R.golpes = Math.max(R.golpes, 2);
    this.en(dur - .04, () => { R.finBloq = 0; if (this.fase !== 'pelea') return; if (R.hp <= 0) { this.caeR(); return; } if (c.ef) this.efecto(c.ef); if (!c.ef || !['mareo', 'corriente'].includes(c.ef[0])) { R.abierto = .42; R.golpes = Math.min(R.golpes, 2); } this.furia(.10 + .05 * c.s.length); }); this.en(dur, () => { if (J.estado === 'remate') this.setJ('libre'); });
  }
  efecto([e, d, n, v]) {
    const J = this.J, R = this.R; if (v) this.cura(v);
    if (e === 'sangra' || e === 'plaga' || e === 'quema') R.dot = { tipo: e, t: d, d: e === 'plaga' ? 2.2 : 1.9, a: 0 }; else if (e === 'guardia') { R.sinG = d; this.poseGuardia(); } else if (e === 'lento') { R.lento = 1.45; R.lentoT = d; } else if (e === 'corriente') { R.abierto = d; R.golpes = 4; R.arco = d; } else if (e === 'aguante') { J.st = 100; J.cansado = 0; } else if (e === 'vida') this.cura(d); else if (e === 'sombra') { J.crit = 1; this.aJ.ch.cu.uFade.value = .35; }
    else if (e === 'mareo') { if (this.t - R.remT > 5) { R.remT = this.t; this.marea(d, n); } else { R.abierto = .55; R.golpes = 2; } }
    if (['sangra', 'plaga', 'quema', 'guardia', 'lento'].includes(e)) this.ui.efecto(e, d);
  }
  // ---- resolucion de golpes del jugador
  resuelveJ() {
    const J = this.J, R = this.R, t = J.tipo, p = J.bl().clone(), zona = t === 'cuerpo' ? 'baja' : 'alta', cu = this.aR.tpK, ks = this.aR.rig.k * this.aR.rig.s; p.z += .03 * (1 - cu); if (t === 'upper') p.y += (.10 - .02 * cu) * ks; else if (t === 'gancho') p.x -= J.lado * .08 * cu * ks; else p.z -= .07 * cu * ks; let d = DANO[t] * GOLPES[this.idJ][t][1] * this.cj.pw * rnd(.92, 1.08);
    if (['cae', 'intro', 'fuera', 'sube'].includes(R.estado)) return; if (R.inv > 0) { S.whoosh(1); this.stats.fallos++; return; }
    if (J.crit) { d *= 2; J.crit = 0; this.ui.aviso('Golpe de sombra', 'violeta'); this.aJ.ch.cu.uFade.value = 1; } if (J.brasa) { J.brasa = 0; d *= 1.4; this.ui.aviso('Rescoldo', 'oro'); this.fx.rise(p, '#ff8a2a', 12, 5, .04, 2.4, .2, .7); if (this.aJ.jin) this.aJ.jin.brasa(1.4); }
    if (R.estado === 'abierto' || R.estado === 'mareado') { d *= R.estado === 'mareado' ? 1.32 : 1.14; this.conecta(d, t, p, 1); if (R.estado === 'cae') return; this.suma(t); R.golpes--; if (R.golpes <= 0) { R.abierto = Math.min(R.abierto, .30); R.fin = 1; } return; }
    if (R.estado === 'aviso' && R.atk.rompe) { // esta cargando: al cuerpo se le puede cortar
      const a = R.atk; if (zona === 'baja') { a.faltan--; this.conecta(d * .85, t, p, .8, 0, 1); if (R.estado === 'cae') return; this.aR.hit({ spit: 170, pz: -1.6, hpit: 90 }); S.zap(.12, .14); for (let i = 0; i < 3; i++) this.fx.bolt(p, p.clone().add(V(rnd(-.4, .4), rnd(-.3, .5), rnd(-.1, .1))), '#9fdcff', .12, .008, .12); this.ui.rompe(a.faltan, 0); R.t = Math.max(0, R.t - .10); if (a.faltan <= 0) this.interrumpe(); }
      else { S.block(this.idJ, J.hd, t, this.idR); this.fx.block(p); this.aJ.comprime(J.hd, .6); this.rebote(this.aJ, J.hd); this.trailJ = 0; if (!(this.pistaT > this.t)) { this.pistaT = this.t + 4; this.ui.aviso('Al cuerpo', 'gris'); } } return;
    }
    if (R.estado === 'aviso') {
      const falta = R.atk.w * R.wk - R.t, limpio = J.pausa > .16 && !R.quem; const inter = this.cr !== CHARS.galvano || R.atk.m === 'rDirecto' || R.atk.m === 'rCuerpo';
      if (falta < .30 * Math.sqrt(this.nv.w) && inter && (!R.atk.sp || CONTRA.includes(R.atk.sp)) && limpio) { d *= 1.65; this.stats.contras++; this.furia(.55); S.counter(); this.ui.aviso('¡Contragolpe!', 'oro'); this.cara(this.aJ, 'risa', { d: .9, a: .10, pri: 1 }); this.slow(.35, .28); this.conecta(d, t, p, 1.5, 1); if (R.estado === 'cae') return; this.marea(1.55, 6); this.fu.cobra(); this.corta(); this.suma(t); if (this.cj === CHARS.vesperia) this.cura(6); return; }
      if (!R.quem && !(this.pistaT > this.t)) { this.pistaT = this.t + 5; this.ui.aviso(falta > .30 ? 'Muy pronto' : 'Golpeas sin pausa', 'gris'); } R.quem = 1; this.conecta(d * .4, t, p, .4, 0, 1); return;
    }
    if (R.estado === 'golpea') { return; }
    this.corta(); if (R.guardia === zona && !(R.sinG > 0)) { // bloqueado
      S.block(this.idJ, J.hd, t, this.idR); this.fx.block(p); this.tapaZ = zona; this.tapaT = this.t + .20; { const fu = { jab: .75, cuerpo: .9, gancho: 1.1, upper: 1.15 }[t] * Math.min(1.25, this.cj.pw), mv = this.aJ.move; this.aR.bloquea(t, J.lado, fu); this.aJ.comprime(J.hd, .6); this.hitstop(.03 + .022 * fu); this.cam.shake(.16 * fu); this.rebote(this.aJ, mv && (mv.both || mv.hand === 'h') ? 'C' : J.hd); this.trailJ = 0; } J.st = Math.max(0, J.st - 4); const ch = t === 'gancho' ? .22 : t === 'upper' ? .16 : .06; this.impacto(R, t, p, J.lado); this.dana(d * ch); this.stats.fallos++; if (t === 'gancho') R.guardia = zona === 'alta' ? 'baja' : 'alta'; J.combo = 0; this.arena.shake = .3; R.bloq = this.t - (R.bloqT || -9) < .9 ? R.bloq + 1 : 1; R.bloqT = this.t; this.cara(this.aR, 'aprieta', { d: .30, a: .02, s: .14, pri: 1, sigue: R.bloq >= 2 ? () => this.cara(this.aR, 'burla', { d: .9, a: .12, s: .3 }) : null }); if (R.bloq >= 2 && R.estado === 'espera') R.espera = Math.min(R.espera, .08); else if (Math.random() < .30 + .12 * R.fase && R.estado === 'espera') R.espera = Math.min(R.espera, .12); return;
    }
    J.toque = 1; this.conecta(d * (R.sinG > 0 ? .80 : .46), t, p, .5); J.toque = 0; if (R.ultZona === zona) R.zonaN++; else { R.ultZona = zona; R.zonaN = 1; } if (R.zonaN >= 2 || Math.random() < .28 + .12 * R.fase) { R.guardia = zona; R.zonaN = 0; } R.espera = Math.max(R.espera, .16);
  }
  reacciona(A, tipo, s) {
    const n = tipo === 'cuerpo' ? 'dolorCuerpo' : tipo === 'upper' ? 'dolorArriba'
      : (tipo === 'jab' ? 'dolorJab' : 'dolor') + (s * A.facing < 0 ? 'D' : 'I');
    A.play(M[A.personaje + '_' + n] || M[n]);
  }
  // Guardar el último contacto de cada defensor. Las técnicas con varios
  // golpes y los duelos pueden confirmar la caída más tarde que el impacto.
  impacto(defensor, tipo, p, lado, poder = false) {
    const local = defensor === this.J, autor = local ? this.cr : this.cj;
    if (!local && !poder && this.J.estado === 'ataca') this.estrategia?.recibe(this.t, tipo);
    const nombre = local && !this.duelo ? ESPECIAL_R[autor.rival.esp] : autor.poder[0];
    defensor.impacto = { t: this.t, tipo, p: p.clone(), lado: lado || 1,
      poder: poder ? (local ? this.idR : this.idJ) : null, nombrePoder: poder ? nombre : null };
  }
  registraRecibido(a, p) {
    this.impacto(this.J, a.low ? 'cuerpo' : a.tipo || TIPO[a.m] || 'gancho', p, a.s, a.poder);
  }
  conecta(d, t, p, k = 1, contra = 0, leve = 0, o = null) {
    // Los golpes diferidos de una técnica terminan al producirse la caída.
    if (this.fase !== 'pelea') return;
    if (this.practica && this.J.estado === 'ataca' && !leve) this.practicado = t;
    this.impacto(this.R, o?.abajo ? 'cuerpo' : t, p, this.J.lado, this.J.estado === 'especial' && this.ultG === 'poder');
    this.ult = { p: this.R.impacto.p, s: this.J.lado, h: this.aR.headC(V()), t: this.t };
    this.R.bloq = 0;
    const J = this.J, R = this.R, A = this.aR, fz = { jab: .45, cuerpo: .55, gancho: .95, upper: 1.35 }[t] || 1.2, s = J.lado, lz = this.cr.claro || 1; J.combo++; J.comboT = 1.3; this.stats.maxCombo = Math.max(this.stats.maxCombo, J.combo); if (J.combo >= 3) this.ui.combo(J.combo);
    const directo = J.estado === 'ataca' || J.estado === 'remate', material = directo || k >= 1.25;
    S.punch(fz + (contra ? .5 : 0), t === 'cuerpo', leve && k <= .4 ? 'roce' : t, material ? this.idJ : '', this.idR, s);
    if (material) S.capa(this.idJ, Math.min(1.3, fz), t, directo ? J.hd : '');
    this.fx.hit(p, fz * (.7 + .3 * k), this.colG, s * -.9 * (t === 'upper' ? 0 : 1), this.cr.mat, 0, this.J.estado === 'ataca' ? this.J.bl : null); this.arena.light(p, '#ffe3c6', (.16 + .34 * Math.min(1, fz)) * lz); this.fu.toque(p, fz);
    const fu = Math.min(1.7, fz * (.75 + .25 * k)); A.carne(p, V(t === 'gancho' ? -s * .85 : -s * .3, t === 'upper' ? .85 : 0, t === 'upper' ? -.4 : t === 'gancho' ? -.5 : -.95), (.018 + .038 * fu) * (this.cr.carne || 1), t === 'cuerpo' ? .20 : .15, t === 'cuerpo' ? 'spine2' : 'head', TMPC.set('#ffcf9a').multiplyScalar((.28 + .34 * Math.min(1.1, fu)) * lz));
    if (directo) this.aJ.comprime(J.hd, .5 + .5 * fu);
    if (J.estado === 'ataca') ESTILO[this.idJ].pega(this.ctx(this.aJ, s, J.hd, t, 0, J.bl), p, k);
    if (fz > .8 || contra) this.cam.golpe(.35 + .45 * fz + (contra ? .4 : 0));
    const pausa = { jab: .040, cuerpo: .070, gancho: .090, upper: .118 }[t] || .108;
    this.hitstop(pausa * (contra ? 1.6 : leve ? .6 : 1)); this.cam.shake(.30 * fz + (contra ? .3 : 0)); this.pipe.fx.chroma = Math.max(this.pipe.fx.chroma, .4 * fz); this.arena.shake = Math.max(this.arena.shake, .5 * fz); this.vib(fz > .8 ? 28 : 12);
    if (!leve && (contra || (R.estado !== 'aviso' && R.estado !== 'golpea'))) this.reacciona(A, o?.abajo ? 'cuerpo' : t, s);
    A.absorbe(t, s, fu * (leve ? .52 : contra ? 1.24 : 1), o?.abajo);
    this.duelen(A, t, s, fu, o); A.ch.cu.uFlash.value.set('#ffe9d0').multiplyScalar((.015 + .03 * fz) * lz); if (J.estado !== 'especial') this.furia((leve ? .003 : J.toque || J.estado === 'remate' ? .010 : .036) * (1 + fz)); if (this.cj === CHARS.vesperia) this.cura(d * .05); this.hR.golpe(t === 'cuerpo' ? 'T' : t === 'upper' ? 'C' : s < 0 ? 'R' : 'L', d / R.max); this.dana(d, !leve && (fz > .8 || contra || J.estado === 'especial' || (o && o.fin)));
    if (!leve && R.estado !== 'cae') S.dolor(this.cr.voz, t, contra ? 1.14 : k < .8 ? .74 : 1);
  }
  // Tizón: cada anillo es un séptimo de su vida. Un golpe fuerte siempre apaga uno; los ligeros lo dejan temblando
  anillo(d, f) {
    const R = this.R, u = R.max / 7, v = R.hp - (Math.ceil(R.hp / u - 1e-4) - 1) * u; if (f && this.t >= (R.anT || 0)) { R.anT = this.t + (this.fu.on && this.J.estado !== 'especial' ? 1.5 : .85); return Math.max(d, v + .001); }
    if (d < v) return d; if (!f && !(this.pistaT > this.t)) { this.pistaT = this.t + 5; this.ui.aviso('Falta un golpe fuerte', 'gris'); } return Math.max(0, v - .4);
  }
  dana(d, fuerte = 0) { const R = this.R; d *= (this.cr.def > 1 ? 1.04 : 1) * this.fu.dura() * this.rg.dj; if (this.idR === 'tizon' && !this.duelo) d = this.anillo(d, fuerte); if (this.rg.sed && !this.practica) this.cura(d * .30); R.hp = Math.max(0, R.hp - d); this.J.dano += d; this.ui.vida(); if (this.practica) { R.hp = Math.max(R.hp, R.max * .35); return; } if (R.hp <= 0 && R.estado !== 'cae' && !R.finBloq) this.caeR(); }
  cura(x) { const J = this.J; J.hp = Math.min(J.max, J.hp + x); this.ui.vida(); }
  marea(d, n) { if (this.fase !== 'pelea') return; const R = this.R; this.setR('mareado'); R.abierto = d; R.golpes = n; R.fin = 0; R.cola = []; this.aR.ch.cu.uRim.value.set(0, 0, 0); this.fx.trailOff(this.aR); }
  interrumpe() { // le tronaste la carga en las manos
    const A = this.aR, c = A.chest(); S.thunder(); S.counter(); this.stats.corta++; this.ui.aviso('¡Interrumpido!', 'oro'); for (let i = 0; i < 7; i++) this.fx.bolt(c, c.clone().add(V(rnd(-.8, .8), rnd(-.9, .8), rnd(-.2, .2))), '#cfe8ff', .26, .013, .18); this.arena.rayo(1.3); this.cam.shake(.9); this.slow(.3, .3); this.furia(.5); this.stats.contras++; A.play(M.dolorCuerpo); this.cara(A, 'dolorB', { d: .6, a: .02, s: .2, pri: 4 }); this.marea(2.4, 10); this.fu.cobra();
  }
  // ---- rival
  planea() {
    if (this.fu.toca()) { this.fu.entra(); return; } if (this.fu.on) { this.R.cola = this.fu.plan(); this.siguiente(); return; }
    const R = this.R, c = this.cr.rival; const f = R.hp > R.max * .66 ? 0 : R.hp > R.max * .33 ? 1 : 2; const nf = Math.min(2, Math.max(f, R.caidas)); if (nf > R.fase || (R.esp <= 0 && R.fase > 0 && Math.random() < .45)) { R.fase = nf; R.esp = 14; this.especialR(); return; }
    const opciones = c.pat[R.fase];
    R.cola = this.estrategia?.elige(this.t, opciones) || pick(opciones).map(a => ({ ...a }));
    this.siguiente();
  }
  siguiente() {
    const R = this.R; if (!R.cola.length) { this.setR('espera'); const [a, b] = this.cr.rival.espera; R.espera = rnd(a, b) * this.nv.esp * (this.fu.on ? .5 : R.fase === 2 ? .8 : 1); R.guardia = this.eligeGuardia(.62); this.poseGuardia(); this.aR.lureBias = 0; return; }
    const a = R.cola.shift(); this.lanza(a);
  }
  eligeGuardia(base) {
    return this.estrategia?.guardia(this.t, base) || (Math.random() < base ? 'alta' : 'baja');
  }
  poseGuardia() { const R = this.R; this.aR.guardia(R.sinG > 0 ? 'floja' : R.guardia); }
  lanza(a) {
    if (a.sp === 'compas') { this.fu.compas(a); return; } this.fu.prepara(a);
    const R = this.R, A = this.aR; a.s = a.s === undefined ? (Math.random() < .5 ? -1 : 1) : a.s; R.atk = a; R.quem = 0; this.setR('aviso'); R.wk = this.nv.w * R.lento; R.sono = 0; const ven = a.sp === 'vendas', nm = ven ? 'latigoI' : a.m + (a.s === 0 ? '' : a.s < 0 ? 'I' : 'D'), mv = (!ven && M[this.idm + '_' + nm]) || M[nm]; R.mv = mv; let w = a.w * R.wk; if (a.mask) { const risa = Math.random() < .5; this.setMask(risa); S.mask(); this.fx.glint(A.headC().add(V(0, 0, .25)), risa ? '#ffd27a' : '#a06bff', .5); if (risa) { a.w += .42; w = a.w * R.wk; } }
    if (a.finta) { this.cara(A, 'burla', { d: .8 * R.wk, a: .10, pri: 1 }); A.play(mv, { speed: 1 / R.wk }); if (A.lure) { this.fx.glint(A.world('luz3'), '#ff5a4a', .3); S.tell(1, this.cr.voz); } this.seqR = { t: .8 * R.wk, f: () => this.siguiente() }; this.setR('finta'); return; }
    if (a.sp === 'bruma') { this.bruma(a); }
    // el aviso se estira o encoge para que el golpe caiga exactamente en w
    A.play(mv, { speed: (ven ? .24 : mv.wind) / w, aim: ven ? null : a.low ? this.aimJlow : this.aimJ }); A.fase = 'aviso'; if (A.lure) A.lureBias = a.s === 0 ? 0 : (a.s < 0 ? 1 : -1) * 1.4; const sd = mv.hand === 'l' ? 'L' : mv.hand === 'r' ? 'R' : 'H'; R.sd = sd;
    this.cara(A, 'amenaza', { d: w + .10, a: w * .45, s: .10, pri: 1 }); this.ui.pista(a, w); this.fu.inicia(a, w); if (a.d >= 20) S.growl(this.cr.voz, .7, Math.min(.50, w * .7), 1);
  }
  golpeaR() { // termina el aviso: sale el golpe
    this.aR.postura.lanza(this.R.atk.d);
    const R = this.R, A = this.aR; this.setR('golpea'); this.cara(A, R.atk.d >= 18 ? 'grito' : 'esfuerzo', { d: .34, a: .03, s: .16, pri: 1 }); A.mspeed = 1 / Math.max(.8, Math.min(1.1, this.nv.w)); R.hitIn = (R.mv.hit - R.mv.wind) / A.mspeed; const ti = R.atk.tipo || TIPO[R.atk.m] || 'jab'; S.lanza(this.cr.voz, ti, R.hitIn, R.sd); if (!R.atk.sinMano) ESTILO[this.idR].sale(this.ctx(A, R.atk.s || -1, R.sd === 'H' ? 'L' : R.sd, ti, R.hitIn, R.atk.low ? this.aimJlow : this.aimJ)); this.trailR = .34; this.fu.suelta(R.atk);
  }
  impactoR() {
    const R = this.R, J = this.J, a = R.atk, e = J.estado; let ev = null; if (e === 'esquiva' && J.t > .02 && J.t < .40) ev = J.dir < 0 ? 'L' : 'R'; else if (e === 'agacha' && J.t > .02 && J.t < .46) ev = 'D'; if (J.inv > 0) ev = 'X';
    this.estrategia?.defensa(this.t, ev, e);
    if (e === 'espejo') { this.stats.devuelto++; this.setJ('libre'); S.mask(); S.parry(this.idm, R.sd, a.tipo || TIPO[a.m], this.idJ); this.ui.aviso('¡Devuelto!', 'violeta'); const p = this.aR.headC(); p.z += .15; this.J.lado = 1; this.conecta(20 * this.cj.pw, 'upper', p, 1.6, 1); this.marea(2.0, 7); return; }
    if (a.guardia) { this.soloGuardia(a, e, ev); return; }
    if (ev === 'X' || (ev && a.e.includes(ev))) { this.falla(J.t < (this.cj === CHARS.farol ? .22 : .175) && ev !== 'X'); return; }
    this.setR('recupera'); R.rec = .42;
    if (e === 'guardia') {
      const age = J.t; if (age < .17 && a.b < 1) { S.parry(this.idm, R.sd, a.tipo || TIPO[a.m], this.idJ); this.fx.block(this.pg(), 1); this.fx.glint(this.pj(), '#ffffff', .8); this.ui.aviso('¡Parada!', 'azul'); this.cara(this.aJ, 'burla', { d: 1.1, a: .08 }); this.furia(.34); this.hitstop(.07); this.slow(.4, .2); this.stats.perfectos++; this.stats.paradas++; this.cuentaR('cubre', a); this.vib(20); this.marea(1.25 + a.o * .2, a.n + 1); this.fu.cobra(); this.fx.trailOff(this.aR); this.trailR = 0; this.cara(this.aR, 'sorpresa', { d: .55, a: .02, s: .2, pri: 2 }); this.aR.play(M[R.sd === 'R' ? 'rechazoD' : 'rechazoI']); this.aR.rebota(.5); this.aR.avienta(0, -.9); this.aJ.desvia(a.s || (R.sd === 'R' ? 1 : -1)); if (a.sp === 'regresa') this.fu.rebotaCal(1); this.fu.devuelve(a); return; }
      if (a.b < 1) { S.block(this.idm, R.sd, a.tipo || TIPO[a.m], this.idJ); this.fx.block(this.pg(), 1); this.aJ.bloquea(a.tipo || TIPO[a.m] || 'jab', a.s || 0, Math.min(1.4, .7 + a.d / 26)); if (!a.sinMano) this.rebote(this.aR, R.mv && (R.mv.both || R.mv.hand === 'h') ? 'C' : R.sd || 'L', .4); else if (a.sp === 'lanza' || a.sp === 'regresa') this.fu.rebotaCal(1); this.trailR = 0; this.cara(this.aJ, 'aprieta', { d: .3, a: .02, pri: 1 }); this.setJ('guardia'); J.t = .3; this.registraRecibido(a, this.pg()); this.duele(a.d * a.b, 1); J.st = Math.max(0, J.st - a.d * .9); this.cam.shake(.35); this.hitstop(.03); if (J.st <= 0) { J.cansado = 1.4; this.stats.cans++; S.tired(); } R.rec = .30; if (R.cola.length) R.rec = .06; return; }
      this.ui.aviso('¡Guardia rota!', 'rojo');
    }
    if (e === 'ataca') this.ui.aviso('¡Te cazó!', 'rojo'); this.golpeaJ(a, e === 'guardia' ? .85 : e === 'ataca' ? 1.2 : 1); this.fu.pego(a); if (R.cola.length) R.rec = .14;
  }
  // ataques que no se esquivan: solo los detiene la guardia
  soloGuardia(a, e, ev) {
    const R = this.R, J = this.J; if (ev === 'X') { this.falla(false); return; }
    if (e === 'guardia') {
      const per = J.t < .24; if (per) S.parry(this.idm, R.sd, a.tipo || TIPO[a.m], this.idJ); else S.block(this.idm, R.sd, a.tipo || TIPO[a.m], this.idJ); this.fx.block(this.pg(), 1); this.aJ.bloquea('jab', 0, 1.25); this.cara(this.aJ, per ? 'burla' : 'aprieta', { d: per ? 1.1 : .4, a: .04, pri: 1 }); this.ui.aviso(per ? '¡Parada!' : '¡Cubierto!', 'azul'); this.hitstop(.05); this.furia(per ? .36 : .14); this.vib(20); this.cuentaR('cubre', a); if (per) { this.stats.perfectos++; this.stats.paradas++; this.slow(.4, .2); } else J.st = Math.max(0, J.st - 12);
      R.cola = []; this.cara(this.aR, 'sorpresa', { d: .6, a: .03, s: .2, pri: 2 }); if (per) this.marea(a.o + .2, a.n + 2); else { this.setR('abierto'); R.abierto = a.o; R.golpes = a.n; R.fin = 0; } this.fu.cobra(); return;
    }
    this.setR('recupera'); R.rec = .5; if (ev) this.ui.aviso('Esto se cubre', 'gris'); this.golpeaJ(a, 1); this.fu.pego(a); if (R.cola.length) R.rec = .2;
  }
  pj() { const A = this.aJ, p = A.rig.cal ? A.world('neck', V()) : A.headC(V()); if (A.rig.cal) p.y -= .07 * A.rig.k; p.z -= .22; return p; } // a Tizón le dan en el pecho: la cabeza la trae a un lado
  // cuenta por ataque: lo esquivaste, lo cubriste o te tocó
  cuentaR(q, a) { const k = a.sp || a.m, o = this.stats[q]; o[k] = (o[k] || 0) + 1; }
  golpeaJ(a, k = 1) {
    this.cuentaR('toc', a); if (a.nota !== undefined) this.bai = -9; const J = this.J, A = this.aJ, d = a.d * this.cr.rival.dmg * this.nv.d * this.cj.def * k * rnd(.93, 1.07), fz = d / 15; const tipo = a.low ? 'cuerpo' : a.tipo || TIPO[a.m] || 'gancho'; S.punch(.78 + fz * .54, a.low, tipo, this.idR, this.idJ, a.s); const p = a.low ? this.aimJlow().clone() : this.pj(); const sg = a.s || 0; p.z -= .02; if (!this.R.mv?.both && this.R.sd !== 'H') p.x += sg * .05; this.fx.hit(p, .9 + fz * .4, this.cr.guantes, -sg * .7, this.cj.mat, 1); A.carne(p, V(-sg * .6, a.m === 'rUpper' || a.tipo === 'upper' ? .7 : 0, .8), .045 * (this.cj.carne || 1), .17, a.low ? 'spine2' : 'head', TMPC.set('#ffcf9a').multiplyScalar(.6)); if (!a.sinMano) this.aR.comprime(this.R.sd, 1); S.capa(this.idm, Math.min(1.3, fz), tipo, this.R.sd); if (!a.sinMano) ESTILO[this.idR].pega(this.ctx(this.aR, sg || -1, this.R.sd, tipo, 0, this.aimJ), p, 1); this.arena.light(p, '#ffe3c6', .5); this.cam.golpe(.5 + .3 * fz); this.hitstop(.085 + .035 * fz); this.cam.shake(.8 + fz * .5); this.pipe.fx.hurt = Math.min(1, .55 + fz * .25); this.pipe.fx.chroma = 1; this.arena.shake = 1; this.vib([30, 20, 40]);
    this.registraRecibido(a, p);
    this.setJ('golpeado'); J.dur = a.low ? .44 : .40; J.combo = 0; this.corta(); this.inBuf = null; this.fila.length = 0; const sd = a.s; this.reacciona(A, a.low ? 'cuerpo' : a.s === 0 ? 'upper' : tipo, sd);
    A.absorbe(tipo, sd || 0, .48 + .59 * fz); this.stats.recibidos++; this.furia(.06); if (this.idR === 'vesperia') { this.R.hp = Math.min(this.R.max, this.R.hp + d * .35); this.fx.drain(this.pj(), () => this.aR.chest(), '#ff2a4a', 12); } this.duelen(A, tipo, sd, 1.1); if (this.rg.sed) { this.R.hp = Math.min(this.R.max, this.R.hp + d * .7); this.fx.drain(this.pj(), () => this.aR.chest(), '#ff5a72', 8); } if (!this.R.cola.length) this.cara(this.aR, 'risa', { tras: .20, d: 1.0 + .5 * (J.hp < J.max * .4) + .3 * Math.random(), a: .12, s: .35 }); this.hJ.golpe(a.low ? 'T' : a.m === 'rUpper' || !a.s ? 'C' : a.s < 0 ? 'R' : 'L', d / J.max); this.duele(d);
    if (J.estado !== 'cae') { S.dolor(this.cj.voz, tipo); S.crowd(.8, 1.4, .12); }
  }
  duele(d, blo) { const J = this.J, n0 = Math.ceil(J.hp / J.max * 7 - 1e-4); J.hp = Math.max(0, J.hp - d); if (this.idJ === 'tizon' && J.hp > 0) { const q = n0 - Math.ceil(J.hp / J.max * 7 - 1e-4); if (q > 0) { this.furia(.20 * q); J.brasa = 1; } } this.R.dano += d; if (this.practica) J.hp = Math.max(J.hp, J.max * .3); this.ui.vida(blo); if (J.hp <= 0) this.caeJ(); }
  falla(perf) {
    const R = this.R, J = this.J, a = R.atk; this.stats.esquives++; this.cuentaR('esq', a); if (a.nota !== undefined && (++this.bai === 3 || (perf && this.bai > 0))) { this.stats.baile++; this.bai = -9; } J.st = Math.min(100, J.st + (this.cj === CHARS.farol ? 22 : 10)); J.usado = 1; if (perf) { this.stats.perfectos++; this.stats.perfE++; this.furia(.36); S.perfect(); this.ui.aviso('Esquive perfecto', 'azul'); this.cara(this.aJ, 'burla', { d: 1.1, a: .08 }); this.slow(.32, .30); this.pipe.fx.radial = .5; this.vib(15); if (this.cj === CHARS.umbra) { J.crit = 1; this.aJ.ch.cu.uFade.value = .35; } } else this.furia(.10);
    if (R.cola.length && !perf) { this.setR('recupera'); R.rec = .10; return; } this.cara(this.aR, 'sorpresa', { d: perf ? .60 : .42, a: .04, s: .2, pri: 2 }); R.cola = []; this.aR.ch.cu.uRim.value.set(0, 0, 0);
    if (perf) { this.marea(a.o * 1.12, a.n + 2); this.aR.hit({ spit: 200, srol: 90 * (a.s || 1) }); } else { this.setR('abierto'); R.abierto = a.o; R.golpes = a.n; R.fin = 0; this.aR.mspeed *= .62; }
    this.fu.fallo(a); if (perf || a.firma) this.fu.cobra();
  }
  // ---- caidas
  caeR() {
    if (this.fase !== 'pelea') return;
    const R = this.R; this.fu.cae(); this.setR('cae'); this.corta(); this.ui.combo(0); R.cola = []; R.caidas++; this.seqR = null; this.fx.trailOff(this.aR); this.fase = 'cuentaR'; this.ct = -.42; this.cn = 0; this.J.combo = 0; this.setJ('libre'); this.aR.ch.cu.uRim.value.set(0, 0, 0); this.limpiaAmb();
    if (!this.ult || this.ult.t !== this.t) this.ult = { p: this.aimHead().clone(), s: this.J.lado || -1, h: this.aR.headC(V()), t: this.t };
    this.stats.fin = this.ultG; const max = this.rg.caidasR, final = R.caidas >= max; this.slow(.14, .85); this.cam.modo('ko', 1.5); this.pipe.fx.radial = .25; S.derribo(this.cr.voz, 2); this.cara(this.aR, 'dolorA', { d: .9, a: .01, s: .3, pri: 3 });
    this.caida = new Caida(this, this.aR, R.impacto); this.furia(.3);
    R.subeEn = final ? 99 : R.rev && this.idR === 'momia' ? 3 : R.caidas === 1 ? 4 + (Math.random() * 4 | 0) : Math.random() < .2 ? 99 : 7 + (Math.random() * 3 | 0);
  }
  caeJ() {
    const J = this.J; if (this.fase !== 'pelea') return; this.setJ('cae'); J.caidas++; this.fase = 'cuentaJ'; this.ct = 0; this.cn = 0; this.mashN = 0; this.R.cola = []; this.setR('espera'); this.R.espera = 9; this.seqR = null; this.fx.trailOff(this.aR); this.limpiaAmb(); this.slow(.2, .6); S.derribo(this.cj.voz, 1.6);
    this.caida = new Caida(this, this.aJ, J.impacto); this.cam.modo('caeJ', 2);
    this.pipe.fx.hurt = 1;
    if (J.rev) { J.rev = 0; this.stats.rev++; this.seq([[1.5, () => { this.ui.aviso('Dos veces muerto', 'oro'); this.fx.rise(this.aJ.chest(), '#ffcf6a', 40, 0, .08, 2.4, .5, 1.2); S.sand(1.2); this.subeJ(.42); }]]); this.mashNeed = 999; return; } if (this.rg.unaJ) { this.fase = 'caido'; this.seq([[2.3, () => this.final(false, 'nocaut')]]); return; } this.mashNeed = [12, 24, 40, 998][Math.min(3, J.caidas - 1)]; this.ui.cuenta(0, 'J'); this.ui.levanta(0);
  }
  mash() { if (this.mashNeed === 999 || this.ct < .6) return; this.mashN++; S.heart(); this.vib(8); this.aJ.hit({ spit: -120, py: .8 }); this.cara(this.aJ, 'esfuerzo', { d: .35, a: .03, pri: 1 }); this.ui.levanta(this.mashN / this.mashNeed); if (this.mashN >= this.mashNeed) this.subeJ([.6, .46, .34, .25][Math.min(3, this.J.caidas - 1)]); }
  subeJ(f) { const J = this.J; if (this.fase !== 'cuentaJ') return; this.fase = 'sube'; J.hp = J.max * f; J.st = 100; this.ui.vida(); this.ui.levanta(-1); this.ui.cuenta(-1); this.caida.levanta(1); this.cam.modo('pelea'); S.crowd(1.4); this.seq([[1.0, () => { this.setJ('libre'); this.fase = 'pelea'; this.setR('espera'); this.R.espera = 1.0; this.poseGuardia(); }]]); }
  subeR() { const R = this.R; this.fase = 'subeR'; R.hp = R.max * [.52, .36][Math.min(1, R.caidas - 1)] * (this.idR === 'momia' && R.rev ? 1.1 : 1); R.rev = 0; this.ui.vida(); this.cara(this.aR, 'aprieta', { d: 1.7, a: .2, s: .2, pri: 2, sigue: () => this.cara(this.aR, 'grito', { d: 1.1, a: .08, s: .4, pri: 2 }) }); this.caida.levanta(1.68); this.cam.modo('pelea'); this.seq([[1.75, () => { if (this.fu.alPararse()) { this.fu.entra(this.fu.veces ? 1 : 0); return; } this.aR.play(this.mR('rugido'), { speed: 1.2 }); this.rVoice(1.2); this.arena.excite = 1; }], [2.9, () => { if (this.fase !== 'subeR') return; this.fase = 'pelea'; R.esp = 0; this.setR('espera'); R.espera = .35; this.poseGuardia(); }]]); }
  cuenta(dt) {
    this.ct += dt; if (this.fase === 'cuentaR' && this.rg.caidasR === 1) { if (this.ct > 2.1) this.final(true, 'nocaut'); return; } // con una caída basta: sin cuenta
    const paso = .82, ini = 1.55; if (this.ct > ini + this.cn * paso) { this.cn++; if (this.cn <= 10) { S.count(this.cn); this.ui.cuenta(this.cn, this.fase === 'cuentaR' ? 'R' : 'J'); if (this.fase === 'cuentaR') { this.pulso = 1; if (this.cn === 10) { this.final(true, 'nocaut'); return; } } else if (this.cn === 10) { this.final(false, 'nocaut'); return; } } }
    if (this.fase === 'cuentaR' && this.cn >= this.R.subeEn) this.subeR();
  }
  final(gana, por) {
    if (this.fase === 'fin') return; this.fu.apaga(); this.fase = 'fin'; this.gana = gana; this.por = por; this.limpiaAmb(); intensity(0); music(null); precarga(gana ? 'victoria' : 'derrota'); this.ui.levanta(-1); this.ui.manos(0); this.arena.excite = 2; const A = gana ? this.aJ : this.aR; if (!gana && por !== 'nocaut') this.aJ.play(M.derrota); if (gana && por !== 'nocaut') this.aR.play(M.derrota); if (por !== 'nocaut') this.cara(gana ? this.aR : this.aJ, 'triste', { d: 1e9, a: .4, pri: 9 });
    // El diez se ve y se oye antes de la campana. En retos de una sola
    // caída y en decisiones no hay que esperar a que termine la cuenta.
    const diez = por === 'nocaut' && this.cn === 10;
    const cierre = () => { this.ui.cuenta(-1); S.bell(3); S.crowd(1.8, 4); };
    if (diez) this.en(.49, cierre); else cierre();
    this.en(diez ? .76 : .29, () => {
      S.locutor([por, gana ? this.idJ : this.idR, 'gana'], diez ? 2.44 : 2.91, .06);
    });
    const vukan = A.ch.name === 'lobo';
    this.en(.5, () => {
      if (gana) {
        this.aJ.facing = 1; this.aJ.base.set(0, 0, .25); this.aJ.pv.set(0, 0, 0);
        this.aJ.reiniciaTela();
        this.aR.base.z -= .75;
        if (por !== 'nocaut') this.aR.base.x = .9;
      } else this.aJ.base.x = -.5;
      this.cam.modo(gana ? 'victoria' : 'victoriaR');
      const victoria = gana ? this.mJ('victoria') : this.mR('victoria');
      if (vukan || victoria.corona) {
        // Los contraplanos del ganador atraviesan el lugar del rival.
        (gana ? this.aR : this.aJ).root.visible = false;
        this.cam.snap = 1;
        A.cara?.suelta();
      } else this.cara(A, 'triunfo', { d: 1e9, a: .15, pri: 9 });
      A.play(victoria);
      if (A.ch.meshes.alaL) A.wingT = 1;
    });
    if (vukan) {
      this.en(.5 + RESPIRO, () => S.victoriaLobo());
      this.en(.5 + APOYO, () => S.paso('lobo', 1.3));
    } else this.en(.89, () => S.growl((gana ? this.cj : this.cr).voz, 1.3, 1.2, 2, true));
    this.en(.6, () => gana ? S.win() : S.lose());
    this.en(3.3, () => this.ui.fin(gana, por, this.stats));
  }
  finAsalto() {
    this.fase = 'descanso'; if (this.asalto < this.nAs) S.bell(1); S.crowd(1.2, 2.4); this.fu.limpia(); this.R.cola = []; this.seqR = null; this.setR('espera'); this.aR.stop(); this.aJ.stop(); this.setJ('libre'); this.fx.trailOff(this.aR); this.limpiaAmb(); const J = this.J, R = this.R;
    if (this.asalto >= this.nAs) { const pj = J.dano / R.max + R.caidas * .35, pr = R.dano / J.max + J.caidas * .35; this.final(pj >= pr, 'decision'); return; }
    this.ui.descanso(this.asalto, () => { this.asalto++; this.reloj = this.rg.reloj; J.hp = Math.min(J.max, J.hp + (J.max - J.hp) * .28 + 6); R.hp = Math.min(R.max, R.hp + (R.max - R.hp) * .08); J.st = 100; this.ui.vida(); this.empieza(); });
  }
  empieza() { this.fase = 'previo'; this.ui.reloj(this.reloj); this.cam.modo('pelea'); this.ui.asalto(this.asalto); this.poseGuardia();
    S.locutor(this.asalto > 1 && this.asalto === this.nAs ? 'ultimo' : this.asalto, .92);
    this.seq([[.95, () => { S.bell(1); S.locutor('pelea'); this.fase = 'pelea'; this.setR('espera'); this.R.espera = this.asalto === 1 ? 1.5 : .9; S.crowd(1, 1.6); }]]); }
  intro(corta) { for (const a of [this.aR, this.aJ]) if (a.jin) a.jin.entrada(corta ? .1 : .55); if (corta) { this.cam.modo('pelea'); this.cam.snap = 1; this.seq([[.10, () => { this.aR.play(this.mR('rugido'), { speed: 1.2 }); this.cara(this.aR, 'grito', { d: .9, a: .1, s: .3, pri: 2 }); this.rVoice(1.1); S.crowd(1.2, 2); this.arena.excite = 1; }], [.95, () => this.empieza()]]); return; } this.cam.modo('intro'); S.locutor([this.idJ, 'versus', this.idR], 2.65); if (this.aR.jin) { const r = this.aJ.ch.root; r.visible = false; this.seq([[1.80, () => { r.visible = true; }]]); } this.cara(this.aR, 'grito', { tras: .30, d: 1.35, a: .14, s: .4, pri: 2, sigue: () => this.cara(this.aR, 'burla', { d: 1.3, a: .2, s: .4 }) }); this.aR.play(this.mR('rugido'), { speed: .8 }); if (this.aR.ch.meshes.alaL) { this.aR.wingT = 1; this.seq([[2.2, () => this.aR.wingT = 0]]); } this.seq([[.45, () => { this.rVoice(1.3); this.arena.excite = 1; S.crowd(1.2, 2); }], [2.55, () => this.ui.presenta && this.ui.presenta()], [2.7, () => this.empieza()]]); }
  limpiaAmb() { this.corta(); this.R.dot = null; this.R.hip = 0; this.R.sinG = 0; this.R.arco = 0; this.ui.efecto(null); this.fx.aura(null); this.amb = { dark: 0, sand: 0, water: 0 }; this.aR.ch.cu.uFade.value = 1; this.R.invis = 0; this.R.inv = 0; this.J.inv = 0; this.aR.off.x = 0; this.aR.ch.cu.uDiss.value = 0; this.aJ.ch.cu.uDiss.value = 0; this.aJ.ch.cu.uFade.value = 1; this.J.crit = 0; this.aR.ch.root.visible = true; this.aJ.wingT = 0; this.aR.wingT = 0; this.R.electro = 0; this.R.hueco = null; this.R.bloq = 0; }
  vib(p) { try { this.ui.vibra && navigator.vibrate && navigator.vibrate(p); } catch (e) { } }
  plano(p) { this.cam.modo(p ? 'poder' : 'pelea'); if (!p) this.cam.snap = 1; // corte directo: si viajaba, cruzaba por dentro del rival
    this.aR.ch.root.visible = !p; this.fx.aura(p ? this.cj.color : null, this.aJ); }
  // ---- tecnicas y poderes del jugador
  golpeEsp(d, t, k = 1.3, off) { const p = t === 'cuerpo' ? this.aimBody().clone() : this.aimHead().clone(); p.z += .04; if (off) p.add(off); this.conecta(d * this.cj.pw, t, p, k); return p; }
  tecnica() {
    this.stats.tec++; this.ultG = 'tecnica'; const id = this.idJ, A = this.aJ, R = this.R, J = this.J; this.cara(A, 'grito', { d: .8, a: .06, pri: 2 }); this.ui.tecnica(this.cj.tecnica[0]); S.special(id); this.setJ('especial'); J.inv = .5; this.fx.rise(A.chest(), this.cj.color, 14, 0, .07, 2, .4, .7); const libre = t => this.seq([[t, () => { if (J.estado === 'especial') this.setJ('libre'); }]]); R.cola = R.estado === 'golpea' ? [] : R.cola;
    if (id === 'lobo') { J.lado = -J.lado; const s = J.lado; A.play(M[s < 0 ? 'zarpazoI' : 'zarpazoD'], { aim: this.aimHead }); S.grunt('lobo', 1.2); this.fx.trail(A, s < 0 ? 'L' : 'R', '#9ec2ff', .13); this.trailJ = .5; this.seq([[.36, () => { const p = this.golpeEsp(12, 'upper', 1.6); this.fx.claws(p, s, '#dfeaff', 1.15); this.marea(1.5, 6); }]]); libre(.72); }
    else if (id === 'momia') { J.lado = -J.lado; const s = J.lado, sd = s < 0 ? 'L' : 'R'; A.play(M[s < 0 ? 'latigoI' : 'latigoD']); S.whip(); this.seq([[.30, () => this.fx.lash(() => A.handPos(sd), () => this.aR.chest(), .62)], [.44, () => { this.golpeEsp(8, 'cuerpo', 1); if (this.fase !== 'pelea') return; this.setR('abierto'); R.abierto = 2.0; R.golpes = 8; R.fin = 0; this.aR.play(M.mareado); this.aR.hit({ pz: 5, spit: 200 }); }]]); libre(.85); }
    else if (id === 'galvano') { A.play(M.martillo, { aim: this.aimHead }); this.fx.trail(A, 'L', '#8fd0ff', .13); this.fx.trail(A, 'R', '#8fd0ff', .13); this.trailJ = .8; this.seq([[.25, () => S.lanza(id, 'upper', .25)], [.50, () => { const p = this.golpeEsp(16, 'upper', 1.8); for (let i = 0; i < 4; i++) this.fx.bolt(p, p.clone().add(V(rnd(-.6, .6), rnd(-.7, .3), rnd(-.2, .3)))); this.cam.shake(1.3); this.marea(1.7, 7); }]]); libre(.95); }
    else if (id === 'farol') { A.play(M.dentelladaI); S.growl('farol', 1.1, .5); this.seq([[.40, () => { const p = this.golpeEsp(11, 'gancho', 1.3); this.cura(10); this.fx.drain(p, () => A.chest(), '#5dffe0', 18); this.fx.hit(p, .8, '#5dffe0', 0, 'agua'); this.marea(1.15, 5); }]]); libre(.9); }
    else if (id === 'vesperia') { J.inv = 1.0; const c = A.chest(); S.bats(.7); this.fx.bats(c, this.aR.chest().add(V(.2, .1, .3)), 30, .55, .3); A.ch.root.visible = false; this.seq([[.40, () => { A.ch.root.visible = true; A.play(M.giro, { speed: 1.35, aim: this.aimHead }); this.fx.trail(A, 'L', '#ff5a72', .10); this.trailJ = .45; }], [.54, () => S.lanza(id, 'gancho', .20, 'L')], [.40 + .46 / 1.35, () => { this.J.lado = -1; const p = this.golpeEsp(13, 'gancho', 1.5); this.cura(7); this.fx.drain(p, () => A.chest(), '#ff2a4a', 14); this.marea(1.35, 6); }]]); libre(1.15); }
    else if (id === 'tizon') { J.inv = 1.1; A.play(M.tizon_lanza, { speed: 2.0 }); S.risaC(4, .8); if (A.jin) A.jin.brasa(1.4); this.seq([[.44, () => this.cabezaVuela()], [.72, () => { J.lado = 1; this.golpeEsp(9, 'gancho', 1.5); }], [1.06, () => { if (this.fase !== 'pelea') return; J.lado = -1; this.golpeEsp(9, 'gancho', 1.5); if (this.fase !== 'pelea') return; this.aR.hit({ pz: 5, spit: 220 }); this.marea(1.6, 6); }]]); libre(1.30); }
    else if (id === 'umbra') { J.inv = 0; this.setJ('espejo'); A.play(M.espejo); S.mask(); const m = A.ch.meshes; if (m.mascara_llanto) { m.mascara_risa.visible = false; m.mascara_llanto.visible = true; } this.fx.glint(A.headC(), '#c79aff', 1); this.seq([[.95, () => { if (m.mascara_risa) { m.mascara_risa.visible = true; m.mascara_llanto.visible = false; } if (J.estado === 'espejo') { this.setJ('libre'); const p = this.golpeEsp(9, 'gancho', 1.1); this.fx.puff(p, '#2a1450', 12, .5, .7); if (this.fase !== 'pelea') return; this.setR('abierto'); R.abierto = 1.0; R.golpes = 4; } }]]); }
  }
  // la calabaza va, le da, le da la vuelta y le pega por detrás
  cabezaVuela(A = this.aJ, B = this.aR) {
    const q = A.jin, f = A.base.z >= B.base.z ? 1 : -1; S.whoosh(1.9); if (!q) return; const a = A.headC(V()); q.vuela(k => {
      const h = B.headC(V()), z = V(h.x, h.y, h.z + .10 * f); if (k < .28) { const w = k / .28; return V(a.x + (z.x - a.x) * w, a.y + (z.y - a.y) * w + Math.sin(w * Math.PI) * .12, a.z + (z.z - a.z) * w); }
      if (k < .62) { const w = (k - .28) / .34, g = Math.PI * 2 * w; return V(z.x + Math.sin(g) * .72, z.y + Math.sin(w * Math.PI) * .30, z.z + f * (-.55 + Math.cos(g) * .55 + (w > .5 ? -.30 * (w - .5) * 2 : 0))); }
      const w = (k - .62) / .38, m = A.handPos('L', V()); return V(z.x + (m.x - z.x) * w, z.y + (m.y - z.y) * w + Math.sin(w * Math.PI) * .30, z.z - .30 * f + (m.z - z.z + .30 * f) * w); }, 1.0, { gira: 2.6 });
  }
  poder() {
    this.stats.pod++; this.ultG = 'poder'; const id = this.idJ, A = this.aJ, B = this.aR, R = this.R, J = this.J, fx = this.fx; this.ui.poder(this.cj.poder[0], this.cj.color); this.cara(A, 'coraje', { d: .42, a: .08, s: .1, pri: 2, sigue: () => this.cara(A, 'grito', { d: 1.5, a: .10, s: .3, pri: 2 }) }); S.special(id); this.setJ('especial'); J.inv = 9; R.cola = []; this.seqR = null; R.finBloq = 1; this.setR('atrapado'); R.abierto = 99; B.stop(); fx.trailOff(B); this.plano(1); this.pipe.fx.bars = 1; this.arena.excite = 1.5; S.crowd(1.6, 3); const fin = (t, m = 1.8, n = 8) => this.seq([[t, () => { J.inv = .3; R.finBloq = 0; this.plano(0); this.amb.dark = 0; this.amb.water = 0; A.wingT = 0; this.setJ('libre'); if (R.hp <= 0) this.caeR(); else { this.marea(m, n); this.fu.cobra(); } }]]);
    const corte = (t, d, ti, col, s) => [t, () => { J.lado = s; A.play(M[ti + (s < 0 ? 'I' : 'D')], { speed: 1.9, aim: this.aimHead }); fx.trail(A, s < 0 ? 'L' : 'R', col, .075); this.trailJ = .22; this.seq([[M[ti + 'I'].hit / 1.9, () => { const p = this.golpeEsp(d, ti === 'zarpazo' ? 'gancho' : ti, 1, V(rnd(-.08, .08), rnd(-.22, .10), 0)); fx.claws(p, s, col, rnd(.8, 1.15)); }]]); }];
    if (id === 'lobo') { A.play(M.aullido, { speed: 1.1 }); this.seq([[.42, () => { S.howl(); this.amb.dark = .62; fx.rise(A.chest(), '#9ec2ff', 50, 0, .07, 2.4, .8, 1.6); this.pipe.fx.flash.set('#4a7cff').multiplyScalar(.6); }], [1.5, () => this.plano(0)]]); for (let i = 0; i < 7; i++) this.seq([corte(1.62 + i * .185, 3.6, i % 3 === 2 ? 'cuerpo' : 'gancho', '#bcd4ff', i % 2 ? 1 : -1)]); this.seq([[3.02, () => { J.lado = 1; A.play(M.zarpazoD, { aim: this.aimHead }); fx.trail(A, 'R', '#ffffff', .16); this.trailJ = .6; }], [3.38, () => { const p = this.golpeEsp(13, 'upper', 1.8); fx.claws(p, 1, '#dfeaff', 1.25); this.pipe.fx.flash.set('#cfe0ff').multiplyScalar(1.2); this.slow(.3, .4); }]]); fin(3.9); }
    else if (id === 'momia') { A.play(M.invoca, { speed: 1.1 }); this.seq([[1.02, () => this.plano(0)], [.70, () => { S.sand(3); this.amb.sand = .7; this.pipe.fx.flash.set('#ffb850').multiplyScalar(.5); fx.swarm(() => B.chest(), 44, 9, '#1a120a', 2.8, .75); }]]); for (let i = 0; i < 9; i++) this.seq([[1.25 + i * .26, () => { this.golpeEsp(2.6, i % 2 ? 'cuerpo' : 'jab', .6, V(rnd(-.2, .2), rnd(-.3, .1), 0)); fx.hit(B.chest(), .4, '#ffcf6a', 0, 'lino'); }]]); this.seq([[3.6, () => { R.lento = 1.5; R.lentoT = 9; this.ui.aviso('Rival más lento', 'oro'); }], [6, () => this.amb.sand = 0]]); fin(3.7, 1.4, 6); }
    else if (id === 'galvano') { A.play(M.invoca, { speed: 1.1 }); this.seq([[1.02, () => this.plano(0)], [.5, () => { this.amb.dark = .5; S.zap(.6, .25); for (let i = 0; i < 5; i++) fx.bolt(A.handPos('L'), A.handPos('R'), '#8fcaff', .5, .016, .14); }]]); for (let i = 0; i < 4; i++) this.seq([[1.15 + i * .46, () => { S.thunder(); S.zap(.3); const p = B.headC(); const o = V(p.x + rnd(-.6, .6), 4.6, p.z - .2); fx.bolt(o, p, '#cfe8ff', .24, .017, .26); fx.bolt(o, p, '#7fb8ff', .20, .009, .34); for (let k = 0; k < 2; k++) { const m = o.clone().lerp(p, rnd(.35, .75)); fx.bolt(m, m.clone().add(V(rnd(-.8, .8), rnd(-.9, -.3), 0)), '#9ccaff', .16, .006, .16); } this.pipe.fx.flash.set('#9ccaff').multiplyScalar(1.1); this.arena.light(p, '#9ccaff', 9); this.golpeEsp(5.4, 'upper', 1); }]]); this.seq([[3.1, () => { A.play(M.martillo, { speed: 1.2, aim: this.aimHead }); }], [3.1 + .5 / 1.2, () => { this.golpeEsp(9, 'upper', 1.8); S.thunder(); this.cam.shake(1.5); }]]); fin(3.9, 3.0, 12); }
    else if (id === 'farol') { A.play(M.invoca, { speed: 1.1 }); this.seq([[1.15, () => this.plano(0)], [.55, () => { S.dark(); this.amb.dark = .92; R.hip = 1; }], [1.3, () => { fx.glint(A.world('luz3'), '#ffc25a', 1.4); S.perfect(); }], [1.9, () => { S.water(1.6); this.amb.water = 1; for (let i = 0; i < 40; i++) fx.add.add({ cell: 15, pos: V(rnd(-1.4, 1.4), rnd(0, .6), rnd(-1.2, .6)), v: V(rnd(-.3, .3), rnd(.8, 2.6), 0), s: rnd(.03, .12), life: rnd(.7, 1.6), wait: rnd(0, .8), c: '#9ff', b: .8 }); }], [2.4, () => { this.golpeEsp(8, 'gancho', 1.5); }], [2.75, () => { this.golpeEsp(8, 'upper', 1.7); B.hit({ pz: -6 }); }], [3.1, () => { R.hip = 0; }]]); fin(3.3, 3.6, 13); }
    else if (id === 'vesperia') { A.wingT = 1; A.play(M.rugido, { speed: 1.3 }); this.seq([[.35, () => { S.growl('vesperia', 1.2, .8); this.amb.dark = .45; this.pipe.fx.flash.set('#ff1030').multiplyScalar(.5); fx.bats(A.chest(), B.headC().add(V(0, .6, -.6)), 40, 1.4, .8); S.bats(1); }], [1.05, () => this.plano(0)]]); for (let i = 0; i < 8; i++) this.seq([corte(1.15 + i * .24, 3.0, i % 2 ? 'gancho' : 'jab', '#ff4a68', i % 2 ? 1 : -1), [1.3 + i * .24, () => { this.cura(2.6); fx.drain(B.chest(), () => A.chest(), '#ff2a4a', 6, .5); }]]); this.seq([[3.2, () => A.play(M.giro, { speed: 1.2, aim: this.aimHead })], [3.2 + .46 / 1.2, () => { J.lado = -1; this.golpeEsp(9, 'upper', 1.7); }]]); fin(4.0); }
    else if (id === 'umbra') { A.play(M.invoca, { speed: 1.1 }); this.seq([[1.02, () => this.plano(0)], [.5, () => { S.dark(); this.amb.dark = .8; }], [1.0, () => { A.ch.cu.uFade.value = .25; }]]); for (let i = 0; i < 8; i++) this.seq([[1.2 + i * .23, () => { const a = i * 2.4, p = B.chest().add(V(Math.cos(a) * 1.2, .2 + Math.sin(a * 1.7) * .5, Math.sin(a) * .6)), q = this.aimHead().clone().add(V(rnd(-.1, .1), rnd(-.4, .1), .1)); fx.puff(p, '#2a1450', 6, .4, .8); fx.glint(p, '#c79aff', .6); fx.add.add({ cell: 5, pos: p.clone().lerp(q, .5), s: .16, s1: .05, asp: 7, a: Math.atan2(q.y - p.y, q.x - p.x), life: .2, c: '#b98aff', b: 3 }); J.lado = i % 2 ? 1 : -1; this.golpeEsp(3.5, i % 3 === 1 ? 'cuerpo' : 'jab', 1); }]]); this.seq([[3.1, () => { A.ch.cu.uFade.value = 1; A.play(M.martillo, { speed: 1.2, aim: this.aimHead }); }], [3.1 + .5 / 1.2, () => { this.golpeEsp(12, 'upper', 1.9); this.pipe.fx.flash.set('#8a5aff').multiplyScalar(1); S.thunder(); }]]); fin(4.0); }
    else if (id === 'tizon') {
      const c = cuadra.c, q = A.jin, pisa = (t, l, s) => { for (let i = 0; i < 4; i++) this.seq([[t + i * .075, () => { J.lado = i % 2 ? s : -s; const p = this.golpeEsp(3.2, l[i], 1.1, V(rnd(-.12, .12), rnd(-.25, .1), 0)); S.casco(1.2); fx.hit(p, .7, '#ff8a2a', 0, 'brasa'); this.cam.shake(.5); }]]); this.seq([[t + .12, () => { B.hit({ srol: 320 * s, px: 3.4 * s, spit: 180 }); fx.puff(V(0, .08, B.base.z), '#3a2c22', 9, .5, .5, .8); }]]); };
      const corre = (t, a, b, d) => this.seq([[t, () => { S.galope(d * .8, 1); if (c) { this.arena.scene.add(c.g); c.embiste(a, b, d, { fin: () => { if (this.arena.id === 'tizon' && this.J.estado !== 'especial') c.enFondo(); } }); } }]]);
      A.play(this.mJ('invoca'), { speed: 1.1 }); this.seq([[.30, () => { S.relincho(1.3); this.amb.dark = .45; if (q) q.brasa(2); fx.rise(A.chest(), '#ff8a2a', 44, 0, .07, 2.4, .8, 1.5); this.pipe.fx.flash.set('#ff7a20').multiplyScalar(.5); }], [1.02, () => { this.plano(0); A.play(M.tizon_aros, { speed: .85 }); }]]);
      corre(1.12, V(1.25, 0, 3.8), V(-.70, 0, -7.6), 1.0); pisa(1.12 + .33, ['cuerpo', 'gancho', 'jab', 'gancho'], -1); corre(2.18, V(-1.9, 0, -7.6), V(1.9, 0, 4.6), 1.0); pisa(2.18 + .50, ['gancho', 'cuerpo', 'gancho', 'jab'], 1);
      this.seq([[3.02, () => { A.play(M.tizon_upperI, { speed: 1.1, aim: this.aimHead }); fx.trail(A, 'L', '#ff8a2a', .14); this.trailJ = .5; }], [3.02 + .30, () => { J.lado = 1; const p = this.golpeEsp(12, 'upper', 1.9); this.pipe.fx.flash.set('#ff9a40').multiplyScalar(.9); S.estallido(); fx.rise(p, '#ff8a2a', 26, 5, .05, 2.6, .3, .9); this.slow(.3, .3); }], [3.7, () => { if (c && this.arena.id === 'tizon') c.enFondo(this.arena.scene); }]]); fin(3.9); }
  }
  // ---- especiales del rival
  bruma(a) { const R = this.R, A = this.aR, s = Math.random() < .5 ? -1 : 1, w = a.w * R.wk; R.inv = w * .7; const c = A.chest(); if (this.idR === 'vesperia') { S.bats(.6); this.fx.bats(c, c.clone().add(V(s * .55, 0, .1)), 26, w * .55, .35); } else { S.whoosh(1.4); this.fx.puff(c, '#1d0f38', 14, .6, .8); } A.ch.root.visible = false; a.e = s < 0 ? 'R' : 'L'; a.s = s < 0 ? 1 : -1; const nb = a.m + (a.s < 0 ? 'I' : 'D'), mv = M[this.idR + '_' + nb] || M[nb]; R.mv = mv; a.ladoX = s; this.seq([[w * .48, () => { A.ch.root.visible = true; A.off.x = s * .50; if (this.idR !== 'vesperia') this.fx.puff(A.chest(), '#1d0f38', 10, .5, .8); if (this.fase === 'pelea') { S.tell(); } }]]); }
  especialR() {
    const R = this.R, A = this.aR, id = this.idR, C = CHARS[id]; this.cara(A, 'coraje', { d: .45, a: .10, s: .1, pri: 1, sigue: () => this.cara(A, 'grito', { d: 1.0, a: .1, s: .3, pri: 1 }) }); this.setR('prepara'); this.ui.especialR(ESPECIAL_R[C.rival.esp]); this.arena.excite = 1; const go = (t, cola) => { this.seqR = { t, f: () => { R.cola = cola.map(x => ({ ...x, poder: true })); this.siguiente(); } }; }; const D = (m, w, d, e, x = {}) => ({ m, w, d, e, b: .2, o: 1.2, n: 4, ...x });
    if (id === 'lobo') { A.play(M.aullido, { speed: 1.2 }); S.howl(); A.ch.cu.uRim.value.set('#4a7cff').multiplyScalar(1.6); go(1.5, [D('rGancho', .52, 11, 'D', { s: -1 }), D('rGancho', .42, 11, 'D', { s: 1 }), D('rDirecto', .42, 12, 'LR'), D('rUpper', .5, 18, 'LR', { o: 1.8, n: 8 })]); }
    else if (id === 'momia') { A.play(M.invoca, { speed: 1.2 }); this.rVoice(1.2); S.sand(2.5); this.amb.sand = R.caidas || R.fase > 1 ? .75 : .35; this.seq([[9, () => this.amb.sand = 0]]); go(1.55, [{ m: 'vendas', w: .95, d: 6, e: 'LR', b: .5, o: 1.6, n: 7, sp: 'vendas', s: -1 }]); }
    else if (id === 'galvano') { A.play(M.invoca, { speed: 1.2 }); this.rVoice(1.3); R.electro = 1; S.zap(.9, .22); A.ch.cu.uRim.value.set('#3a8cff').multiplyScalar(2); go(1.5, [D('rMazo', .95, 22, 'LR', { b: 1, s: 0, o: .3, n: 2 }), D('rGancho', .74, 18, 'D', { b: 1, o: .3, n: 2 }), D('rMazo', .80, 24, 'LR', { b: 1, s: 0, o: 2.0, n: 8 })]); }
    else if (id === 'farol') { A.play(M.invoca, { speed: 1.3 }); S.dark(); this.amb.dark = .90; this.seq([[8.5, () => this.amb.dark = 0]]); go(1.5, [{ m: 'rFinta', w: .5, finta: 1 }, D('rDirecto', .74, 14, 'LR', { o: .4 }), D('rGancho', .74, 16, 'D', { o: .4 }), D('rDirecto', .60, 14, 'LR', { o: 1.7, n: 7 })]); }
    else if (id === 'vesperia') { A.wingT = 1; A.play(M.rugido, { speed: 1.3 }); this.rVoice(1.2); S.bats(.8); this.fx.bats(A.chest(), A.headC().add(V(0, .8, 0)), 26, 1.2, .9); this.seq([[5, () => A.wingT = 0]]); go(1.2, [D('rDirecto', .74, 13, 'LR', { sp: 'bruma', o: .3 }), D('rGancho', .66, 14, 'LR', { sp: 'bruma', o: .3 }), D('rUpper', .72, 20, 'LR', { sp: 'bruma', o: 1.8, n: 8 })]); }
    else if (id === 'tizon') { A.play(this.mR('provoca')); S.risaC(7, 1); if (A.jin) A.jin.brasa(1.6); go(1.35, [tir({ w: .70, o: .3, n: 2 }), vue({ w: .74, o: .3, n: 2 }), tir({ w: .60, o: .3, n: 2 }), vue({ w: .64, o: 2.1, n: 9 })]); }
    else if (id === 'umbra') { A.play(M.invoca, { speed: 1.3 }); S.dark(); this.rVoice(1); R.invis = 9; go(1.45, [D('rGancho', .74, 16, 'D', { o: .3 }), D('rDirecto', .62, 14, 'LR', { o: .3 }), D('rUpper', .70, 20, 'LR', { sp: 'bruma', o: 1.8, n: 8 })]); }
  }
  zafar() { const J = this.J; J.zafa++; this.vib(8); this.aJ.hit({ srol: J.zafa % 2 ? 140 : -140, px: J.zafa % 2 ? 1 : -1 }); S.whoosh(.4); this.ui.zafa(J.zafa / 9); if (J.zafa >= 9) { this.setJ('libre'); this.aJ.stop(); this.ui.zafa(-1); this.ui.aviso('¡Libre!', 'azul'); this.furia(.3); this.fx.hit(this.aJ.chest(), .8, '#ffcf6a', 0, 'lino'); this.fx.whipT = 0; this.setR('abierto'); this.R.abierto = 1.6; this.R.golpes = 7; this.R.fin = 0; this.aR.hit({ pz: -3, spit: -150 }); this.aR.play(M.mareado); } }
  // ---- bucle
  update(rdt) {
    this.aJ.ch.cu.uFlash.value.multiplyScalar(Math.exp(-rdt * 14)); this.aR.ch.cu.uFlash.value.multiplyScalar(Math.exp(-rdt * 14)); let dt = rdt; if (this.slowT > 0) { this.slowT -= rdt; dt *= this.slowK; } const vis = dt; if (this.stop > 0) { this.stop -= rdt; dt *= .04; } this.t += dt; const J = this.J, R = this.R, A = this.aR;
    for (let i = 0; i < this.seqs.length; i++) { const s = this.seqs[i]; s.t -= dt; if (s.t <= 0) { this.seqs.splice(i--, 1); s.f(); } }
    this.fu.tic(dt, rdt);
    this.aJ.postura.actualiza(dt, this.fase === 'pelea', J, this.hJ);
    this.aR.postura.actualiza(dt, this.fase === 'pelea', R, this.hR);
    // ambiente
    const am = this.amb || (this.amb = { dark: 0, sand: 0, water: 0 }), pf = this.pipe.fx; if (this.rg.oscuro && ['pelea', 'previo', 'cuentaR', 'cuentaJ', 'sube', 'subeR'].includes(this.fase) && this.cam.m !== 'ko') am.dark = Math.max(am.dark, this.rg.oscuro); const q = 1 - Math.exp(-rdt * 4); this.arena.dark += (am.dark - this.arena.dark) * q; pf.sand += (am.sand - pf.sand) * q; if (pf.sand < .01) pf.sand = 0; pf.water += (am.water - pf.water) * q; if (pf.water < .01) pf.water = 0; pf.hurt *= Math.exp(-rdt * 3.4); if (J.hp < J.max * .28 && this.fase === 'pelea') { pf.hurt = Math.max(pf.hurt, .22 + .12 * Math.sin(this.t * 5)); this.hb = (this.hb || 0) - rdt; if (this.hb <= 0) { this.hb = .95; S.heart(); } } pf.chroma *= Math.exp(-rdt * 8); pf.radial *= Math.exp(-rdt * 5); pf.flash.multiplyScalar(Math.exp(-rdt * 9)); if (this.cam.m !== 'poder') pf.bars += ((['ko', 'intro', 'furia', 'victoria', 'victoriaR'].includes(this.cam.m) ? 1 : 0) - pf.bars) * q; pf.sat += ((J.cansado > 0 ? .45 : 1) - pf.sat) * q;
    for (const [a, id] of [[this.aJ, this.idJ], [this.aR, this.idR]]) if (a.lure) { const g = (1 + .25 * Math.sin(this.t * 3) + am.dark * 1.2) * (a.cara ? .3 + .7 * a.cara.luz : 1); (a.ch.lumC ? a.ch.cu.uLum.value.copy(a.ch.lumC) : a.ch.cu.uLum.value.setRGB(.10, .85, 1)).multiplyScalar(2.4 * g); if (am.dark > .5 && Math.random() < .5) { this.arena.light(a.world('luz3'), '#ffb84a', 3.2); } }
    if (this.fase === 'pelea') { this.stats.tiempo += dt; if (!this.practica) { this.reloj -= dt; if (this.reloj <= 0) { this.reloj = 0; if (R.estado !== 'atrapado') { this.finAsalto(); } } } this.ui.reloj(this.reloj); intensity(clamp((this.fu.on ? .45 : 0) + (R.fase * .3) + (J.hp < J.max * .35 ? .3 : 0) + (this.reloj < 15 ? .2 : 0), 0, 1)); }
    for (const [a, x] of [[this.aJ, J], [this.aR, R]]) if (a.jin && !a.jin.esp) { const u = Math.max(0, x.hp / x.max * 7), n = Math.ceil(u - 1e-3); a.jin.fija(n, this.ult && this.ult.p); a.jin.tiem = n ? clamp((.42 - (u - n + 1)) / .42, 0, 1) : 0; }
    if (this.fase === 'cuentaR' || this.fase === 'cuentaJ') this.cuenta(dt);
    // jugador
    J.t += dt; J.inv = Math.max(0, J.inv - dt); if (J.comboT > 0) { J.comboT -= dt; if (J.comboT <= 0) { J.combo = 0; this.ui.combo(0); } } if (J.cansado > 0) { J.cansado -= dt; J.st = Math.min(100, J.st + 34 * dt); } else if (this.t - J.ultAt > .32) J.st = Math.min(100, J.st + 30 * this.cj.st * dt * (J.estado === 'guardia' ? .4 : 1)); if (this.inBuf) { this.inBuf.t -= dt; const b = this.inBuf; if (b.t <= 0) this.inBuf = null; else if (this.fase === 'pelea' && this.act(b.a)) this.inBuf = null; }
    if (this.fila.length) { if (this.fase !== 'pelea' || (R.estado !== 'abierto' && R.estado !== 'mareado')) this.fila.length = 0; else { for (const q of this.fila) q.t -= dt; while (this.fila.length && this.fila[0].t <= 0) this.fila.shift(); if (this.fila.length && this.act(this.fila[0].a)) this.fila.shift(); } }
    // El aire y el esfuerzo acompañan la aceleración, no la preparación del golpe.
    if (J.estado === 'ataca' && !J.dado && !J.sono && J.hitT - J.t <= S.anticipo(this.idJ, J.tipo)) {
      J.sono = 1; S.lanza(this.cj.voz, J.tipo, J.hitT - J.t, J.hd);
    }
    // El rebote tiene que partir del puño ya apoyado en la guardia. Avanzar el actor una sola vez.
    const contacto = J.estado === 'ataca' && !J.dado && J.t >= J.hitT;
    if (contacto) {
      J.dado = 1;
      this.aJ.update(dt, true);
      if (this.fase === 'pelea') this.resuelveJ();
    }
    if (J.estado === 'ataca') { if (J.t >= J.durT) this.setJ('libre'); } else if (J.estado === 'esquiva') { if (J.t > .44) this.setJ('libre'); } else if (J.estado === 'agacha') { if (J.t > .50) this.setJ('libre'); } else if (J.estado === 'golpeado') { if (J.t > J.dur) this.setJ('libre'); } else if (J.estado === 'guardia') { if (!this.held.guardia) { this.setJ('libre'); this.aJ.stop(); } } if (J.estado === 'libre' && this.held.guardia && this.fase === 'pelea' && !this.inBuf && !this.rg.sinG) { this.setJ('guardia'); this.aJ.play(M.guardia); }
    if (J.sec.length && this.t - J.secT > .95) this.corta();
    if (this.trailJ > 0) { this.trailJ -= dt; if (this.trailJ <= 0) this.fx.trailOff(this.aJ); } if (this.trailR > 0) { this.trailR -= dt; if (this.trailR <= 0) this.fx.trailOff(this.aR); }
    // rival
    R.t += dt; R.inv = Math.max(0, (R.inv || 0) - dt); R.esp -= dt; if (R.lentoT > 0) { R.lentoT -= dt; if (R.lentoT <= 0) R.lento = 1; } if (this.seqR && this.fase === 'pelea') { this.seqR.t -= dt; if (this.seqR.t <= 0) { const f = this.seqR.f; this.seqR = null; f(); } }
    if (R.sinG > 0) { R.sinG -= dt; if (R.sinG <= 0) this.poseGuardia(); } if (R.arco > 0) { R.arco -= dt; if (Math.random() < .3) this.fx.bolt(A.headC().add(V(rnd(-.2, .2), rnd(-.1, .2), .1)), A.belly().add(V(rnd(-.25, .25), rnd(-.2, .3), .1)), '#9ad4ff', .09, .008, .12); }
    if (R.dot && this.fase === 'pelea') { const q = R.dot; q.t -= dt; q.a += dt; if (q.a > .25) { q.a -= .25; const x = Math.min(q.d * .25, R.hp - (this.practica ? R.max * .35 : 1), this.idR === 'tizon' && !this.duelo ? R.hp - (Math.ceil(R.hp / R.max * 7 - 1e-4) - 1) * R.max / 7 - .4 : 99); if (x > 0) { R.hp -= x; J.dano += x; this.ui.vida(); } const h = (Math.random() < .5 ? A.headC() : A.chest()).add(V(rnd(-.14, .14), rnd(-.12, .02), .14)); if (q.tipo === 'sangra') for (let i = 0; i < 2; i++) this.fx.alp.add({ cell: 6, pos: h.clone(), v: V(rnd(-.3, .3), rnd(-.2, .3), rnd(.1, .5)), g: 7, s: rnd(.007, .012), life: rnd(.4, .7), c: '#7a1530', al: .9, floor: .02, streak: .4 }); else if (q.tipo === 'quema') { for (let i = 0; i < 4; i++) this.fx.add.add({ cell: i % 2 ? 3 : 0, pos: h.clone().add(V(rnd(-.08, .08), rnd(-.08, .08), 0)), v: V(rnd(-.12, .12), rnd(.5, 1.1), 0), s: rnd(.05, .09), s1: .02, a: rnd(0, 6), life: rnd(.3, .6), c: Math.random() < .6 ? '#ff6a14' : '#ffb040', b: 1.3 }); } else this.fx.swarm(() => A.chest(), 4, 9, '#1a120a', .8, .42); } if (q.t <= 0) R.dot = null; }
    // También el rival debe alcanzar su blanco antes de que la guardia le devuelva la mano.
    const contactoR = this.fase === 'pelea' && R.estado === 'golpea' && R.t >= R.hitIn && A.move && A.move === R.mv;
    if (contactoR) A.update(dt, true);
    if (this.fase === 'pelea') this.ia(dt);
    if (R.invis > 0) { R.invis -= dt; const g = R.estado === 'mareado' || R.estado === 'abierto' ? 1 : .06; A.ch.cu.uFade.value += (g - A.ch.cu.uFade.value) * q; if (R.invis <= 0) A.ch.cu.uFade.value = 1; }
    const act = ['aviso', 'golpea'].includes(R.estado); if (!act) { A.off.x += (0 - A.off.x) * (1 - Math.exp(-dt * 7)); if (R.estado !== 'prepara') A.ch.cu.uRim.value.multiplyScalar(Math.exp(-dt * 6)); }
    if (R.electro && Math.random() < .25) this.fx.bolt(A.handPos('L'), A.handPos('R').lerp(A.chest(), Math.random() * .6), '#8fcaff', .1, .010, .10);
    if (R.estado === 'mareado' && (this.pajT = (this.pajT || 0) - dt) < 0) { this.pajT = .16; const h = A.headC(); this.fx.add.add({ cell: 14, pos: h.add(V(Math.cos(this.t * 6) * .26, .24, Math.sin(this.t * 6) * .2)), s: .09, life: .4, c: '#ffe08a', b: 1.5 }); }
    const zg = J.estado === 'ataca' && !J.dado ? (J.tipo === 'cuerpo' ? 'baja' : 'alta') : null; A.tpZ = zg && this.cubre(zg) ? zg : this.t < this.tapaT && !['abierto', 'mareado', 'cae', 'aviso', 'golpea'].includes(R.estado) ? this.tapaZ : null; this.gjK = (this.gjK || 0) + ((J.estado === 'guardia' ? 1 : 0) - (this.gjK || 0)) * (1 - Math.exp(-dt * 22)); // Con el mismo botón se cierran los codos ante los golpes bajos.
    const cubreBajo = R.atk?.low && (R.estado === 'golpea' || (R.estado === 'aviso' && R.atk.w * R.wk - R.t < .28) || (R.estado === 'recupera' && R.t < .14));
    this.aJ.tpZ = J.estado === 'guardia' ? (cubreBajo ? 'baja' : 'alta') : null;
    const ex = this.aJ.ch.meshes, ds = J.estado === 'esquiva' ? 1 : 0; this.aJ.speed = 1; { const v = R.estado === 'mareado' || R.estado === 'cae' || this.fase !== 'pelea'; this.aR.mira = v || !this.aJ.root.visible ? null : this.aJ.world('head', this._mR || (this._mR = V())); this.aJ.mira = this.fase !== 'pelea' || !this.aR.root.visible || ['cae', 'golpeado', 'atrapado'].includes(J.estado) ? null : this.aR.world('head', this._mJ || (this._mJ = V())); } this.animos(dt);
    // Las secuencias de un poder también conectan al principio de este
    // cuadro. Mantener su blanco hasta que se vea el puño apoyado.
    const recibeJ = this.stop > 0 && (contactoR || J.impacto?.t === this.t);
    const recibeR = this.stop > 0 && (contacto || R.impacto?.t === this.t);
    if (!contacto && !recibeJ) this.aJ.update(dt);
    if (!contactoR && !recibeR) this.aR.update(R.hip ? dt * .35 : dt * (R.lento > 1 && R.estado === 'espera' ? .7 : 1));
    this.caida?.actualiza();
    this.hJ.update(dt, this.fx, J.hp / J.max, this.aJ.root.visible && this.fase !== 'intro'); this.hR.update(dt, this.fx, R.hp / R.max, this.aR.root.visible && !(R.invis > 0)); this.fx.update(vis * (this.stop > 0 ? .25 : 1), this.cam.c, rdt); this.ui.barras(J, R);
    this.repeticion.graba();
  }
  // ---- caras: el ánimo sale de cómo va la pelea; los golpes y las burlas son gestos sueltos
  cara(A, n, o) { if (A.cara) A.cara.gesto(n, o); }
  duelen(A, t, s, f, o) { const g = Math.min(1, .62 + .30 * f); this.cara(A, (o && o.abajo) || t === 'cuerpo' ? 'dolorB' : t === 'upper' ? 'dolorA' : s ? 'dolorL' : 'dolorC', { lado: s < 0 ? -1 : 1, d: .30 + .16 * f, a: .015, s: .20, f: g, pri: 3 }); }
  animos(dt) {
    const J = this.J, R = this.R, vr = R.hp / R.max, vj = J.hp / J.max, a = this.aR.cara, b = this.aJ.cara, e = R.estado, f = this.fase, dif = clamp((vr - vj) * 1.4, -1, 1);
    if (f === 'pelea') {
      if ((J.cansado > 0 || J.st < 25 || vj < .35) && ['libre', 'guardia'].includes(J.estado) && this.t >= (J.aliento || 0)) {
        S.respira(this.cj.voz, J.cansado > 0 ? 1.2 : .9); J.aliento = this.t + 2.4;
      }
      if ((vr < .36 || this.aR.postura.fatiga > .64) && e === 'espera' && this.t >= (R.aliento || 0)) {
        S.respira(this.cr.voz, .76); R.aliento = this.t + 3.1;
      }
    }
    if (a) {
      const o = this._oR || (this._oR = {}), can = Math.max(clamp((.55 - vr) / .45, 0, 1), this.aR.postura.fatiga * .84); for (const k in o) o[k] = 0;
      if (e === 'cae' || f === 'cuentaR') o.ko = this.ct > -.1 ? 1 : 0; else if (e === 'mareado') o.mareo = 1; else if (e === 'atrapado') o.miedo = 1; else if (e === 'abierto') { o.miedo = .6; o.cansancio = .2 + .4 * can; }
      else if (f === 'descanso' || f === 'previo') { o.calma = 1 - can; o.cansancio = can; } else { o.foco = 1 - .45 * can; o.coraje = clamp(.22 * R.fase + Math.max(0, -dif) * .45, 0, .7) * (1 - .4 * can); o.cansancio = can * .95; o.burla = dif > .22 ? (dif - .22) * .8 : 0; if (this.fu.on) { o.coraje = .85; o.foco = .15; o.cansancio *= .25; o.burla *= .4; } }
      a.animo(o); const bajo = e === 'aviso' && R.atk && R.atk.low; a.mira(0, bajo ? -1 : -.12);
      if (!this.fu.on) this.voltea(this.aR, 'R', !(o.mareo || o.ko || o.miedo > .7 || can > .55 || (a.ev && /^dolor|triste/.test(a.ev.n))), ['aviso', 'golpea', 'finta'].includes(e), dt); this.rostro('R', a, o, dt);
    }
    if (b) {
      const o = this._oJ || (this._oJ = {}), can = Math.max(clamp((.5 - vj) / .4, 0, 1), this.aJ.postura.fatiga), k = J.estado; for (const q in o) o[q] = 0;
      if (k === 'cae' || f === 'cuentaJ') o.ko = 1; else if (k === 'atrapado') o.miedo = 1; else { o.foco = 1; o.coraje = .25; o.cansancio = can * .6; if (k === 'guardia') o.aprieta = .5; } b.animo(o); b.mira(0, 0);
      this.voltea(this.aJ, 'J', !(o.ko || can > .7 || (b.ev && /^dolor|triste/.test(b.ev.n))), k === 'espejo', dt); this.rostro('J', b, o, dt);
    }
  }
  // que cara va en el marcador
  rostro(q, c, o, dt) {
    const e = c.ev; let g = e && e.t >= 0 && e.t < e.d - e.s * .5 ? RET[e.n] : undefined; if (g === undefined) { let m = .45; g = 0; for (const k in o) if (RET[k] && o[k] > m) { m = o[k]; g = RET[k]; } }
    const r = this['ret' + q] || (this['ret' + q] = { g: 0, t: 0 }); r.t -= dt; if (g !== r.g && (r.t <= 0 || g === 2 || g === 5)) { r.g = g; r.t = g === 2 ? .32 : .22; if (this.ui.retrato) this.ui.retrato(q, g); }
  }
  // Umbra cambia de máscara según cómo se siente; en el aviso manda la máscara del ataque
  voltea(A, q, risa, quieta, dt) {
    const m = A.ch.meshes; if (!m.mascara_risa) return; const v = this['vol' + q] || (this['vol' + q] = { t: 9 }), u = A.ch.cu.uVol; if (quieta) { v.t = 9; u.value = 1; return; }
    if (v.t < .20) { const t0 = v.t; v.t += dt; if (t0 < .10 && v.t >= .10) { m.mascara_risa.visible = v.a; m.mascara_llanto.visible = !v.a; } u.value = v.t >= .20 ? 1 : Math.max(.04, Math.abs(Math.cos(Math.PI * v.t / .20))); return; } u.value = 1; if (m.mascara_risa.visible !== risa) { v.t = 0; v.a = risa; }
  }
  ia(dt) {
    const R = this.R, A = this.aR;
    if (R.estado === 'espera') {
      // Dos bloqueos seguidos dan pie a una esquiva anunciada por el paso.
      // Se decide antes del siguiente ataque y deja un hueco al regresar.
      if (!this.practica && !this.fu.on && !R.inv && !(R.sinG > 0) && R.bloq >= 2 &&
          this.t - R.bloqT < .65 && this.t >= (R.proxPaso || 0) && !R.cola.length) {
        // Primero deja que rebote el segundo guante. El paso queda entre
        // los dos golpes y se puede castigar si se retrasa el siguiente.
        if (this.t - R.bloqT < .13) { this.poseGuardia(); return; }
        const dir = R.guardia === 'alta' && R.pasoPrev ? 0 : -this.J.lado;
        R.pasoPrev = dir; R.bloq = 0; R.proxPaso = this.t + 6;
        R.inv = dir ? .32 : .36; R.espera = R.inv + .44; R.sinG = R.inv + .29;
        this.tapaT = 0; this.esquiva(A, dir);
      }
      this.poseGuardia(); R.espera -= dt / R.lento; if (this.practica === 'libre') return; if (R.espera <= 0) { if (this.practica) { this.ui.practica && this.ui.practica(this); return; } this.planea(); } }
    else if (R.estado === 'aviso') { const w = R.atk.w * R.wk, falta = w - R.t; this.fu.avisa(R.atk, R.t, w, dt); if (!R.sono && falta < .34) { R.sono = 1; const lo = R.atk.e === 'D'; S.tell(lo ? 1 : 0, this.cr.voz); const p = R.atk.sp === 'vendas' ? A.chest() : R.sd === 'H' || R.mv.g || R.atk.sinMano ? A.headC() : A.handPos(R.sd || 'L'); p.z += .12; const gu = R.atk.guardia; if (R.atk.sp !== 'puno') { this.fx.glint(p, gu ? '#8affb0' : R.atk.b >= 1 ? '#ff4a3a' : lo ? '#6fd8ff' : '#ffd070', .55); A.ch.cu.uRim.value.set(gu ? '#20ff70' : R.atk.b >= 1 ? '#ff2a1a' : lo ? '#1a8cff' : '#ff9a2a').multiplyScalar(1.1); } } if (R.t >= w) { if (R.atk.sp === 'vendas') this.vendasR(); else this.golpeaR(); } }
    else if (R.estado === 'golpea') { if (R.t >= R.hitIn) this.impactoR(); }
    else if (R.estado === 'recupera') { if (R.t >= R.rec) this.siguiente(); }
    else if (R.estado === 'abierto' || R.estado === 'mareado') { R.abierto -= dt; if (R.estado === 'mareado' && !A.move && R.abierto > .3) A.play(M.mareado); if (R.abierto <= 0) { if (R.estado === 'mareado') A.sacude(); A.stop(); R.cola = []; this.setR('espera'); R.espera = rnd(.25, .6) * this.nv.esp; R.guardia = this.eligeGuardia(.6); this.poseGuardia(); if (R.fin && Math.random() < .5) { this.tapaZ = R.guardia; this.tapaT = this.t + .40; } } }
  }
  vendasR() { // latigo que atrapa
    const R = this.R, J = this.J, A = this.aR, a = R.atk; this.setR('golpea'); R.hitIn = 99; S.whip(); A.play(M.latigoI, { speed: 1.4 }); this.fx.lash(() => A.handPos('L'), () => this.aJ.chest().add(V(0, 0, -.1)), .55);
    this.en(.17, () => {
      if (this.fase !== 'pelea') return;
      const ok = J.inv > 0 || (J.estado === 'esquiva' && J.t < .42);
      if (ok) { this.falla(J.t < .19); return; }
      if (J.estado === 'guardia') {
        this.setR('recupera'); R.rec = .5;
        S.block(this.idR, 'L', 'jab', this.idJ);
        this.aJ.bloquea('jab', -1, .6);
        return;
      }
      S.recibe(this.idJ, 'cuerpo', .54, -1);
      this.impacto(J, 'cuerpo', this.aimJlow(), -1, a.poder);
      this.duele(5);
      // Si la venda quitó el último punto, el jugador ya está en la lona.
      if (this.fase !== 'pelea') return;
      this.setJ('atrapado'); J.zafa = 0; J.dir = 0;
      this.fx.whipT = this.fx.whipL = 2.7;
      this.aJ.play(M.mareado); this.ui.zafa(0); S.crowd(1);
      this.setR('golpea'); R.hitIn = 99;
      this.en(1.6, () => {
        if (J.estado === 'atrapado') A.play({ ...M.rMazo }, { speed: 1, aim: this.aimJ });
      });
      this.en(2.58, () => {
        if (J.estado !== 'atrapado') return;
        this.ui.zafa(-1); this.fx.whipT = 0;
        this.golpeaJ({ d: 20, s: 0, m: 'rMazo', poder: a.poder });
        if (this.fase === 'pelea') { this.setR('recupera'); R.rec = .7; }
      });
    });
  }
}
