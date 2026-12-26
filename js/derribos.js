// El que queda en pie recoge el golpe, reconoce la caída y espera la cuenta.
// El reloj de estos gestos es el del combate, incluido el freno del impacto.
import { MathUtils, Vector3 } from 'three';
import { mirrorObj } from './rig.js';

const { clamp, smoothstep, lerp, radToDeg } = MathUtils;
const expresion = {
  lobo: 'amenaza', momia: 'foco', galvano: 'aprieta', farol: 'risa',
  vesperia: 'burla', umbra: 'triunfo', tizon: 'risa'
};

const gestos = {
  // Afirma las patas, enseña los colmillos y sigue a la presa con el hocico.
  lobo: [
    [.22, { py: -.27, pz: .04, pyaw: -9, spit: 25, syaw: 21, hpit: 6, jaw: 15, ear: 22,
      lx: .36, ly: 1.24, lz: .49, le: 48, lr: 43, rx: -.34, ry: 1.19, rz: .39, re: 44, rr: 52 }, 'out'],
    [.57, { py: -.08, pz: -.035, pyaw: 5, spit: 4, syaw: 23, hpit: 6, jaw: 27, ear: 30, shrug: 11,
      lx: .56, ly: 1.02, lz: .08, le: 38, lr: 6, rx: -.54, ry: 1.09, rz: .18, re: 34, rr: 8 }, 'io'],
    [1.01, { py: -.105, pz: -.05, pyaw: 4, spit: 6, syaw: 19, hpit: 13, jaw: 20, ear: 21, shrug: 2,
      lx: .49, ly: .90, lz: .02, le: 31, lr: 5, rx: -.44, ry: 1.03, rz: .32, re: 31, rr: 14 }, 'io'],
    [1.65, { px: -.045, py: -.20, pz: .08, pyaw: 5, syaw: 21, spit: 27, srol: -5, hpit: 24, hrol: -7,
      jaw: 12, ear: 11, shrug: 6, lx: .49, ly: .86, lz: .19, le: 32, lr: 9, rx: -.36, ry: 1.04, rz: .62, re: 37, rr: 34 }, 'io']
  ],

  // Neferkal dicta sentencia. Un puño sobre el pectoral, el otro hacia
  // la lona. Mantener las muñecas a su lado del esternón incluso al salir.
  momia: [
    [.32, { py: -.17, ppit: 4, pyaw: -4, syaw: 10, spit: 14, hpit: 9, hrol: 2,
      lx: .34, ly: 1.25, lz: .47, rx: -.32, ry: 1.21, rz: .51, le: 34, re: 38 }, 'out'],
    [.78, { py: -.088, ppit: 2, pyaw: 6, syaw: 17, spit: 4, hpit: 4, hrol: -2, shrug: 6,
      lx: .19, ly: 1.38, lz: .39, le: 24, lr: 82, rx: -.45, ry: 1.49, rz: .35, re: 32, rr: 58 }, 'io'],
    [1.18, { py: -.071, ppit: 2, pyaw: 8, syaw: 15, spit: 4, hpit: 8, shrug: 3,
      lx: .095, ly: 1.45, lz: .29, le: 34, lr: 103, rx: -.37, ry: 1.38, rz: .59, re: 44, rr: 64 }, 'io'],
    [1.78, { py: -.092, pz: .035, ppit: 3, pyaw: 7, syaw: 12, spit: 8, hpit: 16, hrol: -3,
      lx: .10, ly: 1.40, lz: .34, le: 32, lr: 105, rx: -.40, ry: 1.14, rz: .53, re: 31, rr: 28 }, 'io']
  ],

  // Descarga los dos guanteletes uno contra otro. Los codos absorben el rebote.
  galvano: [
    [.32, { py: -.18, pyaw: 6, syaw: 9, spit: 16, hpit: 12, shrug: 4,
      lx: .52, ly: 1.08, lz: .36, le: 67, rx: -.52, ry: 1.08, rz: .36, re: 67 }, 'out'],
    [.54, { py: -.07, pyaw: 8, syaw: 17, spit: 4, hpit: 5, shrug: 13,
      lx: .19, ly: 1.36, lz: .55, le: 76, lr: 8, rx: -.19, ry: 1.36, rz: .55, re: 76, rr: 8 }, 'in'],
    [.67, { py: -.085, pyaw: 8, syaw: 17, spit: 7, hpit: 9, shrug: 9,
      lx: .29, ly: 1.33, lz: .51, le: 72, lr: 12, rx: -.29, ry: 1.33, rz: .51, re: 72, rr: 12 }, 'out'],
    [1.29, { py: -.07, pyaw: 6, syaw: 14, ppit: 0, spit: 7, hpit: 20, shrug: 3, jaw: 5,
      lx: .54, ly: .91, lz: .07, le: 46, lr: 10, rx: -.53, ry: .94, rz: .32, re: 42, rr: 6 }, 'io']
  ],

  // Se asoma con el señuelo por delante y apoya un brazo sobre la rodilla.
  farol: [
    [.28, { py: -.30, pyaw: -6, syaw: 19, spit: 27, hpit: 5, jaw: 19,
      lx: .41, ly: 1.01, lz: .41, le: 49, rx: -.41, ry: 1.02, rz: .47, re: 56 }, 'out'],
    [.77, { py: -.13, pyaw: 2, syaw: 21, spit: 10, hpit: -6, hrol: 17, jaw: 31,
      lx: .49, ly: .99, lz: .05, le: 64, rx: -.44, ry: 1.14, rz: .36, re: 36 }, 'io'],
    [1.36, { px: .07, py: -.47, pz: .012, pyaw: 3, syaw: 13, spit: 38, ppit: 8, srol: -6, hpit: 29, hrol: -12, jaw: 11,
      lx: .29, ly: .71, lz: .53, le: 44, lr: 64, rx: -.54, ry: .92, rz: .09, re: 75, rr: 11 }, 'io'],
    [2.13, { px: .05, py: -.39, pz: .023, pyaw: 3, syaw: 11, spit: 31, ppit: 7, srol: -5, hpit: 26, hrol: 9, jaw: 15,
      lx: .31, ly: .74, lz: .54, le: 44, lr: 64, rx: -.49, ry: .98, rz: .11, re: 70, rr: 14 }, 'io']
  ],

  // Despliega las alas a la vez que abre los brazos y recoge una mano al pecho.
  vesperia: [
    [.31, { py: -.25, pyaw: 2, syaw: 14, spit: 23, hpit: 10,
      lx: -.09, ly: 1.23, lz: .50, le: 12, rx: .14, ry: 1.09, rz: .38, re: 18 }, 'out'],
    [.80, { py: -.04, pyaw: 9, syaw: 22, spit: -11, ppit: 0, hpit: -18, jaw: 24,
      lx: .83, ly: 1.46, lz: .0, le: 55, lr: -37, rx: -.79, ry: 1.31, rz: .12, re: 62, rr: -48 }, 'io'],
    [1.29, { py: -.028, pyaw: 5, syaw: 19, spit: -6, hpit: -7, hrol: -9, jaw: 10,
      lx: .69, ly: 1.11, lz: -.16, le: 39, lr: -22, rx: -.61, ry: 1.13, rz: .33, re: 26, rr: -50 }, 'io'],
    [1.99, { py: -.06, px: -.06, pyaw: 8, syaw: 22, spit: 2, srol: 7, hpit: 9, hrol: 10, jaw: 4,
      lx: .43, ly: .95, lz: -.09, le: 28, lr: -8, rx: .025, ry: 1.42, rz: .31, re: 18, rr: 85 }, 'io']
  ],

  // Una reverencia de escenario. Un puño saluda al público, el otro señala la lona.
  umbra: [
    [.36, { py: -.07, pyaw: 5, syaw: 19, spit: -5, hpit: 2, hrol: -18,
      lx: .61, ly: 1.39, lz: .04, le: 55, lr: 5, rx: -.41, ry: 1.07, rz: .38, re: 28 }, 'out'],
    [.88, { py: -.14, pyaw: 8, syaw: 5, ppit: 10, spit: 37, srol: -4, hpit: 41, hrol: 12,
      lx: .07, ly: 1.18, lz: .51, le: 23, lr: 108, rx: -.71, ry: .78, rz: .35, re: 64, rr: -40 }, 'io'],
    [1.18, { py: -.16, pyaw: 8, syaw: 7, ppit: 11, spit: 40, hpit: 46, hrol: 12,
      lx: .07, ly: 1.14, lz: .53, le: 23, lr: 108, rx: -.70, ry: .74, rz: .37, re: 62, rr: -41 }, 'io'],
    [1.93, { px: -.04, py: -.04, pyaw: 6, syaw: 29, spit: 4, hpit: 9, hrol: -12, srol: -7,
      lx: .15, ly: 1.29, lz: .28, le: 18, lr: 98, rx: -.54, ry: 1.10, rz: .54, re: 20, rr: -78 }, 'io']
  ],

  // El jinete sostiene la calabaza en el brazo izquierdo, desde cualquier esquina.
  tizon: [
    [.31, { py: -.18, spit: 15, hpit: 5, cal: .20, lx: .32, ly: 1.12, lz: .46, le: 15, lr: 162,
      rx: -.42, ry: 1.10, rz: .26, re: 46, rr: 22 }, 'out'],
    [.86, { py: -.042, pyaw: -8, syaw: 4, spit: -5, hpit: 11, hrol: -8, cal: 1, shrug: 7,
      lx: .35, ly: 1.72, lz: .55, le: 20, lr: 156, rx: -.46, ry: .92, rz: .18, re: 25, rr: 13 }, 'io'],
    [1.25, { py: -.05, pyaw: -8, syaw: 4, spit: 0, hpit: 15, hrol: 7, cal: 1,
      lx: .35, ly: 1.64, lz: .59, le: 20, lr: 156, rx: -.46, ry: .91, rz: .17, re: 27, rr: 12 }, 'io'],
    [1.91, { py: -.105, pyaw: -12, syaw: -5, spit: 11, hpit: 22, hrol: -4, cal: .22,
      lx: .31, ly: 1.16, lz: .70, le: 12, lr: 171, rx: -.43, ry: .96, rz: .13, re: 30, rr: 22 }, 'io']
  ]
};

