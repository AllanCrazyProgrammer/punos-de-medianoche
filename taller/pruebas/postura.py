"""Mide la trayectoria de los brazos a 60 Hz y comprueba el desgaste.

    python3 taller/pruebas/postura.py --todos
    python3 taller/pruebas/postura.py --todos --raiz ../version-anterior

Con otra raíz solo se miden los recorridos, para comparar versiones.
"""
import argparse
from itertools import permutations
import json
from pathlib import Path

from juega import BANDERAS, CLAVE, RAIZ, TODOS, aisla_azar, avance, sirve, sync_playwright


PRUEBA = """
async ([yo, rival, n, medir]) => {
  const azar = s => () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  const seed = 718513 + n;
  // El ritmo del balanceo y los apoyos no deben depender del orden de carga.
  window.azarRing = {
    actor:azar(seed), fight:azar(seed ^ 0x7528a92f), furia:azar(seed ^ 0x19088277),
    cara:azar(seed ^ 0x60a61071), jinete:azar(seed ^ 0x39743a85)
  };
  Math.random = azar(seed);
  juego.api.prog().elegido = yo;
  await juego.api.prepara(rival, {practica:'libre'});
  Math.random = azar(seed ^ 0x162c0475);
  const f = juego.f, { J, R, aJ, aR, K } = f;
  if (f.idJ !== yo || f.idR !== rival) throw Error('Pareja equivocada');
  if (!medir && f.estrategia) throw Error('La práctica no debe usar la IA adaptativa');
  const dt = 1/60, paso = () => juego.avanza(dt), lados = ['L', 'R'];
  const medidas = { poses:0, cerca:0, saltos:0, bajo:0, upper:0, bajan:0 };
  const v = aJ.world('head'), p = v.clone(), cara = v.clone();
  // Prueba conservadora de proximidad, no colisión exacta de las mallas.
  // Los radios se normalizan a la escala del esqueleto, en ambas esquinas.
  function cerca(a) {
    const {s, wp:w, puno:g, cal} = a.rig;
    const eje = v.subVectors(w.spine3, w.spine1), d = eje.lengthSq();
    cara.copy(cal ? cal.x : w.head);
    if (!cal) cara.y += .10 * s;
    for (const sd of lados) {
      const otro = g[sd === 'L' ? 'R' : 'L'];
      for (let j=-1; j<=4; j++) {
        const guante = j < 0;
        if (guante) p.copy(g[sd]);
        else p.copy(w['farm'+sd]).lerp(w['hand'+sd], j/4);
        if (p.distanceTo(otro) < (guante ? .13 : .102) * s) return true;
        if ((!cal || sd === 'R') && p.distanceTo(cara) < (guante ? .17 : .125) * s) return true;
        p.sub(w.spine1);
        p.addScaledVector(eje, -Math.max(0, Math.min(1, p.dot(eje) / d)));
        if (p.length() < (guante ? .18 : .145) * s) return true;
      }
    }
    return false;
  }
  function muestra(a) {
    const {s, k, wp, puno} = a.rig;
    if (!a.tmp.every(Number.isFinite)) throw Error('Pose no finita');
    medidas.poses++;
    if (cerca(a)) medidas.cerca++;
    let salto = false, bajo = false;
    for (const sd of lados) {
      const {codo, guante} = a.anterior[sd];
      const e = wp['farm'+sd], g = puno[sd];
      if (codo.distanceTo(e) > .22 * s || guante.distanceTo(g) > .33 * s) salto = true;
      codo.copy(e); guante.copy(g);
      if (a.world('toe'+sd, p).y < -.005 * s * k) bajo = true;
    }
    if (salto) medidas.saltos++;
    if (bajo) medidas.bajo++;
  }
  const golpes = {jab:'rDirecto', gancho:'rGancho', cuerpo:'rCuerpo', upper:'rUpper'};
  for (const lado of [-1,1]) for (const cpu of [false,true]) for (const tapa of [false,true])
  for (const [tipo,m] of Object.entries(golpes)) {
    const bajo = tipo === 'cuerpo', a = cpu ? aR : aJ;
    f.input('guardia',false); f.setJ('libre'); f.setR('espera'); f.tapaT = 0;
    Object.assign(J,{lado:-lado, sec:[], st:100, hp:J.max, inv:0, cansado:0});
    Object.assign(R,{espera:90, hp:R.max, guardia:bajo===tapa?'baja':'alta', sinG:0, cola:[]});
    for (const h of [f.hJ,f.hR]) { h.x.fill(0); h.n.fill(0); h.o.fill(0); }
    f.poseGuardia();
    for (let i=0; i<75; i++) paso();
    for (const b of [aJ,aR]) {
      b.anterior = {};
      for (const sd of lados) b.anterior[sd] = {
        codo:b.rig.wp['farm'+sd].clone(), guante:b.rig.puno[sd].clone()
      };
    }
    if (cpu) {
      if (tapa) f.input('guardia',true);
      f.lanza({m,w:.84,d:16,b:.16,e:m==='rGancho'?'D':'LR',o:1.3,n:4,s:lado,low:bajo});
    } else { f.input(tipo,true); f.input(tipo,false); }
    const inicio = cpu ? Math.ceil(.84/dt) + Math.ceil((R.mv.hit-R.mv.wind)/dt) : Math.ceil(J.hitT/dt);
    // El contador nominal fija el tamaño de la muestra. Para medir la subida
    // detener la traza en el impacto resuelto, incluso si cae un cuadro más tarde.
    const y = [], defensor = cpu ? J : R, previo = defensor.impacto;
    let contacto = false;
    for (let i=0; i<inicio+42; i++) {
      paso(); muestra(aJ); muestra(aR);
      if (!tapa && tipo==='upper' && !contacto) {
        const sd = cpu ? R.sd : J.hd;
        const g = a.move?.g ? a.headC() : a.puno(sd);
        if (a.move?.both) g.lerp(a.puno(sd==='R'?'L':'R'),.5);
        y.push(g.y);
        contacto = defensor.impacto !== previo;
      }
    }
    if (y.length) {
      if (!contacto || y.length < 4) throw Error('Upper sin contacto medible');
      medidas.upper++;
      if (!(y.at(-1) > y.at(-4))) medidas.bajan++;
    }
  }
  if (medir) return medidas;
  // Tras recuperar el aguante los puños vuelven a su altura. Estando
  // exhausto también se puede bloquear, y el cansancio no reduce la vida.
  f.input('guardia',false); f.setJ('libre'); f.setR('espera'); R.espera = 90;
  J.hp = J.max; J.st = 100; J.cansado = 0; J.ultAt = f.t + 8;
  const media = () => {
    let total = 0;
    for (let i=0; i<120; i++) { paso(); if (i>=60) total += aJ.tmp[K.py]; }
    return total/60;
  };
  const fresco = media();
  J.st = 0;
  const cansado = media();
  if (!(cansado < fresco-.02 && aJ.postura.fatiga > .9)) throw Error('No se agota');
  f.input('guardia',true);
  for (let i=0; i<30; i++) paso();
  if (aJ.tpK < .95 || J.hp !== J.max) throw Error('Guardia cansada');
  f.input('guardia',false); J.st = 100;
  if (!(media() > cansado+.02 && aJ.postura.fatiga < .05)) throw Error('No recupera el aire');
  for (const h of [f.hJ,f.hR]) { h.x.fill(0); h.n.fill(0); h.o.fill(0); }
  J.hp = J.max*.35; R.hp = R.max*.35;
  f.hJ.golpe('T',.40); f.hR.golpe('L',.40);
  for (let i=0; i<60; i++) paso();
  if (aJ.postura.costado < .5 || aJ.postura.cara > .1 || aR.postura.lado < .3)
    throw Error('No distingue costado y mejilla');
  if (yo === 'tizon') {
    // Los aros reaccionan a la vida. Un único golpe o una recuperación
    // cambian varias mallas a la vez sin sumar sus sonidos en un solo cuadro.
    const jin = aJ.jin, son = jin.son, eventos = [];
    jin.fija(7);
    jin.son = { apaga: n=>eventos.push(-n), prende: n=>eventos.push(n) };
    try {
      jin.fija(3); jin.fija(3);
      if (jin.vivos.length !== 3 || eventos.join() !== '-3') throw Error('Aros al recibir daño');
      jin.fija(7);
      if (jin.vivos.length !== 7 || eventos.join() !== '-3,6') throw Error('Aros al recuperar vida');
    } finally { jin.son = son; }
  }
  return medidas;
}
"""


