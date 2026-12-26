"""Golpes al aire, reacciones, cuenta, nocauts y recuperación de todo el elenco."""
from juega import Juego, TODOS, avance

# Sin alterar el reloj de la simulación ni los efectos de las colisiones.
INICIO = """
() => {
  juego.api.pipe.render = () => {};
  window.sonidos = [];
  for (const n of ['fall','locutor','recibe','esquiva','count']) {
    const ejecuta = A.S[n];
    A.S[n] = function(...args) {
      sonidos.push([n, ...args]);
      return ejecuta.apply(this, args);
    };
  }
  window.veces = n => sonidos.filter(s => s[0] === n);
  window.pasa = (d, fps=60) => {
    for (let i = 0; i < Math.round(d * fps); i++) juego.avanza(1/fps);
  };
  window.hasta = (test, d, fps=60) => {
    for (let i = 0; i < d * fps; i++) {
      if (test()) return;
      juego.avanza(1/fps);
    }
    const f = juego.f;
    throw Error([f.idJ, f.idR, f.fase, f.J.estado, f.R.estado, test.toString()].join(' '));
  };
  window.exige = (ok, msg) => {
    if (!ok) throw Error([juego.f.idJ, juego.f.idR, juego.f.fase, msg].join(' '));
  };
  window.pulsa = k => { juego.f.input(k); juego.f.input(k, false); };
  A.unlock(); A.volume(0,0);
  return A.efectos();
}
"""

ASALTOS = """
gana => {
  const f = juego.f, pausa = f.ui.descanso;
  sonidos.length = 0;
  try {
    f.ui.descanso = (n, sigue) => sigue();
    f.practica = null;
    f.reloj = f.rg.reloj = .23;
    f.fase = 'intro';
    f.intro(false);
    if (gana) f.J.dano = 5;
    else f.R.dano = 5;
    hasta(() => f.fase === 'fin', 10);
    pasa(.5);
    const claves = veces('locutor').map(v => v[1]);
    const orden = [[f.idJ,'versus',f.idR], 1,'pelea', 2,'pelea', 'ultimo','pelea',
      ['decision', gana ? f.idJ : f.idR, 'gana']];
    exige(JSON.stringify(claves) === JSON.stringify(orden), 'anuncios ' + JSON.stringify(claves));
  } finally {
    f.ui.descanso = pausa;
  }
}
"""

REACCIONES = """
() => {
  const f = juego.f, T = juego.api.THREE;
  // Un punto por delante del cráneo mide el giro además del desplazamiento.
  // Así se comprueba el resultado en el mundo incluso al invertir las esquinas.
  for (const a of [f.aJ, f.aR]) {
    const cara = () => a.world('head').add(new T.Vector3(0,.02,.225)
      .applyQuaternion(a.ch.bones.head.getWorldQuaternion(new T.Quaternion())));
    const cuello = () => a.world('neck').y;
    for (const s of [-1,1]) for (const t of ['gancho','cuerpo','upper']) {
      pasa(.9, 120);
      const x = cara().x, y = cuello();
      f.reacciona(a, t, s);
      a.absorbe(t, s, 1);
      pasa(.13, 120);
      const delta = t === 'gancho' ? (x - cara().x) * s : (cuello()-y) * (t === 'upper' ? 1 : -1);
      exige(delta > .045, [a.personaje, t, s, 'desplazamiento', delta].join(' '));
    }
  }
}
"""

