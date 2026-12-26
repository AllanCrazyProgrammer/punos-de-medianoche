// Las caídas se muestrean con el mismo reloj que el esqueleto. Cada cuadro
// de contacto lleva su propia señal para el sonido, el polvo y las cuerdas.
import * as THREE from 'three';
import { S } from './audio.js';
import { poseDerribo } from './derribos.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const perfiles = {};
function define(id, peso, pasos, sube) {
  const eventos = pasos.filter(p => p[3]).map(([t, , , accion]) => ({ t, accion }));
  const suelo = eventos.find(e => e.accion === 'lona').t;
  const keys = pasos.map(([t, p, e]) => [t, p, e]);
  keys.push([60, keys[keys.length - 1][1], 'lin']);
  perfiles[id] = { peso, eventos, suelo,
    cae: { keys, hold: 1, still: 1, caida: id },
    levanta: { keys: [...sube, [1.60, {}, 'io']], still: 1, levanta: id } };
}

const rodilla = { py: -.73, spit: 24, ppit: 14, pyaw: 0, syaw: 0, hpit: 8, wx: 0, wz: -.27,
  lx: .36, ly: .59, lz: .49, rx: -.38, ry: .56, rz: .44, le: 17, re: 17,
  lfx: .25, lfy: .093, lfz: .01, lfp: 48, rfx: -.25, rfy: .10, rfz: -.42, rfp: 55, lk: 23, rk: 5 };
const espalda = { x1: -86, x3: .21, wz: -.12, py: -.11, spit: -4, ppit: 0, pyaw: 0, syaw: 0,
  hpit: -8, hyaw: 18, lx: .61, ly: 1.22, lz: -.02, rx: -.64, ry: 1.14, rz: -.02,
  le: 64, re: 60, lr: 0, rr: 0, lfx: .26, lfz: .04, rfx: -.24, rfz: .15, lfp: 25, rfp: 22 };
const medio = { ...rodilla, py: -.48, spit: 28, ppit: 10, lfz: .36, rfz: -.40, lfy: 0, rfy: .079, lfp: 2, rfp: 32, lk: 12, rk: 21,
  lx: .35, ly: .95, lz: .39, rx: -.37, ry: .94, rz: .28, wz: -.12 };

// Vukán clava las garras, trata de erguirse para aullar y se queda sin apoyo.
const lobo = { ...rodilla, py: -.79, spit: 67, ppit: 17, hpit: 45, hyaw: 23, srol: 10, ear: 42,
  ly: .14, lz: .60, ry: .13, rz: .56, lx: .48, rx: -.33, jaw: 19, wz: -.46 };
define('lobo', 1.12, [
  [.105, { py: -.11, pz: -.13, spit: -14, hpit: -43, ear: 44, jaw: 41, lx: .52, rx: -.64, ry: 1.62 }, 'snap'],
  [.30, { ...medio, py: -.35, spit: 9, hpit: -14, ly: 1.20, ry: 1.08, ear: 24, jaw: 26 }, 'in'],
  [.49, { ...rodilla, py: -.77, hpit: -6, jaw: 24, ear: 37, ly: .94, ry: .81 }, 'in', 'lona'],
  [.63, { ...rodilla, hpit: 17, ear: 39, spit: 40, lx: .50, ly: .38 }, 'out'],
  [.86, { ...lobo, spit: 56, hpit: 17, jaw: 31, ly: .172, ry: .158 }, 'in', 'apoyo'],
  [1.21, { ...lobo, spit: 58, hpit: 12, jaw: 22, ly: .17, ry: .15 }, 'io'],
  [1.66, { ...rodilla, py: -.65, spit: 8, hpit: -33, ear: 12, ly: .76, ry: .71, jaw: 41 }, 'io', 'aulla'],
  [1.95, { ...rodilla, py: -.66, spit: 4, hpit: -39, ear: 24, ly: .84, ry: .68, jaw: 44 }, 'out'],
  [2.33, lobo, 'in', 'apoyo'], [2.49, { ...lobo, spit: 60, jaw: 8 }, 'out'], [2.83, lobo, 'io']
], [
  [.39, { ...lobo, hpit: -10, spit: 45, ly: .25, ry: .195, ear: 23 }, 'io'],
  [.89, { ...medio, spit: 40, ly: .59, hpit: -15, jaw: 28, ear: 13 }, 'io'],
  [1.28, { py: -.15, spit: -5, jaw: 34, hpit: -24, lx: .46, rx: -.46, ly: 1.32, ry: 1.25 }, 'out']
]);

