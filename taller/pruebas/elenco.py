"""Ejercita el selector de combate, las fichas y el aislamiento de la partida de ensayo."""
import json
from playwright.sync_api import sync_playwright
from juega import BANDERAS, CLAVE, TODOS, avance, direccion


def prueba(browser, tactil):
    w, h = (390, 780) if tactil else (1280, 720)
    g = browser.new_page(viewport={'width': w, 'height': h}, has_touch=tactil, is_mobile=tactil)
    errores = []
    g.on('pageerror', lambda e: errores.append(str(e)))
    g.on('websocket', lambda ws: errores.append(ws.url))
    g.add_init_script("""window.consultas = [];
        window.claude = { use(k) { consultas.push(k); } };
        for (const metodo of ['getItem', 'setItem']) {
          const original = Storage.prototype[metodo];
          Storage.prototype[metodo] = function(...args) {
            consultas.push(args[0]);
            return original.apply(this, args);
          };
        }""")
    guardado = avance(['lobo', 'momia'], elegido='momia')
    url = direccion() + '/taller/vistas/elenco.html'
    g.goto(url + ('?nivel=suave' if tactil else '?nivel=desconocido'))
    g.wait_for_function("document.querySelector('#yo').options.length === 7")
    assert g.input_value('#niveles input:checked') == ('suave' if tactil else 'normal')
    g.evaluate('([k, v]) => { localStorage[k] = v; }', [CLAVE, guardado])
    toca = g.tap if tactil else g.click
    assert set(g.locator('#yo option').evaluate_all('l => l.map(o => o.value)')) == set(TODOS)
    toca('#cambiar')
    assert g.input_value('#yo') == 'farol'
    g.select_option('#yo', 'galvano')  # Si elegimos al rival, intercambian puestos.
    assert g.input_value('#rival') == 'farol'
    yo, rival = ('vesperia', 'umbra') if tactil else ('tizon', 'galvano')
    g.select_option('#yo', yo)
    g.select_option('#rival', rival)
    nivel = 'brutal' if tactil else 'suave'
    toca(f'#niveles input[value="{nivel}"]')
    assert g.evaluate("new URL(location.href).searchParams.get('nivel')") == nivel
    if tactil:
        g.evaluate('document.fonts.ready')
        for ancho, alto in [(568, 320), (320, 568), (w, h)]:
            g.set_viewport_size({'width': ancho, 'height': alto})
            assert g.evaluate("""[...document.querySelectorAll('#niveles input, #acciones button')].every(b => {
              const r = b.getBoundingClientRect();
              return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight
                && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === b;
            })"""), (ancho, alto)
    toca('#pelea' if tactil else '#libre')
    g.wait_for_function("window.juego?.listo && juego.f?.fase === 'pelea'")
    assert g.evaluate('[juego.f.idJ, juego.f.idR]') == [yo, rival]
    assert g.evaluate('juego.api.prog().aj.mus === 0 && !juego.api.SALA')
    assert g.evaluate('juego.f.nivel') == (nivel if tactil else 'normal')
    if tactil:
        assert g.evaluate('!!juego.f.estrategia')
        toca('#mandos [data-a=jab]')
    else:
        assert g.evaluate("juego.f.practica === 'libre' && juego.f.R.sinG > 0 && juego.f.J.furia === 3")
        toca('#atajos [data-t=jab]')
        g.wait_for_function("juego.f.J.estado === 'libre' && juego.f.R.hp < juego.f.R.max")
        g.keyboard.press('k')
        g.wait_for_function("juego.f.practicado === 'gancho'")
    g.wait_for_function('juego.f.stats.golpes > 0')
    g.keyboard.press('Escape')
    toca('#b1')
    if tactil:
        g.evaluate("juego.f.final(false, 'decision')")
        g.get_by_text('Derrota por decisión').wait_for()
    assert g.evaluate('consultas') == []
    assert g.evaluate('k => localStorage[k]', CLAVE) == guardado
    toca('#pant .cta' if tactil else '#atajos a')
    # El navegador puede mostrar los select antes de ejecutar el módulo.
    g.wait_for_function("document.querySelector('#yo')?.options.length === 7 && document.querySelector('#rival')?.options.length === 7")
    assert (g.input_value('#yo'), g.input_value('#rival')) == (yo, rival)
    assert g.input_value('#niveles input:checked') == nivel
    assert g.evaluate('k => localStorage[k]', CLAVE) == guardado
    # El ensayo permite rematar a Tizón incluso al cuerpo. En el juego normal conserva los anillos.
    g.select_option('#yo', 'lobo')
    g.select_option('#rival', 'tizon' if tactil else 'momia')
    g.evaluate("""async () => {
      const { S } = await import('/js/audio.js'), di = S.locutor;
      window.locuciones = [];
      S.locutor = (...args) => {
        const emitida = di(...args);
        if (emitida) locuciones.push(args[0]);
        return emitida;
      };
    }""")
    assert g.evaluate("document.documentElement.scrollWidth <= innerWidth")
    toca('#nocaut')
    g.wait_for_function("window.juego?.listo && juego.f?.fase === 'pelea'")
    assert g.evaluate('juego.f.nivel') == 'normal'
    assert g.evaluate('locuciones') == [['lobo', 'versus', 'tizon' if tactil else 'momia'], 1, 'pelea']
    assert g.evaluate('juego.f.R.hp === 1 && juego.f.R.sinG > 0 && juego.f.J.furia === 3')
    if tactil:
        toca('#mandos [data-a=cuerpo]')
    else:
        g.keyboard.press('i')
    g.wait_for_function("juego.f.fase === 'cuentaR' && document.body.classList.contains('enLona')")
    g.get_by_text('Victoria por nocaut').wait_for()
    assert g.evaluate('locuciones.slice(-2)') == ['caida', ['nocaut', 'lobo', 'gana']]
    g.wait_for_selector('#verNocaut')
    assert g.evaluate('juego.f.caida.impacto.tipo') == ('cuerpo' if tactil else 'upper')
    if tactil:
        toca('#verNocaut')
    else:
        g.keyboard.press('r')
    g.wait_for_function('juego.f.repeticion.activa && juego.f.repeticion.sono')
    if tactil:
        toca('#volverNocaut')
    else:
        g.keyboard.press('Escape')
    g.wait_for_selector('#verNocaut')
    assert g.evaluate('!juego.f.repeticion.activa && !document.querySelector("#repeticion")')
    assert g.evaluate('locuciones.slice(-2)') == ['caida', ['nocaut', 'lobo', 'gana']]
    assert g.evaluate('consultas') == []
    assert g.evaluate('k => localStorage[k]', CLAVE) == guardado
    assert not errores, errores
    g.close()
    print(yo, 'contra', rival, 'sin alterar la partida')


