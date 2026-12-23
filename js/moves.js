// Biblioteca de movimientos. Tiempos en segundos; coordenadas de manos en metros para un cuerpo de 2.05 m
import { mirrorMove } from './actor.js';
const L = {};
export const def = (n, m) => { L[n] = m; };
export const both = (n, m) => { L[n + 'I'] = { ...m, side: -1 }; L[n + 'D'] = mirrorMove(m); L[n + 'D'].side = 1; };   // I = izquierda, D = derecha

// ---------- golpes del jugador (mano izquierda; se reflejan)
both('jab', { hand: 'l', recto: 1, hit: .115, aim: [.05, .20], keys: [
  [.05, { lx: .16, ly: 1.47, lz: .36, syaw: 6, pz: -.02, spit: 9 }, 'out'],
  [.115, { lx: .04, ly: 1.62, lz: 1.0, le: 40, lr: 95, syaw: -26, pyaw: -22, spit: 15, pz: .20, hyaw: -4, lfz: .42, srol: -3, jaw: 8 }, 'in'],
  [.155, { lx: .04, ly: 1.62, lz: 1.0, le: 40, lr: 95, syaw: -28, pyaw: -23, spit: 16, pz: .21, lfz: .42, jaw: 8 }, 'out'], [.27, {}, 'io']] });
both('cuerpo', { hand: 'l', hit: .15, aim: [.06, .25], keys: [
  [.07, { lx: .30, ly: 1.12, lz: .22, le: 30, lr: 40, syaw: 16, py: -.24, spit: 20, prol: 5, srol: 8 }, 'out'],
  [.15, { lx: .08, ly: 1.12, lz: .92, le: 50, lr: 70, syaw: -26, pyaw: -20, py: -.30, spit: 26, pz: .22, hpit: -8, lfz: .42, srol: 10, jaw: 8 }, 'in'],
  [.20, { lx: .05, ly: 1.14, lz: .94, le: 50, lr: 70, syaw: -30, pyaw: -22, py: -.29, spit: 26, pz: .23, hpit: -8, lfz: .42, srol: 10 }, 'out'], [.34, {}, 'io']] });
both('gancho', { hand: 'l', hit: .215, aim: [.13, .29], trail: 1, keys: [
  [.12, { lx: .56, ly: 1.42, lz: .10, le: 82, lr: 40, syaw: 32, pyaw: 6, py: -.17, spit: 9, pz: -.03, srol: 6, jaw: 12 }, 'out'],
  [.17, { lx: .52, ly: 1.56, lz: .58, le: 92, lr: 70, syaw: -4, pyaw: -14, spit: 12, pz: .14, lfz: .36, jaw: 16 }, 'in'],
  [.215, { lx: .02, ly: 1.64, lz: .92, le: 96, lr: 80, syaw: -40, pyaw: -30, spit: 14, pz: .24, lfz: .40, srol: -6, jaw: 16 }, 'lin'],
  [.285, { lx: -.34, ly: 1.60, lz: .62, le: 90, lr: 80, syaw: -56, pyaw: -36, spit: 14, pz: .22, lfz: .40, srol: -8, hyaw: -10, jaw: 10 }, 'out'], [.46, {}, 'io']] });
both('upper', { hand: 'l', hit: .31, aim: [.20, .36], trail: 1, keys: [
  [.19, { lx: .30, ly: .86, lz: .16, le: 24, lr: -10, syaw: 28, pyaw: 4, py: -.38, spit: 22, prol: 6, srol: 12, pz: .02, hpit: -10, jaw: 6 }, 'out'],
  [.26, { lx: .16, ly: 1.10, lz: .66, le: 20, lr: -40, syaw: -6, pyaw: -14, py: -.24, spit: 14, pz: .18, lfz: .40, jaw: 18 }, 'in'],
  [.31, { lx: .05, ly: 1.62, lz: .84, le: 14, lr: -70, syaw: -34, pyaw: -26, py: -.02, spit: -2, pz: .26, lfz: .40, rfp: 30, jaw: 24 }, 'lin'],
  [.40, { lx: .02, ly: 2.12, lz: .66, le: 10, lr: -90, syaw: -42, pyaw: -30, py: .06, spit: -14, pz: .27, lfz: .40, rfp: 38, hpit: -16, jaw: 24 }, 'out'], [.64, {}, 'io']] });