// Neferkal intenta mantenerse vertical como en su sarcófago. Las vendas
// se sueltan, las rodillas ceden y el cuerpo se despliega hacia atrás.
const momia = { ...espalda, py: -.083, x1: -88.0, x3: .089, wz: -.20, spit: -2, hrol: 16, hyaw: 35,
  lx: .75, ly: 1.28, rx: -.51, ry: .87, lz: .016, rz: .009, lw: 35, rw: -26, lfz: .003, rfz: .037 };
define('momia', .85, [
  [.10, { pz: -.11, hpit: -34, hrol: 25, jaw: 22, ly: 1.62, ry: 1.48, lw: 38, rw: 38 }, 'snap'],
  [.35, { py: .01, spit: -3, ppit: 0, syaw: 13, hpit: -21, hrol: -15, lx: -.17, ly: 1.52, rx: .18, ry: 1.34, wz: -.15 }, 'io', 'vendas'],
  [.57, { ...rodilla, x1: -15, spit: -8, hpit: -35, ly: 1.41, ry: 1.25, lx: .10, rx: -.10, rfz: -.23, rfy: .142, wz: -.23 }, 'in', 'apoyo'],
  [.71, { ...momia, x1: -46, x3: .08, py: -.52, hpit: -13, lz: .48, rz: .39, ly: 1.40 }, 'in'],
  [.88, { ...momia, x1: -87, lz: .13, rz: .21 }, 'in', 'lona'],
  [1.07, { ...momia, x1: -81, lz: .24, rz: .19, rfz: .39 }, 'out'],
  [1.39, momia, 'io'],
  [1.93, { ...momia, spit: 13, hpit: 19, lz: .44, rz: .33, lx: .33, rx: -.24, jaw: 20 }, 'io'],
  [2.26, { ...momia, hyaw: -9, lz: .29, rz: .10, ry: 1.07 }, 'io'],
  [2.66, momia, 'in', 'apoyo']
], [
  [.36, { ...momia, hpit: 16, hyaw: 0, lx: .16, ly: 1.31, lz: .68, rx: -.16, ry: 1.31, rz: .68 }, 'io'],
  [.88, { ...momia, x1: -35, py: -.38, x3: .06, spit: 6, hpit: 4, lx: .25, rx: -.25, lz: .67, rz: .66, rfz: .12 }, 'io'],
  [1.29, { py: -.13, spit: 6, hrol: 17, lx: .31, rx: -.32, ly: 1.53, ry: 1.35, lw: 45, rw: 43 }, 'out']
]);

// Galvano se atasca dos veces antes de caer de una pieza. Una última
// descarga sacude las manos después del rebote de la espalda.
const metal = { ...espalda, x1: -87, x3: .198, py: -.04, pz: -.065, wz: .08, spit: 12, hpit: -32, hyaw: -9,
  lx: .69, ly: .97, rx: -.71, ry: 1.05, le: 58, re: 59, lfz: -.097, rfz: -.109, lz: -.136, rz: -.127 };
const corto = { py: -.13, syaw: -12, spit: -11, hpit: -26, hrol: -14, shrug: 16, jaw: 16,
  lx: .44, ly: 1.69, lz: .26, rx: -.51, ry: 1.31, rz: .43, le: 61, re: 61 };