def prueba(args):
    raiz = (args.raiz or Path(RAIZ)).resolve()
    url = sirve(str(raiz))
    datos = avance(aj=dict(cal='baja', mus=0, son=0, loc=0, vibra=0, pistas=0, calma=0))
    totales, errores, muestras = {}, [], []
    with sync_playwright() as pw:
        chrome = pw.chromium.launch(channel='chrome', args=BANDERAS)
        try:
            g = chrome.new_page(viewport=dict(width=480, height=320))
            g.add_init_script(f'window.WebSocket=undefined; localStorage.setItem({json.dumps(CLAVE)}, {json.dumps(datos)})')
            g.on('pageerror', lambda e: errores.append(str(e)))
            aisla_azar(g, raiz, url, ('actor', 'fight', 'furia', 'cara', 'jinete'))
            g.goto(url + '/index.html')
            g.wait_for_function('window.juego?.listo', timeout=120000)
            g.evaluate('juego.manual=true; juego.api.pipe.render=()=>{}; juego.api.pipe.calienta=async()=>{}')
            for n, (yo, rival) in enumerate(permutations(TODOS, 2)):
                muestra = TODOS[(TODOS.index(yo)+1) % len(TODOS)] == rival
                if not args.todos and not muestra:
                    continue
                caso = [yo, rival, n, bool(args.raiz)]
                r = g.evaluate(PRUEBA, caso)
                if args.repetir and muestra:
                    muestras.append((caso, r))
                print(yo, rival, r, flush=True)
                for k, x in r.items():
                    totales[k] = totales.get(k, 0) + x
            for caso, esperado in reversed(muestras):
                repetido = g.evaluate(PRUEBA, caso)
                cambios = [k for k in esperado if esperado[k] != repetido[k]]
                if cambios:
                    errores.append([caso[:2], 'La misma semilla dio otro resultado', cambios])
            if muestras and not errores:
                print('Cruces reproducidos en orden inverso', len(muestras))
        finally:
            chrome.close()
    print('Totales', totales)
    assert not errores, errores
    if not args.raiz:
        assert totales['upper'] == (168 if args.todos else 28)
        assert not totales['bajan'] and not totales['bajo']
        # Menos de una alerta de proximidad por cada 4.000 posturas. Los
        # guantes pueden acercarse al cubrir la cara o lanzar un golpe doble.
        assert totales['cerca'] < totales['poses'] / 4000
        assert totales['saltos'] < totales['poses'] * .008


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--todos', action='store_true')
    parser.add_argument('--repetir', action='store_true', help='Verificar de nuevo un cruce por jugador en orden inverso')
    parser.add_argument('--raiz', type=Path)
    prueba(parser.parse_args())
