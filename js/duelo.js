// Duelo: la misma pelea, pero el rival es otra persona. Cada aparato corre su propia pelea y las dos se hablan por un canal.
// Cada quien es dueño de su cuerpo: el que recibe decide si esquivó, se cubrió o le entró; el que castiga lleva la cuenta
// mientras el otro está abierto. De cerca todo golpe se ve venir, igual que con los rivales de la cartelera.
import * as THREE from 'three';
import { Fight } from './fight.js';
import { M, both } from './moves.js';
import { mirrorMove, clamp } from './actor.js';
import { GOLPES, COMBOS, ESTILO } from './golpes.js';
import { CHARS } from './chars.js';
import { S } from './audio.js';
import { cuadra } from './caballo.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), TMPC = new THREE.Color(), DIR = { izq: 1, der: 1, abajo: 1 }, TIPO = { rDirecto: 'jab', rGancho: 'gancho', rCuerpo: 'cuerpo', rUpper: 'upper', rMazo: 'upper' };

// un movimiento con su aviso: la pose de arranque se estira y luego sale como siempre
const conAviso = (nm, de, W, x = {}) => { const m = M[de + 'I'], k0 = m.keys[0], t0 = k0[0], h = m.hit; both(nm, { hand: m.hand, both: m.both, trail: m.trail, wind: W, hit: W + h - t0, aim: [W - .02, W + h - t0 + .10], keys: [[W * .60, { ...k0[1] }, 'io'], [W, { ...k0[1], ...x }, 'out'], ...m.keys.slice(1).map(([t, p, e]) => [t <= h ? W + t - t0 : W + h - t0 + (t - h) * 1.5, p, e])] }); };
conAviso('zarpa', 'zarpazo', .60, { ly: .60, lz: -.16, syaw: 54, pyaw: 20, py: -.54, spit: 36, jaw: 34 });

// golpes sueltos. m movimiento, w aviso, d daño, e hacia dónde se esquiva, b cuánto atraviesa la guardia, o y n: cuánto queda abierto quien falla; v y k: lo que gana quien acierta; st aguante
export const TIRO = {
  jab: { m: 'rDirecto', w: .43, d: 6, e: 'LR', b: .10, o: .95, n: 3, v: 0, k: 0, st: 6, dur: .32 },
  cuerpo: { m: 'rCuerpo', w: .51, d: 7.5, e: 'LR', b: .08, o: 1.05, n: 3, v: 0, k: 0, st: 8, dur: .36, low: 1 },
  gancho: { m: 'rGancho', w: .59, d: 11, e: 'D', b: .18, o: 1.25, n: 4, v: .80, k: 2, st: 12, dur: .40 },
  upper: { m: 'rUpper', w: .75, d: 17, e: 'LR', b: 1, o: 1.5, n: 5, v: 1.15, k: 3, st: 18, dur: .44 }
};
// técnicas: gastan una marca de furia. mar: deja mareado
export const TEC = {
  lobo: { m: 'zarpa', w: .66, d: 14, e: 'LR', b: 1, o: 1.25, n: 4, v: 1.5, k: 5, mar: 1, tipo: 'upper' },
  momia: { m: 'vendas', sp: 'vendas', w: .74, d: 6, e: 'LR', b: .5, o: 1.15, n: 4, v: 1.9, k: 6, tipo: 'cuerpo', sinMano: 1 },
  galvano: { m: 'rMazo', w: .80, d: 20, e: 'LR', b: 1, s: 0, o: 1.4, n: 5, v: 1.6, k: 5, mar: 1, tipo: 'upper' },
  farol: { m: 'mordida', sp: 'mordida', w: .80, d: 13, e: 'LR', b: 1, s: 0, o: 1.35, n: 5, v: 1.2, k: 4, mar: 1, tipo: 'gancho', sinMano: 1 },
  vesperia: { m: 'rGancho', sp: 'bruma', w: .86, d: 14, e: 'LR', b: .25, o: 1.25, n: 4, v: 1.35, k: 5, mar: 1, tipo: 'gancho' },
  tizon: { m: 'lanza', sp: 'lanza', w: .78, d: 14, e: 'LR', b: .45, s: 0, o: 1.35, n: 5, v: 1.3, k: 4, mar: 1, tipo: 'gancho', sinMano: 1 }
};
// poderes: una tanda que el otro tiene que ir defendiendo; nadie la interrumpe y solo el último golpe deja abierto a quien falla
const g = (m, w, d, e, x = {}) => ({ m, w, d, e, b: .2, o: 1, n: 3, ...x }), dir = (w, d, x) => g('rDirecto', w, d, 'LR', x), gan = (w, d, x) => g('rGancho', w, d, 'D', x), cue = (w, d, x) => g('rCuerpo', w, d, 'LR', { low: 1, ...x }), maz = (w, d, x) => g('rMazo', w, d, 'LR', { b: 1, s: 0, tipo: 'upper', ...x }), puno = w => g('batuta', w, 11, 'L', { sp: 'puno', lado: '3', sinMano: 1, tipo: 'gancho' }), trueno = (w, d, x) => g('trueno', w, d, 'D', { sp: 'trueno', s: 0, b: .95, tipo: 'gancho', sinMano: 1, ...x });
export const PODER = {
  lobo: [gan(.56, 10, { s: -1 }), gan(.44, 10, { s: 1 }), dir(.42, 10), cue(.42, 9), g('salto', 1.12, 18, 'LR', { sp: 'salto', s: 0, b: 1, o: 1.9, n: 7, tipo: 'gancho' })],
  momia: [cue(.60, 10), dir(.50, 10), g('enjambre', 1.15, 13, '', { sp: 'enjambre', s: 0, guardia: 1, b: 0, tipo: 'jab', sinMano: 1 }), g('rGancho', .74, 17, 'D', { sp: 'estatua', hielo: [.30, .85], o: 1.8, n: 7 })],
  galvano: [maz(.86, 12), trueno(.90, 11), maz(.66, 12), trueno(.80, 14, { o: 1.8, n: 7 })],
  farol: [dir(.56, 11), gan(.50, 11), g('destello', 1.05, 6, '', { sp: 'destello', s: 0, guardia: 1, b: 0, sinMano: 1, tipo: 'jab' }), g('mordida', .82, 18, 'LR', { sp: 'mordida', s: 0, b: 1, o: 1.8, n: 7, tipo: 'gancho', sinMano: 1 })],
  vesperia: [dir(.72, 11, { sp: 'bruma' }), gan(.46, 10), cue(.44, 10), g('vuelo', 1.62, 18, 'LR', { sp: 'vuelo', s: 0, lado: '3', b: .5, o: 1.9, n: 7, tipo: 'upper' })],
  umbra: [puno(.66), puno(.58), puno(.54), maz(.82, 18, { o: 1.8, n: 7 })],
  tizon: [dir(.56, 9), g('lanza', .78, 10, 'LR', { sp: 'lanza', s: 0, b: .4, tipo: 'gancho', sinMano: 1 }), g('atrapa', .78, 10, 'D', { sp: 'regresa', s: 0, b: .5, tipo: 'gancho', sinMano: 1 }), g('silba', 1.40, 18, 'LR', { sp: 'cabalgata', lado: '?', b: .6, o: 1.9, n: 8, tipo: 'gancho', sinMano: 1 })]
};
// entre personas todos deben valer lo mismo: [cuánto pega, cuánta vida], medido con cientos de peleas
export const PAR = { lobo: [1.12, 1.10], momia: [.98, .97], galvano: [.90, .94], farol: [1.07, 1.07], vesperia: [1.09, 1.10], umbra: [.87, .92], tizon: [.88, .91] };
const viento = mv => mv.wind || (mv.keys[0][0]); // cuánto dura el aviso de un movimiento
// los mismos ataques vistos desde atrás: menos carrerilla, para que no se te venga encima de la cámara
const MIOS = {}, paraMi = nm => MIOS[nm] || (MIOS[nm] = (m => /salto|mordida/.test(nm) ? { ...m, keys: m.keys.map(([t, p, e]) => [t, p.wz < 0 ? { ...p, wz: p.wz * .34 } : p, e]) } : m)(M[nm]));

