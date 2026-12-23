// Gestos: cuánto se mueve cada parte de la cara. Sin lado vale para los dos; L y R son su izquierda y su derecha
// ci ce cejas (+ arriba, - abajo), fr fruncir, pa pb párpados (1 cerrado, - muy abierto), ti inclinar (+ enojo, - pena), so sonrisa, mu mueca hacia abajo,
// an boca ancha (+) o en o (-), gr gruñido, li labio de abajo, me mejillas, ja quijada (1 abierta, - apretada), jx quijada de lado, ld cara barrida por el golpe,
// gx gy mirada, le lengua, or orejas (+ atrás), al aletas, pe crin erizada, lu brillo de los ojos
export const GESTOS = {
  calma: { pa: .08, ja: -.75 },
  foco: { ci: -.45, ce: .05, fr: .5, pa: .16, pb: .16, ti: .5, ja: -.7 },
  coraje: { ci: -1, ce: .1, fr: 1, pa: .12, pb: .34, ti: 1, gr: .85, mu: .25, an: .35, ja: .18, li: .45, or: .8, al: 1, pe: 1, lu: 1.5 },
  amenaza: { ci: -1, ce: .25, fr: 1, pa: .05, pb: .30, ti: 1.1, gr: 1, an: .5, ja: .42, li: .7, or: .6, al: .9, pe: .9, lu: 1.7 },
  grito: { ci: -.8, ce: .25, fr: .8, pa: .16, pb: .42, ti: .8, gr: 1, an: .15, ja: 1, li: .7, me: .4, or: 1, al: 1, pe: 1, lu: 1.8, le: .12 },
  esfuerzo: { ci: -1, ce: -.2, fr: 1, pa: .34, pb: .55, ti: .7, gr: .9, an: .8, li: .9, ja: .10, me: .5, or: .7, lu: 1.3 },
  aprieta: { ci: -.9, ce: -.4, fr: .9, pa: .58, pb: .6, ti: .5, an: .7, mu: .4, li: .5, ja: -.6, me: .4, or: .9, al: -.5 },
  // golpes: L y R dicen de que lado llego (su izquierda, su derecha)
  dolorL: { paL: 1.02, paR: .75, pbL: .9, pbR: .5, ciL: -.5, ciR: .7, ceL: -.9, ceR: .3, fr: 1, ti: -.4, grL: .9, grR: .3, meL: 1, meR: .2, muL: .2, muR: .9, an: .5, ja: .50, jx: -1, ld: -1, li: .5, or: 1, al: -1, pe: -.6, lu: .5, le: .3 },
  dolorC: { pa: 1.02, pb: .8, ci: .3, ce: -.8, fr: 1, ti: -.5, gr: .8, me: .9, mu: .6, an: .7, ja: .40, li: .7, or: 1, al: -1, lu: .5, le: .2 },
  dolorA: { pa: .9, pb: .5, ci: .9, ce: .2, fr: .4, ti: -.9, gr: .4, mu: .7, an: -.3, ja: .85, li: .3, or: 1, al: -.8, gy: 1, lu: .4, le: .5 },
  dolorB: { pa: -.7, pb: -.2, ci: 1, ce: .6, ti: -.5, mu: .3, an: -1, ja: .80, or: .6, al: .5, gy: -.3, lu: 1.3, le: .85 },
  sorpresa: { pa: -.8, pb: -.3, ci: .9, ce: 1, ti: -.2, an: -.7, ja: .55, or: -.4, al: 1, pe: .7, lu: 1.4 },
  miedo: { pa: -.5, pb: .1, ci: 1, ce: .1, fr: .5, ti: -1, mu: .9, an: .5, ja: .30, li: .5, or: 1, al: -.9, pe: -.8, lu: .8 },
  burla: { soL: 1, soR: .25, meL: .7, meR: .2, ciL: .7, ceL: 1, ciR: -.6, ceR: -.3, paL: .10, paR: .50, pbR: .4, grL: .35, ja: -.35, lu: 1.2 },
  risa: { so: 1, me: 1, pa: .42, pb: .72, ci: .2, ce: .6, ti: .1, gr: .25, ja: .62, li: .35, or: -.3, al: .8, pe: .3, lu: 1.4 },
  cansancio: { ci: .7, ce: -.4, pa: .58, pb: .1, ti: -.7, mu: .5, ja: .50, li: .3, or: .7, al: -.8, pe: -.9, lu: .65, le: .5 },
  mareo: { ciL: .9, ciR: -.2, ceL: .4, ceR: -.4, paL: .20, paR: .52, ti: -.5, muL: .2, muR: .6, ja: .55, or: .5, al: -.6, pe: -.6, le: .9 },
  ko: { pa: .90, pb: .1, ci: .6, ce: -.2, ti: -.4, mu: .3, ja: .62, jx: .5, or: .8, al: -1, pe: -1, gy: 1, lu: .12, le: 1 },
  triunfo: { so: .8, me: .8, ce: .6, ci: -.2, pa: .30, pb: .5, gr: .5, ja: .85, li: .5, or: -.2, al: 1, pe: .8, lu: 1.7 },
  muerde: { ci: -1, fr: 1, pa: .40, pb: .55, ti: .8, gr: 1, an: .4, ja: -1, li: .3, me: .7, or: .9, al: .6, lu: 1.6 },
  piedra: { pa: .14, pb: .06, ja: -.3, gx: 0, gy: 0, lu: .02 },
  triste: { ci: 1, ce: -.6, pa: .5, pb: .1, ti: -1, mu: 1, ja: -.3, gy: -.8, or: .9, al: -1, pe: -1, lu: .5 },
  jadeo: { ci: .5, pa: .3, ja: .55, le: .7, mu: .2 }
};
// lo que cada quien hace a su modo; se suma o reemplaza lo de arriba
export const PROPIOS = {
  lobo: { // enseña el colmillo, echa las orejas atrás y jadea con la lengua de fuera
    burla: { grL: 1, soL: .8, le: .30, or: -.5 }, risa: { le: .50, or: -.6, ja: .70 }, cansancio: { le: .95, ja: .62, pa: .42 }, coraje: { ja: .30, or: 1.1 }, amenaza: { ja: .46, or: 1.1 }, sorpresa: { or: -.9 }, triunfo: { le: .35 }, jadeo: { le: 1 }
  },
  momia: { // la quijada se le zafa
    burla: { soL: 1.1, soR: 0, paR: .74, paL: .22, jx: .7, ja: -.1, ciL: .5 }, risa: { ja: .80, pa: .50, pb: .62 }, dolorL: { jx: -1.7, ja: .85 }, dolorC: { ja: .75, jx: .6 }, cansancio: { ja: .72, jx: .35, pa: .50, lu: .55 }, mareo: { ja: .80 }, ko: { ja: .95, jx: .9 }, coraje: { lu: 2 }, amenaza: { lu: 2.2 }
  },
  galvano: { // piensa despacio, sonríe chueco y se le apaga el foco
    burla: { so: .8, soR: .5, ce: .5, ciR: .1, paR: .35, ja: .10, li: .5 }, risa: { ja: .74, li: .6 }, sorpresa: { lu: 2 }, dolorL: { lu: .3 }, dolorC: { lu: .3 }, dolorA: { lu: .15 }, mareo: { lu: .5 }, ko: { lu: .04 }, coraje: { lu: 1.7 }, amenaza: { lu: 2, ja: .5 }
  },
  farol: { // abre y pliega las aletas, y entrecierra los ojos cuando se burla
    burla: { so: .9, soR: .6, pa: .52, paR: .60, pb: .25, al: .5, ja: -.2 }, risa: { pa: .40, pb: .45, al: 1, ja: .75 }, calma: { al: -.2 }, dolorL: { ja: .7 }, amenaza: { ja: .65, pa: -.2 }, coraje: { ja: .35, pa: -.1 }, cansancio: { le: .7, pa: .60 }
  },
  vesperia: { // ceja levantada, sonrisa de lado y colmillos
    burla: { soL: 1, soR: .3, ceL: 1.2, ciL: .8, paL: .30, paR: .46, grL: .5, ja: -.2 }, risa: { pa: .48, ce: .8, ja: .66 }, coraje: { ja: .42, gr: 1.1, li: .5, pb: .4 }, amenaza: { ja: .60, gr: 1.1 }, cansancio: { le: .1, pa: .62, ja: .40 }, dolorB: { le: .25 }, mareo: { le: .35 }, ko: { le: .3, ja: .4 }, dolorL: { le: 0 }, dolorA: { le: .1 }, foco: { ceL: .25 }, jadeo: { le: .1 }
  },
  umbra: { // la porcelana se dobla: carcajada de muñeco y llanto exagerado
    burla: { so: .7, soR: .3, ce: .7, ciR: -.4, pa: .30, pb: .4, ja: .12 }, risa: { ja: .85, so: 1.1, pa: .35, pb: .60, ce: .9 }, triunfo: { ja: 1, so: 1.1 }, cansancio: { mu: .8, ci: 1, le: 0 }, dolorL: { ja: .7 }, miedo: { ja: .5 }, triste: { ja: .25, ci: 1.2 }
  },
  tizon: { // la calabaza se burla de todo, pela los picos y se le salen las brasas
    calma: { so: .25, ja: .0 }, foco: { ci: -.5, fr: .4, ja: .02, lu: 1.05 }, burla: { soL: 1, soR: .6, ceL: 1.1, ciL: .6, ciR: -.5, paR: .40, ja: .34, lu: 1.4 }, risa: { so: 1.2, me: .9, pa: .30, pb: .45, ja: .80, lu: 1.8 }, coraje: { ci: -1.2, fr: 1.1, ja: .26, so: -.1, lu: 2 }, amenaza: { ci: -1.2, ja: .55, lu: 2.1 }, grito: { ja: 1.05, lu: 2.4 }, esfuerzo: { ja: .30, lu: 1.6 }, aprieta: { ja: 0, lu: 1.3 },
    dolorL: { ja: .62, lu: .6 }, dolorC: { ja: .50, lu: .6 }, dolorA: { ja: .95, lu: .5 }, dolorB: { ja: .80 }, sorpresa: { ja: .70, lu: 1.6 }, mareo: { ja: .60, lu: .8 }, ko: { ja: .50, pa: .80, lu: .10 }, triunfo: { ja: 1, so: 1.2, lu: 2.2 }, cansancio: { ja: .55, lu: .55 }, muerde: { ja: 0, lu: 1.9 }
  }
};