// ---------- defensa
both('esquiva', { keys: [
  [.085, { px: .34, py: -.24, srol: 20, prol: 10, spit: 18, syaw: 12, hrol: 10, hyaw: -6, lfx: .46, rfx: .02, lx: .30, rx: .06, ly: 1.36, ry: 1.36 }, 'snap'],
  [.30, { px: .40, py: -.25, srol: 22, prol: 11, spit: 18, syaw: 14, hrol: 11, hyaw: -7, lfx: .50, rfx: .06, lx: .32, rx: .08, ly: 1.36, ry: 1.36 }, 'out'], [.44, {}, 'io']] });
def('agacha', { keys: [[.09, { py: -.56, spit: 34, hpit: 4, pz: .02, ly: 1.12, ry: 1.12, lz: .44, rz: .40, lx: .17, rx: -.17, lfx: .27, rfx: -.30 }, 'snap'], [.34, { py: -.60, spit: 36, hpit: 2, ly: 1.08, ry: 1.08, lz: .44, rz: .40, lfx: .27, rfx: -.30 }, 'out'], [.50, {}, 'io']] });
// el cuerpo se queda en su postura y los guantes los acomoda la guardia propia del monstruo (guardias.js)
def('guardia', { hold: 1, keys: [[.08, {}, 'out'], [60, {}, 'lin']] });
// el golpe rebota en los guantes del otro: la mano regresa y el cuerpo se echa atras
both('rebote', { keys: [[.10, { lx: .33, ly: 1.40, lz: .34, le: 42, syaw: 14, pyaw: -4, spit: 4, pz: -.05, hpit: -4, jaw: 12 }, 'out'], [.18, { lx: .30, ly: 1.40, lz: .40, le: 38, syaw: 9, pyaw: -8, spit: 7, pz: -.04, hpit: -2, jaw: 8 }, 'io'], [.32, {}, 'io']] });
// le pararon el golpe: los brazos salen volando y queda descubierto
both('rechazo', { keys: [[.10, { lx: .58, ly: 1.74, lz: -.02, le: 62, lr: 0, rx: -.46, ry: 1.30, rz: .10, re: 50, syaw: 30, pyaw: 8, spit: -16, srol: 8, hpit: -20, hyaw: 14, hrol: 10, pz: -.20, py: -.02, jaw: 30, lfz: .10, rfp: 14 }, 'snap'],
  [.30, { lx: .62, ly: 1.50, lz: -.04, le: 56, lr: 0, rx: -.50, ry: 1.16, rz: .12, re: 46, syaw: 24, pyaw: 8, spit: -8, srol: 12, hpit: -8, hyaw: 10, hrol: 14, pz: -.24, py: -.12, jaw: 24, lfz: .08 }, 'io'], [.62, {}, 'io']] });
def('reboteC', { keys: [[.10, { lx: .36, ly: 1.42, lz: .30, rx: -.36, ry: 1.42, rz: .30, le: 42, re: 42, syaw: 0, spit: -4, pz: -.09, hpit: -8, jaw: 14 }, 'out'], [.19, { lx: .32, ly: 1.42, lz: .36, rx: -.32, ry: 1.40, rz: .34, le: 38, re: 38, spit: 3, pz: -.06, hpit: -3, jaw: 8 }, 'io'], [.36, {}, 'io']] });

// ---------- reacciones
both('dolor', { keys: [ // golpe que llega por la izquierda propia: la cabeza se va a la derecha
  [.06, { hyaw: -46, hrol: -26, hpit: -6, syaw: -20, srol: -14, spit: 0, pz: -.12, px: -.08, lx: .34, ly: 1.20, lz: .34, rx: -.36, ry: 1.18, rz: .30, jaw: 22, py: -.10 }, 'snap'],
  [.20, { hyaw: -30, hrol: -18, hpit: 6, syaw: -14, srol: -10, spit: 4, pz: -.14, px: -.08, lx: .32, ly: 1.24, lz: .36, rx: -.34, ry: 1.22, rz: .32, jaw: 14 }, 'io'], [.42, {}, 'io']] });
