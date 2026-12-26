// Furia: cuando el rival baja de la mitad de su vida cambia él, cambia su arena y saca ataques que no había usado.
// Tiene marcas (las llamas del marcador). Cada ataque propio que le fallas, esquive al límite, parada o contragolpe apaga una.
// Sin marcas la furia se rompe y queda abierto un buen rato.
import * as THREE from 'three';
import { def, both, M } from './moves.js';
import { par } from './golpes.js';
import { cuadra, FONDO } from './caballo.js';
import { Surco } from './jinete.js';
import { GUARDIAS } from './guardias.js';
import { CHARS, tir, vue } from './chars.js';
import { mk, STANCE, K } from './rig.js';
import { S, furia as musicaFuria } from './audio.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, sua = t => t * t * (3 - 2 * t);

// ------------------------------------------------ la entrada: se junta y revienta. A los .95 s es el estallido
const ira = (id, p0, p1, p2, p3 = {}) => def('ira_' + id, { still: 1, keys: [[.34, p0, 'io'], [.88, p1, 'io'], [1.06, p2, 'back'], [2.0, { ...p2, ...p3 }, 'io'], [2.4, {}, 'io']] });
ira('lobo', { py: -.52, spit: 46, hpit: 8, lx: .30, ly: .62, lz: .42, rx: -.30, ry: .62, rz: .38, le: 40, re: 40, ear: 30, shrug: 10 }, { py: -.70, spit: 50, hpit: -30, hrol: 6, lx: .26, ly: .34, lz: .44, rx: -.26, ry: .34, rz: .40, le: 40, re: 40, ear: 36, shrug: 16, jaw: 10 },
  { py: .0, spit: -20, hpit: -40, pyaw: 0, syaw: 0, lx: .80, ly: 1.16, lz: .02, rx: -.80, ry: 1.16, rz: .02, le: 60, re: 60, lr: -40, rr: -40, jaw: 46, shrug: 4, ear: 36 }, { spit: -14, hpit: -22, lx: .84, ly: 1.24, lz: .16, rx: -.84, ry: 1.24, rz: .16 });
ira('momia', { py: -.10, spit: 10, hpit: 24, pyaw: 0, syaw: 0, lx: -.12, ly: 1.28, lz: .34, rx: .12, ry: 1.24, rz: .28, le: 40, re: 40 }, { py: -.12, spit: 14, hpit: 14, hrol: 8, pyaw: 0, syaw: 0, lx: -.14, ly: 1.30, lz: .30, rx: .14, ry: 1.26, rz: .24, le: 40, re: 40, shrug: 8 },
  { py: .03, spit: -14, hpit: -26, pyaw: 0, syaw: 0, lx: .72, ly: 1.94, lz: .14, rx: -.72, ry: 1.94, rz: .14, le: 60, re: 60, lr: -30, rr: -30, jaw: 50, shrug: 12 }, { spit: -8, hpit: -12, lx: .80, ly: 1.80, lz: .24, rx: -.80, ry: 1.80, rz: .24 });
ira('galvano', { py: -.24, spit: 26, hpit: 20, pyaw: 0, syaw: 0, lx: .40, ly: 1.02, lz: .36, rx: -.40, ry: 1.02, rz: .34, le: 50, re: 50, shrug: 8 }, { py: -.34, spit: 32, hpit: -4, pyaw: 0, syaw: 0, lx: .30, ly: .94, lz: .40, rx: -.30, ry: .94, rz: .38, le: 60, re: 60, shrug: 16 },
  { py: .02, spit: -12, hpit: -24, pyaw: 0, syaw: 0, lx: .64, ly: 2.22, lz: .06, rx: -.64, ry: 2.22, rz: .06, le: 70, re: 70, jaw: 44, shrug: 14 }, { spit: -4, hpit: -10, lx: .86, ly: 1.44, lz: .34, rx: -.86, ry: 1.44, rz: .34 });
ira('farol', { py: -.46, spit: 44, hpit: 26, pyaw: 0, syaw: 0, lx: .34, ly: .78, lz: .30, rx: -.34, ry: .78, rz: .28, le: 40, re: 40 }, { py: -.60, spit: 50, hpit: -24, pyaw: 0, syaw: 0, lx: .28, ly: .56, lz: .34, rx: -.28, ry: .56, rz: .32, le: 40, re: 40, shrug: 14 },
  { py: -.04, spit: -6, hpit: -26, pyaw: 0, syaw: 0, lx: .82, ly: 1.52, lz: .10, rx: -.82, ry: 1.52, rz: .10, le: 80, re: 80, lr: 0, rr: 0, jaw: 54, shrug: 4 }, { spit: 6, hpit: -14, pz: .10, lx: .76, ly: 1.40, lz: .28, rx: -.76, ry: 1.40, rz: .28 });
ira('vesperia', { py: -.16, spit: 14, hpit: 24, pyaw: 0, syaw: 0, lx: -.10, ly: 1.36, lz: .34, rx: .10, ry: 1.40, rz: .30, le: 60, re: 60 }, { py: -.24, spit: 22, hpit: 10, hrol: -8, pyaw: 0, syaw: 0, lx: -.16, ly: 1.24, lz: .28, rx: .16, ry: 1.26, rz: .24, le: 70, re: 70, shrug: 10 },
  { py: .05, x3: .10, spit: -14, hpit: -22, pyaw: 0, syaw: 0, lx: .74, ly: 1.62, lz: .02, rx: -.74, ry: 1.62, rz: .02, le: 60, re: 60, lr: 0, rr: 0, lfp: 34, rfp: 34, lfx: .10, rfx: -.10, jaw: 40 }, { x3: .02, spit: -6, hpit: -8, lx: .72, ly: 1.42, lz: .14, rx: -.72, ry: 1.42, rz: .14 });
ira('umbra', { py: -.10, spit: 30, hpit: 30, pyaw: 0, syaw: 0, lx: -.14, ly: 1.16, lz: .30, rx: -.58, ry: 1.20, rz: -.12, le: 40, re: 60 }, { py: -.18, spit: 44, hpit: 10, hrol: 16, pyaw: 0, syaw: 0, lx: -.18, ly: 1.04, lz: .34, rx: -.70, ry: 1.34, rz: -.20, le: 40, re: 70, shrug: 8 },
  { py: .06, spit: -14, hpit: -18, pyaw: 0, syaw: 0, lx: .84, ly: 1.90, lz: .06, rx: -.84, ry: 1.90, rz: .06, le: 70, re: 70, lr: 0, rr: 0, jaw: 40, shrug: 6, lfp: 16, rfp: 16 }, { spit: -8, hpit: -4, hrol: 14, lx: .80, ly: 1.60, lz: .20, rx: -.80, ry: 1.78, rz: .10 });
// la sube con las dos manos, se la encaja en el cuello y truena los puños
def('ira_tizon', { still: 1, keys: [
  [.30, { py: -.10, spit: 8, hpit: 6, pyaw: 0, syaw: 0, lx: .22, ly: 1.52, lz: .44, le: 40, lr: 40, cal: 1, rx: -.26, ry: 1.50, rz: .44, re: 40, rr: 40, jaw: 16 }, 'io'], [.66, { py: .0, spit: -8, hpit: 0, pyaw: 0, syaw: 0, lx: .19, ly: 1.94, lz: .16, le: 66, lr: 20, cal: 1, cue: .35, rx: -.20, ry: 1.96, rz: .14, re: 66, rr: 20, jaw: 24, shrug: 10 }, 'io'],
  [.82, { py: -.04, spit: 4, hpit: 4, pyaw: 0, syaw: 0, lx: .20, ly: 1.92, lz: .10, le: 70, lr: 20, cal: 1, cue: 1, rx: -.20, ry: 1.92, rz: .10, re: 70, rr: 20, jaw: 4, shrug: 14 }, 'in'], [.90, { py: -.20, spit: 20, hpit: 14, pyaw: 0, syaw: 0, lx: .20, ly: 1.60, lz: .28, le: 60, cal: 0, cue: 1, rx: -.20, ry: 1.60, rz: .28, re: 60, jaw: 0, shrug: 12 }, 'out'],
  [1.08, { py: .04, spit: -16, hpit: -20, cue: 1, pyaw: 0, syaw: 0, lx: .74, ly: 1.30, lz: .08, rx: -.74, ry: 1.30, rz: .08, le: 60, re: 60, lr: -20, rr: -20, jaw: 52, shrug: 6 }, 'back'], [2.0, { py: .0, spit: -8, hpit: -8, cue: 1, pyaw: 0, syaw: 0, lx: .78, ly: 1.26, lz: .18, rx: -.78, ry: 1.26, rz: .18, le: 60, re: 60, lr: -20, rr: -20, jaw: 44, shrug: 6 }, 'io'], [2.4, { cue: 1 }, 'io']] });

// ------------------------------------------------ ataques nuevos. wind = lo que dura el aviso, hit = impacto
const cuatro = { py: -.86, spit: 66, ppit: 18, hpit: -42, pyaw: 0, syaw: 0, lx: .30, ly: .16, lz: .46, rx: -.30, ry: .14, rz: .40, le: 24, re: 24, lr: -20, rr: -20, lfx: .26, lfz: -.10, lfp: 26, rfx: -.26, rfz: -.32, rfp: 42, ear: 34, shrug: 10 };
def('lobo_salto', { hand: 'l', both: 1, wind: 1.05, hit: 1.22, aim: [1.08, 1.30], trail: 1, side: 0, keys: [
  [.24, { py: -.34, spit: 34, hpit: -12, wz: -.34, x3: .05, pyaw: 0, syaw: 0, lx: .36, ly: .92, lz: .22, rx: -.36, ry: .92, rz: .18, jaw: 14, ear: 30, lfp: 20, rfp: 20 }, 'out'],
  [.50, { ...cuatro, wz: -.72, jaw: 20 }, 'io'], [.86, { ...cuatro, wz: -.80, py: -.90, px: .08, srol: 5, jaw: 26 }, 'io'], [1.05, { ...cuatro, wz: -.94, py: -1.0, spit: 72, hpit: -48, lz: .56, rz: .52, jaw: 10, shrug: 16 }, 'out'],
  [1.14, { wz: -.34, x3: .40, py: -.10, spit: 22, hpit: -20, pyaw: 0, syaw: 0, lx: .32, ly: 1.92, lz: .60, rx: -.32, ry: 1.92, rz: .60, le: 56, re: 56, lfz: -.36, lfy: .34, lfp: 50, rfz: -.52, rfy: .30, rfp: 58, jaw: 48, ear: 36 }, 'in'],
  [1.22, { wz: .16, x3: .34, py: -.06, spit: 34, hpit: -14, pyaw: 0, syaw: 0, lx: .12, ly: 1.58, lz: .96, rx: -.12, ry: 1.58, rz: .96, le: 46, re: 46, lfz: -.30, lfy: .30, lfp: 50, rfz: -.48, rfy: .26, rfp: 58, jaw: 52, ear: 36 }, 'lin'],
  [1.37, { ...cuatro, wz: .34, py: -.92, spit: 70, hpit: -10, lz: .58, rz: .54, jaw: 34 }, 'in'], [1.78, { ...cuatro, wz: .22, py: -.80, spit: 58, hpit: 14, jaw: 20 }, 'io'], [2.25, {}, 'io']] });
def('momia_enjambre', { hand: 'l', both: 1, wind: 1.0, hit: 1.24, libre: 1, side: 0, keys: [
  [.42, { lx: .30, ly: 1.04, lz: .30, rx: -.30, ry: 1.04, rz: .28, le: 50, re: 50, spit: 24, hpit: 24, py: -.18, pyaw: 0, syaw: 0 }, 'io'], [.86, { lx: .74, ly: 2.02, lz: .02, rx: -.74, ry: 2.02, rz: .02, le: 60, re: 60, lr: -30, rr: -30, spit: -16, hpit: -24, py: .02, pyaw: 0, syaw: 0, jaw: 40, shrug: 10 }, 'io'],
  [1.0, { lx: .78, ly: 2.06, lz: -.06, rx: -.78, ry: 2.06, rz: -.06, le: 60, re: 60, lr: -30, rr: -30, spit: -20, hpit: -26, py: .03, pyaw: 0, syaw: 0, jaw: 46, shrug: 12 }, 'out'],
  [1.12, { lx: .28, ly: 1.52, lz: .88, rx: -.28, ry: 1.50, rz: .88, le: 40, re: 40, lr: 60, rr: 60, spit: 22, pz: .18, lfz: .42, hpit: -8, pyaw: 0, syaw: 0, jaw: 54 }, 'in'], [1.62, { lx: .26, ly: 1.48, lz: .90, rx: -.26, ry: 1.46, rz: .90, le: 40, re: 40, lr: 60, rr: 60, spit: 24, pz: .20, lfz: .42, hpit: -6, pyaw: 0, syaw: 0, jaw: 50 }, 'io'], [2.1, {}, 'io']] });
