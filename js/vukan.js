// Victoria de Vukán. El tiempo cero es el corte de cámara al ganador.
// La inhalación comienza mientras el locutor termina de decir su nombre.
import * as THREE from 'three';

export const RESPIRO = 1.59;
export const APOYO = 8.68;
const paso = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const frente = new THREE.Vector3(0, 0, 1), blanco = new THREE.Vector3(), rayo = new THREE.Vector3();
const pupila = new THREE.Quaternion(), giro = new THREE.Quaternion();

function pose(t, py, pz, pecho, cuello, giro, jaw, ear, ancho, alto, fondo, hombros, lado = 0) {
  return [t, {
    py, pz, ppit: 0, pyaw: -4, syaw: 4 + lado, spit: pecho, srol: lado * .36,
    hpit: cuello, hyaw: giro, hrol: lado * .5, jaw, ear, shrug: hombros,
    lx: ancho, ly: alto + .012, lz: fondo + .04, le: 28, lr: 12,
    rx: -ancho, ry: alto - .012, rz: fondo - .035, re: 31, rr: 16,
    lfx: .252, lfz: .136, lfr: 12, rfx: -.255, rfz: -.089, rfr: -18
  }, 'io'];
}

// El pie derecho sostiene el peso. El izquierdo se adelanta con la garra
// mientras la derecha queda junto a la mejilla, lista para el siguiente golpe.
const ataque = {
  px: .064, py: -.265, pz: .185, ppit: 8, pyaw: -24, syaw: -13, spit: 24, srol: -10,
  hpit: 7, hyaw: 0, hrol: -5, jaw: 2, ear: 22, shrug: 12,
  lx: .23, ly: 1.315, lz: 1.12, le: 34, lr: 82, lw: 13,
  rx: -.41, ry: 1.38, rz: .435, re: 30, rr: 79, rw: -4,
  lfx: .292, lfz: .48, lfr: 8, rfx: -.255, rfz: -.089, rfr: -18
};

export const victoriaVukan = {
  hold: 1, still: 1, cuello: -66,
  keys: [
    // Apoya el peso, deja caer los guantes y toma aire.
    pose(.46, -.108, .04,  14,  12, -13, 10, 22, .39, 1.19, .27,  4, 5),
    pose(1.3, -.116, .09,  17,  23, -10,  3, 29, .41,  .99, .27, -2, 3),
    pose(1.7, -.124, .09,  19,  26,  -8,  4, 33, .42,  .98, .26, -3, 2),
    pose(2.40,-.051, .04,   3,  -5,  -6, 10, 24, .48, 1.15, .22, 12),
    // El hocico sube antes del máximo de la voz. La segunda frase abre el pecho.
    pose(2.83,-.016,-.02, -13, -50,  -5, 32, 32, .57, 1.13, .09,  9,-3),
    pose(3.48,-.008,-.04, -18, -60,  -4, 28, 40, .63, 1.14, .02,  6,-4),
    pose(4.43,-.025,-.02, -14, -55,   0, 24, 36, .60, 1.07, .07,  5, 1),
    pose(5.35,-.006,-.05, -20, -65,   3, 31, 40, .66, 1.15, .00,  8, 3),
    pose(6.35,-.015,-.04, -16, -60,   2, 27, 33, .62, 1.10, .04,  5, 1),
    pose(7.10,-.040, .00,  -4, -43,   0, 20, 20, .55, 1.02, .13,  2),
    // Exhala. Los ojos encuentran el objetivo antes de que el torso se asiente.
    pose(7.75,-.105, .12,  19,  11,  -2,  5,  5, .46,  .98, .31,  3, 2),
    pose(8.08,-.116, .12,  16,   5,   0,  1, -5, .43, 1.04, .29,  1),
    [8.35, { ...ataque, px: -.088, py: -.21, pz: .045, pyaw: -11, syaw: 7, spit: 16, hrol: 4,
      lx: .32, ly: 1.19, lz: .36, le: 41, rx: -.34, ry: 1.39, rz: .37,
      lfx: .252, lfz: .136, lfr: 12, lfp: 14, jaw: 6 }, 'io'],
    [8.49, { ...ataque, px: -.055, py: -.24, pz: .095, pyaw: -17, syaw: -2, srol: -2,
      lx: .31, ly: 1.35, lz: .57, rx: -.38, lfy: .075, lfz: .31, lfp: 7, jaw: 9, hrol: 0 }, 'in'],
    [APOYO, { ...ataque, px: .092, py: -.295, pz: .212, spit: 26, syaw: -20, hpit: 10,
      lx: .205, ly: 1.29, lz: 1.19, le: 44, shrug: 14, jaw: 5 }, 'out'],
    [9.04, ataque, 'io']
  ],
  rostro(t, g, I, p, K) {
    // Sin la risa de la celebración común, ni sacadas aleatorias en la mirada final.
    const canta = paso(2.43, 2.88, t) * (1 - paso(7.04, 7.62, t));
    const mira = paso(7.24, 7.76, t), acecha = paso(8.05, 8.62, t);
    g.fill(0);
    g[I.paL] = g[I.paR] = .26 + .74 * canta - .79 * mira;
    g[I.pbL] = g[I.pbR] = .18 + .30 * canta - .28 * mira;
    g[I.ciL] = g[I.ciR] = -.55 + .16 * mira;
    g[I.ceL] = g[I.ceR] = .20;
    g[I.ti] = .26 - .10 * mira;
    g[I.grL] = g[I.grR] = .53 - .44 * canta + .16 * mira;
    g[I.an] = -.46 * canta;
    g[I.le] = .065 * canta;
    g[I.pe] = .2 + .65 * canta + .28 * mira;
    g[I.fr] = .9 * acecha;
    g[I.grL] += .66 * acecha;
    g[I.grR] += .39 * acecha;
    g[I.lu] = .93 + .42 * mira + .43 * acecha;
    p[K.jaw] += canta * (.86 * Math.sin(t * 19) + .48 * Math.sin(t * 31));
    p[K.shrug] += .55 * canta * Math.sin(t * 11);
    const aire = paso(8.15, 8.8, t) * Math.sin((t - 8.4) * 2.45);
    p[K.spit] -= .75 * aire;
    p[K.shrug] += .83 * aire;
    p[K.ly] += .006 * aire;
    p[K.ry] += .008 * aire;
    p[K.lz] += .016 * aire;
    p[K.srol] += .76 * aire;
  }
};

