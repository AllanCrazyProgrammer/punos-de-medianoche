// Movimiento añadido a las claves, en el espacio local del luchador.
// Se calcula antes de apuntar para que ni el blanco ni el reloj del golpe cambien.
import { MathUtils, Vector3 } from 'three';
import { K, NK } from './rig.js';

const { clamp, smoothstep } = MathUtils;
const sitio = new Vector3();
const FISICO = {
  // Impulso de piernas, giro de cadera, respiración y caída de hombros.
  lobo:     { empuje: 1.19, giro: 1.10, aire: 5.7, peso: 1.05 },
  momia:    { empuje: .94, giro: .82, aire: 3.6, peso: 1.14 },
  galvano:  { empuje: 1.28, giro: .70, aire: 3.9, peso: 1.25 },
  farol:    { empuje: 1.08, giro: 1.16, aire: 5.1, peso: 1.07 },
  vesperia: { empuje: .84, giro: 1.25, aire: 5.9, peso: .85 },
  umbra:    { empuje: .66, giro: 1.24, aire: 3.3, peso: .78 },
  tizon:    { empuje: 1.05, giro: .95, aire: 4.6, peso: .96 }
};

export class Postura {
  constructor(id) {
    this.id = id;
    this.f = FISICO[id];
    this.aire = this.fatiga = this.racha = this.reposo = 0;
    this.costado = this.cara = this.lado = this.manos = 0;
    this.pelea = false;
    this.cambio = new Float32Array(NK);
  }
  // El rival de la máquina no tiene una barra de aguante. El esfuerzo de
  // tirar golpes seguidos solo afecta a su respiración y su postura.
  lanza(dano) {
    this.racha = Math.min(1, this.racha + .14 + Math.min(30, dano || 0) * .011);
  }
  actualiza(dt, pelea, estado, heridas) {
    this.pelea = pelea;
    this.racha *= Math.exp(-dt * .56);
    const aguante = estado.st == null ? this.racha : 1 - smoothstep(estado.st, 4, 58);
    const objetivo = pelea ? Math.max(aguante, estado.cansado > 0 ? 1 : 0, heridas.canso) : 0;
    this.fatiga += (objetivo - this.fatiga) * (1 - Math.exp(-dt * (objetivo > this.fatiga ? 6 : 2.7)));
    this.aire += dt * this.f.aire * (.74 + .42 * this.fatiga);
    const [i, d, torso] = heridas.n;
    const dolor = smoothstep(1 - estado.hp / estado.max, 0, .62);
    this.costado = torso * dolor;
    this.cara = Math.max(i, d) * dolor;
    this.lado = (i - d) * dolor;
    const suelto = estado.estado === 'libre' || estado.estado === 'espera' || estado.estado === 'guardia';
    this.reposo += ((suelto ? 1 : 0) - this.reposo) * (1 - Math.exp(-dt * (suelto ? 9 : 21)));
  }
  tronco(P, a, live) {
    this.manos = 0;
    if (!this.pelea) return;
    const m = a.move, t = a.mt;
    if (m?.golpe) {
      this.cambio.set(P);
      this.impulso(P, m, t, a.mdur);
      if (a.facing > 0 && m.wind && m.golpe !== 'mazo') this.nivel(P, a);
      for (let i = 0; i < NK; i++) this.cambio[i] = P[i] - this.cambio[i];
    }
    // La guardia activa manda sobre la pose cansada. No soltar la cara al
    // cerrar los guantes ni arrastrar la inclinación hasta el impacto.
    const libre = 1 - a.tpK;
    const k = this.reposo * live * (m?.golpe ? 1 - smoothstep(t, 0, m.hit) : 1);
    if (k < .001) return;
    const br = Math.sin(this.aire), h = this.fatiga * k, baja = this.f.peso * h;
    const costado = k * this.costado, lado = k * this.lado, cara = k * this.cara;
    P[K.py] -= (.055 + .018 * br) * baja + .026 * costado;
    P[K.pz] -= .024 * baja + .045 * costado;
    P[K.spit] += (7 + 3 * br) * baja + 8 * costado;
    P[K.srol] -= 6 * lado + 2.4 * h * Math.sin(.48 * this.aire);
    P[K.shrug] += (6.5 * br - 3) * baja + 4 * cara;
    P[K.hpit] += 5 * h + 5 * cara - 3 * costado;
    P[K.hrol] -= 8 * lado + 2.5 * h * Math.sin(.54 * this.aire);
    P[K.hyaw] += 8 * lado;
    P[K.jaw] += (8 + 5 * br) * h;
    if (this.id === 'lobo') P[K.ear] += 14 * h;
    this.manos = k * libre;
  }
  guantes(P, a) {
    const k = this.manos * (1 - a.tpK);
    if (k < .001) return;
    // Tras un golpe alto se arrima el puño de ese lado. Al costado se
    // pegan los codos. La mano de la calabaza conserva su apoyo.
    const baja = this.fatiga * this.f.peso * (.14 + .021 * Math.sin(this.aire - .7));
    const cal = this.id === 'tizon' && P[K.cue] < .5;
    for (const izq of [true, false]) {
      const s = izq ? 1 : -1, w = k * (izq && cal ? .28 : 1);
      const protege = Math.max(0, s * this.lado);
      P[izq ? K.ly : K.ry] += w * (.14 * protege - baja * (izq ? .81 : 1) - .085 * this.costado);
      P[izq ? K.lx : K.rx] += w * s * (.043 * this.fatiga + .045 * protege);
      P[izq ? K.lz : K.rz] += w * (.033 * this.fatiga + .04 * this.costado);
      P[izq ? K.le : K.re] -= w * 14 * this.costado;
    }
  }
  impulso(P, m, t, dur) {
    const tipo = m.golpe, gancho = tipo === 'gancho', sube = tipo === 'upper', bajo = tipo === 'cuerpo';
    const lado = m.both || m.hand === 'h' ? 0 : m.hand === 'l' ? 1 : -1;
    const s = m.rev ? -lado : lado, inicio = m.wind || m.aim?.[0] || m.hit * .56;
    // Cargar la rodilla. La cadera sale antes del puño, el hombro termina
    // de girar después y las piernas frenan al volver. Todo en tiempo de clip.
    const avance = m.hit - inicio;
    const gira = smoothstep(t, inicio * .87, inicio + avance * .78);
    const freno = smoothstep(t, m.hit + .024, dur - .025);
    const carga = smoothstep(t, 0, inicio * .93) * (1 - gira);
    const sale = gira * (1 - freno);
    const paso = smoothstep(t, inicio, m.hit + .028) * (1 - freno);
    const peso = (tipo === 'jab' ? .44 : bajo ? .78 : 1) * this.f.empuje;
    const giro = this.f.giro * s * (gancho ? 1 : sube ? .61 : .45);
    P[K.py] -= peso * ((sube ? .089 : .057) * carga + .043 * 4 * freno * (1 - freno));
    P[K.pz] += peso * ((sube ? .046 : .061) * sale - .047 * carga);
    P[K.px] += s * peso * (.045 * carga - .035 * paso);
    P[K.pyaw] += giro * (6 * carga - 9 * sale);
    P[K.syaw] += giro * (6 * sale - 5 * paso);
    P[K.srol] += giro * (3.8 * carga - 3 * paso);
    P[K.spit] += peso * ((bajo ? 6 : 3) * carga + (sube ? -4 : bajo ? 3 : 1.6) * paso);
    P[K.shrug] += peso * (4 * paso - 2 * carga);
    P[K.hpit] -= peso * (sube || bajo ? 4 : 2) * carga;
    P[K.lk] += peso * (6 * carga + (s > 0 ? 2 : 7) * sale);
    P[K.rk] += peso * (6 * carga + (s < 0 ? 2 : 7) * sale);
    // El talón pivota sobre el metatarso. Umbra se mantiene suspendido.
    if (this.id !== 'umbra') {
      const pie = s < 0, ang = (gancho ? 12 : 7) * peso * sale;
      P[pie ? K.lfp : K.rfp] += ang;
      P[pie ? K.lfr : K.rfr] -= 11 * giro * sale;
      P[pie ? K.lfy : K.rfy] += .0028 * ang;
    }
  }
  nivel(P, a) {
    // Un upper debe entrar desde abajo aunque la barbilla quede muy por
    // debajo del hombro. Doblar las rodillas antes de extender el brazo y
    // dejar la parte aérea del salto para la salida del golpe.
    const m = a.move, t = a.mt, alto = a.rig.k * a.rig.s;
    const sube = m.golpe === 'upper', bajo = m.golpe === 'cuerpo';
    const inicio = smoothstep(t, .42 * m.wind, m.wind + .04);
    const fin = smoothstep(t, m.hit + .014, Math.min(a.mdur, m.hit + (sube ? .24 : .18)));
    const k = inicio * (1 - fin);
    const blanco = (bajo ? this.pecho : this.menton) / alto;
    const salto = Math.max(0, P[K.x3]) * k;
    P[K.x3] -= salto;
    if (m.ascenso) {
      P[K.lfy] *= 1 - k; P[K.rfy] *= 1 - k;
      P[K.lfp] *= 1 - .78 * k; P[K.rfp] *= 1 - .62 * k;
    }
    const nivel = blanco + (bajo ? .29 : sube ? .035 : .135);
    const flexion = clamp(1.60 + P[K.py] - nivel, 0, clamp(.67 + P[K.py], 0, .55)) * k;
    P[K.py] -= flexion;
    P[K.ly] -= flexion; P[K.ry] -= flexion;
    P[K.hpit] += (bajo ? 13 : 8) * k;
    P[K.spit] += (bajo ? 8 : sube ? 4 : 6) * k;
    P[K.lk] += 8 * flexion; P[K.rk] += 8 * flexion;
  }
  recoge(P, a) {
    // La muñeca libre acompaña la caja torácica cuando el hombro cruza
    // el centro. Moverla con el torso evita que la atraviese en un gancho.
    const m = a.move;
    if (!this.pelea || !m?.golpe || m.both || m.hand === 'h') return;
    const izq = m.hand === 'r', s = izq ? 1 : -1;
    if (izq && this.id === 'tizon' && P[K.cue] < .5) return;
    const k = smoothstep(a.mt, 0, m.wind ? .36 : m.hit * .7) *
      (1 - smoothstep(a.mt, m.hit + .055, a.mdur)) * (m.golpe === 'jab' ? .54 : .78);
    const r = a.rig;
    r.torso(P);
    sitio.set(.21 * s, -.06, .315).applyQuaternion(r.wq.spine3).addScaledVector(r.wp.spine3, 1 / r.s);
    const i = izq ? K.lx : K.rx;
    P[i] += (sitio.x - P[i]) * k;
    P[i + 1] += (sitio.y - P[i + 1]) * k;
    P[i + 2] += (sitio.z - P[i + 2]) * k;
  }
}