both('galvano_carga', { hand: 'l', wind: 1.70, hit: 1.86, aim: [1.72, 1.96], trail: 1, keys: [
  [.42, { lx: .66, ly: 1.32, lz: -.24, le: 74, lr: 20, syaw: 42, pyaw: 18, spit: 4, pz: -.12, py: -.18, rx: -.10, ry: 1.70, rz: .40, re: 34, rr: 60, hpit: 6, hyaw: -10, jaw: 12, lfz: .16, rfz: -.32 }, 'io'],
  [1.45, { lx: .74, ly: 1.24, lz: -.40, le: 78, lr: 20, syaw: 56, pyaw: 26, spit: 2, pz: -.18, py: -.28, rx: -.08, ry: 1.72, rz: .42, re: 34, rr: 60, hpit: 8, hyaw: -16, jaw: 24, lfz: .18, rfz: -.36, shrug: 6 }, 'io'],
  [1.70, { lx: .76, ly: 1.20, lz: -.50, le: 80, lr: 20, syaw: 62, pyaw: 30, spit: -2, pz: -.22, py: -.34, rx: -.08, ry: 1.70, rz: .44, re: 34, rr: 60, hpit: 6, hyaw: -20, jaw: 34, lfz: .18, rfz: -.38, shrug: 12 }, 'out'],
  [1.79, { lx: .36, ly: 1.44, lz: .66, le: 66, lr: 70, syaw: -8, pyaw: -8, spit: 14, pz: .18, py: -.16, lfz: .50, jaw: 42 }, 'in'], [1.86, { lx: .02, ly: 1.52, lz: 1.04, le: 58, lr: 90, syaw: -46, pyaw: -34, spit: 22, pz: .34, py: -.14, lfz: .56, jaw: 46, hpit: 4 }, 'lin'],
  [2.02, { lx: -.12, ly: 1.42, lz: .98, le: 58, lr: 90, syaw: -58, pyaw: -38, spit: 30, pz: .36, py: -.20, lfz: .56, jaw: 30, hpit: 6 }, 'out'], [2.70, {}, 'io']] });
def('galvano_trueno', { hand: 'l', both: 1, wind: .80, hit: .92, libre: 1, side: 0, keys: [
  [.48, { lx: .98, ly: 1.60, lz: -.06, rx: -.98, ry: 1.60, rz: -.06, le: 88, re: 88, lr: 80, rr: 80, spit: -8, hpit: -10, pyaw: 0, syaw: 0, py: -.10, jaw: 24 }, 'io'], [.80, { lx: 1.02, ly: 1.66, lz: -.24, rx: -1.02, ry: 1.66, rz: -.24, le: 88, re: 88, lr: 80, rr: 80, spit: -16, hpit: -14, pyaw: 0, syaw: 0, py: -.06, pz: -.10, jaw: 34, shrug: 8 }, 'out'],
  [.92, { lx: .085, ly: 1.58, lz: .84, rx: -.085, ry: 1.58, rz: .84, le: 70, re: 70, lr: 90, rr: 90, spit: 20, hpit: 4, pyaw: 0, syaw: 0, pz: .16, py: -.16, lfz: .40, jaw: 46 }, 'in3'], [.98, { lx: .16, ly: 1.60, lz: .80, rx: -.16, ry: 1.60, rz: .80, le: 74, re: 74, lr: 90, rr: 90, spit: 14, hpit: 0, pyaw: 0, syaw: 0, pz: .14, py: -.14, lfz: .40, jaw: 44 }, 'out'],
  [1.30, { lx: .30, ly: 1.52, lz: .66, rx: -.30, ry: 1.52, rz: .66, le: 70, re: 70, lr: 70, rr: 70, spit: 16, hpit: 0, pyaw: 0, syaw: 0, pz: .10, py: -.16, jaw: 24 }, 'io'], [1.80, {}, 'io']] });
def('farol_mordida', { hand: 'h', wind: .86, hit: 1.02, aim: [.88, 1.14], side: 0, keys: [
  [.30, { py: -.44, spit: 40, ppit: 8, pz: -.18, hpit: -20, pyaw: 0, syaw: 0, lx: .50, ly: .80, lz: -.06, rx: -.50, ry: .80, rz: -.06, le: 40, re: 40, lr: -40, rr: -40, jaw: 10 }, 'io'], [.66, { py: -.58, spit: 50, ppit: 14, wz: -.36, hpit: -34, pyaw: 0, syaw: 0, lx: .58, ly: .70, lz: -.24, rx: -.58, ry: .70, rz: -.24, le: 40, re: 40, lr: -40, rr: -40, jaw: 32, rfz: -.46, rfp: 36 }, 'io'],
  [.86, { py: -.66, spit: 54, ppit: 16, wz: -.46, hpit: -38, pyaw: 0, syaw: 0, lx: .60, ly: .66, lz: -.30, rx: -.60, ry: .66, rz: -.30, le: 40, re: 40, lr: -40, rr: -40, jaw: 54, rfz: -.48, rfp: 40 }, 'out'],
  [1.02, { py: -.10, spit: 40, ppit: 14, wz: .20, pz: .24, hpit: -30, pyaw: 0, syaw: 0, lx: .46, ly: 1.36, lz: .54, rx: -.46, ry: 1.36, rz: .54, le: 60, re: 60, jaw: 58, lfz: .62, rfz: -.26, rfp: 30 }, 'in'],
  [1.07, { py: -.10, spit: 42, ppit: 14, wz: .22, pz: .26, hpit: -18, pyaw: 0, syaw: 0, lx: .42, ly: 1.36, lz: .54, rx: -.42, ry: 1.36, rz: .54, le: 60, re: 60, jaw: 0, lfz: .62, rfz: -.26, rfp: 30 }, 'snap'],
  [1.26, { py: -.16, spit: 44, ppit: 12, wz: .18, pz: .22, hpit: -8, hyaw: 26, hrol: 20, pyaw: 0, syaw: 0, lx: .42, ly: 1.24, lz: .50, rx: -.42, ry: 1.24, rz: .50, le: 60, re: 60, jaw: 2, lfz: .60 }, 'io'], [1.80, {}, 'io']] });
def('farol_destello', { hand: 'l', both: 1, wind: 1.0, hit: 1.12, libre: 1, side: 0, keys: [
  [.45, { py: -.36, spit: 36, hpit: 26, pyaw: 0, syaw: 0, lx: .36, ly: .92, lz: .26, rx: -.36, ry: .92, rz: .24, le: 50, re: 50, jaw: 6 }, 'io'], [1.0, { py: -.44, spit: 42, hpit: 36, pyaw: 0, syaw: 0, lx: .42, ly: .84, lz: .12, rx: -.42, ry: .84, rz: .10, le: 60, re: 60, jaw: 4, shrug: 12 }, 'io'],
  [1.12, { py: -.08, spit: 2, hpit: -16, pyaw: 0, syaw: 0, lx: .74, ly: 1.60, lz: .22, rx: -.74, ry: 1.60, rz: .22, le: 80, re: 80, lr: 0, rr: 0, pz: .10, jaw: 40 }, 'back'], [1.62, { py: -.10, spit: 4, hpit: -12, pyaw: 0, syaw: 0, lx: .76, ly: 1.54, lz: .24, rx: -.76, ry: 1.54, rz: .24, le: 80, re: 80, lr: 0, rr: 0, pz: .10, jaw: 34 }, 'io'], [2.05, {}, 'io']] });
const ave = { py: .0, spit: -4, hpit: -4, pyaw: 0, syaw: 0, lx: .76, ly: 1.62, lz: -.08, rx: -.76, ry: 1.62, rz: -.08, le: 60, re: 60, lr: 0, rr: 0, lfp: 62, rfp: 62, lfx: .07, rfx: -.07, lfz: -.06, rfz: -.18, lfy: .06, rfy: .14 };
def('vesperia_vuelo', { hand: 'l', both: 1, wind: 1.55, hit: 1.80, aim: [1.63, 1.90], trail: 1, side: 0, keys: [
  [.17, { py: -.52, spit: 36, hpit: -16, pyaw: 0, syaw: 0, lx: .52, ly: .74, lz: -.12, rx: -.52, ry: .74, rz: -.12, le: 40, re: 40 }, 'out'], [.27, { ...ave, x3: .50, lx: .66, ly: 1.02, rx: -.66, ry: 1.02 }, 'in'], [.46, { ...ave, x3: 1.7 }, 'lin'], [.60, { ...ave, x3: 2.75 }, 'lin'], [1.46, { ...ave, x3: 2.75, x1: 14, lx: .60, ly: 2.02, lz: .16, rx: -.60, ry: 2.02, rz: .16 }, 'lin'],
  [1.55, { ...ave, x3: 2.55, x1: 24, lx: .56, ly: 2.06, lz: .20, rx: -.56, ry: 2.06, rz: .20, jaw: 30 }, 'in'], [1.72, { ...ave, x3: 1.06, x1: 34, lx: .44, ly: 1.98, lz: .40, rx: -.44, ry: 1.98, rz: .40, jaw: 42, lfz: -.24, rfz: -.38, lfy: .14, rfy: .26 }, 'in'],
  [1.80, { ...ave, x3: .48, x1: 34, spit: 14, hpit: -8, lx: .13, ly: 1.60, lz: .92, rx: -.13, ry: 1.60, rz: .92, le: 44, re: 44, jaw: 46, lfz: -.30, rfz: -.44, lfy: .14, rfy: .26 }, 'lin'],
  [1.96, { x3: 0, x1: 0, py: -.62, spit: 50, hpit: -6, pyaw: 0, syaw: 0, lx: .36, ly: .70, lz: .56, rx: -.36, ry: .70, rz: .54, lfz: .40, rfz: -.36, rfp: 42, jaw: 22 }, 'out'], [2.30, { py: -.52, spit: 40, hpit: 16, pyaw: 0, syaw: 0, lx: .34, ly: .80, lz: .44, rx: -.34, ry: .76, rz: .40, lfz: .34, rfz: -.32, rfp: 30, jaw: 16 }, 'io'], [2.75, {}, 'io']] });
// el paso de baile que luego repite: se mece hacia el lado y marca el tiempo
both('vesperia_paso', { keys: [[.16, { px: .22, py: -.12, srol: 12, hrol: 14, lx: .74, ly: 1.70, lz: .10, le: 60, lr: 0, rx: -.10, ry: 1.36, rz: .34, spit: -2, hpit: -4, lfx: .34, rfp: 34 }, 'out'], [.34, { px: .24, py: -.10, srol: 13, hrol: 15, lx: .78, ly: 1.74, lz: .08, le: 60, lr: 0, rx: -.10, ry: 1.36, rz: .34, spit: -2, hpit: -4, lfx: .34, rfp: 34 }, 'io'], [.56, {}, 'io']] });
def('vesperia_reverencia', { keys: [[.16, { py: -.44, spit: 36, hpit: 14, lx: .64, ly: 1.16, lz: -.14, rx: -.64, ry: 1.16, rz: -.14, le: 50, re: 50, pyaw: 0, syaw: 0, lfz: .34, rfz: -.38, rfp: 40 }, 'out'], [.34, { py: -.46, spit: 38, hpit: 16, lx: .66, ly: 1.14, lz: -.16, rx: -.66, ry: 1.14, rz: -.16, le: 50, re: 50, pyaw: 0, syaw: 0, lfz: .34, rfz: -.38, rfp: 40 }, 'io'], [.56, {}, 'io']] });
// dirige a los puños de sombra: levanta el brazo de ese lado y lo suelta
both('umbra_batuta', { hand: 'l', wind: .42, hit: .54, libre: 1, keys: [
  [.26, { lx: .78, ly: 1.96, lz: .16, le: 60, lr: 0, rx: -.24, ry: 1.30, rz: .30, syaw: 14, spit: -8, hpit: -8, srol: 6, hrol: 8 }, 'out'], [.42, { lx: .84, ly: 2.06, lz: .06, le: 60, lr: 0, rx: -.24, ry: 1.30, rz: .30, syaw: 18, spit: -10, hpit: -10, srol: 8, hrol: 10, jaw: 10 }, 'io'],
  [.54, { lx: -.06, ly: 1.50, lz: .74, le: 40, lr: 50, rx: -.34, ry: 1.40, rz: .16, syaw: -26, pyaw: -10, spit: 14, hpit: 2, srol: -4, jaw: 24 }, 'in'], [.70, { lx: -.30, ly: 1.34, lz: .60, le: 50, lr: 50, rx: -.36, ry: 1.44, rz: .10, syaw: -34, pyaw: -14, spit: 16, hpit: 2, srol: -6, jaw: 12 }, 'out'], [1.0, {}, 'io']] });