def('dolorArriba', { keys: [[.06, { hpit: -44, spit: -20, pz: -.18, py: .04, lx: .46, ly: 1.12, lz: .24, rx: -.46, ry: 1.12, rz: .20, jaw: 26, lfp: 18 }, 'snap'], [.26, { hpit: -30, spit: -14, pz: -.20, lx: .42, ly: 1.12, lz: .28, rx: -.42, ry: 1.12, rz: .24, jaw: 18 }, 'io'], [.56, {}, 'io']] });
def('dolorCuerpo', { keys: [[.06, { spit: 46, py: -.26, pz: -.16, hpit: 22, lx: .20, ly: 1.06, lz: .28, rx: -.20, ry: 1.04, rz: .26, le: 10, re: 10, jaw: 30, ppit: 14 }, 'snap'], [.24, { spit: 40, py: -.26, pz: -.18, hpit: 16, lx: .18, ly: 1.08, lz: .28, rx: -.18, ry: 1.06, rz: .26, le: 10, re: 10, jaw: 20, ppit: 12 }, 'io'], [.48, {}, 'io']] });
def('mareado', { loop: 1, keys: [
  [.45, { px: .10, srol: 12, spit: 16, hrol: 16, hyaw: 14, hpit: 16, py: -.18, lx: .36, ly: .98, lz: .34, rx: -.34, ry: .92, rz: .28, le: 20, re: 20, jaw: 20, prol: 4 }, 'io'],
  [.90, { px: .02, srol: 0, spit: 26, hrol: 0, hyaw: 0, hpit: 26, py: -.22, lx: .33, ly: .92, lz: .38, rx: -.33, ry: .92, rz: .34, le: 20, re: 20, jaw: 16 }, 'io'],
  [1.35, { px: -.10, srol: -12, spit: 16, hrol: -16, hyaw: -14, hpit: 16, py: -.18, lx: .34, ly: .92, lz: .28, rx: -.36, ry: .98, rz: .34, le: 20, re: 20, jaw: 20, prol: -4 }, 'io'],
  [1.80, { px: -.02, srol: 0, spit: 24, hrol: 0, hyaw: 0, hpit: 22, py: -.21, lx: .33, ly: .92, lz: .36, rx: -.33, ry: .92, rz: .34, le: 20, re: 20, jaw: 16 }, 'io']] });
const lying = { x1: -86, x3: .17, wz: -.95, spit: -4, ppit: 0, pyaw: 0, syaw: 0, py: -.04, hpit: -14, hyaw: 24, lx: .62, ly: 1.30, lz: -.02, rx: -.66, ry: 1.10, rz: -.02, le: 60, re: 60, lr: 0, rr: 0, lfx: .26, lfz: .02, rfx: -.24, rfz: .16, lfp: 22, rfp: 22, jaw: 16, shrug: 0 };
def('cae', { hold: 1, still: 1, keys: [
  [.10, { hpit: -40, spit: -22, pz: -.10, lx: .55, ly: 1.62, lz: .30, rx: -.58, ry: 1.50, rz: .26, jaw: 30, x1: -8, wz: -.10 }, 'snap'],
  [.42, { hpit: -30, spit: -18, ppit: -6, pz: -.06, lx: .66, ly: 1.72, lz: .34, rx: -.62, ry: 1.66, rz: .30, jaw: 26, x1: -44, wz: -.45, x3: .06, lfp: 10, rfp: 10 }, 'in'],
  [.62, { ...lying, x1: -88, x3: .15, lz: .20, rz: .20 }, 'in'], [.72, { ...lying, x1: -83, x3: .20, lfy: .10, rfy: .06, hpit: -4 }, 'out'], [.90, lying, 'io'], [60, lying, 'lin']] });
