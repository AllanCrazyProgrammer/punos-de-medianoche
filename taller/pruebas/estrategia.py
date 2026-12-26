"""Comprueba los ataques que puede elegir cada rival y el olvido de hábitos."""
import json

from juega import BANDERAS, CLAVE, avance, sirve, sync_playwright


PRUEBA = """
async () => {
  const { Estrategia } = await import('/js/estrategia.js');
  const { CHARS } = await import('/js/chars.js');
  const { FURIA } = await import('/js/furia.js');
  const resultados = [], rnd = Math.random;
  // Fase, hábito observado y grupo de series cuya probabilidad debe aumentar.
  const perfiles = {
    lobo: [0, 'agacha', p => p.length > 1],
    momia: [0, 'ataca', p => p[0].m === 'rGancho'],
    galvano: [0, 'guardia', p => p.some(g => g.b >= 1)],
    farol: [0, 'ataca', p => p[0].finta],
    vesperia: [0, 'guardia', p => p[0].sp === 'bruma' || p.length > 1],
    umbra: [1, 'ataca', p => p[0].sp === 'bruma' || p[0].finta],
    tizon: [1, 'esquiva', p => p.some(g => g.sp === 'regresa')]
  };
  const remates = {momia:'estatua', farol:'destello', umbra:'sombras', tizon:'cabalgata'};
  try {
    for (const [id, c] of Object.entries(CHARS)) {
      const opciones = [...c.rival.pat, FURIA[id].pat];
      const inicial = JSON.stringify(opciones);
      const exige = (ok, que) => { if (!ok) throw Error(id + ' ' + que); };
      const tasas = [], cambios = [];
      const [fase, habito, respuesta] = perfiles[id];
      const porcentaje = ia => {
        const pesos = opciones[fase].map(p => ia.peso(p));
        const suma = valores => valores.reduce((a,b) => a+b, 0);
        return 100 * suma(pesos.filter((_,i) => respuesta(opciones[fase][i]))) / suma(pesos);
      };
      for (const nivel of ['suave', 'normal', 'brutal']) {
        const ia = new Estrategia(id, nivel);
        const observado = new Estrategia(id, nivel);
        const ev = {esquiva:'L', agacha:'D'}[habito];
        for (let i=0; i<4; i++) observado.defensa(i, ev, habito);
        const antes = porcentaje(ia), despues = porcentaje(observado);
        exige(despues > antes, 'el hábito no favorece su respuesta en ' + nivel);
        cambios.push([antes, despues]);
        if (remates[id]) {
          const p = FURIA[id].pat.find(p => p.slice(1).some(g => g.sp === remates[id]));
          exige(p && ia.peso(p) > ia.peso(p.map(g => ({...g, sp:null}))), 'ignora su remate');
        }
        let semilla = 5686;
        Math.random = () => ((semilla = (Math.imul(semilla, 1664525) + 1013904223) >>> 0) / 4294967296);
        let t = 0;
        for (const lista of opciones) {
          const vistos = new Set();
          let prev;
          for (let i=0; i<500; i++) {
            const ev = [null, 'D', 'R', 'L'][i%4];
            ia.defensa(++t, ev, i%5 ? 'libre' : 'guardia');
            const serie = ia.elige(t, lista);
            const k = lista.findIndex(p => JSON.stringify(p) === JSON.stringify(serie));
            exige(k >= 0, 'serie inventada');
            exige(prev !== k, 'repetición consecutiva');
            prev = k;
            vistos.add(k);
            serie[0].w = 999;
          }
          exige(vistos.size === lista.length, 'serie inaccesible');
        }
        exige(JSON.stringify(opciones) === inicial, 'mutación de las fichas');
        const leer = (tipo, ev) => {
          const r = new Estrategia(id, nivel);
          for (let i=0; i<6; i++) {
            r.recibe(i, tipo);
            r.defensa(i, ev, 'libre');
          }
          return r;
        };
        const alta = leer('jab', 'L'), baja = leer('cuerpo', 'D');
        const barrido = [{m:'rGancho',e:'D'}], recto = [{m:'rDirecto',e:'LR'}];
        exige(alta.peso(barrido) > baja.peso(barrido), 'no castiga el paso');
        exige(baja.peso(recto) > alta.peso(recto), 'no castiga el agache');
        const prob = (r, t) => {
          let n = 0;
          for (let i=0; i<1000; i++) {
            Math.random = () => (i + .5) / 1000;
            if (r.guardia(t,.62) === 'alta') n++;
          }
          return n;
        };
        const h = prob(alta, 5), b = prob(baja, 5);
        exige(620 < h && h < 870 && 240 < b && b < 620, 'defensa infalible o fija');
        exige(prob(alta,100) === 620 && prob(baja,100) === 620, 'no olvida');
        tasas.push(h-b);
      }
      exige(tasas[0]<tasas[1] && tasas[1]<tasas[2], 'niveles de lectura');
      exige(cambios[0][1] < cambios[1][1] && cambios[1][1] < cambios[2][1], 'adaptación por nivel ' + JSON.stringify(cambios));
      resultados.push([id, opciones.length * 1500, cambios]);
    }
    return resultados;
  } finally {
    Math.random = rnd;
  }
}
"""