def('umbra_batutaA', { hand: 'l', both: 1, wind: .42, hit: .54, libre: 1, side: 0, keys: [
  [.26, { lx: .80, ly: 1.90, lz: .10, rx: -.80, ry: 1.90, rz: .10, le: 60, re: 60, lr: 0, rr: 0, pyaw: 0, syaw: 0, spit: -10, hpit: -10 }, 'out'], [.42, { lx: .88, ly: 2.0, lz: .0, rx: -.88, ry: 2.0, rz: .0, le: 60, re: 60, lr: 0, rr: 0, pyaw: 0, syaw: 0, spit: -14, hpit: -12, jaw: 14 }, 'io'],
  [.54, { lx: .06, ly: 1.62, lz: .62, rx: -.06, ry: 1.62, rz: .62, le: 60, re: 60, lr: 40, rr: 40, pyaw: 0, syaw: 0, spit: 14, hpit: 4, jaw: 26 }, 'in'], [.72, { lx: .10, ly: 1.52, lz: .56, rx: -.10, ry: 1.52, rz: .56, le: 60, re: 60, lr: 40, rr: 40, pyaw: 0, syaw: 0, spit: 16, hpit: 4, jaw: 14 }, 'out'], [1.02, {}, 'io']] });

// ------------------------------------------------ Tizon con la cabeza puesta: boxea con las dos herraduras, escupe lumbre y llama a su caballo
par('tizonF', 'jab', { hand: 'l', recto: 1, hit: .12, aim: [.05, .20], trail: 1, keys: [
  [.05, { lx: .24, ly: 1.52, lz: .18, le: 44, lr: 50, syaw: 18, pyaw: 4, spit: 4, jaw: 10 }, 'out'], [.12, { lx: .03, ly: 1.58, lz: 1.02, le: 34, lr: 95, syaw: -32, pyaw: -24, spit: 18, pz: .24, lfz: .46, jaw: 34 }, 'in'], [.18, { lx: .0, ly: 1.52, lz: .98, le: 34, lr: 95, syaw: -36, pyaw: -26, spit: 22, pz: .25, lfz: .46, jaw: 16 }, 'out'], [.36, {}, 'io']],
  av: { lx: .60, ly: 1.72, lz: -.20, le: 80, lr: 40, syaw: 46, pyaw: 24, pz: -.16, spit: -6, srol: 8, hyaw: 4, jaw: 24, rx: -.10, ry: 1.48, rz: .56 } });
par('tizonF', 'gancho', { hand: 'l', hit: .21, aim: [.12, .29], trail: 1, keys: [
  [.11, { lx: .84, ly: 1.60, lz: -.10, le: 90, lr: 30, syaw: 46, pyaw: 18, spit: 0, srol: 14, pz: -.04, jaw: 24 }, 'out'], [.165, { lx: .74, ly: 1.60, lz: .62, le: 94, lr: 60, syaw: 2, pyaw: -10, spit: 12, pz: .16, lfz: .40, jaw: 36 }, 'in'], [.21, { lx: .02, ly: 1.58, lz: .98, le: 96, lr: 80, syaw: -46, pyaw: -34, spit: 16, pz: .28, lfz: .48, srol: -10, jaw: 40 }, 'lin'], [.32, { lx: -.66, ly: 1.44, lz: .50, le: 90, lr: 80, syaw: -80, pyaw: -46, spit: 20, pz: .26, lfz: .48, srol: -14, jaw: 24 }, 'out'], [.56, {}, 'io']],
  av: { lx: 1.0, ly: 1.80, lz: -.28, le: 92, lr: 20, syaw: 62, pyaw: 30, srol: 20, pz: -.14, spit: -6, jaw: 40, hrol: 8 } });
par('tizonF', 'cuerpo', { hand: 'l', hit: .16, aim: [.06, .26], trail: 1, keys: [
  [.08, { lx: .42, ly: .98, lz: .10, le: 28, lr: 30, syaw: 24, pyaw: 8, py: -.30, spit: 26, srol: 12, jaw: 12 }, 'out'], [.16, { lx: .06, ly: 1.04, lz: .98, le: 44, lr: 70, syaw: -32, pyaw: -24, py: -.36, spit: 32, pz: .28, lfz: .50, srol: 10, hpit: -8, jaw: 28 }, 'in'], [.22, { lx: .02, ly: 1.08, lz: .98, le: 44, lr: 70, syaw: -38, pyaw: -26, py: -.34, spit: 32, pz: .29, lfz: .50, hpit: -8, jaw: 16 }, 'out'], [.40, {}, 'io']],
  av: { lx: .62, ly: .86, lz: -.18, le: 26, lr: 30, syaw: 46, pyaw: 22, py: -.50, spit: 30, srol: 18, pz: -.12, hpit: -10, jaw: 26 } });
par('tizonF', 'upper', { hand: 'l', hit: .31, aim: [.20, .37], trail: 1, keys: [
  [.18, { lx: .38, ly: .62, lz: -.04, le: 18, lr: -10, syaw: 34, pyaw: 8, py: -.52, spit: 32, srol: 14, hpit: -10, jaw: 16 }, 'out'], [.26, { lx: .17, ly: 1.08, lz: .70, le: 16, lr: -50, syaw: -8, pyaw: -14, py: -.18, spit: 12, pz: .20, lfz: .44, jaw: 32 }, 'in'], [.31, { lx: .02, ly: 1.56, lz: .88, le: 12, lr: -76, syaw: -38, pyaw: -28, py: .0, spit: -4, pz: .30, x3: .10, lfz: .40, rfp: 36, jaw: 42 }, 'lin'], [.44, { lx: -.04, ly: 2.30, lz: .54, le: 10, lr: -90, syaw: -50, pyaw: -32, py: .06, spit: -20, hpit: -20, pz: .28, x3: .18, lfz: .36, lfy: .10, rfp: 44, jaw: 44 }, 'out'], [.72, {}, 'io']],
  av: { lx: .48, ly: .46, lz: -.24, le: 18, lr: -20, syaw: 46, pyaw: 18, py: -.64, spit: 36, srol: 18, pz: -.10, hpit: -14, jaw: 34 } });
// junta las brasas y las escupe
def('tizonF_llamarada', { hand: 'l', both: 1, libre: 1, wind: 1.0, hit: 1.16, side: 0, keys: [
  [.44, { py: -.20, spit: 10, hpit: -14, pyaw: 0, syaw: 0, lx: .52, ly: 1.10, lz: .02, rx: -.52, ry: 1.10, rz: .02, le: 50, re: 50, jaw: 8, shrug: 6 }, 'io'], [1.0, { py: -.10, spit: -20, hpit: -26, pz: -.18, pyaw: 0, syaw: 0, lx: .66, ly: 1.22, lz: -.16, rx: -.66, ry: 1.22, rz: -.16, le: 60, re: 60, jaw: 4, shrug: 14, rfz: -.36 }, 'io'],
  [1.12, { py: -.18, spit: 32, hpit: 2, pz: .26, pyaw: 0, syaw: 0, lx: .56, ly: .96, lz: -.10, rx: -.56, ry: .96, rz: -.10, le: 50, re: 50, jaw: 50, lfz: .48 }, 'in'], [1.70, { py: -.20, spit: 34, hpit: 0, pz: .28, pyaw: 0, syaw: 0, lx: .56, ly: .94, lz: -.10, rx: -.56, ry: .94, rz: -.10, le: 50, re: 50, jaw: 48, lfz: .48 }, 'io'], [2.15, {}, 'io']] });
// levanta el puño de un lado y el caballo entra por ahi; al medio, con los dos
both('tizonF_silba', { hand: 'l', libre: 1, wind: 1.30, hit: 1.52, keys: [
  [.34, { py: -.10, spit: 8, hpit: 8, lx: .20, ly: 1.52, lz: .30, le: 40, lr: 20, rx: -.32, ry: 1.10, rz: .28, jaw: 10, hyaw: -10 }, 'io'], [.62, { py: .02, spit: -12, hpit: -10, pyaw: 6, syaw: 10, lx: .52, ly: 2.24, lz: .06, le: 40, lr: 0, rx: -.40, ry: 1.02, rz: .10, re: 50, jaw: 46, hyaw: 8 }, 'back'],
  [1.30, { py: .02, spit: -10, hpit: -6, pyaw: 6, syaw: 12, lx: .56, ly: 2.26, lz: .02, le: 40, lr: 0, rx: -.42, ry: 1.02, rz: .08, re: 50, jaw: 40, hyaw: 6 }, 'io'], [1.44, { py: -.14, spit: 24, pz: -.10, syaw: -20, pyaw: -10, lx: .10, ly: 1.42, lz: .84, le: 40, lr: 60, rx: -.46, ry: 1.14, rz: -.10, re: 50, jaw: 30 }, 'in3'], [1.75, { py: -.14, spit: 22, pz: -.12, syaw: -26, pyaw: -12, lx: -.02, ly: 1.28, lz: .74, le: 40, lr: 60, rx: -.48, ry: 1.14, rz: -.10, re: 50, jaw: 16 }, 'out'], [2.25, {}, 'io']] });