def('levanta', { still: 1, free: 0, keys: [
  [.55, { x1: -62, x3: .14, wz: -.62, spit: 34, ppit: 8, hpit: 20, lx: .42, ly: .92, lz: -.12, rx: -.46, ry: .90, rz: -.12, lfz: .10, rfz: .28, jaw: 12 }, 'io'],
  [1.15, { x1: -6, x3: 0, wz: -.16, py: -.62, spit: 40, ppit: 14, hpit: 24, lx: .36, ly: .72, lz: .44, rx: -.34, ry: .74, rz: .36, lfz: .36, rfz: -.34, rfp: 40, jaw: 18 }, 'io'],
  [1.55, { py: -.34, spit: 30, hpit: 12, lx: .30, ly: 1.06, lz: .40, rx: -.30, ry: 1.02, rz: .34, jaw: 10 }, 'io'], [2.0, {}, 'io']] });
// caida del jugador: de rodillas y a un lado, sin tapar la camara
const kn = { py: -.70, spit: 44, ppit: 18, hpit: 38, lx: .34, ly: .52, lz: .46, rx: -.34, ry: .50, rz: .42, le: 10, re: 10, lfz: .05, lfp: 45, rfz: -.42, rfp: 48, lfx: .20, rfx: -.22, jaw: 10 };
def('caeJ', { hold: 1, still: 1, keys: [[.10, { hpit: -36, spit: -16, pz: -.12, lx: .5, ly: 1.5, lz: .3, rx: -.5, ry: 1.4, rz: .3, jaw: 26 }, 'snap'], [.42, { ...kn, py: -.60, spit: 20, hpit: 10 }, 'in'], [.62, kn, 'out'], [1.0, { ...kn, py: -.80, spit: 62, hpit: 52, ly: .30, ry: .28 }, 'io'], [60, { ...kn, py: -.80, spit: 62, hpit: 52, ly: .30, ry: .28 }, 'lin']] });
def('levantaJ', { still: 1, keys: [[.35, { ...kn, spit: 34, hpit: 10 }, 'io'], [.75, { py: -.34, spit: 26, hpit: 4 }, 'io'], [1.0, {}, 'io']] });
def('victoria', { hold: 1, still: 1, keys: [
  [.35, { py: -.26, spit: 26, hpit: 16, lx: .24, ly: 1.12, lz: .36, rx: -.24, ry: 1.12, rz: .36 }, 'io'],
  [.75, { py: .0, spit: -14, hpit: -26, pyaw: 0, syaw: 0, lx: .42, ly: 2.30, lz: .10, rx: -.42, ry: 2.30, rz: .10, le: 60, re: 60, lr: 20, rr: 20, jaw: 34, shrug: 16, ear: 20 }, 'back'],
  [2.2, { py: .0, spit: -12, hpit: -22, pyaw: 0, syaw: 0, lx: .46, ly: 2.26, lz: .12, rx: -.46, ry: 2.26, rz: .12, le: 60, re: 60, lr: 20, rr: 20, jaw: 30, shrug: 14, ear: 20 }, 'io'],
  [3.0, { py: -.05, spit: 4, hpit: 0, pyaw: 0, syaw: 0, lx: .34, ly: 1.20, lz: .32, rx: -.34, ry: 1.20, rz: .32, jaw: 6 }, 'io'], [60, { py: -.05, spit: 4, hpit: 0, pyaw: 0, lx: .34, ly: 1.20, lz: .32, rx: -.34, ry: 1.20, rz: .32, jaw: 6 }, 'lin']] });
def('derrota', { hold: 1, still: 1, keys: [[.5, { spit: 34, hpit: 34, lx: .28, ly: .92, lz: .16, rx: -.28, ry: .92, rz: .14, py: -.12 }, 'io'], [60, { spit: 34, hpit: 36, lx: .28, ly: .92, lz: .16, rx: -.28, ry: .92, rz: .14, py: -.12 }, 'lin']] });
def('rugido', { still: 1, keys: [
  [.28, { py: -.24, spit: 34, hpit: 26, lx: .30, ly: 1.02, lz: .40, rx: -.30, ry: 1.02, rz: .38, le: 40, re: 40, shrug: 10, ear: 30 }, 'io'],
  [.50, { py: -.06, spit: -12, hpit: -20, pyaw: 0, syaw: 0, lx: .66, ly: 1.36, lz: .30, rx: -.66, ry: 1.36, rz: .30, le: 40, re: 40, lr: 0, rr: 0, jaw: 38, shrug: 6, ear: 30 }, 'back'],
  [1.25, { py: -.08, spit: -9, hpit: -14, pyaw: 0, syaw: 0, lx: .68, ly: 1.30, lz: .32, rx: -.68, ry: 1.30, rz: .32, le: 40, re: 40, lr: 0, rr: 0, jaw: 36, shrug: 8, ear: 30 }, 'io'], [1.6, {}, 'io']] });
