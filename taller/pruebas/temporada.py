"""Peleas completas con los siete luchadores, las tres dificultades y diez estilos de piloto.

    python3 taller/pruebas/temporada.py
    python3 taller/pruebas/temporada.py --raiz ../otra-copia --salida taller/salida/antes.jsonl
"""
import argparse
import json
from itertools import permutations
from pathlib import Path
import time

from juega import AQUI, BANDERAS, CLAVE, RAIZ, SALIDA, TODOS, aisla_azar, avance, sirve, sync_playwright

NIVELES = ('suave', 'normal', 'brutal')
# Probabilidades de elegir bien la defensa y de buscar un combo en una apertura.
PERFILES = ((.10, .15), (.15, .80), (.25, .25), (.30, .70), (.40, .10),
            (.45, .70), (.55, .45), (.65, .75), (.75, .25), (.90, .95))
PILOTO = Path(AQUI, 'piloto.js').read_text()
INICIO = """
async () => {
  juego.manual = true;
  window._C = (await import('./js/golpes.js')).COMBOS;
  window._P = await import('./js/premios.js');
  // Conservar simulación, esqueletos, IK, cámara y repeticiones. No medir
  // FPS gráficos en esta pasada sin dibujo ni compilación de shaders.
  juego.api.pipe.calienta = async () => {};
  juego.api.pipe.render = () => {};
  window.piloto = (
""" + PILOTO + """
  );
}
"""

CORRE = """
async ([yo, rival, nivel, defensa, combos, semilla]) => {
  const azar = s => () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  window.azarRing = {
    fight: azar(semilla ^ 0x7528a92f),
    furia: azar(semilla ^ 0x19088277),
    estrategia: azar(semilla ^ 0x3ec6629b)
  };
  const prog = juego.api.prog();
  prog.elegido = yo;
  prog.aj.nivel = nivel;
  Math.random = azar(semilla);
  const previa = juego.f;
  await juego.api.prepara(rival);
  const f = juego.f;
  if (!f || previa === f || f.idJ !== yo || f.idR !== rival || f.nivel !== nivel)
    throw Error('No se inició el cruce pedido');
  const planes = [], intermedias = [], ataques = [], guardias = [], zonas = [];
  // Registrar las decisiones completas, sin contar cada puño de una
  // ráfaga como una decisión nueva. Furia y poderes tienen otra lógica.
  const plan = f.planea, sigue = f.siguiente, lanza = f.lanza, golpe = f.impacto;
  let normal = false, especiales = 0;
  for (const [fuente, nombre] of [[f.fu, 'plan'], [f, 'especialR']]) {
    const original = fuente[nombre];
    fuente[nombre] = function(...args) {
      especiales++;
      return original.apply(this, args);
    };
  }
  f.planea = function() {
    normal = !f.fu.on;
    try { return plan.call(this); } finally { normal = false; }
  };
  f.siguiente = function() {
    if (normal && !this.fu.on && this.R.cola.length) {
      const nombre = a => [a.finta ? 'finta' : a.sp || a.m, a.s ?? ''].join('');
      planes.push([this.R.fase, this.R.cola.map(nombre).join('/')]);
      // Contar por separado las series de furia y los poderes intermedios.
      intermedias.push(especiales);
      especiales = 0;
    }
    return sigue.call(this);
  };
  f.lanza = function(a) {
    ataques.push(a.finta ? 'finta' : a.sp || a.m);
    if (!a.poder && !this.fu.on) guardias.push(this.R.guardia);
    return lanza.call(this, a);
  };
  f.impacto = function(def, tipo, ...args) {
    if (def === this.R) zonas.push(tipo);
    return golpe.call(this, def, tipo, ...args);
  };
  Math.random = azar(semilla ^ 0x162c0475);
  const t = performance.now();
  const o = piloto([defensa, combos, 0, azar(semilla ^ 0xac1e9627)]);
  const ms = Math.round(performance.now() - t), errores = [...o.F.mal];
  const { fin, st } = o, rep = f.repeticion;
  if (!fin || f.fase !== 'fin') errores.push('sin final');
  if (fin?.por === 'nocaut' && (!rep.lista || !rep.caida?.impacto)) errores.push('sin repetición');
  if (![f.J.hp, f.R.hp, st.tiempo, f.J.st].every(Number.isFinite)) errores.push('valor no finito');
  if (f.J.hp < 0 || f.R.hp < 0 || f.J.hp > f.J.max + .001 || f.R.hp > f.R.max + .001) errores.push('vida');
  if (![f.aJ,f.aR].every(a => a.tmp.every(Number.isFinite))) errores.push('postura');
  return {gana:fin?.g, por:fin?.por, tiempo:st.tiempo, segundos:o.t, asaltos:o.as, caidas:[o.cJ,o.cR],
    hp:[f.J.hp,f.R.hp], golpes:st.golpes, recibidos:st.recibidos, contras:st.contras, combos:st.combos,
    cansa:st.cans, furia:o.F.ent, perfectos:st.perfectos, bloqueos:st.paradas,
    ko:rep.caida?.impacto?.poder || rep.caida?.impacto?.tipo, planes, intermedias, ataques, guardias, zonas, ms, errores};
}
"""


