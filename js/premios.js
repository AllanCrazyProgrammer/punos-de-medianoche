// Premios: aspectos y guantes que se ganan, retos de cada pelea, retos propios de cada monstruo y la pelea del día
import * as THREE from 'three';

// brillo de cada pieza original (oscuro, medio, claro): el degradado nuevo se reparte igual y se conservan arrugas, pelo y costuras
const LUMI = { tizon: { munon: [0.0051, 0.0789, 0.3077], ascua: [0.0498, 0.1425, 0.3253], ojoL: [0.2617, 0.2617, 0.4916], ojoR: [0.2617, 0.2617, 0.4916], cinto: [0.0067, 0.0153, 0.0271], hebilla: [0.0834, 0.1679, 0.1679], espuelaL: [0.1021, 0.1679, 0.1679], espuelaR: [0.1021, 0.1679, 0.1679], herraduraL: [0.0941, 0.1679, 0.1679], herraduraR: [0.0941, 0.1679, 0.1679], hombrera: [0.062, 0.0664, 0.141], cuerpo: [0.0063, 0.0237, 0.0556], cabeza: [0.0048, 0.0158, 0.2134], mandibula: [0.0058, 0.0165, 0.2053], chaleco: [0.0073, 0.0129, 0.0359], cuello: [0.0028, 0.0121, 0.0291], calzon: [0.022, 0.1481, 0.1993], botaL: [0.0099, 0.0241, 0.0384], botaR: [0.0099, 0.0241, 0.0384], guanteL: [0.0059, 0.0121, 0.0231], guanteR: [0.0059, 0.0121, 0.0231], faldon: [0.0034, 0.0142, 0.0252], parpados0: [0.0049, 0.0522, 0.0721] }, lobo: { dientesS: [0.129, 0.229, 0.72], dientesI: [0.127, 0.222, 0.72], lengua: [0.0335, 0.0613, 0.131], garrasL: [0.0056, 0.0571, 0.0741], grilleteL: [0.0368, 0.0368, 0.076], garrasR: [0.0056, 0.0571, 0.0741], grilleteR: [0.0368, 0.0368, 0.076], cuerpo: [0.0124, 0.0349, 0.113], ojoL: [0.0021, 0.0061, 0.219], ojoR: [0.0021, 0.0061, 0.219], mandibula: [0.0074, 0.0242, 0.0845], mechonC: [0.0193, 0.0402, 0.0745], mechonK: [0.0185, 0.0388, 0.167], mechonJ: [0.0185, 0.0522, 0.204], cabeza: [0.0031, 0.0317, 0.146], calzon: [0.0083, 0.0265, 0.341], guanteL: [0.0078, 0.0295, 0.0532], guanteR: [0.0078, 0.0295, 0.0532], parpados0: [0.0016, 0.0116, 0.0116] }, momia: { ojoL: [0.0891, 0.0891, 0.806], ojoR: [0.0891, 0.0891, 0.806], dientesS: [0.0271, 0.0844, 0.343], dientesI: [0.0271, 0.0944, 0.343], cuerpo: [0.0406, 0.156, 0.355], mascara: [0.0109, 0.239, 0.481], cabeza: [0.0025, 0.0309, 0.348], collar: [0.0232, 0.261, 0.422], calzon: [0.0297, 0.349, 0.467], guanteL: [0.0683, 0.221, 0.417], guanteR: [0.0683, 0.221, 0.417], parpados0: [0.0038, 0.0299, 0.185] }, galvano: { dientesS: [0.046, 0.119, 0.373], dientesI: [0.046, 0.122, 0.373], ojoR: [0.25, 0.284, 0.552], monoculo: [0.138, 0.265, 0.265], ojoL: [0.0682, 0.0682, 0.679], corona: [0.15, 0.265, 0.265], grapas: [0.0732, 0.0819, 0.0819], bobina: [0.129, 0.265, 0.265], valvulas: [0.0425, 0.129, 0.583], cables: [0.0083, 0.0083, 0.167], brazalL: [0.0704, 0.0808, 0.0819], brazalR: [0.0698, 0.081, 0.0819], polosL: [0.163, 0.265, 0.265], polosR: [0.163, 0.265, 0.265], cabeza: [0.0056, 0.0576, 0.247], calzon: [0.0096, 0.0294, 0.0519], guanteL: [0.0109, 0.028, 0.232], guanteR: [0.0109, 0.028, 0.232], cuerpo: [0.0228, 0.196, 0.294], parpados0: [0.0366, 0.244, 0.244], parpados1: [0.0815, 0.0815, 0.297], lengua: [0.0029, 0.0376, 0.0376] }, farol: { dientesS: [0.131, 0.183, 0.803], dientesI: [0.134, 0.426, 0.803], vara: [0.0311, 0.0996, 0.179], farolillo: [0.599, 0.599, 0.599], filamentos: [0.527, 0.527, 0.527], aletas: [0.0057, 0.0444, 0.211], caparazonL: [0.0617, 0.0893, 0.255], caparazonR: [0.0573, 0.0901, 0.213], puasL: [0.1, 0.103, 0.785], puasR: [0.1, 0.103, 0.785], mandibula: [0.0033, 0.0495, 0.279], cabeza: [0.0023, 0.0095, 0.0388], ojoL: [0.0068, 0.0071, 0.303], ojoR: [0.0068, 0.0071, 0.303], calzon: [0.011, 0.0322, 0.244], cuerpo: [0.0045, 0.0167, 0.143], guanteL: [0.0107, 0.0513, 0.228], guanteR: [0.0107, 0.0513, 0.228], parpados0: [0.0245, 0.0245, 0.085], lengua: [0.0026, 0.0459, 0.0459] }, vesperia: { dientesS: [0.505, 0.573, 0.842], dientesI: [0.505, 0.572, 0.842], gargantilla: [0.358, 0.358, 0.358], rubi: [0.118, 0.118, 0.118], alaL: [0.0034, 0.0075, 0.0206], alaR: [0.0034, 0.0075, 0.0206], garrasL: [0.358, 0.358, 0.358], garrasR: [0.358, 0.358, 0.358], ojoL: [0.0207, 0.094, 0.143], ojoR: [0.0207, 0.094, 0.143], cabeza: [0.0039, 0.26, 0.521], cuerpo: [0.0061, 0.37, 0.558], corpino: [0.013, 0.0241, 0.356], cabello: [0.281, 0.475, 0.791], calzon: [0.0034, 0.0099, 0.356], guanteL: [0.0066, 0.0134, 0.356], guanteR: [0.0066, 0.0134, 0.356], parpados0: [0.004, 0.274, 0.274], lengua: [0.0033, 0.0771, 0.0771] }, umbra: { ojoL: [0.07, 0.07, 0.366], ojoR: [0.07, 0.07, 0.366], chorrera: [0.213, 0.511, 0.795], broche: [0.159, 0.159, 0.159], melena: [0.0044, 0.0255, 0.14], casaca: [0.0075, 0.0118, 0.252], faldon: [0.0078, 0.0119, 0.291], mascara_risa: [0.0036, 0.0884, 0.797], calzon: [0.0061, 0.0183, 0.395], mascara_llanto: [0.0036, 0.0745, 0.797], guanteL: [0.0176, 0.482, 0.73], guanteR: [0.0176, 0.482, 0.73], parpados0: [0.0158, 0.661, 0.661] }};
// receta: [oscuro, medio, claro], m: [metal, aspereza, cuanto], e: color de su luz, w: cuanto brilla el borde, n: estrellas, k: cuanto se repinta
const R = (a, b, c, x = {}) => ({ a, b, c, k: 1, ...x }), ORO = R('#2b1503', '#c9822a', '#fff0bd', { m: [1, .26, 1] }), ACERO = R('#1c232b', '#8b9cab', '#f0f8ff', { m: [1, .30, .8] }), NOCHE = R('#010208', '#060b26', '#22387e', { m: [.12, .44, .8], n: 1 }), TELA_N = R('#04030e', '#140f3a', '#ffd98a', { m: [.2, .5, .6], n: .45 }), PIEL_N = R('#02030c', '#111b58', '#7a94f0', { m: [.10, .42, .8], n: 1 }), LUNA = '#ffe6a0';
// medianoche y oro son la misma idea en todos: el cielo en la piel y la estatua que queda en el ring
const noche = x => ({ todo: NOCHE, ojo: R('#1a1408', '#ffcf6a', '#fff6d8', { e: LUNA }), parpados: NOCHE, dientes: null, lengua: null, ...x }), estatua = x => ({ todo: ORO, ojo: R('#4a3008', '#ffd77a', '#ffffff', { e: '#fff0c0' }), dientes: R('#6b4a1c', '#ffe9b4', '#ffffff', { m: [.8, .2, .8] }), lengua: ORO, ...x }), MARMOL = R('#6d655c', '#e6dfd4', '#ffffff', { m: [0, .22, .8] }), NEGRO_ORO = R('#050404', '#17120e', '#ffcf6a', { m: [.35, .34, .8] });
export const ASPECTOS = {
  lobo: [
    { id: 'invierno', n: 'Invierno', t: 'Pelaje de nieve y ojos de hielo', col: ['#f4f9ff', '#2f7fc4'], p: { cuerpo: R('#2c3642', '#9fb0c2', '#f6fbff'), cabeza: R('#141a22', '#a9bacb', '#ffffff'), mandibula: R('#141a22', '#a9bacb', '#ffffff'), mechon: R('#3c4856', '#c3d1de', '#ffffff'), parpados: R('#141a22', '#a9bacb', '#ffffff'), calzon: R('#081526', '#1f5590', '#e6f4ff'), guante: R('#071a30', '#2a72b8', '#d2ecff'), grillete: ACERO, garras: R('#26313c', '#c8d6e2', '#ffffff'), ojo: R('#03101c', '#3aa8ea', '#e8fbff', { e: '#8fe0ff' }) } },
    { id: 'medianoche', n: 'Medianoche', t: 'El cielo de las doce en la piel', col: ['#0c1440', LUNA], p: noche({ calzon: TELA_N, guante: TELA_N, grillete: ORO, garras: ORO }) },
    { id: 'oro', n: 'Estatua de oro', t: 'Así lo recuerdan en el ring', col: ['#ffe08a', '#c9822a'], p: estatua({ calzon: NEGRO_ORO, guante: MARMOL, grillete: NEGRO_ORO, garras: NEGRO_ORO }) }
  ],
  momia: [
    { id: 'obsidiana', n: 'Obsidiana', t: 'Vendas de vidrio volcánico', col: ['#23262e', '#ffb02a'], p: { cuerpo: R('#050608', '#1d2027', '#8fa0b8', { m: [.25, .30, .7] }), cabeza: R('#050608', '#1a1c22', '#8fa0b8', { m: [.25, .30, .7] }), parpados: R('#050608', '#1a1c22', '#8fa0b8'), calzon: R('#031a1a', '#0d5a56', '#a6fff0'), guante: R('#08070a', '#2a2620', '#ffcf6a', { m: [.6, .30, .6] }), ojo: R('#2a1402', '#ff9a1a', '#fff0c0', { e: '#ffa42a' }) } },
    { id: 'medianoche', n: 'Medianoche', t: 'El cielo de las doce en la piel', col: ['#0c1440', LUNA], p: noche({ mascara: ORO, collar: R('#04030e', '#2a2a7a', '#ffe08a', { m: [.6, .3, .6] }), calzon: TELA_N, guante: TELA_N }) },
    { id: 'oro', n: 'Estatua de oro', t: 'Así lo recuerdan en el ring', col: ['#ffe08a', '#c9822a'], p: estatua({ mascara: MARMOL, collar: NEGRO_ORO, calzon: NEGRO_ORO, guante: MARMOL }) }
  ],
  galvano: [
    { id: 'bronce', n: 'Bronce', t: 'Fundido otra vez, sin costuras de más', col: ['#b8702e', '#5fd0b0'], p: { cuerpo: R('#1c0c04', '#8f4f20', '#ffcb8a', { m: [.92, .40, .85] }), cabeza: R('#1c0c04', '#94531f', '#ffd29a', { m: [.92, .38, .85] }), parpados: R('#1c0c04', '#8f4f20', '#ffcb8a', { m: [.9, .4, .8] }), corona: ACERO, brazal: ACERO, polos: ACERO, bobina: ACERO, monoculo: ACERO, grapas: ACERO, calzon: R('#041410', '#12564a', '#a8f0d8'), guante: R('#06100e', '#1f5c50', '#c0f5e4', { m: [.5, .4, .5] }), ojoL: R('#3a1402', '#ff8a2a', '#fff0c8', { e: '#ff9a3a' }), valvulas: R('#3a1402', '#ff8a2a', '#fff0c8', { e: '#ff8a2a' }) } },
    { id: 'medianoche', n: 'Medianoche', t: 'El cielo de las doce en la piel', col: ['#0c1440', LUNA], p: noche({ corona: ORO, brazal: ORO, polos: ORO, bobina: ORO, monoculo: ORO, grapas: ORO, calzon: TELA_N, guante: TELA_N, valvulas: R('#1a1408', '#ffcf6a', '#fff6d8', { e: LUNA }) }) },
    { id: 'oro', n: 'Estatua de oro', t: 'Así lo recuerdan en el ring', col: ['#ffe08a', '#c9822a'], p: estatua({ corona: MARMOL, brazal: MARMOL, polos: NEGRO_ORO, bobina: NEGRO_ORO, grapas: NEGRO_ORO, calzon: NEGRO_ORO, guante: MARMOL, valvulas: R('#4a3008', '#ffd77a', '#ffffff', { e: '#fff0c0' }) }) }
  ],
  farol: [
    { id: 'coral', n: 'Coral', t: 'Subió del arrecife que nadie ha visto', col: ['#d8452a', '#ffd23a'], lum: [1, .60, .14], p: { cuerpo: R('#24040a', '#e03a18', '#ff9c62'), cabeza: R('#30040a', '#d8341a', '#ff9a5a'), mandibula: R('#30040a', '#e8542a', '#ffc08a'), parpados: R('#30040a', '#d8341a', '#ff9a5a'), aletas: R('#2a0626', '#d0421f', '#ffe08a', { e: '#ff8a3a' }), caparazon: R('#2a0c18', '#b8506a', '#ffe6e0'), puas: R('#2a0c18', '#d88a9a', '#fff4ee'), calzon: R('#0c0618', '#33205e', '#e0ccff'), guante: R('#140618', '#5e2460', '#ffc8ea'), ojo: R('#2a0a02', '#ff9a1a', '#fff6c8', { e: '#ffc83a' }) } },
    { id: 'medianoche', n: 'Medianoche', t: 'El cielo de las doce en la piel', col: ['#0c1440', LUNA], lum: [1, .80, .38], p: noche({ aletas: R('#04030e', '#1c1f66', '#ffe6a0', { e: '#8fa8ff', n: 1 }), caparazon: ORO, puas: ORO, calzon: TELA_N, guante: TELA_N }) },
    { id: 'oro', n: 'Estatua de oro', t: 'Así lo recuerdan en el ring', col: ['#ffe08a', '#c9822a'], lum: [1, .9, .6], p: estatua({ aletas: R('#3a2006', '#d99a3a', '#fff6d0', { e: '#ffd27a', m: [.9, .3, .9] }), caparazon: MARMOL, puas: NEGRO_ORO, calzon: NEGRO_ORO, guante: MARMOL }) }
  ],
  vesperia: [
    { id: 'cisne', n: 'Cisne', t: 'De blanco para su último baile', col: ['#f4eff8', '#15111c'], p: { cabello: R('#020103', '#0d0a14', '#4a3f63'), corpino: R('#8a8296', '#ece6f2', '#d8a83a'), calzon: R('#8a8296', '#ece6f2', '#d8a83a'), guante: R('#8a8296', '#ece6f2', '#d8a83a'), ala: R('#7a7288', '#d8d0e4', '#ffffff', { e: '#e8dcff' }), rubi: R('#0a1a6a', '#3a6aff', '#c8dcff', { e: '#4a7aff' }), ojo: R('#160430', '#9a5aff', '#f0e4ff', { e: '#b88aff' }) } },
    { id: 'medianoche', n: 'Medianoche', t: 'El cielo de las doce en la piel', col: ['#0c1440', LUNA], p: noche({ cuerpo: PIEL_N, cabeza: PIEL_N, parpados: PIEL_N, cabello: R('#050716', '#2a3a9a', '#b8c8ff', { n: .4 }), corpino: TELA_N, calzon: TELA_N, guante: TELA_N, ala: R('#02030a', '#121a5a', '#6a86ff', { e: '#5a78ff', n: 1 }), gargantilla: ORO, garras: ORO, rubi: R('#3a2404', '#ffcf6a', '#fff6d8', { e: LUNA }) }) },
    { id: 'oro', n: 'Estatua de oro', t: 'Así la recuerdan en el ring', col: ['#ffe08a', '#c9822a'], p: estatua({ cabello: MARMOL, corpino: NEGRO_ORO, calzon: NEGRO_ORO, guante: MARMOL, ala: R('#0a0806', '#3a2a14', '#ffcf6a', { e: '#ffb84a', m: [.8, .35, .8] }), rubi: R('#4a3008', '#ffd77a', '#ffffff', { e: '#fff0c0' }) }) }
  ],
  umbra: [
    { id: 'gala', n: 'Función de gala', t: 'Frac blanco y máscara de oro', col: ['#efe9df', '#b01a22'], p: { casaca: R('#d2cbbf', '#f1ebe0', '#d9a031'), faldon: R('#d2cbbf', '#f1ebe0', '#d9a031'), chorrera: R('#3a0410', '#b0122a', '#ff8a8a'), melena: R('#2a0205', '#b01520', '#ff9a5a'), calzon: R('#180306', '#5e0d1a', '#ffd27a'), mascara: R('#1a0e04', '#c98f2a', '#fff0b8', { m: [.95, .26, .9] }), parpados: R('#1a0e04', '#c98f2a', '#fff0b8', { m: [.95, .26, .9] }), guante: R('#020103', '#121016', '#3e3648'), sombra: R('#000', '#000', '#000', { k: 0, e: '#ff4a2a' }), ojo: R('#3a1002', '#ff7a1a', '#ffe8b8', { e: '#ffa03a' }), broche: R('#3a0204', '#ff2a3a', '#ffc0c0', { e: '#ff3a4a' }) } },
    { id: 'medianoche', n: 'Medianoche', t: 'El cielo de las doce en la piel', col: ['#0c1440', LUNA], p: noche({ casaca: NOCHE, faldon: NOCHE, chorrera: R('#1a1408', '#d8b25a', '#fff6d8'), melena: R('#050716', '#2a3a9a', '#b8c8ff', { n: .4 }), mascara: R('#0a0a24', '#c8d4ff', '#ffffff'), parpados: R('#0a0a24', '#c8d4ff', '#ffffff'), sombra: R('#000', '#000', '#000', { k: 0, e: '#6a8aff', n: 1 }), guante: R('#1a1408', '#ffe6a0', '#ffffff', { w: .5, e: LUNA }), broche: R('#3a2404', '#ffcf6a', '#fff6d8', { e: LUNA }) }) },
    { id: 'oro', n: 'Estatua de oro', t: 'Así lo recuerdan en el ring', col: ['#ffe08a', '#c9822a'], p: estatua({ chorrera: MARMOL, melena: NEGRO_ORO, mascara: MARMOL, parpados: MARMOL, sombra: R('#000', '#000', '#000', { k: 0, e: '#ffb03a' }), guante: MARMOL, calzon: NEGRO_ORO, broche: R('#4a3008', '#ffd77a', '#ffffff', { e: '#fff0c0' }) }) }
  ],
  tizon: [
    { id: 'fatuo', n: 'Fuego fatuo', t: 'Calabaza pálida y lumbre de panteón', col: ['#e6eadb', '#3fb4ff'], frio: 1, lum: [.10, .50, 1], p: { cuerpo: R('#0a1014', '#33454f', '#a9c0cc'), cabeza: R('#23261f', '#c9cdb6', '#ffffff'), mandibula: R('#23261f', '#c9cdb6', '#ffffff'), chaleco: R('#02070c', '#0f2c42', '#86bcd8'), cuello: R('#02070c', '#0f2c42', '#86bcd8'), faldon: R('#02070c', '#0f2c42', '#86bcd8'), calzon: R('#141b22', '#56687a', '#d4e2ee'), bota: R('#010304', '#0d151c', '#4c6474'), cinto: R('#010304', '#0d151c', '#4c6474'), guante: R('#050d14', '#1b4866', '#a6ddff'), hebilla: ACERO, espuela: ACERO, herradura: ACERO, hombrera: ACERO, munon: R('#02101c', '#2f8fd8', '#d8f4ff', { e: '#4fb8ff' }), ascua: R('#02101c', '#2f8fd8', '#d8f4ff', { e: '#4fb8ff' }), ojo: R('#03101c', '#3aa8ea', '#e8fbff', { e: '#8fe0ff' }) } },
    { id: 'medianoche', n: 'Medianoche', t: 'El cielo de las doce en la piel', col: ['#0c1440', LUNA], lum: [1, .80, .38], p: noche({ chaleco: TELA_N, cuello: TELA_N, faldon: TELA_N, calzon: R('#0a0c24', '#2c3474', '#ffe6a0'), guante: TELA_N, bota: R('#02020a', '#0b0f2e', '#5a6cc0'), cinto: ORO, hebilla: ORO, espuela: ORO, herradura: ORO, hombrera: ORO, munon: null, ascua: null }) },
    { id: 'oro', n: 'Estatua de oro', t: 'Así lo recuerdan en el ring', col: ['#ffe08a', '#c9822a'], lum: [1, .9, .6], p: estatua({ chaleco: NEGRO_ORO, cuello: NEGRO_ORO, faldon: NEGRO_ORO, calzon: MARMOL, guante: MARMOL, bota: NEGRO_ORO, cinto: NEGRO_ORO, espuela: MARMOL, herradura: NEGRO_ORO, hombrera: MARMOL, munon: null, ascua: null }) }
  ]
};
// guantes: los lleva cualquier monstruo. col: estela y chispas de sus golpes
export const GUANTES = [
  { id: 'sangre', n: 'Sangre', s: 1, col: '#ff3a4a', p: R('#160003', '#a00418', '#ff8a78', { m: [.15, .18, .9], e: '#ff2a3a', w: .10 }) },
  { id: 'hielo', n: 'Hielo', s: 3, col: '#9fe4ff', p: R('#0a2c48', '#6ac4f2', '#ffffff', { m: [.05, .08, .95], e: '#6ad0ff', w: .55 }) },
  { id: 'veneno', n: 'Veneno', s: 6, col: '#9dff4a', p: R('#041208', '#1f8a24', '#eaff8a', { m: [.1, .20, .8], e: '#7aff3a', w: .45 }) },
  { id: 'hueso', n: 'Hueso', s: 10, col: '#fff0d0', p: R('#2c1e12', '#d2bf98', '#fffaf0', { m: [0, .55, .8] }) },
  { id: 'lava', n: 'Lava', s: 15, col: '#ff8a2a', p: R('#040202', '#120706', '#3a1408', { m: [.05, .66, .9], e: '#ff5a10', w: .16, v: 1.5 }) },
  { id: 'oro', n: 'Oro', s: 21, col: '#ffd873', p: ORO },
  { id: 'luna', n: 'Luna llena', v: 5, col: '#dfeaff', p: R('#2a3450', '#b8c8e8', '#ffffff', { m: [.75, .20, .9], e: '#9ec2ff', w: .5, n: .7 }) },
  { id: 'eclipse', n: 'Eclipse', v: 10, col: '#b06aff', p: R('#000000', '#050309', '#2a1648', { m: [.3, .24, .9], e: '#9a4aff', w: 1.3 }) }
];
const C = (u, x) => u.value.set(x);
function pinta(u, r, l, pelo, liso) {
  if (!r) { u.uAsK.value.set(0, 0, 1, 1); u.uAsM.value.set(0, 0, 0, 0); u.uAsS.value = u.uAsW.value = u.uAsV.value = 0; return; }
  const [a, b, c] = l || [0, .2, .8]; let lo = a * (pelo ? .4 : 1), hi = Math.max(c * (pelo ? 1.15 : 1), b * 3.2, lo + .01), g = Math.min(3, Math.max(.3, Math.log(.5) / Math.log(Math.min(.96, Math.max(.04, (b * (pelo ? .8 : 1) - lo) / (hi - lo))))));
  if (liso && c < b * 3) { const X = Math.max((c - b) / .24, (b - a) / .7); lo = b - X; hi = b + X; g = 1; } // tela pareja: se tiñe sin exagerar sus manchas
  C(u.uAsA, r.a); C(u.uAsB, r.b); C(u.uAsC, r.c); u.uAsK.value.set(r.k, lo, hi, g);
  u.uAsM.value.set(...(r.m || [0, 0, 0]), r.e ? 1 : 0); C(u.uAsE, r.e || '#000000'); u.uAsW.value = r.w || 0; u.uAsV.value = r.v || 0; u.uAsS.value = r.n || 0; C(u.uAsN, r.ne || '#dbe6ff');
}
// viste a un monstruo ya cargado: aspecto y guantes; sin nada vuelve a ser el original
export function viste(ch, asp, gua) {
  const A = (ASPECTOS[ch.name] || []).find(x => x.id === asp), G = GUANTES.find(x => x.id === gua), L = LUMI[ch.name] || {}, P = A && A.p; ch.lumC = A && A.lum ? new THREE.Color(...A.lum) : null; ch.frio = A && A.frio ? 1 : 0; ch.asp = A ? A.id : ''; ch.gua = G ? G.id : ''; ch.guaC = G ? G.col : '';
  for (const k in ch.meshes) {
    const u = ch.meshes[k].material.userData.as; if (!u) continue; const b = k.replace('_pelo', ''), fam = b.replace(/^mascara_.*/, 'mascara').replace(/^mechon.*/, 'mechon').replace(/^(parpados|dientes|garras|grillete|caparazon|puas|brazal|polos|guante|ala|bota|espuela|herradura)(\d|[LRSI])$/, '$1'), oj = /^ojo[LR]$/.test(b) ? 'ojo' : null; let r = null;
    if (P) { r = b in P ? P[b] : fam in P ? P[fam] : oj && oj in P ? P[oj] : /^(farolillo|filamentos|vara|lengua)$/.test(b) ? null : P.todo || null; if (b === 'ojoR' && ch.name === 'galvano') r = null; } if (G && fam === 'guante') r = G.p;
    pinta(u, r, fam === 'parpados' ? L.cabeza || L.mascara_risa : L[b], /^(mechon|cabello|melena)/.test(b), /^(calzon|guante)/.test(b));
  }
  if (!ch.lum0) ch.lum0 = ch.cu.uLum.value.clone(); if (ch.lumC) ch.cu.uLum.value.copy(ch.lumC).multiplyScalar(3); else ch.cu.uLum.value.copy(ch.lum0); return ch;
}

