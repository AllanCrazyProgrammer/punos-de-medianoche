"""Finge celulares rápidos y lentos y revisa que la calidad automática baje solo cuando hace falta.

El dibujo se apaga y el ritmo lo pone la prueba, así que da igual la velocidad de la computadora.
"""
import sys
from playwright.sync_api import sync_playwright
from juega import BANDERAS, CLAVE, direccion
RITMO = "(()=>{const r=window.setTimeout.bind(window);window._ms=%d;window.requestAnimationFrame=f=>r(()=>f(performance.now()),window._ms)})()"
mal = 0
def revisa(ok, que):
    global mal; mal += not ok; print('bien' if ok else 'MAL ', que, flush=True)

with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=BANDERAS)
    def abre(c):
        g = c.new_page(); g.goto(direccion() + '/index.html?fps'); g.wait_for_function('window.juego&&window.juego.listo===true', timeout=170000); g.evaluate('juego.api.pipe.render=()=>{}'); return g
    est = lambda g: g.evaluate('[juego.api.pipe.q.dpr,juego.api.pipe.q.msaa,!!juego.api.pipe.q.corta]')
    # ms por cuadro, y con qué debe quedar tras unos segundos: resolución, suavizado y si llegó a mínimos
    for ms, quiere, guarda in ((16, [1.5, 4, False], False), (33, [.75, 0, False], False), (100, [.6, 0, True], True)):
        c = b.new_context(viewport={'width': 800, 'height': 360}, device_scale_factor=2.6, has_touch=True, is_mobile=True); c.add_init_script(RITMO % ms)
        g = abre(c); revisa(est(g)[0] == 1.5, f'{ms} ms: empieza en medios')
        g.wait_for_timeout(5000 if ms != 33 else 17000); e = est(g); revisa(e == quiere, f'{ms} ms: queda en {e}')
        revisa(bool(g.evaluate(f"localStorage.getItem('{CLAVE}-graficos')")) == guarda, f'{ms} ms: {"recuerda" if guarda else "no recuerda"} que va lento')
        v = g.evaluate("(async()=>{const a=juego.t,t=performance.now();await new Promise(r=>setTimeout(r,2500));return (juego.t-a)/((performance.now()-t)/1000)})()"); revisa(.9 < v < 1.1, f'{ms} ms: el juego corre a {v:.2f} de su velocidad')
        if guarda:
            g.close(); g = abre(c); e = est(g); revisa(e[2], f'{ms} ms: al volver empieza en {e}')
            g.evaluate('window._ms=16'); g.wait_for_timeout(3000); revisa(est(g) == e, 'si ya va bien, ahí se queda')
        c.close()
    b.close()
print('fallas', mal); sys.exit(bool(mal))