# Revisar la trayectoria completa, incluido el ascenso del guante después del impacto.
FICHA = """
() => {
  const { solo:a, cam, talla } = juego.api;
  talla();
  const pasa = n => { for (let i = 0; i < n; i++) juego.avanza(1/60); };
  pasa(105);
  const b = cam.panel;
  let margen = 1, cuadros = 0;
  for (const btn of document.querySelectorAll('#fB .mg')) for (const lado of [-1, 1]) {
    a.ld = -lado;
    btn.click();
    const inicio = cuadros;
    for (let i = 0; i < 80; i++) {
      pasa(1);
      if (!a.move?.golpe) continue;
      cuadros++;
      for (const p of [a.puno('L'), a.puno('R'), a.headC(), a.world('neck')]) {
        p.project(cam.c);
        const x = (.5 + p.x * .5 - b.x) / b.w, y = (.5 - p.y * .5 - b.y) / b.h;
        margen = Math.min(margen, .5 - Math.abs(x), .5 - Math.abs(y));
      }
    }
    if (cuadros === inicio || a.wings > .36) throw Error(btn.textContent);
  }
  return [cuadros, margen];
}
"""


def fichas(browser):
    g = browser.new_page()
    errores = []
    g.on('pageerror', lambda e: errores.append(str(e)))
    datos = avance(cal='baja', aj={'cal': 'baja', 'mus': 0, 'son': 0})
    g.add_init_script(f"window.WebSocket = undefined; localStorage.setItem('{CLAVE}', {json.dumps(datos)})")
    g.goto(direccion() + '/index.html')
    g.wait_for_function('window.juego?.listo')
    assert g.evaluate("juego.api.prog().aj.loc === 0")  # Silencio en partidas antiguas.
    g.evaluate('juego.api.ajustes(juego.api.titulo)')
    g.locator('#rL').fill('64')
    assert g.evaluate("juego.api.prog().aj.loc === 64 && juego.api.prog().aj.son === 0")
    g.evaluate('juego.manual = true; juego.api.pipe.render = () => {}')
    medidas = [(1366, 768), (390, 820), (844, 390), (360, 700),
               (1024, 768), (320, 568), (800, 1000), (900, 980)]
    cuadros = 0
    for quien in TODOS:
        g.evaluate('id => juego.api.fichas(id)', quien)
        g.click('#fT [data-v="1"]')
        g.evaluate('document.fonts.ready.then(() => true)')
        for w, h in medidas:
            g.set_viewport_size({'width': w, 'height': h})
            n, margen = g.evaluate(FICHA)
            assert n > 0 and margen > .02, (quien, w, h, n, margen)
            cuadros += n
        g.click('#fT [data-v="0"]')
        g.evaluate('for (let i = 0; i < 100; i++) juego.avanza(1/60)')
        assert g.evaluate('!juego.api.cam.panel && !juego.api.cam.c.view?.enabled')
    assert not errores, errores
    g.close()
    print(cuadros, 'fotogramas dentro del encuadre en', len(medidas), 'tamaños')


with sync_playwright() as p:
    navegador = p.chromium.launch(channel='chrome', args=BANDERAS)
    try:
        prueba(navegador, False)
        prueba(navegador, True)
        fichas(navegador)
    finally:
        navegador.close()