// Girar los blancos de las muñecas con los hombros, manteniendo el apoyo
// de ambos pies y la dirección de la cabeza independientes del pecho.
function abrePecho(pose) {
  const p = { ...pose }, giro = MathUtils.degToRad(p.pyaw + p.syaw);
  const c = Math.cos(giro), s = Math.sin(giro);
  for (const mano of ['l', 'r']) {
    const x = p[mano + 'x'], z = p[mano + 'z'];
    p[mano + 'x'] = x * c + z * s;
    p[mano + 'z'] = z * c - x * s;
  }
  return p;
}

function despliegue(t) {
  return smoothstep(t, .22, .72) * (1.06 - .52 * smoothstep(t, 1, 1.9));
}

export function poseDerribo(ganador, caido, lado) {
  const id = ganador.personaje;
  const invertir = lado * ganador.facing < 0;
  const keys = id === 'tizon' ? gestos[id] : gestos[id].map(([t, pose, e]) => {
    const p = abrePecho(pose);
    return [t, invertir ? mirrorObj(p) : p, e];
  });
  const origen = new Vector3(), dir = new Vector3();
  return {
    derribo: id, hold: 1, keys, expresion: expresion[id], despliegue: id === 'vesperia' ? despliegue : null,
    rostro(t, g, I, p, K) {
      // La mirada sigue la cabeza real. No todos los rivales caen de espaldas.
      caido.headC(dir).sub(ganador.headC(origen));
      const giro = radToDeg(Math.atan2(dir.x * ganador.facing, dir.z * ganador.facing));
      const baja = radToDeg(Math.atan2(-dir.y, Math.hypot(dir.z, dir.x)));
      const mira = smoothstep(t, .13, .87) * (id === 'umbra' || id === 'vesperia' ? smoothstep(t, 1.06, 1.86) : 1);
      p[K.hyaw] = lerp(p[K.hyaw], clamp(giro * .78, -40, 40), mira);
      const hocico = id === 'lobo' ? baja * .92 + 7 : baja * .76;
      p[K.hpit] = lerp(p[K.hpit], clamp(hocico, -12, 45), mira);
      g[I.gx] = lerp(g[I.gx], clamp((giro - p[K.hyaw]) / 24, -1, 1), mira);
      g[I.gy] = lerp(g[I.gy], clamp((p[K.hpit] - baja) / 18, -1, 1), mira);
      if (id === 'lobo') {
        g[I.fr] = .86; g[I.grL] = 1.03; g[I.grR] = .89; g[I.pe] = .85;
        g[I.lu] = 1.44; g[I.le] = 0;
      }
      if (id === 'farol') {
        g[I.lu] = 1.3 + .5 * Math.sin(t * 4);
        g[I.al] = .74;
      }
    }
  };
}