// ------------------------------------------------ campanadas: tres por rival y una por cada reto propio, veintiuna por monstruo; con dieciocho ya están los tres aspectos
export const PIDE = [6, 12, 18], TOTAL = 21;
// el reto de cada rival: [texto, condicion, 1 si se puede saber antes de que acabe la pelea]
export const RETO = {
  momia: ['Cúbrete de sus escarabajos', s => s.cubre.enjambre >= 1, 1], galvano: ['Córtale la carga con tres golpes al cuerpo', s => s.corta >= 1, 1], farol: ['Esquiva su mordida y que ninguna te alcance', s => s.esq.mordida >= 1 && !s.toc.mordida, 0],
  vesperia: ['Repite su baile sin que te toque', s => s.baile >= 1, 1], umbra: ['Esquiva dos veces al verdadero cuando se divide', s => s.esq.sombras >= 2, 1], lobo: ['Esquiva dos de sus saltos', s => s.esq.salto >= 2, 1], tizon: ['Regrésale la calabaza con una parada', s => s.regresa >= 1, 1]
};
export const PROPIO = {
  lobo: [['Haz la Cacería tres veces', s => s.rem['Cacería'] >= 3, 1], ['Gana con menos de un cuarto de vida', (s, f) => f.J.hp < f.J.max * .25, 0], ['Gana sin levantar la guardia', s => !s.uG, 0]],
  momia: [['Haz tres paradas', s => s.paradas >= 3, 1], ['Cae, vuelve de la muerte y gana', s => s.rev >= 1, 1], ['Suelta la Plaga tres veces', s => s.rem.Plaga >= 3, 1]],
  galvano: [['Noquea con el Pararrayos', s => s.fin === 'Pararrayos', 0], ['Gana en el primer asalto antes de que el reloj baje de 1:00', (s, f) => f.asalto === 1 && f.reloj > 30, 0], ['Rompe su furia dos veces', s => s.furias >= 2, 1]],
  farol: [['Haz cuatro esquives perfectos', s => s.perfE >= 4, 1], ['Pesca con el Anzuelo tres veces', s => s.rem.Anzuelo >= 3, 1], ['Gana sin quedarte sin aguante', s => !s.cans, 0]],
  vesperia: [['Haz tres contragolpes', s => s.contras >= 3, 1], ['Gana con más de tres cuartos de vida', (s, f) => f.J.hp > f.J.max * .75, 0], ['Encadena quince golpes seguidos', s => s.maxCombo >= 15, 1]],
  umbra: [['Devuelve dos golpes con el Cambio de máscara', s => s.devuelto >= 2, 1], ['Noquea con el Último acto', s => s.fin === 'poder', 0], ['Gana recibiendo tres golpes o menos', s => s.recibidos <= 3, 0]],
  tizon: [['Haz el Boliche tres veces', s => s.rem.Boliche >= 3, 1], ['Gana con cinco anillos encendidos', (s, f) => f.J.hp > f.J.max * 4 / 7, 0], ['Noquea con Los siete aros', s => s.fin === 'Los siete aros', 0]]
};
export const TOQUES = r => ['Gana la pelea', 'Gana sin caer a la lona', RETO[r][0]];
const bits = n => { let k = 0; for (n |= 0; n; n &= n - 1) k++; return k; };
export const cuantas = (p, yo) => { const c = (p.camp || {})[yo] || {}; let n = bits((p.prop || {})[yo]); for (const r in c) n += bits(c[r]); return n; };
export const aspAbierto = (p, yo, id) => { const i = ASPECTOS[yo].findIndex(a => a.id === id); return i < 0 || cuantas(p, yo) >= PIDE[i]; };
export const mejorNoche = p => Math.max(0, ...Object.values(p.noche || {}).map(x => x | 0));
export const guaAbierto = (p, id) => { const g = GUANTES.find(x => x.id === id); return !g || (g.s ? (p.sellos || []).length >= g.s : mejorNoche(p) >= g.v); };
// lo que se gano en una pelea de la cartelera
export function reparte(p, f, gana) {
  const yo = f.idJ, r = f.idR, s = f.stats, c = p.camp[yo] || (p.camp[yo] = {}), antes = cuantas(p, yo), v0 = c[r] | 0, q0 = p.prop[yo] | 0; let v = v0, q = q0;
  if (gana) { v |= 1; if (!f.J.caidas && !s.rev) v |= 2; if (RETO[r][1](s, f)) v |= 4; PROPIO[yo].forEach(([, ok], i) => { if (ok(s, f)) q |= 1 << i; }); c[r] = v; p.prop[yo] = q; }
  const n = cuantas(p, yo), asp = ASPECTOS[yo].filter((a, i) => antes < PIDE[i] && n >= PIDE[i]); return { v0, v, q0, q, antes, n, asp };
}

