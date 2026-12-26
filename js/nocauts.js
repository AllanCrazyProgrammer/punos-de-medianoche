// Posiciones de apoyo, en metros para la talla de referencia (2,05 m).
// El cuerpo mira hacia +z. Las muñecas y los tobillos son blancos de IK.
import { mirrorObj } from './rig.js';

export const rodilla = { py: -.73, spit: 24, ppit: 14, pyaw: 0, syaw: 0, hpit: 8, wx: 0, wz: -.27,
  lx: .36, ly: .59, lz: .49, rx: -.38, ry: .56, rz: .44, le: 17, re: 17,
  lfx: .25, lfy: .093, lfz: .01, lfp: 48, rfx: -.25, rfy: .10, rfz: -.42, rfp: 55, lk: 23, rk: 5 };
export const espalda = { x1: -86, x3: .21, wz: -.12, py: -.11, spit: -4, ppit: 0, pyaw: 0, syaw: 0,
  hpit: -8, hyaw: 18, lx: .61, ly: 1.22, lz: -.02, rx: -.64, ry: 1.14, rz: -.02,
  le: 64, re: 60, lr: 0, rr: 0, lfx: .26, lfz: .04, rfx: -.24, rfz: .15, lfp: 25, rfp: 22 };
export const medio = { ...rodilla, py: -.48, spit: 28, ppit: 10, lfz: .36, rfz: -.40, lfy: 0, rfy: .079, lfp: 2, rfp: 32, lk: 12, rk: 21,
  lx: .35, ly: .95, lz: .39, rx: -.37, ry: .94, rz: .28, wz: -.12 };

// Cada entrada termina en el mismo sistema de coordenadas que el apoyo.
// El encadenado de torso, caderas y pies cambia con la dirección del golpe.
const latigazo = { py: -.12, pz: -.08, spit: -9, syaw: -31, srol: 9, hyaw: -65, hrol: 23, hpit: -12,
  jaw: 28, ear: 33, rx: -.58, ry: 1.48, rz: .22, lx: -.02, ly: 1.55, lz: .46 };
const alza = { x3: .13, py: -.02, spit: -14, ppit: 0, hpit: -51, ear: 43, jaw: 39,
  lx: .44, ly: 1.32, rx: -.51, ry: 1.22, le: 45, re: 34, lfp: 31, rfp: 29 };
const ovillo = { py: -.28, ppit: 17, spit: 34, hpit: 43, jaw: 23, shrug: 15,
  lx: .05, ly: 1.11, lz: .48, rx: -.16, ry: 1.05, rz: .47, le: 12, re: 10, lr: 98, rr: 94 };
const cruz = { lx: -.19, ly: 1.46, lz: .39, rx: .17, ry: 1.30, rz: .39, le: 32, re: 29 };

const entradas = {
  gancho: ['costado', [
    [.10, latigazo, 'snap'],
    [.29, { ...latigazo, root: -18, x2: 9, py: -.24, px: -.10, hyaw: -38, syaw: -21, hrol: 28,
      rx: -.65, ry: 1.15, lx: -.33, ly: 1.48, lfy: .11, lfp: 38, wz: -.17 }, 'out']
  ]],
  upper: ['espalda', [
    [.115, alza, 'out'],
    [.30, { ...alza, x3: .24, x1: -17, py: -.08, hpit: -34, jaw: 28, lz: .13, rz: .10,
      lx: .77, rx: -.73, ly: 1.55, ry: 1.43, lfy: .03, rfy: .07, lfz: .31, rfz: -.09, wz: -.13 }, 'out']
  ]],
  cuerpo: ['rodilla', [
    [.12, { ...ovillo, spit: 27, pz: -.13, hpit: 32, ly: 1.32, ry: 1.18, ear: 35 }, 'snap'],
    [.37, { ...ovillo, py: -.36, spit: 42, syaw: -12, hrol: 13, ly: 1, ry: .93, rfy: .07, rfp: 40, wz: -.24 }, 'io']
  ]]
};