define('galvano', 1.48, [
  [.089, corto, 'snap', 'corto'],
  [.167, { ...corto, syaw: 13, hrol: 15, hpit: 10, ry: 1.77, ly: 1.31, py: -.21 }, 'snap'],
  [.235, { ...corto, hpit: -33, x1: -5 }, 'snap', 'corto'],
  [.355, { ...corto, hrol: 2, spit: -3, x1: -12, rfy: .037, ly: 1.54, ry: 1.60, jaw: 7 }, 'io'],
  [.56, { ...metal, x1: -39, x3: .10, pz: 0, spit: -7, hpit: -21, ly: 1.44, ry: 1.50, lz: .29, rz: .24 }, 'in'],
  [.742, { ...metal, x3: .200, lz: .14, rz: .17, lfp: 42, rfp: 39 }, 'in', 'lona'],
  [.838, { ...metal, x1: -82, x3: .30, lz: .24, rz: .19, lfz: .25, rfz: .26 }, 'out'],
  [.99, metal, 'in', 'apoyo'],
  [1.38, metal, 'lin'],
  [1.46, { ...metal, spit: 21, hpit: 14, lz: .23, rz: .38, rfp: 45, jaw: 15 }, 'snap', 'corto'],
  [1.58, metal, 'in'], [1.74, { ...metal, hyaw: 9, rz: .17, lz: .10 }, 'snap'], [1.89, metal, 'io']
], [
  [.23, { ...metal, spit: 22, hpit: 20, lz: .24, rz: .24, shrug: 14 }, 'snap'],
  [.67, { ...metal, x1: -56, py: -.42, x3: .16, spit: 22, hpit: -7, ly: .73, ry: .73, lz: -.15, rz: -.15 }, 'io'],
  [1.02, { ...medio, py: -.68, spit: 44, lx: .50, ly: .58, rx: -.50, ry: .58, hpit: 27, wz: -.05 }, 'io'],
  [1.38, { py: -.07, hpit: -9, shrug: 13, lx: .48, rx: -.48, ly: 1.11, ry: 1.11 }, 'out']
]);

// Farol resbala, azota la lona y da dos coletazos de distinta amplitud.
const pez = { ...espalda, py: -.21, x1: -83, x3: .169, root: 24, wz: -.22, pz: -.15, syaw: -21, spit: 0, hpit: -23,
  hyaw: -28, jaw: 34, lx: .66, ly: .93, lz: -.107, rx: -.46, ry: 1.14, rz: -.047, re: 129, rfz: -.09, lfz: -.055, lfp: 42 };
define('farol', .98, [
  [.096, { py: -.28, spit: -13, hpit: -30, jaw: 47, lx: .58, rx: -.58, le: 70, re: 70, pz: -.09 }, 'snap', 'parpadea'],
  [.30, { py: -.39, root: -15, x1: -24, x3: .08, rfy: .034, lx: .66, ly: 1.05, rx: -.52, ry: 1.62, jaw: 39, lfz: .53, rfp: 31, hrol: 25 }, 'io'],
  [.45, { ...pez, x1: -44, x3: .11, root: 7, pz: -.05, ly: 1.42, lz: .46, rz: .28, lfz: .77, rfz: .43, jaw: 22 }, 'in'],
  [.614, { ...pez, x1: -84, x3: .18, jaw: 44 }, 'in', 'lona'],
  [.77, { ...pez, x1: -77, x3: .30, spit: 13, hpit: 16, lz: .19, rz: .36, lfz: .51, rfz: .68, jaw: 8 }, 'out'],
  [1.01, pez, 'in', 'aleta'],
  [1.23, { ...pez, spit: 14, x3: .23, lfz: .42, jaw: 7, hyaw: -24, lz: .27 }, 'io'],
  [1.41, { ...pez, jaw: 27 }, 'in', 'aleta'],
  [1.96, { ...pez, jaw: 12, hyaw: -35, rfz: .04 }, 'io'],
  [2.55, { ...pez, jaw: 24, hyaw: -39, rfz: -.09 }, 'io']
], [
  [.32, { ...pez, spit: 16, hpit: 15, jaw: 10, lz: .34, rz: .37, lfz: .48, rfz: .59 }, 'io'],
  [.71, { ...pez, x1: -39, pz: -.03, x3: .06, root: 13, spit: 34, py: -.52, hpit: 20, ly: .72, lz: -.14, ry: .79, rz: .29 }, 'io'],
  [1.02, { ...medio, py: -.68, lfx: .43, rfx: -.44, spit: 48, hpit: -14, ly: .48, ry: .50, jaw: 26 }, 'in'],
  [1.30, { x3: .105, py: -.13, spit: 11, jaw: 42, lx: .61, rx: -.60, lfp: 27, rfp: 26 }, 'out']
]);

// Vesperia bate las alas para sostenerse, pierde altura y las pliega
// al tocar el suelo. En la recuperación un aleteo la pone en pie.
const ala = { ...rodilla, py: -.78, wz: -.42, px: -.11, root: -23, ppit: 16, spit: 51, srol: 17, hyaw: 23,
  hrol: 19, hpit: 46, lx: -.13, ly: .63, lz: .59, rx: -.58, ry: .175, rz: .43, rfz: -.39, lfz: .24, rk: 17 };