def('provoca', { still: 1, keys: [
  [.22, { lx: .30, ly: 1.20, lz: .62, le: 20, lr: -60, rx: -.30, ry: 1.10, rz: .30, spit: 2, hrol: 12, hpit: -6 }, 'io'], [.42, { lx: .30, ly: 1.36, lz: .50, le: 20, lr: -60, rx: -.30, ry: 1.10, rz: .30, spit: 0, hrol: 12, hpit: -10, jaw: 10 }, 'io'],
  [.62, { lx: .30, ly: 1.20, lz: .62, le: 20, lr: -60, rx: -.30, ry: 1.10, rz: .30, hrol: 12, hpit: -6 }, 'io'], [.82, { lx: .30, ly: 1.36, lz: .50, le: 20, lr: -60, rx: -.30, ry: 1.10, rz: .30, hrol: 12, hpit: -10, jaw: 10 }, 'io'], [1.15, {}, 'io']] });

// ---------- ataques del rival: [preparacion, golpe, recuperacion]. w = duracion del aviso, se estira en juego
// key 0 = aviso (lento), 1 = tension, 2 = impacto, 3 = seguimiento, 4 = regreso
const atk = (n, w, hit, m) => both(n, { ...m, hand: 'l', wind: w, hit: w + hit, aim: [w, w + hit + .10], keys: m.k.map(([t, p, e]) => [t, p, e]) });
atk('rDirecto', .62, .13, { trail: 1, recto: 1, k: [
  [.42, { lx: .34, ly: 1.52, lz: .02, le: 62, lr: 60, syaw: 34, pyaw: 14, pz: -.14, spit: 2, hyaw: 6, hpit: 4, srol: 4, ear: 12, rx: -.12, ry: 1.46, rz: .56 }, 'io'],
  [.62, { lx: .38, ly: 1.54, lz: -.06, le: 66, lr: 60, syaw: 40, pyaw: 18, pz: -.18, spit: 0, hyaw: 8, hpit: 6, srol: 5, jaw: 10, ear: 20, rx: -.12, ry: 1.46, rz: .58 }, 'out'],
  [.75, { lx: .02, ly: 1.50, lz: 1.06, le: 46, lr: 95, syaw: -36, pyaw: -26, pz: .30, spit: 20, lfz: .50, jaw: 28, hpit: 6 }, 'in'],
  [.86, { lx: .0, ly: 1.46, lz: 1.04, le: 46, lr: 95, syaw: -40, pyaw: -28, pz: .32, spit: 24, lfz: .50, jaw: 24, hpit: 6 }, 'out'], [1.22, {}, 'io']] });
atk('rGancho', .66, .15, { trail: 1, k: [
  [.44, { lx: .72, ly: 1.46, lz: .06, le: 88, lr: 30, syaw: 38, pyaw: 14, pz: -.08, srol: 10, hyaw: -6, ear: 12, spit: 4 }, 'io'],
  [.66, { lx: .84, ly: 1.52, lz: -.02, le: 94, lr: 30, syaw: 46, pyaw: 18, pz: -.12, srol: 14, hyaw: -8, jaw: 14, ear: 22, spit: 2 }, 'out'],
  [.76, { lx: .60, ly: 1.52, lz: .74, le: 96, lr: 60, syaw: -4, pyaw: -10, pz: .20, spit: 12, lfz: .40, jaw: 26 }, 'in'],
  [.81, { lx: .0, ly: 1.52, lz: .98, le: 98, lr: 80, syaw: -44, pyaw: -30, pz: .30, spit: 14, lfz: .46, srol: -8, jaw: 28 }, 'lin'],
  [.94, { lx: -.62, ly: 1.44, lz: .52, le: 90, lr: 80, syaw: -72, pyaw: -40, pz: .26, spit: 14, lfz: .46, srol: -12, hyaw: -16, jaw: 20 }, 'out'], [1.36, {}, 'io']] });
