"""Recorre el juego y revisa que en cada momento suene la canción que toca, también cuando no cargan los archivos."""
import json, sys
from juega import Juego, avance
j = Juego(480, 270, cal='baja', ls=avance(cal='baja', vence={'lobo': {'momia': 1}})); g = j.g; mal = 0; j.trae(_A='audio')
def va(q, t, ms=8000):
    global mal
    try: g.wait_for_function("t=>_A.sonando()===t", arg=t, timeout=ms, polling=100); print('bien', q + ':', t, flush=True)
    except Exception: mal += 1; print('MAL ', q + ': debía sonar', t, 'y suena', j.js('_A.sonando()'), flush=True)
j.js('_A.unlock()'); va('portada', 'titulo')
g.click('#oE'); va('fichas', 'menu'); g.click('#bV'); va('regreso', 'titulo'); g.click('#oN'); va('noche', 'menu'); g.click('#b2'); g.click('#oP'); va('cartelera', 'menu')
def pelea(r):
    j.pelea(r); j.js("()=>{let t=0;const P=juego.api.pipe,r=P.render;P.render=()=>{};while(juego.f.fase!=='pelea'&&t<25){juego.avanza(1/30);t+=1/30}P.render=r}")  # sin dibujar: si no, la página se atora
def acaba(gana):
    j.g.evaluate("g=>juego.f.final(g,'nocaut')", gana); g.wait_for_function("t=>_A.sonando()!==t", arg="x"); g.wait_for_timeout(800)
    if j.js('_A.sonando()') is not None: print('ojo: todavía suena', j.js('_A.sonando()'))
    j.paso(8, 1/30)
pelea('momia'); va('pelea', 'momia'); j.js("_A.furia(-1)"); va('antes de la furia', None); j.js("_A.furia(1)"); va('furia', 'momia!'); j.js("_A.furia(0)"); va('furia rota', 'momia')
j.js("juego.f.fu.entra()"); j.paso(4, 1/30); va('furia de verdad', 'momia!'); acaba(True); va('gana', 'victoria'); va('después de ganar', 'menu', 25000)
for r in ('galvano', 'farol', 'vesperia', 'umbra', 'tizon'): pelea(r); va('pelea', r); j.js('_A.furia(1)'); va('furia', r + '!'); j.js('_A.furia(0)'); va('furia rota', r)
acaba(False); va('pierde', 'derrota'); g.click('#b2'); va('cartelera', 'menu'); j.js("juego.api.prog().elegido='momia'"); pelea('lobo'); va('pelea', 'lobo'); j.js('_A.furia(1)'); va('furia', 'lobo!')
print('fallas', mal + len(j.errores())); j.fin(); sys.exit(bool(mal))
