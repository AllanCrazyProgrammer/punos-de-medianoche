"""Revisa que la canción de la portada suene en cuanto abre el juego, y que con un toque baste cuando el navegador lo exige."""
import sys
from playwright.sync_api import sync_playwright
from juega import BANDERAS, SALIDA, direccion
mal = 0
def va(q, x):
    global mal; mal += not x; print('bien' if x else 'MAL ', q, flush=True)
SUENA = "import('/js/audio.js').then(A=>A.mudo()?null:A.sonando())"
def mira(cdp, js):
    """evalúa sin que cuente como un toque; el evaluate de Playwright sí cuenta"""
    return cdp.send('Runtime.evaluate', {'expression': js, 'awaitPromise': True, 'returnByValue': True, 'userGesture': False})['result'].get('value')
B = [b for b in BANDERAS if 'autoplay' not in b]
with sync_playwright() as p:
    for nombre, regla in (('libre', 'no-user-gesture-required'), ('con permiso', 'document-user-activation-required')):
        b = p.chromium.launch(channel='chrome', args=B + ['--autoplay-policy=' + regla])
        for modo in ('dedo', 'teclado', 'durante la carga')[:1 if nombre == 'libre' else 3]:
            c = b.new_context(viewport={'width': 640, 'height': 320}, has_touch=modo != 'teclado', is_mobile=modo != 'teclado'); g = c.new_page(); err = []; g.on('pageerror', lambda e: err.append(str(e))); cdp = c.new_cdp_session(g)
            g.goto(direccion() + '/index.html'); t = f'{nombre}, {modo}: '
            if modo == 'durante la carga': g.touchscreen.tap(320, 60)
            n = 0
            while not mira(cdp, '!!(window.juego&&juego.listo)') and n < 360: g.wait_for_timeout(250); n += 1
            if nombre == 'libre' or modo == 'durante la carga': g.wait_for_timeout(1500)
            else:
                va(t + 'pide un toque y todavía no suena', mira(cdp, SUENA) is None and mira(cdp, "document.querySelector('#carga').className") == 'toca'); g.screenshot(path=SALIDA + f'arranque_{modo}.png')
                g.touchscreen.tap(320, 160) if modo == 'dedo' else g.keyboard.press('Enter'); g.wait_for_timeout(1500)
            va(t + 'suena la portada', mira(cdp, SUENA) == 'titulo'); va(t + 'se ve la portada', mira(cdp, "juego.pan==='titulo'&&document.querySelector('#carga').classList.contains('ido')")); va(t + 'sin errores', not err); err and print(err)
            c.close()
        b.close()
print('fallas', mal); sys.exit(bool(mal))
