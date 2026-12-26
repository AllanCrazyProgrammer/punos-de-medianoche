"""Prueba el elenco por parejas. Con --todos cruza cada jugador con cada rival.

--irregular alterna tiempos de fotograma entre 8,3 y 50 ms en lugar de ritmos fijos.
"""
import sys
from itertools import permutations
from juega import Juego, TODOS

PRUEBA = """
([ritmos, irregular]) => {
  const f = juego.f, { J, R, aJ, aR, fx } = f, p = juego.api.pipe, render = p.render;
  const casos = [], audio = [], marcas = [], restaura = [];
  // Doce cuadros en 200 ms con un tirón de 50 ms. La media se mantiene
  // en 60 Hz y el contacto cae en puntos distintos del ciclo según el golpe.
  const pasos = [1,1,2,3,1,2,1,6,1,1,2,3];
  let iPaso = 0;
  const avanza = dt => juego.avanza(irregular ? pasos[iPaso++ % pasos.length] / 120 : dt);
  for (const [obj, nombres, lista] of [[fx, ['hit','block'], marcas],
      [_S, ['lanza','punch','block','capa','recibe','dolor'], audio]]) {
    for (const nombre of nombres) {
      const fn = obj[nombre];
      restaura.push(() => { obj[nombre] = fn; });
      obj[nombre] = function(...args) {
        // Las vendas que se rompen también crean partículas, sin blanco de seguimiento.
        if (nombre !== 'hit' || args.length >= 6) lista.push([nombre, ...args]);
        return fn.apply(this, args);
      };
    }
  }
  p.render = () => {};
  const error = m => { throw Error(JSON.stringify(casos.at(-1)) + ': ' + m); };
  const una = (n, fn) => {
    const sonidos = audio.filter(a => a[0] === n);
    if (sonidos.length !== 1 || !fn(sonidos[0])) error(n + ' ' + JSON.stringify(audio));
  };
  const ataques = {jab:'rDirecto', gancho:'rGancho', cuerpo:'rCuerpo', upper:'rUpper'};
  const pausas = {jab:.04, gancho:.09, cuerpo:.07, upper:.118};
  try {
    for (const rival of [false,true]) for (const fps of ritmos) for (const lado of [-1,1])
    for (const tapa of [false,true]) for (const [tipo, m] of Object.entries(ataques)) {
      const dt = 1 / fps, bajo = tipo === 'cuerpo';
      const caso = { yo:f.idJ, contra:f.idR, rival, fps, lado, tapa, tipo };
      casos.push(caso);
      f.input('guardia', false); f.setJ('libre'); f.setR('espera'); f.tapaT = 0;
      Object.assign(J, { lado:-lado, sec:[], st:100, hp:J.max, inv:0 });
      Object.assign(R, { espera:90, hp:R.max, guardia:bajo === tapa ? 'baja' : 'alta', sinG:0, cola:[] });
      f.poseGuardia();
      for (let i = 0; i < 1.25 * fps; i++) avanza(dt);
      audio.length = marcas.length = 0;
      if (rival) {
        if (tapa) f.input('guardia', true);
        f.lanza({m, w:.84, d:16, b:.16, e:m === 'rGancho' ? 'D' : 'LR', o:1.3, n:4, s:lado, low:bajo});
        for (let i = 0; i < 1.6 * fps && !marcas.length; i++) avanza(dt);
        if (tapa && aJ.tpZ !== (bajo ? 'baja' : 'alta')) error('altura de la defensa');
        if (!tapa && (J.estado !== 'golpeado' || !(J.hp < J.max))) error('golpe recibido');
      } else {
        f.input(tipo, true); f.input(tipo, false);
        for (let i = 0; i < fps && !J.dado; i++) avanza(dt);
        if (!J.dado || J.tipo !== tipo || !(R.hp < R.max)) error('entrada o daño');
        if (!tapa && Math.abs(f.stop - pausas[tipo]) > .0001) error('pausa');
      }
      if (marcas.length !== 1 || marcas[0][0] !== (tapa ? 'block' : 'hit')) error('contacto');
      const atacante = rival ? f.idR : f.idJ, blanco = rival ? f.idJ : f.idR;
      const a = rival ? aR : aJ, b = rival ? aJ : aR, mano = rival ? R.sd : J.hd;
      const mv = _M[atacante + '_' + (rival ? m : tipo) + (lado < 0 ? 'I' : 'D')];
      if (mv?.golpe !== tipo || (mv.hand !== 'h' && mano !== mv.hand.toUpperCase())) error('movimiento o mano');
      if (!tapa) {
        if (a.move !== mv || Math.abs(a.mt - mv.hit) > .001) error('fotograma de impacto');
        if (atacante === 'lobo' || atacante === 'momia') {
          const { cuerpo, cuerpo_pelo, cabeza, cabeza_pelo, mascara } = a.ch.meshes;
          const forma = (m, k) => m.morphTargetInfluences[m.morphTargetDictionary[k]];
          for (const s of ['L', 'R']) {
            const t = forma(cuerpo, 'tension' + s), activo = mv.both || mano === s;
            if (!(activo ? t > .65 : t < .25)) error('tensión del brazo ' + s);
          }
          if (atacante === 'lobo') {
            if (a.garras(mano).length !== 4) error('estelas de las garras');
            if (!(forma(cabeza, 'grunido') > .3) || forma(cabeza, 'grunido') !== forma(cabeza_pelo, 'grunido') ||
                forma(cuerpo, 'tension' + mano) !== forma(cuerpo_pelo, 'tension' + mano)) error('pelaje y piel');
          } else if (!(forma(cabeza, 'sentencia') > .3) || forma(cabeza, 'sentencia') !== forma(mascara, 'sentencia')) {
            error('expresión de la media máscara');
          }
        }
        const nombre = bajo ? 'dolorCuerpo' : tipo === 'upper' ? 'dolorArriba'
          : (tipo === 'jab' ? 'dolorJab' : 'dolor') + (lado * b.facing < 0 ? 'D' : 'I');
        const propia = _M[blanco + '_' + nombre];
        if (!propia) error('falta reacción propia');
        if (b.move !== propia) error('reacción equivocada');
      }
      // Farol usa la frente, Tizón la calabaza y la grúa de Galvano sube con ambos puños.
      const centro = mv.hand === 'h' || mv.g ? a.headC() : a.puno(mano);
      if (mv.both) centro.lerp(a.puno(mano === 'L' ? 'R' : 'L'), .5);
      caso.dist = +centro.distanceTo(marcas[0][1]).toFixed(4);
      if (tapa) caso.guardia = +Math.min(...['L','R'].map(s => centro.distanceTo(b.puno(s)))).toFixed(4);
      if (!Number.isFinite(caso.dist) || (tapa && !Number.isFinite(caso.guardia))) error('coordenadas');
      una('lanza', a => a[1] === atacante && a[2] === tipo && a[4] === mano);
      una('capa', a => a[1] === atacante && a[4] === mano && !!a[5] === tapa && a[3] === tipo);
      una('recibe', a => a[1] === blanco && a[2] === (tapa ? 'bloqueo' : tipo));
      if (tapa) {
        una('block', a => a[1] === atacante && a[2] === mano);
        if (audio.some(a => a[0] === 'dolor' || a[0] === 'punch')) error('queja o golpe en bloqueo');
      } else {
        una('punch', a => a[3] === tipo);
        una('dolor', a => a[1] === blanco && a[2] === tipo);
        if (audio.some(a => a[0] === 'block')) error('bloqueo sin defensa');
      }
      f.input('guardia', false);
      for (let i = 0; i < fps; i++) avanza(dt);
      if (J.estado !== 'libre' || ['L','R'].some(s => a.ch.bones['hand' + s].scale.x !== 1)) error('recuperación');
      if (a.brazos && a.brazos.pesos.some(t => t > .01)) error('brazo aún tenso al volver a la guardia');
      if (a.wings > .04 || b.wings > .04) error('alas sin recoger');
    }
    return casos;
  } finally {
    p.render = render;
    for (const fn of restaura) fn();
  }
}
"""

