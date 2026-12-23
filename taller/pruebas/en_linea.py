"""Dos jugadores por internet: tres páginas con el servidor de verdad corriendo en esta computadora.

    npx wrangler dev -c servidor/wrangler.toml --port 8799      (en otra terminal)
    python3 en_linea.py [segundos de pelea]
"""
import json, random, sys, time
from playwright.sync_api import sync_playwright
from juega import BANDERAS, CLAVE, SALIDA, TODOS, avance, direccion
SEG = float((sys.argv[1:] + ['20'])[0]); URL = 'ws://localhost:8799/sala'; mal = []; log = []
def ve(que, ok): print('bien' if ok else 'MAL ', que); ok or mal.append(que)
LOOP = "(()=>{juego.manual=true;let l=performance.now();setInterval(()=>{const n=performance.now(),d=Math.min(.05,(n-l)/1000);l=n;if(d>0)juego.avanza(d)},14)})()"
ESPIA = "window.SALA_URL='" + URL + """';(()=>{const W=WebSocket;window._ws=[];window.WebSocket=class extends W{constructor(...a){if(window._corte)a[0]='ws://localhost:1/';super(...a);_ws.push(this);this.addEventListener('message',e=>{if(e.data.startsWith('{"t":"yo"'))window._yo=JSON.parse(e.data).id})}}})()"""
p = sync_playwright().start(); b = p.chromium.launch(channel='chrome', args=BANDERAS + ['--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows']); G = []; C = []
for i, (w, h) in enumerate(((390, 780), (844, 390), (390, 780))): # cada quien con su propio navegador
    c = b.new_context(viewport={'width': w, 'height': h}, has_touch=True, is_mobile=True); C.append(c)
    c.add_init_script(ESPIA); c.add_init_script(f'try{{if(!localStorage.getItem({json.dumps(CLAVE)}))localStorage.setItem({json.dumps(CLAVE)},{json.dumps(avance(TODOS if i else ["lobo"], "baja"))})}}catch(e){{}}')
    g = c.new_page(); g.on('pageerror', lambda e, i=i: log.append(f'{i} {e} ' + str(getattr(e, 'stack', ''))[:500])); g.goto(direccion() + '/index.html'); G.append(g)
for g in G: g.wait_for_function('window.juego&&juego.listo===true', timeout=170000); g.evaluate('juego.api.pipe.render=()=>{}'); g.evaluate(LOOP)
def hasta(g, x, s=8):
    try: g.wait_for_function(x, timeout=s * 1000); return True
    except Exception: return False
A, B, T = G; entra = 'juego.api.SALA.entra()'; clic = lambda g, s: g.evaluate('s=>document.querySelector(s).click()', s); PAR = "!!juego.api.SALA.par"
A.evaluate(entra); ve('sola, dice que busca rival', hasta(A, "/Buscando rival/.test(document.querySelector('.lin')?.textContent)")); A.screenshot(path=SALIDA + 'linea_sola.png')
ve('la portada del otro avisa', hasta(B, "/Te esperan/.test(document.querySelector('#oQ')?.textContent)"))
B.evaluate(entra); T.evaluate(entra); ve('B ve a los otros dos', hasta(B, "document.querySelectorAll('.riv li').length===2")); time.sleep(.6); ve('nadie se empareja solo', not any(g.evaluate(PAR) for g in G))
B.screenshot(path=SALIDA + 'linea_lista_acostado.png'); T.screenshot(path=SALIDA + 'linea_lista.png')
idA = A.evaluate('_yo'); quien, otro = A, T; clic(B, f'[data-p="{idA}"]')
ve('al unirse quedan juntos', hasta(quien, PAR) and hasta(B, PAR)); ve('el tercero ya no los ve', hasta(otro, "!document.querySelector('.riv li')")); time.sleep(.3); B.screenshot(path=SALIDA + 'linea_par.png')
clic(B, '#bO'); ve('buscar a otro los separa', hasta(quien, '!' + PAR) and hasta(B, '!' + PAR)); time.sleep(3); ve('y no se vuelven a juntar solos', not B.evaluate(PAR))
clic(B, f'[data-p="{idA}"]'); ve('se vuelven a unir', hasta(quien, PAR) and hasta(B, PAR))
dos = (quien, B)
for g in dos: clic(g, '#b1')
ve('empieza la pelea', all(hasta(g, "juego.f&&juego.f.duelo&&juego.f.fase=='pelea'", 90) for g in dos))
def pelea(s):
    t = time.time()
    while time.time() - t < s:
        for g in dos: g.evaluate("a=>{const f=juego.f;if(!f)return;if(f.fase==='cuentaJ'){for(let q=0;q<4;q++)f.input('jab',true),f.input('jab',false);return}f.input(a,true);setTimeout(()=>juego.f&&juego.f.input(a,false),40)}", random.choice(['jab', 'gancho', 'cuerpo', 'upper', 'izq', 'der', 'abajo', 'guardia']))
        time.sleep(.2)
pelea(SEG); vida = lambda: [g.evaluate("juego.f?[juego.f.J.hp,juego.f.R.hp].map(Math.round):null") for g in dos]
time.sleep(1); v = vida(); print('vidas', v); ve('los dos cuentan lo mismo', bool(v[0] and v[1]) and abs(v[0][0] - v[1][1]) <= 1 and abs(v[0][1] - v[1][0]) <= 1); ve('hubo golpes', B.evaluate('juego.f&&(juego.f.stats.golpes>0)'))
# se le va la señal a uno: la pelea espera y sigue
quien.evaluate('window._corte=1;_ws.at(-1).close()'); ve('sin señal, la pelea espera', hasta(B, "!!document.querySelector('#senal')", 6)); quien.evaluate('window._corte=0'); ve('vuelve la señal y sigue', hasta(B, "!document.querySelector('#senal')&&juego.api.SALA.vista==='pelea'", 9)); pelea(3)
ve('siguen en la misma pelea', all(g.evaluate("juego.api.SALA.vista") in ('pelea', 'fin') and not g.evaluate("!!document.querySelector('#senal')") for g in dos))
otro.evaluate("document.querySelector('#bV').click()"); C[G.index(quien)].close(); ve('si uno cierra el juego, el otro se entera', hasta(B, "juego.api.SALA.vista==='corte'||/ya salió/.test(document.body.textContent)", 45))
print('fallas', len(mal), mal or '', 'errores', log[:5]); b.close(); p.stop(); sys.exit(bool(mal or log))