// Los poderes tienen sus propios impulsos y pausas antes de que venza el peso.
// En un duelo el poder puede derribar en cualquier golpe de la serie.
const poderes = {
  lobo: ['costado', [
    [.10, { ...latigazo, spit: -17, hpit: -36, jaw: 43, ly: 1.78 }, 'snap'],
    [.32, { ...latigazo, root: -56, x2: 15, x3: .22, syaw: -22, hyaw: -27, ly: 1.9,
      rx: -.78, ry: .97, rz: -.02, rfp: 58, lfp: 39, wx: -.16, wz: -.21 }, 'out']
  ]],
  momia: ['espalda', [
    [.16, { ...cruz, hpit: 28, py: -.12, pyaw: 0, syaw: 0, shrug: 13, jaw: 7 }, 'snap'],
    [.45, { ...cruz, hpit: -24, py: 0, pyaw: 0, syaw: 0, spit: -6, x1: -5, lfx: .11, rfx: -.11,
      lfz: .10, rfz: .04, wz: -.18, x3: .08 }, 'io']
  ]],
  galvano: ['rodilla', [
    [.09, { ...alza, hrol: 22, shrug: 26, ly: 1.89, ry: 1.50, jaw: 12 }, 'snap'],
    [.17, { ...ovillo, hrol: -18, lx: .48, rx: -.46, ry: 1.67, ly: 1.08 }, 'snap'],
    [.26, { ...alza, x3: .06, hrol: 16, shrug: 23, ly: 1.97, ry: 1.88, jaw: 34 }, 'snap'],
    [.36, { ...ovillo, py: -.36, hpit: 18, lx: .62, rx: -.57, wz: -.17 }, 'in']
  ]],
  farol: ['espalda', [
    [.14, { ...alza, x3: 0, py: -.41, pz: -.17, hpit: 21, spit: 23, lfz: .53, rfz: .32, ly: 1.15 }, 'snap'],
    [.33, { ...alza, x1: -27, x3: .15, py: -.39, hpit: -16, spit: 16, rfz: .94, lfz: .62, rfy: .27,
      lfy: .12, root: -26, ly: 1.59, ry: 1.77, lx: .71, rx: -.68, wz: -.37 }, 'out']
  ]],
  vesperia: ['costado', [
    [.145, { ...alza, x3: .22, ly: 1.25, ry: 1.31, syaw: 16 }, 'out'],
    [.43, { ...alza, x3: .48, x2: 29, root: 24, py: -.26, hpit: 24, spit: 16, hyaw: -36,
      lx: .84, ly: 1.75, lz: -.08, rx: -.78, ry: 1.55, rz: -.1, wx: -.14, wz: -.38 }, 'out']
  ]],
  umbra: ['rodilla', [
    [.13, { ...latigazo, hyaw: 37, hrol: -34, srol: -14, lx: .59, ly: 1.97, ry: 1.02 }, 'snap'],
    [.32, { ...latigazo, x3: .16, hpit: 29, hyaw: -25, hrol: 39, srol: 17, syaw: -11,
      lx: .67, ly: 1.15, rx: -.53, ry: 2.10, lw: 51, rw: 46, root: -18, wz: -.29 }, 'io'],
    [.46, { ...ovillo, py: -.24, hrol: 28, lx: .41, rx: -.42, ry: 1.37, ly: .87, wz: -.26 }, 'in']
  ]],
  tizon: ['espalda', [
    [.11, { ...ovillo, py: -.29, pz: -.15, hpit: -22, ly: 1.38, ry: 1.27 }, 'snap'],
    [.32, { ...alza, x1: -25, x3: .38, root: 34, pz: -.10, wz: -.46, lx: .67, rx: -.47,
      lfy: .21, rfz: .58, ry: 1.78, ly: 1.08, spit: -8, syaw: -26 }, 'out']
  ]]
};

// El jab deja tiempo para dos pasos desiguales antes de que falle el
// último apoyo. Desde ahí cada monstruo conserva su desplome completo.
function tambaleo(base, lado) {
  const [t, pose] = base.cae.keys[0], dt = .44 * base.peso ** .35;
  const pasos = [
    [t, { ...pose, pz: -.11, py: -.09, hpit: -31, hyaw: -17 * lado, srol: 5 * lado, spit: -7, jaw: 16 }, 'snap'],
    [t + dt * .38, { py: -.17, spit: -6, hpit: 8, hrol: 11 * lado, wx: -.09 * lado, wz: -.17,
      lfz: .39, rfz: -.27, rfy: .12, rfp: 31, lx: .51, rx: -.39, ly: 1.35, ry: 1.11 }, 'io'],
    [t + dt * .64, { py: -.11, spit: 8, hpit: -7, wx: -.05 * lado, wz: -.31, lfz: .42, lfy: .08,
      lfp: 21, rfz: -.17, lx: .41, rx: -.70, ly: 1.06, ry: 1.47, rz: .12 }, 'out'],
    [t + dt, { py: -.24, spit: 12, hpit: 22, hrol: -14 * lado, srol: -10 * lado, wx: .05 * lado,
      wz: -.39, lfz: .12, rfz: -.10, lx: .53, rx: -.53, ly: 1.12, ry: .96, jaw: 13 }, 'in']
  ];
  for (const [ti, p, e] of base.cae.keys.slice(1)) {
    const z = Math.max(0, 1 - (ti - t) / (base.suelo - t));
    pasos.push([ti + dt, { ...p, wz: (p.wz || 0) - .33 * z }, e]);
  }
  const eventos = base.eventos.map(e => e.t <= t ? e : { ...e, t: e.t + dt });
  return { ...base, eventos, suelo: base.suelo + dt, cae: { ...base.cae, keys: pasos } };
}

