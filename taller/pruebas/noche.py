"""Noches sin fin completas con el piloto automático.

    python3 noche.py [monstruo] [puntería] [noches] [combos] [nivel] [tope de rivales]
"""
import sys, time
from juega import AQUI, Juego
a = sys.argv[1:] + [None] * 6
yo = a[0] or 'lobo'; ps = [float(x) for x in (a[1] or '.7').split(',')]; reps = int(a[2] or 1); usa = float(a[3] or .6); nivel = a[4] or 'normal'; tope = int(a[5] or 25)
PILOTO = open(AQUI + 'piloto.js').read()
j = Juego(320, 180, cal='baja'); j.trae(_C='golpes.COMBOS', _P='premios')
j.js(f"juego.api.prog().elegido='{yo}';juego.api.prog().aj.nivel='{nivel}';juego.api.prog().vence={{lobo:{{momia:1}}}}")
for p in ps:
    for k in range(reps):
        t0 = time.time(); j.js("juego.api.MT.noche().then(()=>0)"); j.js("document.querySelector('#b1').click()"); L = []
        for n in range(tope):
            j.g.wait_for_function("juego.f&&juego.pan==='pelea'&&juego.f.fase!=='fin'", timeout=170000)
            o = j.g.evaluate(PILOTO, [p, usa, 1]); f = o['fin']; g = f and f['g']; L.append(f"{o['tc']}s/{o['hpJ']}{'' if g else 'X'}{o['F']['mal'] or ''}{'' if f else ' SIN FIN'}")
            if not g: break
            j.js("document.querySelector('#b1').click()")
        print(yo, f'puntería {p}: {n + 1 if g else n} rivales', ' '.join(L), j.js("()=>(document.querySelector('.fin h2')||{}).textContent||''"), f'[{time.time() - t0:.0f} s]', flush=True)
        j.js("()=>{const b=document.querySelector('#b2');b&&b.click()}"); j.g.wait_for_timeout(300)
print('fallas', len(j.errores())); j.fin()
