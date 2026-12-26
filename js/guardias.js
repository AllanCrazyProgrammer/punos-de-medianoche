// Guardias propias de cada monstruo. Los guantes se colocan respecto a la cara (alta) o a la panza (baja), no a una altura fija:
// asi tapan de verdad aunque el monstruo este agachado, erguido o moviendose.
// L y R: centro de cada guante [x izquierda propia, y arriba, z al frente]. cL y cR: hacia donde apunta el codo. r: giro del guante. t: lo que cambia el torso.
// paso: cuanto se mueve y cada cuantos segundos cambia de pie
// cada zona tiene reposo (alta, baja) y cubierto (altaT, bajaT), que es cuando ya viene el golpe
const esp = a => [-a[0], a[1], a[2]];
const G = (L, cL, r, t = {}, o = {}) => ({ L, R: o.R || esp(L), cL, cR: o.cR || esp(cL), rL: r, rR: o.r2 === undefined ? r : o.r2, t });
export const GUARDIAS = {
  // agachado, garras a los lados del hocico
  lobo: { cara: .20, pu: .147, paso: [.050, .7, 1.6],
    alta: G([.165, -.05, .0], [.35, -1, .10], -40, { spit: 2, pyaw: 6, syaw: 5, hpit: 4, shrug: 8 }), altaT: G([.098, .005, .115], [.18, -1, .10], -40, { spit: 6, hpit: 10, shrug: 8, py: -.05 }),
    baja: G([.120, .07, .150], [1, -.55, -.15], -50, { spit: 7, pyaw: 7, syaw: 5, hpit: -5, py: -.05 }), bajaT: G([.095, .05, .135], [1, -.7, -.10], -50, { spit: 8, hpit: -5, py: -.05, shrug: 4 }) },
  // cruza los brazos como faraon
  momia: { cara: .14, pu: .137, paso: [.024, 1.5, 3.0],
    alta: G([-.095, -.095, .24], [.55, -1, .15], -30, { pyaw: 10, syaw: 5, hpit: 4, shrug: 4 }, { R: [.095, -.07, .045] }), altaT: G([-.092, -.02, .21], [.40, -1, .15], -30, { spit: 7, hpit: 8, shrug: 10, py: -.04 }, { R: [.092, .02, .040] }),
    baja: G([-.085, .045, .248], [1, -.35, -.15], -30, { spit: 6, pyaw: 10, syaw: 5, hpit: -3, py: -.03 }, { R: [.085, .09, .060] }), bajaT: G([-.090, .04, .236], [1, -.45, -.10], -30, { spit: 10, hpit: -4, py: -.05, shrug: 4 }, { R: [.090, .09, .050] }) },
  // un muro: antebrazos juntos y parados
  galvano: { cara: .14, pu: .152, paso: [.030, 1.5, 3.0],
    alta: G([.135, -.095, .150], [.20, -1, .18], -45, { pyaw: 10, syaw: 6, hpit: 3, shrug: 6 }), altaT: G([.104, -.005, .145], [.08, -1, .18], -45, { spit: 5, hpit: 8, shrug: 12, py: -.04 }),
    baja: G([-.020, .13, .165], [1, .05, .05], -40, { spit: 5, pyaw: 10, syaw: 6, hpit: -3, py: -.04 }, { R: [.030, -.05, .175], cR: [-1, -.35, .05] }), bajaT: G([-.020, .13, .150], [1, -.05, .05], -40, { spit: 8, hpit: -4, py: -.05, shrug: 6 }, { R: [.030, -.05, .160], cR: [-1, -.45, .05] }) },
  // pinzas abiertas a los lados de la mandibula, codos anchos
  farol: { cara: .17, pu: .144, paso: [.055, .8, 1.9],
    alta: G([.205, -.02, .0], [1, -.75, .10], -40, { pyaw: 9, syaw: 6, hpit: 3, shrug: 6 }), altaT: G([.102, .005, .125], [.50, -1, .10], -40, { spit: 4, hpit: 8, shrug: 10, py: -.05 }),
    baja: G([.115, .10, .165], [1, .05, -.05], -50, { spit: 5, pyaw: 9, syaw: 6, hpit: -4, py: -.04 }), bajaT: G([.098, .08, .145], [1, -.15, -.05], -50, { spit: 7, hpit: -5, py: -.05, shrug: 4 }) },
  // el antebrazo cruza como una capa y el otro guante cuida la mejilla
  vesperia: { cara: .13, pu: .125, paso: [.060, .6, 1.4],
    alta: G([-.052, -.105, .184], [1, -.25, .15], -40, { pyaw: 6, syaw: 4, hpit: 3, shrug: 4 }, { R: [-.155, -.012, .028], cR: [-.25, -1, .15] }), altaT: G([-.042, -.03, .20], [1, -.20, .15], -40, { spit: 8, hpit: 8, shrug: 8, py: -.05, syaw: 6 }, { R: [-.152, .055, .043], cR: [-.25, -1, .15] }),
    baja: G([-.044, .012, .21], [1, -.30, .05], -40, { spit: 5, pyaw: 6, syaw: 6, hpit: -2, py: -.03 }, { R: [-.135, .188, .122], cR: [-.6, -1, .10] }), bajaT: G([-.032, -.01, .186], [1, -.40, .05], -40, { spit: 9, hpit: -4, py: -.05, shrug: 4 }, { R: [-.122, .174, .124], cR: [-.8, -.8, .10] }) },
  // sube los guantes como quien cierra un telon; abajo los junta como mayordomo
  umbra: { cara: .13, pu: .118, paso: [.042, 1.0, 2.3],
    alta: G([.105, -.065, .135], [.12, -1, .20], -45, { spit: 3, pyaw: 5, syaw: 3, hpit: 2, shrug: 4 }), altaT: G([.078, .015, .130], [.0, -1, .20], -45, { spit: 7, hpit: 8, shrug: 10, py: -.05 }),
    baja: G([.055, .12, .180], [1, -.20, -.05], -40, { spit: 6, pyaw: 5, syaw: 3, hpit: -2, py: -.03 }, { R: [-.055, .01, .150], cR: [-1, -.35, -.05] }), bajaT: G([.065, .11, .160], [1, -.30, -.05], -40, { spit: 11, hpit: -4, py: -.05, shrug: 4 }, { R: [-.065, .01, .145], cR: [-1, -.45, -.05] }) },
  // abraza la calabaza y la tapa con la herradura; abajo la sube al hombro y cierra la panza con el otro puño. Se miden desde el pecho
  tizon: { cara: .20, pecho: [-.02, .10], pu: .135, paso: [.044, .9, 2.1], mia: G([.185, -.02, .20], [.60, -1, -.30], 160, { spit: 8, hpit: 6, shrug: 10, py: -.07 }, { R: [-.115, .20, .24], cR: [-.75, -1, .20], r2: 40 }),
    alta: G([.165, -.075, .280], [.45, -1, -.30], 165, { pyaw: -4, syaw: -4, hpit: 3, shrug: 4 }, { R: [-.030, .175, .270], cR: [-.65, -1, .10], r2: 40 }), altaT: G([.125, -.070, .220], [.35, -1, -.35], 165, { spit: 6, pyaw: -10, syaw: -10, hpit: 8, shrug: 8, py: -.05 }, { R: [.135, .115, .340], cR: [-.35, -1, .15], r2: 40 }),
    baja: G([.215, .030, .190], [.70, -1, -.25], 150, { spit: 5, pyaw: 4, syaw: 4, hpit: -3, py: -.03 }, { R: [-.030, -.200, .270], cR: [-1, -.50, .0], r2: 20 }), bajaT: G([.215, .050, .150], [.75, -1, -.25], 150, { spit: 11, hpit: -4, py: -.05, shrug: 4 }, { R: [.010, -.215, .255], cR: [-1, -.55, .0], r2: 20 }) },
  // con la cabeza puesta le quedan libres los dos puños
  tizonF: { cara: .20, pecho: [.18, .16], pu: .135, paso: [.052, .7, 1.6],
    alta: G([.155, -.02, .16], [.45, -1, .12], -40, { spit: 3, pyaw: 8, syaw: 5, hpit: 3, shrug: 6 }), altaT: G([.100, .07, .20], [.20, -1, .12], -40, { spit: 6, hpit: 8, shrug: 10, py: -.05 }),
    baja: G([.120, -.28, .18], [1, -.50, -.10], -50, { spit: 6, pyaw: 8, syaw: 5, hpit: -4, py: -.04 }), bajaT: G([.098, -.29, .17], [1, -.65, -.05], -50, { spit: 8, hpit: -5, py: -.05, shrug: 4 }) }
};
// la tuya se ve desde atras: guantes altos a los lados de la cabeza, para que se note que te cubres y donde te pegan
export const MIA = G([.195, .060, .050], [.75, -1, .20], -40, { spit: 8, hpit: 10, shrug: 10, py: -.07 });
// sin guardia: los brazos pesan y cuelgan. abierta: fallo o esta aturdido, brazos separados y cara descubierta
export const LIBRES = {
  floja: { abs: { lx: .33, ly: .98, lz: .24, rx: -.33, ry: .94, rz: .20, le: 24, re: 24, lr: 20, rr: 20 }, t: { spit: 9, hpit: 9, shrug: -6, jaw: 9, py: -.03 } },
  abierta: { abs: { lx: .40, ly: 1.12, lz: .32, rx: -.42, ry: 1.04, rz: .20, le: 44, re: 40, lr: 20, rr: 20 }, t: { spit: 4, hpit: -4, srol: 3, jaw: 10, py: -.03, shrug: -2 } }
};
