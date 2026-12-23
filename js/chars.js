// Fichas de los monstruos: datos, textos, posturas e inteligencia. Diseños y nombres propios.
// Ataques del rival: m movimiento, w aviso (s), d daño, e esquivas validas (L izquierda, R derecha, D agacharse), b cuanto atraviesa la guardia, o apertura si falla, n golpes que permite
const dir = (o = {}) => ({ m: 'rDirecto', w: .78, d: 13, e: 'LR', b: .12, o: 1.15, n: 4, ...o }), gan = (o = {}) => ({ m: 'rGancho', w: .84, d: 16, e: 'D', b: .20, o: 1.30, n: 5, ...o }), cue = (o = {}) => ({ m: 'rCuerpo', w: .74, d: 12, e: 'LR', b: .08, o: 1.05, n: 4, low: 1, ...o }), upp = (o = {}) => ({ m: 'rUpper', w: .86, d: 20, e: 'LR', b: .35, o: 1.45, n: 6, ...o }), maz = (o = {}) => ({ m: 'rMazo', w: 1.0, d: 24, e: 'LR', b: 1, o: 1.65, n: 7, s: 0, ...o }), fin = (o = {}) => ({ m: 'rFinta', w: .5, finta: 1, ...o });
// la calabaza de Tizón: tir la avienta, vue la hace volver por la espalda
export const tir = (o = {}) => ({ m: 'lanza', w: .84, d: 15, e: 'LR', b: .22, o: 1.35, n: 5, s: 0, sp: 'lanza', tipo: 'gancho', sinMano: 1, ...o }), vue = (o = {}) => ({ m: 'atrapa', w: .88, d: 14, e: 'D', b: .30, o: 1.75, n: 7, s: 0, sp: 'regresa', tipo: 'gancho', sinMano: 1, ...o });
const base = { lx: .27, ly: 1.40, lz: .46, rx: -.29, ry: 1.36, rz: .38, le: 30, re: 30 };
export const ORDEN = ['momia', 'galvano', 'farol', 'vesperia', 'umbra', 'tizon'];
export const CHARS = {
  lobo: {
    tope: 0.21, nombre: 'Vukán', titulo: 'El hombre lobo', origen: 'Folclore de los Balcanes', color: '#9ec2ff', mat: 'pelo', alto: 2.08, altoJ: 1.66, voz: 'lobo',
    bio: 'Rompió sus grilletes la noche en que la luna se partió. Desde entonces pelea para no olvidar que alguna vez fue hombre.',
    stats: { Fuerza: 3, Rapidez: 5, Resistencia: 3 }, pw: 1, sp: 1.10, def: 1, hp: 100, st: 1,
    pasivo: ['Sangre de luna', 'Con menos de 35% de vida golpea más rápido y su furia sube antes.'], tecnica: ['Zarpazo creciente', 'Garra ascendente que atraviesa la guardia y marea.'], poder: ['Aullido de la luna rota', 'Oscurece la arena y suelta siete zarpazos seguidos.'],
    pose: { ...base, py: -.20, spit: 20, hpit: 0, lx: .30, rx: -.33, ly: 1.30, ry: 1.24, lr: 30, rr: 30, jaw: 9 }, idle: { bob: .030, sway: .035, f: 1.7 }, poseJ: { py: -.42, spit: 16, jaw: 5 }, idleJ: { bob: .024, sway: .024, f: 1.8 },
    guantes: '#ff6a4a', rival: { hp: 154, dmg: 1, espera: [.55, 1.25], voz: 'Rugido', pat: [[[dir({ s: -1 })], [dir({ s: 1 })], [gan()], [dir({ s: -1, w: .62 }), dir({ s: 1, w: .40 })]], [[gan({ w: .66 })], [dir({ s: -1, w: .56 }), dir({ s: 1, w: .36 }), gan({ w: .50 })], [cue(), upp()], [fin(), gan({ w: .6 })]], [[dir({ s: -1, w: .46 }), dir({ s: 1, w: .32 }), gan({ w: .44 })], [upp({ w: .62 })], [fin(), dir({ w: .42 })]]], esp: 'frenesi' }
  },
  momia: {
    carne: 0.55,
    nombre: 'Neferkal', titulo: 'El faraón seco', origen: 'Tumbas del antiguo Egipto', color: '#ffcf6a', mat: 'lino', alto: 2.10, altoJ: 1.70, voz: 'momia',
    bio: 'Lo vendaron vivo con mil tiras de lino y media máscara de oro. Lleva tres mil años ensayando el mismo gancho.',
    stats: { Fuerza: 3, Rapidez: 2, Resistencia: 5 }, pw: 1.05, sp: .90, def: .92, hp: 118, st: 1,
    pasivo: ['Dos veces muerto', 'La primera vez que cae se levanta solo, sin conteo.'], tecnica: ['Látigo de lino', 'Atrapa al rival a distancia y lo deja sin guardia.'], poder: ['Tormenta de mil vendas', 'Arena y escarabajos: daño continuo y rival más lento.'],
    pose: { ...base, py: -.05, spit: 4, ppit: 2, hrol: 7, hpit: 6, lx: .24, ly: 1.26, lz: .60, rx: -.26, ry: 1.18, rz: .54, le: 26, re: 26, lr: 40, rr: 40, jaw: 12 }, idle: { bob: .010, sway: .050, f: .9 }, poseJ: { py: -.30, spit: 18, hpit: 4 }, idleJ: { bob: .012, sway: .030, f: 1.1 },
    guantes: '#ffcf6a', rival: { hp: 116, dmg: .85, espera: [1.05, 1.9], pat: [[[dir({ s: -1, w: 1.0 })], [dir({ s: 1, w: 1.0 })], [gan({ w: 1.1 })]], [[dir({ s: -1, w: .88 }), dir({ s: 1, w: .56 })], [gan({ w: .94 })], [cue({ w: .9 })], [maz({ w: 1.15 })]], [[dir({ s: -1, w: .76 }), gan({ w: .62 })], [maz({ w: 1.0 })], [cue({ w: .76 }), upp({ w: .72 })], [gan({ w: .8 })]]], esp: 'vendas' }
  },
  galvano: {
    carne: 0.85,
    nombre: 'Galvano', titulo: 'El coloso remendado', origen: 'Ciencia prohibida del siglo XIX', color: '#7cc8ff', mat: 'cobre', alto: 2.36, altoJ: 1.76, voz: 'galvano',
    bio: 'Nueve hombres, una bobina y una tormenta. No recuerda ningún nombre, pero sí cómo se cierra un puño.',
    stats: { Fuerza: 5, Rapidez: 1, Resistencia: 5 }, pw: 1.32, sp: .82, def: .86, hp: 126, st: .92,
    pasivo: ['Piel remendada', 'Recibe 14% menos daño y sus ganchos nunca se interrumpen.'], tecnica: ['Martillo de cobre', 'Golpe doble desde arriba que rompe cualquier guardia.'], poder: ['Sobrecarga', 'Cuatro rayos y una parálisis larga para castigar.'],
    pose: { ...base, py: -.10, spit: 12, lx: .38, ly: 1.16, lz: .40, rx: -.40, ry: 1.10, rz: .34, le: 40, re: 40, lr: 40, rr: 40, hpit: 2, lfx: .28, rfx: -.32 }, idle: { bob: .016, sway: .030, f: .8 }, poseJ: { py: -.34, spit: 18, lx: .20, rx: -.22 }, idleJ: { bob: .014, sway: .020, f: 1.0 },
    guantes: '#8fd0ff', rival: { hp: 152, dmg: .95, espera: [.95, 1.75], pat: [[[dir({ s: 1, w: .98 })], [maz({ w: 1.15 })], [cue({ w: .95 })]], [[maz({ w: 1.0 })], [dir({ s: -1, w: .82 }), dir({ s: 1, w: .56 })], [gan({ w: .88 })], [cue({ w: .8 }), maz({ w: .9 })]], [[maz({ w: .88 }), maz({ w: .74 })], [gan({ w: .74 }), dir({ w: .52 })], [upp({ w: .82 })], [fin(), maz({ w: .8 })]]], esp: 'descarga' }
  },
  farol: {
    carne: 0.9,
    tope: 0.18, nombre: 'Farol', titulo: 'El abisal', origen: 'Leyendas de la fosa marina', color: '#4de8dc', mat: 'agua', alto: 2.12, altoJ: 1.70, voz: 'farol',
    bio: 'En lo hondo no hay reglas, solo una luz que promete algo. Quien la mira de más ya perdió.',
    stats: { Fuerza: 3, Rapidez: 4, Resistencia: 4 }, pw: 1.05, sp: 1.02, def: .96, hp: 108, st: 1.15,
    pasivo: ['Piel de abismo', 'Cada esquive le devuelve mucho aguante.'], tecnica: ['Dentellada', 'Mordida que roba vida y furia.'], poder: ['Luz del abismo', 'Apaga la arena: el rival queda hipnotizado mirando el farol.'],
    pose: { ...base, py: -.26, spit: 26, hpit: -4, lx: .32, ly: 1.16, lz: .44, rx: -.34, ry: 1.10, rz: .38, le: 40, re: 40, jaw: 14, lfx: .28, rfx: -.30 }, idle: { bob: .026, sway: .075, f: 1.2 }, poseJ: { py: -.46, spit: 20 }, idleJ: { bob: .020, sway: .034, f: 1.4 },
    guantes: '#6af0e0', rival: { hp: 152, dmg: 1.05, espera: [.75, 1.5], pat: [[[dir({ s: -1, w: .84 })], [fin(), dir({ w: .62 })], [cue({ w: .8 })], [gan({ w: .86 })]], [[fin(), gan({ w: .64 })], [fin(), fin(), dir({ w: .5 })], [upp({ w: .8 })], [cue({ w: .66 }), gan({ w: .58 })]], [[fin(), upp({ w: .58 })], [dir({ s: -1, w: .56 }), dir({ s: 1, w: .38 }), cue({ w: .44 })], [gan({ w: .6 }), gan({ w: .5 })]]], esp: 'apagon' }
  },
  vesperia: { claro: .34,
    nombre: 'Vesperia', titulo: 'La condesa murciélago', origen: 'Cuentos de vampiros de Europa del Este', color: '#ff5a72', mat: 'sangre', alto: 2.02, altoJ: 1.68, voz: 'vesperia',
    bio: 'Baila desde antes de que hubiera relojes. En su capilla los asaltos se cuentan en compases.',
    stats: { Fuerza: 2, Rapidez: 5, Resistencia: 2 }, pw: .94, sp: 1.16, def: 1.06, hp: 92, st: 1.08,
    pasivo: ['Sed', 'Recupera vida con cada contragolpe y un poco con cada golpe.'], tecnica: ['Vuelo de murciélagos', 'Se deshace en murciélagos y reaparece golpeando de revés.'], poder: ['Vals de sangre', 'Ocho cortes con las alas abiertas que le devuelven la vida.'],
    pose: { ...base, pyaw: -26, py: -.06, spit: 4, lx: .30, ly: 1.12, lz: .44, rx: -.16, ry: 1.46, rz: .34, le: 34, re: 12, hyaw: 4, hpit: 3 }, idle: { bob: .022, sway: .040, f: 1.9 }, poseJ: { py: -.30, spit: 15 }, idleJ: { bob: .022, sway: .026, f: 2.0 },
    guantes: '#ff5a72', rival: { hp: 158, dmg: .95, espera: [.55, 1.15], pat: [[[dir({ s: -1, w: .70 })], [gan({ w: .74 })], [dir({ s: -1, w: .62 }), dir({ s: 1, w: .42 })], [{ ...dir({ w: .72 }), sp: 'bruma' }]], [[{ ...gan({ w: .66 }), sp: 'bruma' }], [dir({ s: -1, w: .52 }), gan({ w: .46 })], [upp({ w: .68 })], [fin(), dir({ w: .44 })]], [[{ ...dir({ w: .52 }), sp: 'bruma' }, { ...dir({ w: .46 }), sp: 'bruma' }], [dir({ s: -1, w: .42 }), dir({ s: 1, w: .32 }), upp({ w: .5 })], [gan({ w: .5 }), gan({ w: .42 })]]], esp: 'vals' }
  },
  umbra: { claro: .55,
    carne: 0.22,
    tope: 0.24, nombre: 'Maestro Umbra', titulo: 'La sombra sin rostro', origen: 'El teatro que ardió', color: '#b98aff', mat: 'sombra', alto: 2.24, altoJ: 1.76, voz: 'umbra',
    bio: 'Dirigió una orquesta hasta que se quemó la última butaca. Quedaron sus guantes, dos máscaras y las ganas de otro aplauso.',
    stats: { Fuerza: 4, Rapidez: 4, Resistencia: 3 }, pw: 1.12, sp: 1.08, def: 1, hp: 98, st: 1,
    pasivo: ['Entre bastidores', 'Tras un esquive perfecto su siguiente golpe pega doble.'], tecnica: ['Cambio de máscara', 'Durante un instante devuelve el golpe que reciba.'], poder: ['Último acto', 'La oscuridad golpea desde todos lados y cae el telón.'],
    pose: { ...base, py: .02, spit: 0, lx: .34, ly: 1.20, lz: .44, rx: -.36, ry: 1.62, rz: .34, le: 40, re: 50, hpit: 6, hrol: -5, lfx: .12, rfx: -.12, lfz: .08, rfz: -.06, lfp: 20, rfp: 20 }, idle: { bob: .034, sway: .040, f: .85 }, poseJ: { py: -.32, spit: 18 }, idleJ: { bob: .030, sway: .026, f: 1.0 },
    guantes: '#c79aff', rival: { hp: 186, dmg: 1.1, espera: [.55, 1.15], pat: [[[dir({ s: -1, w: .66, mask: 1 })], [gan({ w: .70, mask: 1 })], [cue({ w: .62, mask: 1 })], [dir({ s: 1, w: .60, mask: 1 }), dir({ s: -1, w: .42 })]], [[upp({ w: .66, mask: 1 })], [fin(), gan({ w: .5, mask: 1 })], [{ ...dir({ w: .56, mask: 1 }), sp: 'bruma' }], [dir({ s: -1, w: .5, mask: 1 }), gan({ w: .44 })]], [[{ ...dir({ w: .46 }), sp: 'bruma' }, { ...gan({ w: .46 }) }], [maz({ w: .74, mask: 1 })], [dir({ s: -1, w: .42 }), dir({ s: 1, w: .32 }), gan({ w: .42 })], [upp({ w: .5, mask: 1 }), cue({ w: .44 })]]], esp: 'telon' }
  },
  // la cabeza la trae en el brazo izquierdo: sus golpes de izquierda (s -1) son con la calabaza y los de derecha (s 1) con la herradura
  tizon: { claro: .62,
    carne: .4, tope: .20, nombre: 'Tizón', titulo: 'El jinete sin cabeza', origen: 'Leyendas del puente viejo', color: '#ff8a2a', mat: 'brasa', alto: 2.12, altoJ: 1.72, voz: 'tizon',
    bio: 'Perdió la cabeza en una apuesta y se hizo otra con lo que había en la huerta. Desde entonces la trae bajo el brazo y no hay quien la calle.',
    stats: { Fuerza: 5, Rapidez: 3, Resistencia: 4 }, pw: 1.09, sp: 1.0, def: .97, hp: 106, st: 1,
    pasivo: ['Rescoldo', 'Cada vez que se le apaga un anillo gana furia y su siguiente golpe pega más.'], tecnica: ['Cabeza al vuelo', 'Avienta la calabaza: pega de ida y también de regreso.'], poder: ['La última cabalgata', 'Su caballo cruza el ring en llamas y arrolla al rival.'],
    pose: { ...base, py: -.07, spit: 5, pyaw: -16, lx: .185, ly: 1.29, lz: .39, le: 10, lr: 165, rx: -.27, ry: 1.40, rz: .36, re: 26, rr: 50, hpit: 0, hyaw: 0, hrol: 5 }, idle: { bob: .016, sway: .034, f: 1.1 }, poseJ: { py: -.31, spit: 15, lx: .37, ly: 1.06, lz: .20, le: 34, lr: 150, rx: -.25, ry: 1.36, rz: .36 }, idleJ: { bob: .018, sway: .024, f: 1.3 },
    guantes: '#ff9a4a', rival: { hp: 200, dmg: 1.16, espera: [.55, 1.10], pat: [[[dir({ s: 1, w: .72 })], [gan({ s: -1, w: .80 })], [cue({ s: -1, w: .72 })], [tir()]], [[tir(), vue()], [dir({ s: 1, w: .56 }), gan({ s: -1, w: .54 })], [upp({ s: 1, w: .66 })], [fin({ s: -1 }), tir({ w: .70 })]], [[tir({ w: .74 }), vue({ w: .74 })], [maz({ w: .80 })], [dir({ s: 1, w: .46 }), cue({ s: -1, w: .42 }), gan({ s: 1, w: .42 })], [fin({ s: -1 }), upp({ s: -1, w: .54 })]]], esp: 'suelta' }
  }
};
// escalera de rivales segun el personaje elegido: el lobo ocupa el lugar del que juega
export function escalera(id) { return ORDEN.map(x => x === id ? 'lobo' : x); }
export const CONSEJOS = [
  'Mira los hombros: el puño que se va hacia atrás es el que viene.', 'Los ganchos barren de lado a lado. Agáchate.', 'Si esquivas en el último instante, el rival queda mareado más tiempo.', 'Levantar la guardia justo antes del impacto es una parada: no duele y abre al rival.',
  'Golpea arriba y luego abajo: la guardia del rival solo cubre un lado.', 'Los anillos de Tizón solo se apagan con golpes fuertes: gancho, upper o contragolpe.', 'Si te cubres justo cuando llega la calabaza de Tizón, se la regresas en la cara.', 'Golpear sin pausa casi no llena la furia. Espera el brillo y contragolpea.', 'La furia sube con esquives al límite, paradas y contragolpes.', 'Con el rival abierto o mareado, tus golpes en orden sueltan un combo.', 'Un contragolpe cuenta como el primer golpe de un combo.', 'Cuando el rival se enfurece aguanta más. Esquiva o cubre sus ataques nuevos y le irás apagando las llamas.', 'Si el rival brilla en verde, no esquives: cúbrete con la guardia.', 'Sin aguante tus golpes salen lentos. Esquivar también lo recupera.', 'El mazo de dos manos rompe la guardia. Muévete a un lado.', 'Tres marcas de furia encienden el poder; con una sola ya tienes la técnica.'
];
