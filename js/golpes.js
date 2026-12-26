// Golpes propios de cada monstruo: cada boton conserva su papel (jab rapido, gancho de lado, cuerpo abajo, upper fuerte),
// pero cada quien lo tira a su manera. Con la misma mecanica se arma el ataque del rival: aviso lento y exagerado (av) y golpe.
import * as THREE from 'three';
import { M, both, def } from './moves.js';
import { mirrorMove } from './actor.js';
import { S } from './audio.js';
import { K } from './rig.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a);
const DE = { jab: 'rDirecto', gancho: 'rGancho', cuerpo: 'rCuerpo', upper: 'rUpper' };
const BASE = { lx: .27, ly: 1.40, lz: .46, rx: -.29, ry: 1.36, rz: .38, le: 30, re: 30, lr: 50, rr: 50, lfx: .20, lfz: .24, rfx: -.24, rfz: -.20 };
const mez = (p, k) => { const o = {}; for (const n in p) { const b = BASE[n] || 0; o[n] = b + (p[n] - b) * k; } return o; };
export function par(id, t, m, solo = null) {
  m.golpe = t;
  if (!solo) both(id + '_' + t, m); const ks = m.keys, n0 = m.n0 || 0, t0 = ks[n0][0], W = .62, hd = Math.max(.13, Math.min(.17, (m.hit - t0) * 1.25)), kf = hd / (m.hit - t0), g = m.hit;
  const kr = [[.42, mez(m.av, .84), 'io'], [W, m.av, 'out']]; for (const [t1, p, e] of ks.slice(n0 + 1)) kr.push([t1 <= g ? W + (t1 - t0) * kf : W + hd + (t1 - g) * 1.8, p, e]);
  const r = { golpe: t, rostro: m.rostro, ascenso: m.ascenso, hand: m.hand, both: m.both, recto: m.recto, lejos: m.lejos, cruz: m.cruz, junto: m.junto, rev: m.rev, g: m.g, trail: 1, wind: W, hit: W + hd, aim: [W, W + hd + .10], keys: kr }; if (solo) solo(id + '_' + DE[t], r); else both(id + '_' + DE[t], r);
}
// golpe que no es parejo: el de la izquierda es uno y el de la derecha otro (los dos se escriben como si fueran de la izquierda)
function dispar(id, t, mi, md) { const I = (n, m) => def(n + 'I', { ...m, side: -1 }), R = (n, m) => { const q = mirrorMove(m); q.side = 1; def(n + 'D', q); }; for (const [m, f] of [[mi, I], [md, R]]) { par(id, t, m, f); f(id + '_' + t, m); } }

// La cara se adelanta al puño para que los resortes de los gestos alcancen
// el máximo al contacto, incluso si se alarga el aviso del rival.
function esfuerzo(m, t) {
  const jab = m.golpe === 'jab', falta = m.hit - t;
  const carga = Math.min(m.hit, jab ? .16 : .32), regreso = jab ? .09 : .19;
  const sube = THREE.MathUtils.smoothstep(carga - falta, 0, carga * .64);
  return sube * (1 - THREE.MathUtils.smoothstep(-falta, 0, regreso)) * (jab ? .76 : 1);
}
function grunido(t, g, I) {
  const k = esfuerzo(this, t), lado = this.both ? 0 : this.hand === 'l' ? 1 : -1;
  // El labio sube antes por el lado que ataca. Se recoge la lengua.
  g[I.grL] += (1.04 + .28 * lado - g[I.grL]) * k;
  g[I.grR] += (1.04 - .28 * lado - g[I.grR]) * k;
  g[I.fr] += (1.13 - g[I.fr]) * k;
  g[I.ti] += (1.04 - g[I.ti]) * k;
  g[I.ja] += (.38 - g[I.ja]) * k;
  g[I.le] *= 1 - k;
  g[I.or] += (.87 - g[I.or]) * k;
  g[I.pe] += (1 - g[I.pe]) * k;
  g[I.lu] += (1.85 - g[I.lu]) * k;
}
function sentencia(t, g, I) {
  const k = esfuerzo(this, t), suelta = THREE.MathUtils.smoothstep(t - this.hit, -.078, .012);
  // Primero aprieta los dientes. Al soltar el mazo, cae la mandíbula con
  // un ligero desplazamiento hacia el lado libre de la máscara.
  g[I.ja] += (-.54 + 1.13 * suelta - g[I.ja]) * k;
  g[I.jx] += (.57 * suelta - g[I.jx]) * k;
  g[I.ciL] += (-1.08 - g[I.ciL]) * k;
  g[I.ciR] += (-.78 - g[I.ciR]) * k;
  g[I.fr] += (1.15 - g[I.fr]) * k;
  g[I.grL] += (1.1 - g[I.grL]) * k;
  g[I.grR] += (.68 - g[I.grR]) * k;
  g[I.ti] += (1.1 - g[I.ti]) * k;
  g[I.lu] += (2.55 - g[I.lu]) * k;
}

// ------------------------------------------------ Vukan: agachado, salvaje, a garrazos
// El jab vuelve por la misma línea. El otro guante se queda protegiendo la mandíbula.
par('lobo', 'jab', { rostro: grunido, hand: 'l', recto: 1, hit: .115, aim: [.036, .155], trail: 1, keys: [
  [.038, { lx: .31, ly: 1.51, lz: .29, le: 38, lr: 48, syaw: 13, pyaw: 6, spit: 15, pz: -.025, jaw: 6, py: -.24, hrol: -4 }, 'out'],
  [.082, { lx: .23, ly: 1.56, lz: .51, le: 41, lr: 61, syaw: 2, pyaw: -11, spit: 14, py: -.19, pz: .07, rfp: 11, lfz: .33, jaw: 15, rx: -.18, ry: 1.48, rz: .35 }, 'in'],
  [.115, { lx: .06, ly: 1.64, lz: .98, le: 45, lr: 86, syaw: -24, pyaw: -14, spit: 15, pz: .17, lfz: .38, srol: -4, jaw: 22, hpit: -4, rx: -.19, ry: 1.48, rz: .36, shrug: 7, hrol: 3, rfp: 14 }, 'in'],
  [.152, { lx: .05, ly: 1.59, lz: .89, le: 44, lr: 80, syaw: -28, pyaw: -16, spit: 18, pz: .19, lfz: .37, srol: -3, jaw: 15, rx: -.20, ry: 1.46, rz: .36, rfp: 13, hrol: 5, shrug: 3 }, 'out'],
  [.219, { lx: .17, ly: 1.55, lz: .42, le: 34, lr: 56, syaw: -2, pyaw: -5, spit: 13, pz: .04, lfz: .31, jaw: 10, hpit: 4, ear: 9 }, 'out'], [.30, {}, 'io']],
  av: { lx: .32, ly: 1.74, lz: .16, le: 54, lr: 32, syaw: 28, pyaw: 11, spit: 4, srol: 8, pz: -.12, jaw: 26, ear: 20, rx: -.16, ry: 1.44, rz: .49, py: -.25, hrol: -7 } });
// Primero giran los pies y la cadera, luego viajan el codo y los nudillos en un arco corto.
par('lobo', 'gancho', { rostro: grunido, hand: 'l', hit: .20, aim: [.123, .255], trail: 1, keys: [
  [.09, { lx: .57, ly: 1.36, lz: .14, le: 67, lr: 28, syaw: 37, pyaw: 19, py: -.28, spit: 23, srol: 15, pz: -.072, jaw: 10, hyaw: -8, rx: -.19, ry: 1.40, rz: .37, px: .09, hpit: -10 }, 'out'],
  [.142, { lx: .65, ly: 1.55, lz: .35, le: 87, lr: 52, syaw: 21, pyaw: -16, py: -.18, spit: 19, pz: .045, lfz: .35, rfp: 21, jaw: 26, rx: -.19, ry: 1.44, rz: .38, px: .027, lfr: -8, hpit: -6, hrol: -7 }, 'in'],
  [.20, { lx: .08, ly: 1.62, lz: .84, le: 94, lr: 72, syaw: -34, pyaw: -29, spit: 14, pz: .27, lfz: .42, rfp: 30, srol: -6, jaw: 32, rx: -.21, ry: 1.46, rz: .35, lfr: -10, shrug: 9, hyaw: 6, hrol: 5 }, 'lin'],
  [.238, { lx: -.13, ly: 1.59, lz: .78, le: 97, lr: 83, syaw: -50, pyaw: -38, spit: 18, pz: .29, lfz: .43, rfp: 32, srol: -11, hrol: 7, hyaw: 8, shrug: 5, jaw: 31, py: -.13, rx: -.22, ry: 1.48, rz: .34 }, 'out'],
  [.278, { lx: -.37, ly: 1.52, lz: .56, le: 84, lr: 78, syaw: -55, pyaw: -37, spit: 18, pz: .22, lfz: .42, rfp: 20, srol: -14, hyaw: 8, jaw: 23, py: -.10, rx: -.22, ry: 1.51, rz: .33, hrol: 9, px: -.06 }, 'out'],
  [.36, { lx: -.042, ly: 1.41, lz: .36, le: 59, lr: 62, syaw: -25, pyaw: -11, spit: 13, pz: .09, lfz: .34, jaw: 12, hrol: 4, py: -.23, ear: 15 }, 'io'], [.47, {}, 'io']],
  av: { lx: .78, ly: 1.53, lz: .02, le: 82, lr: 22, syaw: 48, pyaw: 22, py: -.33, spit: 22, srol: 16, pz: -.12, jaw: 30, ear: 24, hyaw: -8, rx: -.20, ry: 1.37, rz: .42, px: .08, hpit: -12 } });
par('lobo', 'cuerpo', { rostro: grunido, hand: 'l', hit: .155, aim: [.074, .218], trail: 1, keys: [
  [.075, { lx: .41, ly: .91, lz: .13, le: 23, lr: 6, syaw: 24, pyaw: 10, py: -.39, spit: 29, srol: 19, hpit: -14, jaw: 8, lfx: .29, rx: -.19, ry: 1.17, rz: .42, px: .088, pz: -.061 }, 'out'],
  [.121, { lx: .34, ly: .92, lz: .44, le: 20, lr: 14, syaw: 8, pyaw: -11, py: -.38, px: .032, pz: .09, spit: 31, srol: 12, hpit: -16, lfz: .39, rfp: 16, jaw: 15, rx: -.19, ry: 1.22, rz: .42 }, 'in'],
  [.155, { lx: .10, ly: 1.06, lz: .92, le: 26, lr: 32, syaw: -27, pyaw: -22, py: -.32, spit: 26, pz: .25, hpit: -14, lfz: .46, srol: 6, jaw: 22, rx: -.23, ry: 1.19, rz: .40, lfr: -9, rfp: 23, shrug: 5, hrol: -6 }, 'in'],
  [.21, { lx: -.07, ly: 1.14, lz: .77, le: 28, lr: 34, syaw: -40, pyaw: -32, py: -.29, spit: 28, pz: .264, hpit: -10, lfz: .46, jaw: 17, rx: -.23, ry: 1.21, rz: .38, rfp: 20, px: -.065, srol: -2 }, 'out'],
  [.287, { lx: .20, ly: 1.14, lz: .33, le: 24, lr: 28, syaw: -12, pyaw: -8, py: -.25, spit: 17, pz: .07, hpit: -10, jaw: 9, ear: 15 }, 'io'], [.37, {}, 'io']],
  av: { lx: .51, ly: .74, lz: .05, le: 28, lr: -12, syaw: 36, pyaw: 14, py: -.46, spit: 38, srol: 20, hpit: -18, pz: -.08, jaw: 28, ear: 24, lfx: .32, px: .1 } });
// Flexión, impulso de la pierna trasera y salida por debajo de la barbilla.
par('lobo', 'upper', { rostro: grunido, hand: 'l', hit: .30, aim: [.205, .365], trail: 1, keys: [
  [.16, { lx: .36, ly: .73, lz: .12, le: 22, lr: -18, rx: -.23, ry: 1.02, rz: .44, syaw: 35, pyaw: 11, py: -.51, spit: 32, srol: 12, pz: -.09, hpit: -17, jaw: 10, ear: 15, px: -.044, hrol: -9 }, 'out'],
  [.225, { lx: .28, ly: .84, lz: .36, le: 20, lr: -40, rx: -.22, ry: 1.18, rz: .37, syaw: 21, pyaw: -17, py: -.37, spit: 23, pz: .055, lfz: .34, rfp: 25, jaw: 26, px: -.12, hpit: -13, srol: 11 }, 'in'],
  [.30, { lx: .08, ly: 1.62, lz: .83, le: 17, lr: -66, rx: -.22, ry: 1.43, rz: .32, syaw: -30, pyaw: -24, py: -.01, spit: 1, pz: .23, x3: .075, lfz: .36, lfp: 6, rfp: 36, jaw: 36, px: -.20, hpit: -10, shrug: 11, srol: -6, hrol: 6 }, 'lin'],
  [.348, { lx: .01, ly: 1.95, lz: .72, le: 17, lr: -75, rx: -.23, ry: 1.49, rz: .30, syaw: -43, pyaw: -32, spit: -7, hpit: -16, pz: .26, x3: .115, py: .04, lfz: .34, lfp: 10, rfp: 45, srol: -10, shrug: 8, jaw: 35, px: -.21 }, 'out'],
  [.398, { lx: -.15, ly: 2.15, lz: .48, le: 18, lr: -78, rx: -.24, ry: 1.48, rz: .23, syaw: -49, pyaw: -34, py: .03, spit: -12, hpit: -17, pz: .22, x3: .13, lfz: .30, lfp: 19, rfp: 40, jaw: 32, px: -.18, srol: -11, hrol: 8 }, 'out'],
  [.535, { lx: .14, ly: 1.53, lz: .38, le: 27, lr: -12, py: -.255, pz: .09, syaw: -15, pyaw: -12, spit: 19, hpit: -7, lfz: .30, jaw: 14, px: -.07, rfp: 15, ear: 18, hrol: -5 }, 'io'], [.70, {}, 'io']],
  av: { lx: .46, ly: .56, lz: -.04, le: 24, lr: -20, rx: -.27, ry: .97, rz: .34, syaw: 38, pyaw: 14, py: -.58, spit: 38, srol: 14, pz: -.10, hpit: -25, jaw: 28, ear: 32, hrol: -9 } });
def('lobo_cruz', { rostro: grunido, hand: 'l', both: 1, cruz: 1, hit: .20, aim: [.12, .27], trail: 1, side: 0, keys: [
  [.12, { lx: .70, ly: 2.02, lz: .0, rx: -.70, ry: 2.02, rz: .0, le: 74, re: 74, lr: 10, rr: 10, pyaw: 0, syaw: 0, spit: -14, py: -.12, pz: -.06, hpit: 4, jaw: 36, ear: 30 }, 'out'],
  [.20, { lx: -.05, ly: 1.60, lz: .92, rx: .05, ry: 1.60, rz: .92, le: 60, re: 60, pyaw: 0, syaw: 0, spit: 22, pz: .30, lfz: .46, jaw: 40, hpit: -6 }, 'in'],
  [.30, { lx: -.56, ly: 1.02, lz: .50, rx: .56, ry: 1.02, rz: .50, le: 50, re: 50, pyaw: 0, syaw: 0, spit: 44, py: -.28, pz: .32, lfz: .46, hpit: -14, jaw: 34 }, 'out'], [.62, {}, 'io']] });
both('lobo_luna', { rostro: grunido, hand: 'l', ascenso: 1, hit: .34, aim: [.23, .42], trail: 1, keys: [
  [.19, { lx: .40, ly: .48, lz: -.20, rx: -.42, ry: .60, rz: -.06, le: 30, re: 30, syaw: 40, pyaw: 14, py: -.62, spit: 48, srol: 14, pz: -.06, hpit: -30, jaw: 20, ear: 34 }, 'out'],
  [.28, { lx: .20, ly: 1.16, lz: .66, le: 20, lr: -50, rx: -.44, ry: .96, rz: -.10, syaw: -4, pyaw: -14, py: -.08, spit: 6, pz: .16, x3: .20, rfp: 40, jaw: 34, px: -.22 }, 'in'],
  [.34, { lx: .03, ly: 1.74, lz: .82, le: 12, lr: -75, rx: -.50, ry: 1.0, rz: -.26, syaw: -38, pyaw: -30, py: .04, spit: -10, pz: .24, x3: .32, lfy: .22, lfz: .14, lfp: 36, rfy: .10, rfp: 50, jaw: 42, px: -.26 }, 'lin'],
  [.50, { lx: -.22, ly: 2.19, lz: .35, le: 14, lr: -90, rx: -.56, ry: .96, rz: -.30, syaw: -64, pyaw: -40, py: .06, spit: -26, hpit: -38, pz: .22, x3: .47, lfy: .30, lfz: .06, lfp: 44, rfy: .18, rfp: 54, jaw: 44, ear: 34, px: -.28 }, 'out'],
  [.72, { py: -.35, spit: 32, x3: 0, hpit: -14, jaw: 16, lx: .34, ly: .80, lz: .40, rx: -.34, ry: .80, rz: .36 }, 'in'], [.92, {}, 'io']] });
both('muerde', { hand: 'h', hit: .17, aim: [.08, .27], keys: [
  [.09, { spit: 26, py: -.24, pz: -.12, hpit: -12, jaw: 48, ear: 30, lx: .46, ly: 1.34, lz: .20, rx: -.46, ry: 1.34, rz: .20, le: 50, re: 50 }, 'out'],
  [.17, { spit: 38, py: -.10, pz: .26, ppit: 10, hpit: -14, jaw: 50, lx: .40, ly: 1.50, lz: .66, rx: -.40, ry: 1.50, rz: .66, le: 60, re: 60, lfz: .56 }, 'in'],
  [.21, { spit: 38, py: -.10, pz: .28, ppit: 10, hpit: -10, jaw: 2, lx: .36, ly: 1.50, lz: .66, rx: -.36, ry: 1.50, rz: .66, le: 60, re: 60, lfz: .56 }, 'snap'],
  [.34, { spit: 34, py: -.12, pz: .20, ppit: 8, hpit: -4, hyaw: 30, hrol: 20, jaw: 4, lx: .36, ly: 1.48, lz: .60, rx: -.36, ry: 1.48, rz: .60, le: 60, re: 60, lfz: .52 }, 'io'], [.60, {}, 'io']] });

