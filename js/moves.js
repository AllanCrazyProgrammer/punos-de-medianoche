// Biblioteca de movimientos. Tiempos en segundos; coordenadas de manos en metros para un cuerpo de 2.05 m
import { mirrorMove } from './actor.js';
import { defensas } from './defensas.js';
import { victoriaVukan } from './vukan.js';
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
defensas(def, both);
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
both('dolorJab', { keys: [
  [.042, { hpit: -17, hyaw: -10, hrol: -4, spit: -3, pz: -.04, jaw: 12 }, 'snap'],
  [.104, { hpit: -6, hyaw: -5, spit: -6, pz: -.08, jaw: 8 }, 'io'], [.235, {}, 'io']] });
// En el gancho la mandíbula sale primero. El peso del torso cambia después.
both('dolor', { keys: [
  [.046, { hyaw: -40, hrol: -18, hpit: -8, syaw: -5, srol: -4, pz: -.04, px: -.03, jaw: 22 }, 'snap'],
  [.132, { hyaw: -34, hrol: -21, hpit: -3, syaw: -24, srol: -16, spit: 3, pz: -.13, px: -.11, lx: .39, ly: 1.20, lz: .34, rx: -.32, ry: 1.20, rz: .30, jaw: 18, py: -.09 }, 'out'],
  [.248, { hyaw: -15, hrol: -9, hpit: 7, syaw: -13, srol: -8, spit: 8, pz: -.09, px: -.06, jaw: 10, py: -.10 }, 'io'], [.42, {}, 'io']] });
def('dolorArriba', { keys: [
  [.048, { hpit: -40, spit: -7, pz: -.06, py: .015, jaw: 30, shrug: 5 }, 'snap'],
  [.148, { hpit: -35, spit: -23, pz: -.18, py: .04, x3: .065, lx: .46, ly: 1.14, lz: .24, rx: -.46, ry: 1.14, rz: .20, jaw: 25, lfp: 22, rfp: 12 }, 'out'],
  [.305, { hpit: -15, spit: -12, pz: -.20, py: -.085, lx: .42, ly: 1.11, lz: .28, rx: -.42, ry: 1.11, rz: .24, jaw: 15 }, 'io'], [.56, {}, 'io']] });
def('dolorCuerpo', { keys: [
  [.056, { spit: 27, py: -.14, pz: -.17, hpit: 5, jaw: 32, ppit: 9, le: 15, re: 15 }, 'snap'],
  [.156, { spit: 42, py: -.32, pz: -.20, hpit: 19, lx: .16, ly: 1.01, lz: .32, rx: -.16, ry: 1.00, rz: .30, le: 6, re: 6, jaw: 24, ppit: 13 }, 'out'],
  [.267, { spit: 32, py: -.24, pz: -.16, hpit: 14, lx: .16, ly: 1.05, lz: .32, rx: -.16, ry: 1.04, rz: .30, le: 9, re: 9, jaw: 15, ppit: 10 }, 'io'], [.48, {}, 'io']] });
// Conservar la duración de cada reacción. La primera pose acusa el impacto,
// la segunda absorbe el peso y la última clave siempre devuelve la guardia.
function recibe(id, n, poses, alas = 0) {
  const base = L[n] || L[n + 'I'];
  const keys = base.keys.map(([t, p, e], i) => [t, { ...p, ...poses[i] }, e]);
  (L[n] ? def : both)(id + '_' + n, { keys, alas });
}

// Vukán encoge las orejas y clava la pata exterior antes de recuperar el eje.
recibe('lobo', 'dolorJab', [{ ear: 39, jaw: 24, hyaw: -15 }, { ear: 24, hpit: 4, jaw: 13, ly: 1.52 }]);
recibe('lobo', 'dolor', [
  { hyaw: -48, jaw: 38, ear: 44 }, { syaw: -31, px: -.19, py: -.28, ear: 34, lx: .56, ly: 1.08, rx: -.59, rfx: -.40, lfp: 18 },
  { spit: 26, py: -.32, hpit: -8, ear: 18, jaw: 16, rfx: -.41, lfp: 14 }]);
