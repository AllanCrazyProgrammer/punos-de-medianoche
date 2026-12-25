"""Mide la mezcla del navegador desde el evento de contacto, sin altavoces ni micrófono."""
from statistics import median

from playwright.sync_api import sync_playwright
from juega import BANDERAS, TODOS, direccion


PRUEBA = """
async ([ids, hz, sintesis]) => {
  const A = await import('./js/audio.js'), S = A.S;
  const casos = [];
  for (const de of ids) for (const a of ids) if (de !== a) {
    for (const [tipo, fuerza] of Object.entries({jab:.45, cuerpo:.55, gancho:.95, upper:1.35, bloqueo:.5})) {
      casos.push({de, a, tipo, fuerza});
    }
  }

  // Una pausa del reloj de audio por choque. Se mide al final de la cadena
  // de mezcla y se deja sitio para que el impacto anterior se extinga.
  const paso = Math.ceil(.8 * hz / 128) * 128;
  const c = new OfflineAudioContext(2, paso * (casos.length + 1), hz);
  window.AudioContext = function() { return c; };
  let semilla = 371;
  Math.random = () => (semilla = (Math.imul(semilla, 1664525) + 1013904223) >>> 0) / 4294967296;
  A.unlock();
  await A.efectos();
  const inicio = AudioBufferSourceNode.prototype.start;
  let actual;
  AudioBufferSourceNode.prototype.start = function(t) {
    if (actual && this.buffer?.duration > 10) {
      if (t > c.currentTime + .001) throw Error('Capa atrasada en ' + JSON.stringify(actual));
      actual.capas++;
    }
    return inicio.apply(this, arguments);
  };
  const pausas = casos.map((_, i) => c.suspend((i + 1) * paso / hz));
  const salida = c.startRendering();
  for (const [i, caso] of casos.entries()) {
    await pausas[i];
    const {de, a, tipo, fuerza} = caso, mano = i % 2 ? 'R' : 'L';
    actual = caso;
    caso.capas = 0;
    caso.inicio = Math.round(c.currentTime * hz);
    if (tipo === 'bloqueo') S.block(de, mano, 'gancho', a);
    else {
      S.punch(fuerza, tipo === 'cuerpo', tipo, de, a, mano === 'L' ? -1 : 1);
      S.capa(de, Math.min(fuerza, 1.3), tipo, mano);
    }
    if (sintesis ? caso.capas !== 0 : caso.capas < 2) throw Error('Capas de contacto incorrectas ' + JSON.stringify(caso));
    actual = null;
    c.resume();
  }

  const mezcla = await salida, izq = mezcla.getChannelData(0), der = mezcla.getChannelData(1);
  for (const caso of casos) {
    // Ventanas de 3 ms, durante los primeros 240 ms. Un clic aislado
    // antes del golpe no basta para dar por bueno el ataque.
    const energia = [];
    for (let n = 0; n < 80; n++) {
      let suma = 0;
      const a = caso.inicio + Math.round(n * .003 * hz);
      const b = caso.inicio + Math.round((n + 1) * .003 * hz);
      for (let j = a; j < b; j++) {
        suma += izq[j] ** 2 + der[j] ** 2;
        if (Math.max(Math.abs(izq[j]), Math.abs(der[j])) >= 1) throw Error('Saturación ' + JSON.stringify(caso));
      }
      energia.push(Math.sqrt(suma / (2 * (b - a))));
    }
    const max = Math.max(...energia);
    caso.ataque = 3 * energia.findIndex(x => x >= .6 * max);
    caso.pico = 3 * energia.indexOf(max);
    if (!(max > .05) || caso.ataque > 15) throw Error('Ataque débil o tardío ' + JSON.stringify(caso));
  }
  return casos;
}
"""


def prueba():
    with sync_playwright() as p:
        navegador = p.chromium.launch(channel='chrome', args=BANDERAS)
        try:
            # Un golpe puede llegar cuando aún se están descargando los bancos.
            for hz, faltan in [(44100, ()), (48000, ()), (48000, ('combate',)),
                               (48000, ('combate', 'ring', 'efectos'))]:
                pagina = navegador.new_page()
                for banco in faltan:
                    pagina.route(f'**/assets/{banco}.mp3', lambda ruta: ruta.abort())
                pagina.goto(direccion() + '/licencias.txt')
                casos = pagina.evaluate(PRUEBA, [TODOS, hz, 'efectos' in faltan])
                assert len(casos) == 210
                picos = [c['pico'] for c in casos]
                assert median(picos) <= 12, median(picos)
                modo = 'sin ' + ', '.join(faltan) if faltan else 'mezcla completa'
                print(hz, 'Hz,', modo, len(casos), 'impactos, mediana del pico', median(picos),
                      'ms, ataque más tardío', max(c['ataque'] for c in casos), 'ms')
                pagina.close()
        finally:
            navegador.close()


if __name__ == '__main__':
    prueba()