// Orbitamos para leer el perfil del aullido. Al volver al eje, el visor
// desplaza la imagen hacia la zona libre del marcador sin girarle la cara.
export function planoVukan(cam, a, gloria) {
  const t = a.mt, s = a.rig.k, v = cam.asp < 1;
  const gira = paso(1.20, 3.96, t), vuelve = paso(5.02, 7.81, t);
  const fin = paso(6.52, 8.61, t), datos = gloria ? 1 : paso(1.68, 2.87, t);
  const ang = (-.42 - .68 * gira) * (1 - vuelve) * cam.red;
  const h = a.headC(), corto = paso(0, 2.75, t);
  // Abrir el encuadre junto con el paso para que la garra adelantada
  // quepa también sobre el marcador en vertical.
  const listo = paso(7.87, 8.42, t);
  const alto = (1.68 - .42 * corto - .46 * fin + .58 * listo) * (v ? 1.34 : 1);
  const ancho = v ? .63 + .81 * listo : 1.01 + 1.74 * listo;
  const f = 38 - 5 * fin + 14 * listo, dist = s * Math.max(alto, ancho / cam.asp) / (2 * Math.tan(f * Math.PI / 360));
  const P = new THREE.Vector3(h.x + dist * Math.sin(ang), h.y - (.33 - .23 * corto - .092 * fin + .16 * listo) * s, h.z + dist * Math.cos(ang));
  const L = new THREE.Vector3(h.x, h.y - (.34 - .13 * corto - .12 * fin + .11 * listo) * s, h.z);
  const x = v ? 0 : -(gloria ? .205 : .248 - .047 * listo) * datos;
  const y = v ? (gloria ? .02 : .082 + .046 * fin + .055 * listo) * datos : (-.055 + .022 * fin) * datos;
  return { P, L, f, k: 11, x, y, vukan: a };
}

export function miraVukan(a, camara) {
  const k = paso(7.42, 7.90, a.mt);
  if (!k || !a.cara) return;
  const cabeza = a.ch.bones.head;
  // El shader opera en coordenadas de reposo, con el origen en el suelo.
  cabeza.worldToLocal(blanco.copy(camara.position)).add(cabeza.userData.h);
  for (const { u } of a.cara.k.ojos) {
    if (!u) continue;
    const q = u.uOjQ.value;
    rayo.subVectors(blanco, u.uOjC.value).normalize();
    pupila.setFromUnitVectors(frente, rayo);
    giro.set(q.x, q.y, q.z, q.w).slerp(pupila, k);
    q.set(giro.x, giro.y, giro.z, giro.w);
  }
}