define('vesperia', .79, [
  [.11, { py: -.14, hpit: -42, spit: -12, ly: 1.62, ry: 1.67, jaw: 21, wz: -.14 }, 'snap', 'alas'],
  [.34, { x3: .31, py: -.16, root: -16, spit: -7, hpit: -21, lx: .79, ly: 1.65, rx: -.73, ry: 1.78, lz: .04, rz: -.10, le: 82, re: 80, lfp: 41, rfp: 56, wz: -.30 }, 'out'],
  [.52, { x3: .22, py: -.23, root: -28, hrol: -15, lx: .69, ly: 1.25, rx: -.57, ry: 1.12, lz: -.15, rz: -.19, rfp: 42, lfp: 38, wz: -.39 }, 'in'],
  [.72, { ...medio, py: -.37, root: -25, spit: 18, hpit: 8, lx: .49, rx: -.55, rz: .13, wz: -.38 }, 'in'],
  [.842, { ...ala, spit: 41, hpit: 24, lx: .25, ly: .45 }, 'in', 'lona'],
  [1.04, { ...ala, spit: 27, hpit: -2, py: -.67, ly: .91, ry: .42 }, 'out'],
  [1.36, ala, 'in', 'pliega'],
  [1.88, { ...ala, hpit: 14, spit: 36, ly: .79, lw: 25, jaw: 13 }, 'io'],
  [2.33, ala, 'io']
], [
  [.44, { ...ala, spit: 30, hpit: 4, ly: .81, ry: .36, jaw: 14 }, 'io'],
  [.81, { ...medio, root: -22, hpit: -12, lx: .59, rx: -.61, lz: -.06, rz: -.08 }, 'in'],
  [1.18, { x3: .15, py: -.06, hpit: -15, lx: .64, rx: -.73, ly: 1.63, ry: 1.56, lfp: 45, rfp: 49 }, 'out']
]);

// El último saludo de Umbra. Un guante busca la grieta de la máscara
// mientras el otro hace una reverencia cada vez más baja.
const telon = { ...rodilla, py: -.744, spit: 69, ppit: 18, hpit: 51, hrol: -29, hyaw: -26, root: 18,
  lx: .58, ly: .119, lz: .57, rx: -.17, ry: .32, rz: .73, lw: 32, rw: 21, wz: -.48, rfz: -.47, lfy: .094, rfy: .101, lk: 46, rk: 13 };
define('umbra', .90, [
  [.11, { py: -.07, pz: -.06, spit: -15, hpit: -22, hrol: -35, lfy: .034, rfy: .034, lx: .48, ly: 1.64, rx: -.19, ry: 1.85 }, 'snap', 'mascara'],
  [.42, { py: -.14, root: 23, syaw: -7, lfy: .034, rfy: .034, hpit: 15, hrol: 24, lx: .78, ly: 1.29, lz: .02, lw: 34, rx: .06, ry: 1.67, rz: .45, wz: -.25 }, 'io'],
  [.70, { ...medio, spit: 43, root: 15, lfy: .025, rfy: .101, hpit: 24, lx: .58, ly: 1.13, lz: -.22, rx: .12, ry: 1.07, rz: .65, wz: -.37 }, 'io'],
  [.914, { ...telon, spit: 61, hpit: 36, ly: .51, ry: .48, rz: .71 }, 'in', 'lona'],
  [1.16, { ...telon, spit: 46, hpit: 27, lx: .45, ly: .41, rx: -.05, ry: .69 }, 'out'],
  [1.68, { ...telon, spit: 37, hpit: 16, hrol: 21, lx: .44, ly: .52, rx: .02, ry: .84 }, 'io'],
  [2.14, telon, 'in', 'apoyo']
], [
  [.38, { ...telon, spit: 44, hpit: 26, ly: .47, ry: .80, rx: .13 }, 'io'],
  [.86, { ...medio, root: 31, hrol: 31, lfy: .024, rfy: .104, rx: .12, ry: 1.29, lx: .61, ly: .83, lz: -.22 }, 'io'],
  [1.30, { py: 0, spit: 1, hrol: -13, lfy: .035, rfy: .035, lx: .68, ly: 1.50, lz: .06, rx: .02, ry: 1.78, lw: 42 }, 'out']
]);