ESQUIVAS = """
() => {
  const f = juego.f, { J, R, aJ, aR, stats } = f;
  for (const fps of [30, 60, 120]) for (const [k, n, s] of [
    ['izq', 'esquivaI', -1], ['der', 'esquivaD', 1], ['abajo', 'agacha', 0]]) {
    f.setJ('libre'); f.setR('espera'); R.espera = 30; R.cola = [];
    f.poseGuardia(); pasa(.8, fps);
    const hp = J.hp, anteriores = stats.esquives, h = aJ.headC(), cuello = aJ.world('neck');
    f.lanza({m:s ? 'rDirecto' : 'rGancho', w:.81, d:16, b:.16, e:s ? 'LR' : 'D', o:1.2, n:4, s:1});
    hasta(() => R.estado === 'golpea', 1.6, fps);
    sonidos.length = 0;
    pulsa(k);
    exige(aJ.move === M[f.idJ + '_' + n], n + ' sin pose');
    hasta(() => stats.esquives > anteriores || J.hp < hp, .55, fps);
    exige(stats.esquives === anteriores+1 && J.hp === hp, n + ' recibió daño a ' + fps);
    exige(veces('recibe').length === 0 && veces('esquiva').length === 1, 'contacto en el aire');
    exige(veces('esquiva')[0][1] === f.idJ, 'paso ajeno');
    hasta(() => aJ.mt >= .17, .6, fps);
    const dx = aJ.headC().x - h.x, dy = cuello.y - aJ.world('neck').y;
    exige((s ? dx*s : dy) > .16, [fps, n, dx, dy].join(' '));
    pasa(.85, fps);
    exige(J.estado === 'libre', 'no vuelve a la guardia');
  }
  // Los dos bloqueos se hacen en el ring. El rival ya decidió el paso
  // cuando empieza el tercer ataque y vuelve a ser vulnerable al regresar.
  f.practica = null;
  for (let i = 0; i < 2; i++) {
    f.setR('espera'); f.setJ('libre'); R.espera = 35; R.cola = [];
    R.guardia = 'alta'; f.poseGuardia(); pasa(.5); sonidos.length = 0;
    for (let j = 0; j < 2; j++) {
      R.guardia = 'alta'; J.st = 100; pulsa('jab');
      hasta(() => veces('recibe').length > j, .65);
      if (!j) { R.espera = 35; hasta(() => J.estado === 'libre', .9); }
    }
    exige(veces('recibe').every(s => s[2] === 'bloqueo'), 'falló la guardia ' + JSON.stringify(sonidos));
    hasta(() => R.inv > 0, .35);
    const paso = veces('esquiva');
    exige(paso.length === 1 && paso[0][1] === f.idR && !!R.hueco, 'paso del rival');
    exige(i === 0 ? aR.move !== M[f.idR+'_agacha'] : aR.move === M[f.idR+'_agacha'], 'paso repetido');
    const vida = R.hp, fallos = stats.fallos;
    pulsa('jab');
    hasta(() => stats.fallos > fallos || R.hp < vida, .6);
    exige(R.hp === vida && veces('recibe').length === 2, 'el golpe siguió al rival ' + [i, R.inv, J.t]);
    R.espera = 30;
    pasa(6.2, 30);
    exige(!R.inv && !(R.sinG > 0), 'esquiva infinita');
  }
  return stats.esquives;
}
"""

