// La pelvis inicia el paso, el hombro saca la cabeza de la línea del golpe
// y el pie de apoyo impulsa la vuelta. Las ventanas de control son comunes.
import { mirrorObj } from './rig.js';

export function defensas(def, both) {
  function paso(id, salida, extremo, regreso, alas = 0) {
    const keys = [[.083, salida, 'snap'], [.18, extremo, 'out'], [.315, regreso, 'io'], [.44, {}, 'io']];
    if (id !== 'tizon') return both(id + '_esquiva', { keys, alas });
    // Tizón conserva la calabaza en la mano izquierda también al salir a la derecha.
    for (const s of [1, -1]) {
      const manos = [[.23, 1.17, .30], [.26, 1.01, .21], [.22, 1.19, .29]];
      const poses = keys.map(([t, p, e], i) => {
        if (!manos[i]) return [t, {}, e];
        const [x, y, z] = manos[i], giro = s < 0 ? mirrorObj(p) : p;
        return [t, { ...giro, lx: x + s * p.px + (s > 0 ? .13 : 0), ly: y, lz: z, lr: 159, le: 20,
          cgi: -s * (i === 1 ? 30 : 14), rx: -.32 + s * p.px, ry: y + .24, rz: .34, re: 47 }, e];
      });
      def('tizon_esquiva' + (s > 0 ? 'I' : 'D'), { keys: poses, side: -s });
    }
  }
  function baja(id, recoge, fondo, sube, alas = 0) {
    def(id + '_agacha', { alas, keys: [
      [.092, recoge, 'snap'], [.215, fondo, 'out'], [.355, sube, 'io'], [.50, {}, 'io']
    ] });
  }

  // Vukán se agazapa sobre la pierna de fuera y deja la garra libre.
  paso('lobo',
    { px: .24, py: -.37, prol: -5, srol: -17, spit: 25, syaw: 12, hyaw: -13, ear: 30, lx: .59, ly: 1.14, rx: .27, ry: 1.41, lfx: .49, lfy: .055 },
    { px: .37, py: -.45, prol: -7, srol: -14, spit: 32, pz: -.11, syaw: 20, hyaw: -19, hpit: -12, ear: 38, jaw: 22, lx: .76, ly: .83, lz: .19, rx: .33, ry: 1.27, lfx: .58, rfx: -.09, rfp: 27 },
    { px: .29, py: -.29, srol: -15, spit: 23, hyaw: -17, ear: 14, lx: .66, ly: 1.18, rx: .17, ry: 1.37, lfx: .51, rfp: 17 });
  baja('lobo',
    { py: -.56, spit: 41, hpit: -12, lx: .45, ly: .84, rx: -.27, ry: .98, ear: 35, lfx: .32 },
    { py: -.70, pz: -.07, spit: 51, ppit: 18, hpit: -20, jaw: 25, ear: 43, lx: .54, ly: .38, lz: .63, rx: -.45, ry: .56, rz: .49, lfx: .35, rfx: -.34, rfp: 30 },
    { py: -.59, spit: 38, syaw: -12, hpit: -16, lx: .39, ly: .74, rx: -.28, ry: .89, lfx: .31, rfp: 18 });

  // Neferkal gira de perfil. Las muñecas y las vendas continúan el arco.
  paso('momia',
    { px: .22, py: -.16, srol: -20, syaw: 31, pyaw: 5, hrol: -18, hyaw: -11, lx: .57, ly: 1.43, rx: .18, ry: 1.17, lfx: .40 },
    { px: .29, py: -.18, pz: -.16, prol: -5, srol: -25, syaw: 42, pyaw: 13, hrol: -21, hyaw: -24, lx: .70, ly: 1.63, lz: -.13, lw: -28, rx: .49, ry: 1.44, rz: .52, rw: 30, lfx: .44, rfp: 29 },
    { px: .24, py: -.21, srol: -18, syaw: 29, pyaw: 8, hrol: 12, hyaw: -15, lx: .56, ly: 1.60, rx: .34, ry: 1.28, lfx: .39, rfp: 12 });
  baja('momia',
    { py: -.51, pz: -.12, spit: 24, syaw: 23, hrol: 18, lx: -.03, ly: 1.20, rx: .06, ry: 1.02, lfx: .30 },
    { py: -.66, pz: -.16, spit: 36, syaw: -12, hrol: -13, hpit: 20, lx: -.17, ly: 1.00, lz: .43, rx: .20, ry: .77, rz: .43, lw: 34, rw: -24, lfx: .30, rfx: -.33 },
    { py: -.56, spit: 26, syaw: -24, hrol: -21, lx: -.06, ly: 1.08, rx: .11, ry: .85, rfx: -.33 });

  // Galvano mueve el bloque entero. Los pies se asientan antes que los brazos.
  paso('galvano',
    { px: .29, py: -.29, srol: -11, prol: -4, syaw: -6, shrug: 9, lx: .55, ly: 1.15, rx: .04, ry: 1.47, lfx: .52, lfy: .035 },
    { px: .44, py: -.40, pz: -.15, srol: -7, prol: -7, spit: 13, hrol: -11, hyaw: -15, shrug: 13, lx: .80, ly: 1.10, rx: .18, ry: 1.47, lfx: .61, rfx: .02, rfp: 12 },
    { px: .39, py: -.31, srol: -10, spit: 11, shrug: 5, lx: .78, ly: 1.25, rx: .12, ry: 1.45, lfx: .59, rfx: .015 });
  baja('galvano',
    { py: -.54, spit: 26, pz: -.14, shrug: 11, lx: .35, ly: 1.12, rx: -.35, ry: 1.12, lfx: .4, rfx: -.4 },
    { py: -.68, spit: 30, ppit: 13, pz: -.16, shrug: 16, hpit: 18, lx: .29, ly: 1.02, rx: -.29, ry: 1.02, le: 55, re: 55, lfx: .46, rfx: -.46 },
    { py: -.56, spit: 28, pz: -.12, shrug: 9, lx: .38, ly: 1.03, rx: -.38, ry: 1.03, lfx: .42, rfx: -.42 });

  // Farol se zambulle. El señuelo sigue con retraso la curva de la cabeza.
  paso('farol',
    { px: .23, py: -.46, srol: -19, spit: 27, hyaw: -16, hrol: -19, jaw: 31, lx: .59, ly: .92, rx: .18, ry: 1.06, lfx: .45 },
    { px: .42, py: -.55, prol: -5, srol: -17, spit: 39, syaw: -10, hrol: -30, hpit: -17, jaw: 41, lx: .81, ly: .70, lz: -.05, rx: .11, ry: .79, rz: .18, lfx: .58, rfx: -.05, rfp: 32 },
    { px: .31, py: -.29, srol: -12, syaw: 17, hpit: -10, jaw: 16, lx: .66, ly: .95, rx: .18, ry: 1.18, lfx: .49, rfp: 12 });
  baja('farol',
    { py: -.62, pz: -.09, spit: 44, hpit: 18, lx: .50, ly: .80, rx: -.50, ry: .80, jaw: 32 },
    { py: -.73, pz: -.09, spit: 58, ppit: 16, hpit: -7, jaw: 10, lx: .58, ly: .48, lz: -.23, rx: -.58, ry: .48, rz: -.23, le: 61, re: 61, rfp: 29, lfp: 19 },
    { py: -.61, spit: 36, hpit: -15, jaw: 28, lx: .42, ly: .84, rx: -.42, ry: .84, lfp: 10 });

  // Vesperia se eleva con un aleteo corto y cae sobre la punta del pie.
  paso('vesperia',
    { px: .21, py: -.22, prol: -6, srol: -18, syaw: 21, hrol: -8, lx: .56, ly: 1.17, rx: .24, ry: 1.56, lfx: .41, lfy: .10 },
    { px: .34, py: -.09, x3: .10, srol: -16, syaw: 32, hrol: -12, hyaw: -25, pz: -.16, lx: .78, ly: 1.41, lz: -.23, rx: .34, ry: 1.64, rz: .31, lfx: .53, rfx: .06, lfp: 33, rfp: 37 },
    { px: .29, py: -.22, srol: -14, syaw: 18, hrol: 7, hyaw: -20, lx: .65, ly: 1.18, rx: .19, ry: 1.55, lfx: .49, rfx: -.04, rfp: 25 }, .76);
  baja('vesperia',
    { py: -.52, spit: 32, syaw: -32, hpit: 5, lx: .04, ly: 1.28, rx: -.13, ry: 1.08, rfp: 31 },
    { py: -.65, spit: 38, pyaw: -38, syaw: -28, hrol: -19, lx: -.22, ly: 1.14, lz: .22, rx: -.32, ry: .74, rz: .21, lfx: .23, rfz: -.50, rfp: 46 },
    { py: -.52, spit: 32, syaw: -20, hrol: -15, lx: .09, ly: 1.12, rx: -.21, ry: .97, rfp: 27 }, .42);

  // Umbra pivota y deja un guante en la línea de los ojos, como una capa.
  paso('umbra',
    { px: .16, py: -.10, srol: -19, syaw: 29, pyaw: 17, hrol: -22, lx: .44, ly: 1.68, rx: .25, ry: 1.56, lfx: .24 },
    { px: .24, py: -.12, srol: -26, syaw: 34, pyaw: 33, hrol: -31, hyaw: -24, pz: -.13, lx: .66, ly: .98, lz: -.32, rx: .45, ry: 1.67, rz: .34, lw: 41, rw: 31, lfx: .27, rfp: 22 },
    { px: .20, py: -.11, prol: -4, srol: -16, syaw: 21, pyaw: 18, hrol: -12, hyaw: -12, lx: .76, ly: 1.17, rx: .27, ry: 1.67, lfx: .25, rfp: 19 });
  baja('umbra',
    { py: -.42, spit: 46, hpit: 22, lx: .41, ly: .95, rx: -.09, ry: 1.18, lfz: .36 },
    { py: -.58, spit: 62, syaw: 18, hpit: 39, lx: .50, ly: .82, lz: -.30, rx: .04, ry: .93, rz: .55, rw: 30, lfz: .41, rfz: -.47, rfp: 29 },
    { py: -.48, spit: 42, syaw: 13, hpit: 8, lx: .47, ly: 1.15, rx: -.12, ry: 1.12, lfz: .35, rfp: 17 });

  paso('tizon',
    { px: .25, py: -.29, srol: -15, prol: -4, syaw: -14, lfx: .48, lfy: .08 },
    { px: .43, py: -.41, srol: -14, syaw: -22, spit: 22, pz: -.17, lfx: .62, rfx: -.08, rfp: 32 },
    { px: .32, py: -.30, srol: -12, syaw: -10, lfx: .52, rfp: 19 });
  baja('tizon',
    { py: -.53, pz: -.14, spit: 28, lx: .32, ly: .78, lz: .33, lr: 167, rx: -.04, ry: 1.26, lfx: .36, rfx: -.36 },
    { py: -.67, pz: -.18, spit: 39, syaw: 14, lx: .32, ly: .47, lz: .48, lr: 164, cgi: 28, rx: .23, ry: 1.05, rz: .50, lfx: .40, rfx: -.40 },
    { py: -.55, pz: -.08, spit: 30, lx: .28, ly: .75, lz: .39, lr: 154, cgi: -12, rx: .05, ry: 1.24, lfx: .36, rfx: -.36 });
}