// El jinete aún tantea la lona mientras la calabaza rueda por separado.
const jinete = { ...rodilla, py: -.721, spit: 48, ppit: 14, hpit: 25, lx: .47, ly: .25, lz: .62,
  rx: -.48, ry: .18, rz: .46, lr: 140, rk: 13, jaw: 18, wz: -.39 };
define('tizon', 1.04, [
  [.13, { py: -.13, pz: -.13, spit: -17, ly: 1.84, lx: .42, lr: 130, rx: -.41, ry: 1.58, jaw: 40 }, 'snap'],
  [.36, { py: -.39, hpit: 12, spit: 13, syaw: 22, lx: .10, ly: 1.61, rx: -.13, ry: 1.52, lz: .24, rz: .24, jaw: 14, wz: -.18 }, 'io', 'busca'],
  [.59, { ...jinete, spit: 21, ly: .96, ry: .79, lx: .51, rx: -.60 }, 'in', 'lona'],
  [.82, { ...jinete, syaw: -17, lx: .07, ly: .19, lz: .84, jaw: 28 }, 'in', 'apoyo'],
  [1.35, { ...jinete, spit: 36, syaw: 19, lx: .73, ly: .36, lz: .48, jaw: 8 }, 'io'],
  [1.84, { ...jinete, spit: 51, syaw: -22, lx: -.13, ly: .26, lz: .71, jaw: 30 }, 'io', 'busca'],
  [2.27, { ...jinete, syaw: 15, lx: .62, ly: .28, lz: .63 }, 'io'],
  [2.64, { ...jinete, spit: 64, ly: .19, ry: .18, jaw: 15 }, 'in']
], [
  [.38, { ...jinete, lx: .27, ly: .45, lz: .79, lr: 160 }, 'io'],
  [.88, { ...medio, lx: .23, ly: .88, lz: .52, lr: 165, rx: -.32, ry: .59, syaw: -12 }, 'io'],
  [1.32, { py: -.14, spit: -4, hpit: -15, lx: .31, ly: 1.51, lr: 163, rx: -.42, ry: 1.40, jaw: 27 }, 'out']
]);