atk('rCuerpo', .58, .14, { low: 1, k: [
  [.40, { lx: .44, ly: .96, lz: .02, le: 24, lr: 30, syaw: 32, pyaw: 10, py: -.34, spit: 26, srol: 12, hpit: -6, ear: 12 }, 'io'],
  [.58, { lx: .48, ly: .92, lz: -.08, le: 24, lr: 30, syaw: 38, pyaw: 14, py: -.40, spit: 28, srol: 14, hpit: -8, jaw: 12, ear: 20 }, 'out'],
  [.72, { lx: .04, ly: 1.04, lz: 1.0, le: 40, lr: 70, syaw: -34, pyaw: -26, py: -.34, spit: 32, pz: .32, lfz: .50, hpit: -10, jaw: 26 }, 'in'],
  [.84, { lx: .0, ly: 1.06, lz: 1.0, le: 40, lr: 70, syaw: -38, pyaw: -28, py: -.33, spit: 32, pz: .33, lfz: .50, hpit: -10, jaw: 20 }, 'out'], [1.18, {}, 'io']] });
atk('rUpper', .66, .15, { trail: 1, k: [
  [.44, { lx: .36, ly: .74, lz: .02, le: 16, lr: -20, syaw: 34, pyaw: 10, py: -.44, spit: 26, srol: 14, hpit: -8, ear: 12 }, 'io'],
  [.66, { lx: .40, ly: .64, lz: -.08, le: 16, lr: -20, syaw: 40, pyaw: 14, py: -.52, spit: 28, srol: 16, hpit: -10, jaw: 12, ear: 20 }, 'out'],
  [.75, { lx: .16, ly: 1.02, lz: .74, le: 16, lr: -50, syaw: -6, pyaw: -12, py: -.24, spit: 16, pz: .20, lfz: .44, jaw: 24 }, 'in'],
  [.81, { lx: .02, ly: 1.52, lz: .92, le: 14, lr: -75, syaw: -34, pyaw: -26, py: -.04, spit: 2, pz: .32, lfz: .46, jaw: 30, rfp: 26 }, 'lin'],
  [.95, { lx: .0, ly: 2.30, lz: .60, le: 10, lr: -90, syaw: -44, pyaw: -30, py: .06, spit: -16, pz: .30, lfz: .46, hpit: -20, jaw: 26, rfp: 36 }, 'out'], [1.45, {}, 'io']] });
def('rMazo', { hand: 'l', both: 1, wind: .82, hit: .98, aim: [.82, 1.10], trail: 1, side: 0, keys: [
  [.50, { lx: .20, ly: 2.10, lz: .20, rx: -.20, ry: 2.10, rz: .20, le: 70, re: 70, lr: 20, rr: 20, pyaw: 0, syaw: 0, spit: -14, pz: -.10, hpit: 8, ear: 16 }, 'io'],
  [.82, { lx: .16, ly: 2.34, lz: -.02, rx: -.16, ry: 2.34, rz: -.02, le: 70, re: 70, lr: 20, rr: 20, pyaw: 0, syaw: 0, spit: -24, pz: -.16, py: .02, hpit: 10, jaw: 24, ear: 26 }, 'out'],
  [.98, { lx: .12, ly: 1.44, lz: .96, rx: -.12, ry: 1.44, rz: .96, le: 40, re: 40, pyaw: 0, syaw: 0, spit: 26, pz: .30, py: -.20, lfz: .44, hpit: 0, jaw: 34 }, 'in'],
  [1.12, { lx: .14, ly: .84, lz: .82, rx: -.14, ry: .84, rz: .82, le: 30, re: 30, pyaw: 0, syaw: 0, spit: 48, pz: .30, py: -.36, lfz: .44, hpit: -8, jaw: 26 }, 'out'], [1.70, {}, 'io']] });