irregular = '--irregular' in sys.argv
ritmos = [60] if irregular else [30, 60, 120]
parejas = (permutations(TODOS, 2) if '--todos' in sys.argv
           else zip(TODOS, TODOS[1:] + TODOS[:1]))
j = Juego(960, 600, cal='baja')
try:
    j.trae(_S='audio.S', _M='moves.M')
    casos = []
    for yo, rival in parejas:
        j.js(f"juego.api.prog().elegido='{yo}'")
        j.pelea(rival, "{practica:'libre'}")
        tanda = j.g.evaluate(PRUEBA, [ritmos, irregular])
        assert len(tanda) == 32 * len(ritmos)
        casos.extend(tanda)
        print(yo, 'contra', rival, len(tanda), flush=True)
    for t in ['jab', 'gancho', 'cuerpo', 'upper']:
        golpes = [c for c in casos if c['tipo'] == t]
        print(t, 'distancia máxima al efecto', max(c['dist'] for c in golpes),
              'a la guardia', max(c['guardia'] for c in golpes if c['tapa']))
    # La marca queda dentro del guante. Al cubrirse se tocan por el borde.
    lejos = [c for c in casos if c['dist'] > .135 or c.get('guardia', 0) > .24]
    assert not lejos, (len(lejos), lejos[:8])
    assert not j.errores(), j.errores()
    print('Contactos verificados', len(casos))
finally:
    j.fin()
