"""Comprueba en Chrome los sonidos de los siete luchadores con y sin el banco original."""
from playwright.sync_api import sync_playwright
from juega import BANDERAS, direccion
from medidor import MEDIDOR

ABRE = """
async () => {
  window.A = await import('/js/audio.js');
  window.S = A.S;
  window.M = (await import('/js/combate.js')).COMBATE;
  S.ambiente('momia'); // incluso si todavía faltan los sonidos y el gesto de inicio
  A.unlock();
  return A.efectos();
}
"""

REVISA = """
() => {
  const vuelta = tomas.find(x => x.s.loop && Math.abs(x.s.loopEnd - x.s.loopStart - M.cripta[0][1]) < .002);
  if (!vuelta) throw Error('No empezó el ambiente');
  const b = vuelta.s.buffer, x = b.getChannelData(0), sr = b.sampleRate;
  let k = 0; while (k < .2 * sr && Math.abs(x[k]) < .3) k++;
  const corr = k / sr - .06;
  const max = (a, z) => {
    let p = 0;
    for (let i = Math.round((a+corr)*sr); i < (z+corr)*sr; i++) p = Math.max(p, Math.abs(x[i]));
    return p;
  };
  let n = 0;
  for (const [id, L] of Object.entries(M)) {
    for (const [a, d] of L) {
      const p = max(a, a+d);
      if (!(p > .08 && p <= 1 && max(a, a+.18) > .004)) throw Error('Nivel ' + id + ' ' + p);
      if (max(a-.06, a-.012) > .02 || max(a+d+.012, a+d+.06) > .02) throw Error('Solape ' + id);
      n++;
    }
  }
  window.vuelta = vuelta;
  window.suenan = fn => {
    const ini = tomas.length;
    fn();
    return tomas.slice(ini).filter(z => z.s.buffer === b).map(z => {
      for (const [id, L] of Object.entries(M)) {
        const i = L.findIndex(([a,d]) => Math.abs(z.a - a - corr) < .002 && (z.s.loop || z.d <= d + .001));
        if (i !== -1) return [id, i];
      }
      throw Error('Recorte fuera del índice');
    });
  };
  for (const [tipo, k] of Object.entries({jab:.45, cuerpo:.55, gancho:.95, upper:1.35, bloqueo:0})) {
    const indices = [];
    for (let i = 0; i < 12; i++) {
      const r = suenan(() => k ? S.punch(k + (i%2)*.5, tipo === 'cuerpo', tipo) : S.block());
      if (r.length !== 1 || r[0][0] !== tipo || indices.at(-1) === r[0][1]) throw Error('Variante ' + tipo);
      indices.push(r[0][1]);
    }
    if (M[tipo].length !== 6) throw Error('Faltan variantes');
  }
  return n;
}
"""