// ------------------------------------------------ datos: colores, consejo de cada ataque y repertorio
// m movimiento, w aviso, d daño, e hacia donde se esquiva, b cuanto atraviesa la guardia, o apertura si falla, n golpes que permite
// firma: apaga una llama si falla. guardia: solo se detiene cubriendose. rompe: golpes al cuerpo que lo interrumpen. lado: de donde viene (? al azar, 3 con centro)
const at = (m, w, d, e, x = {}) => ({ m, w, d, e, b: .2, o: 1.1, n: 4, ...x }), dir = (s, w, x) => at('rDirecto', w, 12, 'LR', { s, b: .12, ...x }), gan = (w, x) => at('rGancho', w, 14, 'D', x), cue = (w, x) => at('rCuerpo', w, 11, 'LR', { low: 1, b: .08, ...x }), upp = (w, x) => at('rUpper', w, 18, 'LR', { b: .35, o: 1.5, n: 6, ...x }), maz = (w, x) => at('rMazo', w, 20, 'LR', { b: 1, s: 0, o: 1.6, n: 7, ...x });
const salto = (w = 1.25) => at('salto', w, 20, 'LR', { sp: 'salto', s: 0, b: 1, o: 2.1, n: 8, firma: 1, tipo: 'gancho' }), garra = (w, x) => at('rGancho', w, 11, 'L', { sp: 'acecho', lado: '?', b: .2, o: .8, n: 3, tipo: 'gancho', ...x });
const estatua = (m, w, d, e, x) => at(m, w, d, e, { sp: 'estatua', hielo: [.40, 1.15], o: 1.8, n: 7, firma: 1, ...x }), enjambre = (w = 1.25) => at('enjambre', w, 13, '', { sp: 'enjambre', s: 0, guardia: 1, b: 0, o: 1.8, n: 7, firma: 1, tipo: 'jab', sinMano: 1 });
const carga = (w = 2.2) => at('carga', w, 28, 'LR', { sp: 'carga', rompe: 3, b: 1, o: 1.9, n: 8, firma: 1, tipo: 'gancho' }), trueno = (w = .98) => at('trueno', w, 18, 'D', { sp: 'trueno', s: 0, b: .95, o: 1.6, n: 6, firma: 1, tipo: 'gancho', sinMano: 1 });
const mordida = (w = 1.0) => at('mordida', w, 19, 'LR', { sp: 'mordida', s: 0, b: 1, o: 1.8, n: 7, firma: 1, tipo: 'gancho', sinMano: 1 }), destello = (w = 1.2) => at('destello', w, 7, '', { sp: 'destello', s: 0, guardia: 1, b: 0, o: 1.7, n: 6, firma: 1, sinMano: 1 });
const vuelo = (w = 1.8) => at('vuelo', w, 19, 'LR', { sp: 'vuelo', s: 0, lado: '3', b: .5, o: 1.9, n: 8, firma: 1, tipo: 'upper' }), compas = () => ({ m: 'compas', sp: 'compas', w: 1, d: 0, e: '' });
const llamarada = (w = 1.15) => at('llamarada', w, 14, '', { sp: 'llamarada', s: 0, guardia: 1, b: 0, o: 1.8, n: 7, firma: 1, tipo: 'jab', sinMano: 1 }), cabalgata = (w = 1.55) => at('silba', w, 22, 'LR', { sp: 'cabalgata', lado: '?', b: .6, o: 1.9, n: 8, firma: 1, tipo: 'gancho', sinMano: 1 });
const sombras = (w = .86) => at('rDirecto', w, 16, 'LR', { sp: 'sombras', lado: '3', pre: 1.0, b: .3, o: 1.9, n: 8, firma: 1 }), puno = (w, x) => at('batuta', w, 10, 'L', { sp: 'puno', lado: '3', b: .2, o: .4, n: 1, sinMano: 1, tipo: 'gancho', ...x });
export const FURIA = {
  lobo: {
    nombre: 'Luna roja', color: '#ff4a36', piel: '#ff2a18', fp: .8, ojos: '#ff3a1c', amb: { cupula: ['#ff5a40', .85], key: '#ffe0d4', ki: .74, r1: '#ff3a28', r1i: .72, r2: '#ff9458', r2i: 1.0, fill: '#c0a0a0', fi: 1.0, env: .62, niebla: '#4a1010', polvo: ['#ff8a4a', 2], ojos: '#ff3020' },
    consejo: { salto: 'Se lanza de lejos: esquiva a un lado', acecho: 'Aléjate del lado por donde llega la garra' }, nueva: [[salto(1.45)], [garra(.80), garra(.66), garra(.62), upp(.66, { o: 1.9, n: 8, firma: 1 })]],
    pat: [[dir(-1, .48), dir(1, .36), salto(1.10)], [garra(.62), garra(.48), garra(.46), upp(.56, { o: 1.9, n: 8, firma: 1 })], [dir(-1, .46), dir(1, .34), gan(.44), gan(.40)], [gan(.52), salto(1.05)], [garra(.54), garra(.44), gan(.46), upp(.52, { o: 1.6, n: 6 })]]
  },
  momia: {
    nombre: 'La maldición', color: '#5affc8', piel: '#38f0b8', fp: .9, ojos: '#6affd8', arena: .20, amb: { cupula: ['#b0b860', .75], key: '#fff0cc', ki: .84, r1: '#2fffc0', r1i: .8, r2: '#ffb850', r2i: 1.2, fill: '#a8b088', fi: .9, env: .7, niebla: '#3a4a1c', polvo: ['#ffd060', 0], ojos: '#5affc0' },
    consejo: { estatua: 'Se congela: espera a que le brillen los ojos', enjambre: 'Los escarabajos solo se paran con la guardia' }, nueva: [[estatua('rDirecto', .84, 14, 'LR')], [enjambre(1.5)]],
    pat: [[dir(1, .80), estatua('rDirecto', .74, 14, 'LR')], [cue(.76), estatua('rGancho', .78, 15, 'D')], [gan(.80), enjambre(1.15)], [dir(-1, .76), dir(1, .52), estatua('rGancho', .70, 15, 'D')], [cue(.74), dir(-1, .56), enjambre(1.1)], [estatua('rMazo', .92, 20, 'LR', { b: 1, s: 0 })]]
  },
  galvano: {
    nombre: 'Mil voltios', color: '#8ad4ff', piel: '#6ac0ff', fp: 1, ojos: '#a8e0ff', amb: { cupula: ['#5a98ff', .5], key: '#dcecff', ki: .66, r1: '#58b0ff', r1i: 1.25, r2: '#58ffd0', r2i: 1.5, fill: '#6888b0', fi: .9, env: .52, niebla: '#0c2448', polvo: ['#9fdcff', 2], ojos: '#6ad0ff' },
    consejo: { carga: 'Mientras carga, pégale tres veces al cuerpo', trueno: 'El trueno pasa alto: agáchate' }, nueva: [[carga(2.7)], [trueno(1.2)]],
    pat: [[cue(.80), carga(2.0)], [maz(.92, { o: .5, n: 2 }), trueno(.86)], [dir(1, .78), dir(-1, .54), trueno(.80)], [maz(.90, { o: .5, n: 2 }), maz(.70, { o: .5, n: 2 }), maz(.66)], [gan(.74), cue(.58), trueno(.80)], [gan(.76), carga(1.9)]]
  },
  farol: {
    nombre: 'Hambre de fondo', color: '#4dfbe6', piel: '#2affd8', fp: .7, ojos: '#eaff7a', oscuro: .20, agua: .30, amb: { cupula: ['#2aa0a0', .55], key: '#c4fff4', ki: .86, r1: '#20ffe0', r1i: 1.5, r2: '#ffb040', r2i: 1.9, fill: '#3a909c', fi: 1.05, env: .70, niebla: '#03343c', polvo: ['#9ffff0', 1], ojos: '#7affea' },
    consejo: { mordida: 'La mordida rompe la guardia: esquívala', destello: 'Cúbrete del destello con la guardia' }, nueva: [[mordida(1.2)], [destello(1.45)]],
    pat: [[dir(1, .60), mordida(.84)], [gan(.62), destello(1.05)], [at('rFinta', .5, 0, '', { finta: 1 }), mordida(.80)], [dir(-1, .56), dir(1, .40), destello(1.0)], [upp(.62), gan(.50), cue(.46)], [cue(.60), gan(.48), mordida(.80)]]
  },
  vesperia: {
    nombre: 'Sed eterna', color: '#ff3a58', piel: '#ff1434', fp: .8, ojos: '#ff2a3a', alas: .9, amb: { cupula: ['#ff2038', .6], key: '#ffd8d0', ki: .66, r1: '#ff1830', r1i: 1.0, r2: '#ff6a38', r2i: .8, fill: '#b06070', fi: .8, env: .52, niebla: '#38040f', polvo: ['#ff4040', 2], ojos: '#ff2030', parpadeo: .25 },
    consejo: { vuelo: 'Sigue su sombra en la lona y aléjate de ella', compas: 'Te enseña tres pasos: repítelos en orden' }, nueva: [[vuelo(2.1)], [compas()]],
    pat: [[gan(.52), vuelo(1.65)], [compas()], [dir(-1, .44), dir(1, .34), gan(.40), upp(.50)], [gan(.50), cue(.42), gan(.40, { o: 1.4, n: 6 })], [dir(-1, .46), dir(1, .36), vuelo(1.6)]]
  },
  umbra: {
    nombre: 'El último incendio', color: '#ffa24a', piel: '#ff8a2a', fp: 1, ojos: '#ffd08a', amb: { cupula: ['#ff9a50', .6], key: '#ffd0a0', ki: .7, r1: '#ff6a18', r1i: 1.5, r2: '#ff9a40', r2i: 1.8, fill: '#804a68', fi: .8, env: .65, niebla: '#401a0a', polvo: ['#ff8a30', 2], ojos: '#ffb060', parpadeo: .35, llamas: 1 },
    consejo: { sombras: 'Solo es real el que tiene los ojos encendidos', puno: 'Aléjate del puño de sombra que se levanta' }, nueva: [[sombras(1.05)], [puno(.86), puno(.74), puno(.70), maz(.90, { o: 2.0, n: 9, firma: 1 })]],
    pat: [[dir(1, .48), sombras(.80)], [puno(.64), puno(.54), puno(.52), puno(.50), maz(.80, { o: 2.0, n: 9, firma: 1 })], [dir(-1, .42), dir(1, .32), gan(.40), cue(.40)], [upp(.52), sombras(.78)], [puno(.58), puno(.50), gan(.48), upp(.50, { o: 1.6, n: 6 })]]
  },
  tizon: {
    nombre: 'Cabeza en su sitio', color: '#ff8420', piel: '#ff5a10', fp: .9, ojos: '#ffc050', amb: { cupula: ['#ff6a24', .62], key: '#ffd2a0', ki: .74, r1: '#ff5a14', r1i: 1.4, r2: '#ffa040', r2i: 1.5, fill: '#8a6a50', fi: .8, env: .62, niebla: '#33150a', polvo: ['#ff8a30', 2.4], ojos: '#ffae50', parpadeo: .30, llamas: .20 },
    consejo: { cabalgata: 'Quítate del lado por donde entra el caballo', llamarada: 'Cúbrete de la lumbre con la guardia', lanza: 'Esquiva la calabaza, o cúbrete justo a tiempo para regresársela', regresa: 'La calabaza vuelve por atrás: agáchate' }, nueva: [[cabalgata(1.9)], [llamarada(1.4)]],
    pat: [[dir(-1, .48), dir(1, .36), cabalgata(1.45)], [gan(.50, { s: 1 }), llamarada(1.05)], [dir(1, .46), gan(.40, { s: -1 }), upp(.50, { o: 1.7, n: 7 })], [cabalgata(1.40), cabalgata(1.25, { o: 2.1, n: 9 })], [cue(.50), dir(-1, .38), llamarada(1.0)], [gan(.46), gan(.40), cue(.42)]]
  }
};

