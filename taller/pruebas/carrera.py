"""Peleas completas de carrera con el piloto automático.

    python3 carrera.py [monstruos] [rivales] [puntería] [repeticiones] [combos] [reglas] [nivel]
    python3 carrera.py lobo,umbra tizon,momia .5,.8 2 .6
"""
import json, sys, time
from juega import AQUI, TODOS, Juego
a = sys.argv[1:] + [None] * 7
yos = a[0].split(',') if a[0] else ['lobo']; rivs = a[1].split(',') if a[1] else TODOS; ps = [float(x) for x in (a[2] or '.6').split(',')]; reps = int(a[3] or 1); usa = float(a[4] or .6); reglas = (a[5] or '').split(','); nivel = a[6] or 'normal'
PILOTO = open(AQUI + 'piloto.js').read(); mal = 0
j = Juego(320, 180, cal='baja'); j.trae(_C='golpes.COMBOS', _P='premios')
for yo in yos:
    j.js(f"juego.api.prog().elegido='{yo}';juego.api.prog().aj.nivel='{nivel}'")
    for r in rivs:
        if r == yo: continue
        for q in reglas:
            op = '{}' if not q else ("{modo:'noche',nN:%s,breve:1,reglas:_P.reglaNoche(%s)}" % (q[5:], q[5:]) if q.startswith('noche') else "{modo:'dia',q:'%s',f:'2026-12-22',reglas:_P.REGLAS.%s.rg}" % (q, q))
            for p in ps:
                for k in range(reps):
                    t0 = time.time(); j.pelea(r, op)
                    try: o = j.g.evaluate(PILOTO, [p, usa, 0])
                    except Exception as e: mal += 1; print('MAL', yo, r, q, p, str(e)[:900]); continue
                    s, F, f = o['st'], o['F'], o['fin']; mal += bool(F['mal'] or not f)
                    print(yo, 'contra', r, q or nivel, f'puntería {p}:', ('gana' if f['g'] else 'pierde') + ' por ' + f['por'] if f else 'NO TERMINÓ', f"en {o['t']} s, vida {o['hpJ']}, caídas {o['cJ']}-{o['cR']}, furias {F['ent']} ({F['rot']} rotas), combo más largo {s['maxCombo']}, golpes recibidos {s['recibidos']}, remates", json.dumps(s['rem'], ensure_ascii=False).replace('"', ''), F['mal'] or '', f'[{time.time() - t0:.0f} s]', flush=True)
print('fallas', mal + len(j.errores())); j.fin(); sys.exit(bool(mal))