// ------------------------------------------------ pelea del día: cambia a medianoche y es la misma todo el día
const dos = n => String(n).padStart(2, '0');
export const hoy = (d = new Date()) => d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate());
export const fechaLarga = f => { const [a, m, d] = f.split('-').map(Number); return d + ' de ' + ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][m - 1]; };
const semilla = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; };
export const REGLAS = {
  furia: { n: 'Sin preámbulos', t: 'Llega furioso y se vuelve a enfurecer.', rg: { furia: 1 } },
  apagon: { n: 'Se fue la luz', t: 'Solo se ven sus ojos y el brillo de sus avisos.', rg: { oscuro: .93 } },
  reloj: { n: 'Contra el reloj', t: 'Un solo asalto que empieza en 1:30. Con una caída basta.', rg: { reloj: 45, asaltos: 1, caidasR: 1 } },
  cristal: { n: 'De cristal', t: 'Los dos pegan el doble de fuerte.', rg: { dj: 2, dr: 2 } },
  manos: { n: 'Sin guardia', t: 'Hoy no te puedes cubrir. Todo se esquiva.', rg: { sinG: 1 } },
  prisa: { n: 'Con prisa', t: 'Ataca más rápido y casi no descansa.', rg: { w: .78, esp: .5, hpR: .85 } },
  sed: { n: 'Sed', t: 'Cada golpe le devuelve vida al que lo da.', rg: { sed: 1 } },
  subita: { n: 'Muerte súbita', t: 'El primero que toque la lona pierde.', rg: { caidasR: 1, unaJ: 1, hpR: 1.2 } }
};
// elige entre los rivales que ya conoces; el que toca nunca es el mismo monstruo que llevas
export function delDia(f, conoces) {
  const h = semilla(f), K = Object.keys(REGLAS), L = ['momia', 'galvano', 'farol', 'vesperia', 'umbra', 'tizon', 'lobo'].filter(x => conoces.includes(x)); while (L.length < 2) L.push(['momia', 'galvano'].find(x => !L.includes(x)));
  return { f, r: L[h % L.length], r2: L[(h + 1) % L.length], q: K[(h >>> 8) % K.length], a: (h >>> 16) % 4 };
}
export const rivalDia = (d, yo) => d.r === yo ? d.r2 : d.r;
// noche sin fin: cada rival es mas duro que el anterior
export const reglaNoche = n => ({ hpR: .60 * (1 + .075 * n), w: Math.max(.72, 1.04 - .032 * n), dr: .85 + .06 * n + Math.max(0, n - 12) * .05, esp: Math.max(.5, 1 - .05 * n), caidasR: 1, unaJ: 1, asaltos: 1, furia: n >= 6 ? 1 : 0 });