// ------------------------------------------------ Neferkal: rigido, pesado, vendas que llegan lejos
// Saludo del faraón. El primer tiempo admite el derribo desde cualquiera
// de las dos guardias. El puño que sube rodea el nemes por fuera.
const plantado = { lfx: .21, lfz: .16, lfr: 9, rfx: -.23, rfz: -.14, rfr: -16, ppit: 2, pyaw: -6, hrol: 0, jaw: 1 };
const sello = { ...plantado, rx: -.095, ry: 1.40, rz: .32, re: 32, rr: 102 };
def('momia_victoria', {
  hold: 1, still: 1, corona: 1,
  keys: [
    [.42, { ...plantado, py: -.105, syaw: 8, spit: 8, hpit: 16, shrug: 2,
      lx: .36, ly: 1.15, lz: .34, le: 29, lr: 30, rx: -.35, ry: 1.16, rz: .32, re: 28, rr: 32 }, 'io'],
    [.86, { ...sello, py: -.065, syaw: 12, spit: 4, hpit: 6, shrug: 5,
      lx: .54, ly: 1.45, lz: .38, le: 45, lr: 57, jaw: 6 }, 'io'],
    [1.36, { ...sello, py: -.022, syaw: 5, spit: -2, hpit: -10, hyaw: 8, shrug: 9,
      lx: .39, ly: 2.07, lz: .18, le: 35, lr: 10, jaw: 12 }, 'io'],
    [1.92, { ...sello, py: -.03, syaw: 5, spit: -2, hpit: -8, hyaw: 6, shrug: 7,
      lx: .38, ly: 2.05, lz: .17, le: 36, lr: 12, jaw: 5 }, 'io'],
    [2.57, { ...sello, py: -.055, syaw: 9, spit: 1, hpit: 8, hyaw: -8, shrug: 4,
      lx: .43, ly: 1.90, lz: .29, le: 44, lr: 24 }, 'io'],
    [3.15, { ...sello, py: -.047, syaw: 9, spit: 0, hpit: 3, hyaw: -11, shrug: 5,
      lx: .42, ly: 1.94, lz: .26, le: 43, lr: 20 }, 'io']
  ],
  rostro(t, g, I, p, K) {
    const alza = THREE.MathUtils.smoothstep(t, .55, 1.32) * (1 - THREE.MathUtils.smoothstep(t, 1.9, 2.57));
    g.fill(0);
    g[I.ciL] = g[I.ciR] = -.83;
    g[I.ja] = -.35 + .92 * alza;
    g[I.lu] = 1.14 + .62 * alza;
    const aire = .7 * Math.sin(t * 2.1);
    p[K.shrug] += aire;
    p[K.ly] += .009 * aire;
    p[K.ry] += .007 * aire;
  }
});
// La venda anuncia el golpe con la mano alta. Conserva algo de alcance al soltarla.
par('momia', 'jab', { rostro: sentencia, hand: 'l', hit: .17, lejos: .25, aim: [.08, .245], keys: [
  [.085, { lx: .40, ly: 1.82, lz: .14, le: 49, lr: 12, syaw: 27, pyaw: 13, spit: -4, pz: -.098, hpit: 4, py: -.105, hrol: 13, shrug: 6, jaw: 0 }, 'out'],
  [.139, { lx: .26, ly: 1.73, lz: .57, le: 38, lr: 34, syaw: 9, pyaw: -11, spit: 4, pz: .03, lfz: .29, jaw: 12, lfr: -4, py: -.096, hrol: 9, rfp: 9, hpit: 2 }, 'in'],
  [.17, { lx: .06, ly: 1.58, lz: .98, le: 31, lr: 62, syaw: -26, pyaw: -16, spit: 15, pz: .13, lfz: .35, jaw: 20, rx: -.19, ry: 1.40, rz: .46, shrug: 8, hrol: -3, rfp: 12 }, 'lin'],
  [.244, { lx: .08, ly: 1.40, lz: .90, le: 30, lr: 60, syaw: -32, pyaw: -22, spit: 17, pz: .16, lfz: .36, jaw: 13, hrol: -6, hpit: 1, shrug: -3, rfp: 12, ry: 1.36, rz: .46 }, 'out'],
  [.332, { lx: .15, ly: 1.32, lz: .46, le: 29, lr: 50, syaw: -15, pyaw: -11, spit: 8, pz: .04, hrol: 1, py: -.13, jaw: 5 }, 'io'], [.44, {}, 'io']],
  av: { lx: .49, ly: 1.88, lz: .04, le: 59, lr: 4, syaw: 33, pyaw: 12, spit: -6, pz: -.12, hpit: 6, jaw: 4, rx: -.15, ry: 1.40, rz: .51, hrol: 14, py: -.12 } });
par('momia', 'gancho', { rostro: sentencia, hand: 'l', hit: .26, aim: [.18, .32], trail: 1, keys: [
  [.15, { lx: .70, ly: 1.52, lz: .02, le: 57, lr: 12, syaw: 45, pyaw: 24, spit: 2, srol: 12, pz: -.12, hyaw: -6, rx: -.14, ry: 1.36, rz: .46, py: -.20, hrol: 11, px: .095, jaw: 0 }, 'out'],
  [.21, { lx: .79, ly: 1.61, lz: .40, le: 73, lr: 41, syaw: 20, pyaw: -13, spit: 8, pz: .066, lfz: .34, rfp: 16, py: -.155, lfr: -11, jaw: 3, hrol: 7, px: .06, ry: 1.43, rx: -.16, rz: .45 }, 'in'],
  [.26, { lx: .06, ly: 1.58, lz: .88, le: 87, lr: 71, syaw: -39, pyaw: -29, spit: 12, pz: .25, lfz: .42, rfp: 24, srol: -6, jaw: 25, rx: -.18, ry: 1.39, rz: .43, shrug: 7, hrol: -4 }, 'lin'],
  [.302, { lx: -.16, ly: 1.53, lz: .81, le: 91, lr: 80, syaw: -53, pyaw: -39, spit: 16, pz: .27, lfz: .44, rfp: 25, srol: -9, hrol: -8, hyaw: 7, py: -.13, px: -.042, jaw: 29, rx: -.18, ry: 1.43, rz: .42 }, 'out'],
  [.37, { lx: -.49, ly: 1.34, lz: .52, le: 76, lr: 72, syaw: -61, pyaw: -38, spit: 17, pz: .24, lfz: .42, rfp: 17, hyaw: 9, jaw: 21, py: -.185, hrol: -10, srol: -9, px: -.09 }, 'out'],
  [.49, { lx: -.16, ly: 1.27, lz: .42, le: 45, lr: 52, syaw: -23, pyaw: -15, spit: 10, pz: .105, lfz: .34, hrol: -2, hpit: 8, py: -.14 }, 'io'], [.62, {}, 'io']],
  av: { lx: .84, ly: 1.49, lz: -.06, le: 66, lr: 10, syaw: 50, pyaw: 23, spit: -3, srol: 7, pz: -.12, hyaw: -6, jaw: 3, rx: -.14, ry: 1.34, rz: .48, py: -.23, px: .08, hrol: 13 } });
// El empujón de tumba se planta con los dos puños, hace presión y recoge los codos.
par('momia', 'cuerpo', { rostro: sentencia, hand: 'l', both: 1, hit: .19, aim: [.09, .275], keys: [
  [.10, { lx: .25, ly: 1.25, lz: .18, rx: -.25, ry: 1.25, rz: .18, le: 64, re: 64, lr: -30, rr: -30, pyaw: 0, syaw: 0, spit: 1, py: -.231, pz: -.16, px: -.055, srol: 4, prol: 2, jaw: 1, hrol: 0 }, 'out'],
  [.154, { lx: .18, ly: 1.14, lz: .44, rx: -.18, ry: 1.14, rz: .44, le: 41, re: 41, lr: -22, rr: -22, py: -.29, pyaw: 0, syaw: 0, spit: 12, pz: .07, px: -.11, srol: 10, prol: 4, hrol: 4, lfz: .39, rfp: 13, jaw: 6 }, 'in'],
  [.19, { lx: .13, ly: 1.13, lz: .96, rx: -.13, ry: 1.13, rz: .96, le: 36, re: 36, lr: -20, rr: -20, pyaw: 0, syaw: 0, spit: 23, py: -.26, pz: .28, lfz: .45, jaw: 23, px: -.15, srol: 14, prol: 6, hpit: -6, shrug: 8, hrol: 6, rfp: 19 }, 'in'],
  [.262, { lx: .13, ly: 1.12, lz: .95, rx: -.13, ry: 1.12, rz: .95, le: 37, re: 37, lr: -20, rr: -20, pyaw: 0, syaw: 0, spit: 29, py: -.325, pz: .33, lfz: .46, jaw: 24, px: -.15, srol: 14, prol: 6, hpit: -11, rfp: 22, hrol: 7 }, 'out'],
  [.36, { lx: .26, ly: 1.12, lz: .36, rx: -.26, ry: 1.12, rz: .36, le: 55, re: 55, pyaw: 0, syaw: 0, spit: 14, py: -.2, pz: .08, lfz: .36, jaw: 7, hrol: 3 }, 'io'], [.48, {}, 'io']],
  av: { lx: .25, ly: 1.18, lz: .13, rx: -.25, ry: 1.18, rz: .13, le: 60, re: 60, lr: -30, rr: -30, pyaw: 0, syaw: 0, spit: -6, py: -.22, pz: -.18, px: -.065, srol: 4, jaw: 2, hpit: 10, hrol: 0 } });
par('momia', 'upper', { rostro: sentencia, hand: 'l', hit: .34, aim: [.24, .407], trail: 1, keys: [
  [.20, { lx: -.09, ly: 1.18, lz: .32, rx: .10, ry: 1.37, rz: .41, le: 43, re: 47, lr: 82, rr: 90, py: -.46, spit: 18, hpit: 9, syaw: 22, pyaw: 13, hrol: 15, jaw: 1, pz: -.083 }, 'out'],
  [.28, { lx: .16, ly: .81, lz: .40, le: 17, lr: -28, rx: -.13, ry: 1.28, rz: .40, re: 38, rr: 62, py: -.33, spit: 12, pz: .08, syaw: 11, pyaw: -13, lfz: .34, jaw: 5, px: -.097, rfp: 16, hrol: 10, hpit: 2 }, 'in'],
  [.34, { lx: .06, ly: 1.62, lz: .84, le: 14, lr: -62, rx: -.19, ry: 1.42, rz: .35, re: 34, rr: 57, py: -.04, spit: -3, pz: .24, syaw: -26, pyaw: -18, lfz: .38, jaw: 30, hpit: -9, px: -.17, rfp: 22, shrug: 9, hrol: -2, srol: -6 }, 'lin'],
  [.405, { lx: .05, ly: 2.02, lz: .69, le: 17, lr: -68, rx: -.22, ry: 1.41, rz: .31, re: 33, rr: 60, py: .035, spit: -13, pz: .27, syaw: -36, pyaw: -26, srol: -8, lfz: .39, rfp: 26, jaw: 31, hpit: -15, hrol: -8, px: -.19, shrug: 7 }, 'out'],
  [.47, { lx: -.056, ly: 2.18, lz: .39, le: 16, lr: -70, rx: -.20, ry: 1.38, rz: .31, re: 34, rr: 62, py: .04, spit: -17, hpit: -20, pz: .22, syaw: -43, pyaw: -30, lfz: .38, jaw: 30, rfp: 24, px: -.18, srol: -9, hrol: -11 }, 'out'],
  [.60, { lx: .16, ly: 1.51, lz: .36, le: 32, lr: 15, py: -.20, spit: 11, pz: .08, syaw: -16, pyaw: -10, jaw: 8, hrol: 3, hpit: 4, rfp: 7 }, 'io'], [.76, {}, 'io']],
  av: { lx: -.10, ly: 1.22, lz: .29, rx: .10, ry: 1.39, rz: .39, le: 46, re: 46, lr: 90, rr: 90, py: -.49, spit: 17, hpit: 22, syaw: 9, pyaw: 3, jaw: 1, hrol: 13, pz: -.09 } });
both('momia_nudo', { rostro: sentencia, hand: 'r', hit: .50, aim: [.40, .60], keys: [
  [.10, { lx: .58, ly: 1.98, lz: -.18, le: 64, syaw: 40, pyaw: 14, spit: -6, pz: -.08 }, 'out'],
  [.19, { lx: .08, ly: 1.50, lz: 1.0, le: 30, lr: 60, syaw: -30, pyaw: -18, spit: 18, pz: .10, lfz: .34, jaw: 18 }, 'in'],
  [.36, { lx: .40, ly: 1.10, lz: .06, le: 50, lr: 40, rx: -.30, ry: 1.10, rz: -.04, re: 36, rr: 40, syaw: 4, pyaw: 0, spit: -6, py: -.20, pz: -.16, jaw: 24 }, 'io'],
  [.50, { lx: .42, ly: 1.14, lz: .0, le: 50, rx: -.05, ry: 1.12, rz: .96, re: 46, rr: 70, syaw: 34, pyaw: 26, py: -.32, spit: 28, pz: .28, rfz: .34, hpit: -8, jaw: 30 }, 'in3'],
  [.62, { lx: .42, ly: 1.14, lz: .0, le: 50, rx: -.03, ry: 1.14, rz: .98, re: 46, rr: 70, syaw: 37, pyaw: 28, py: -.32, spit: 30, pz: .30, rfz: .34, hpit: -8, jaw: 24 }, 'out'], [.92, {}, 'io']] });
def('momia_losa', { rostro: sentencia, hand: 'l', both: 1, hit: .40, aim: [.31, .48], trail: 1, side: 0, junto: 1, keys: [
  [.24, { lx: .06, ly: 2.36, lz: -.02, rx: -.06, ry: 2.36, rz: -.02, le: 70, re: 70, lr: 60, rr: 60, pyaw: 0, syaw: 0, spit: -18, py: .02, pz: -.10, hpit: 0, jaw: 20 }, 'out'],
  [.32, { lx: .06, ly: 2.40, lz: .0, rx: -.06, ry: 2.40, rz: .0, le: 70, re: 70, lr: 60, rr: 60, pyaw: 0, syaw: 0, spit: -20, py: .04, pz: -.10, hpit: 0, jaw: 28, rfp: 20 }, 'lin'],
  [.40, { lx: .05, ly: 1.64, lz: .92, rx: -.05, ry: 1.64, rz: .92, le: 40, re: 40, pyaw: 0, syaw: 0, spit: 26, py: -.18, pz: .28, lfz: .44, jaw: 34 }, 'in3'],
  [.54, { lx: .08, ly: .60, lz: .78, rx: -.08, ry: .60, rz: .78, le: 30, re: 30, pyaw: 0, syaw: 0, spit: 56, py: -.42, pz: .28, lfz: .44, hpit: 0, jaw: 24 }, 'out'], [.72, { lx: .08, ly: .60, lz: .76, rx: -.08, ry: .60, rz: .76, le: 30, re: 30, pyaw: 0, syaw: 0, spit: 54, py: -.42, pz: .26, lfz: .44, jaw: 14 }, 'lin'], [1.02, {}, 'io']] });
def('momia_plaga', { rostro: sentencia, hand: 'l', both: 1, hit: .30, libre: 1, side: 0, keys: [
  [.16, { lx: -.12, ly: 1.34, lz: .30, rx: .12, ry: 1.38, rz: .34, le: 44, re: 44, lr: 90, rr: 90, py: -.36, spit: 14, hpit: 36, syaw: 0, pyaw: 0 }, 'out'],
  [.34, { lx: .30, ly: 1.62, lz: .86, rx: -.30, ry: 1.62, rz: .86, le: 50, re: 50, lr: -60, rr: -60, py: -.04, spit: -4, hpit: -14, syaw: 0, pyaw: 0, pz: .10, jaw: 44, lfz: .32 }, 'back'],
  [.95, { lx: .34, ly: 1.66, lz: .84, rx: -.34, ry: 1.66, rz: .84, le: 50, re: 50, lr: -60, rr: -60, py: -.03, spit: -6, hpit: -16, syaw: 0, pyaw: 0, pz: .12, jaw: 48, lfz: .32 }, 'io'], [1.25, {}, 'io']] });
def('momia_rMazo', { rostro: sentencia, hand: 'l', both: 1, junto: 1, wind: .82, hit: .97, aim: [.82, 1.08], trail: 1, side: 0, keys: [
  [.50, { lx: .06, ly: 2.24, lz: .10, rx: -.06, ry: 2.24, rz: .10, le: 70, re: 70, lr: 60, rr: 60, pyaw: 0, syaw: 0, spit: -12, pz: -.10, hpit: 8 }, 'io'],
  [.82, { lx: .06, ly: 2.40, lz: -.10, rx: -.06, ry: 2.40, rz: -.10, le: 72, re: 72, lr: 60, rr: 60, pyaw: 0, syaw: 0, spit: -26, pz: -.18, py: .03, hpit: 12, jaw: 28, rfp: 16 }, 'out'],
  [.97, { lx: .05, ly: 1.44, lz: .96, rx: -.05, ry: 1.44, rz: .96, le: 40, re: 40, pyaw: 0, syaw: 0, spit: 28, pz: .30, py: -.22, lfz: .44, jaw: 36 }, 'in3'],
  [1.12, { lx: .08, ly: .62, lz: .82, rx: -.08, ry: .62, rz: .82, le: 30, re: 30, pyaw: 0, syaw: 0, spit: 54, pz: .30, py: -.42, lfz: .44, hpit: -4, jaw: 24 }, 'out'], [1.34, { lx: .08, ly: .62, lz: .80, rx: -.08, ry: .62, rz: .80, le: 30, re: 30, pyaw: 0, syaw: 0, spit: 52, pz: .28, py: -.42, lfz: .44, jaw: 14 }, 'lin'], [1.80, {}, 'io']] });

// ------------------------------------------------ Galvano: maquina de carne, golpes rectos y con corriente
// Pistón. El hombro encaja, sale el codo y el brazo cae al recogerlo.
par('galvano', 'jab', { hand: 'l', recto: 1, n0: 1, hit: .145, aim: [.085, .23], keys: [
  [.052, { lx: .38, ly: 1.43, lz: .10, le: 49, lr: 66, syaw: 17, pyaw: 7, spit: 9, pz: -.04, shrug: 9, py: -.17, rx: -.24, ry: 1.32, rz: .40 }, 'out'],
  [.09, { lx: .34, ly: 1.47, lz: -.08, le: 59, lr: 78, syaw: 27, pyaw: 1, spit: 6, pz: -.055, shrug: 13, py: -.18, rx: -.21, ry: 1.43, rz: .42 }, 'io'],
  [.122, { lx: .24, ly: 1.54, lz: .40, le: 47, lr: 91, syaw: 4, pyaw: -13, spit: 12, pz: .07, shrug: 9, lfz: .35, jaw: 11, rx: -.21, ry: 1.42, rz: .38 }, 'in'],
  [.145, { lx: .04, ly: 1.61, lz: 1.03, le: 34, lr: 102, syaw: -27, pyaw: -22, spit: 17, pz: .22, lfz: .44, rfp: 13, shrug: 6, jaw: 18, rx: -.21, ry: 1.41, rz: .33 }, 'lin'],
  [.202, { lx: .065, ly: 1.57, lz: .84, le: 44, lr: 93, syaw: -25, pyaw: -22, spit: 19, pz: .22, lfz: .44, rfp: 12, shrug: 2, jaw: 11, rx: -.22, ry: 1.39, rz: .32 }, 'out'],
  [.296, { lx: .32, ly: 1.24, lz: .32, le: 46, lr: 60, syaw: -4, pyaw: -10, spit: 17, pz: .06, lfz: .31, py: -.18, jaw: 7 }, 'out'], [.38, {}, 'io']],
  av: { lx: .42, ly: 1.50, lz: -.24, le: 62, lr: 80, syaw: 42, pyaw: 18, spit: 0, pz: -.18, shrug: 14, hyaw: 6, jaw: 16, rx: -.16, ry: 1.40, rz: .56 } });