ELENCO = """
async () => {
  const elenco = {
    galvano:['arco', 'arco', 'piston', 'piston', 'piston', 'piston'],
    farol:['gota', 'aleta', 'gota', 'aleta', 'aleta', 'ola'],
    vesperia:['ala', 'corte', 'corte', 'ala', 'corte', 'ala'],
    umbra:['mascara', 'aspira', 'mascara', 'mascara', 'sombra', 'sombra'],
    tizon:['chispa', 'chispa', 'calabaza', 'calabaza', 'calabaza', 'calabaza']
  };
  let n = 0;
  const escucha = (fn, ...espera) => {
    const muestras = suenan(fn).map(z => z[0]);
    if (muestras.join() !== espera.join()) throw Error(muestras + ' en lugar de ' + espera);
    n++;
  };
  for (const [id, [aviso, salida, ...golpes]] of Object.entries(elenco)) {
    escucha(() => S.tell(1, id), aviso);
    escucha(() => S.special(id), salida);
    escucha(() => S.respira(id), id + '.aire');
    escucha(() => S.lanza(id, 'jab', .1, 'L'), 'aire', salida, id + '.soplo');
    for (const [i,t] of ['jab','gancho','cuerpo','upper'].entries()) {
      const extra = id === 'galvano' && (i === 1 || i === 3) ? ['arco']
        : id === 'umbra' && i === 1 ? ['sombra'] : [];
      escucha(() => S.capa(id, 1, t, 'L'), golpes[i], ...extra);
      escucha(() => S.block(id, 'L', t), golpes[i], 'bloqueo');
    }
  }
  escucha(() => S.zap(.3), 'arco', 'arco');
  escucha(() => S.water(1.2), 'ola');
  escucha(() => S.bats(.7), 'ala', 'ala');
  escucha(() => S.mask(), 'mascara');
  escucha(() => S.capa('tizon', 1, 'gancho', 'R'), 'herradura');
  escucha(() => S.block('tizon', 'R'), 'herradura', 'bloqueo');
  escucha(() => S.capa('tizonF', 1, 'jab', 'L'), 'herradura');
  // La pausa de la voz se mide en el reloj de Web Audio. Al arrancar Chrome
  // ese reloj puede avanzar menos que el tiempo real de un setTimeout.
  const hasta = medidor.context.currentTime + .31, limite = performance.now() + 3000;
  while (medidor.context.currentTime < hasta) {
    if (performance.now() > limite) throw Error('Reloj de audio detenido');
    await new Promise(r => setTimeout(r, 25));
  }
  for (const [id, [,salida]] of Object.entries(elenco)) {
    escucha(() => S.lanza(id, 'upper', .15, 'R'), 'barrido', salida, id + '.esfuerzo');
    escucha(() => S.dolor(id, 'cuerpo'), id + '.dolor');
    escucha(() => S.respira(id));
    escucha(() => S.grito(id), id + '.nocaut');
    escucha(() => S.lanza(id, 'jab'), 'aire', salida); // La caída conserva la prioridad.
  }
  return n;
}
"""

with sync_playwright() as p:
    browser = p.chromium.launch(channel='chrome', args=BANDERAS)
    for sin_original in [False, True]:
        g = browser.new_page()
        errores = []
        g.on('pageerror', lambda e: errores.append(str(e)))
        g.add_init_script(MEDIDOR)
        if sin_original:
            g.route('**/assets/efectos.mp3', lambda r: r.abort())
        g.goto(direccion() + '/licencias.txt')
        assert g.evaluate(ABRE) != sin_original
        g.evaluate('A.volume(0,0)')
        print(g.evaluate(REVISA), 'recortes verificados, sin el original', sin_original)
        for accion, esperados in [
            ('S.ambiente("momia")', []),
            ('S.parry()', ['bloqueo']), ('S.fall()', ['lona']),
            ('S.paso("lobo")', ['paso']), ('S.lanza("lobo","jab")', ['aire', 'lobo.soplo']),
            ('S.lanza("momia","gancho")', ['barrido', 'venda', 'momia.esfuerzo']),
            ('S.dolor("lobo","gancho")', ['lobo.dolor']),
            ('S.respira("lobo")', []), ('S.dolor("momia","gancho")', ['momia.dolor']),
            ('S.tell(1,"momia")', ['latigo']), ('S.grito("momia")', ['momia.nocaut']),
            ('S.respira("momia")', []), ('S.grito("lobo")', ['lobo.nocaut']),
        ]:
            nombres = g.evaluate('() => suenan(() => ' + accion + ').map(z => z[0])')
            assert nombres == esperados, (accion, nombres)
        print(g.evaluate(ELENCO), 'combinaciones de voz y material verificadas')
        g.wait_for_timeout(850)
        g.evaluate("S.punch(1.35,0,'upper'); S.fall(); S.parry()")
        g.wait_for_timeout(145)
        silencio = g.evaluate('pico()')
        assert silencio < .0001, silencio
        g.evaluate('A.volume(0,.9)')
        g.wait_for_timeout(280)
        g.evaluate("S.punch(.95,0,'gancho')")
        g.wait_for_timeout(115)
        alto = g.evaluate('pico()')
        assert .05 < alto < 1, alto
        g.evaluate('S.ambiente()')
        g.wait_for_function('vuelta.fin', timeout=3000)
        print('Pico en silencio', round(silencio, 5), 'con sonido', round(alto, 3))
        assert not errores, errores
        g.close()
    browser.close()