// Solo hay una caída en curso. Se leen umbrales del clip real, también en
// cámara lenta, a baja frecuencia y al levantarse antes de terminar la cuenta.
export class Caida {
  constructor(f, a, lado) {
    this.f = f; this.a = a; this.id = a.personaje; this.local = a === f.aJ;
    this.perfil = perfiles[this.id]; this.i = 0;
    this.enPie = this.local ? f.aR : f.aJ;
    this.inicio = f.t;
    this.lado = this.local ? (a.jin ? -1 : 1) : f.ult?.s || lado;
    a.wingT = 0;
    // El primer intento válido de levantarse empieza a los 600 ms.
    a.play(this.perfil.cae, { speed: this.local ? this.perfil.suelo / .56 : .95 });
    a.jin?.rueda(lado);
  }
  actualiza() {
    const { f, a, perfil, id } = this, t = a.mt;
    if (a.move !== perfil.cae && a.move !== perfil.levanta) {
      this.retoma(); a.wingT = 0; f.caida = null; return;
    }
    if (a.move === perfil.levanta) {
      if (id === 'vesperia') a.wingT = t > .47 && t < 1.24 ? .96 : 0;
      if (id === 'farol') a.ch.cu.uLum.value.multiplyScalar(Math.min(1, t * 1.6));
      return;
    }
    if (f.fase === 'cuentaR' || f.fase === 'cuentaJ' || f.fase === 'caido') this.espera();
    if (id === 'vesperia') a.wingT = t < .64 ? .82 + .22 * Math.sin(t * 23) : 0;
    if (id === 'farol') {
      const luz = t < perfil.suelo ? .46 + .44 * Math.cos(28 * t) * f.arena.red : .025;
      a.ch.cu.uLum.value.multiplyScalar(luz);
    }
    const ev = perfil.eventos;
    while (this.i < ev.length && t >= ev[this.i].t) this.efecto(ev[this.i++].accion);
  }
  espera() {
    const a = this.enPie;
    // Dejar pasar la extensión y el primer retroceso del brazo que conectó.
    if (this.f.t - this.inicio < .16) return;
    if (!this.pose) {
      this.pose = poseDerribo(a, this.a, this.lado);
      a.play(this.pose);
      this.f.cara(a, this.pose.expresion, { d: 1.8, a: .22, s: .4, pri: 2 });
    } else if (!a.move) a.play(this.pose); // terminó una provocación en el duelo
    if (a.move !== this.pose) return;
    const t = a.mt;
    if (a.personaje === 'galvano' && !this.descarga && t >= .54) {
      this.descarga = true;
      const l = a.puno('L'), r = a.puno('R');
      this.f.fx.bolt(l, r, '#96dcff', .14, .012, .055);
      this.f.fx.glint(l.lerp(r, .5), '#aaeaff', .28);
      S.zap(.12, .12);
    }
    if (a.personaje === 'tizon' && !this.brasa && t >= .56) {
      this.brasa = true;
      a.jin?.brasa(1.2);
    }
  }
  retoma() {
    const a = this.enPie;
    if (this.pose && a.move === this.pose) {
      a.wingT = 0;
      a.play({ keys: [[.56, {}, 'io']] });
    }
  }
  efecto(n) {
    const { f, a, id, local, perfil: { peso } } = this;
    const h = local ? f.hJ : f.hR, fx = f.fx;
    if (n === 'lona') {
      const p = a.world('pelvis'); p.y = .045;
      if (!local && f.fase === 'cuentaR') f.ui.cuenta(0, 'R');
      S.fall(id, peso); S.locutor('caida');
      f.cam.shake(.87 * peso); f.arena.golpeLona(p, peso);
      fx.puff(p, '#af9680', Math.round(13 * peso), .52 * peso, .34);
      if (id === 'farol') { fx.salpica(p, 36, 3.3); S.water(.69); }
      if (id === 'galvano') { fx.rise(p, '#7ae9ff', 16, 5, .046, 2, .53, .40); S.fierro(.55); }
      if (id === 'momia') fx.puff(p, '#d0aa73', 21, .75, .56);
      if (id === 'tizon') fx.rise(p, '#ff7620', 11, 5, .035, 2.3, .5, .48);
    } else if (n === 'apoyo') {
      S.paso(id, 1.28 * peso);
      const p = a.puno('L'); p.y = .04;
      fx.puff(p, '#a89b89', 4, .22, .18);
    } else if (n === 'aulla') {
      f.cara(a, 'grito', { d: .52, a: .07, s: .19, pri: 5 }); S.howl(.66);
    } else if (n === 'vendas') {
      h.sueltaVendas(); S.sand(.82);
      fx.rise(a.chest(), '#d2b17c', 23, 3, .049, 1.7, .43, .93);
    } else if (n === 'corto') {
      const c = a.chest(); S.zap(.17, .18);
      for (const lado of ['L', 'R']) fx.bolt(c, a.puno(lado), '#91dcff', .14, .013, .16);
      f.arena.light(c, '#89ddff', .65 * f.arena.red);
    } else if (n === 'parpadea') {
      fx.glint(a.world('luz3'), '#81fbff', .46); S.apaga();
    } else if (n === 'aleta') {
      const p = a.world('pelvis'); p.y = .06; fx.salpica(p, 11, 1.8); S.aleteo(id);
    } else if (n === 'alas') {
      fx.bats(a.chest(), a.headC().add(V(0, .44, -.18)), 6, .63, .81); S.aleteo(id);
    } else if (n === 'pliega') {
      S.aleteo(id); fx.puff(a.chest(), '#8d3864', 8, .45, .24);
    } else if (n === 'mascara') {
      h.agrieta(); S.mask(); fx.rise(a.headC(), '#cab4ff', 12, 5, .034, 2.2, .24, .49);
    } else if (n === 'busca') {
      S.paso(id, 1.1); fx.rise(a.world('neck'), '#ff8a32', 8, 5, .034, 1.9, .28, .42);
    }
  }
  levanta(dur) {
    const { a, id, perfil } = this;
    this.retoma();
    a.play(perfil.levanta, { speed: 1.60 / dur });
    a.jin?.recoge(dur * .32);
    // En el mismo cuadro en que se nombra el último número, el rival
    // empieza a alzarse. Dejar que se lea y se oiga antes de responder.
    if (!this.local) this.f.en(this.f.cn ? .47 : 0, () => {
      this.f.ui.cuenta(-1);
      if (this.f.fase === 'subeR') this.f.rVoice(1);
    });
    if (id === 'farol' || id === 'vesperia') S.aleteo(id);
    if (id === 'galvano') S.zap(.23, .16);
  }
}