// Viga. Gira primero la cadera, el brazo de atrás actúa de contrapeso.
par('galvano', 'gancho', { hand: 'l', hit: .27, aim: [.18, .35], trail: 1, keys: [
  [.16, { lx: .81, ly: 1.47, lz: -.13, le: 78, lr: 10, rx: -.51, ry: 1.39, rz: .39, re: 65, rr: 15, syaw: 49, pyaw: 24, py: -.24, spit: 11, srol: 8, pz: -.08, jaw: 16, shrug: 7, hyaw: -7 }, 'out'],
  [.216, { lx: .90, ly: 1.60, lz: .35, le: 91, lr: 39, rx: -.48, ry: 1.49, rz: .18, re: 56, syaw: 24, pyaw: -11, py: -.17, spit: 10, pz: .08, lfz: .37, rfp: 18, jaw: 21 }, 'in'],
  [.27, { lx: .08, ly: 1.62, lz: .95, le: 94, lr: 66, rx: -.64, ry: 1.35, rz: -.22, re: 65, syaw: -41, pyaw: -33, pz: .27, lfz: .44, rfp: 26, spit: 14, srol: -6, jaw: 28 }, 'lin'],
  [.38, { lx: -.61, ly: 1.46, lz: .47, le: 80, lr: 74, rx: -.50, ry: 1.16, rz: -.38, re: 57, syaw: -68, pyaw: -46, spit: 19, srol: -11, py: -.19, pz: .25, lfz: .44, rfp: 21, hyaw: 12, jaw: 19 }, 'out'],
  [.522, { lx: -.09, ly: 1.16, lz: .39, le: 57, lr: 62, rx: -.41, ry: 1.15, rz: .19, syaw: -26, pyaw: -22, spit: 17, py: -.20, pz: .08, lfz: .34, hpit: 7 }, 'io'], [.66, {}, 'io']],
  av: { lx: .98, ly: 1.62, lz: -.44, rx: -.80, ry: 1.58, rz: .50, le: 90, re: 90, lr: 0, rr: 0, syaw: 66, pyaw: 32, spit: 2, pz: -.14, jaw: 22, shrug: 10, hyaw: 8 } });
// Taladro. La torsión se reparte entre torso y antebrazo, sin dar una vuelta a la muñeca.
par('galvano', 'cuerpo', { hand: 'l', hit: .18, aim: [.09, .31], keys: [
  [.10, { lx: .42, ly: 1.08, lz: .02, le: 29, lr: 115, syaw: 27, pyaw: 11, py: -.29, spit: 21, srol: 9, pz: -.06, hpit: -10, rx: -.22, ry: 1.30, rz: .46 }, 'out'],
  [.146, { lx: .31, ly: 1.02, lz: .46, le: 33, lr: 68, syaw: 12, pyaw: -9, py: -.34, spit: 25, srol: 10, pz: .11, lfz: .37, hpit: -12, rx: -.22, ry: 1.24, rz: .40 }, 'in'],
  [.18, { lx: .06, ly: 1.10, lz: .94, le: 43, lr: 22, syaw: -27, pyaw: -23, py: -.31, spit: 26, pz: .27, lfz: .46, rfp: 18, hpit: -10, srol: 5, jaw: 19, rx: -.24, ry: 1.23, rz: .34 }, 'lin'],
  [.265, { lx: .02, ly: 1.11, lz: .90, le: 49, lr: -20, syaw: -36, pyaw: -25, py: -.29, spit: 27, pz: .30, lfz: .46, rfp: 19, hpit: -8, srol: 3, jaw: 22, rx: -.24, ry: 1.24, rz: .32 }, 'out'],
  [.372, { lx: .30, ly: .97, lz: .39, le: 27, lr: 22, syaw: -9, pyaw: -11, py: -.24, spit: 21, pz: .06, lfz: .36, hpit: -5, jaw: 9 }, 'io'], [.52, {}, 'io']],
  av: { lx: .46, ly: .96, lz: -.22, le: 30, lr: 150, syaw: 40, pyaw: 18, py: -.38, spit: 24, srol: 12, pz: -.12, jaw: 18, hpit: -8 } });
// Grúa. Los dos puños suben juntos, se abren y pesan al volver.
par('galvano', 'upper', { hand: 'l', both: 1, junto: 1, hit: .37, aim: [.26, .44], trail: 1, keys: [
  [.22, { lx: .16, ly: .67, lz: .22, rx: -.16, ry: .67, rz: .22, le: 30, re: 30, lr: -14, rr: -14, pyaw: 0, syaw: 0, py: -.53, spit: 37, ppit: 12, hpit: -14, pz: -.10, shrug: 12, px: .09, srol: 5 }, 'out'],
  [.30, { lx: .145, ly: .92, lz: .58, rx: -.145, ry: .92, rz: .58, le: 15, re: 15, lr: -48, rr: -48, pyaw: 0, syaw: 0, py: -.37, spit: 25, hpit: -9, pz: .12, lfz: .35, jaw: 20, px: .14, srol: 6 }, 'in'],
  [.37, { lx: .13, ly: 1.61, lz: .82, rx: -.13, ry: 1.61, rz: .82, le: 13, re: 13, lr: -69, rr: -69, pyaw: 0, syaw: 0, py: -.03, spit: 0, pz: .25, lfz: .41, rfp: 18, jaw: 31, px: .17, srol: 7, shrug: 6 }, 'lin'],
  [.50, { lx: .16, ly: 2.20, lz: .46, rx: -.16, ry: 2.20, rz: .46, le: 17, re: 17, lr: -74, rr: -74, pyaw: 0, syaw: 0, py: .045, spit: -16, hpit: -16, pz: .23, lfz: .41, rfp: 28, jaw: 27, px: .16, srol: 5, shrug: 11 }, 'out'],
  [.665, { lx: .36, ly: 1.35, lz: .49, rx: -.36, ry: 1.35, rz: .49, le: 45, re: 45, py: -.24, spit: 22, pz: .09, lfz: .34, hpit: 12, jaw: 12 }, 'io'], [.82, {}, 'io']],
  av: { lx: .148, ly: .48, lz: .26, rx: -.148, ry: .48, rz: .26, le: 26, re: 26, lr: -20, rr: -20, pyaw: 0, syaw: 0, py: -.58, spit: 54, hpit: -16, pz: -.10, shrug: 10, jaw: 16 } });
// Mazo. Carga primero el peso, traba los dos puños y cae con los talones.
def('galvano_rMazo', { ...M.rMazo, golpe: 'mazo', junto: 1, keys: [
  [.27, { lx: .42, ly: 1.17, lz: .37, rx: -.42, ry: 1.17, rz: .37, le: 62, re: 62, spit: 22, py: -.31, pz: -.04, shrug: 10, hpit: -7 }, 'io'],
  [.61, { lx: .16, ly: 2.19, lz: .29, rx: -.16, ry: 2.19, rz: .29, le: 74, re: 74, spit: -9, py: -.08, pz: -.10, shrug: 9, jaw: 14 }, 'out'],
  [.82, { lx: .12, ly: 2.38, lz: -.09, rx: -.12, ry: 2.38, rz: -.09, le: 72, re: 72, spit: -19, py: .02, pz: -.14, rfp: 23, hpit: 11, jaw: 25 }, 'io'],
  [.917, { lx: .095, ly: 2.19, lz: .51, rx: -.095, ry: 2.19, rz: .51, le: 59, re: 59, spit: 3, pz: .06, lfz: .39, lfy: .08, jaw: 32 }, 'in'],
  [.98, { lx: .09, ly: 1.45, lz: .90, rx: -.09, ry: 1.45, rz: .90, le: 44, re: 44, spit: 23, py: -.26, pz: .28, lfz: .48, jaw: 37 }, 'lin'],
  [1.105, { lx: .13, ly: .76, lz: .64, rx: -.13, ry: .76, rz: .64, le: 41, re: 41, spit: 47, py: -.42, pz: .28, lfz: .48, jaw: 22, hpit: -11 }, 'out'],
  [1.33, { lx: .31, ly: .91, lz: .42, rx: -.31, ry: .91, rz: .42, le: 62, re: 62, spit: 29, py: -.25, pz: .12, lfz: .37, hpit: -15 }, 'io'], [1.70, {}, 'io']] });
def('galvano_corto', { hand: 'l', both: 1, hit: .17, aim: [.08, .74], side: 0, keys: [
  [.09, { lx: .56, ly: 1.40, lz: .30, rx: -.56, ry: 1.40, rz: .30, le: 60, re: 60, lr: 0, rr: 0, pyaw: 0, syaw: 0, spit: 0, pz: -.08 }, 'out'],
  [.17, { lx: .20, ly: 1.36, lz: .92, rx: -.20, ry: 1.36, rz: .92, le: 60, re: 60, lr: 20, rr: 20, pyaw: 0, syaw: 0, spit: 18, pz: .28, py: -.14, lfz: .46, jaw: 18, px: .46, srol: 14 }, 'in'],
  [.66, { lx: .20, ly: 1.40, lz: .92, rx: -.20, ry: 1.40, rz: .92, le: 60, re: 60, lr: 20, rr: 20, pyaw: 0, syaw: 0, spit: 10, pz: .28, py: -.10, lfz: .46, jaw: 36, hpit: -12, px: .48, srol: 14 }, 'io'],
  [.76, { lx: .16, ly: 1.44, lz: 1.04, rx: -.16, ry: 1.44, rz: 1.04, le: 50, re: 50, pyaw: 0, syaw: 0, spit: 26, pz: .34, py: -.18, lfz: .48, jaw: 30, px: .36 }, 'out'], [1.05, {}, 'io']] });
def('galvano_pendulo', { hand: 'l', hit: .30, gira: [.30, .60], trail: 1, side: 0, keys: [
  [.14, { lx: .90, ly: 1.54, lz: -.30, rx: -.86, ry: 1.52, rz: .30, le: 90, re: 90, lr: 0, rr: 0, syaw: 50, pyaw: 30, spit: 4, wz: -.05, shrug: 8 }, 'out'],
  [.30, { root: -90, wz: .42, lx: .94, ly: 1.60, lz: .06, rx: -.94, ry: 1.56, rz: -.06, le: 90, re: 90, lr: 0, rr: 0, syaw: 0, pyaw: 0, spit: 4, jaw: 24, lfz: .10, rfz: -.10 }, 'in'],
  [.46, { root: -270, wz: .46, lx: .94, ly: 1.58, lz: .06, rx: -.94, ry: 1.60, rz: -.06, le: 90, re: 90, lr: 0, rr: 0, syaw: 0, pyaw: 0, spit: 4, jaw: 28, lfz: .10, rfz: -.10 }, 'lin'],
  [.60, { root: -450, wz: .44, lx: .94, ly: 1.60, lz: .06, rx: -.94, ry: 1.56, rz: -.06, le: 90, re: 90, lr: 0, rr: 0, syaw: 0, pyaw: 0, spit: 4, jaw: 32, lfz: .10, rfz: -.10 }, 'lin'],
  [.86, { root: -720, wz: .10, lx: .70, ly: 1.40, lz: .30, rx: -.60, ry: 1.40, rz: .30, le: 80, re: 80, spit: 14, py: -.24 }, 'out'], [.861, { lx: .70, ly: 1.40, lz: .30, rx: -.60, ry: 1.40, rz: .30, le: 80, re: 80, spit: 14, py: -.24, wz: .10 }, 'lin'], [1.12, {}, 'io']] });
def('galvano_rayo', { hand: 'l', both: 1, junto: 1, hit: .62, aim: [.52, .70], trail: 1, side: 0, keys: [
  [.24, { lx: .10, ly: 2.36, lz: .10, rx: -.10, ry: 2.36, rz: .10, le: 66, re: 66, pyaw: 0, syaw: 0, spit: -12, hpit: -30, py: .02, jaw: 34 }, 'out'], [.52, { lx: .10, ly: 2.40, lz: -.02, rx: -.10, ry: 2.40, rz: -.02, le: 66, re: 66, pyaw: 0, syaw: 0, spit: -22, hpit: -22, py: .04, pz: -.08, jaw: 40 }, 'io'],
  [.62, { lx: .07, ly: 1.62, lz: .92, rx: -.07, ry: 1.62, rz: .92, pyaw: 0, syaw: 0, spit: 24, pz: .30, py: -.18, lfz: .44, jaw: 38 }, 'in3'], [.76, { lx: .10, ly: .76, lz: .80, rx: -.10, ry: .76, rz: .80, pyaw: 0, syaw: 0, spit: 50, pz: .30, py: -.38, lfz: .44, jaw: 26 }, 'out'], [1.16, {}, 'io']] });

// ------------------------------------------------ Farol: aletazos, giros y embestidas
// Aletazo. Cruza por debajo del mentón y abre la aleta hacia fuera.
par('farol', 'jab', { hand: 'l', hit: .125, recto: 1, aim: [.05, .20], trail: 1, keys: [
  [.06, { lx: -.12, ly: 1.03, lz: .42, le: 34, lr: 118, rx: -.35, ry: 1.26, rz: .26, syaw: -30, pyaw: -14, spit: 28, srol: -9, py: -.31, px: -.08, jaw: 12, hpit: -15 }, 'out'],
  [.095, { lx: -.05, ly: 1.26, lz: .66, le: 49, lr: 70, rx: -.38, ry: 1.25, rz: .23, syaw: -21, pyaw: -8, spit: 23, srol: -7, py: -.23, pz: .09, px: -.07, hpit: -12, jaw: 20 }, 'in'],
  [.125, { lx: .09, ly: 1.63, lz: .95, le: 74, lr: 17, rx: -.36, ry: 1.23, rz: .21, syaw: -6, pyaw: -4, spit: 16, srol: 4, pz: .22, lfz: .41, py: -.15, hpit: -7, jaw: 25 }, 'lin'],
  [.183, { lx: .48, ly: 1.76, lz: .48, le: 81, lr: -6, rx: -.27, ry: 1.21, rz: .30, syaw: 24, pyaw: 9, spit: 11, srol: 9, px: .07, pz: .16, lfz: .40, jaw: 14 }, 'out'],
  [.246, { lx: .46, ly: 1.25, lz: .34, le: 54, lr: 17, syaw: 11, spit: 22, py: -.26, srol: 4, pz: .04, px: .04, hpit: -4 }, 'io'], [.33, {}, 'io']],
  av: { lx: -.32, ly: .84, lz: .34, le: 40, lr: 140, syaw: -50, pyaw: -26, spit: 32, py: -.38, hpit: -14, pz: -.10, jaw: 26, rx: -.46, ry: 1.16, rz: .10 } });
// Coletazo. Se encoge en el giro, busca al rival con la mirada y barre con la aleta.
par('farol', 'gancho', { hand: 'l', hit: .30, aim: [.23, .38], trail: 1, keys: [
  [.08, { syaw: 36, pyaw: 22, lx: .49, ly: 1.30, lz: .02, le: 70, py: -.30, spit: 24, srol: 12, px: .09, hpit: -9, jaw: 13 }, 'out'],
  [.166, { root: -121, lx: .39, ly: 1.04, lz: .16, le: 58, syaw: 30, pyaw: -16, py: -.35, spit: 25, hpit: -11, hyaw: -34, rx: -.16, ry: 1.32, rz: .34, rfp: 36, lfp: 18, rfy: .08, rfz: .03, lfz: .10, x3: .03, srol: 15 }, 'in'],
  [.23, { root: -286, lx: .72, ly: 1.36, lz: .23, le: 87, syaw: 23, pyaw: -10, py: -.23, spit: 19, hpit: -7, hyaw: -32, rx: -.34, ry: 1.28, rz: .13, rfp: 25, lfp: 13, lfz: .26, x3: .055, jaw: 22 }, 'lin'],
  [.30, { root: -360, lx: .05, ly: 1.61, lz: .93, le: 92, lr: 56, syaw: -33, pyaw: -27, pz: .27, lfz: .44, rfp: 18, jaw: 31, py: -.11, spit: 14, srol: -6, rx: -.43, ry: 1.21, rz: .05 }, 'lin'],
  [.402, { root: -360, lx: -.45, ly: 1.59, lz: .50, le: 86, lr: 60, syaw: -55, pyaw: -35, pz: .24, lfz: .44, py: -.22, srol: -14, spit: 23, hpit: -8, jaw: 19, rx: -.42, ry: 1.20, rz: .02 }, 'out'],
  [.403, { lx: -.45, ly: 1.59, lz: .50, le: 86, lr: 60, syaw: -55, pyaw: -35, pz: .24, lfz: .44, py: -.22, srol: -14, spit: 23, hpit: -8, jaw: 19, rx: -.42, ry: 1.20, rz: .02 }, 'hold'],
  [.511, { lx: .06, ly: .96, lz: .38, le: 40, syaw: -22, pyaw: -12, py: -.34, spit: 28, hpit: -11, pz: .09, srol: -6 }, 'io'], [.62, {}, 'io']],
  av: { syaw: 58, pyaw: 44, lx: .56, ly: 1.36, lz: -.26, le: 84, py: -.36, spit: 20, hyaw: 6, jaw: 26, rx: .06, ry: 1.26, rz: .50 } });
// Embestida. Cierra la mandíbula antes del contacto y frena abriendo las aletas.
par('farol', 'cuerpo', { hand: 'h', hit: .19, aim: [.08, .31], keys: [
  [.09, { py: -.33, spit: 29, ppit: 10, pz: -.16, hpit: -15, lx: .42, ly: 1.10, lz: .04, rx: -.42, ry: 1.10, rz: .04, le: 44, re: 44, lr: -24, rr: -24, jaw: 29, syaw: 0, pyaw: 0 }, 'out'],
  [.147, { py: -.40, spit: 40, ppit: 14, pz: .015, hpit: 5, lx: .50, ly: .97, lz: -.14, rx: -.50, ry: .97, rz: -.14, le: 48, re: 48, lr: -33, rr: -33, jaw: 11, lfz: .42, rfp: 16, syaw: 0, pyaw: 0 }, 'in'],
  [.19, { py: -.39, spit: 51, ppit: 19, pz: .23, hpit: 28, lx: .54, ly: .94, lz: -.29, rx: -.54, ry: .94, rz: -.29, le: 46, re: 46, lr: -42, rr: -42, lfz: .53, rfz: -.35, rfp: 37, jaw: 2, syaw: 0, pyaw: 0 }, 'lin'],
  [.253, { py: -.39, spit: 53, ppit: 20, pz: .235, hpit: 23, lx: .55, ly: .95, lz: -.26, rx: -.55, ry: .95, rz: -.26, le: 46, re: 46, lr: -36, rr: -36, lfz: .53, rfz: -.32, rfp: 32, jaw: 4, syaw: 0, pyaw: 0 }, 'out'],
  [.374, { py: -.34, spit: 31, ppit: 10, pz: -.04, hpit: -10, lx: .40, ly: 1.02, lz: .32, rx: -.40, ry: 1.02, rz: .32, le: 55, re: 55, lfz: .38, rfp: 12, jaw: 27 }, 'io'], [.52, {}, 'io']],
  av: { py: -.46, spit: 50, ppit: 14, pz: -.30, hpit: -16, lx: .56, ly: .86, lz: -.28, rx: -.56, ry: .86, rz: -.28, le: 40, re: 40, lr: -40, rr: -40, jaw: 30, lfz: .30, rfz: -.36 } });