recibe('lobo', 'dolorCuerpo', [
  { jaw: 39, ear: 39 }, { spit: 48, py: -.46, ear: 32, lx: .14, ly: .86, rx: -.14, ry: .87, lfp: 20 },
  { spit: 38, py: -.37, hpit: -8, jaw: 22, ear: 21 }]);
recibe('lobo', 'dolorArriba', [
  { jaw: 43, ear: 38 }, { hpit: -45, jaw: 48, ear: 35, lx: .62, rx: -.61, lfp: 33, rfp: 23 },
  { py: -.31, hpit: -11, ear: 24, spit: 6, rfx: -.33 }]);

// Neferkal pierde el eje por segmentos y arrastra los antebrazos.
recibe('momia', 'dolorJab', [{ hyaw: -19, hrol: -14, jaw: 7 }, { hrol: 10, pz: -.11, lw: 24, rw: 18 }]);
recibe('momia', 'dolor', [
  { hrol: -25, hyaw: -33, jaw: 11 }, { syaw: -37, pyaw: -23, lx: .45, ly: 1.67, rx: -.20, ry: .89, lw: 41, rw: -26 },
  { syaw: -19, hrol: 11, lx: .34, ly: 1.36, ry: .94, lw: -18, rw: 19 }]);
recibe('momia', 'dolorCuerpo', [
  { spit: 21, jaw: 16 }, { spit: 38, hrol: 19, lx: -.12, rx: .13, ly: 1.18, ry: .93, syaw: 21, lw: 23, rw: -26 },
  { spit: 25, hrol: -17, syaw: -7, py: -.18 }]);
recibe('momia', 'dolorArriba', [
  { hpit: -39, jaw: 22 }, { spit: -32, hrol: -14, pz: -.13, lx: .31, rx: -.29, ly: 1.46, ry: 1.54, lw: 27, rw: 35 },
  { hrol: 18, hpit: -22, lx: .47, rx: -.48, ly: 1.01, ry: 1.07, lfp: 12 }]);

// Galvano aguanta con el cuello rígido y los dos brazos caen con retraso.
recibe('galvano', 'dolorJab', [{ hpit: -9, hyaw: -6, shrug: 8 }, { spit: -3, pz: -.06, le: 48, re: 45 }]);
recibe('galvano', 'dolor', [
  { hyaw: -22, hrol: -9, shrug: 12 }, { hyaw: -27, syaw: -29, srol: -10, ly: 1.39, ry: 1.31, py: -.16 },
  { syaw: -18, srol: -11, py: -.21, ly: 1.09, ry: 1.04, le: 52, re: 47 }]);
recibe('galvano', 'dolorCuerpo', [{ spit: 17, shrug: 10 }, { spit: 33, py: -.36, le: 31, re: 31 }, { py: -.31, hpit: 21 }]);
recibe('galvano', 'dolorArriba', [
  { hpit: -25, shrug: 15 }, { spit: -17, x3: .012, py: -.05, ly: 1.32, ry: 1.32, lfp: 10, rfp: 6 },
  { spit: 4, py: -.25, ly: .89, ry: .89, le: 46, re: 46 }]);

// Farol abre la boca, despliega las aletas y retrocede a ras de la lona.
recibe('farol', 'dolorJab', [{ jaw: 32, hrol: -12 }, { jaw: 19, py: -.23, re: 61, le: 54 }]);
recibe('farol', 'dolor', [
  { jaw: 40, hrol: -22 }, { lx: .61, rx: -.51, ly: 1.32, ry: .97, le: 71, re: 54, jaw: 30, py: -.24 },
  { spit: 21, py: -.29, syaw: -20, hpit: -5, jaw: 9 }]);
recibe('farol', 'dolorCuerpo', [{ jaw: 39 }, { spit: 48, py: -.42, hpit: -4, jaw: 9 }, { py: -.35, hpit: -11, jaw: 26 }]);
recibe('farol', 'dolorArriba', [
  { jaw: 45, hpit: -35 }, { jaw: 39, lx: .65, rx: -.65, le: 72, re: 72, lfy: .07, rfy: .10 },
  { jaw: 6, spit: 11, py: -.32, hpit: -18 }]);