// finta: arma el golpe y no lo suelta
both('rFinta', { wind: .5, hit: 9, keys: [[.34, { lx: .34, ly: 1.52, lz: .02, le: 62, lr: 60, syaw: 34, pyaw: 14, pz: -.14, spit: 2, ear: 12, rx: -.12, ry: 1.46, rz: .56 }, 'io'], [.50, { lx: .36, ly: 1.53, lz: -.03, le: 64, syaw: 37, pyaw: 16, pz: -.16, rx: -.12, ry: 1.46, rz: .57, ear: 16 }, 'out'], [.60, { lx: .22, ly: 1.50, lz: .56, syaw: -8, pz: .05, spit: 14 }, 'in'], [.82, {}, 'io']] });

// ---------- tecnicas y poderes
both('zarpazo', { hand: 'l', hit: .36, aim: [.27, .44], trail: 2, keys: [
  [.22, { lx: .62, ly: .72, lz: -.06, le: 50, lr: -10, syaw: 46, pyaw: 16, py: -.46, spit: 30, srol: 18, hpit: -14, jaw: 26, ear: 34 }, 'out'],
  [.30, { lx: .40, ly: 1.02, lz: .66, le: 60, lr: -30, syaw: 0, pyaw: -8, py: -.26, spit: 18, pz: .22, lfz: .42, jaw: 34 }, 'in'],
  [.36, { lx: .02, ly: 1.60, lz: .92, le: 60, lr: -50, syaw: -42, pyaw: -30, py: -.02, spit: 0, pz: .32, lfz: .44, jaw: 38, rfp: 26 }, 'lin'],
  [.48, { lx: -.50, ly: 2.24, lz: .40, le: 70, lr: -60, syaw: -70, pyaw: -42, py: .10, spit: -16, pz: .30, lfz: .44, hpit: -18, jaw: 34, rfp: 40 }, 'out'], [.80, {}, 'io']] });
def('aullido', { still: 1, keys: [
  [.30, { py: -.40, spit: 44, hpit: 40, lx: .34, ly: .80, lz: .30, rx: -.34, ry: .80, rz: .28, le: 50, re: 50, ear: 34 }, 'io'],
  [.62, { py: .02, spit: -26, hpit: -46, pyaw: 0, syaw: 0, lx: .74, ly: 1.12, lz: -.06, rx: -.74, ry: 1.12, rz: -.06, le: 40, re: 40, lr: -40, rr: -40, jaw: 30, shrug: 4, ear: 34 }, 'back'],
  [1.45, { py: .03, spit: -28, hpit: -48, pyaw: 0, syaw: 0, lx: .78, ly: 1.08, lz: -.08, rx: -.78, ry: 1.08, rz: -.08, le: 40, re: 40, lr: -40, rr: -40, jaw: 26, shrug: 4, ear: 34 }, 'io'], [1.7, {}, 'io']] });
both('latigo', { hand: 'l', hit: .38, aim: [.9, 1], keys: [
  [.24, { lx: .60, ly: 1.90, lz: -.20, le: 70, lr: 0, syaw: 42, pyaw: 14, spit: -8, pz: -.10, hpit: -4, jaw: 20 }, 'out'],
  [.38, { lx: .10, ly: 1.56, lz: .98, le: 40, lr: 60, syaw: -40, pyaw: -24, spit: 22, pz: .20, lfz: .40, jaw: 26 }, 'in'],
  [.62, { lx: .26, ly: 1.20, lz: .46, le: 40, lr: 30, syaw: 26, pyaw: 6, spit: 4, pz: -.12, lfz: .30, jaw: 12 }, 'io'], [.95, {}, 'io']] });
def('invoca', { still: 1, keys: [
  [.45, { py: -.10, spit: 10, hpit: 18, lx: .16, ly: 1.20, lz: .42, rx: -.16, ry: 1.20, rz: .42, le: 50, re: 50, pyaw: 0, syaw: 0 }, 'io'],
  [.85, { py: .04, spit: -18, hpit: -26, lx: .62, ly: 2.14, lz: .16, rx: -.62, ry: 2.14, rz: .16, le: 60, re: 60, lr: -30, rr: -30, pyaw: 0, syaw: 0, jaw: 28, shrug: 12 }, 'back'],
  [1.65, { py: .05, spit: -20, hpit: -28, lx: .66, ly: 2.18, lz: .12, rx: -.66, ry: 2.18, rz: .12, le: 60, re: 60, lr: -30, rr: -30, pyaw: 0, syaw: 0, jaw: 30, shrug: 12 }, 'io'], [2.0, {}, 'io']] });