export class Duelo extends Fight {
  constructor(o) { // además de lo de siempre: {canal, manda (1 si lleva el reloj), ritmo, dur}
    super({ nivel: 'normal', asaltos: 1, ...o, reglas: { reloj: o.dur || 120, ...(o.reglas || {}) } }); const J = this.J, R = this.R, k = 1.38;
    this.kJ = PAR[this.idJ][0]; this.kR = PAR[this.idR][0]; J.max = J.hp = Math.round(this.cj.hp * k * PAR[this.idJ][1]); R.max = R.hp = Math.round(this.cr.hp * k * PAR[this.idR][1]); this.cr = { ...this.cr, rival: { ...this.cr.rival, dmg: 1 } }; R.rev = 0; R.guardia = 'alta'; R.espera = 1e9; R.st = 100; R.furia = 0;
    this.duelo = 1; this.ritmo = o.ritmo || 1; this.mio = null; this.ven = null; this.cub = 0; this.nid = 0; this.cad = 0; this.cadT = -9; this.sec = null; this.nop = 0; this.casi = 0; this.pend = 0; this.bloqF = -9; this.J.fat = 0; this.J.pr = -9; this.J.sinG = 0; this.J.lento = 0; this.J.dot = null; this.J.gT = -9; this.visto = {}; this.log = o.log ? [] : null;
  }
  // ---- mensajes
  di(k, o) { const m = { k, ...o }; if (this.log) this.log.push([+this.t.toFixed(3), 'di', m]); this.canal.di(m); }
  oye(m) {
    if (this.log) this.log.push([+this.t.toFixed(3), 'oye', m]); const R = this.R, J = this.J, a = R.atk; if (this.fase === 'fin' && m.k !== 'bu') return;
    switch (m.k) {
      case 'at': this.llega(m); break;
      case 'su': if (a && a.i === m.i) a.suelto = 1; break;
      case 'ca': this.seArrepiente(m); break;
      case 'sa': this.sale(m); break;
      case 'av': this.turno(m); break;
      case 're': this.resultado(m); break;
      case 'de': if (R.estado === 'espera' || R.estado === 'recupera') { this.esquiva(this.aR, m.a === 'izq' ? -1 : m.a === 'der' ? 1 : 0); this.setR('espera'); } break;
      case 'gu': this.cub = m.v; break;
      case 'mv': this.castigan(m); break;
      case 'h': if (this.fase === 'pelea') this.sufre(m.d, m.t, m.s, m.q, m.f); break;
      case 'rm': { const c = COMBOS[this.idR][m.c]; this.bloqF = this.t + 1.9; this.ui.aviso(c.n, 'rojo'); S.remate(this.idR); this.cara(this.aR, 'grito', { d: .9, a: .06, pri: 1 }); break; }
      case 'fr': this.bloqF = this.t; break;
      case 'ef': this.meQueda(m); break;
      case 'fi': if (this.ven && !this.ven.mia && this.ven.id === m.id) this.libera(); break;
      case 'po': this.suPoder(); break;
      case 'te': this.suEspejo(); break;
      case 'zf': if (this.mia()) this.R.abierto -= .07; break;
      case 'zl': if (this.ven && this.ven.mia && this.ven.id === m.id) { this.ven.ya = 1; if (J.estado !== 'remate') this.cierra(); else this.R.abierto = 0; } break;
      case 'bx': if (this.mio && this.mio.i === m.i) this.miBruma(m.x); break;
      case 'ci': this.cayo(m); break;
      case 'cn': if (this.fase === 'cuentaR') { this.cn = m.c; S.count(m.c); this.ui.cuenta(m.c, 'R'); this.pulso = 1; } break;
      case 'lv': this.seLevanta(m); break;
      case 'ko': this.final(true, 'nocaut'); break;
      case 'bu': if (this.fase === 'cuentaJ' && (!this.aR.move || this.aR.move.derribo)) { this.aR.play(M.provoca); S.growl(this.cr.voz, 1, .7); } break;
      case 'ln': super.slow(m.a, m.d); break;
      case 'fn': this.final(m.g === 1, 'decision'); break;
      case 'ex': this.reloj = m.t; this.ui.rotulo && this.ui.rotulo('Empate', 'Veinte segundos más'); break;
      case 'ad': if (this.alAdios) this.alAdios(); break;
    }
  }
  slow(k, d) { super.slow(k, d); if (this.canal) this.di('ln', { a: k, d }); }
  get ida() { return this.canal.ida || 0; }
  // ---- por cuadro
  update(rdt) {
    this.canal.tic(rdt); for (const m of this.canal.lee()) this.oye(m);
    // Una confirmación puede llegar entre dos muestras del historial.
    // El reloj de la pelea todavía corresponde al último cuadro visible.
    if (this.J.impacto?.t === this.t || this.R.impacto?.t === this.t) this.repeticion.graba();
    const e = this.canal.est, R = this.R, J = this.J; if (e) { if (e.q >= this.canal.env && !['cae', 'sube'].includes(R.estado) && !(e.hp <= 0)) { if (Math.abs(R.hp - e.hp) > .05) { R.hp = e.hp; this.ui.vida(); } if (this.casi && e.hp > 0 && this.t - this.casi > .3) this.casi = 0; } R.st = e.st; R.furia = e.fu; if (e.rl !== undefined && !this.manda_ && this.fase === 'pelea') { const q = e.rl - this.reloj; if (Math.abs(q) > .8) this.reloj = e.rl; else this.reloj += q * .05; } }
    super.update(rdt); const gu = J.estado === 'guardia' ? 1 : 0; if (gu !== this._gu) { this._gu = gu; this.di('gu', { v: gu }); }
    const L = { hp: +J.hp.toFixed(2), st: Math.round(J.st), fu: +J.furia.toFixed(2) }; if (this.manda_) L.rl = +this.reloj.toFixed(2); this.canal.late(L);
  }
  get manda_() { return this.manda; }
  // ---- entrada
  input(a, down = true) {
    if (this.fase === 'cuentaR' && down && this.t - (this.buT || -9) > 1.6 && this.ct > .9) { this.buT = this.t; this.di('bu'); this.aJ.play(M.provoca); S.growl(this.cj.voz, 1, .7); return; } // mientras el otro está en la lona, a presumir
    if (this.J.estado === 'expuesto' && this.ven && this.ven.red && down) { this.held[a] = down; this.jala(); return; }
    super.input(a, down);
  }
  busca(t) { return this.ven && this.ven.rem ? null : super.busca(t); }
  mia() { return !!(this.ven && this.ven.mia && (this.R.estado === 'abierto' || this.R.estado === 'mareado')); }
  act(a) {
    const J = this.J, e = J.estado; if (['expuesto', 'golpeado', 'cae', 'especial', 'remate', 'espejo', 'suelta'].includes(e)) return false;
    if (DIR[a]) {
      if (this.t < J.fat || (e === 'carga' && (this.sec || !this.mio || this.mio.sa || this.mio.t > this.mio.w * .85))) return false; if (e === 'carga') this.finta();
      if (!super.act(a)) return false; J.st = Math.max(0, J.st - 11); J.ultAt = this.t; J.fat = this.t + .64; if (J.st <= 0) this.agota(); this.di('de', { a }); return true;
    }
    if (a === 'guardia') { if (J.sinG > 0) { if (!(this.pistaT > this.t)) { this.pistaT = this.t + 2; this.ui.aviso('No puedes cubrirte', 'gris'); } return true; } if (e === 'carga') { if (this.sec || !this.mio || this.mio.sa || this.mio.t > this.mio.w * .85) return false; this.finta(); } if (!super.act(a)) return false; J.par = this.t - J.gT > .42; J.gT = this.t; return true; }
    if (TIRO[a]) {
      if (this.mia()) return super.act(a); if (this.nop) { this.avisaNop(); return true; }
      if (!(e === 'libre' || e === 'guardia' || (e === 'ataca' && J.t > J.durT * .70) || (e === 'esquiva' && J.t > .30) || (e === 'agacha' && J.t > .34)) || this.t < (this.R.estado === 'abierto' ? 1e9 : 0)) return false; this.tira(a); return true;
    }
    if (a === 'tecnica') { if (J.furia < 1) return true; if (this.nop) { this.avisaNop(); return true; } const cas = this.mia(); if (cas && this.idJ === 'umbra') { this.ui.aviso('Úsala cuando te ataque', 'gris'); return true; } if (!(e === 'libre' || e === 'guardia' || (e === 'ataca' && J.t > J.hitT + .04) || (e === 'esquiva' && J.t > .30) || (e === 'agacha' && J.t > .34))) return false; J.furia -= 1; cas ? this.tecnicaVen() : this.tecnica(); return true; }
    if (a === 'poder') { if (J.furia < 3) return true; if (this.nop) { this.avisaNop(); return true; } if (!(e === 'libre' || e === 'guardia' || (e === 'ataca' && J.t > J.hitT + .04) || (e === 'esquiva' && J.t > .30) || (e === 'agacha' && J.t > .34))) return false; J.furia = 0; this.poder(); return true; }
    return true;
  }
  avisaNop() { if (!(this.nopT > this.t)) { this.nopT = this.t + 1.2; this.ui.aviso('Ahora defiéndete', 'gris'); } }
  agota() { const J = this.J; if (J.cansado > 0) return; J.cansado = 1.5; this.stats.cans++; S.tired(); this.ui.aviso('Sin aguante', 'gris'); if (J.estado === 'guardia') { this.held.guardia = false; this.setJ('libre'); this.aJ.stop(); } }
  setJ(e) { const p = this.J.estado; super.setJ(e); if (e === 'guardia') this.J.par = 0; if (p === 'remate' && e !== 'remate' && this.canal) this.di('fr'); }
  // ------------------------------------------------ mi golpe, cuando nadie está abierto: se ve venir
  mvDe(id, T, s) { if (T.sp === 'vendas') return M[s > 0 ? 'latigoD' : 'latigoI']; const nm = T.m + (s === 0 ? '' : s < 0 ? 'I' : 'D'); return M[id + '_' + nm] ? id + '_' + nm : nm; }
  tira(g, o = {}) {
    const J = this.J, T = o.T || TIRO[g], ge = GOLPES[this.idJ][g], costo = (T.st || 8) * (ge ? ge[2] : 1) / this.cj.st, flojo = J.cansado > 0 || J.st < costo; J.lado = J.estado === 'esquiva' ? (J.dir < 0 ? -1 : 1) : -J.lado; const s = T.s === 0 ? 0 : J.lado; let k = o.k || 1;
    if (!o.T && !o.k) { if (this.t - this.cadT < .55 && this.cad < 3) { this.cad++; k = .76; } else this.cad = 0; }
    const w = T.w * this.ritmo * k * (J.lento > 0 ? 1.35 : 1) * (flojo ? 1.3 : 1) / (1 + (this.cj.sp - 1) * .6) / (this.cj === CHARS.lobo && J.hp < J.max * .35 ? 1.12 : 1); J.st = Math.max(0, J.st - costo); J.ultAt = this.t; if (J.st <= 0) this.agota(); const c = J.crit || J.brasa ? 1 : 0; if (J.crit) { J.crit = 0; this.aJ.ch.cu.uFade.value = 1; } if (J.brasa) { J.brasa = 0; this.ui.aviso('Rescoldo', 'oro'); if (this.aJ.jin) this.aJ.jin.brasa(1.4); }
    this.stats.golpes++; this.arma({ i: ++this.nid, g, T, s, w, su: 0, sa: 0, c }); this.di('at', { i: this.nid, g, s, w: +w.toFixed(3), c }); if (o.auto) { this.mio.su = 1; this.di('su', { i: this.nid }); }
  }
  // pone al monstruo a preparar el golpe
  arma(q) {
    const J = this.J, A = this.aJ, nm = this.mvDe(this.idJ, q.T, q.s), mv = q.mv = typeof nm === 'string' ? paraMi(nm) : nm, tp = q.tp = q.T.tipo || TIPO[q.T.m] || q.g; q.t = 0; this.mio = q; this.setJ('carga'); J.tipo = tp; J.toco = 0; const hs = mv.hand === 'l' ? -1 : mv.hand === 'r' ? 1 : 0; J.hd = hs > 0 ? 'R' : 'L'; J.bl = this.blanco(q.T.low ? 'cuerpo' : mv.both || mv.hand === 'h' ? 'centro' : tp === 'upper' ? 'upper' : tp === 'jab' ? 'jab' : 'gancho', mv.both || mv.hand === 'h' ? 0 : mv.rev ? -hs : hs);
    const W = q.W = viento(mv), tot = Math.max(.16, q.w + (q.sec ? 0 : Math.max(0, this.ida * 2 - .12))); A.play(mv, { speed: W / tot, aim: q.T.sp === 'vendas' ? null : J.bl }); this.trailJ = 0; this.fx.trailOff(A); this.cara(A, 'amenaza', { d: tot + .1, a: tot * .45, s: .1, pri: 1 }); this.preparaEsp(q, tot);
  }
  finta() { // se guarda el golpe: sirve para hacer picar al otro
    const J = this.J; if (!this.mio) return; this.di('ca', { i: this.mio.i, f: 1 }); this.mio = null; J.st = Math.max(0, J.st - 4); this.setJ('libre'); this.aJ.stop(); this.aJ.off.x = 0; this.aJ.ch.root.visible = true;
  }
  quitaMio(di) { const q = this.mio; if (!q) return; this.mio = null; this.anul = { i: q.i, t: this.t }; this.aJ.ch.root.visible = true; this.aJ.wingT = 0; this.brX = 0; if (di) this.di('ca', { i: q.i }); }
  sale(m) { // el otro avisa que mi golpe ya va en camino
    const q = this.mio, J = this.J, A = this.aJ; if (!q || q.i !== m.i || q.sa) return; q.sa = 1; q.su = 1; if (J.estado !== 'carga') return; this.setJ('suelta'); const mv = q.mv; if (q.T.sp === 'vendas') { A.play(mv, { speed: 1.4 }); J.hitT = .17; } else { if (A.move === mv && A.mt < q.W) A.mt = q.W; A.mspeed = 1; J.hitT = mv.hit - q.W; }
    S.lanza(this.cj.voz, q.tp, J.hitT, J.hd); if (!q.T.sinMano) { ESTILO[this.idJ].sale(this.ctx(A, q.s || -1, J.hd, q.tp, J.hitT, J.bl)); if (mv.both && this.idJ !== 'galvano') this.fx.trail(A, J.hd === 'L' ? 'R' : 'L', this.cj.color, .08); this.trailJ = J.hitT + .16; } this.cara(A, q.T.d >= 14 ? 'grito' : 'esfuerzo', { d: .34, a: .03, s: .16, pri: 1 }); this.sueltaEsp(q);
  }
  // en qué quedó: g entró, c contragolpe, r guardia rota, b bloqueado, e esquivado, p esquive perfecto, t parada, m devuelto, x nada
  resultado(m) {
    const q = this.mio, J = this.J, R = this.R, A = this.aJ; if (!q || q.i !== m.i) { if (this.anul && this.anul.i === m.i && m.v > 0 && this.ven && !this.ven.mia) { this.di('fi', { id: m.i }); this.libera(); } else if (m.v > 0 && 'gcr'.includes(m.r)) this.di('fi', { id: m.i }); return; } // golpe que ya no contaba: nadie se queda esperando
    this.mio = null; const activo = J.estado === 'suelta' || J.estado === 'carga', sec = q.sec, ult = !sec || q.ult, p = J.bl().clone(), t = q.T.low ? 'cuerpo' : q.tp, tras = d => { if (!activo) return; if (sec && !ult) { this.setJ('especial'); return; } this.setJ('ataca'); J.dado = 1; J.hitT = 0; J.durT = d; J.toco = 1; }; this.finEsp(q, m.r); if (sec && ult) this.finPoder();
    if ('gcr'.includes(m.r)) {
      p.z += .03; if (t === 'upper') p.y += .12; J.lado = q.s || 1; tras(t === 'jab' ? .24 : .30); const e0 = J.estado; if (sec) J.estado = 'especial'; this.mudo = 1; this.conecta(m.d, t, p, 1.25, m.r === 'c'); this.mudo = 0; J.estado = e0; R.hp = m.hp; this.ui.vida(); this.cadT = this.t; if (this.cj === CHARS.vesperia) this.cura(m.d * .20); if (q.T.sp === 'mordida') { this.cura(10); J.furia = clamp(J.furia + .3, 0, 3); this.fx.drain(p, () => A.chest(), '#5dffe0', 16); }
      if (m.r === 'c') { this.stats.contras++; S.counter(); this.ui.aviso('¡Contragolpe!', 'oro'); this.furia(.45); this.cara(A, 'risa', { d: .9, a: .10, pri: 1 }); if (this.cj === CHARS.vesperia) this.cura(6); } else if (m.r === 'r') { this.ui.aviso('¡Rompiste su guardia!', 'oro'); this.furia(.2); } else if (!sec) this.furia(.08);
      if (m.hp <= 0) return; if (m.v > 0 && ult) this.castigo(m.v, m.n, m.m, m.i); else if (R.estado !== 'aviso' && R.estado !== 'golpea') this.setR('espera'); if (q.T.sp === 'vendas') { this.fx.whipT = this.fx.whipL = m.v + .2; }
    } else if (m.r === 'b') {
      this.impacto(R, t, p, q.s, sec);
      if (activo) { tras(.34); this.rebote(A, q.mv.both || q.mv.hand === 'h' ? 'C' : J.hd); this.trailJ = 0; } S.block(this.idJ, J.hd, t, this.idR); this.fx.block(p); this.aR.bloquea(t, q.s || J.lado, .9); A.comprime(J.hd, .6, q.mv); this.hitstop(.035); this.cam.shake(.18); this.stats.fallos++; this.cadT = this.t; this.cara(this.aR, 'aprieta', { d: .30, a: .02, s: .14, pri: 1 });
    } else if (m.r === 'x') { this.stats.fallos++; tras(.30); }
    else { // me esquivó, me paró o me lo regresó
      this.stats.fallos++; if (m.r === 'b' || !(m.v > 0)) { tras(.30); return; } if (m.r === 't') { this.fx.block(p, 1); A.play(M[J.hd === 'R' ? 'rechazoD' : 'rechazoI']); A.rebota(.5); A.avienta(0, .5); this.ui.aviso('¡Te paró el golpe!', 'rojo'); this.aR.desvia(q.s || 1); } else if (m.r === 'm') this.ui.aviso('¡Te lo devolvió!', 'rojo'); else this.ui.aviso(m.r === 'p' ? '¡Te leyó el golpe!' : 'Lo esquivó', m.r === 'p' ? 'rojo' : 'gris');
      if (this.J.estado === 'golpeado' || (this.ven && this.ven.mia)) { this.di('fi', { id: m.i }); return; } this.expon(m.v, m.i, { mar: m.r !== 'e', falla: m.r === 'e' || m.r === 'p' }); if (m.r === 'm') { this.setR('castiga'); this.sufre(m.d, 'upper', 1, 1.4, 1); }
    }
  }
  // ------------------------------------------------ el castigo: uno queda abierto y el otro le pega con sus golpes rápidos
  castigo(v, n, mar, id) { if (this.ven && !this.ven.mia) this.libera(); this.ven = { mia: 1, id, t: 0, tope: Math.max(v, 1.4) + .9 }; if (mar) this.marea(v, n); else { this.setR('abierto'); this.R.abierto = v; this.R.golpes = n; this.R.fin = 0; } }
  marea(d, n) { const v = this.ven; if (v && v.mia) { d = Math.min(d, Math.max(.2, v.tope - v.t)); n = Math.min(n, 4); } super.marea(d, n); } // nadie se queda abierto para siempre
  cierra() { const R = this.R, A = this.aR, v = this.ven; if (R.estado === 'mareado') A.sacude(); A.stop(); this.setR('espera'); R.guardia = 'alta'; this.poseGuardia(); this.ven = null; this.corta(); this.fila.length = 0; if (v && !v.ya) this.di('fi', { id: v.id }); this.fx.whipT = 0; }
  expon(v, id, o = {}) {
    const J = this.J, A = this.aJ; this.quitaMio(); this.ven = { mia: 0, id, t: 0, lim: v * 1.3 + 1.5 + this.ida * 4, mar: o.mar, red: o.red || 0, max: v }; const g = J.estado === 'golpeado'; this.setJ('expuesto'); J.combo = 0; this.corta(); this.inBuf = null; this.fila.length = 0; if (!g && !o.falla && !A.move) A.play(M.mareado); A.guardia('abierta'); this.setR('castiga'); this.aR.guardia('alta'); if (this.trailJ <= 0) this.fx.trailOff(A); this.cara(A, 'sorpresa', { d: .6, a: .04, s: .2, pri: 2 });
  }
  posJ() { const A = this.aJ; A.stance.set(A.base0); A.gz = null; A.retoma(); }
  libera() { const J = this.J, A = this.aJ, v = this.ven; this.ven = null; this.posJ(); if (v && v.red) { this.ui.zafa(-1); this.fx.whipT = 0; } if (J.estado === 'expuesto') { if (A.move && A.move.loop) { A.sacude(); A.stop(); } this.setJ('libre'); J.pr = this.t + 1.1; J.fat = 0; J.st = Math.max(J.st, 38); } if (this.R.estado === 'castiga') this.setR('espera'); this.bloqF = -9; }
  jala() { const v = this.ven, J = this.J; v.red++; this.vib(8); this.aJ.hit({ srol: v.red % 2 ? 140 : -140, px: v.red % 2 ? 1 : -1 }); S.whoosh(.4); this.ui.zafa((v.red - 1) / 9); this.di('zf', { n: v.red }); if (v.red > 9) { this.ui.aviso('¡Libre!', 'azul'); this.fx.hit(this.aJ.chest(), .8, '#ffcf6a', 0, 'lino'); const id = v.id; this.di('zl', { id }); this.libera(); } }
  // mis golpes rápidos también se ven del otro lado
  golpe(tipo) { const e = this.J.estado; super.golpe(tipo); const J = this.J; if (J.estado === 'ataca' && J.t === 0) { const nm = this.idJ + '_' + tipo + (J.lado < 0 ? 'I' : 'D'); this.di('mv', { m: nm, s: J.lado, v: +(M[nm].hit / J.hitT).toFixed(3), t: tipo, c: tipo === 'cuerpo' ? 1 : 0 }); } }
  mueve(nm, s = 0, sp = 1, cuerpo = 0) { if (this.J.estado !== 'remate') return; super.mueve(nm, s, sp, cuerpo); this.di('mv', { m: nm, s, v: sp, c: cuerpo ? 1 : 0 }); }
  remate(c) { this.di('rm', { c: COMBOS[this.idJ].indexOf(c) }); super.remate(c); if (this.ven) this.ven.rem = 1; }
  resuelveJ() { if (!this.mia()) { S.whoosh(.6); return; } super.resuelveJ(); }
  conecta(d, t, p, k = 1, contra = 0, leve = 0, o = null) { this._h = { t: ['jab', 'cuerpo', 'gancho', 'upper'].includes(t) ? t : 'gancho', s: this.J.lado, q: +k.toFixed(2), f: (o && o.fin ? 1 : 0) | (o && o.abajo ? 2 : 0) | (leve ? 4 : 0) }; super.conecta(d, t, p, k, contra, leve, o); }
  dana(d) {
    const R = this.R; if (this.mudo) { R.dano = R.dano || 0; this.J.dano += d; this.ui.vida(); return; } if (this.fase !== 'pelea') return; const x = +(d * this.kJ).toFixed(2); this.di('h', { ...this._h, d: x }); const y = x * (this.cr.def || 1); R.hp = Math.max(0, R.hp - y); this.J.dano += y; this.ui.vida(); if (R.hp <= 0 && !R.finBloq) this.casi = this.casi || this.t;
  }
  efecto(ef) { // el remate cierra el castigo: lo que en la cartelera marea, aquí le saca el aire
    const [e, d, , v] = ef, R = this.R; if (e === 'mareo' || e === 'corriente') { if (v) this.cura(v); this.di('ef', { e: 'aire', d: e === 'corriente' ? 60 : 45 }); this.ui.aviso('Sin aire', 'oro'); } else { super.efecto(ef); R.lento = 1; R.lentoT = 0; if (['sangra', 'plaga', 'quema', 'guardia', 'lento'].includes(e)) this.di('ef', { e, d }); } R.abierto = Math.min(R.abierto, .24); R.golpes = 0;
  }
  meQueda(m) { // lo que me deja su combo
    const J = this.J; if (m.e === 'aire') { J.st = Math.max(0, J.st - m.d); J.ultAt = this.t; return; } if (m.e === 'sangra' || m.e === 'plaga' || m.e === 'quema') J.dot = { tipo: m.e, t: m.d, d: m.e === 'plaga' ? 2.2 : 1.9, a: 0 }; else if (m.e === 'guardia') { J.sinG = m.d; } else if (m.e === 'lento') J.lento = m.d; this.ui.miEfecto && this.ui.miEfecto(m.e, m.d);
  }
  castigan(m) { // el otro me está pegando: su monstruo hace los mismos golpes
    const A = this.aR, mv = M[m.m] || M[m.m + (m.s < 0 ? 'I' : 'D')]; if (!mv) return; if (m.o) { this.suTecnicaVen(m); return; }
    const aim = m.c ? this.aimJlow : this.aimJ, sd = mv.hand === 'h' ? 'H' : mv.hand === 'r' ? 'R' : 'L';
    this.R.sd = sd; this.R.mv = mv; A.play(mv, { speed: m.v || 1, aim });
    if (m.t) {
      const h = mv.hit / (m.v || 1), antes = Math.min(h, S.anticipo(this.idR, m.t));
      this.en(h - antes, () => { if (A.move === mv) S.lanza(this.cr.voz, m.t, antes, sd); });
      ESTILO[this.idR].sale(this.ctx(A, m.s || -1, sd, m.t, h, aim));
    } else {
      S.whoosh(.8);
      if (mv.hand !== 'h') for (const d of ['L', 'R']) if (mv.both || d === sd) this.fx.trail(A, d, this.cr.color, .05);
    }
    this.trailR = mv.keys[mv.keys.length - 1][0] / (m.v || 1) * .8;
  }
  // un golpe que me entra mientras estoy abierto
  sufre(d, t, s, q = 1, f = 0) {
    const J = this.J, A = this.aJ, low = t === 'cuerpo', up = t === 'upper', fz = { jab: .5, cuerpo: .6, gancho: .95, upper: 1.3 }[t] || .9, sg = s || 0; S.punch(.6 + fz * .6, low, t, this.idR, this.idJ, sg); S.dolor(this.cj.voz, t, .9); const p = low ? this.aimJlow().clone() : this.pj(); p.z -= .02; if (!this.R.mv?.both && this.R.sd !== 'H') p.x += sg * .05;
    this.fx.hit(p, .45 + fz * .5, this.cr.guantes, -sg * .7, this.cj.mat, 1); A.carne(p, V(-sg * .6, up ? .7 : 0, .8), .040 * (this.cj.carne || 1), .17, low ? 'spine2' : 'head', TMPC.set('#ffcf9a').multiplyScalar(.5)); this.aR.comprime(this.R.sd, 1); S.capa(this.idR, Math.min(1.2, fz), t, this.R.sd); ESTILO[this.idR].pega(this.ctx(this.aR, sg || -1, this.R.sd || 'L', t, 0, this.aimJ), p, 1);
    this.arena.light(p, '#ffe3c6', .4); this.cam.golpe(.25 + .35 * fz + (f & 1 ? .5 : 0)); this.hitstop(.03 + .05 * fz); this.cam.shake(.25 + .45 * fz + (f & 1 ? .4 : 0)); const pf = this.pipe.fx; pf.hurt = Math.min(1, Math.max(pf.hurt, .28 + .30 * fz)); pf.chroma = Math.max(pf.chroma, .7 * fz); this.arena.shake = Math.max(this.arena.shake, .8 * fz); this.vib(fz > .8 ? [30, 20, 30] : 18);
    if (!(f & 4)) this.reacciona(A, f & 2 ? 'cuerpo' : t, sg);
    A.absorbe(t, sg, fz * (f & 1 ? 1.25 : 1), f & 2);
    this.impacto(J, f & 2 ? 'cuerpo' : t, p, sg);
    this.duelen(A, low ? 'cuerpo' : up || !sg ? 'upper' : 'gancho', sg, 1, f & 2 ? { abajo: 1 } : null); this.stats.recibidos++; this.furia(.03 + .02 * fz); this.hJ.golpe(low ? 'T' : up || !sg ? 'C' : sg < 0 ? 'R' : 'L', d * this.cj.def / J.max); this.duele(d * this.cj.def);
  }
  duele(d, blo) { const J = this.J, n0 = Math.ceil(J.hp / J.max * 7 - 1e-4); J.hp = Math.max(0, J.hp - d); if (this.idJ === 'tizon' && J.hp > 0) { const q = n0 - Math.ceil(J.hp / J.max * 7 - 1e-4); if (q > 0) { this.furia(.12 * q); J.brasa = 1; } } this._d = d; this.R.dano += d; this.ui.vida(blo); if (J.hp <= 0) this.pend = 1; }
  // ------------------------------------------------ el golpe del otro: aquí se decide todo
  llega(m) {
    const T = m.g === 'tec' ? TEC[this.idR] : TIRO[m.g]; if (!T) return; this.yaPelea(); if (this.fase !== 'pelea') return; if (this.ven) { if (this.ven.mia) this.cierra(); else this.libera(); }
    const ge = GOLPES[this.idR][m.g], a = { ...T, i: m.i, g: m.g, s: m.s, w: Math.max(.2, m.w - Math.min(.12, this.ida)), d: T.d * this.cr.pw * this.kR * (ge ? .5 + .5 * ge[1] : 1) * (m.c ? 1.5 : 1), suelto: 0, crit: m.c }; this.R.lento = 1; this.lanza(a); if (a.sp === 'bruma') this.di('bx', { i: a.i, x: a.ladoX });
  }
  seArrepiente(m) { const R = this.R, a = R.atk; if (!a || a.i !== m.i || !['aviso', 'golpea'].includes(R.estado)) return; this.fu.limpia(); this.aR.ch.root.visible = true; this.aR.stop(); this.fx.trailOff(this.aR); this.aR.ch.cu.uRim.value.set(0, 0, 0); this.setR('espera'); R.atk = null; this.ui.sinPista && this.ui.sinPista(); if (m.f) { S.whoosh(.3); this.cara(this.aR, 'burla', { d: .6, a: .05, pri: 1 }); } }
  siguiente() { const R = this.R; if (R.cola.length) { const a = R.cola.shift(); a.i = this.secI++; this.R.lento = 1; this.lanza(a); a.suelto = 1; this.di('av', { i: a.i, n: a.n0, w: +(a.w * R.wk).toFixed(3), s: a.s, m: a.m, x: a.sp === 'bruma' ? a.ladoX : a.lado }); return; } this.setR('espera'); R.guardia = 'alta'; this.poseGuardia(); this.aR.lureBias = 0; }
  planea() { }
  ia(dt) {
    const R = this.R, A = this.aR, a = R.atk; R.espera = 1e9; R.guardia = 'alta'; if (this.espR > 0) { this.espR -= dt; if (R.estado === 'espera') A.ch.cu.uRim.value.set('#9a5cff').multiplyScalar(1.5 + .5 * Math.sin(this.t * 22)); else this.espR = 0; }
    if (R.estado === 'espera') { this.poseGuardia(); if (this.cub) { this.tapaZ = 'alta'; this.tapaT = this.t + .06; } }
    else if (R.estado === 'aviso') {
      const w = a.w * R.wk, falta = w - R.t; this.fu.avisa(a, Math.min(R.t, w), w, dt); if (!R.sono && falta < .34) { R.sono = 1; this.brilla(a); }
      if (R.t >= w) { if (!a.suelto) { a.esp = 1; if (A.move === R.mv) A.mspeed = .0015; } else if (a.esp && (a.tar = (a.tar || 0) + dt) < .15) { if (a.esp === 1) { a.esp = 2; this.brilla(a); this.ui.pista(a, .1); } } else { this.di('sa', { i: a.i }); if (a.sp === 'vendas') this.vendasR(); else this.golpeaR(); } }
    } else if (R.estado === 'golpea') { if (R.t >= R.hitIn) this.impactoR(); }
    else if (R.estado === 'recupera') { if (R.t >= R.rec) this.siguiente(); }
    else if (R.estado === 'abierto' || R.estado === 'mareado') { if (this.ven) this.ven.t += dt; if (!this.casi) R.abierto -= dt; if (R.estado === 'mareado' && !A.move && R.abierto > .3) A.play(M.mareado); const J = this.J; if (R.abierto <= 0 && J.estado !== 'remate' && !(J.estado === 'ataca' && !J.dado) && !(J.estado === 'especial')) this.cierra(); if (this.casi && this.t - this.casi > 1.2 + this.ida * 4) this.casi = 0; }
    this.yo(dt);
  }
  brilla(a) { const R = this.R, A = this.aR, lo = a.e === 'D', gu = a.guardia; S.tell(lo ? 1 : 0, this.cr.voz); if (a.sp !== 'puno') { const p = a.sp === 'vendas' ? A.chest() : R.sd === 'H' || R.mv?.g || a.sinMano ? A.headC() : A.handPos(R.sd || 'L'); p.z += .12; this.fx.glint(p, gu ? '#8affb0' : a.b >= 1 ? '#ff4a3a' : lo ? '#6fd8ff' : '#ffd070', .55); } A.ch.cu.uRim.value.set(gu ? '#20ff70' : a.b >= 1 ? '#ff2a1a' : lo ? '#1a8cff' : '#ff9a2a').multiplyScalar(1.1); }
  yo(dt) { // lo mío de cada cuadro
    const J = this.J, A = this.aJ, q = this.mio, v = this.ven; if (J.estado === 'guardia') { J.st = Math.max(0, J.st - 20 * dt); if (J.st <= 0) this.agota(); }
    if (q) {
      q.t += dt; if (J.estado === 'carga') { if (A.move === q.mv && A.mt >= q.W - .012) { A.mt = q.W - .012; A.mspeed = .0015; } if (!q.su && q.t > .03 && (!this.held[q.g] || q.t > q.w + .75)) { q.su = 1; this.di('su', { i: q.i }); } if (!q.su && q.t > q.w && !q.br) { q.br = 1; this.fx.glint(A.handPos(J.hd), '#ffe2a0', .30); } if (this.brX !== undefined && this.brX !== null && q.T.sp === 'bruma') this.brumaTic(q); this.avisaEsp(q, dt); }
      if (q.t > q.w + 3.4 + this.ida * 4) { this.quitaMio(1); if (J.estado === 'carga' || J.estado === 'suelta') { this.setJ('libre'); A.stop(); } }
    } else if (J.estado === 'carga' || J.estado === 'suelta') { this.setJ('libre'); A.stop(); }
    if (v && !v.mia) { v.t += dt; if (J.estado === 'golpeado' && J.t > J.dur) this.setJ('expuesto'); if (J.estado === 'expuesto' && !A.move && (v.mar || v.t > .5)) A.play(M.mareado, { speed: .9 }); if (v.t > v.lim) this.libera(); }
    if (this.pend && this.t >= this.bloqF) { this.pend = 0; if (J.hp <= 0) { this.caeJ(); return; } }
    if (J.sinG > 0) { J.sinG -= dt; if (J.estado === 'guardia') { this.setJ('libre'); A.stop(); } } this.rg.sinG = J.sinG > 0 ? 1 : 0; if (J.lento > 0) J.lento -= dt;
    if (J.dot) { const z = J.dot; z.t -= dt; z.a += dt; if (z.a > .25) { z.a -= .25; const x = Math.min(z.d * .25, J.hp - 1); if (x > 0) { J.hp -= x; this.R.dano += x; this.ui.vida(); } const h = A.chest().add(V(rnd(-.14, .14), rnd(-.12, .2), -.14)); if (z.tipo === 'sangra') this.fx.alp.add({ cell: 6, pos: h, v: V(rnd(-.3, .3), rnd(-.2, .3), 0), g: 7, s: rnd(.007, .012), life: .6, c: '#7a1530', al: .9, floor: .02, streak: .4 }); else if (z.tipo === 'quema') this.fx.add.add({ cell: 3, pos: h, v: V(rnd(-.12, .12), rnd(.5, 1.1), 0), s: rnd(.05, .09), s1: .02, a: rnd(0, 6), life: rnd(.3, .6), c: '#ff7a1a', b: 1.2 }); else this.fx.swarm(() => A.chest(), 3, 9, '#1a120a', .8, .42); } if (z.t <= 0) J.dot = null; }
    if (this.sec && (this.sec.t += dt) > 9 + this.ida * 8) { this.finPoder(); if (J.estado === 'especial') this.setJ('libre'); }
    if (this.nop && (this.nopD -= dt) <= 0 && !this.R.cola.length && !['prepara', 'aviso', 'golpea', 'recupera'].includes(this.R.estado)) this.nop = 0;
  }
  vendasR() { const R = this.R, A = this.aR; this.setR('golpea'); R.hitIn = .17; S.whip(); A.play(M[R.atk.s > 0 ? 'latigoD' : 'latigoI'], { speed: 1.4 }); const sd = R.atk.s > 0 ? 'R' : 'L'; this.fx.lash(() => A.handPos(sd), () => this.aJ.chest().add(V(0, 0, -.1)), .55); }
  responde(a, r, o = {}) { const J = this.J; if (this.nop && a.n0 !== undefined && !this.R.cola.length) this.nop = 0; this.di('re', { i: a.i, r, hp: +J.hp.toFixed(2), ...o }); }
  impactoR() {
    const R = this.R, J = this.J, a = R.atk, e = J.estado, lim = J.cansado > 0 ? .28 : .40; let ev = null; if (e === 'esquiva' && J.t > .02 && J.t < lim) ev = J.dir < 0 ? 'L' : 'R'; else if (e === 'agacha' && J.t > .02 && J.t < lim + .06) ev = 'D'; if (J.inv > 0) ev = 'X'; const mas = R.cola.length > 0;
    if (e === 'espejo') { this.devuelve(a); return; } if (a.guardia) { this.soloG(a, e, ev, mas); return; }
    if (ev === 'X') { this.setR('recupera'); R.rec = .2; this.responde(a, 'x'); return; }
    if (ev && a.e.includes(ev)) { this.esquive(a, J.t < (this.cj === CHARS.farol ? .22 : .175), mas); return; }
    if (e === 'guardia' && a.b < 1) {
      if (J.t < .17 && J.par) { this.parada(a, mas); return; }
      if (J.st > 0) { S.block(this.idR, R.sd, a.tipo || TIPO[a.m], this.idJ); this.fx.block(this.pg(), 1); this.aJ.bloquea(a.tipo || TIPO[a.m] || 'jab', a.s || 0, Math.min(1.4, .7 + a.d / 26)); if (!a.sinMano) this.rebote(this.aR, R.mv && (R.mv.both || R.mv.hand === 'h') ? 'C' : R.sd || 'L', .4); else if (a.sp === 'lanza' || a.sp === 'regresa') this.fu.rebotaCal(1); this.trailR = 0; this.cara(this.aJ, 'aprieta', { d: .3, a: .02, pri: 1 }); this.setJ('guardia'); J.t = .3; this.cuentaR('cubre', a); this.registraRecibido(a, this.pg()); this.duele(a.d * a.b * this.cj.def, 1); J.st = Math.max(0, J.st - 5 - a.d * .85); this.cam.shake(.35); this.hitstop(.03); this.furia(.03); this.setR('recupera'); R.rec = mas ? .08 : .24; this.responde(a, 'b'); if (J.st <= 0) this.agota(); return; }
    }
    this.entra(a, e, e === 'guardia', mas);
  }
  entra(a, e, rota, mas) { // me entró
    const J = this.J, R = this.R, q = this.mio, coraza = q && !q.sa && e === 'carga' && this.cj === CHARS.galvano && q.g === 'gancho', caza = e === 'carga' && !coraza; let v = a.v || 0, n = a.k || 0, m = a.mar || 0; this.setR('recupera'); R.rec = .34;
    if (coraza) { this.sufre(a.d * .9 / 1, a.low ? 'cuerpo' : a.tipo || TIPO[a.m] || 'jab', a.s, 1, 4); this.ui.aviso('Ni te frena', 'oro'); this.responde(a, 'g', { d: +this._d.toFixed(2), v: 0, n: 0 }); return; }
    if (caza) { this.quitaMio(1); v = Math.max(v, 1.25); n = Math.max(n, 4); m = 1; } else if (rota) { v = Math.max(v, 1.2); n = Math.max(n, 4); this.ui.aviso('¡Guardia rota!', 'rojo'); this.held.guardia = false; } else if (this.t < J.pr || (q && q.sa)) v = 0; if (mas || a.n0 !== undefined) v = 0;
    const h0 = R.hp, red = a.sp === 'vendas' && v > 0; this.golpeaJ({ ...a, tipo: a.low ? 'cuerpo' : a.tipo }, caza ? 1.3 : rota ? .85 : 1); R.hp = h0; J.dur = a.dur || .40; if (caza) this.ui.aviso('¡Te cazó!', 'rojo'); this.fu.pego(a); R.hp = h0; if (mas) { R.rec = .16; J.dur = .30; }
    if (J.hp <= 0) v = 0; if (v > 0) { this.expon(v, a.i, { mar: m, red: red ? 1 : 0 }); if (red) { this.fx.whipT = this.fx.whipL = v + .5; this.ui.zafa(0); S.crowd(1); } } this.responde(a, caza ? 'c' : rota ? 'r' : 'g', { d: +this._d.toFixed(2), v, n, m });
  }
  esquive(a, perf, mas) {
    const R = this.R, J = this.J, A = this.aJ; this.stats.esquives++; this.cuentaR('esq', a); J.st = Math.min(100, J.st + (this.cj === CHARS.farol ? 26 : 13)); J.usado = 1; J.fat = 0; this.fu.fallo(a);
    if (perf) { this.stats.perfectos++; this.stats.perfE++; this.furia(.36); S.perfect(); this.ui.aviso('Esquive perfecto', 'azul'); this.cara(A, 'burla', { d: 1.1, a: .08 }); if (!mas) this.slow(.34, .26); this.pipe.fx.radial = .5; this.vib(15); if (this.cj === CHARS.umbra) { J.crit = 1; A.ch.cu.uFade.value = .35; } } else this.furia(.10);
    if (mas) { this.setR('recupera'); R.rec = .12; this.responde(a, 'e', { v: 0 }); return; } this.nop = 0; this.cara(this.aR, 'sorpresa', { d: perf ? .60 : .42, a: .04, s: .2, pri: 2 }); this.aR.ch.cu.uRim.value.set(0, 0, 0); const v = perf ? a.o * 1.12 : a.o, n = perf ? a.n + 1 : a.n; this.castigo(v, n, perf, a.i); if (perf) this.aR.hit({ spit: 200, srol: 90 * (a.s || 1) }); else this.aR.mspeed *= .62; this.responde(a, perf ? 'p' : 'e', { v, n });
  }
  parada(a, mas) {
    const R = this.R; S.parry(this.idR, R.sd, a.tipo || TIPO[a.m], this.idJ); this.fx.block(this.pg(), 1); this.fx.glint(this.pj(), '#ffffff', .8); this.ui.aviso('¡Parada!', 'azul'); this.cara(this.aJ, 'burla', { d: 1.1, a: .08 }); this.furia(.34); this.hitstop(.06); this.stats.perfectos++; this.stats.paradas++; this.cuentaR('cubre', a); this.vib(20); this.fx.trailOff(this.aR); this.trailR = 0; this.aJ.desvia(a.s || (R.sd === 'R' ? 1 : -1)); if (a.sp === 'lanza' || a.sp === 'regresa') this.fu.rebotaCal(1);
    if (mas) { this.setR('recupera'); R.rec = .16; this.responde(a, 'b'); return; } this.nop = 0; this.slow(.4, .2); const v = 1.05 + a.o * .2, n = a.n; this.castigo(v, n, 1, a.i); this.cara(this.aR, 'sorpresa', { d: .55, a: .02, s: .2, pri: 2 }); this.aR.play(M[R.sd === 'R' ? 'rechazoD' : 'rechazoI']); this.aR.rebota(.5); this.aR.avienta(0, -.9); this.responde(a, 't', { v, n });
  }
  soloG(a, e, ev, mas) {
    const R = this.R, J = this.J; if (e === 'guardia') { const per = J.t < .24; if (per) S.parry(this.idR, R.sd, a.tipo || TIPO[a.m], this.idJ); else S.block(this.idR, R.sd, a.tipo || TIPO[a.m], this.idJ); this.fx.block(this.pg(), 1); this.aJ.bloquea('jab', 0, 1.25); this.cara(this.aJ, per ? 'burla' : 'aprieta', { d: per ? 1.1 : .4, a: .04, pri: 1 }); this.ui.aviso(per ? '¡Parada!' : '¡Cubierto!', 'azul'); this.hitstop(.05); this.furia(per ? .30 : .12); this.vib(20); this.cuentaR('cubre', a); if (per) { this.stats.perfectos++; this.stats.paradas++; } this.setR('recupera'); R.rec = .25; this.responde(a, 'b'); return; }
    if (ev) this.ui.aviso('Esto se cubre', 'gris'); this.entra(a, e === 'carga' ? 'libre' : e, 0, mas);
  }
  devuelve(a) { // Umbra regresa el golpe
    const J = this.J, R = this.R, d = 19 * this.cj.pw * this.kJ; this.stats.devuelto++; this.setJ('libre'); this.aJ.stop(); S.mask(); S.parry(this.idR, R.sd, a.tipo || TIPO[a.m], this.idJ); this.ui.aviso('¡Devuelto!', 'violeta'); this.furia(.3); const p = this.aR.headC(); p.z += .15; J.lado = 1; this.castigo(1.7, 5, 1, a.i); this.mudo = 1; this.conecta(d, 'upper', p, 1.6, 1); this.mudo = 0; R.hp = Math.max(0, R.hp - d * this.cr.def); this.responde(a, 'm', { v: 1.7, n: 5, d }); this.ui.vida();
  }
  // ------------------------------------------------ técnicas
  tecnica() {
    const id = this.idJ, A = this.aJ, J = this.J; this.stats.tec++; this.ultG = 'tecnica'; this.ui.tecnica(this.cj.tecnica[0]); S.special(id); this.fx.rise(A.chest(), this.cj.color, 14, 0, .07, 2, .4, .7);
    if (id !== 'umbra') { this.tira('tec', { T: TEC[id], auto: 1 }); return; }
    this.setJ('espejo'); A.play(M.espejo); S.mask(); const m = A.ch.meshes; if (m.mascara_llanto) { m.mascara_risa.visible = false; m.mascara_llanto.visible = true; } this.fx.glint(A.headC(), '#c79aff', 1); this.di('te');
    this.en(.95, () => { if (m.mascara_risa) { m.mascara_risa.visible = true; m.mascara_llanto.visible = false; } if (J.estado === 'espejo') { this.setJ('libre'); if (this.fase === 'pelea' && !this.ven && !this.nop) { this.fx.puff(A.chest(), '#2a1450', 12, .5, .7); this.tira('gancho', { k: .70, auto: 1 }); } } });
  }
  suEspejo() { const A = this.aR; this.espR = .95; this.ui.aviso('¡No le pegues!', 'violeta'); S.mask(); A.play(M.espejo); this.setMask(0); this.fx.glint(A.headC().add(V(0, 0, .2)), '#c79aff', 1); this.en(.95, () => { if (this.R.estado === 'espera') this.setMask(1); }); }
  // con el otro abierto la técnica entra segura
  tecnicaVen() { const e = { lobo: 'zarpazo', momia: 'latigo', galvano: 'martillo', farol: 'dentellada', vesperia: 'giro', tizon: 'tizon_lanza' }[this.idJ]; super.tecnica(); this.di('mv', { m: e, s: this.idJ === 'farol' ? -1 : this.J.lado, v: 1, o: 1 }); }
  suTecnicaVen(m) {
    const A = this.aR, id = this.idR, mv = M[m.m] || M[m.m + (m.s < 0 ? 'I' : 'D')], sd = m.s > 0 ? 'R' : 'L'; this.ui.aviso(this.cr.tecnica[0], 'rojo'); S.growl(this.cr.voz, 1, .7); this.R.sd = sd; this.R.mv = mv;
    if (id === 'vesperia') { S.bats(.7); this.fx.bats(A.chest(), this.aJ.chest().add(V(.2, .1, -.3)), 30, .55, .3); A.ch.root.visible = false; this.en(.40, () => { A.ch.root.visible = true; A.play(mv, { speed: 1.35, aim: this.aimJ }); this.fx.trail(A, 'L', '#ff5a72', .10); this.trailR = .45; }); return; }
    if (id === 'tizon') { A.play(mv, { speed: 2.0 }); S.risaC(4, .8); if (A.jin) A.jin.brasa(1.4); this.en(.44, () => this.cabezaVuela(A, this.aJ)); return; }
    A.play(mv, { aim: id === 'momia' || id === 'farol' ? null : this.aimJ }); if (id === 'momia') { S.whip(); this.en(.30, () => this.fx.lash(() => A.handPos(sd), () => this.aJ.chest(), .62)); } else if (id !== 'farol') { for (const d of ['L', 'R']) if (mv.both || d === sd) this.fx.trail(A, d, this.cr.color, .13); this.trailR = .6; }
  }
  // ------------------------------------------------ poderes
  poder() {
    const id = this.idJ, A = this.aJ, J = this.J, fx = this.fx, L = PODER[id]; this.stats.pod++; this.ultG = 'poder'; if (this.ven && this.ven.mia) this.cierra(); this.ui.poder(this.cj.poder[0], this.cj.color); this.cara(A, 'coraje', { d: .42, a: .08, s: .1, pri: 2, sigue: () => this.cara(A, 'grito', { d: .9, a: .10, s: .3, pri: 2 }) }); S.special(id); this.setJ('especial'); J.inv = 99; this.sec = { n: L.length, t: 0 }; this.di('po'); this.plano(1); this.pipe.fx.bars = 1; this.arena.excite = 1.5; S.crowd(1.6, 3);
    A.play(id === 'lobo' ? M.aullido : id === 'vesperia' ? M.rugido : this.mJ('invoca'), { speed: 1.35 }); this.ambienta(id, A, 1); this.en(1.05, () => { if (this.cam.m === 'poder') this.plano(0); });
  }
  ambienta(id, A, yo) { // lo que se adueña del lugar con cada poder
    const fx = this.fx, am = this.amb, pf = this.pipe.fx, c = A.chest(); if (id === 'lobo') { this.en(.34, () => { S.howl(); am.dark = .55; fx.rise(A.chest(), '#9ec2ff', 40, 0, .07, 2.4, .8, 1.4); pf.flash.set('#4a7cff').multiplyScalar(.4); }); } else if (id === 'momia') { S.sand(2.4); am.sand = yo ? .5 : .32; fx.swarm(() => A.chest(), 34, 9, '#1a120a', 2.2, .8); } else if (id === 'galvano') { am.dark = .42; S.zap(.7, .22); for (let i = 0; i < 5; i++) this.en(.3 + i * .09, () => fx.bolt(A.handPos('L'), A.handPos('R'), '#8fcaff', .3, .016, .14)); this.en(.55, () => { S.thunder(); this.arena.rayo(1.2); }); } else if (id === 'farol') { S.dark(); am.dark = .72; this.en(.5, () => fx.glint(A.world('luz3'), '#ffc25a', 1.4)); S.water(1.2); } else if (id === 'vesperia') { A.wingT = 1; am.dark = .40; S.bats(1); fx.bats(c, c.clone().add(V(0, 1.1, 0)), 40, 1.3, .8); pf.flash.set('#ff1030').multiplyScalar(.4); } else if (id === 'tizon') { am.dark = .40; this.en(.30, () => { S.relincho(1.2); if (A.jin) A.jin.brasa(2); fx.rise(A.chest(), '#ff8a2a', 40, 0, .07, 2.4, .8, 1.4); pf.flash.set('#ff7a20').multiplyScalar(.4); if (cuadra.c && this.arena.id === 'tizon') cuadra.c.relincha(); }); } else { S.dark(); am.dark = .66; fx.puff(c, '#1d0f38', 16, .6, .8); }
  }
  finPoder() { const J = this.J; this.sec = null; J.inv = 0; this.amb.dark = this.amb.sand = this.amb.water = 0; this.aJ.wingT = 0; if (this.cam.m === 'poder') this.plano(0); }
  suPoder() { // viene la tanda: a defenderse
    this.yaPelea(); if (this.fase !== 'pelea') return; if (this.sec) { this.choque(); return; } const R = this.R, A = this.aR, id = this.idR; if (this.mio) { this.quitaMio(1); if (['carga', 'suelta'].includes(this.J.estado)) { this.setJ('libre'); this.aJ.stop(); } } if (this.ven) { if (this.ven.mia) this.ven = null; else this.libera(); } this.fu.limpia(); this.corta(); this.fila.length = 0; this.nop = 1; this.nopD = 2; this.setR('prepara'); this.cub = 0; this.ui.especialR(this.cr.poder[0]); this.cara(A, 'coraje', { d: .45, a: .10, s: .1, pri: 1, sigue: () => this.cara(A, 'grito', { d: .9, a: .1, s: .3, pri: 1 }) }); this.arena.excite = 1;
    A.play(id === 'lobo' ? M.aullido : id === 'vesperia' ? M.rugido : this.mR('invoca'), { speed: 1.35 }); this.ambienta(id, A, 0); const L = PODER[id].map((x, i) => ({ ...x, poder: true, n0: i, d: x.d * this.cr.pw * this.kR, w: x.w * this.ritmo, ...(i === PODER[id].length - 1 ? { v: 0 } : {}) })); this.secI = -1000 - (this.nSec = (this.nSec || 0) + 1) * 10; this.seqR = { t: 1.30, f: () => { R.cola = L; this.siguiente(); } };
    this.en(1.35 + L.reduce((s, x) => s + x.w + .4, 0), () => { if (this.sec) return; this.amb.dark = this.amb.sand = this.amb.water = 0; A.wingT = 0; });
  }
  choque() { // los dos soltaron su poder al mismo tiempo: se estrellan y se apagan
    const J = this.J, A = this.aJ, p = V(0, 1.35, (A.base.z + this.aR.base.z) / 2), fx = this.fx; this.quitaMio(); this.finPoder(); this.plano(0); if (['especial', 'carga', 'suelta'].includes(J.estado)) this.setJ('libre'); J.furia = 1.5; J.pr = this.t + 1; this.setR('espera'); this.ui.rotulo('¡Choque!', 'Los dos poderes se apagan'); S.thunder(); S.counter(); fx.anillo(p, '#fff0c8', 2.4, .55, .12, 1.2); for (let i = 0; i < 6; i++) fx.bolt(p, p.clone().add(V(rnd(-1, 1), rnd(-.8, .9), rnd(-.2, .2))), i % 2 ? this.cj.color : this.cr.color, .3, .014, .2); this.pipe.fx.flash.set('#fff0d0').multiplyScalar(.5); this.cam.shake(1.3); A.play(M.dolorCuerpo); A.avienta(.4, 1.2); this.aR.play(M.dolorCuerpo); this.aR.avienta(.4, -1.2);
  }
  turno(m) { if (!this.sec) return; const T = { ...PODER[this.idJ][m.n], m: m.m }, J = this.J; if (this.cam.m === 'poder') this.plano(0); J.lado = m.s || 1; this.arma({ i: m.i, g: 'pod', T, s: m.s, w: Math.max(.2, m.w - this.ida), su: 1, sa: 0, sec: 1, ult: m.n === PODER[this.idJ].length - 1, x: m.x }); J.inv = 99; if (T.sp === 'bruma') this.miBruma(m.x); }
  // ---- cómo se ven mis ataques especiales desde atrás
  preparaEsp(q, w) {
    const A = this.aJ, sp = q.T.sp, fx = this.fx; if (!sp) return; q.zt = 0; if (sp === 'enjambre') { S.sand(w); fx.swarm(() => A.chest(), 26, 9, '#1a120a', w * 1.05, .75); } else if (sp === 'mordida') S.growl('farol', 1, .7); else if (sp === 'salto') S.growl('lobo', .8, .8); else if (sp === 'trueno') S.zap(.7, .10); else if (sp === 'destello') S.brillo(w); else if (sp === 'vuelo') { S.bats(.7); A.wingT = 1.1; } else if (sp === 'puno') { S.whoosh(.7); const p = this.aR.chest(); for (const s of [-1, 1]) if (q.x !== -s) fx.puff(p.clone().add(V(s * .9, .2, .2)), '#1d0f1c', 7, .5, .75); } else if (sp === 'estatua') S.piedra(); else if (sp === 'lanza' || sp === 'regresa') { S.risaC(sp === 'lanza' ? 4 : 6, .6); if (A.jin) A.jin.brasa(.9); } else if (sp === 'cabalgata') { S.relincho(1); if (cuadra.c && this.arena.id === 'tizon') { cuadra.c.enFondo(this.arena.scene); cuadra.c.relincha(); } }
  }
  avisaEsp(q, dt) {
    const A = this.aJ, sp = q.T.sp, fx = this.fx, u = Math.min(1, q.t / q.w); if (!sp) return; if (sp === 'trueno' && Math.random() < dt * 20) for (const d of ['L', 'R']) fx.bolt(A.handPos(d), A.handPos(d).add(V(rnd(-.25, .25), rnd(-.3, .3), .1)), '#8fcaff', .09, .008, .09); else if (sp === 'destello') { const p = A.world('luz3'); fx.add.add({ cell: 0, pos: p.clone(), s: .16 + .7 * u * u, life: .05, c: '#ffd27a', b: .5 + 1.2 * u * u, zo: .1 }); this.arena.light(p, '#ffcf7a', 1 + 6 * u * u); }
    else if (sp === 'cabalgata' && !q.sal && u > .52) { q.sal = 1; S.galope(q.w * .5 + .4, 1); const c = cuadra.c, x = -(q.x || 1) * .46; if (c) { this.arena.scene.add(c.g); const z = this.aR.base.z, tt = q.w * (1 - u) + (q.mv.hit - q.W); c.embiste(V(x * 2.4, 0, 5.5), V(x, 0, -8.5), tt * 1.9, { paso: (k, o) => { const s = k * 1.9, z1 = z + 1.15; if (s < 1) o.set(x * 2.4 + (x - x * 2.4) * Math.min(1, s * 1.4), 0, 5.5 + (z1 - 5.5) * s ** 1.3); else o.set(x, 0, z1 - (s - 1) / .9 * 7.5); c.g.rotation.y = Math.PI; } }); } }
    else if (sp === 'regresa' && !q.vu && A.jin) {
      q.vu = 1; const tt = q.w - q.t + (q.mv.hit - q.W), B = this.aR, j = A.jin, h0 = B.headC(V()), af = j.vu, p0 = af ? A.root.localToWorld(A.rig.cal.vp.clone()) : A.headC(V()), lej = V(h0.x + .55, h0.y + .9, h0.z - 2.6), pA = .34, w0 = tt / (tt + .22); if (!af) S.whoosh(1.4); A.rig.cal.v = 1;
      j.vuela(k => { const g = k / w0; if (g < pA) { const e = g / pA; return p0.clone().lerp(lej, e).add(V(0, Math.sin(e * Math.PI) * .45, 0)); } const h = B.headC(V()), m = A.handPos('L', V()); if (g < 1) { const r = (g - pA) / (1 - pA), e = r ** 2.6; return V(h.x + .55 * Math.cos(r * 5) * (1 - e), h.y + .9 * (1 - e) + .2 * Math.sin(r * 9) * (1 - r), h.z - 2.6 * (1 - e)); } const f = Math.min(1, (k - w0) / (1 - w0)); return V(h.x + (m.x - h.x) * f, h.y + (m.y + .10 - h.y) * f, h.z + (m.z - h.z) * f); }, tt + .22, { gira: 2.8, fin: () => S.punch(.4) });
    }
  }
  sueltaEsp(q) {
    const A = this.aJ, sp = q.T.sp, fx = this.fx, h = this.J.hitT; if (!sp) { if (q.T.m === 'rMazo' && this.idJ === 'galvano') this.en(h, () => { S.zap(.35); for (let i = 0; i < 4; i++) { const p = this.aimHead().clone(); fx.bolt(p, p.clone().add(V(rnd(-.6, .6), rnd(-.7, .3), rnd(-.2, .3)))); } }); return; }
    if (sp === 'vendas') { const sd = q.s > 0 ? 'R' : 'L'; S.whip(); fx.lash(() => A.handPos(sd), () => this.aR.chest(), .55); } else if (sp === 'salto') { S.grunt('lobo', 1.4); for (const d of ['L', 'R']) fx.trail(A, d, '#ff6a4a', .05, A.garras(d)); this.trailJ = h + .2; } else if (sp === 'enjambre') { S.enjambre(); const to = () => this.aR.chest(); for (let i = 0; i < 34 * (.5 + .5 * fx.lowq); i++) { const a = A.chest().add(V(rnd(-.5, .5), rnd(-.3, .5), -.3)), ph = rnd(0, 6); fx.alp.add({ cell: 9, pos: a.clone(), s: rnd(.06, .11), life: h + .45, wait: rnd(0, .1), c: '#1a120a', al: 1, pow: 9, fn: (o, k) => { const e = to(); o.pos.copy(a).lerp(e, Math.min(1, k * (h + .45) / h) ** 2); o.pos.x += Math.sin(o.t * 9 + ph) * .1; o.a = Math.sin(o.t * 22 + ph) * .6; } }); } }
    else if (sp === 'trueno') this.en(h, () => { const p = this.aR.chest(); S.thunder(); this.arena.rayo(1.2); this.cam.shake(.8); fx.anillo(V(0, this.vista.cy + .02, A.base.z - .4), '#5fb4ff', 2.6, .46, .08, .6); }); else if (sp === 'destello') this.en(h, () => { const p = A.world('luz3'); fx.glint(p, '#fff2c8', 2.2); this.pipe.fx.flash.set('#fff0c4').multiplyScalar(.35); this.arena.light(p, '#fff0c4', 10); S.flash(); }); else if (sp === 'lanza' && A.jin) { S.whoosh(1.9); const a0 = A.headC(V()), B = this.aR; this.en(.07, () => A.jin.vuela(k => { const z = B.headC(V()), w = k * 1.9; if (w < 1) return V(a0.x + (z.x - a0.x) * w, a0.y + (z.y - a0.y) * w + Math.sin(w * Math.PI) * .16, a0.z + (z.z + .12 - a0.z) * w); const e = (w - 1) / .9; return V(z.x + .15 * e, z.y + .35 * e, z.z + .12 - 2.7 * e); }, Math.max(.12, h - .07) * 1.9, { gira: 2.4, fin: () => A.jin.vuelve(.55) })); }
    else if (sp === 'cabalgata') this.en(h, () => { this.cam.shake(1); S.suelo(); this.fx.puff(V(-(q.x || 1) * .46, .08, this.aR.base.z + .3), '#3a2c22', 10, .6, .5, .8); }); else if (sp === 'mordida') this.en(h, () => S.mordida()); else if (sp === 'vuelo') S.growl('vesperia', .9, .4);
  }
  finEsp(q, r) { this.aJ.ch.root.visible = true; if (q.T.sp === 'vuelo' || q.T.sp === 'bruma') this.aJ.wingT = 0; if (q.T.sp === 'bruma') { const A = this.aJ, x0 = A.off.x; this.fx.job(.35, u => { if (A.off.x || x0) A.off.x = x0 * (1 - u); }); } this.brX = null; }
  // me deshago en murciélagos y salgo de un lado
  miBruma(x) { this.brX = -x; const A = this.aJ, c = A.chest(), q = this.mio; if (!q) return; q.b0 = q.t; if (this.idJ === 'vesperia') { S.bats(.6); this.fx.bats(c, c.clone().add(V(-x * .55, 0, -.1)), 26, q.w * .5, .35); } else { S.whoosh(1.4); this.fx.puff(c, '#1d0f38', 14, .6, .8); } }
  brumaTic(q) { const A = this.aJ, u = q.t / q.w, v = u < .08 || u > .48; if (A.ch.root.visible !== v) A.ch.root.visible = v; if (u > .44) A.off.x = (this.brX || 0) * .50; }
  // ------------------------------------------------ caídas: el que cae cuenta y se levanta; el otro mira
  caeR(si) { if (si) { super.caeR(); this.R.subeEn = 99; return; } this.casi = this.casi || this.t; }
  cayo(m) { this.casi = 0; if (this.fase === 'cuentaR' || this.fase === 'fin') return; if (this.mio) this.quitaMio(); this.ven = null; if (this.sec) this.finPoder(); this.nop = 0; const J = this.J; if (['expuesto', 'carga', 'suelta', 'especial'].includes(J.estado)) { this.posJ(); this.aJ.stop(); } if (this.fase !== 'pelea') this.fase = 'pelea'; this.R.caidas = m.c - 1; this.R.hp = 0; this.ui.vida(); this.caeR(1); this.posJ(); if (m.r) this.en(1.5, () => { this.ui.aviso('Dos veces muerto', 'rojo'); this.fx.rise(this.aR.chest(), '#ffcf6a', 40, 0, .08, 2.4, .5, 1.2); }); }
  caeJ() {
    if (this.fase !== 'pelea') return; const J = this.J, rev = J.rev, ult = J.caidas >= 2 && !rev; this.pend = 0; if (this.mio) this.quitaMio(); this.ven = null; if (this.sec) this.finPoder(); this.nop = 0; this.posJ(); J.dot = null; J.sinG = J.lento = 0; this.aJ.off.x = 0; this.ui.zafa(-1); this.rg.unaJ = ult ? 1 : 0; super.caeJ(); this.furia(.4); if (!ult && !rev) this.mashNeed = [10, 20][Math.min(1, J.caidas - 1)]; this.di('ci', { c: J.caidas, r: rev ? 1 : 0 });
  }
  cuenta(dt) {
    this.ct += dt; if (this.fase !== 'cuentaJ') return; const paso = .82, ini = 1.55; if (this.mashNeed === 999) return; if (this.ct > ini + this.cn * paso) { this.cn++; if (this.cn <= 10) { S.count(this.cn); this.ui.cuenta(this.cn, 'J'); this.di('cn', { c: this.cn }); if (this.cn === 10) this.final(false, 'nocaut'); } }
  }
  subeJ(f) { const J = this.J; if (this.fase !== 'cuentaJ') return; this.fase = 'sube'; J.hp = J.max * f; J.st = 100; this.ui.vida(); this.ui.levanta(-1); this.ui.cuenta(-1); this.caida.levanta(1.36); this.cam.modo('pelea'); S.crowd(1.4); this.di('lv', { hp: +J.hp.toFixed(2) }); this.en(1.7, () => this.sigue()); }
  seLevanta(m) { const R = this.R; if (this.fase !== 'cuentaR') return; this.fase = 'subeR'; R.hp = m.hp; this.setR('sube'); this.ui.vida(); this.cara(this.aR, 'aprieta', { d: 1.1, a: .2, s: .2, pri: 2, sigue: () => this.cara(this.aR, 'grito', { d: .8, a: .08, s: .4, pri: 2 }) }); this.caida.levanta(Math.max(.68, 1.36 - this.ida)); this.cam.modo('pelea'); this.en(Math.max(.4, 1.7 - this.ida), () => this.sigue()); }
  yaPelea() { if (this.fase === 'previo') this.suena(); else if (this.fase === 'sube' || this.fase === 'subeR') this.sigue(); } // el otro ya empezó: aquí también
  empieza() { this.fase = 'previo'; this.ui.reloj(this.reloj); this.cam.modo('pelea'); this.ui.asalto(1); S.locutor(1, .92); this.poseGuardia(); this.en(.95, () => { if (this.fase === 'previo') this.suena(); }); }
  suena() { S.bell(1); S.locutor('pelea'); this.fase = 'pelea'; this.setR('espera'); this.poseGuardia(); S.crowd(1, 1.6); }
  sigue() { if (this.fase !== 'sube' && this.fase !== 'subeR') return; this.fase = 'pelea'; this.setJ('libre'); this.setR('espera'); this.R.guardia = 'alta'; this.poseGuardia(); this.J.fat = 0; this.J.pr = this.t + 1; this.cam.modo('pelea'); this.arena.excite = 1; }
  final(gana, por) { if (this.fase === 'fin') return; if (!gana && por === 'nocaut') this.di('ko'); this.mio = null; this.ven = null; this.nop = 0; if (this.sec) this.finPoder(); this.posJ(); this.J.inv = 0; this.aJ.ch.root.visible = this.aR.ch.root.visible = true; super.final(gana, por); }
  finAsalto() { // se acabó el tiempo: solo un lado decide, y espera a que termine lo que esté pasando
    const J = this.J, R = this.R; if (!this.manda || this.ven || this.mio || this.sec || this.nop || ['aviso', 'golpea', 'prepara'].includes(R.estado) || J.estado === 'remate') return; const a = J.hp / J.max - J.caidas, b = R.hp / R.max - R.caidas;
    if (Math.abs(a - b) < .012) { this.reloj = 10; this.di('ex', { t: 10 }); this.ui.rotulo && this.ui.rotulo('Empate', 'Veinte segundos más'); return; } this.di('fn', { g: a > b ? 0 : 1 }); this.final(a > b, 'decision');
  }
  limpiaAmb() { super.limpiaAmb(); if (this.J && this.J.dot !== undefined) this.J.dot = null; }
}