// Vesperia frena la caída con las alas y recoge las garras contra el pecho.
recibe('vesperia', 'dolorJab', [{ hrol: -11, jaw: 8 }, { hyaw: -14, srol: -6, lfp: 12 }], .26);
recibe('vesperia', 'dolor', [
  { hrol: -23, hyaw: -44 }, { syaw: -34, lx: .53, ly: 1.44, rx: -.08, ry: 1.39, rfp: 25, lw: 19 },
  { lx: .09, ly: 1.42, rx: -.14, ry: 1.25, hrol: -15, lfp: 11 }], .88);
recibe('vesperia', 'dolorCuerpo', [{ jaw: 20 }, { lx: -.04, rx: .02, ly: 1.19, re: 32, le: 35, syaw: -13 }, { hpit: 23, srol: 9 }], .45);
recibe('vesperia', 'dolorArriba', [
  { jaw: 25 }, { x3: .12, lfp: 34, rfp: 29, lx: .59, rx: -.59, lw: 23, rw: 23 },
  { hpit: -21, spit: -7, py: -.17, lx: .27, rx: -.27, ly: 1.02, ry: 1.02 }], 1);

// Umbra pierde el compás. Primero se ladea la máscara, luego ceden las muñecas.
recibe('umbra', 'dolorJab', [{ hrol: -17, hyaw: -15 }, { hrol: 6, hyaw: -8, lw: 20, rw: 15 }]);
recibe('umbra', 'dolor', [
  { hrol: -27, hyaw: -48, jaw: 5 }, { hrol: -29, srol: -20, lx: .55, ly: 1.74, lw: 28, ry: .98, rw: -21 },
  { hyaw: -24, hrol: 8, ly: 1.51, lw: -24, ry: 1.10, rw: 12 }]);
recibe('umbra', 'dolorCuerpo', [{ shrug: 14 }, { spit: 50, px: .19, srol: 12, lx: .52, ly: 1.28, lw: 36 }, { hrol: 18, hyaw: -20 }]);
recibe('umbra', 'dolorArriba', [
  { hrol: 15 }, { hpit: -45, hrol: 21, lx: .76, rx: -.72, ly: 1.43, ry: 1.30, lw: 39, rw: 32 },
  { hrol: -12, syaw: 17, lx: .65, rx: -.56, lw: 24, rw: 15 }]);

// Tizón sostiene la calabaza siempre con la izquierda, incluso al recibir un revés.
for (const d of [-1, 1]) {
  const lado = d < 0 ? 'I' : 'D';
  recibe('tizon', 'dolorJab' + lado, [
    { lx: .21 + d * .09, ly: 1.38, lz: .26, lr: 155, cgi: d * 14, jaw: 27 },
    { lx: .21 + d * .05, ly: 1.22, lz: .30, lr: 165, cgi: d * 7 }]);
  recibe('tizon', 'dolor' + lado, [
    { lx: .25 + d * .12, ly: 1.44, lz: .24, lr: 156, cgi: d * 28, jaw: 34 },
    { lx: .26 + d * .19, ly: 1.35, lz: .17, lr: 146, cgi: d * 39, rx: -.44, ry: 1.12 },
    { lx: .20, ly: 1.19, lz: .36, lr: 174, cgi: -d * 9 }]);
}
recibe('tizon', 'dolorCuerpo', [{ ly: 1.32, lr: 155 }, { lx: .37, ly: 1.24, lz: .25, lr: 147 }, { lx: .28, ly: 1.14, lr: 154 }]);
recibe('tizon', 'dolorArriba', [
  { lx: .22, ly: 1.51, lr: 144, jaw: 39 }, { lx: .32, ly: 1.81, lz: .13, lr: 128, cgi: 22, jaw: 45 },
  { lx: .29, ly: 1.33, lr: 150, cgi: -14, jaw: 12 }]);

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
def('lobo_victoria', victoriaVukan);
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
def('martillo', { golpe: 'mazo', hand: 'l', both: 1, junto: 1, hit: .50, aim: [.40, .60], trail: 1, keys: [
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