// La altura del apoyo depende del ancho del hombro y del volumen del
// lomo. Conservar el rebote y la recuperación originales si ya coinciden.
const apoyos = { // hombro, espalda, gesto inmediatamente después del rebote
  lobo:     [.31, .18, { ear: 44, jaw: 29, hpit: -27, hyaw: 23, shrug: 12 }, 'aulla'],
  momia:    [.29, .10, { hyaw: 4, lw: 41, rw: 39, jaw: 20, hpit: 22 }],
  galvano:  [.36, .20, { shrug: 22, jaw: 15, hrol: -18, hpit: 11 }, 'corto'],
  farol:    [.32, .17, { jaw: 44, hpit: 14, hyaw: -29, lfp: 46, rfp: 58 }, 'aleta'],
  vesperia: [.265, .19, { hyaw: -30, hpit: 8, lw: 33, rw: 27, jaw: 21 }, 'pliega'],
  umbra:    [.29, .14, { hyaw: 22, hrol: 33, hpit: 23, rw: 26 }],
  tizon:    [.35, .16, { syaw: -17, lr: 142, jaw: 28 }, 'busca']
};

function descenso(apoyo, id, base, poder) {
  const [h, lomo] = apoyos[id], prev = base.cae.keys.find(([t]) => t === base.suelo)[1];
  const original = apoyo === ((prev.x1 || 0) < -60 ? 'espalda' : 'rodilla');
  if (apoyo === 'espalda') {
    const piso = original ? prev : { ...espalda, x1: -87, x3: lomo, py: -.09, hpit: -14, hyaw: -21,
      ear: 38, jaw: 25, lx: .69, ly: 1.19, lz: -.08, rx: -.64, ry: 1.04, rz: -.06,
      lfz: -.05, rfz: -.04, wz: -.06 };
    const sentado = { ...piso, x1: -46, x3: .10, py: -.45, spit: 26, hpit: 16,
      lx: .49, rx: -.48, ly: .84, ry: .86, lz: .02, rz: .06, rfz: .32, lfz: .54 };
    return {
      dur: .44, original, piso,
      vuelo: { ...piso, x1: -46, x3: .18, spit: -4, hpit: -24, hyaw: 0, jaw: 37,
        ly: 1.53, ry: 1.38, lz: .35, rz: .33, lfz: .43, rfz: .38, wz: -.08, ...(poder === 'momia' ? cruz : {}) },
      rebote: { ...piso, x1: -81, x3: lomo + .055, hpit: 16, rfz: .52, lfz: .22, rz: .35, lz: .22 },
      gesto: { spit: 12, lx: .43, rx: -.41, lz: .44, rz: .38 },
      sube: [[.36, { ...piso, hpit: 29, spit: 16, lz: .44, rz: .44 }, 'io'], [.74, sentado, 'io']]
    };
  }
  if (apoyo === 'rodilla') {
    const piso = { ...rodilla, py: -.75, wx: 0, wz: -.43, spit: 46, ppit: 14, hpit: 47, hrol: -12, ear: 40,
      lx: .08, ly: .56, lz: .50, rx: -.16, ry: .43, rz: .46, jaw: 16, le: 13, re: 14 };
    return {
      dur: .32, original, piso,
      vuelo: { ...medio, py: -.54, spit: 43, hpit: 38, lfy: .025, lx: .13, ly: .79, lz: .51,
        rx: -.13, ry: .69, rz: .47, wz: -.36, jaw: 22 },
      rebote: { ...piso, spit: 33, hpit: 28, py: -.70, ry: .63, ly: .67, jaw: 13 },
      gesto: { spit: 38, ry: .54, ly: .67 },
      sube: [[.39, { ...piso, hpit: 8, spit: 33, lx: .34, rx: -.33, ly: .57, ry: .61 }, 'io']]
    };
  }
  // Costado derecho. Primero cede la cadera, luego apoya el hombro y
  // el antebrazo libre se cruza sobre el pecho. Reflejar también la subida.
  const piso = { ...espalda, x2: 94, x1: -11, x3: h, root: -55, py: -.14, ppit: 8, pyaw: 11, syaw: 18,
    srol: 1, spit: 9, hpit: 21, hyaw: 24, hrol: -7, ear: 36, jaw: 15, wx: .08, wz: -.28,
    lx: -.03, ly: 1.02, lz: .63, rx: .121 - h, ry: 1.64, rz: .56, le: 12, re: 4,
    lfx: .10, rfx: -.16, lfz: -.01, rfz: -.20, lfp: 33, rfp: 22, rfr: -9, lk: 9, rk: 4 };
  return {
    dur: .48, piso,
    vuelo: { ...piso, x2: 48, x3: .14, root: -36, py: -.39, x1: -12, syaw: 8, hyaw: -14, hpit: 14, hrol: 29,
      lx: .14, ly: 1.55, rx: -.47, ry: .84, rz: .49, rfy: .05, lfy: .21, lfz: .22, wx: -.17 },
    rebote: { ...piso, x2: 90, hrol: -16, hpit: 9, lx: .29, ly: 1.25, lfz: .21, lfy: .14 },
    gesto: { lx: .17, ly: 1.36, lz: .73, lfy: .09, spit: 16, srol: -4 },
    sube: [[.32, { ...piso, x2: 84, root: -48, py: -.28, lx: -.08, ly: 1.31, hpit: 11, lfz: .29 }, 'io'],
      [.78, { ...medio, py: -.54, x2: 28, x3: .23, root: -22, rx: -.53, ry: .27, rz: .31, lx: .06,
        ly: .70, wz: -.23, spit: 35, hpit: 17 }, 'io']]
  };
}