LONA = """
([rol, levantarse, fps, ataque]) => {
  const f = juego.f, { J, R, aJ, aR } = f, local = rol === 'J', a = local ? aJ : aR, id = a.personaje;
  const espera = (test, t) => hasta(test, t, fps);
  f.practica = null; f.ui.manos(0); R.espera = 40; R.sinG = 60; f.poseGuardia();
  pasa(.55, fps); sonidos.length = 0;
  if (local) {
    J.hp = 1;
    if (!levantarse) J.rev = 0;
    if (ataque === 'vendas') f.lanza({m:'vendas', w:.95, d:6, e:'LR', b:.5, o:1.6, n:7, sp:'vendas', s:-1});
    else f.lanza({m:'rGancho', w:.68, d:30, b:.16, e:'D', o:1, n:3, s:1});
  } else {
    R.hp = 1; J.furia = 3; pulsa(ataque);
  }
  espera(() => f.fase === 'cuenta' + rol, ataque === 'poder' ? 10 : 2.2);
  if (!local) R.subeEn = levantarse ? 4 : 99;
  exige(a.move.caida === id, 'caída genérica');
  const contactos = veces('recibe').length;
  exige(contactos >= 1 && veces('recibe').every(e => e[1] === id), 'impacto ajeno');
  const { suelo } = f.caida.perfil;
  espera(() => veces('fall').length > 0, 3);
  exige(a.mt >= suelo && a.mt - suelo < 2/fps, 'sonido fuera del cuadro de caída');
  exige(veces('fall')[0][1] === id && veces('locutor')[0][1] === 'caida', 'aviso de caída');
  exige(f.arena.ropes.every(r => r.userData.cuerda.impulso > 0), 'sin impulso en cuerdas');
  pasa(.21, fps);
  const dePie = local ? aR : aJ;
  exige(dePie.move?.derribo === dePie.personaje && dePie.move.hold, 'falta la pose de derribo');
  exige(f.arena.sombraLona.geometry.instanceCount > 0, 'sin sombra de apoyo');
  exige(f.arena.ropes.some(r => {
    const d = r.userData.cuerda, pos = r.geometry.attributes.position;
    return pos.getY(0) === d.base[1] && pos.getY(80) !== d.base[241];
  }), 'cuerdas inmóviles o postes desplazados');
  const dano = local ? f.hJ : f.hR;
  if (id === 'momia') exige(dano.cin.length && dano.cin.every(c => !c.r.oculta), 'vendas sujetas');
  if (id === 'umbra') exige(dano.o[0] > .8 && dano.o[1] > .6, 'máscara sin grietas');
  if (id === 'farol') exige(a.ch.cu.uLum.value.g < .16, 'el farol no se apagó');
  const enPlano = p => {
    p.project(f.cam.c);
    return Math.abs(p.x) < .96 && Math.abs(p.y) < .78 && p.z < 1;
  };
  if (!local || !levantarse) {
    espera(() => f.cn === 1, 2);
    exige([a, dePie].every(autor => enPlano(autor.headC()) && enPlano(autor.world('pelvis'))),
          'encuadre de la cuenta');
  }
  if (levantarse) {
    if (local && id !== 'momia') {
      espera(() => f.ct > .65, .8);
      for (let i = 0; i < f.mashNeed; i++) { pulsa('jab'); pasa(.07, fps); }
    }
    const cabeza = dePie.ch.bones.head, mirada = new juego.api.THREE.Quaternion();
    espera(() => {
      if (f.fase === (local ? 'sube' : 'subeR')) return true;
      cabeza.getWorldQuaternion(mirada);
      return false;
    }, 6);
    if (!local) {
      const giro = mirada.angleTo(cabeza.getWorldQuaternion(new juego.api.THREE.Quaternion()));
      exige(giro < .08, 'salto de cabeza al volver a la guardia');
    }
    exige(a.move.levanta === id, 'falta el movimiento de recuperación');
    exige(!dePie.move?.derribo, 'mantuvo la pose al levantarse el rival');
    if (!local) exige(document.querySelector('#cuenta').textContent === '4', 'número al levantarse');
    espera(() => {
      if (!f.caida) return true;
      const p = a.headC().project(f.cam.c);
      exige(Math.abs(p.x) < .97 && Math.abs(p.y) < .97 && p.z < 1, 'sale del plano al incorporarse');
      return false;
    }, 3);
    pasa(.22, fps);
    exige(f[rol].hp > 0 && !f.arena.sombraLona.visible, 'no se reincorpora');
    exige(!a.jin || a.rig.cal.v < .05, 'calabaza suelta');
    if (id === 'farol') exige(a.ch.cu.uLum.value.g > .30, 'el farol no volvió a encenderse');
  } else {
    espera(() => f.cn === 6, 6);
    exige(dePie.move?.derribo === dePie.personaje, 'perdió la pose a media cuenta');
    if (dePie.personaje === 'vesperia') exige(dePie.wings > .4, 'plegó las alas antes de tiempo');
    espera(() => f.fase === 'fin', 13);
    exige(f.por === 'nocaut' && f.gana === !local, 'resultado');
    exige(document.querySelector('#cuenta').textContent === '10', 'no se ve el diez');
    pasa(.82, fps);
    exige(!dePie.move?.derribo, 'la pose de derribo interfiere con la victoria');
    exige(!document.querySelector('#cuenta').textContent, 'no se retiró la cuenta');
    const nombres = veces('locutor').map(e => e[1]);
    exige(veces('count').map(e => e[1]).join() === '1,2,3,4,5,6,7,8,9,10', 'cuenta');
    exige(nombres.at(-1).join() === ['nocaut', local ? f.idR : f.idJ, 'gana'].join(), 'veredicto');
    exige(f.arena.ropes.every(r => {
      const base = r.userData.cuerda.base;
      return r.geometry.attributes.position.array.every((v,i) => v === base[i]);
    }), 'las cuerdas no volvieron a reposo');
  }
  exige(veces('fall').length === 1, 'contacto duplicado');
  exige(veces('recibe').length === contactos+1, 'otro impacto durante la cuenta');
  exige(a.ch.skel.bones.every(b => b.matrixWorld.elements.every(Number.isFinite)), 'esqueleto inválido');
}
"""


def prueba():
    j = Juego(960, 540, ls=avance(aj={'cal': 'baja', 'mus': 0, 'son': 0, 'loc': 0}))
    try:
        j.trae(A='audio', M='moves.M')
        j.js(INICIO)
        total = 0
        for i, yo in enumerate(TODOS):
            rival = TODOS[(i+1) % len(TODOS)]
            j.js(f"juego.api.prog().elegido='{yo}'")
            j.pelea(rival, "{practica:'libre'}")
            j.g.evaluate(ASALTOS, i % 2 == 0)
            j.pelea(rival, "{practica:'libre'}")
            j.js(REACCIONES)
            total += j.js(ESQUIVAS)
            for rol in ['J', 'R']:
                for sube in [True, False]:
                    j.pelea(rival, "{practica:'libre'}")
                    j.g.evaluate(LONA, [rol, sube, 30 if sube else 60, 'upper'])
            if rival == 'momia':
                j.pelea(rival, "{practica:'libre'}")
                j.g.evaluate(LONA, ['J', True, 60, 'vendas'])
            for ataque in ['tecnica', 'poder']:
                j.pelea(rival, "{practica:'libre'}")
                j.g.evaluate(LONA, ['R', True, 60, ataque])
            print(yo, 'contra', rival, 'asaltos, decisión, esquivas, caídas y recuperaciones en ambos lados')
        assert not j.errores(), j.errores()
        print('84 reacciones,', total, 'esquivas de jugador, 14 del rival y 43 caídas comprobadas')
    finally:
        j.b.close()
        j.p.stop()


if __name__ == '__main__':
    prueba()