// Salto abisal. Sale en diagonal, recoge las piernas y absorbe la caída.
par('farol', 'upper', { hand: 'l', ascenso: 1, hit: .32, aim: [.21, .39], trail: 1, keys: [
  [.19, { py: -.58, spit: 43, hpit: -19, lx: .37, ly: .55, lz: .08, rx: -.33, ry: .73, rz: .23, le: 26, re: 27, syaw: 24, pyaw: 10, pz: -.06, srol: 10, px: .07, jaw: 21 }, 'out'],
  [.262, { py: -.19, x3: .10, spit: 17, lx: .21, ly: 1.02, lz: .59, le: 18, lr: -38, rx: -.40, ry: .97, rz: -.06, syaw: 1, pyaw: -12, pz: .14, rfp: 35, lfp: 16, jaw: 32, px: -.14, hpit: -14 }, 'in'],
  [.32, { py: .02, x3: .26, spit: -4, lx: .05, ly: 1.66, lz: .81, le: 17, lr: -64, rx: -.48, ry: .91, rz: -.21, syaw: -30, pyaw: -23, pz: .23, lfy: .07, lfz: .17, rfy: .13, rfz: -.18, lfp: 36, rfp: 51, jaw: 38, px: -.22, hpit: -14 }, 'lin'],
  [.443, { py: .04, x3: .34, spit: -18, hpit: -27, lx: .08, ly: 2.12, lz: .46, le: 28, lr: -51, rx: -.47, ry: .89, rz: -.23, syaw: -41, pyaw: -28, pz: .20, lfy: .11, lfz: .08, rfy: .19, rfz: -.21, lfp: 45, rfp: 54, jaw: 35, px: -.21, srol: -13 }, 'out'],
  [.602, { py: -.33, spit: 24, hpit: -10, lx: .39, ly: 1.31, lz: .42, rx: -.49, ry: 1.05, rz: .14, le: 47, re: 47, syaw: -16, pyaw: -18, lfz: .35, rfp: 16, jaw: 24 }, 'in'],
  [.663, { py: -.48, spit: 35, hpit: -9, lx: .44, ly: .94, lz: .32, rx: -.45, ry: .95, rz: .27, le: 47, re: 47, lfz: .33, jaw: 10 }, 'out'], [.80, {}, 'io']],
  av: { py: -.70, spit: 56, hpit: -24, lx: .40, ly: .38, lz: .0, rx: -.42, ry: .42, rz: -.04, le: 30, re: 30, syaw: 28, pz: -.10, jaw: 28 } });
def('farol_remolino', { hand: 'l', hit: .24, gira: [.24, .60], trail: 1, side: 0, keys: [
  [.10, { lx: .60, ly: 1.20, lz: -.10, rx: -.50, ry: 1.20, rz: .40, le: 80, re: 80, syaw: 50, pyaw: 30, py: -.34, spit: 22 }, 'out'],
  [.24, { root: -90, wz: .40, lx: .92, ly: 1.60, lz: .06, rx: -.92, ry: 1.30, rz: -.06, le: 90, re: 90, py: -.20, spit: 6, srol: -10, syaw: 0, pyaw: 0, jaw: 24, lfz: .10, rfz: -.10 }, 'in'],
  [.36, { root: -270, wz: .46, lx: .92, ly: 1.58, lz: .06, rx: -.92, ry: 1.32, rz: -.06, le: 90, re: 90, py: -.18, spit: 6, srol: -10, syaw: 0, pyaw: 0, jaw: 28, lfz: .10, rfz: -.10 }, 'lin'],
  [.48, { root: -450, wz: .46, lx: .92, ly: 1.62, lz: .06, rx: -.92, ry: 1.30, rz: -.06, le: 90, re: 90, py: -.16, spit: 6, srol: -10, syaw: 0, pyaw: 0, jaw: 28, lfz: .10, rfz: -.10 }, 'lin'],
  [.60, { root: -630, wz: .42, lx: .92, ly: 1.62, lz: .06, rx: -.92, ry: 1.32, rz: -.06, le: 90, re: 90, py: -.12, spit: 4, srol: -10, syaw: 0, pyaw: 0, jaw: 32, lfz: .10, rfz: -.10 }, 'lin'],
  [.82, { root: -720, wz: .08, py: -.40, spit: 30, lx: .60, ly: .90, lz: .30, rx: -.60, ry: .90, rz: .30 }, 'out'], [.821, { wz: .08, py: -.40, spit: 30, lx: .60, ly: .90, lz: .30, rx: -.60, ry: .90, rz: .30 }, 'lin'], [1.06, {}, 'io']] });

// ------------------------------------------------ Vesperia: esgrima y vals, alas que rematan
// Aguijón. Estocada de esgrima y retirada de la garra antes del paso atrás.
par('vesperia', 'jab', { hand: 'l', recto: 1, hit: .10, aim: [.04, .19], keys: [
  [.04, { lx: .16, ly: 1.50, lz: .35, le: 18, lr: 56, rx: -.19, ry: 1.51, rz: .32, re: 24, syaw: 14, pyaw: -6, spit: 6, py: -.13, hrol: 6, lfp: 13 }, 'out'],
  [.075, { lx: .09, ly: 1.56, lz: .68, le: 19, lr: 72, rx: -.26, ry: 1.45, rz: .24, re: 34, syaw: -5, pyaw: -24, spit: 7, py: -.16, lfz: .41, pz: .11, rfp: 18, hpit: -4 }, 'in'],
  [.10, { lx: .04, ly: 1.62, lz: 1.03, le: 28, lr: 91, rx: -.44, ry: 1.39, rz: -.14, re: 49, rr: 6, syaw: -33, pyaw: -36, spit: 11, pz: .27, lfz: .58, py: -.20, rfp: 28, hpit: -4, jaw: 9 }, 'lin'],
  [.141, { lx: .11, ly: 1.54, lz: .73, le: 30, lr: 79, rx: -.39, ry: 1.42, rz: .02, re: 41, syaw: -29, pyaw: -34, spit: 11, pz: .22, lfz: .54, py: -.18, rfp: 18 }, 'out'],
  [.202, { lx: .21, ly: 1.48, lz: .40, le: 22, lr: 52, rx: -.18, ry: 1.48, rz: .34, syaw: -8, pyaw: -22, spit: 8, pz: .05, lfz: .37, py: -.10, hrol: -4 }, 'out'], [.28, {}, 'io']],
  av: { lx: .22, ly: 1.52, lz: .02, le: 30, lr: 90, rx: -.10, ry: 1.52, rz: .66, re: 20, syaw: 36, pyaw: 14, spit: -4, pz: -.18, hyaw: 6, py: -.06, lfp: 20 } });
// Abanico. El revés cruza el pecho antes de abrir la muñeca hacia fuera.
par('vesperia', 'gancho', { hand: 'r', rev: 1, hit: .19, aim: [.11, .27], trail: 1, keys: [
  [.10, { rx: .36, ry: 1.40, rz: .37, re: 65, rr: 72, lx: .30, ly: 1.22, lz: .02, le: 33, syaw: 42, pyaw: 18, spit: 7, srol: 8, py: -.17, hyaw: 9, hpit: -3, pz: -.025 }, 'out'],
  [.152, { rx: .38, ry: 1.51, rz: .66, re: 79, rr: 48, lx: .36, ly: 1.33, lz: -.12, le: 40, syaw: 25, pyaw: -7, spit: 9, py: -.14, pz: .095, lfz: .32, rfp: 17, jaw: 8 }, 'in'],
  [.19, { rx: .02, ry: 1.62, rz: .96, re: 85, rr: 20, lx: .45, ly: 1.39, lz: -.17, le: 55, syaw: 2, pyaw: -15, pz: .24, spit: 8, py: -.09, lfz: .43, rfp: 24, jaw: 17, hrol: -6 }, 'lin'],
  [.275, { rx: -.68, ry: 1.76, rz: .41, re: 76, rr: -8, lx: .44, ly: 1.36, lz: .08, le: 56, syaw: -38, pyaw: -28, pz: .20, spit: 0, srol: -12, hyaw: 10, lfz: .42, py: -.055, rfp: 18, jaw: 12 }, 'out'],
  [.359, { rx: -.38, ry: 1.48, rz: .26, re: 54, rr: 22, lx: .23, ly: 1.39, lz: .30, syaw: -18, pyaw: -23, py: -.13, spit: 10, pz: .055, lfz: .30 }, 'io'], [.45, {}, 'io']],
  av: { rx: .56, ry: 1.52, rz: .10, re: 74, rr: 60, lx: .40, ly: 1.16, lz: -.20, le: 40, syaw: 64, pyaw: 34, spit: 2, srol: 10, py: -.20, hyaw: 10, pz: -.10, jaw: 14 } });
// Reverencia. La zancada hunde la cadera y arrastra la garra en diagonal.
par('vesperia', 'cuerpo', { hand: 'l', hit: .15, aim: [.06, .24], trail: 1, keys: [
  [.07, { lx: .49, ly: 1.41, lz: .06, le: 53, lr: 21, rx: -.25, ry: 1.45, rz: .26, re: 29, syaw: 32, pyaw: 9, py: -.24, spit: 11, srol: 7, hpit: -6, pz: -.035 }, 'out'],
  [.119, { lx: .50, ly: 1.22, lz: .50, le: 64, lr: 42, rx: -.42, ry: 1.46, rz: -.04, re: 57, syaw: 6, pyaw: -19, py: -.37, spit: 15, srol: 12, hpit: -10, pz: .14, lfz: .46, rfp: 23 }, 'in'],
  [.15, { lx: .10, ly: 1.06, lz: .93, le: 54, lr: 68, rx: -.59, ry: 1.56, rz: -.23, re: 66, rr: 4, syaw: -30, pyaw: -27, py: -.45, spit: 22, pz: .26, lfz: .55, rfz: -.43, rfp: 37, hpit: -14, srol: 10, jaw: 13 }, 'lin'],
  [.224, { lx: -.40, ly: .95, lz: .56, le: 43, lr: 64, rx: -.61, ry: 1.58, rz: -.23, re: 61, rr: 5, syaw: -54, pyaw: -35, py: -.46, spit: 24, pz: .26, lfz: .55, rfz: -.42, rfp: 35, hpit: -10, srol: 5, jaw: 9 }, 'out'],
  [.31, { lx: .05, ly: 1.19, lz: .36, le: 28, lr: 42, rx: -.29, ry: 1.43, rz: .12, syaw: -23, pyaw: -20, py: -.21, spit: 13, pz: .08, lfz: .39, rfp: 14, hrol: -5 }, 'io'], [.40, {}, 'io']],
  av: { lx: .82, ly: 1.20, lz: -.18, le: 60, lr: 10, rx: -.40, ry: 1.50, rz: .10, re: 60, syaw: 46, pyaw: 20, py: -.40, spit: 12, srol: 8, pz: -.08, jaw: 14, hpit: -6 } });
// Vuelo. Despega de puntas, abre las alas en espiral y aterriza en dos tiempos.
par('vesperia', 'upper', { hand: 'l', ascenso: 1, hit: .29, aim: [.18, .36], trail: 1, keys: [
  [.15, { py: -.40, spit: 25, lx: .14, ly: .88, lz: .20, rx: -.06, ry: 1.15, rz: .42, le: 22, re: 32, syaw: 29, pyaw: 12, hpit: 6, hrol: 7, srol: 11, pz: -.04 }, 'out'],
  [.226, { py: -.12, x3: .11, lx: .21, ly: 1.08, lz: .54, le: 20, lr: -34, rx: -.45, ry: 1.13, rz: -.04, syaw: 9, pyaw: -10, spit: 11, pz: .12, lfp: 31, rfp: 45, lfx: .14, rfx: -.16, lfz: .19, rfz: -.16, jaw: 13, px: -.15 }, 'in'],
  [.29, { py: .01, x3: .28, spit: -5, lx: .04, ly: 1.69, lz: .81, le: 20, lr: -66, rx: -.61, ry: 1.25, rz: -.26, re: 65, syaw: -27, pyaw: -26, pz: .205, lfp: 49, rfp: 56, lfx: .10, rfx: -.10, lfz: .05, rfz: -.17, rfy: .10, jaw: 23, px: -.24, hpit: -10 }, 'lin'],
  [.417, { py: .05, x3: .415, spit: -16, srol: -10, hpit: -22, lx: -.20, ly: 2.17, lz: .31, le: 35, lr: -44, rx: -.74, ry: 1.29, rz: -.20, re: 79, syaw: -56, pyaw: -32, pz: .16, lfp: 58, rfp: 59, lfx: .035, rfx: -.075, lfz: .07, rfz: -.18, rfy: .16, jaw: 18, px: -.205 }, 'out'],
  [.559, { py: -.09, x3: .10, spit: 3, lx: .30, ly: 1.60, lz: .29, rx: -.59, ry: 1.49, rz: .08, le: 46, re: 65, syaw: -30, pyaw: -22, lfz: .30, rfy: .06, lfp: 22, rfp: 36, px: -.11, hrol: -6 }, 'in'],
  [.637, { py: -.31, spit: 17, lx: .29, ly: 1.14, lz: .36, rx: -.28, ry: 1.36, rz: .27, hpit: -6, lfz: .33, rfp: 14, px: -.06 }, 'out'], [.78, {}, 'io']],
  av: { py: -.54, spit: 34, lx: .48, ly: .62, lz: -.10, rx: -.46, ry: .74, rz: -.08, le: 30, re: 30, syaw: 40, pyaw: 18, hpit: 6, jaw: 12, lfp: 20, rfp: 20 } });
def('vesperia_vals', { hand: 'l', hit: .22, gira: [.22, .61], trail: 1, side: 0, keys: [
  [.09, { lx: .50, ly: 1.30, lz: .0, rx: .20, ry: 1.40, rz: .40, le: 70, re: 60, syaw: 40, pyaw: 24, py: -.20, spit: 6 }, 'out'],
  [.22, { root: -90, wz: .40, lx: .90, ly: 1.62, lz: .04, rx: -.80, ry: 1.80, rz: -.06, le: 80, re: 70, lr: 0, rr: 0, py: -.02, spit: -2, srol: -6, syaw: 0, pyaw: 0, lfp: 40, rfp: 40, lfx: .10, rfx: -.10, lfz: .06, rfz: -.06 }, 'in'],
  [.35, { root: -270, wz: .44, lx: .80, ly: 1.80, lz: .06, rx: -.90, ry: 1.62, rz: -.04, le: 70, re: 80, lr: 0, rr: 0, py: .0, spit: -2, srol: 6, syaw: 0, pyaw: 0, lfp: 44, rfp: 44, lfx: .10, rfx: -.10, lfz: .06, rfz: -.06 }, 'lin'],
  [.48, { root: -450, wz: .46, lx: .90, ly: 1.66, lz: .04, rx: -.80, ry: 1.84, rz: -.06, le: 80, re: 70, lr: 0, rr: 0, py: .02, spit: -4, srol: -6, syaw: 0, pyaw: 0, lfp: 48, rfp: 48, lfx: .10, rfx: -.10, lfz: .06, rfz: -.06 }, 'lin'],
  [.61, { root: -630, wz: .42, lx: .78, ly: 1.90, lz: .06, rx: -.90, ry: 1.70, rz: -.04, le: 70, re: 80, lr: 0, rr: 0, py: .02, spit: -4, srol: 6, syaw: 0, pyaw: 0, lfp: 44, rfp: 44, lfx: .10, rfx: -.10, lfz: .06, rfz: -.06 }, 'lin'],
  [.84, { root: -720, wz: .06, lx: .62, ly: 1.20, lz: .20, rx: -.70, ry: 1.70, rz: -.20, le: 60, re: 70, py: -.44, spit: 16, lfz: .40, rfz: -.40, rfp: 40 }, 'out'], [.841, { wz: .06, lx: .62, ly: 1.20, lz: .20, rx: -.70, ry: 1.70, rz: -.20, le: 60, re: 70, py: -.44, spit: 16, lfz: .40, rfz: -.40, rfp: 40 }, 'lin'], [1.12, {}, 'io']] });
def('vesperia_picada', { hand: 'l', both: 1, hit: .66, aim: [.57, .74], trail: 1, side: 0, keys: [
  [.12, { py: -.50, spit: 34, lx: .50, ly: .70, lz: -.16, rx: -.50, ry: .70, rz: -.16, le: 40, re: 40, pyaw: 0, syaw: 0, hpit: -20 }, 'out'],
  [.18, { x3: .40, py: 0, spit: -6, lx: .70, ly: 1.60, lz: -.10, rx: -.70, ry: 1.60, rz: -.10, le: 60, re: 60, pyaw: 0, syaw: 0, hpit: -10, lfp: 60, rfp: 60 }, 'in'],
  [.50, { x3: 1.05, x1: 16, py: .02, spit: 4, lx: .62, ly: 2.06, lz: .10, rx: -.62, ry: 2.06, rz: .10, le: 60, re: 60, lr: 0, rr: 0, pyaw: 0, syaw: 0, hpit: 20, lfp: 60, rfp: 60, lfx: .07, rfx: -.07, lfz: -.24, rfz: -.36, lfy: .16, rfy: .28, jaw: 34 }, 'lin'],
  [.66, { x3: .52, x1: 34, py: .0, spit: 14, lx: .12, ly: 1.60, lz: .90, rx: -.12, ry: 1.60, rz: .90, le: 40, re: 40, pyaw: 0, syaw: 0, hpit: -6, lfp: 56, rfp: 56, lfx: .08, rfx: -.08, lfz: -.30, rfz: -.44, lfy: .14, rfy: .26, jaw: 40 }, 'in3'],
  [.82, { x3: 0, x1: 0, py: -.56, spit: 44, lx: .34, ly: .74, lz: .56, rx: -.34, ry: .74, rz: .56, pyaw: 0, syaw: 0, hpit: -10, lfz: .40, rfz: -.36, rfp: 40, jaw: 18 }, 'out'], [1.10, {}, 'io']] });