// La reflexión de una caída mantiene la inclinación hacia atrás (x1)
// y cambia el signo del balanceo sobre el eje de avance (x2).
function refleja([t, p, e]) {
  return [t, { ...mirrorObj(p), x1: p.x1 || 0, x2: -(p.x2 || 0) }, e];
}

export function porGolpe(base, impacto, frente) {
  if (!impacto) return base;
  const { tipo, lado, poder } = impacto, id = base.cae.caida;
  const entrada = poderes[poder] || entradas[tipo];
  if (!entrada) return tambaleo(base, lado * frente);
  const [apoyo, arranque] = entrada, d = descenso(apoyo, id, base, poder);
  const giro = lado * frente < 0 && (apoyo === 'costado' || !poder);
  const velocidad = base.peso ** .28, fin = arranque[arranque.length - 1][0];
  const suelo = (fin + d.dur) * velocidad;
  let keys = arranque.map(([t, p, e]) => [t * velocidad, p, e]);
  keys.push([(fin + d.dur * .56) * velocidad, d.vuelo, 'in'], [suelo, d.piso, 'in']);
  const eventos = base.eventos.filter(e => e.t < base.suelo && e.accion !== 'apoyo')
    .map(e => ({ ...e, t: Math.min(e.t, suelo * .65) }));
  eventos.push({ t: suelo, accion: 'lona' });
  let levanta = base.levanta;
  if (d.original) {
    // El golpe al cuerpo mantiene ambas manos en el abdomen hasta el rebote.
    if (apoyo === 'rodilla') keys.push([suelo + .10, d.rebote, 'out']);
    const delta = suelo - base.suelo;
    for (const [t, p, e] of base.cae.keys) if (t > base.suelo) keys.push([t + delta, p, e]);
    for (const e of base.eventos) if (e.t > base.suelo) eventos.push({ ...e, t: e.t + delta });
    // Los remates originales son asimétricos y su subida debe coincidir.
    if (giro) keys = keys.map((k, i) => i < arranque.length ? refleja(k) : k);
  } else {
    const [, , gesto, accion] = apoyos[id];
    const reposo = apoyo === 'rodilla' ? { ...d.piso, spit: 62, ry: .19, rx: -.42, rz: .60, hpit: 54 } : d.piso;
    keys.push([suelo + .14, d.rebote, 'out'], [suelo + .39, reposo, 'in'],
      [suelo + .87, { ...d.piso, ...d.gesto, ...gesto }, id === 'galvano' ? 'snap' : 'io'],
      [suelo + 1.26, reposo, 'in'], [60, reposo, 'lin']);
    if (accion) eventos.push({ t: suelo + .87, accion });
    const sube = [...d.sube, [1.04, medio, 'io'], [1.36, { py: -.16, spit: 12, hpit: 4, ly: 1.18, ry: 1.16 }, 'out']];
    if (giro) keys = keys.map(refleja);
    levanta = { ...levanta, keys: [...(giro ? sube.map(refleja) : sube), [1.60, {}, 'io']] };
  }
  return { ...base, eventos, suelo, cae: { ...base.cae, keys }, levanta };
}