def('martillo', { hand: 'l', both: 1, hit: .50, aim: [.40, .60], trail: 1, keys: [
  [.32, { lx: .16, ly: 2.36, lz: -.04, rx: -.16, ry: 2.36, rz: -.04, le: 70, re: 70, pyaw: 0, syaw: 0, spit: -24, pz: -.08, hpit: -10, jaw: 24 }, 'out'], [.42, { lx: .14, ly: 2.20, lz: .40, rx: -.14, ry: 2.20, rz: .40, le: 60, re: 60, pyaw: 0, syaw: 0, spit: -4, pz: .12, jaw: 34 }, 'in'],
  [.50, { lx: .10, ly: 1.60, lz: .92, rx: -.10, ry: 1.60, rz: .92, pyaw: 0, syaw: 0, spit: 24, pz: .32, py: -.18, lfz: .44, jaw: 38 }, 'lin'], [.64, { lx: .14, ly: .86, lz: .80, rx: -.14, ry: .86, rz: .80, pyaw: 0, syaw: 0, spit: 46, pz: .30, py: -.36, lfz: .44, jaw: 26 }, 'out'], [1.05, {}, 'io']] });
both('dentellada', { hand: 'l', hit: .36, aim: [.9, 1], keys: [
  [.20, { spit: 30, py: -.34, pz: -.14, hpit: -10, jaw: 44, lx: .42, ly: 1.24, lz: .20, rx: -.42, ry: 1.24, rz: .20 }, 'out'],
  [.36, { spit: 34, py: -.10, pz: .62, ppit: 14, hpit: -18, jaw: 50, lx: .40, ly: 1.42, lz: .62, rx: -.40, ry: 1.42, rz: .62, lfz: .66, rfz: .10 }, 'in'],
  [.42, { spit: 34, py: -.10, pz: .64, ppit: 14, hpit: -14, jaw: 0, lx: .36, ly: 1.44, lz: .64, rx: -.36, ry: 1.44, rz: .64, lfz: .66, rfz: .10 }, 'snap'],
  [.60, { spit: 30, py: -.12, pz: .54, ppit: 10, hpit: -6, hyaw: 24, hrol: 16, jaw: 2, lx: .36, ly: 1.44, lz: .60, rx: -.36, ry: 1.44, rz: .60, lfz: .62, rfz: .06 }, 'io'], [.98, {}, 'io']] });
def('giro', { hand: 'l', hit: .46, aim: [.38, .55], trail: 1, side: -1, keys: [
  [.16, { syaw: 40, pyaw: 24, lx: .40, ly: 1.40, lz: .0, le: 80, py: -.18 }, 'out'], [.36, { root: -290, lx: .62, ly: 1.46, lz: .20, le: 90, syaw: 26, py: -.12 }, 'in'],
  [.46, { root: -360, lx: .02, ly: 1.60, lz: .92, le: 94, syaw: -40, pyaw: -28, pz: .28, lfz: .42, jaw: 20 }, 'lin'], [.56, { root: -360, lx: -.40, ly: 1.56, lz: .54, le: 90, syaw: -60, pyaw: -34, pz: .26, lfz: .42, jaw: 14 }, 'out'], [.561, { lx: -.40, ly: 1.56, lz: .54, le: 90, syaw: -60, pyaw: -34, pz: .26, lfz: .42, jaw: 14 }, 'lin'], [.90, {}, 'io']] });
def('espejo', { still: 1, keys: [[.16, { lx: .30, ly: 1.72, lz: .42, rx: -.30, ry: 1.72, rz: .42, le: 50, re: 50, lr: 0, rr: 0, spit: -4, hpit: 10, pyaw: 0, syaw: 0 }, 'out'], [.95, { lx: .26, ly: 1.70, lz: .46, rx: -.26, ry: 1.70, rz: .46, le: 50, re: 50, spit: -6, hpit: 8, pyaw: 0, syaw: 0 }, 'io'], [1.2, {}, 'io']] });
export const M = L;