def prueba_contactos(g):
    """Un botón por sí solo no cambia la elección de la CPU."""
    g.evaluate("""async () => {
      juego.manual = true;
      juego.api.prog().elegido = 'lobo';
      juego.api.pipe.render = () => {};
      juego.api.pipe.calienta = async () => {};
      await juego.api.prepara('momia', {breve:true});
      const f = juego.f;
      window.paso = (n=1) => { for (let i=0; i<n; i++) juego.avanza(1/60); };
      for (let i=0; i<600 && f.fase!=='pelea'; i++) paso();
      if (!f.estrategia || f.fase!=='pelea') throw Error('No hay rival activo');
      f.R.espera = 90;
      f.R.guardia = 'alta';
      f.poseGuardia();
      paso(30);
    }""")
    g.keyboard.press('l')
    g.evaluate("""() => {
      const f = juego.f, ia = f.estrategia;
      if (f.J.estado !== 'ataca') throw Error('No entró el golpe al cuerpo');
      paso(Math.max(0, Math.ceil(f.J.hitT * 60) - 1));
      if (ia.zona !== 0) throw Error('Lee antes del impacto');
      paso(2);
      if (ia.zona >= 0 || f.R.hp >= f.R.max) throw Error('No registra el golpe al cuerpo');
      paso(85);
      f.lanza({m:'rDirecto',w:.84,d:13,b:.12,e:'LR',o:1.15,n:4,s:1});
    }""")
    g.keyboard.down('w')
    g.evaluate("""() => {
      const f = juego.f, ia = f.estrategia;
      paso(24);
      if (f.J.estado !== 'guardia' || ia.cubre !== 0) throw Error('Lee la tecla de guardia');
      paso(60);
      if (ia.cubre <= 0) throw Error('Ignora el bloqueo resuelto');
    }""")
    g.keyboard.up('w')
    g.evaluate("""async () => {
      const previa = juego.f.estrategia;
      await juego.api.prepara('momia', {breve:true});
      const ia = juego.f.estrategia;
      if (ia === previa || ia.zona || ia.cubre || ia.ultima) throw Error('Arrastra hábitos entre peleas');
      await juego.api.prepara('momia', {practica:'libre'});
      if (juego.f.estrategia) throw Error('Interviene en la práctica');
    }""")
    print('Teclas L y W, contacto, bloqueo y memoria reiniciada')


if __name__ == '__main__':
    url = sirve()
    with sync_playwright() as pw:
        chrome = pw.chromium.launch(channel='chrome', args=BANDERAS)
        try:
            errores = []
            g = chrome.new_page(viewport=dict(width=800, height=450))
            datos = avance(aj=dict(cal='baja', mus=0, son=0, loc=0, vibra=0, pistas=0))
            g.add_init_script(f'window.WebSocket=undefined; localStorage.setItem({json.dumps(CLAVE)}, {json.dumps(datos)})')
            g.on('pageerror', lambda e: errores.append(str(e)))
            g.goto(url + '/index.html')
            g.wait_for_function('window.juego?.listo', timeout=120000)
            res = g.evaluate(PRUEBA)
            prueba_contactos(g)
            assert not errores, errores
            for rival, n, cambios in res:
                base = cambios[0][0]
                tasas = ' '.join(f'{p:.2f}%' for _, p in cambios)
                print(rival, n, 'decisiones', f'{base:.2f}%', '→', tasas)
            print(sum(n for _, n, _ in res), 'series sin repeticiones inmediatas')
        finally:
            chrome.close()