// ------------------------------------------------ lo que hace especial a cada ataque
// ini al empezar el aviso, tic en cada cuadro del aviso, sale cuando suelta el golpe, pego si te alcanza
const NEGRO = new THREE.Color('#1a120a'), SP = {
  salto: {
    ini(F, u, a, w) { u.marca(0, F.aJ.base.z, .62, '#ff3a26', 0); a.lx = u.azar([-1, 1]) * .74; S.growl('lobo', .8, .8); F.en(w * .24, () => F.fx.puff(V(0, .05, F.aR.base.z - .3), '#5a4038', 6, .34, .3)); },
    tic(F, u, a, t, w) { const q = t / w; u.marcaT(q); a.xT = a.lx * sua(cl((q - .06) / .34)); F.aR.off.x = a.xT; if (q > .2) F.R.inv = .05; },
    sale(F, u, a) { const A = F.aR, x0 = A.off.x, h = F.R.hitIn; F.fx.job(h * 1.1, k => { A.off.x = x0 * (1 - k * k); }); S.whoosh(1.8); S.grunt('lobo', 1.4); for (const d of ['L', 'R']) F.fx.trail(A, d, '#ff6a4a', .05, A.garras(d)); F.en(F.R.hitIn + .15, () => { F.fx.puff(V(A.off.x, .06, A.base.z + .75), '#6a4a44', 12, .5, .4); S.suelo(); F.cam.shake(.7); F.arena.shake = 1; }); }
  },
  acecho: { ini(F, u, a) { F.aR.avienta(1.05); S.whoosh(.5); a.xT = (a.lado || 0) * .50; } },
  estatua: {
    ini(F, u, a, w) { S.piedra(); a.t0 = a.w0 * F.R.wk; u.piedra = 0; F.cara(F.aR, 'piedra', { d: w - .32, a: a.t0 * .6, s: .05, pri: 4 }); F.aR.mspeed = F.R.mv.wind * .95 / a.t0; },
    tic(F, u, a, t, w, dt) { const A = F.aR, q = t > a.t0 && t < w - .13; if (q) { A.mspeed = 0; A.breath = 0; u.piedra = Math.min(1, u.piedra + dt * 7); if (Math.random() < .12) F.fx.alp.add({ cell: 4, pos: A.chest().add(V(rnd(-.3, .3), rnd(-.5, .3), .15)), v: V(0, -.2, 0), g: 2.4, s: .03, s1: .09, life: .5, c: '#c8b27a', al: .35 }); } else if (t >= w - .13) { if (!a.sol) { a.sol = 1; A.mspeed = Math.max(.01, (F.R.mv.wind - A.mt) / .13); } u.piedra = Math.max(0, u.piedra - dt * 9); } if (!a.oj && t > w - .36) { a.oj = 1; F.cara(A, 'amenaza', { d: .5, a: .03, s: .1, pri: 5 }); for (const p of u.ojos()) F.fx.glint(p, '#8affe0', .5); S.despierta(); } }
  },
  enjambre: {
    ini(F, u, a, w) { S.sand(w); F.fx.swarm(() => F.aR.chest(), 34, 9, NEGRO, w * 1.05, .75); },
    tic(F, u, a, t, w, dt) { if (Math.random() < dt * 26) { const s = rnd(-1, 1); F.fx.alp.add({ cell: 9, pos: V(s * 1.6, .05, F.aR.base.z + rnd(-.4, .5)), s: rnd(.06, .11), life: .55, c: NEGRO, al: 1, pow: 8, fn: (o, k) => { const c = F.aR.chest(); o.pos.set(s * 1.6 * (1 - k), .05 + c.y * k * k, F.aR.base.z + .2); o.a = s > 0 ? 1.57 : -1.57; } }); } },
    sale(F, u) { S.enjambre(); const A = F.aR, h = F.R.hitIn; for (let i = 0; i < 46 * (.5 + .5 * F.fx.lowq); i++) { const a = A.chest().add(V(rnd(-.5, .5), rnd(-.3, .5), .3)), b = F.pj().add(V(rnd(-.30, .30), rnd(-.42, .20), rnd(-.12, .10))), m = V(rnd(-.5, .5), rnd(-.1, .5), 0), sl = V(rnd(-1.4, 1.4), rnd(-.3, 1.2), rnd(-.2, .5)), ph = rnd(0, 6); F.fx.alp.add({ cell: 9, pos: a.clone(), s: rnd(.07, .13), life: h + .5, wait: rnd(0, .10), c: NEGRO, al: 1, pow: 9, fn: (o, k) => { const t = k * (h + .5) / h; if (t < 1) o.pos.copy(a).lerp(b, t * t).addScaledVector(m, Math.sin(t * 3.14)); else o.pos.copy(b).addScaledVector(sl, (t - 1) * .5).y -= (t - 1) ** 2 * .5; o.a = Math.sin(o.t * 22 + ph) * .6 + 3.14; } }); } },
    pego(F) { F.amb.sand = .85; F.en(1.3, () => { F.amb.sand = 0; }); }
  },
  carga: {
    ini(F, u, a, w) { a.faltan = a.rompe; u.zT = 0; S.zap(.4, .12); F.ui.rompe(a.faltan, w); },
    tic(F, u, a, t, w, dt) {
      const A = F.aR, q = t / w, p = A.handPos(F.R.sd, V()), k = q * q; F.arena.light(p, '#8fd0ff', 1.5 + 5 * k); if (Math.random() < dt * (10 + 40 * q)) F.fx.bolt(Math.random() < .5 ? A.headC().add(V(rnd(-.12, .12), .16, 0)) : A.chest().add(V(rnd(-.3, .3), rnd(-.3, .2), .1)), p, '#8fcaff', .10, .006 + .008 * q, .13);
      F.fx.add.add({ cell: 0, pos: p.clone(), s: .16 + .50 * k, life: .05, c: '#7cc4ff', b: .5 + .9 * k, zo: .2 }); if ((u.zT -= dt) < 0) { u.zT = .24 - .12 * q; S.carga(q); } F.cam.sh = Math.max(F.cam.sh, .12 * k * F.cam.red);
    },
    sale(F) { S.thunder(); F.arena.rayo(.8); F.ui.rompe(0); }, pego(F) { const p = F.pj(); for (let i = 0; i < 5; i++) F.fx.bolt(p, p.clone().add(V(rnd(-.7, .7), rnd(-.7, .5), rnd(-.2, .2))), '#cfe8ff', .22, .012, .16); F.arena.rayo(1.4); }
  },
  trueno: {
    ini(F, u) { u.zT = 0; S.zap(.7, .10); },
    tic(F, u, a, t, w, dt) { const A = F.aR; if (Math.random() < dt * 26) for (const d of ['L', 'R']) F.fx.bolt(A.handPos(d), A.handPos(d).add(V(rnd(-.25, .25), rnd(-.3, .3), .1)), '#8fcaff', .09, .008, .09); },
    sale(F) { const A = F.aR; F.en(F.R.hitIn, () => { const y = F.vista.cy + .02, z = A.base.z + .55; S.thunder(); S.punch(1.7); F.arena.rayo(1.5); F.cam.shake(1.1); F.pipe.fx.radial = .4; for (const [r, l, w, b] of [[2.7, .46, .085, .62], [2.2, .36, .05, .5], [3.3, .60, .03, .5]]) F.fx.anillo(V(0, y, z), '#5fb4ff', r, l, w, b); for (let i = 0; i < 6; i++) { const g = rnd(-1.2, 1.2), b = V(Math.sin(g) * 1.5, y + rnd(-.05, .05), z + Math.cos(g) * 1.2); F.fx.bolt(V(0, y, z), b, '#cfe8ff', .20, .012, .10); } }); }
  },
  mordida: {
    ini(F, u, a) { S.growl('farol', 1.0, .7); a.lx = u.azar([-1, 1]) * .60; }, tic(F, u, a, t, w, dt) { a.xT = a.lx * sua(cl((t / w - .04) / .40)); F.aR.off.x = a.xT; if (t > w * .5 && Math.random() < dt * 20) F.fx.alp.add({ cell: 6, pos: F.aR.headC().add(V(rnd(-.12, .12), -.14, .16)), v: V(0, -.2, .1), g: 6, s: .008, life: .5, c: '#c8fff4', al: .7, floor: .02, streak: .4 }); },
    sale(F, u, a) { const A = F.aR, x0 = A.off.x; F.fx.job(F.R.hitIn, k => { A.off.x = x0 * (1 - .66 * k * k); }); S.whoosh(1.6); F.en(F.R.hitIn, () => { S.mordida(); F.cara(F.aR, 'muerde', { d: .45, a: .02, s: .2, pri: 5 }); }); },
    pego(F) { const R = F.R; R.hp = Math.min(R.max, R.hp + R.max * .05); F.ui.vida(); F.fx.drain(F.pj(), () => F.aR.chest(), '#5dffe0', 16); F.ui.aviso('Te robó vida', 'rojo'); }
  },
  destello: {
    ini(F, u, a, w) { S.brillo(w); u.zT = 0; }, tic(F, u, a, t, w) { const p = F.aR.world('luz3', V()), k = (t / w) ** 2; F.fx.add.add({ cell: 0, pos: p.clone(), s: .18 + .85 * k, life: .05, c: '#ffd27a', b: .6 + 1.6 * k, zo: .25 }); F.arena.light(p, '#ffcf7a', 2 + 9 * k); },
    sale(F) { F.en(F.R.hitIn, () => { const p = F.aR.world('luz3', V()); F.fx.glint(p, '#fff2c8', 2.6); F.pipe.fx.flash.set('#fff0c4').multiplyScalar(F.J.estado === 'guardia' ? .42 : 1.0); F.arena.light(p, '#fff0c4', 12); S.flash(); }); },
    pego(F, u) { u.ciego = u.ciegoT = 1.7; F.ui.aviso('Deslumbrado', 'gris'); F.J.st = Math.max(0, F.J.st - 35); }
  },
  vuelo: {
    ini(F, u, a, w) { const A = F.aR; S.bats(.7); A.wingT = 1.1; F.R.inv = w * .84; a.xT = 0; u.marca(0, F.aJ.base.z - .10, .50, '#ff2a40', .75); F.en(w * .15, () => { if (F.R.atk === a) { S.whoosh(1.5); F.fx.puff(V(0, .05, A.base.z), '#4a2028', 9, .5, .35); } }); },
    tic(F, u, a, t, w) { const q = t / w, m = u.piso; if (q < .34) { m.visible = q > .2; u.marcaX(0, F.aR.base.z + (F.aJ.base.z - F.aR.base.z) * sua(cl((q - .2) / .14))); u.marcaT(0); } else if (q < .60) { u.marcaX(Math.sin((q - .34) / .26 * Math.PI * 2) * .55 * (a.lado < 0 ? 1 : -1) + a.lado * .58 * sua((q - .34) / .26)); } else { u.marcaX(a.lado * .58); u.marcaT((q - .60) / .40); if (!a.gl) { a.gl = 1; S.tell(1); } } if (q > .42) { F.aR.off.x = a.xT = a.lado * .58; } },
    sale(F) { S.whoosh(2); S.growl('vesperia', .9, .4); }
  },
  sombras: {
    ini(F, u, a, w) { const A = F.aR; a.p0 = a.pre * F.R.wk; a.sl = [-1, 0, 1].filter(x => x !== a.lado); u.ord = [0, 1, 2]; u.sw = -1; S.mask(); A.stop(); F.fx.dobles([{ x: 0 }, { x: 0 }], w + .5, '#ff9a4a'); u.rev = [[0, 1], [1, 2], [0, 2]].sort(() => Math.random() - .5); a.pos = [0, 0, 0]; A.ch.cu.uRim.value.set(0, 0, 0); },
    tic(F, u, a, t, w) { // se reparten, se cruzan y cada quien queda en su lugar; el de verdad conserva los ojos
      const A = F.aR, X = .66, q = cl(t / a.p0), n = 3, abre = sua(cl(q / .22)), k = cl((q - .22) / .78) * n, i = Math.min(n - 1, k | 0), f = sua(cl(k - i)); const sit = [a.lado, a.sl[0], a.sl[1]]; // al final: real, doble 1, doble 2
      const P = sit.map(x => x); for (let j = n - 1; j > i; j--) { const [b, c] = u.rev[j]; [P[b], P[c]] = [P[c], P[b]]; } const [b, c] = u.rev[i], Pa = P.slice(); [Pa[b], Pa[c]] = [Pa[c], Pa[b]]; const x = P.map((v, j) => (Pa[j] + (v - Pa[j]) * f) * X * abre), z = P.map((v, j) => Math.sin(f * Math.PI) * .30 * Math.sign(v - Pa[j]) * abre);
      A.off.x = a.xT = x[0]; A.off.z = z[0]; const d = F.fx.dob; if (d) d.L.forEach((g, j) => { g.visible = true; g.position.set(x[j + 1] - x[0], 0, z[j + 1] - z[0]); for (const m of g.children) m.visible = m.userData.de.visible; }); if (i !== u.sw && q > .22) { u.sw = i; S.whoosh(.8); }
      if (t >= a.p0 && !a.va) { a.va = 1; A.play(F.R.mv, { speed: F.R.mv.wind / (w - a.p0), aim: F.aimJ }); A.fase = 'aviso'; } A.ch.cu.uTint.value.setScalar(1 - .86 * abre); for (const p of u.ojos()) F.fx.add.add({ cell: 0, pos: p, s: .11, life: .05, c: '#ffb45a', b: 2.2, zo: .25 });
    },
    sale(F) { const A = F.aR; A.ch.cu.uTint.value.setScalar(1); if (F.fx.dob) { F.fx.dob.t = .16; } F.fx.puff(A.chest().add(V(0, 0, -.2)), '#2a1450', 6, .5, .5); }
  },
  // ---- Tizón. La calabaza sale volando, y luego vuelve por la espalda de quien juega
  lanza: {
    ini(F, u, a, w) { S.risaC(4, .7); const q = F.aR.jin; if (q) q.brasa(.8); F.cara(F.aR, 'risa', { d: w * .8, a: .08, s: .1, pri: 2 }); },
    tic(F, u, a, t, w, dt) { if (Math.random() < dt * 40 * (t / w)) { const p = F.aR.headC(); F.fx.add.add({ cell: 0, pos: p.add(V(rnd(-.12, .12), rnd(-.10, .12), .05)), v: V(0, .5, 0), s: rnd(.04, .09), s1: .01, life: rnd(.2, .4), c: '#ff8a2a', b: 1.3 }); } if (t > w - .28 && !a.gl) { a.gl = 1; F.fx.glint(F.aR.headC().add(V(0, .04, .16)), '#ffd27a', .7); S.tell(1); } },
    sale(F, u, a) { // .08 s despues suelta la mano; llega a la cara en el impacto
      const A = F.aR, q = A.jin, h = F.R.hitIn; if (!q) return; F.en(.07, () => { if (F.R.atk !== a || q.vu) return; S.whoosh(1.9); const a0 = A.headC(V()), z = F.pj(), d = Math.max(.12, h - .07); a.vu = 1; q.vuela(k => { const w = k * 1.9; if (w < 1) return V(a0.x + (z.x - a0.x) * w, a0.y + (z.y - a0.y) * w + Math.sin(w * Math.PI) * .16, a0.z + (z.z - a0.z) * w); const e = (w - 1) / .9; return V(z.x + (a.pasa || .1) * 1.5 * e, z.y + .35 * e, z.z + 2.7 * e); }, d * 1.9, { gira: 2.4, espera: 1 }); });
    },
    pego(F, u, a) { u.rebotaCal(1); }
  },
  regresa: {
    ini(F, u, a, w) { // si la trae en la mano primero la avienta por encima; si ya anda afuera, regresa desde donde está
      const A = F.aR, q = A.jin; S.risaC(6, .5); if (!q) return; const z = F.pj(), y0 = z.y + .95, tt = w + F.R.mv.hit - F.R.mv.wind, af = q.vu && q.vu.espera, p0 = af ? A.root.localToWorld(A.rig.cal.vp.clone()) : A.headC(V()), lej = V(z.x + .55, y0, z.z + 3.0), pA = af ? .10 : .36, w0 = tt / (tt + .20); if (!af) { S.whoosh(1.4); A.rig.cal.v = 1; } a.pz = 1;
      q.vuela(k => { const g = k / w0; if (g < pA) { const e = g / pA; return p0.clone().lerp(lej, e).add(V(0, Math.sin(e * Math.PI) * (af ? 0 : .55), 0)); } if (g < 1) { const r = (g - pA) / (1 - pA), e = r ** 2.6; return V(z.x + .55 * Math.cos(r * 5) * (1 - e), y0 + (z.y + .06 - y0) * e + .25 * Math.sin(r * 9) * (1 - r), z.z + 3.0 * (1 - e)); } const f = (k - w0) / (1 - w0), m = A.handPos('L', V()); return V(z.x + (m.x - z.x) * f, z.y + .06 + (m.y + .10 - z.y - .06) * f, z.z + (m.z + .10 - z.z) * f); }, tt + .20, { gira: 2.8, fin: () => { S.punch(.5); q.brasa(1); } });
    },
    tic(F, u, a, t, w, dt) { const q = clv(t / w), p = F.pj(); if (Math.random() < dt * 50 * q) F.fx.add.add({ cell: 5, pos: V(p.x + rnd(-.35, .35), p.y + rnd(-.1, .4), p.z + .25), v: V(0, rnd(-.2, .3), -2.6), s: .016, life: .22, c: '#ff8a2a', b: 2.4 * q, streak: .5 }); F.arena.light(V(p.x, p.y + .3, p.z + .55), '#ff8a30', 3.4 * q * q); if (t > w - .34 && !a.gl) { a.gl = 1; S.tell(1); } },
    pego(F, u) { u.rebotaCal(1); }
  },
  llamarada: {
    ini(F, u, a, w) { u.zT = 0; S.tension(w * .8); const q = F.aR.jin; if (q) q.brasa(1); },
    tic(F, u, a, t, w, dt) { const p = F.aR.headC(V()), q = t / w; p.z += .16; if (Math.random() < dt * (20 + 60 * q)) { const g = rnd(0, 6.28), r = rnd(.35, .7); F.fx.add.add({ cell: 0, pos: p.clone().add(V(Math.cos(g) * r, Math.sin(g) * r, .1)), v: V(-Math.cos(g) * r * 2.6, -Math.sin(g) * r * 2.6, 0), s: rnd(.03, .07), s1: .01, life: .36, c: Math.random() < .6 ? '#ff7a20' : '#ffc060', b: 1.8 }); } F.arena.light(p, '#ff8a30', 1 + 6 * q * q); if (q > .3) { const j = F.aR.jin; if (j) j.brasa(q * 1.4); } },
    sale(F, u, a) { S.llamarada(.95); const A = F.aR, h = F.R.hitIn, z = F.pj(); F.arena.light(z, '#ff9a40', 9); F.fx.job(h + .55, (k, dt) => { const p = A.ch.bones.jaw ? A.headC(V()) : A.chest(); p.y -= .05; p.z += .15; const n = 5 * (.4 + .6 * F.fx.lowq); for (let i = 0; i < n; i++) { const b = z.clone().add(V(rnd(-.26, .26), rnd(-.34, .24), .1)), v = b.sub(p).multiplyScalar(1 / h * rnd(.8, 1.15)); F.fx.add.add({ cell: Math.random() < .5 ? 3 : 0, pos: p.clone().add(V(rnd(-.05, .05), rnd(-.03, .03), 0)), v, dr: .9, s: rnd(.07, .12), s1: rnd(.34, .60), a: rnd(0, 6.28), va: rnd(-3, 3), life: h * rnd(1.1, 1.7), c: Math.random() < .55 ? '#ff6a14' : Math.random() < .6 ? '#ff9a34' : '#ffd890', b: .85, pow: 2.4 }); } if (Math.random() < .7) F.fx.alp.add({ cell: 4, pos: z.clone().add(V(rnd(-.4, .4), rnd(0, .4), rnd(-.2, .1))), v: V(rnd(-.2, .2), .6, .1), dr: .8, s: .10, s1: .44, life: .8, c: '#2a201c', al: .30, in: .2 }); }); F.cam.shake(.7); },
    pego(F, u) { F.pipe.fx.flash.set('#ff7a20').multiplyScalar(.5); F.J.st = Math.max(0, F.J.st - 30); F.ui.aviso('Te chamuscó', 'rojo'); }
  },
  cabalgata: { // el caballo salta de entre las tumbas y cruza el ring por ese lado
    ini(F, u, a, w) {
      const c = cuadra.c; S.relincho(1); a.xl = (a.lado || 0) * .46; u.marca(a.xl, F.aJ.base.z - .10, .44, '#ff7a20', .45); u.surco(F).pone(a.xl, -2.55, F.aJ.base.z + .15, F.aR.ch.frio); if (!c) return; if (F.arena.id === 'tizon') { c.enFondo(F.arena.scene); c.relincha(); } a.cb = c;
    },
    tic(F, u, a, t, w, dt) { const q = t / w; u.marcaT(q); u.surco(F).va(q); if (!a.sal && q > .52) { a.sal = 1; S.galope(w * .5 + .4, 1); const c = a.cb; if (c) { F.arena.scene.add(c.g); const z = F.aJ.base.z - .1, tt = w * (1 - q) + (F.R.mv.hit - F.R.mv.wind), x = a.xl, p0 = F.arena.id === 'tizon' ? V(FONDO.x, -1.1, FONDO.z) : V(x * 4, -.6, -9), D1 = tt; c.embiste(p0, V(x, 0, 6), D1 * 1.75, { paso: (k, o) => { const s = k * 1.75, z1 = z - 1.15; if (s < 1) { const e = s ** 1.35; o.set(p0.x + (x - p0.x) * Math.min(1, e * 1.25), s < .55 ? p0.y : p0.y * (1 - (s - .55) / .20) * (s < .75 ? 1 : 0) + (s < .80 ? Math.sin((s - .55) / .25 * Math.PI) * .75 : 0), p0.z + (z1 - p0.z) * e); } else o.set(x, 0, z1 + (s - 1) / .75 * 6.5); c.g.rotation.y = s < .8 ? Math.atan2(x - o.x, 2.2) * .9 : 0; } }); } } if (a.sal) F.cam.sh = Math.max(F.cam.sh, .20 * q * q * F.cam.red); },
    sale(F, u, a) { S.whoosh(2); F.en(F.R.hitIn, () => { F.cam.shake(1.4); F.arena.shake = 1.4; S.suelo(); for (let i = 0; i < 26 * F.fx.lowq; i++) F.fx.add.add({ cell: 5, pos: V(a.xl + rnd(-.25, .25), rnd(.02, 1.3), F.aJ.base.z + rnd(-.8, .4)), v: V(rnd(-1.2, 1.2), rnd(.2, 2), rnd(1, 4)), g: 4, s: rnd(.014, .026), life: rnd(.3, .7), c: Math.random() < .7 ? '#ff8a2a' : '#ffd27a', b: 2.4, streak: .6, floor: .02 }); F.fx.puff(V(a.xl, .08, F.aJ.base.z - .4), '#3a2c22', 10, .6, .5, .8); }); }
  },
  puno: {
    ini(F, u, a, w) { u.punoIni(a, w); S.whoosh(.7); }, tic(F, u, a, t, w) { u.punoTic(a, cl(t / w), 0); }, sale(F, u, a) { S.whoosh(1.7); a.golpe = F.R.hitIn; }
  }
};