// ------------------------------------------------ Umbra: director de orquesta, gestos teatrales y sombras
// Batuta. Levanta la muñeca, corta el aire y recoge la mano con un rebote corto.
par('umbra', 'jab', { hand: 'l', recto: 1, hit: .12, aim: [.05, .20], trail: 1, keys: [
  [.055, { lx: .27, ly: 1.96, lz: .20, le: 28, lr: 14, lw: -13, rx: -.48, ry: 1.35, rz: .03, re: 60, syaw: 8, pyaw: -3, spit: -6, hrol: 11, py: .01, lfp: 21, rfp: 21 }, 'out'],
  [.093, { lx: .19, ly: 1.89, lz: .48, le: 32, lr: 30, lw: -5, rx: -.44, ry: 1.29, rz: -.05, syaw: -6, pyaw: -13, spit: -3, hrol: 10, pz: .08, lfp: 16, rfp: 24 }, 'in'],
  [.12, { lx: .05, ly: 1.61, lz: 1.00, le: 26, lr: 62, rx: -.44, ry: 1.39, rz: -.13, re: 54, rr: 4, syaw: -23, pyaw: -17, spit: 9, pz: .21, lfz: .39, rfp: 24, hrol: -5 }, 'lin'],
  [.168, { lx: .035, ly: 1.40, lz: .74, le: 29, lr: 67, lw: 15, rx: -.46, ry: 1.54, rz: -.08, re: 57, syaw: -22, pyaw: -15, spit: 12, pz: .19, lfz: .39, rfp: 25, hrol: -7 }, 'out'],
  [.235, { lx: .18, ly: 1.62, lz: .43, le: 42, lr: 29, rx: -.36, ry: 1.60, rz: .16, re: 54, spit: 1, syaw: -8, pz: .04, hrol: 5 }, 'io'], [.31, {}, 'io']],
  av: { lx: .24, ly: 2.26, lz: .02, le: 30, lr: 30, rx: -.50, ry: 1.30, rz: .10, re: 60, syaw: 14, pyaw: 4, spit: -12, pz: -.12, hpit: 6, hrol: 8 } });
// Telón. Una mano dibuja el arco de abajo arriba mientras la otra se repliega al pecho.
par('umbra', 'gancho', { hand: 'l', hit: .22, aim: [.13, .30], trail: 1, keys: [
  [.13, { lx: .83, ly: 1.19, lz: -.06, le: 69, lr: 14, rx: -.04, ry: 1.53, rz: .32, re: 43, syaw: 42, pyaw: 22, spit: -6, srol: -9, hyaw: -8, hrol: 12, px: .09, pz: -.05, x3: .025 }, 'out'],
  [.177, { lx: .78, ly: 1.43, lz: .48, le: 80, lr: 40, rx: -.22, ry: 1.41, rz: .44, re: 42, syaw: 11, pyaw: -12, spit: 2, pz: .11, lfz: .32, rfp: 23, x3: .055, hrol: 7 }, 'in'],
  [.22, { lx: .06, ly: 1.60, lz: .93, le: 90, lr: 78, rx: -.39, ry: 1.37, rz: .30, re: 50, syaw: -39, pyaw: -32, spit: 8, pz: .25, lfz: .43, rfp: 29, srol: -5, x3: .075, hrol: -8 }, 'lin'],
  [.329, { lx: -.59, ly: 1.91, lz: .30, le: 77, lr: 47, rx: -.54, ry: 1.27, rz: .08, re: 55, syaw: -65, pyaw: -43, spit: -6, srol: 9, pz: .20, px: -.13, lfz: .42, rfp: 30, hyaw: 11, hpit: -8, hrol: -15, x3: .04 }, 'out'],
  [.438, { lx: -.05, ly: 1.43, lz: .39, le: 50, lr: 19, rx: -.21, ry: 1.24, rz: .25, re: 47, syaw: -29, pyaw: -19, py: -.10, spit: 11, hpit: 8, px: -.04, pz: .045, hrol: -10 }, 'io'], [.54, {}, 'io']],
  av: { lx: .89, ly: 1.27, lz: -.24, le: 74, lr: 20, rx: .18, ry: 1.38, rz: .24, re: 48, syaw: 62, pyaw: 32, spit: -8, srol: -10, hyaw: 10, hrol: 10, pz: -.10 } });
// Caravana. Inclina la máscara al final de la reverencia y recoge el brazo bajo.
par('umbra', 'cuerpo', { hand: 'l', hit: .18, aim: [.08, .27], trail: 1, keys: [
  [.09, { lx: .30, ly: 2.00, lz: .01, le: 40, lr: 12, rx: -.35, ry: 1.10, rz: -.11, re: 40, spit: -10, syaw: 12, hpit: -8, hrol: 12, py: -.03, pz: -.04, x3: .06 }, 'out'],
  [.146, { lx: .29, ly: 1.53, lz: .57, le: 55, lr: 30, rx: -.46, ry: 1.29, rz: -.25, re: 49, spit: 12, syaw: -1, pyaw: -12, hpit: 4, py: -.14, lfz: .39, pz: .08, rfp: 25 }, 'in'],
  [.18, { lx: .06, ly: 1.08, lz: .96, le: 43, lr: 62, rx: -.43, ry: 1.59, rz: -.39, re: 62, rr: 7, spit: 42, hpit: 13, py: -.28, pz: .22, lfz: .48, rfz: -.31, rfp: 33, syaw: -16, pyaw: -13 }, 'lin'],
  [.275, { lx: -.04, ly: .82, lz: .68, le: 37, lr: 76, rx: -.46, ry: 1.62, rz: -.41, re: 64, rr: 0, spit: 53, hpit: 25, py: -.29, pz: .20, lfz: .48, rfz: -.31, rfp: 31, syaw: -24, pyaw: -17 }, 'out'],
  [.388, { lx: .13, ly: 1.06, lz: .44, le: 33, lr: 42, rx: -.37, ry: 1.36, rz: .03, re: 50, spit: 16, hpit: 18, py: -.11, pz: .03, lfz: .25, syaw: -11, hrol: -7 }, 'io'], [.48, {}, 'io']],
  av: { lx: .50, ly: 1.86, lz: -.24, le: 50, lr: 0, rx: -.40, ry: .96, rz: .10, re: 40, spit: -6, syaw: 26, pyaw: 10, hpit: -4, py: -.34, pz: -.12, srol: 10, hrol: -10 } });
// Ovación. El segundo brazo alcanza al primero en el aire y los dos bajan en una reverencia.
par('umbra', 'upper', { hand: 'l', hit: .32, aim: [.21, .39], trail: 1, keys: [
  [.19, { lx: .17, ly: .75, lz: .15, le: 24, lr: -12, rx: -.39, ry: 1.06, rz: -.04, re: 37, py: -.40, spit: 26, hpit: 22, hrol: -12, syaw: 25, pyaw: 6, pz: -.08, px: .06 }, 'out'],
  [.261, { lx: .14, ly: 1.00, lz: .57, le: 17, lr: -36, rx: -.57, ry: 1.21, rz: -.06, re: 55, rr: 5, py: -.23, spit: 14, pz: .12, syaw: 8, pyaw: -13, lfz: .32, px: -.14, hpit: 14, hrol: 5 }, 'in'],
  [.32, { lx: .05, ly: 1.65, lz: .87, le: 18, lr: -61, rx: -.74, ry: 1.48, rz: .04, re: 75, rr: 5, py: -.02, spit: -5, pz: .225, syaw: -26, pyaw: -22, lfz: .37, rfp: 29, hpit: -8, px: -.20, x3: .045 }, 'lin'],
  [.46, { lx: .24, ly: 2.21, lz: .22, le: 32, lr: -57, rx: -.65, ry: 1.98, rz: .11, re: 68, rr: -21, py: .04, spit: -17, hpit: -21, pz: .16, syaw: -12, pyaw: -11, lfz: .27, lfp: 28, rfp: 32, px: -.16, x3: .135 }, 'out'],
  [.555, { lx: .57, ly: 2.00, lz: .14, rx: -.53, ry: 2.14, rz: .16, le: 65, re: 61, lr: -36, rr: -33, spit: -9, py: .02, hpit: -13, hrol: 8, syaw: 0, pyaw: 0, pz: .035, x3: .10, lfp: 25, rfp: 29 }, 'io'],
  [.685, { lx: .42, ly: 1.31, lz: .20, rx: -.42, ry: 1.47, rz: .24, le: 41, re: 53, spit: 11, py: -.1, hpit: 13, hrol: 7, lfp: 18, rfp: 18 }, 'io'], [.76, {}, 'io']],
  av: { lx: .26, ly: .50, lz: -.02, le: 20, lr: -20, rx: -.62, ry: .86, rz: -.16, re: 40, py: -.58, spit: 40, hpit: 36, syaw: 32, pyaw: 10, pz: -.06 } });
def('umbra_rMazo', { golpe: 'mazo', hand: 'l', both: 1, wind: .82, hit: .97, aim: [.82, 1.08], trail: 1, side: 0, keys: [
  [.50, { lx: .74, ly: 1.90, lz: .10, rx: -.74, ry: 1.90, rz: .10, le: 70, re: 70, lr: 0, rr: 0, pyaw: 0, syaw: 0, spit: -10, pz: -.08, hpit: 4, lfp: 20, rfp: 20 }, 'io'],
  [.82, { lx: .56, ly: 2.30, lz: -.06, rx: -.56, ry: 2.30, rz: -.06, le: 70, re: 70, lr: 0, rr: 0, pyaw: 0, syaw: 0, spit: -22, pz: -.16, py: .06, hpit: 14, lfp: 30, rfp: 30 }, 'out'],
  [.97, { lx: .12, ly: 1.44, lz: .96, rx: -.12, ry: 1.44, rz: .96, le: 40, re: 40, pyaw: 0, syaw: 0, spit: 28, pz: .30, py: -.18, lfz: .44 }, 'in3'],
  [1.12, { lx: .40, ly: .80, lz: .62, rx: -.40, ry: .80, rz: .62, le: 40, re: 40, pyaw: 0, syaw: 0, spit: 54, pz: .30, py: -.34, lfz: .44, hpit: 20 }, 'out'], [1.72, {}, 'io']] });
def('umbra_telon', { hand: 'l', both: 1, hit: .60, aim: [.50, .68], trail: 1, side: 0, keys: [
  [.22, { lx: .84, ly: 1.96, lz: .16, rx: -.84, ry: 1.96, rz: .16, le: 70, re: 70, lr: 0, rr: 0, pyaw: 0, syaw: 0, spit: -14, hpit: -10, py: .04, lfp: 30, rfp: 30 }, 'out'],
  [.48, { lx: .66, ly: 2.30, lz: -.02, rx: -.66, ry: 2.30, rz: -.02, le: 70, re: 70, lr: 0, rr: 0, pyaw: 0, syaw: 0, spit: -22, hpit: 6, py: .06, pz: -.08, lfp: 36, rfp: 36 }, 'io'],
  [.60, { lx: .11, ly: 1.62, lz: .92, rx: -.11, ry: 1.62, rz: .92, le: 40, re: 40, pyaw: 0, syaw: 0, spit: 24, pz: .30, py: -.18, lfz: .44 }, 'in3'],
  [.76, { lx: .50, ly: .70, lz: .50, rx: -.50, ry: .70, rz: .50, le: 40, re: 40, pyaw: 0, syaw: 0, spit: 60, hpit: 34, pz: .28, py: -.36, lfz: .44 }, 'out'], [1.14, {}, 'io']] });

// ------------------------------------------------ Tizon: con la izquierda pega con la calabaza (cal 1 = pegada al puño), con la derecha marca con la herradura
// Cabezazo y herraje. La calabaza muerde al llegar. La herradura entra de frente y se recoge en seco.
dispar('tizon', 'jab', { hand: 'l', recto: 1, g: .17, hit: .135, aim: [.06, .22], trail: 1, keys: [
  [.065, { lx: .34, ly: 1.35, lz: .12, le: 33, lr: 115, cal: .88, syaw: 20, pyaw: 2, spit: 6, pz: -.05, jaw: 8, rx: -.20, ry: 1.43, rz: .38 }, 'out'],
  [.105, { lx: .24, ly: 1.44, lz: .45, le: 29, lr: 93, cal: 1, syaw: 7, pyaw: -14, spit: 9, pz: .035, lfz: .34, jaw: 22, rx: -.20, ry: 1.45, rz: .34 }, 'in'],
  [.135, { lx: .08, ly: 1.57, lz: .83, le: 32, lr: 77, cal: 1, syaw: -24, pyaw: -21, spit: 14, pz: .15, lfz: .41, rfp: 15, jaw: 34, hpit: -5, rx: -.21, ry: 1.43, rz: .31 }, 'lin'],
  [.193, { lx: .11, ly: 1.48, lz: .68, le: 33, lr: 83, cal: 1, syaw: -21, pyaw: -20, spit: 16, pz: .14, lfz: .40, rfp: 13, jaw: 5, rx: -.25, ry: 1.40, rz: .30 }, 'out'],
  [.281, { lx: .35, ly: 1.21, lz: .33, le: 37, lr: 141, cal: .35, syaw: -7, pyaw: -17, spit: 10, pz: .025, jaw: 13, cgi: 12 }, 'io'], [.37, {}, 'io']],
  av: { lx: .42, ly: 1.50, lz: -.10, le: 60, lr: 90, cal: 1, syaw: 36, pyaw: 14, pz: -.14, spit: -2, srol: 6, jaw: 30, rx: -.12, ry: 1.48, rz: .52 } },
{ hand: 'l', recto: 1, hit: .12, aim: [.05, .20], trail: 1, keys: [
  [.05, { lx: .30, ly: 1.53, lz: .16, le: 44, lr: 37, syaw: 24, pyaw: 11, spit: 5, pz: -.026, rx: -.33, ry: 1.22, rz: .30, rr: 151 }, 'out'],
  [.094, { lx: .17, ly: 1.56, lz: .57, le: 38, lr: 70, syaw: 2, pyaw: -10, spit: 9, pz: .08, lfz: .33, rx: -.34, ry: 1.23, rz: .26, rr: 148 }, 'in'],
  [.12, { lx: .03, ly: 1.62, lz: .98, le: 33, lr: 104, syaw: -31, pyaw: -21, spit: 13, pz: .205, lfz: .41, rfp: 12, srol: -4, jaw: 18, rx: -.35, ry: 1.21, rz: .22, rr: 154 }, 'lin'],
  [.164, { lx: .09, ly: 1.58, lz: .74, le: 43, lr: 81, syaw: -24, pyaw: -19, spit: 15, pz: .18, lfz: .40, srol: -4, jaw: 10, rx: -.33, ry: 1.18, rz: .23, rr: 153 }, 'out'],
  [.225, { lx: .27, ly: 1.41, lz: .32, le: 29, lr: 56, syaw: -4, pyaw: -6, spit: 9, pz: .04, rx: -.29, ry: 1.23, rz: .29, rr: 159 }, 'out'], [.30, {}, 'io']],
  av: { lx: .54, ly: 1.62, lz: -.18, le: 78, lr: 40, syaw: 42, pyaw: 22, pz: -.15, spit: 0, srol: 7, jaw: 12 } });
// Calabazazo. El peso arrastra al hombro. La otra mano corta el arco con el canto de hierro.
dispar('tizon', 'gancho', { hand: 'l', g: .13, hit: .23, aim: [.13, .30], trail: 1, keys: [
  [.13, { lx: .71, ly: 1.22, lz: -.09, le: 67, lr: 73, cal: 1, syaw: 43, pyaw: 21, spit: 7, srol: 12, pz: -.06, py: -.18, jaw: 22, rx: -.21, ry: 1.40, rz: .34, re: 31 }, 'out'],
  [.181, { lx: .75, ly: 1.43, lz: .42, le: 82, lr: 70, cal: 1, syaw: 21, pyaw: -12, spit: 11, pz: .08, lfz: .36, rfp: 13, jaw: 34, rx: -.24, ry: 1.40, rz: .28, re: 39 }, 'in'],
  [.23, { lx: .11, ly: 1.60, lz: .78, le: 89, lr: 84, cal: 1, syaw: -35, pyaw: -28, spit: 13, pz: .16, lfz: .43, rfp: 25, srol: -7, jaw: 38, rx: -.33, ry: 1.33, rz: .08, re: 50 }, 'lin'],
  [.353, { lx: -.53, ly: 1.41, lz: .42, le: 77, lr: 86, cal: 1, syaw: -64, pyaw: -41, spit: 21, pz: .19, lfz: .43, rfp: 21, srol: -14, jaw: 8, rx: -.41, ry: 1.22, rz: -.09, re: 53 }, 'out'],
  [.482, { lx: .05, ly: 1.09, lz: .31, le: 48, lr: 132, cal: .55, syaw: -28, pyaw: -24, spit: 17, pz: .06, py: -.23, lfz: .36, srol: -6, jaw: 15, cgi: -18 }, 'io'], [.60, {}, 'io']],
  av: { lx: .92, ly: 1.44, lz: -.38, le: 84, lr: 60, cal: 1, syaw: 60, pyaw: 30, spit: 0, srol: 15, pz: -.12, py: -.12, jaw: 40, rx: -.14, ry: 1.46, rz: .46 } },
{ hand: 'l', hit: .205, aim: [.12, .28], trail: 1, keys: [
  [.11, { lx: .60, ly: 1.60, lz: .06, le: 81, lr: 18, syaw: 34, pyaw: 13, py: -.17, spit: 9, srol: 11, pz: -.03, jaw: 13, rx: -.36, ry: 1.20, rz: .35, rr: 145 }, 'out'],
  [.161, { lx: .62, ly: 1.65, lz: .49, le: 89, lr: 59, syaw: 9, pyaw: -17, spit: 11, pz: .125, lfz: .39, rfp: 19, jaw: 22, rx: -.33, ry: 1.24, rz: .21, rr: 149 }, 'in'],
  [.205, { lx: .05, ly: 1.63, lz: .91, le: 96, lr: 88, syaw: -38, pyaw: -29, spit: 15, pz: .255, lfz: .43, rfp: 26, srol: -8, jaw: 24, rx: -.32, ry: 1.19, rz: .15, rr: 155 }, 'lin'],
  [.279, { lx: -.34, ly: 1.40, lz: .54, le: 79, lr: 94, syaw: -57, pyaw: -38, spit: 21, pz: .24, lfz: .43, rfp: 19, srol: -11, jaw: 13, rx: -.31, ry: 1.16, rz: .18, rr: 156 }, 'out'],
  [.383, { lx: .08, ly: 1.32, lz: .40, le: 46, lr: 73, syaw: -15, pyaw: -17, spit: 16, pz: .07, lfz: .36, jaw: 8 }, 'io'], [.49, {}, 'io']],
  av: { lx: .94, ly: 1.64, lz: -.18, le: 92, lr: 20, syaw: 56, pyaw: 26, srol: 16, pz: -.12, spit: 0, jaw: 20 } });
