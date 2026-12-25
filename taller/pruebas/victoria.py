"""Victoria de Vukán como jugador, rival y campeón, con el audio real de Web Audio."""
from juega import Juego, avance

INICIO = """
async () => {
  A.unlock();
  A.volume(0, .9, 0);
  A.music(null);
  await A.efectos();
  window.voces = [];
  window.cortes = 0;
  const inicio = AudioBufferSourceNode.prototype.start;
  const parar = AudioBufferSourceNode.prototype.stop;
  AudioBufferSourceNode.prototype.stop = function(...args) {
    if (voces.some(v => v.fuente === this)) window.cortes++;
    return parar.apply(this, args);
  };
  AudioBufferSourceNode.prototype.start = function(...args) {
    if (this.buffer && this.buffer.duration > 7 && this.buffer.duration < 7.2) {
      voces.push({ t: (juego.api.solo || (juego.f.gana ? juego.f.aJ : juego.f.aR)).mt,
                   ritmo: this.playbackRate.value, fuente: this });
    }
    return inicio.apply(this, args);
  };
  window.seguimiento = () => {
    const { THREE, cam, solo } = juego.api;
    const a = solo || (juego.f.gana ? juego.f.aJ : juego.f.aR);
    const cabeza = a.ch.bones.head;
    const lente = cabeza.worldToLocal(cam.c.position.clone()).add(cabeza.userData.h);
    const ojos = a.cara.k.ojos.map(({ u }) => {
      const q = new THREE.Quaternion().fromArray(u.uOjQ.value.toArray());
      const eje = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
      return eje.dot(lente.clone().sub(u.uOjC.value).normalize());
    });
    const p = a.headC().project(cam.c);
    return a.move === V.victoriaVukan && Math.abs(p.x) < .9 && Math.abs(p.y) < .75 &&
           ojos.length === 2 && ojos.every(d => d > .99999);
  };
}
"""


def fin(j, gana, motivo, fps):
    yo, rival = ('lobo', 'momia') if gana else ('momia', 'lobo')
    j.js(f"juego.api.prog().elegido = '{yo}'")
    j.pelea(rival, "{practica:'libre'}")
    assert j.js('juego.f.aJ.root.visible && juego.f.aR.root.visible')
    assert j.js('A.preparaAullido()')
    j.g.evaluate("""([gana, por]) => {
      window.f = juego.f;
      window.a = gana ? f.aJ : f.aR;
      voces.length = 0;
      f.practica = null;
      f.cn = por === 'nocaut' ? 10 : 0;
      f.final(gana, por);
    }""", [gana, motivo])
    def paso(t):
        j.paso(t, 1 / fps)

    paso(1.8)
    assert j.js('a.move === V.victoriaVukan && a.tmp[f.K.hpit] > 10 && !voces.length')
    paso(2.1)
    assert j.js("a.tmp[f.K.hpit] < -50 && a.tmp[f.K.jaw] > 22")
    assert j.js("a.root.visible && !(f.gana ? f.aR : f.aJ).root.visible")
    assert j.js("voces.length === 1 && Math.abs(voces[0].t - V.RESPIRO) < .045 && voces[0].ritmo === 1")
    assert j.js("!!document.querySelector('#pant.aullido .fin #b1')")
    paso(2)
    assert j.js("a.tmp[f.K.hpit] < -58 && a.tmp[f.K.jaw] > 25")
    paso(3.5)
    assert j.js('seguimiento() && a.tmp[f.K.jaw] < 4')
    for _ in range(3):
        paso(2.5)
        assert j.js('seguimiento() && voces.length === 1')
    print(yo, 'contra', rival, motivo, fps, 'FPS')


def prueba():
    j = Juego(1280, 720, ls=avance(aj={'cal': 'media', 'mus': 0, 'son': 90, 'loc': 0}))
    try:
        j.trae(A='audio', V='vukan')
        j.js(INICIO)
        fin(j, True, 'nocaut', 60)
        j.g.set_viewport_size({'width': 390, 'height': 844})
        j.js('juego.api.talla()')
        fin(j, False, 'decision', 30)
        j.js('juego.api.gloria("lobo")')
        j.js("voces.length = 0")
        j.paso(10)
        assert j.js('seguimiento() && voces.length === 1')
        j.js('juego.api.prog().elegido = "momia"')
        j.pelea('lobo', "{practica:'libre'}")
        j.js("voces.length = 0")
        j.js("juego.f.practica = null; juego.f.final(true, 'decision')")
        j.paso(9)
        assert j.js("!voces.length && !document.querySelector('#pant.aullido')")
        # Salir en mitad de la toma debe apagar la voz al cambiar de pantalla.
        j.js('juego.api.gloria("lobo")')
        j.paso(3.6)
        antes = j.js('cortes')
        assert j.js('voces.length === 1')
        j.js("document.querySelector('#pant #b2').click()")
        j.g.wait_for_function("juego.pan === 'titulo' && juego.api.solo.move !== V.victoriaVukan")
        assert j.js('cortes') == antes + 1
        j.js('A.volume(0,0,0); A.S.victoriaLobo()')
        assert j.js('voces.length === 1')
        assert not j.errores(), j.errores()
        print('Comprobados el campeonato, otro ganador, la salida temprana y el silencio')
    finally:
        j.fin()


if __name__ == '__main__':
    prueba()