const BRILLO = { lobo: '#ffb43a', momia: '#4affd8', galvano: '#d8f0ff', farol: '#ffe27a', vesperia: '#ff3448', umbra: '#d8b0ff', tizon: '#ffc050' };
const clv = x => cl(x);
export class Furia {
  constructor(F) {
    this.F = F; this.id = F.idR; this.d = FURIA[F.idR]; this.on = 0; this.k = 0; this.kT = 0; this.marcas = 0; this.veces = 0; this.esc = null; this.nueva = []; this.turno = 0; this.vio = {}; this.t = 0; this.ciego = 0; this.caido = 0; this.sig = null; this.piedra = 0; this.ult = 0; this.rep = 0; this.zT = 0; this.oT = 0; this.aT = 0; this.rotaT = 0;
    const cu = F.aR.ch.cu; cu.uIraC.value.set(this.d.piel).multiplyScalar(this.d.fp || 1); cu.uIra.value = 0; cu.uMit.value = 0; F.aJ.ch.cu.uIra.value = 0; F.aJ.ch.cu.uMit.value = 0;
  }
  // ---- cuando entra
  toca() { const { F } = this, R = F.R; if (this.on || this.esc || F.practica) return false; if (F.rg.furia && (!this.veces || F.t > (this.rotaT || 0) + 7)) return true; return !this.veces && R.hp <= R.max * .5; }
  alPararse() { const { F } = this; return !F.practica && (!this.veces || this.caido || F.R.caidas >= 2); }
  entra(corta = 0) {
    const { F, d } = this, R = F.R, A = F.aR; this.on = 1; this.max = this.marcas = F.nivel === 'suave' ? 2 : 3; if (!this.veces) this.nueva = d.nueva.slice(); this.veces++; this.turno = 0; this.caido = 0; this.corta = corta;
    F.fase = 'furia'; F.setJ('libre'); F.aJ.stop(); F.corta(); F.fila.length = 0; F.inBuf = null; R.cola = []; F.seqR = null; F.setR('espera'); R.espera = 9; R.invis = 0; R.inv = 0; R.sinG = 0; R.dot = null; R.electro = 0; F.ui.efecto(null); F.J.combo = 0; F.ui.combo(0); F.slowT = 0; A.ch.cu.uFade.value = 1; A.off.set(0, 0, 0); A.vy = A.vz = 0; A.breath = 1; F.fx.trailOff(A); F.fx.trailOff(F.aJ); F.trailJ = F.trailR = 0; F.pipe.fx.hurt = 0;
    const e = this.esc = { t: 0, T0: corta ? .45 : .95, fin: corta ? 1.75 : 2.55 }; F.aJ.ch.root.visible = false; F.cam.modo('furia'); F.cam.f0 = e.T0; F.cam.toma = -1; A.guardia('abierta'); A.play(M['ira_' + this.id], { speed: .95 / e.T0 }); F.cara(A, 'coraje', { d: e.T0 + .1, a: e.T0 * .5, s: .05, pri: 5 }); S.tension(e.T0); S.heart(); musicaFuria(-1);
    for (let i = 0; i < 14; i++) { const g = i / 14 * 6.283; F.en(rnd(.02, e.T0 * .55), () => F.fx.drain(A.chest().add(V(Math.cos(g) * 1.1, Math.sin(g) * 1.0, .1)), () => A.chest(), d.color, 3, e.T0 * .5)); }
  }
  salta() { const e = this.esc; if (e && this.vista && e.t > .9) { if (!e.b) { e.b = 1; this.estalla(); } e.t = e.fin; } }
  escena(dt) {
    const { F, esc: e } = this; e.t += dt; const u = cl(e.t / e.T0); if (!e.b) { F.cam.sh = Math.max(F.cam.sh, .16 * u * u * F.cam.red); this.F.aR.ch.cu.uIra.value = u * u * .7 * (.6 + .4 * Math.sin(e.t * 34)); }
    if (!e.b && e.t >= e.T0) { e.b = 1; this.estalla(); } if (!e.c && e.t >= e.fin) { e.c = 1; this.empieza(); }
  }
  estalla() {
    const { F, d, id } = this, A = F.aR, c = A.chest(), fx = F.fx, pf = F.pipe.fx; this.kT = 1; this.k = 1; A.mspeed = 1; F.arena.furia(d.amb); F.arena.excite = 2.4; S.crowd(2.2, 3.2); S.estallido(); S.growl(F.cr.voz, 1.6, 1.4); F.cam.shake(1.5); F.cam.golpe(1.2); pf.flash.set(d.color).multiplyScalar(.85); pf.radial = .7; pf.chroma = 1; F.vib([50, 30, 90]);
    F.cara(A, 'grito', { d: 1.35, a: .05, s: .3, pri: 5, sigue: () => F.cara(A, 'amenaza', { d: .6, a: .1, s: .2, pri: 2 }) }); fx.anillo(V(0, .04, A.base.z), d.color, 3.4, .75, .16, 1.2); fx.anillo(V(c.x, c.y - .15, c.z), d.color, 1.9, .42, .07, .9); fx.rise(V(0, .7, A.base.z), d.color, 46, 0, .07, 2.4, .9, 1.3); fx.puff(V(0, .08, A.base.z), '#4a4040', 14, .7, .4);
    if (id === 'lobo') F.en(.10, () => S.howl()); else if (id === 'momia') { S.sand(2.4); fx.swarm(() => A.chest(), 44, 9, NEGRO, 2.3, .95); F.amb.sand = .7; F.en(1.3, () => { F.amb.sand = 0; }); } else if (id === 'galvano') { S.thunder(); F.arena.rayo(1.8); for (const s of ['L', 'R']) fx.bolt(V(rnd(-.8, .8), 4.6, A.base.z - .3), A.handPos(s), '#cfe8ff', .34, .018, .28); } else if (id === 'farol') { S.water(1.6); S.dark(); for (let i = 0; i < 34; i++) fx.add.add({ cell: 15, pos: V(rnd(-1.3, 1.3), rnd(0, .8), rnd(-1.4, .2)), v: V(rnd(-.3, .3), rnd(.8, 2.6), 0), s: rnd(.03, .11), life: rnd(.7, 1.6), wait: rnd(0, .5), c: '#9ff', b: .8 }); } else if (id === 'vesperia') { S.bats(1.2); fx.bats(c, c.clone().add(V(0, 1.2, -.5)), 44, 1.4, 1.0); } else if (id === 'umbra') { S.fuego(1.8); fx.preparaDobles(A); this.brasas(40); } else if (id === 'tizon') { S.fuego(1.8); this.brasas(46); this.conCabeza(1); F.en(.16, () => { S.relincho(1.2); if (cuadra.c && F.arena.id === 'tizon') cuadra.c.relincha(() => { S.suelo(); F.cam.shake(.5); }); }); }
    if (id === 'lobo' || id === 'vesperia') { this.marca(0, 0, .01, '#000000', 0); this.piso.material.uniforms.k.value = 0; } else if (id === 'umbra') { this.creaPunos(); for (const m of [this.pL, this.pR]) { m.material.uniforms.k.value = 0; m.position.set(0, 1, A.base.z); m.visible = true; } } F.en(.12, () => { for (const m of [this.piso, this.pL, this.pR]) if (m) m.visible = false; });
    this.media(1); F.ui.furia(d.nombre, F.cr.nombre.replace('Maestro ', '') + ' se enfurece', d.color, this.marcas, this.max); musicaFuria(1); if (F.ui.vioFuria) this.vista = F.ui.vioFuria(id);
  }
  empieza() { const { F } = this, R = F.R, A = F.aR; this.esc = null; if (!this.on) return; F.aJ.ch.root.visible = true; F.cam.modo('pelea'); F.cam.snap = 1; F.fase = 'pelea'; F.setR('espera'); R.espera = .50; R.guardia = 'alta'; A.stop(); F.poseGuardia(); }
  // Umbra: media cara ríe y media llora
  media(v) { const { F } = this, m = F.aR.ch.meshes; if (!m.mascara_risa) return; F.aR.ch.cu.uMit.value = v; if (v) { F.aR.ch.cu.uVol.value = 1; m.mascara_risa.visible = m.mascara_llanto.visible = true; } else { m.mascara_risa.visible = true; m.mascara_llanto.visible = false; } }
  // ---- que ataque sigue
  plan() {
    // La primera demostración de cada poder se mantiene en el orden original.
    if (this.nueva.length && this.turno++ % 2 === 0) return this.nueva.shift().map(a => ({ ...a }));
    const { F } = this;
    return F.estrategia?.elige(F.t, this.d.pat) || pick(this.d.pat).map(a => ({ ...a }));
  }
  azar(o) { let v = pick(o); if (v === this.ult && ++this.rep > 1) v = pick(o.filter(x => x !== this.ult)); if (v !== this.ult) this.rep = 0; this.ult = v; return v; }
  // resuelve lo que depende del momento: de que lado viene, cuanto se congela, cuanto tarda en acomodarse
  prepara(a) {
    const sg = this.F.rg.sinG && a.guardia; if (sg) { a.guardia = 0; a.e = 'LRD'; a.s = 0; }
    if (a.lado === '?') a.lado = this.azar([-1, 1]); else if (a.lado === '3') a.lado = this.azar([-1, 0, 1]);
    if (a.lado) { a.e = a.lado < 0 ? 'R' : 'L'; if (a.s !== 0) a.s = a.lado < 0 ? 1 : -1; } else if (a.lado === 0) { if (a.sp === 'sombras') { a.m = 'rGancho'; a.e = 'D'; } else if (a.sp === 'puno') { a.m = 'batutaA'; a.s = 0; a.e = 'D'; } }
    if (a.hielo) { a.w0 = a.w; a.w += rnd(...a.hielo); } if (a.pre) a.w += a.pre; const c = sg ? 'Hoy no hay guardia: esquívalo' : this.d.consejo[a.sp]; if (c && !this.vio[a.sp]) { this.vio[a.sp] = 1; this.F.ui.consejo(c, sg ? 'singuardia' : this.id + a.sp); }
  }
  compas(a) { // enseña tres pasos y luego los baila
    this.F.bai = 0; const { F } = this, A = F.aR, B = .56 * F.R.wk, L = []; F.setR('prepara'); F.R.atk = a; for (let i = 0; i < 3; i++) L.push(pick(['L', 'R', 'D'].filter(x => i < 2 || x !== L[0] || x !== L[1]))); a.pasos = L; A.wingT = 1; F.cara(A, 'burla', { d: .5 + B * 3, a: .15, s: .2, pri: 2 });
    L.forEach((q, i) => F.en(.34 + i * B, () => { if (F.R.atk !== a || F.R.estado !== 'prepara' || F.fase !== 'pelea') return; const s = q === 'R' ? -1 : 1; A.play(q === 'D' ? M.vesperia_reverencia : M[s > 0 ? 'vesperia_pasoI' : 'vesperia_pasoD']); S.nota(i); F.ui.flecha(q, B * .86, '#ff9ab0'); F.fx.glint(A.chest().add(V(q === 'D' ? 0 : -s * -.5, q === 'D' ? -.4 : .3, .2)), '#ff8aa4', .5); }));
    F.seqR = { t: .34 + 3 * B + .34, f: () => { F.R.cola = L.map((q, i) => { const f = i === 2; return at(q === 'D' ? 'rGancho' : i % 2 ? 'rGancho' : 'rDirecto', i ? .36 : .46, 11 + i * 3, q, { sp: 'acecho', lado: q === 'D' ? undefined : q === 'R' ? -1 : 1, b: .25, o: f ? 2.1 : .5, n: f ? 9 : 2, firma: f, callado: 1, nota: i }); }); F.siguiente(); } };
  }
  inicia(a, w) { const p = SP[a.sp]; if (this.sig && this.sig !== a) this.limpia(); this.sig = a; if (a.nota !== undefined) S.nota(a.nota); if (p && p.ini) p.ini(this.F, this, a, w); }
  avisa(a, t, w, dt) { const p = SP[a.sp], A = this.F.aR; if (p && p.tic) p.tic(this.F, this, a, t, w, dt); if (a.xT === undefined && a.sp !== 'bruma') A.off.x *= Math.exp(-dt * 9); if (a.xT !== undefined && a.sp === 'acecho') A.off.x += (a.xT - A.off.x) * (1 - Math.exp(-dt * 13)); }
  suelta(a) { const p = SP[a.sp]; if (p && p.sale) p.sale(this.F, this, a); }
  fallo(a) { const { F } = this, A = F.aR; if (a.sp === 'lanza' && A.jin) F.en(.10, () => { if (A.jin.vu && A.jin.vu.espera && !F.R.cola.length && F.R.atk === a) A.jin.vuelve(.6); }); if (this.on && a.firma && a.s === 0) F.en(.36, () => { if (['abierto', 'mareado'].includes(F.R.estado) && A.move && !A.move.loop) A.stop(); }); } // si cayó al piso se para pronto, para que se vea la abertura
  pego(a) { const p = SP[a.sp]; if (p && p.pego) p.pego(this.F, this, a); }
  // Tizón se pone o se quita la cabeza: cambian su postura y su guardia
  conCabeza(v) { const { F } = this, A = F.aR; if (this.id !== 'tizon') return; const c = CHARS.tizon; if (!A.pose0) A.pose0 = new Float32Array(A.base0); A.base0 = v ? mk({ ...c.pose, lx: .27, ly: 1.40, lz: .46, le: 30, lr: 50, pyaw: -14, hrol: 0, cue: 1 }, STANCE) : new Float32Array(A.pose0); A.est = v ? GUARDIAS.tizonF : GUARDIAS.tizon; A.rig.pu = A.est.pu; A.gz = null; if (A.jin) A.jin.furia(v ? 1 : 0); if (!v) A.stance.set(A.base0); this.F.poseGuardia(); }
  // la calabaza rebota y vuelve a la mano
  rebotaCal(s) { const { F } = this, q = F.aR.jin; if (!q) return; const p = F.pj(), A = F.aR; q.vuela(k => { const m = A.handPos('L', V()); return V(p.x + (m.x - p.x) * k, p.y + (m.y + .1 - p.y) * k + Math.sin(k * Math.PI) * .75, p.z + (m.z + .1 - p.z) * k); }, .62, { gira: -2.2 * s }); }
  // te cubriste a tiempo: se la regresas a la cara
  devuelve(a) { const { F } = this, q = F.aR.jin; if (!q || a.sp !== 'lanza') return; F.stats.regresa = (F.stats.regresa || 0) + 1; const p = F.pj(), A = F.aR; S.punch(1.2); F.en(.0, () => q.vuela(k => { const w = Math.min(1, k / .42), m = A.chest(V()); if (w < 1) return V(p.x + (m.x - p.x) * w, p.y + (m.y + .12 - p.y) * w + Math.sin(w * Math.PI) * .10, p.z + (m.z + .15 - p.z) * w); const e = (k - .42) / .58, h = A.handPos('L', V()); return V(m.x + (h.x - m.x) * e, m.y + .12 + (h.y - m.y) * e + Math.sin(e * Math.PI) * .6, m.z + .15 + (h.z - m.z) * e); }, .72, { gira: -3 })); F.en(.30, () => { if (F.fase !== 'pelea') return; const c = A.chest(); c.z += .15; F.J.lado = 1; F.conecta(14 * F.cj.pw, 'gancho', c, 1.4, 1); F.ui.aviso('¡Regresada!', 'oro'); if (F.R.estado !== 'cae') F.marea(2.0, 8); }); }
  // ---- marcas
  cobra(n = 1) {
    if (!this.on || this.esc || this.F.fase !== 'pelea' || this.F.R.estado === 'cae') return; const { F, d } = this; this.marcas = Math.max(0, this.marcas - n); F.stats.apag += n; F.ui.marcas(this.marcas, this.max); S.apaga(); const h = F.aR.headC(); F.fx.puff(h.add(V(0, .15, 0)), '#3a3034', 5, .30, .5, .9); F.fx.rise(h, d.color, 10, 5, .05, 2, .2, .7); if (this.marcas <= 0) this.rompe(); else F.ui.consejo('Con llamas aguanta más: apágalas todas', 'llamas');
  }
  // el golpe le hace menos: se ve una onda de su color
  toque(p, k = 1) { if (!this.on || this.F.J.estado === 'especial') return; const { F, d } = this; F.fx.add.add({ cell: 2, pos: p.clone().add(V(0, 0, .05)), s: .10, s1: .34 + .16 * k, life: .22, c: d.color, b: .8 }); for (let i = 0; i < 4; i++) F.fx.add.add({ cell: 5, pos: p.clone(), v: V(rnd(-1.6, 1.6), rnd(-.4, 1.8), rnd(.1, .8)), g: 3, s: rnd(.012, .022), life: rnd(.25, .5), c: d.color, b: 2, streak: .5 }); }
  // cuanto daño le entra: las técnicas y los poderes lo atraviesan
  dura() { return this.on && this.F.J.estado !== 'especial' ? .52 : this.F.t < this.rotaT ? 1.15 : 1; }
  rompe() {
    const { F, d } = this, A = F.aR, c = A.chest(), pf = F.pipe.fx; this.apaga(); this.rota = 1; this.rotaT = F.t + 3.6; F.stats.furias = (F.stats.furias || 0) + 1; S.rompeFuria(); S.crowd(2, 2.6); F.slow(.24, .6); F.cam.golpe(1); F.cam.shake(1); pf.flash.set(d.color).multiplyScalar(.30); pf.radial = .5; F.fx.anillo(c, d.color, 2.3, .5, .07, .6); F.fx.rise(c, d.color, 40, 5, .07, 2.6, .5, 1.1); F.ui.furiaRota(); F.vib([20, 30, 60]);
    F.cara(A, 'sorpresa', { d: .8, a: .02, s: .3, pri: 4 }); F.marea(3.4, 15); A.play(M.rechazoI); A.hit({ spit: -260, pz: -3, hpit: -240 }); F.furia(.5);
  }
  // termina la furia (se rompe, cae o acaba la pelea)
  apaga() { const { F } = this, A = F.aR; if (this.esc) { this.esc = null; F.aJ.ch.root.visible = true; } if (!this.on && !this.k) return; this.on = 0; this.kT = 0; this.limpia(); F.arena.furia(null); musicaFuria(0); F.ui.marcas(-1); this.media(0); A.wingT = 0; if (F.amb) { F.amb.sand = F.amb.dark = F.amb.water = 0; } if (this.id === 'umbra') F.fx.quitaDobles(); if (this.id === 'tizon') this.conCabeza(0); this.ciego = 0; }
  cae() { this.caido = this.on; this.apaga(); }
  // quita lo que haya dejado a medias un ataque interrumpido
  limpia() { const A = this.F.aR; this.sig = null; this.piedra = 0; A.ch.cu.uPie.value = 0; A.breath = 1; A.ch.cu.uTint.value.setRGB(1, 1, 1); for (const m of [this.piso, this.pL, this.pR]) if (m) m.visible = false; if (this.sur) this.sur.apaga(); if (this.F.fx.dob && this.id === 'umbra') { this.F.fx.dob.t = Math.min(this.F.fx.dob.t, .12); } if (this.id === 'tizon') { const q = this.F.aR.jin, c = cuadra.c; if (q && q.vu && q.vu.espera && !['aviso', 'golpea', 'recupera', 'abierto', 'mareado'].includes(this.F.R.estado)) q.vu = null; if (c && c.modo === 'carga' && c.ct < c.dur * .5 && this.F.fase !== 'pelea') c.g.visible = false; } this.F.ui.rompe && this.F.ui.rompe(0); }
  fuera() { this.apaga(); const s = this.F.arena.scene; for (const m of [this.piso, this.pL, this.pR]) if (m) { s.remove(m); m.geometry.dispose(); m.material.dispose(); } this.piso = this.pL = this.pR = null; if (this.sur) { this.sur.quita(); this.sur = null; } this.F.aR.ch.cu.uIra.value = 0; this.F.arena.furia(null, 1); }
  // ---- marca en la lona: donde va a caer
  marca(x, z, r, col, som) {
    if (!this.piso) { const m = this.piso = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { c: { value: new THREE.Color() }, k: { value: 1 }, u: { value: 0 }, s: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;uniform float k,u,s;varying vec2 v;void main(){float r=length(v),R=mix(1.02,.46,u),q=smoothstep(.055,0.,abs(r-R))*step(.001,u)+.8*smoothstep(.035,0.,abs(r-.46))*step(.001,u)+.30*u*smoothstep(.46,.36,r);gl_FragColor=vec4(c*q*k*1.5,s*k*smoothstep(.95,.15,r));}' })); m.rotation.x = -Math.PI / 2; m.renderOrder = 4; m.frustumCulled = false; this.F.arena.scene.add(m); }
    const m = this.piso, q = m.material.uniforms; m.position.set(x, .016, z); m.scale.set(r * 1.5, r * 1.5, 1); q.c.value.set(col); q.k.value = 1; q.u.value = 0; q.s.value = som; m.visible = true;
  }
  surco(F) { return this.sur || (this.sur = new Surco(F.arena.scene, F.fx)); }
  marcaT(u) { this.piso.material.uniforms.u.value = cl(u); } marcaX(x, z) { this.piso.position.x = x; if (z !== undefined) this.piso.position.z = z; }
  // ---- puños de sombra: los guantes del director, enormes, salen de los lados
  creaPunos() {
    if (!this.pL) { const mat = () => new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { k: { value: 0 }, c: { value: new THREE.Color('#ff8a3a') }, g: { value: 0 } }, vertexShader: 'varying float r;varying vec3 q;void main(){q=position;vec4 m=modelViewMatrix*vec4(position,1.);r=1.-abs(dot(normalize(normalMatrix*normal),normalize(-m.xyz)));gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform float k,g;uniform vec3 c;varying float r;varying vec3 q;float h(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}void main(){float f=pow(clamp(r,0.,1.),2.2);if(h(floor(q*90.))>k*1.6)discard;gl_FragColor=vec4(mix(vec3(.020,.008,.030),c*(1.3+g*2.),f*(.75+g*.5)),min(1.,k*1.2));}' }); for (const n of ['L', 'R']) { const o = this.F.aR.ch.meshes['guante' + n].geometry, g = new THREE.BufferGeometry(); g.setIndex(o.index); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(o.attributes.position.array), 3)); g.setAttribute('normal', o.attributes.normal); g.computeBoundingBox(); const c = g.boundingBox.getCenter(V()), t = n === 'L' ? 1 : -1; g.translate(-c.x, -c.y, -c.z); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(.36 * t, -.77, .52).normalize(), V(t, 0, 0))); const m = new THREE.Mesh(g, mat()); m.visible = false; m.renderOrder = 7; m.frustumCulled = false; this.F.arena.scene.add(m); this['p' + n] = m; } }
  }
  punoIni(a, w) {
    this.creaPunos(); a.ps = a.lado < 0 ? [this.pL] : a.lado > 0 ? [this.pR] : [this.pL, this.pR]; for (const m of [this.pL, this.pR]) m.visible = false; const c = this.F.fx; for (const m of a.ps) { const s = m === this.pL ? -1 : 1; c.puff(V(s * 1.25, 1.5, this.F.aJ.base.z - .3), '#1d0f1c', 7, .5, .75); }
  }
  punoTic(a, q, g) { // q: cuanto va del aviso; g: cuanto va del golpe
    if (!a.ps) return; const F = this.F, y = F.vista.cy + (a.lado ? -.02 : .06), z = F.aJ.base.z - .16, C = F.cam.c, W = Math.min(1, Math.tan(C.fov * Math.PI / 360) * C.aspect * (C.position.z - z) / 1.22), tam = .72 + .28 * W; for (const m of a.ps) { const s = m === this.pL ? -1 : 1, sal = sua(cl(q * 2.2)), j = Math.sin(this.t * 40) * .010 * q, x0 = s * W * (.94 + .30 * sua(cl((q - .4) / .6))), xc = s * (a.lado ? .10 : .15), x1 = -s * (a.lado ? .80 * W : -.13), h = cl(g), f = cl((g - 1) / .33), u = h * h * (3 - 2 * h); m.visible = true; m.position.set(x0 + (xc - x0) * h ** 1.7 + (x1 - xc) * f + j, y + (1 - sal) * -.25 + .06 * Math.sin(q * 5) * (1 - u), z - .22 * (1 - u)); m.rotation.set(0, s * (.62 - .50 * u), s * (.42 * sua(cl((q - .4) / .6)) - .16) * (1 - u)); m.scale.setScalar((1.62 + .14 * u) * tam * (.6 + .4 * sal)); m.material.uniforms.k.value = sal * (g > 1 ? Math.max(0, 1 - (g - 1) * 3.2) : 1); m.material.uniforms.g.value = cl((q - .55) / .45); if (g > 1.32) m.visible = false; }
  }
  // puntos del mundo donde estan sus ojos
  ojos() { const c = this.F.aR.ch, h = c.bones.head; return c.caraK ? c.caraK.ojos.map(e => V(...e.c).sub(h.userData.h).applyMatrix4(h.matrixWorld).add(V(0, 0, .02))) : []; }
  brasas(n = 1) { for (let i = 0; i < n; i++) this.F.fx.add.add({ cell: 5, pos: V(rnd(-1.8, 1.8), rnd(0, .8), rnd(-2.2, .4)), v: V(rnd(-.3, .3), rnd(.5, 1.5), rnd(-.1, .2)), s: rnd(.010, .024), life: rnd(.8, 1.9), c: pick(['#ffb050', '#ff7a28', '#ffd890']), b: 2.4, streak: .5, fn: o => { o.v.x += Math.sin(o.t * 5 + o.pos.y * 4) * .02; } }); }
  // ---- cada cuadro
  tic(dt, rdt) {
    const { F, d, id } = this, R = F.R, A = F.aR, cu = A.ch.cu, e = R.estado; this.t += dt; if (this.esc) this.escena(rdt); this.k += (this.kT - this.k) * (1 - Math.exp(-rdt * (this.kT ? 6 : 3.2))); if (this.k < .004 && !this.kT) this.k = 0;
    const av = e === 'aviso' || e === 'golpea', deb = e === 'mareado' || e === 'abierto'; if (this.sig && (R.atk !== this.sig || (!av && this.t - (this.sigT || 0) > .02))) { if (this.sig.ps) { const g = this.sig; g.fin = (g.fin || 0) + dt; this.punoTic(g, 1, 1 + g.fin / .34); if (g.fin > .12) this.limpia(); } else this.limpia(); } if (this.sig && av) this.sigT = this.t; if (this.sig && this.sig.ps && e === 'golpea') this.punoTic(this.sig, 1, cl(R.t / Math.max(.01, R.hitIn)));
    if (!this.esc || this.esc.b) { const g = this.k * (this.piedra ? 1 - this.piedra : av ? .45 : deb ? .30 : .80 + .20 * Math.sin(this.t * 4.6)); cu.uIra.value += (g - cu.uIra.value) * (1 - Math.exp(-rdt * 11)); }
    cu.uPie.value = this.piedra;
    if (this.ciego > 0) { this.ciego -= dt; const k = cl(this.ciego / this.ciegoT); F.pipe.fx.flash.set('#fff0c8').multiplyScalar(.55 * k * k + .10 * k); F.pipe.fx.sat = Math.min(F.pipe.fx.sat, 1 - .5 * k); }
    if (F.rg.oscuro && !this.on && A.ch.root.visible && e !== 'cae' && F.fase !== 'fin' && F.cam.m !== 'intro' && (this.oT -= dt) < 0) { this.oT = .026; for (const p of this.ojos()) F.fx.add.add({ cell: 0, pos: p, s: .066, s1: .034, life: .13, c: BRILLO[id], b: 1.5, zo: .16 }); } // sin luz, los ojos lo delatan
    if (!this.on || !A.ch.root.visible || (this.esc && !this.esc.b)) return; const am = F.amb; if (am && F.J.estado !== 'especial') { if (d.arena) am.sand = Math.max(am.sand, d.arena); if (d.oscuro) am.dark = Math.max(am.dark, d.oscuro); if (d.agua) am.water = Math.max(am.water, d.agua); }
    if ((this.oT -= dt) < 0 && !this.piedra && !deb && e !== 'cae') { this.oT = .028; for (const p of this.ojos()) F.fx.add.add({ cell: 0, pos: p, s: .062, s1: .022, life: .20, c: d.ojos, b: 1.25, zo: .16 }); } // los ojos dejan estela
    if ((this.aT -= dt) < 0) { // lo que flota a su alrededor
      if (id === 'lobo') { this.aT = .16; F.fx.alp.add({ cell: 3, pos: V(rnd(-1, 1), .10, A.base.z + rnd(-.5, .5)), v: V(rnd(-.2, .2), rnd(.05, .3), 0), s: .3, s1: .9, life: 1.3, c: '#5a1410', al: .20, in: .3 }); } else if (id === 'momia') { this.aT = .9; F.fx.swarm(() => A.chest(), 5, 9, NEGRO, 1.1, .7); } else if (id === 'galvano') { this.aT = rnd(.08, .34); const a = Math.random() < .5 ? A.headC().add(V(rnd(-.1, .1), .15, 0)) : A.handPos(pick(['L', 'R'])); F.fx.bolt(a, A.chest().add(V(rnd(-.35, .35), rnd(-.4, .2), .1)), '#8fcaff', .09, .006, .10, .7); if (Math.random() < .045) { F.arena.rayo(rnd(.35, .8)); S.trueno2(); } } else if (id === 'farol') { this.aT = .12; F.fx.add.add({ cell: 15, pos: V(rnd(-1.4, 1.4), rnd(0, .6), rnd(-1.6, .2)), v: V(rnd(-.15, .15), rnd(.4, 1.3), 0), s: rnd(.02, .07), life: rnd(.9, 1.8), c: '#8ff', b: .6 }); } else if (id === 'vesperia') { this.aT = 1.6; const c = A.chest(); F.fx.bats(V(-1.9, c.y + .9, -2.2), V(1.9, c.y + .7, -2.0), 5, 1.7, .4); } else { this.aT = .07; this.brasas(1); }
    }
    if (d.alas && !av) A.wingT = d.alas;
  }
}
