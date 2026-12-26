"""Arranca el juego en Chrome sin ventana y lo avanza cuadro por cuadro.

Cada prueba levanta su propio servidor con la copia del repositorio.
Para probar otra: JUEGO=http://127.0.0.1:8080 python3 combos.py
"""
import http.server, json, os, sys, threading
from playwright.sync_api import sync_playwright

AQUI = os.path.dirname(os.path.abspath(__file__)) + '/'
RAIZ = os.path.abspath(AQUI + '../..') + '/'
SALIDA = RAIZ + 'taller/salida/'; os.makedirs(SALIDA, exist_ok=True)
TODOS = ('lobo', 'momia', 'galvano', 'farol', 'vesperia', 'umbra', 'tizon')
CLAVE = 'punos-de-medianoche-1'  # donde el juego guarda el avance
# en Linux sin tarjeta de video se dibuja con el procesador; en Mac y Windows se usa la tarjeta
BANDERAS = ['--autoplay-policy=no-user-gesture-required'] + (['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] if sys.platform == 'linux' else [])
RUIDO = ('GPU stall', '404', 'ERR_FAILED', 'ERR_TUNNEL', 'KHR')

def sirve(carpeta=RAIZ, puerto=0):
    """sirve una carpeta sin caché en un puerto libre y devuelve su dirección"""
    class H(http.server.SimpleHTTPRequestHandler):
        def __init__(s, *a, **k): super().__init__(*a, directory=carpeta, **k)
        def end_headers(s): s.send_header('Cache-Control', 'no-store'); super().end_headers()
        def log_message(s, *a): pass
    H.extensions_map.update({'.js': 'text/javascript', '.webp': 'image/webp'})
    s = http.server.ThreadingHTTPServer(('127.0.0.1', puerto), H); threading.Thread(target=s.serve_forever, daemon=True).start()
    return f'http://127.0.0.1:{s.server_address[1]}'

_url = None
def direccion():
    global _url; _url = _url or os.environ.get('JUEGO') or sirve(); return _url

def aisla_azar(pagina, raiz, url, modulos):
    # Solo en esta página de prueba, dar a cada módulo un Math local con
    # su propia secuencia. Así cargar otra textura o crear más partículas
    # no consume el azar de las decisiones. También sirve para copias antiguas.
    def responde(js):
        return lambda ruta: ruta.fulfill(body=js, content_type='text/javascript')

    for nombre in modulos:
        archivo = raiz / 'js' / (nombre + '.js')
        if not archivo.is_file():
            continue
        prefijo = ('const Math = Object.create(globalThis.Math);\n'
                   f'Math.random = () => (window.azarRing?.{nombre} ?? globalThis.Math.random)();\n')
        fuente = prefijo + archivo.read_text(encoding='utf-8')
        pagina.route(f'{url}/js/{nombre}.js', responde(fuente))

def avance(abiertos=TODOS, cal='media', **mas):
    """avance de mentira con el que arranca el juego"""
    return json.dumps({'abiertos': list(abiertos), 'visto': 3, 'elegido': 'lobo', 'vence': {}, 'mejor': {}, 'aj': {'cal': cal, 'nivel': 'normal', 'mus': 70, 'son': 90, 'pistas': 1, 'vibra': 0, 'calma': 0}, **mas})

class Juego:
    def __init__(s, w=1280, h=720, dpr=1, touch=False, ls=None, cal='media', url=None):
        s.p = sync_playwright().start(); s.b = s.p.chromium.launch(channel='chrome', args=BANDERAS)
        s.c = s.b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dpr, has_touch=touch, is_mobile=touch); s.g = s.c.new_page(); s.log = []
        s.g.on('console', lambda m: s.log.append(m.type + ': ' + m.text)); s.g.on('pageerror', lambda e: s.log.append('ERR ' + str(e) + ' ' + str(getattr(e, 'stack', ''))[:500]))
        s.g.add_init_script(f'try{{localStorage.setItem({json.dumps(CLAVE)},{json.dumps(ls or avance(cal=cal))})}}catch(e){{}}')
        s.g.goto((url or direccion()) + '/index.html'); s.g.wait_for_function('window.juego&&window.juego.listo===true', timeout=170000); s.g.evaluate('juego.manual=true')
    def js(s, x): return s.g.evaluate(x)
    def paso(s, t, dt=1/60):
        """avanza t segundos y solo dibuja el último cuadro"""
        s.g.evaluate("([t,dt])=>{const P=juego.api.pipe,r=P.render;P.render=()=>{};let n=Math.max(1,Math.round(t/dt));for(let i=0;i<n-1;i++)juego.avanza(dt);P.render=r;juego.avanza(dt)}", [t, dt])
    def pelea(s, rival, op='{}'):
        """empieza una pelea contra ese rival y espera a que cargue"""
        s.js("window._f=juego.f"); s.js(f"juego.api.prepara('{rival}',{op})"); s.g.wait_for_function("juego.f!==null&&juego.f!==window._f", timeout=170000)
    def trae(s, **mods):
        """pone módulos del juego a la mano: trae(_C='golpes.COMBOS') deja window._C"""
        for k, v in mods.items():
            m, _, q = v.partition('.'); s.g.evaluate(f"import('/js/{m}.js').then(m=>{{window.{k}=m{'.' + q if q else ''}}})"); s.g.wait_for_function(f'!!window.{k}')
    def foto(s, f): s.g.screenshot(path=f)
    def errores(s): return [x for x in s.log if x.startswith(('ERR', 'error')) and not any(r in x for r in RUIDO)]
    def fin(s):
        for l in [x for x in s.log if not any(r in x for r in RUIDO)][:30]: print(l[:700])
        s.b.close(); s.p.stop()