// Bolazo. La calabaza llega desde la rodilla. La herradura marca a la altura de las costillas.
dispar('tizon', 'cuerpo', { hand: 'l', g: .25, hit: .18, aim: [.08, .28], trail: 1, keys: [
  [.09, { lx: .43, ly: .81, lz: -.20, le: 19, lr: 67, cal: 1, syaw: 29, pyaw: 14, py: -.30, spit: 30, srol: 13, pz: -.08, jaw: 15, rx: -.25, ry: 1.27, rz: .35 }, 'out'],
  [.143, { lx: .34, ly: .78, lz: .36, le: 18, lr: 54, cal: 1, syaw: 14, pyaw: -10, py: -.41, spit: 31, srol: 15, pz: .045, jaw: 26, lfz: .42, rfp: 14, rx: -.31, ry: 1.21, rz: .27 }, 'in'],
  [.18, { lx: .10, ly: 1.00, lz: .80, le: 25, lr: 60, cal: 1, syaw: -24, pyaw: -19, py: -.37, spit: 29, pz: .19, lfz: .51, rfp: 23, srol: 9, jaw: 36, rx: -.37, ry: 1.12, rz: .07, re: 44 }, 'lin'],
  [.263, { lx: -.08, ly: 1.27, lz: .64, le: 33, lr: 79, cal: 1, syaw: -38, pyaw: -24, py: -.29, spit: 22, pz: .18, lfz: .51, rfp: 17, srol: 2, jaw: 9, rx: -.38, ry: 1.14, rz: .02, re: 42 }, 'out'],
  [.37, { lx: .19, ly: 1.18, lz: .32, le: 36, lr: 139, cal: .46, syaw: -18, pyaw: -19, py: -.21, spit: 15, pz: .04, lfz: .36, jaw: 16 }, 'io'], [.48, {}, 'io']],
  av: { lx: .56, ly: .72, lz: -.52, le: 20, lr: 40, cal: 1, syaw: 44, pyaw: 22, py: -.44, spit: 34, srol: 16, pz: -.12, jaw: 34, hpit: -6, rx: -.22, ry: 1.30, rz: .46 } },
{ hand: 'l', hit: .155, aim: [.06, .25], trail: 1, keys: [
  [.075, { lx: .32, ly: 1.08, lz: .15, le: 28, lr: 29, syaw: 19, pyaw: 7, py: -.24, spit: 18, srol: 9, rx: -.37, ry: 1.24, rz: .28, rr: 148 }, 'out'],
  [.126, { lx: .21, ly: 1.04, lz: .56, le: 34, lr: 55, syaw: 5, pyaw: -10, py: -.32, spit: 22, pz: .115, srol: 10, rx: -.34, ry: 1.21, rz: .22, rr: 154 }, 'in'],
  [.155, { lx: .07, ly: 1.11, lz: .92, le: 45, lr: 87, syaw: -26, pyaw: -19, py: -.30, spit: 24, pz: .24, lfz: .44, rfp: 14, srol: 9, hpit: -8, jaw: 19, rx: -.31, ry: 1.20, rz: .19, rr: 159 }, 'lin'],
  [.20, { lx: .04, ly: 1.10, lz: .83, le: 48, lr: 96, syaw: -31, pyaw: -22, py: -.31, spit: 26, pz: .25, lfz: .44, rfp: 14, srol: 8, jaw: 12, rx: -.32, ry: 1.20, rz: .22, rr: 156 }, 'out'],
  [.268, { lx: .27, ly: 1.18, lz: .33, le: 32, lr: 53, syaw: -5, pyaw: -6, py: -.19, spit: 14, pz: .06, jaw: 8 }, 'out'], [.35, {}, 'io']],
  av: { lx: .54, ly: .98, lz: -.10, le: 26, lr: 30, syaw: 40, pyaw: 18, py: -.42, spit: 28, srol: 15, pz: -.10, hpit: -8, jaw: 16 } });
// Cosecha. La izquierda levanta y vuelve a abrazar la calabaza. El hierro sube pegado al torso.
dispar('tizon', 'upper', { hand: 'l', g: .13, hit: .33, aim: [.21, .40], trail: 1, keys: [
  [.19, { lx: .35, ly: .68, lz: .01, le: 21, lr: 49, cal: 1, py: -.49, spit: 33, syaw: 26, pyaw: 11, srol: 10, hpit: -8, jaw: 18, pz: -.09, rx: -.26, ry: 1.09, rz: .34 }, 'out'],
  [.268, { lx: .22, ly: .94, lz: .45, le: 14, lr: 3, cal: 1, py: -.29, spit: 18, pz: .05, syaw: 11, pyaw: -9, lfz: .36, rfp: 21, jaw: 30, px: -.15, rx: -.32, ry: 1.10, rz: .23 }, 'in'],
  [.33, { lx: .07, ly: 1.48, lz: .72, le: 18, lr: -28, cal: 1, py: -.035, spit: 1, pz: .155, x3: .045, syaw: -27, pyaw: -21, lfz: .365, rfp: 31, jaw: 39, px: -.22, rx: -.40, ry: 1.10, rz: .03 }, 'lin'],
  [.454, { lx: -.10, ly: 2.04, lz: .44, le: 26, lr: -45, cal: 1, py: .05, spit: -15, hpit: -15, pz: .16, x3: .14, syaw: -41, pyaw: -28, lfz: .31, lfy: .08, lfp: 26, rfy: .06, rfp: 40, jaw: 18, px: -.20, rx: -.47, ry: 1.07, rz: -.12 }, 'out'],
  [.578, { lx: .24, ly: 1.58, lz: .34, le: 34, lr: 32, cal: .84, py: -.10, spit: 9, pz: .08, syaw: -23, pyaw: -18, lfz: .32, rfp: 17, jaw: 30, px: -.09, rx: -.30, ry: 1.23, rz: .21 }, 'in'],
  [.66, { py: -.27, spit: 23, cal: .23, lx: .34, ly: 1.14, lz: .27, le: 28, lr: 127, jaw: 11 }, 'out'], [.82, {}, 'io']],
  av: { lx: .40, ly: .54, lz: -.26, le: 16, lr: 20, cal: 1, py: -.60, spit: 40, syaw: 38, pyaw: 14, srol: 14, pz: -.10, hpit: -10, jaw: 30, rx: -.36, ry: .86, rz: .16 } },
{ hand: 'l', hit: .30, aim: [.19, .36], trail: 1, keys: [
  [.17, { lx: .30, ly: .83, lz: .11, le: 17, lr: -7, syaw: 27, pyaw: 10, py: -.41, spit: 24, pz: -.06, srol: 13, jaw: 12, rx: -.36, ry: 1.02, rz: .33, rr: 142 }, 'out'],
  [.242, { lx: .21, ly: 1.01, lz: .51, le: 16, lr: -31, syaw: 9, pyaw: -12, py: -.24, spit: 17, pz: .12, lfz: .35, rfp: 17, jaw: 22, px: -.13, rx: -.37, ry: 1.12, rz: .22, rr: 152 }, 'in'],
  [.30, { lx: .05, ly: 1.63, lz: .82, le: 15, lr: -71, syaw: -31, pyaw: -27, py: -.015, spit: -2, pz: .235, x3: .04, lfz: .39, rfp: 33, jaw: 27, px: -.18, rx: -.36, ry: 1.19, rz: .17, rr: 161 }, 'lin'],
  [.406, { lx: .02, ly: 2.11, lz: .46, le: 15, lr: -88, syaw: -42, pyaw: -32, py: .04, spit: -14, hpit: -16, pz: .22, x3: .075, lfz: .36, rfp: 37, jaw: 24, px: -.17, rx: -.32, ry: 1.21, rz: .23, rr: 157 }, 'out'],
  [.543, { lx: .21, ly: 1.54, lz: .36, le: 26, lr: 4, syaw: -18, pyaw: -12, py: -.16, spit: 14, pz: .065, lfz: .32, rfp: 12, jaw: 13, px: -.06 }, 'io'], [.66, {}, 'io']],
  av: { lx: .42, ly: .60, lz: -.12, le: 18, lr: -20, syaw: 42, pyaw: 16, py: -.56, spit: 30, srol: 16, pz: -.08, hpit: -10, jaw: 16 } });
// la levanta con las dos manos y la estrella hacia abajo
def('tizon_rMazo', { golpe: 'mazo', hand: 'l', both: 1, junto: 1, g: .10, wind: .82, hit: .98, aim: [.82, 1.10], trail: 1, side: 0, keys: [
  [.46, { lx: .13, ly: 2.02, lz: .22, rx: -.17, ry: 2.06, rz: .24, le: 70, re: 70, lr: 20, rr: 20, cal: 1, pyaw: 0, syaw: 0, spit: -10, pz: -.08, hpit: 6, jaw: 30 }, 'io'], [.82, { lx: .11, ly: 2.24, lz: -.02, rx: -.17, ry: 2.30, rz: .02, le: 70, re: 70, lr: 20, rr: 20, cal: 1, pyaw: 0, syaw: 0, spit: -22, pz: -.16, py: .03, hpit: 12, jaw: 46, lfp: 14, rfp: 14 }, 'out'],
  [.98, { lx: .08, ly: 1.40, lz: .84, rx: -.14, ry: 1.46, rz: .88, le: 40, re: 40, cal: 1, pyaw: 0, syaw: 0, spit: 28, pz: .30, py: -.20, lfz: .44, jaw: 50 }, 'in'], [1.12, { lx: .10, ly: .78, lz: .72, rx: -.16, ry: .86, rz: .76, le: 30, re: 30, cal: 1, pyaw: 0, syaw: 0, spit: 50, pz: .30, py: -.38, lfz: .44, hpit: 12, jaw: 20 }, 'out'], [1.74, {}, 'io']] });
// la avienta: la calabaza sale de la mano a los .88 s (js/furia.js y js/fight.js la hacen volar)
def('tizon_lanza', { hand: 'l', libre: 1, wind: .80, hit: 1.12, side: 0, keys: [
  [.30, { lx: .44, ly: 1.24, lz: .02, le: 50, lr: 90, cal: 1, syaw: 26, pyaw: 10, spit: 4, jaw: 24, rx: -.16, ry: 1.52, rz: .56, re: 20 }, 'io'], [.64, { lx: .62, ly: 1.64, lz: -.32, le: 66, lr: 60, cal: 1, syaw: 50, pyaw: 26, spit: -8, srol: 12, pz: -.16, jaw: 40, rx: -.04, ry: 1.58, rz: .64, re: 20, rr: 80 }, 'io'],
  [.80, { lx: .64, ly: 1.72, lz: -.42, le: 68, lr: 60, cal: 1, syaw: 58, pyaw: 30, spit: -12, srol: 14, pz: -.20, jaw: 48, rx: -.02, ry: 1.56, rz: .66, re: 20, rr: 80, rfp: 10 }, 'out'], [.90, { lx: .10, ly: 1.74, lz: .82, le: 44, lr: 70, cal: 1, syaw: -30, pyaw: -22, spit: 20, pz: .26, lfz: .50, jaw: 40, rx: -.42, ry: 1.30, rz: .06, re: 40 }, 'in'],
  [1.04, { lx: -.26, ly: 1.12, lz: .66, le: 40, lr: 70, cal: 1, syaw: -54, pyaw: -34, spit: 38, pz: .30, lfz: .50, rx: -.50, ry: 1.24, rz: -.10, re: 50, rfp: 24 }, 'out'], [1.56, { lx: .22, ly: 1.20, lz: .46, le: 14, lr: 120, spit: 8 }, 'io']] });
// la llama con la mano y la recibe cuando vuelve
def('tizon_atrapa', { hand: 'l', libre: 1, wind: .80, hit: .92, side: 0, keys: [
  [.24, { lx: .34, ly: 1.44, lz: .60, le: 24, lr: -60, cal: 1, syaw: -8, pyaw: -12, spit: 2, rx: -.30, ry: 1.20, rz: .20 }, 'out'], [.44, { lx: .32, ly: 1.66, lz: .40, le: 24, lr: -70, cal: 1, syaw: 4, pyaw: -6, spit: -4, rx: -.30, ry: 1.20, rz: .20 }, 'io'], [.62, { lx: .32, ly: 1.44, lz: .62, le: 24, lr: -60, cal: 1, syaw: -8, pyaw: -12, spit: 4, rx: -.30, ry: 1.20, rz: .20 }, 'io'],
  [.92, { lx: .24, ly: 1.70, lz: .66, le: 24, lr: -60, cal: 1, syaw: -14, pyaw: -14, spit: 4, pz: .08, rx: -.32, ry: 1.18, rz: .14 }, 'io'], [1.12, { lx: .32, ly: 1.62, lz: .26, le: 24, lr: 0, cal: 1, syaw: 20, pyaw: 2, spit: -10, pz: -.12, jaw: 30, rx: -.34, ry: 1.18, rz: .10 }, 'out'], [1.62, {}, 'io']] });
// se burla: la hace girar en la punta del guante
def('tizon_provoca', { still: 1, keys: [
  [.26, { lx: .30, ly: 1.46, lz: .40, le: 26, lr: -40, cal: 1, spit: -2, rx: -.46, ry: 1.06, rz: .06, re: 60, hrol: 0 }, 'out'], [.44, { lx: .28, ly: 1.60, lz: .40, le: 26, lr: -40, cal: 1, cgi: 200, spit: -5, rx: -.48, ry: 1.04, rz: .02, re: 66, hrol: 0 }, 'io'], [1.0, { lx: .28, ly: 1.62, lz: .40, le: 26, lr: -40, cal: 1, cgi: 1080, spit: -5, srol: 3, rx: -.48, ry: 1.04, rz: .02, re: 66, hrol: 8 }, 'out'], [1.001, { lx: .28, ly: 1.62, lz: .40, le: 26, lr: -40, cal: 1, cgi: 0, spit: -5, srol: 3, rx: -.48, ry: 1.04, rz: .02, re: 66, hrol: 8 }, 'lin'], [1.45, {}, 'io']] });
// alza la cabeza como trofeo y ella ruge
def('tizon_rugido', { still: 1, keys: [
  [.28, { py: -.22, spit: 26, hpit: 14, lx: .22, ly: 1.04, lz: .40, le: 10, lr: 150, rx: -.28, ry: 1.02, rz: .36, re: 30, shrug: 8 }, 'io'], [.52, { py: .02, spit: -14, hpit: 6, hyaw: -8, pyaw: -6, syaw: 0, lx: .34, ly: 2.02, lz: .22, le: 40, lr: 20, cal: 1, rx: -.62, ry: 1.10, rz: .10, re: 50, jaw: 40, shrug: 8, lfp: 8, rfp: 8 }, 'back'],
  [.90, { py: .0, spit: -11, hpit: 16, hrol: -9, hyaw: -10, pyaw: -6, syaw: 0, lx: .35, ly: 2.00, lz: .26, le: 40, lr: 20, cal: 1, rx: -.64, ry: 1.12, rz: .12, re: 50, jaw: 30, shrug: 8 }, 'io'], [1.28, { py: .0, spit: -9, hpit: 18, hrol: 7, hyaw: -6, pyaw: -6, syaw: 0, lx: .34, ly: 2.00, lz: .27, le: 40, lr: 20, cal: 1, rx: -.62, ry: 1.10, rz: .14, re: 50, jaw: 34, shrug: 8 }, 'io'], [1.70, {}, 'io']] });
// en los menus: la hace girar en el puño y se la presenta a quien mira
def('tizon_saluda', { still: 1, keys: [
  [.26, { lx: .27, ly: 1.34, lz: .42, le: 18, lr: 100, cal: .6, spit: 5, jaw: 6, rx: -.34, ry: 1.16, rz: .26, re: 40 }, 'io'], [.52, { lx: .33, ly: 1.60, lz: .46, le: 44, lr: 20, cal: 1, cgi: 120, spit: -2, pyaw: -8, jaw: 10, rx: -.44, ry: 1.06, rz: .10, re: 60 }, 'out'], [.86, { lx: .34, ly: 1.63, lz: .47, le: 48, lr: 20, cal: 1, cgi: 360, spit: -4, pyaw: -8, hpit: 4, hrol: -8, jaw: 40, rx: -.46, ry: 1.05, rz: .08, re: 62, shrug: 4 }, 'out'],
  [.861, { lx: .34, ly: 1.63, lz: .47, le: 48, lr: 20, cal: 1, cgi: 0, spit: -4, pyaw: -8, hpit: 4, hrol: -8, jaw: 40, rx: -.46, ry: 1.05, rz: .08, re: 62, shrug: 4 }, 'lin'], [1.75, { lx: .34, ly: 1.62, lz: .47, le: 48, lr: 20, cal: 1, cgi: 0, spit: -3, pyaw: -6, hpit: 6, hrol: 6, hyaw: -4, jaw: 26, rx: -.46, ry: 1.05, rz: .10, re: 62, shrug: 3 }, 'io'], [2.25, {}, 'io']] });
def('tizon_invoca', { still: 1, keys: [
  [.45, { py: -.12, spit: 12, hpit: 10, lx: .20, ly: 1.24, lz: .42, le: 14, lr: 150, rx: -.18, ry: 1.30, rz: .44, re: 30, pyaw: 0, syaw: 0 }, 'io'], [.85, { py: .04, spit: -16, hpit: 8, lx: .28, ly: 2.12, lz: .16, le: 40, lr: 0, cal: 1, rx: -.46, ry: 2.06, rz: .14, re: 60, rr: -30, pyaw: 0, syaw: 0, jaw: 40, shrug: 12, lfp: 12, rfp: 12 }, 'back'],
  [1.65, { py: .05, spit: -18, hpit: 12, lx: .30, ly: 2.14, lz: .14, le: 40, lr: 0, cal: 1, rx: -.50, ry: 2.10, rz: .12, re: 60, rr: -30, pyaw: 0, syaw: 0, jaw: 40, shrug: 12, lfp: 12, rfp: 12 }, 'io'], [2.0, {}, 'io']] });
def('tizon_victoria', { hold: 1, still: 1, keys: [
  [.35, { py: -.24, spit: 24, hpit: 10, lx: .20, ly: 1.10, lz: .38, le: 10, lr: 150, rx: -.24, ry: 1.10, rz: .36 }, 'io'], [.75, { py: .02, spit: -14, hpit: 10, pyaw: 0, syaw: 0, lx: .30, ly: 2.14, lz: .16, le: 40, lr: 0, cal: 1, rx: -.44, ry: 2.20, rz: .08, re: 60, rr: 20, jaw: 40, shrug: 14, lfp: 10, rfp: 10 }, 'back'],
  [1.5, { py: .0, spit: -12, hpit: 14, pyaw: 0, syaw: 0, lx: .32, ly: 2.12, lz: .18, le: 40, lr: 0, cal: 1, cgi: 360, rx: -.46, ry: 2.18, rz: .10, re: 60, rr: 20, jaw: 36, shrug: 14 }, 'io'], [1.501, { py: .0, spit: -12, hpit: 14, pyaw: 0, syaw: 0, lx: .32, ly: 2.12, lz: .18, le: 40, lr: 0, cal: 1, cgi: 0, rx: -.46, ry: 2.18, rz: .10, re: 60, rr: 20, jaw: 36, shrug: 14 }, 'lin'],
  [2.4, { py: -.02, spit: -4, hpit: 0, hrol: 6, pyaw: -8, syaw: 0, lx: .175, ly: 1.24, lz: .37, le: 8, lr: 165, rx: -.44, ry: 1.02, rz: .04, re: 60, jaw: 14 }, 'io'], [60, { py: -.02, spit: -4, hpit: 0, hrol: 6, pyaw: -8, syaw: 0, lx: .175, ly: 1.24, lz: .37, le: 8, lr: 165, rx: -.44, ry: 1.02, rz: .04, re: 60, jaw: 14 }, 'lin']] });