def cruces():
    for k, (yo, rival) in enumerate(permutations(TODOS, 2)):
        for nivel in NIVELES:
            for i, (defensa, combos) in enumerate(PERFILES):
                # Una misma semilla para el mismo emparejamiento en los tres niveles.
                yield yo, rival, nivel, i, defensa, combos, 20261226 + 101 * k + i


def prueba(args):
    ruta = args.salida
    ruta.parent.mkdir(parents=True, exist_ok=True)
    url = sirve(str(args.raiz.resolve()))
    guardado = avance(aj=dict(cal='baja', mus=0, son=0, loc=0, vibra=0, pistas=0, calma=0))
    errores, muestras = [], {}
    inicio = time.monotonic()
    combates = [c for c in cruces() if (not args.yo or c[0] == args.yo)
                and (not args.rival or c[1] == args.rival) and (not args.nivel or c[2] == args.nivel)]
    if not combates:
        raise SystemExit('Selecciona contrincantes distintos.')
    with sync_playwright() as pw, ruta.open('w') as out:
        navegador = pw.chromium.launch(channel='chrome', args=BANDERAS)
        try:
            g = navegador.new_page(viewport=dict(width=480, height=320))
            g.add_init_script(f'window.WebSocket=undefined; localStorage.setItem({json.dumps(CLAVE)},{json.dumps(guardado)})')
            g.on('pageerror', lambda e: errores.append(str(e)))
            aisla_azar(g, args.raiz, url, ('fight', 'furia', 'estrategia'))
            g.goto(url + '/index.html')
            g.wait_for_function('window.juego?.listo', timeout=120000)
            g.evaluate(INICIO)
            for n, (yo, rival, nivel, i, p, combos, semilla) in enumerate(combates, 1):
                datos = dict(yo=yo, rival=rival, nivel=nivel, perfil=i, defensa=p, busca=combos, semilla=semilla)
                try:
                    caso = [yo, rival, nivel, p, combos, semilla]
                    ronda = g.evaluate(CORRE, caso)
                    datos.update(ronda)
                    if args.repetir and yo not in muestras:
                        muestras[yo] = (caso, ronda)
                except Exception as e:
                    datos['errores'] = [str(e)[:750]]
                if datos['errores']:
                    errores.append([yo, rival, nivel, i, datos['errores']])
                    print(errores[-1], flush=True)
                print(json.dumps(datos, ensure_ascii=False, separators=(',', ':')), file=out, flush=True)
                if n % len(PERFILES) == 0:
                    print(f'{n}/{len(combates)} {yo} vs {rival} {nivel} · {len(errores)} errores · '
                          f'{time.monotonic()-inicio:.0f} s', flush=True)
                if len(errores) >= 12:
                    break
            if muestras and not errores:
                for caso, ronda in reversed(list(muestras.values())):
                    otra = g.evaluate(CORRE, caso)
                    cambios = [k for k in ronda if k != 'ms' and otra.get(k) != ronda[k]]
                    if cambios:
                        errores.append([caso, 'La misma semilla dio otro resultado', cambios])
                if not errores:
                    print('Peleas reproducidas en orden inverso', len(muestras), flush=True)
        finally:
            navegador.close()
    if errores:
        raise SystemExit(str(errores[:3]))
    print('Completadas', len(combates), 'peleas en', ruta)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--raiz', type=Path, default=Path(RAIZ))
    parser.add_argument('--salida', type=Path, default=Path(SALIDA, 'temporada.jsonl'))
    parser.add_argument('--yo', choices=TODOS)
    parser.add_argument('--rival', choices=TODOS)
    parser.add_argument('--nivel', choices=NIVELES)
    parser.add_argument('--repetir', action='store_true',
                        help='Repite al final la primera pelea de cada jugador y compara todos los datos salvo el tiempo de cálculo.')
    prueba(parser.parse_args())
