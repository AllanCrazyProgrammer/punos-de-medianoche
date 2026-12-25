"""Verifica el contenido del banco y mide locutor e impactos por separado en Chrome."""
from playwright.sync_api import sync_playwright
from juega import BANDERAS, TODOS, direccion
from medidor import MEDIDOR

ABRE = """
async () => {
  window.A = await import('/js/audio.js');
  window.S = A.S;
  window.M = (await import('/js/ring.js')).RING;
  A.unlock(); A.volume(0, 0, .88);
  await A.efectos();
  window.escucha = async (segundos) => {
    const fin = medidor.context.currentTime + segundos, vence = performance.now() + 4000;
    while (medidor.context.currentTime < fin) {
      if (performance.now() > vence) throw Error('Audio detenido');
      await new Promise(resolve => setTimeout(resolve, 12));
    }
    return pico();
  };
  return S.locutor(['lobo', 'versus', 'momia'], 2.65);
}
"""

BANCO = """
ids => {
  const p = tomas.slice(-3), b = p[0].s.buffer, x = b.getChannelData(0), sr = b.sampleRate;
  const delta = p[0].a - M['loc.lobo'][0][0];
  function picoEn(a, fin) {
    let nivel = 0;
    for (let i = Math.round((a+delta)*sr); i < (fin+delta)*sr; i++)
      nivel = Math.max(nivel, Math.abs(x[i]));
    return nivel;
  }
  let total = 0;
  for (const [id, lista] of Object.entries(M)) for (const [a, d] of lista) {
    const pk = picoEn(a, a+d);
    if (!(pk > .09 && pk < 1 && picoEn(a, a+.19) > .003)) throw Error('Nivel ' + id + ' ' + pk);
    if (picoEn(a-.06, a-.012) > .02 || picoEn(a+d+.012, a+d+.06) > .02) throw Error('Cola en ' + id);
    total++;
  }
  const nombres = ['lobo','versus','momia'];
  for (let i=0; i<p.length; i++) {
    const u = p[i], fin = u.t + u.d/u.s.playbackRate.value;
    if (Math.abs(u.a - delta - M['loc.'+nombres[i]][0][0]) > .001 ||
        fin > (p[i+1]?.t ?? (p[0].t+2.651))) throw Error('Presentación');
  }
  window.primerAnuncio = p;
  window.banco = b;
  if (ids.some(id => M['recibe-' + id]?.length !== 2)) throw Error('Faltan materiales');
  return total;
}
"""

IMPACTOS = """
ids => {
  let casos = 0;
  for (const id of ids) {
    let anterior = -1;
    for (const tipo of ['jab', 'cuerpo', 'gancho', 'upper', 'bloqueo', 'roce']) {
      const inicio = tomas.length;
      S.recibe(id, tipo, 1, 1);
      const partes = tomas.slice(inicio).filter(x => x.s.buffer === banco);
      if (partes.length !== 1) throw Error(id + ' ' + tipo);
      const i = M['recibe-' + id].findIndex(([a]) => Math.abs(a - partes[0].a) < .04);
      if (i < 0 || i === anterior) throw Error('Repetición o material equivocado ' + id + tipo);
      anterior = i;
      casos++;
    }
  }
  return casos;
}
"""


def revisa(browser, sin_banco):
    g = browser.new_page()
    errores = []
    g.on('pageerror', lambda e: errores.append(str(e)))
    g.add_init_script(MEDIDOR)
    if sin_banco:
        g.route('**/assets/ring.mp3', lambda r: r.abort())
    g.goto(direccion() + '/licencias.txt')
    assert g.evaluate(ABRE) != sin_banco
    if not sin_banco:
        total = g.evaluate(BANCO, TODOS)
        assert total == 26 + 2 * len(TODOS), total
        voz = g.evaluate("escucha(.23)")
        assert .025 < voz < 1, voz
        g.evaluate("S.locutor('pelea')")
        g.wait_for_function('primerAnuncio.every(x => x.fin)', timeout=3000)
        g.evaluate("A.volume(0,0,0)")
        assert not g.evaluate("S.locutor('ultimo')")
        assert g.evaluate(IMPACTOS, TODOS) == 42
        bajo = g.evaluate("escucha(.64)")
        assert bajo < .0001, bajo
        print('26 anuncios y 14 recortes de impacto. Pico de voz', round(voz, 3), 'en silencio', round(bajo, 5))
    g.evaluate("A.volume(0, .9, 0)")
    g.evaluate("escucha(.33)")
    assert not g.evaluate("S.locutor('nocaut')")
    g.evaluate("S.recibe('galvano', 'gancho', 1, 1)")
    golpe = g.evaluate("escucha(.13)")
    assert .009 < golpe < 1, golpe
    print('Pico del impacto', round(golpe, 3), 'sin banco de ring', sin_banco)
    assert not errores, errores
    g.close()


with sync_playwright() as p:
    navegador = p.chromium.launch(channel='chrome', args=BANDERAS)
    try:
        for sin in (False, True):
            revisa(navegador, sin)
    finally:
        navegador.close()