// combos: la rueda por la lona como bola de boliche; marca tres veces con la herradura; manda los anillos
def('tizon_boliche', { hand: 'l', libre: 1, hit: .34, side: -1, keys: [
  [.15, { lx: .44, ly: .84, lz: -.40, le: 20, lr: 40, cal: 1, syaw: 34, pyaw: 14, py: -.34, spit: 38, srol: 10, pz: -.06, rx: -.40, ry: 1.20, rz: .20, re: 40, jaw: 16 }, 'out'], [.28, { lx: .16, ly: .42, lz: .72, le: 14, lr: 60, cal: 1, syaw: -20, pyaw: -18, py: -.64, spit: 56, pz: .24, lfz: .62, rfz: -.44, rfp: 44, rx: -.56, ry: 1.16, rz: -.24, re: 60, jaw: 30 }, 'in'],
  [.44, { lx: .06, ly: .92, lz: .82, le: 14, lr: 40, cal: 1, syaw: -30, pyaw: -20, py: -.58, spit: 46, pz: .26, lfz: .62, rfz: -.44, rfp: 44, rx: -.58, ry: 1.22, rz: -.26, re: 60 }, 'out'], [.80, { lx: .22, ly: 1.24, lz: .52, le: 14, lr: 60, cal: 1, py: -.24, spit: 16 }, 'io'], [1.0, {}, 'io']] });
def('tizon_herrar', { hand: 'r', hit: .16, aim: [.08, .24], trail: 1, side: 1, keys: [
  [.09, { rx: -.62, ry: 1.80, rz: .02, re: 74, rr: 20, syaw: -30, pyaw: -10, spit: -4, srol: -8, pz: -.03 }, 'out'], [.16, { rx: -.03, ry: 1.60, rz: .94, re: 50, rr: 90, syaw: 34, pyaw: 20, spit: 20, pz: .24, rfz: .30, srol: 6, jaw: 26 }, 'in'], [.22, { rx: .06, ry: 1.42, rz: .86, re: 50, rr: 90, syaw: 42, pyaw: 24, spit: 24, pz: .24, rfz: .30, srol: 8, jaw: 16 }, 'out'], [.46, {}, 'io']] });
def('tizon_aros', { hand: 'l', both: 1, libre: 1, hit: .40, side: 0, keys: [
  [.24, { lx: .52, ly: 1.80, lz: .10, le: 50, lr: 0, cal: 1, rx: -.66, ry: 1.90, rz: .06, re: 70, rr: 0, pyaw: 0, syaw: 0, spit: -14, py: .02, pz: -.06, jaw: 34, lfp: 14, rfp: 14 }, 'back'], [.42, { lx: .58, ly: 1.66, lz: .20, le: 54, lr: 0, cal: 1, rx: -.10, ry: 1.62, rz: .86, re: 40, rr: 80, pyaw: 4, syaw: 12, spit: 14, pz: .16, lfz: .40, jaw: 44 }, 'in'],
  [1.10, { lx: .58, ly: 1.64, lz: .22, le: 54, lr: 0, cal: 1, rx: -.12, ry: 1.60, rz: .84, re: 40, rr: 80, pyaw: 4, syaw: 12, spit: 16, pz: .16, lfz: .40, jaw: 40 }, 'io'], [1.40, {}, 'io']] });

// ------------------------------------------------ nombres y peso de cada golpe: [nombre, daño, aguante]
// levanta la calabaza: el caballo la ve y entra por ese lado
for (const [q, f] of [['I', 1], ['D', -1]]) def('tizon_silba' + q, { hand: 'l', libre: 1, wind: 1.20, hit: 1.42, side: -f, keys: [
  [.34, { py: -.12, spit: 10, lx: .20, ly: 1.30, lz: .42, le: 14, lr: 120, cal: .5, rx: -.32, ry: 1.24, rz: .28, jaw: 8, syaw: 6 * f }, 'io'], [.62, { py: .03, spit: -12, hpit: -8, pyaw: 6 * f, syaw: 12 * f, lx: .40, ly: 2.12, lz: .10, le: 40, lr: 0, cal: 1, rx: -.44, ry: 1.02, rz: .08, re: 52, jaw: 44, hyaw: 6 * f }, 'back'],
  [1.20, { py: .03, spit: -10, hpit: -4, pyaw: 6 * f, syaw: 14 * f, lx: .44, ly: 2.14, lz: .06, le: 40, lr: 0, cal: 1, rx: -.46, ry: 1.02, rz: .06, re: 52, jaw: 38, hyaw: 4 * f }, 'io'], [1.34, { py: -.14, spit: 22, pz: -.10, syaw: -18 * f, pyaw: -8 * f, lx: .16, ly: 1.40, lz: .78, le: 30, lr: 40, cal: 1, rx: -.46, ry: 1.12, rz: -.08, re: 52, jaw: 28 }, 'in3'], [1.66, { py: -.14, spit: 20, pz: -.12, syaw: -22 * f, pyaw: -10 * f, lx: .14, ly: 1.28, lz: .66, le: 24, lr: 70, cal: .8, rx: -.46, ry: 1.12, rz: -.08, re: 52, jaw: 14 }, 'out'], [2.15, {}, 'io']] });
export const GOLPES = {
  lobo: { jab: ['Zarpazo', .95, 1], gancho: ['Garra cruzada', 1.04, 1], cuerpo: ['Desgarre', 1.05, 1], upper: ['Salto de luna', 1, 1] },
  momia: { jab: ['Vendazo', 1.20, 1.1], gancho: ['Mazo de piedra', 1.18, 1.1], cuerpo: ['Empujón de tumba', 1.22, 1.1], upper: ['Alzamiento', 1.08, 1] },
  galvano: { jab: ['Pistón', 1.12, 1], gancho: ['Viga', 1.14, 1], cuerpo: ['Taladro', 1.16, 1], upper: ['Grúa', 1.08, 1] },
  farol: { jab: ['Aletazo', 1, .9], gancho: ['Coletazo', 1.22, 1.1], cuerpo: ['Embestida', 1.24, 1.1], upper: ['Salto abisal', 1.02, 1] },
  vesperia: { jab: ['Aguijón', .92, .9], gancho: ['Abanico', 1, .9], cuerpo: ['Reverencia', 1, .9], upper: ['Vuelo', 1, .95] },
  umbra: { jab: ['Batuta', 1, 1], gancho: ['Telón', 1.04, 1], cuerpo: ['Caravana', 1.12, 1], upper: ['Ovación', 1.02, 1] },
  tizon: { jab: ['Cabezazo y herraje', 1.04, 1], gancho: ['Calabazazo', 1.10, 1.1], cuerpo: ['Bolazo', 1.12, 1], upper: ['Cosecha', 1.06, 1] }
};

// ------------------------------------------------ rastro y marca de cada quien
// c = { fx, A quien pega, s lado (-1 izquierda), sd mano, t golpe, h segundos hasta el impacto, T() blanco, en(t, fn) programa algo }
const barre = (c, o) => c.fx.tajo(c.A, { a0: -1.75 * c.s, a1: 1.35 * c.s, r: .98, y0: 1.52, y1: 1.60, life: .24, ...o });
export const ESTILO = {
  lobo: {
    sale(c) { if (c.t === 'gancho' || c.t === 'upper') c.fx.trail(c.A, c.sd, c.A.ch.guaC || '#cfe0ff', .008, c.A.garras(c.sd), .072); },
    pega(c, p, k) { if (c.t === 'gancho' || c.t === 'upper') c.fx.claws(p, c.s, '#dfe6f5', .24, k > 1 ? .7 : .45, .16); }
  },
  momia: {
    sale(c) {
      if (c.t === 'jab') { c.en(Math.max(0, c.h - .085), () => { S.whip('momia'); c.fx.lash(() => c.A.handPos(c.sd), c.T, .32); }); return; }
      if (c.t !== 'cuerpo') c.fx.trail(c.A, c.sd, c.A.ch.guaC || '#d9b46a', .060, null, .085);
      if (c.t === 'gancho') c.en(Math.max(0, c.h - .07), () => barre(c, { col: '#c99a4a', w: .10, b: .23, life: .18 }));
      if (c.t === 'upper') c.en(Math.max(0, c.h - .12), () => c.fx.puff(V(c.A.root.position.x, .1, c.A.root.position.z + c.A.facing * .4), '#c7a25e', 9, .42, .34, 2.4));
    },
    pega(c, p, k) {
      c.fx.puff(p, '#c9a668', c.t === 'jab' ? 2 : 5, c.t === 'jab' ? .16 : .30, .26, .9);
      if (c.t !== 'jab') c.fx.rise(p, '#ffcf6a', 4, 0, .022, .9, .2, .5);
      if (c.t === 'cuerpo' && c.A.move?.both) {
        for (const mano of ['L', 'R']) c.fx.glint(c.A.puno(mano), '#ffda87', .16);
      }
    }
  },
  galvano: {
    sale(c) {
      for (const sd of c.A.move?.both ? ['L', 'R'] : [c.sd]) {
        c.fx.trail(c.A, sd, c.A.ch.guaC || '#8fd0ff', .052, null, .085);
        c.en(Math.max(0, c.h - .055), () => c.fx.bolt(() => c.A.world('farm' + sd), () => c.A.handPos(sd), '#6fb4ff', .115, .005, .035));
      }
      if (c.t === 'gancho') c.en(Math.max(0, c.h - .07), () => barre(c, { col: '#5fb4ff', w: .06, b: .4, life: .18 }));
    },
    pega(c, p, k) { const n = c.t === 'jab' ? 1 : 3; for (let i = 0; i < n; i++) c.fx.bolt(p, p.clone().add(V(rnd(-.30, .30), rnd(-.34, .22), rnd(-.06, .16))), '#6fb4ff', rnd(.07, .15), .0045, .05);  }
  },
  farol: {
    sale(c) { if (c.t !== 'cuerpo') c.fx.trail(c.A, c.sd, c.A.ch.guaC || '#8fe9e4', .043, null, .09); if (c.t === 'gancho') c.en(Math.max(0, c.h - .10), () => { barre(c, { col: '#4fd8d8', a0: -2.6 * c.s, w: .078, b: .34, life: .21, y0: 1.40 }); c.fx.salpica(c.A.handPos(c.sd), 12, 2.2, V(c.s * c.A.facing * 1.2, .4, c.A.facing * 1.4)); }); if (c.t === 'upper') c.en(Math.max(0, c.h - .11), () => c.fx.salpica(V(c.A.root.position.x, .15, c.A.root.position.z + c.A.facing * .35), 20, 3.4, V(0, 2.2, 0))); },
    pega(c, p, k) { c.fx.salpica(p, c.t === 'jab' ? 6 : 14, c.t === 'jab' ? 1.8 : 2.8, V(0, .5, 0)); }
  },
  vesperia: {
    sale(c) { if (c.t !== 'jab') c.fx.trail(c.A, c.sd, c.A.ch.guaC || '#ff6a80', .010, c.A.garras(c.sd), .09); else c.fx.trail(c.A, c.sd, c.A.ch.guaC || '#ff8a9a', .030); if (c.t === 'gancho') c.en(Math.max(0, c.h - .06), () => barre(c, { col: '#ff2f4e', w: .053, b: .36, life: .17 })); if (c.t === 'cuerpo') c.en(Math.max(0, c.h - .06), () => barre(c, { col: '#ff2f4e', w: .04, b: .32, life: .17, y0: 1.1, y1: .92 })); if (c.t === 'upper') c.en(Math.max(0, c.h - .1), () => c.fx.bats(c.A.chest(), c.A.headC().add(V(0, .7, 0)), 7, .5, .3)); },
    pega(c, p, k) { if (c.t === 'jab') c.fx.bolt(p.clone().add(V(-.10 * c.s, .06, .05)), p.clone().add(V(.10 * c.s, -.06, .05)), '#ff2a48', .14, .006, 0, .95); else c.fx.claws(p, c.s, '#ff3a58', .27, .65, .18); }
  },
  umbra: {
    sale(c) { c.fx.trail(c.A, c.sd, c.A.ch.guaC || '#a777ff', .043, null, .105); if (c.t === 'gancho') c.en(Math.max(0, c.h - .08), () => { barre(c, { col: '#0d0618', osc: 1, w: .18, b: .62, life: .24, y0: 1.30, y1: 1.66 }); barre(c, { col: '#8a4dff', w: .038, b: .43, life: .20, y0: 1.52, y1: 1.88 }); }); if (c.t === 'upper') c.en(Math.max(0, c.h - .12), () => c.fx.puff(V(c.A.root.position.x, .15, c.A.root.position.z + c.A.facing * .4), '#1c0f38', 9, .40, .6, 2.8)); },
    pega(c, p, k) { c.fx.puff(p, '#241042', c.t === 'jab' ? 2 : 5, c.t === 'jab' ? .16 : .32, .6, .9); if (c.t !== 'jab') c.fx.glint(p, '#b98aff', .40); }
  },
  tizon: { // la calabaza deja brasas; la herradura, el rastro del hierro al rojo
    sale(c) {
      const cb = c.sd === 'L' && c.A.rig.cal && !(c.A.out && c.A.out[K.cue] > .5); c.fx.trail(c.A, cb ? 'H' : c.sd, cb ? '#ff7a20' : '#ffb060', cb ? .077 : .043, null, .095); if (cb && c.A.cara) c.A.cara.gesto('grito', { d: .34, a: .03, s: .1, pri: 1 }); if (c.t === 'gancho') c.en(Math.max(0, c.h - .07), () => barre(c, { col: '#ff6a14', w: cb ? .074 : .054, b: .4, life: .20 }));
      if (c.t === 'upper') c.en(Math.max(0, c.h - .12), () => c.fx.rise(V(c.A.root.position.x, .5, c.A.root.position.z + c.A.facing * .35), '#ff8a2a', 9, 5, .03, 2.2, .3, .6)); if (cb && c.t !== 'jab') c.fx.job(c.h + .10, () => { const p = c.A.headC(); c.fx.add.add({ cell: 0, pos: p.add(V(rnd(-.08, .08), rnd(-.08, .08), 0)), v: V(0, .3, 0), s: rnd(.05, .10), s1: .01, life: rnd(.25, .45), c: '#ff7a20', b: 1.2 }); });
    },
    pega(c, p, k) { const n = c.t === 'jab' ? 6 : 14; for (let i = 0; i < n * c.fx.lowq; i++) c.fx.add.add({ cell: 5, pos: p.clone(), v: V(rnd(-1, 1) * 2.2 + c.s * .8, rnd(-.2, 1) * 2.2, rnd(-.2, 1) * c.A.facing * 1.2), g: 6, dr: .6, s: rnd(.012, .024), life: rnd(.25, .6), c: Math.random() < .7 ? '#ff8a2a' : '#ffd27a', b: 2.6, streak: .7, floor: .02 }); if (c.t !== 'jab') { c.fx.add.add({ cell: 1, pos: p.clone(), s: .12, s1: .34, a: rnd(0, 6), life: .13, c: '#ff8a2a', b: .9, zo: .2, es: 1 }); if (c.A.jin) c.A.jin.brasa(.6); } }
  }
};

