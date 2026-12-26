"""Victorias de Vukán y Neferkal como jugador, rival y campeón, con Web Audio."""
from juega import Juego, avance

INICIO = """
async () => {
  A.unlock();
  A.volume(0, .9, 0);
  A.music(null);
  await A.efectos();
  window.voces = [];
  window.apoyos = [];
  window.cortes = 0;
  const pisada = A.S.paso;
  A.S.paso = (id, fuerza) => {
    const f = juego.f, a = juego.api.solo || (f?.gana ? f.aJ : f?.aR);
    if (id === 'lobo' && a?.move === V.victoriaVukan) apoyos.push(a.mt);
    return pisada(id, fuerza);
  };
  const inicio = AudioBufferSourceNode.prototype.start;
  const parar = AudioBufferSourceNode.prototype.stop;
  AudioBufferSourceNode.prototype.stop = function(...args) {
    if (voces.some(v => v.fuente === this)) window.cortes++;
    return parar.apply(this, args);
  };
  AudioBufferSourceNode.prototype.start = function(...args) {
    if (this.buffer && this.buffer.duration > 7 && this.buffer.duration < 7.2) {
      voces.push({ t: (juego.api.solo || (juego.f.gana ? juego.f.aJ : juego.f.aR)).mt,
                   ritmo: this.playbackRate.value, fuente: this, inicio: args[1], largo: args[2] });
    }
    return inicio.apply(this, args);
  };
  // En las dos crestas limpias de la vocal, contar ciclos durante 100 ms.
  // Así se detecta también que se haya servido el MP3 anterior desde caché.
  window.tono = t => {
    const b = voces[0].fuente.buffer, x = b.getChannelData(0);
    let ciclos = 0;
    for (let i = Math.round((t - .05) * b.sampleRate); i < (t + .05) * b.sampleRate; i++) {
      if (x[i] < 0 && x[i+1] >= 0) ciclos++;
    }
    return ciclos * 10;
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
    const garras = ['L', 'R'].map(lado => a.puno(lado).project(cam.c));
    const ataque = a.tmp[K.lfz] > .42 && a.tmp[K.lz] > 1 && a.tmp[K.rz] < .6 &&
                   a.tmp[K.spit] > 20 && garras.every(g => Math.abs(g.x) < .94 && Math.abs(g.y) < .8);
    return ataque && a.move === V.victoriaVukan && Math.abs(p.x) < .9 && Math.abs(p.y) < .75 &&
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
      voces.length = apoyos.length = 0;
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
    assert j.js("tono(2.15) > 510 && tono(3.65) > 570 && tono(3.65) < 680")
    assert j.js("!!document.querySelector('#pant.aullido .fin #b1')")
    paso(2)
    assert j.js("a.tmp[f.K.hpit] < -58 && a.tmp[f.K.jaw] > 25")
    paso(3.05)
    assert j.js("a.tmp[K.lfy] > .03 && ['L','R'].every(l => Math.abs(a.puno(l).project(f.cam.c).x) < .82)")
    paso(.45)
    assert j.js('seguimiento() && a.tmp[f.K.jaw] < 4')
    for _ in range(3):
        paso(2.5)
        assert j.js('seguimiento() && voces.length === 1')
    assert j.js("apoyos.length === 1 && Math.abs(apoyos[0] - V.APOYO) < .05")
    print(yo, 'contra', rival, motivo, fps, 'FPS')


def nocaut_neferkal(j, gana, fps):
    yo, rival = ('momia', 'lobo') if gana else ('lobo', 'momia')
    j.js(f"juego.api.prog().elegido = '{yo}'")
    j.pelea(rival, "{practica:'libre'}")
    j.g.evaluate("""([gana, fps]) => {
      const f = juego.f, { J, R, aJ, aR, cam, pipe } = f, a = gana ? aJ : aR;
      const s = a.rig.s * a.rig.k, render = pipe.render;
      function exige(ok, mensaje) {
        if (!ok) throw Error(mensaje + ' a los ' + a.mt.toFixed(3) + ' s');
      }
      voces.length = 0;
      R.sinG = 100; R.espera = 60; f.poseGuardia();
      try {
        pipe.render = () => {};
        for (let i = 0; i < fps; i++) juego.avanza(1 / fps);
        f.practica = null;
        if (gana) {
          R.hp = 1; f.rg.caidasR = 1;
          f.input('upper', true); f.input('upper', false);
        } else {
          J.hp = 1; J.rev = 0;
          f.lanza({ m: 'rGancho', w: .68, d: 30, b: .16, e: 'D', o: 1, n: 3, s: -1 });
        }
        let cuenta = false, alza = false;
        for (let i = 0; i < 17 * fps; i++) {
          juego.avanza(1 / fps);
          const saludo = a.move?.corona;
          if (!saludo && !(a.move?.derribo && a.mt > .33)) continue;
          const izq = a.puno('L'), der = a.puno('R'), cabeza = a.headC();
          exige(izq.distanceTo(der) > .32 * s, 'los guantes se cruzan');
          exige(Math.max(a.rig.sq.L, a.rig.sq.R) < 1.06, 'brazo estirado');
          if (!saludo) { cuenta = true; continue; }
          for (const r of a.ribbons) {
            if (r.oculta) continue;
            for (let n = 1; n < r.n; n++) {
              exige(r.p[n].distanceTo(r.p[n - 1]) < 1.03 * r.seg * s, 'venda estirada');
            }
          }
          alza ||= izq.y > cabeza.y + .20 * s && der.y < cabeza.y;
          for (const p of [cabeza, izq, der]) {
            p.project(cam.c);
            exige(Math.abs(p.x) < .9 && Math.abs(p.y) < .72 && p.z < 1, 'saludo fuera de plano');
          }
          if (a.mt > 3.5) break;
        }
        exige(cuenta && alza && a.move?.corona && a.mt > 3.5 && f.gana === gana, 'saludo incompleto');
        exige(!voces.length && !document.querySelector('#pant.aullido'), 'victoria de otro luchador');
      } finally {
        pipe.render = render;
      }
    }""", [gana, fps])
    print('Nocaut de Neferkal como', 'jugador' if gana else 'rival', fps, 'FPS')


def repite_aullido(j):
    j.js("juego.api.prog().elegido = 'lobo'")
    j.pelea('momia', "{practica:'libre', reglas:{caidasR:1}}")
    j.js("""() => {
      voces.length = 0;
      const f = juego.f, pipe = juego.api.pipe, render = pipe.render;
      try {
        pipe.render = () => {};
        f.R.espera = f.R.sinG = 90;
        f.poseGuardia();
        for (let i=0;i<60;i++) juego.avanza(1/60);
        f.practica = null; f.R.hp = 1; f.input('upper'); f.input('upper', false);
        for (let i=0;i<700 && !document.querySelector('#verNocaut');i++) juego.avanza(1/60);
      } finally { pipe.render = render; }
    }""")
    assert j.js('voces.length === 1 && !!document.querySelector("#verNocaut")')
    # El reloj de Web Audio sigue siendo real aunque se avance el juego a mano.
    j.g.wait_for_function("voces[0].fuente.context.currentTime > .25")
    antes = j.js('cortes')
    j.js("document.querySelector('#verNocaut').click()")
    desde = j.js('juego.f.repeticion.voz')
    assert desde is not None and 0 <= desde < 7
    assert j.js('cortes') == antes + 1
    t = j.js('juego.f.aJ.mt')
    j.paso(1.6)
    assert j.js('juego.f.aJ.mt') == t and j.js('voces.length') == 1
    j.js("document.querySelector('#volverNocaut').click()")
    assert j.js('voces.length === 2 && voces[1].t === juego.f.aJ.mt')
    assert abs(j.js('voces[1].inicio - voces[0].inicio') - desde) < .001
    assert abs(j.js('voces[0].largo - voces[1].largo') - desde) < .001
    print('Aullido reanudado en el punto de salida de la repetición')


def prueba():
    j = Juego(1280, 720, ls=avance(aj={'cal': 'media', 'mus': 0, 'son': 90, 'loc': 0}))
    try:
        j.trae(A='audio', V='vukan', K='rig.K')
        j.js(INICIO)
        repite_aullido(j)
        fin(j, True, 'nocaut', 60)
        nocaut_neferkal(j, False, 60)
        j.g.set_viewport_size({'width': 390, 'height': 844})
        j.js('juego.api.talla()')
        nocaut_neferkal(j, True, 30)
        fin(j, False, 'decision', 30)
        j.js('juego.api.gloria("lobo")')
        j.js("voces.length = apoyos.length = 0")
        j.paso(10)
        assert j.js('seguimiento() && voces.length === 1 && apoyos.length === 1')
        j.js('juego.api.prog().elegido = "momia"')
        j.pelea('lobo', "{practica:'libre'}")
        j.js("voces.length = 0")
        j.js("juego.f.practica = null; juego.f.final(true, 'decision')")
        j.paso(9)
        assert j.js("juego.f.aJ.move.corona && !voces.length && !document.querySelector('#pant.aullido')")
        j.js('juego.api.gloria("momia")')
        j.paso(4)
        assert j.js('juego.api.solo.move.corona && !voces.length')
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