// ------------------------------------------------ combos: tres por monstruo. El ultimo boton suelta el remate.
// f(F, s) hace el remate y devuelve cuanto dura; ef = lo que le queda al rival o a ti
const J = 'jab', G = 'gancho', C = 'cuerpo', U = 'upper';
export const COMBOS = {
  lobo: [
    { s: [J, J, G], n: 'Garras en cruz', t: 'Dos garrazos cruzados. El rival queda sangrando.', ef: ['sangra', 3.5], ver: ['lobo_cruz'],
      f(F) { F.mueve('lobo_cruz', 0); const g = '#cfe0ff'; for (const d of ['L', 'R']) F.fx.trail(F.aJ, d, g, .020, F.aJ.garras(d)); F.en(.19, () => { const p = F.da(7, G, 1.4, -1); F.fx.claws(p, -1, '#a9c4ff', .62, 1.2); }); F.en(.23, () => { const p = F.da(7.5, G, 1.5, 1, { fin: 1 }); F.fx.claws(p, 1, '#a9c4ff', .62, 1.2); }); return .50; } },
    { s: [C, C, U], n: 'Luna llena', t: 'Salto con zarpazo hacia arriba. Marea al rival.', ef: ['mareo', 1.5, 6], ver: ['lobo_luna', 1],
      f(F, s) { F.mueve('lobo_luna', s); F.fx.trail(F.aJ, F.J.hd, '#e6eeff', .018, F.aJ.garras(F.J.hd), .115); F.en(.29, () => F.fx.tajo(F.aR, { alto: 1, a0: 2.9 * s, a1: -.9 * s, r: .40, r1: .46, y0: 1.42, z: .36, w: .09, col: '#a9c0ff', b: .76, life: .34, cola: 1 })); F.en(.34, () => { const p = F.da(17, U, 1.9, s, { fin: 1 }); F.fx.claws(p, s, '#a9c4ff', .54, .96, .24); F.aR.avienta(2.5, -1.3); F.pipe.fx.flash.set('#8fb0ff').multiplyScalar(.10); }); return .78; } },
    { s: [J, C, J, G], n: 'Cacería', t: 'Cuatro garrazos y una mordida. Recuperas el aguante.', ef: ['aguante'], ver: ['lobo_gancho', 1, 'muerde'],
      f(F, s) { for (let i = 0; i < 4; i++) { const q = i % 2 ? -s : s, b = i === 2; F.en(i * .115, () => { F.mueve(b ? 'lobo_cuerpo' : 'lobo_gancho', q, 2.3, b); F.fx.trail(F.aJ, F.J.hd, '#cfe0ff', .016, F.aJ.garras(F.J.hd)); S.whoosh(.8); }); F.en(i * .115 + .088, () => { const p = F.da(3.6, b ? C : G, .8, q); F.fx.claws(p, q, '#a9c4ff', .46, 1); }); } F.en(.50, () => { F.mueve('muerde', s, 1); S.growl('lobo', 1.2, .5); }); F.en(.68, () => { const p = F.da(10, G, 1.6, s, { fin: 1 }); F.fx.hit(p, 1, '#fff', 0, 'sangre'); }); return .98; } }
  ],
  momia: [
    { s: [J, J, C], n: 'Nudo de lino', t: 'Lo amarra y lo jala hacia tu puño. Queda sin guardia.', ef: ['guardia', 4.5], ver: ['momia_nudo', 1],
      f(F, s) { const A = F.aJ, m = s < 0 ? 'L' : 'R'; F.mueve('momia_nudo', s, 1, 1); F.en(.10, () => { S.whip(); F.fx.lash(() => A.handPos(m), () => F.aR.chest(), .44); }); F.en(.20, () => { F.da(4, C, .6, s); for (const k of [0, 1]) F.fx.tajo(F.aR, { osc: 1, todo: 1, c: () => F.aR.world(k ? 'spine3' : 'spine1'), a0: k * 2, a1: k * 2 + 6.2832, r: .34, r1: .235, y0: k ? -.02 : .06, y1: k ? .07 : -.03, col: '#7d735c', w: .038, life: .66, b: 1.8 }); }); F.en(.33, () => { F.aR.avienta(.6, 3.2); S.whoosh(1.2); }); F.en(.50, () => { const p = F.da(12, C, 1.8, -s, { fin: 1 }); F.fx.puff(p, '#c9a668', 8, .4, .34, 1); }); return .80; } },
    { s: [C, J, G], n: 'Losa de la tumba', t: 'Martillo con los dos puños. El rival queda lento.', ef: ['lento', 6], ver: ['momia_losa'],
      f(F) { F.mueve('momia_losa', 0); F.en(.40, () => { F.da(15, U, 1.8, 1, { abajo: 1, fin: 1 }); }); F.en(.53, () => { const p = V(0, .04, F.aR.base.z + .45); S.fall(); F.fx.anillo(p, '#ffcf6a', 1.5, .5, .10, .8); F.fx.puff(p, '#c7a25e', 14, .6, .40, 1.4); F.cam.shake(1.1); F.arena.shake = 1.3; }); return .86; } },
    { s: [J, C, C, U], n: 'Plaga', t: 'Suelta escarabajos que siguen mordiendo al rival.', ef: ['plaga', 4], ver: ['momia_plaga'],
      f(F) { F.mueve('momia_plaga', 0); F.en(.24, () => { S.sand(1.4); S.growl('momia', 1.1, .8); F.fx.puff(F.aJ.headC().add(V(0, 0, -.3)), '#c7a25e', 8, .3, .4, .6); F.fx.swarm(() => F.aR.chest(), 30, 9, '#1a120a', 2.4, .6); }); for (let i = 0; i < 6; i++) F.en(.40 + i * .10, () => F.da(2.7, i % 2 ? C : J, .55, i % 2 ? 1 : -1, { al: 1 })); F.en(1.04, () => F.da(5, G, 1.3, 1, { fin: 1 })); return 1.16; } }
  ],
  galvano: [
    { s: [C, C, J], n: 'Cortocircuito', t: 'Lo agarra y le pasa la corriente. Sigue abierto más tiempo.', ef: ['corriente', 1.1], ver: ['galvano_corto'],
      f(F) { const A = F.aJ, B = F.aR; F.mueve('galvano_corto', 0, 1, 1); F.en(.17, () => F.da(3, C, .7, 1)); for (let i = 0; i < 4; i++) F.en(.27 + i * .11, () => { F.da(2.7, i % 2 ? J : C, .5, i % 2 ? 1 : -1, { quieto: 1 }); S.zap(.12, .24); for (let k = 0; k < 2; k++) F.fx.bolt(A.handPos(k ? 'L' : 'R'), B.headC().add(V(rnd(-.2, .2), rnd(-.2, .2), .1)), '#9ad4ff', .13, .009, .12); for (let k = 0; k < 2; k++) { const h = B.headC().add(V(rnd(-.12, .12), rnd(-.1, .1), .12)); F.fx.bolt(h, h.clone().add(V(rnd(-.45, .45), rnd(-.1, .42), rnd(0, .2))), '#7cc0ff', .12, .006, .12); } F.arena.light(B.chest(), '#7cc0ff', 1.6); }); F.en(.74, () => { F.da(6, C, 1.6, 1, { fin: 1 }); B.avienta(.8, -2.6); }); return 1.0; } },
    { s: [J, G, G], n: 'Péndulo', t: 'Gira con los brazos de viga y pega tres veces.', ef: null, ver: ['galvano_pendulo'],
      f(F) { F.mueve('galvano_pendulo', 0); for (const d of ['L', 'R']) F.fx.trail(F.aJ, d, '#8fd0ff', .08); [[.30, -1], [.46, 1], [.60, -1]].forEach(([t, q], i) => { F.en(t - .08, () => { S.whoosh(1.4); F.fx.tajo(F.aJ, { a0: -1.9, a1: 1.5, r: 1.02, y0: 1.56, y1: 1.56, w: .09, col: '#5fb4ff', b: .55, life: .22 }); }); F.en(t, () => { F.da(i === 2 ? 8 : 6, G, 1.3, q, { fin: i === 2 }); if (i === 2) F.aR.avienta(1.0, -2.4); }); }); return .94; } },
    { s: [J, J, C, U], n: 'Pararrayos', t: 'Llama a un rayo y lo baja con los puños. Marea mucho.', ef: ['mareo', 1.9, 7], ver: ['galvano_rayo'],
      f(F) { const A = F.aJ; F.mueve('galvano_rayo', 0); const puños = () => A.handPos('L').clone().lerp(A.handPos('R'), .5); F.en(.30, () => { const p = puños(); S.thunder(); F.fx.bolt(V(p.x + rnd(-.5, .5), 4.7, p.z - .4), p, '#d8ecff', .26, .018, .26); F.fx.bolt(V(p.x + rnd(-.8, .8), 4.7, p.z - .4), p, '#8fcaff', .24, .010, .34); F.pipe.fx.flash.set('#9ccaff').multiplyScalar(.28); F.arena.light(p, '#9ccaff', 4); }); for (let i = 0; i < 4; i++) F.en(.36 + i * .055, () => F.fx.bolt(A.handPos('L'), A.handPos('R').clone().add(V(rnd(-.3, .3), rnd(-.4, .3), 0)), '#9ad4ff', .10, .010, .16)); F.en(.62, () => { const p = F.da(23, U, 2, 1, { abajo: 1, fin: 1 }); S.thunder(); for (let i = 0; i < 4; i++) F.fx.bolt(p, p.clone().add(V(rnd(-.7, .7), rnd(-.8, .3), rnd(-.2, .3))), '#bfe2ff', rnd(.12, .26), .012, .18); F.arena.light(p, '#9ccaff', 7); F.cam.shake(1.3); }); return 1.02; } }
  ],
  farol: [
    { s: [J, J, U], n: 'Géiser', t: 'Una columna de agua levanta al rival. Recuperas el aguante.', ef: ['aguante'], ver: ['farol_upper', 1],
      f(F, s) { F.mueve('farol_upper', s); F.fx.trail(F.aJ, F.J.hd, '#8fe9e4', .09); F.en(.20, () => { const p = V(0, .02, F.aR.base.z + .30); S.water(1.1); F.fx.geiser(p); F.fx.anillo(p, '#6fe6e0', 1.2, .5, .09, .8); }); F.en(.33, () => { F.da(16, U, 1.8, s, { fin: 1 }); F.aR.avienta(3.0, -.5); }); return .74; } },
    { s: [C, J, G], n: 'Remolino', t: 'Gira dos veces y pega cuatro aletazos.', ef: null, ver: ['farol_remolino'],
      f(F) { F.mueve('farol_remolino', 0); for (const d of ['L', 'R']) F.fx.trail(F.aJ, d, '#8fe9e4', .07); [.24, .36, .48, .60].forEach((t, i) => { F.en(t - .06, () => { S.whoosh(1.1); if (!(i % 2)) { S.water(.5); F.fx.tajo(F.aJ, { a0: 2.9, a1: -3.2, r: .95, r1: 1.10, y0: 1.20 + i * .1, y1: 1.55, w: .13, col: '#4fd8d8', b: .5, life: .34, cola: 1 }); } }); F.en(t, () => { const p = F.da(i === 3 ? 6 : 4.6, i % 2 ? C : G, 1, i % 2 ? 1 : -1, { fin: i === 3 }); F.fx.salpica(p, 10, 2.6); }); }); return .90; } },
    { s: [J, G, C, U], n: 'Anzuelo', t: 'La luz lo atrae y lo muerdes. Marea y te cura.', ef: ['mareo', 1.9, 7, 7], ver: ['muerde', 1],
      f(F, s) { const A = F.aJ, B = F.aR; A.lureBias = 0; F.mueve('agacha', 0, .8, 1); F.amb.dark = .55; S.dark(); F.fx.glint(A.world('luz3'), '#ffc25a', 1.2); F.en(.16, () => { B.avienta(.4, 3.4); B.play(M.mareado); F.fx.glint(A.world('luz3'), '#ffe0a0', .8); }); F.en(.42, () => { F.mueve('muerde', s); S.growl('farol', 1.3, .6); }); F.en(.60, () => { const p = F.da(21, G, 1.9, s, { fin: 1 }); F.fx.drain(p, () => A.chest(), '#5dffe0', 14); F.fx.salpica(p, 18, 3); F.amb.dark = 0; }); return .96; } }
  ],
  vesperia: [
    { s: [J, J, J], n: 'Costura', t: 'Cinco estocadas seguidas. El rival queda sangrando.', ef: ['sangra', 3.5], ver: ['vesperia_jab', 1],
      f(F, s) { let a = null; for (let i = 0; i < 5; i++) { const q = i % 2 ? -s : s, b = i % 2; F.en(i * .095, () => { F.mueve('vesperia_jab', q, 1.9, b); S.whoosh(.5); }); F.en(i * .095 + .053, () => { const p = F.da(i === 4 ? 4.6 : 2.8, b ? C : J, .7, q, { fin: i === 4 }); p.x += q * .14; p.z += .06; if (a) F.fx.bolt(a, p, '#ff2040', .46, .0042, 0, .9); F.fx.salpica(p, 4, 1.6, V(q * .8, .3, 0), '#8a1530'); a = p; }); } return .62; } },
    { s: [G, J, G], n: 'Vals de alas', t: 'Dos giros con las alas abiertas. Te devuelve vida.', ef: ['vida', 8], ver: ['vesperia_vals'],
      f(F) { const A = F.aJ; F.mueve('vesperia_vals', 0); A.wingT = 1; for (const d of ['L', 'R']) F.fx.trail(A, d, '#ff6a80', .016, A.garras(d)); [.22, .35, .48, .61].forEach((t, i) => { F.en(t - .06, () => { S.whoosh(1); F.fx.tajo(A, { a0: 1.9, a1: -1.6, r: 1.0, y0: 1.42 + i * .06, y1: 1.66, w: .09, col: '#ff2f4e', b: .6, life: .26 }); }); F.en(t, () => { const p = F.da(4.2, G, 1, i % 2 ? 1 : -1, { fin: i === 3 }); F.fx.drain(p, () => A.chest(), '#ff2a4a', 5, .45); }); }); F.en(.86, () => { A.wingT = 0; }); return .94; } },
    { s: [C, J, C, U], n: 'Picada', t: 'Vuela y cae con las dos garras. Marea al rival.', ef: ['mareo', 1.6, 6], ver: ['vesperia_picada'],
      f(F) { const A = F.aJ; F.mueve('vesperia_picada', 0); A.wingT = 1; F.J.inv = .9; S.bats(.6); F.en(.14, () => { A.ch.root.visible = false; F.fx.bats(A.chest(), F.aR.headC().add(V(0, .75, .25)), 30, .46, .35); }); F.en(.585, () => { A.ch.root.visible = true; F.fx.puff(A.chest(), '#4a1420', 6, .4, .5, .4); }); for (const d of ['L', 'R']) F.fx.trail(A, d, '#ff6a80', .018, A.garras(d)); F.en(.54, () => S.whoosh(1.7)); F.en(.66, () => { for (const q of [-1, 1]) { const p = F.da(9.5, G, 1.6, q, { abajo: 1, fin: q > 0 }); F.fx.claws(p, q, '#ff3a58', .50, 1.2); } F.cam.shake(.9); }); F.en(.84, () => { A.wingT = 0; F.fx.puff(V(0, .05, A.base.z - .3), '#4a1420', 8, .4, .4, .6); }); return 1.0; } }
  ],
  umbra: [
    { s: [G, J, J], n: 'Eco', t: 'Dos sombras repiten cada golpe a tu lado.', ef: null, ver: ['umbra_gancho', 1],
      f(F, s) { S.dark(); F.fx.dobles([{ x: -.46, z: -.12 }, { x: .46, z: -.12, esp: 1 }], .92); for (let i = 0; i < 2; i++) { const q = i ? -s : s, t0 = i * .34; F.en(t0, () => { F.mueve('umbra_gancho', q, 1.25); S.whoosh(1); }); [0, .055, .11].forEach((d, k) => F.en(t0 + .176 + d, () => { const p = F.da(k ? 2.4 : 3.6, k === 2 ? C : G, k ? .7 : 1.1, k === 1 ? -1 : k === 2 ? 1 : q, { fin: i && k === 2 }); if (k) { F.fx.add.add({ cell: 5, pos: p.clone().add(V(k === 1 ? -.3 : .3, .02, .16)), s: .15, s1: .05, asp: 6, a: k === 1 ? -.1 : .1, life: .18, c: '#b98aff', b: 2.4 }); F.fx.puff(p, '#241042', 3, .24, .6, .8); } })); } return .84; } },
    { s: [J, G, J], n: 'Cambio de lado', t: 'Desaparece y pega desde el costado. Tu siguiente golpe vale doble.', ef: ['sombra'], ver: ['umbra_gancho', -1],
      f(F, s) { const A = F.aJ, humo = () => F.fx.puff(A.chest(), '#1d0f38', 12, .5, .85); humo(); S.whoosh(1.4); A.ch.root.visible = false; F.J.inv = .7; F.en(.15, () => { A.ch.root.visible = true; A.off.x = s * .56; A.off.z = -.30; A.yaw = s * .75; A.vz = 0; humo(); F.mueve('umbra_gancho', -s, 1.15); F.fx.trail(A, F.J.hd, '#a777ff', .09); S.mask(); }); F.en(.15 + .22 / 1.15, () => { F.da(15, G, 1.8, s, { fin: 1 }); }); F.en(.56, () => { humo(); A.ch.root.visible = false; }); F.en(.66, () => { A.off.x = 0; A.off.z = 0; A.yaw = 0; A.stop(); A.ch.root.visible = true; humo(); }); return .74; } },
    { s: [C, C, G, U], n: 'Cae el telón', t: 'La sombra lo aplasta desde arriba. Queda sin guardia.', ef: ['guardia', 4.5], ver: ['umbra_telon'],
      f(F) { const A = F.aJ, B = F.aR; F.mueve('umbra_telon', 0); S.dark(); F.amb.dark = .6; F.en(.20, () => { F.fx.puff(V(0, .1, B.base.z), '#120824', 16, .6, .8, 3.2); }); F.en(.42, () => { F.da(4, C, .8, -1, { quieto: 1 }); for (const q of [-1, 1]) { F.fx.tajo(B, { alto: 1, a0: 2.6 * q, a1: -.3 * q, r: .95, r1: .36, y0: 1.25, z: .45, w: .24, col: '#0b0418', osc: 1, b: 2, life: .40, cola: 1 }); F.fx.tajo(B, { alto: 1, a0: 2.6 * q, a1: -.3 * q, r: 1.02, r1: .42, y0: 1.25, z: .47, w: .05, col: '#7a44ff', b: 1, life: .40, cola: 1 }); } }); F.en(.60, () => { const p = F.da(18, U, 1.9, 1, { abajo: 1, fin: 1 }); S.thunder(); F.fx.glint(p, '#c79aff', .9); F.pipe.fx.flash.set('#7a4aff').multiplyScalar(.2); F.amb.dark = 0; }); return 1.0; } }
  ],
  tizon: [
    { s: [J, J, G], n: 'Boliche', t: 'La calabaza rebota en las cuerdas y le barre los pies por atrás. El rival queda lento.', ef: ['lento', 6], ver: ['tizon_boliche'],
      f(F) {
        const A = F.aJ, B = F.aR, q = A.jin; F.mueve('tizon_boliche', 0, 1, 1); F.en(.28, () => { S.whoosh(1.2); S.rueda(.40); const a = A.headC(V()), r = .13 * A.rig.k, bz = B.base.z - .12, L = -2.2, xl = -.70; if (q) q.vuela(u => {
          if (u < .30) { const w = u / .30; return V(a.x + (xl - a.x) * Math.min(1, w * 2.2), r + Math.max(0, a.y - r) * Math.max(0, 1 - w * 3.2), a.z + (L - a.z) * w); } if (u < .50) { const w = (u - .30) / .20; return V(xl * (1 - w ** 1.2), r + Math.sin(w * Math.PI) * .16, L + (bz - L) * w); }
          const w = (u - .50) / .50, m = A.handPos('L', V()); return V(m.x * w, r + (m.y + .10 - r) * w + Math.sin(w * Math.PI) * 1.05, bz + (m.z - bz) * w); }, .76, { gira: 3.0 }); });
        F.en(.508, () => { S.fierro(.7); F.arena.shake = 1.2; F.fx.puff(V(-.70, .10, -2.2), '#4a3a30', 5, .3, .4); }); F.en(.66, () => { const p = F.da(9, C, 1.4, -1, { abajo: 1 }); S.bolos(); p.y = .3; F.fx.hit(p, .9, '#ff8a2a', 0, 'brasa'); B.avienta(1.5, .5); }); F.en(.88, () => { F.da(8, U, 1.7, 1, { fin: 1, abajo: 1 }); F.fx.puff(V(0, .06, B.base.z), '#4a3a30', 10, .5, .4); F.cam.shake(.8); }); return 1.06; } },
    { s: [C, C, G], n: 'Fierro ardiente', t: 'Lo marca tres veces con la herradura al rojo. El rival se queda quemando.', ef: ['quema', 4], ver: ['tizon_herrar'],
      f(F) { const A = F.aJ; [0, .20, .40].forEach((t, i) => { F.en(t, () => { F.mueve('tizon_herrar', 0, 1.32); F.fx.trail(A, 'R', '#ffb060', .07); S.whoosh(.9); }); F.en(t + .121, () => { const p = F.da(i === 2 ? 8 : 4.6, G, i === 2 ? 1.7 : 1, i === 1 ? -1 : 1, { fin: i === 2 }); S.herrar(); F.fx.tajo(F.aR, { alto: 1, c: () => p, a0: -2.5, a1: 2.5, r: .098, r1: .112, y0: 0, z: .06, w: .026, col: '#ff6a14', b: 1.5, life: .5, todo: 1 }); F.fx.puff(p, '#5a5048', 4, .16, .5, .9); }); }); return .74; } },
    { s: [J, G, C, U], n: 'Los siete aros', t: 'Cada anillo encendido sale a pegarle. Mientras más te queden, más duele. Marea.', ef: ['mareo', 1.7, 6], ver: ['tizon_aros'],
      f(F) { const A = F.aJ, B = F.aR, q = A.jin; F.mueve('tizon_aros', 0); S.prende(3); if (q) q.brasa(1.2); F.en(.34, () => { const n = q ? q.dispara(() => B.chest().add(V(0, .06, .12)), .082, (i, t) => { const p = F.da(i === t - 1 ? 6 : 2.7, i % 3 === 1 ? C : i === t - 1 ? U : G, i === t - 1 ? 1.7 : .75, i % 2 ? 1 : -1, { fin: i === t - 1 }); S.aro(i); F.fx.hit(p, .5, '#ff8a2a', 0, 'brasa'); }) : 0; if (!n) F.da(14, U, 1.7, 1, { fin: 1 }); }); return 1.18; } }
  ]
};
