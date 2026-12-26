"""Nocauts y repeticiones reales en Chrome. Con --todos se prueban los 42 cruces."""
import sys
from itertools import permutations
from juega import Juego, TODOS, avance
from lona import INICIO


CASO = """
([local, tipo, fps, lado, repetir]) => {
  const f = juego.f, { J, R, aJ, aR, repeticion:r } = f;
  const boton = () => document.querySelector('#verNocaut');
  const pasos = dur => pasa(dur, fps);
  const espera = (cond, dur) => hasta(cond, dur, fps);
  const yo = local ? f.idR : f.idJ;
  const muestra = () => {
    const d = new Float32Array(r.poses.n);
    r.poses.guarda(d);
    exige(d.every(Number.isFinite), 'pose inválida');
    return d;
  };
  const igual = (d, e) => d.every((x, i) => Math.abs(e[i] - x) < .0001);
  R.espera = R.sinG = 120; f.poseGuardia();
  f.rg.unaJ = f.rg.caidasR = 1;
  pasos(.65);
  f.practica = null;
  let anunciado;
  if (tipo === 'poder') {
    const nombre = local ? 'especialR' : 'poder';
    const ui = f.ui;
    f.ui = { ...ui, [nombre](ataque, ...args) {
      anunciado = ataque;
      ui[nombre](ataque, ...args);
    } };
  }
  if (local) {
    J.hp = 1; J.rev = 0;
    if (tipo === 'poder') f.especialR();
    else f.lanza({m:({jab:'rDirecto',gancho:'rGancho',upper:'rUpper',cuerpo:'rCuerpo'})[tipo],
      d:28, w:.68, s:lado, low:tipo==='cuerpo', b:.16, e:'LR', o:1, n:3});
  } else {
    R.hp = 1; J.furia = 3; J.lado = -lado;
    // El último anillo de Tizón admite golpes ligeros solo de contragolpe.
    if (f.idR === 'tizon' && ['jab','cuerpo'].includes(tipo)) {
      f.lanza({m:'rDirecto',w:.78,d:16,b:.16,e:'LR',o:1.2,n:4,s:1}); pasos(.49);
    }
    pulsa(tipo);
  }
  espera(() => !!f.caida, 11);
  const c = f.caida, { perfil, impacto:g } = c, { keys } = perfil.cae;
  exige(c.local === local && c.a === (local ? aJ : aR), 'defensor');
  exige(tipo === 'poder' ? g.poder === yo : !g.poder && g.tipo === tipo, 'golpe ' + JSON.stringify(g));
  exige(keys.every(([t], i) => !i || t > keys[i-1][0]), 'orden de las poses');
  if (tipo === 'gancho') {
    exige(keys.some(([,p]) => p.x2 * lado * c.a.facing >= 86), 'sentido del gancho');
    exige(keys[0][1].hyaw * lado * c.a.facing < -40, 'giro de cabeza');
  } else if (tipo === 'upper') {
    exige(keys.some(([,p]) => p.x3 > .16 && p.hpit < -24) && keys.at(-1)[1].x1 < -75, 'arco del upper');
  } else if (tipo === 'cuerpo') {
    exige(keys[1][1].spit >= 34 && keys.at(-1)[1].py < -.6, 'faltan rodillas');
  } else if (tipo === 'jab') {
    exige(keys[1][1].rfy > .06 && keys[2][1].lfy > .06 && keys[3][1].wz < -.30, 'pasos del jab');
  }
  exige(!boton(), 'repetición antes de la cuenta');
  espera(() => !!boton(), 9);
  exige(f.fase === 'fin' && f.gana !== local && f.por === 'nocaut', 'marcador');
  exige(r.lista && r.caida === c && r.cuadros.length <= 210, 'memoria de otra caída');
  const original = r.cuadros.find(q => Math.abs(q.t-g.t) < 1e-6);
  exige(original && r.cuadros.some(q=>q.t===c.aterriza), 'faltan cuadros de contacto');
  const estado = () => JSON.stringify([J.hp,R.hp,J.caidas,R.caidas,f.stats,f.cn,f.por,localStorage]);
  const antes = estado(), vuelta = muestra(), victima = c.a, m = aJ.move, mr = aR.move;
  const controles = document.querySelector('#b1'), marca = f.t;
  const enPlano = p => {
    p.project(r.camara);
    return Math.abs(p.x)<.97 && Math.abs(p.y)<.79 && p.z < 1;
  };
  const verifica = () => {
    exige(!r.activa && !document.querySelector('#repeticion') && !boton().closest('[inert]'), 'salida');
    exige(!f.arena.ptE && !f.arena.shake && !f.arena.ropes.some(x => x.userData.cuerda.impulso),
          'quedó un destello o temblor de la repetición');
    exige(estado() === antes && controles === document.querySelector('#b1'), 'resultado alterado');
    exige(aJ.move === m && aR.move === mr, 'no se recuperó la victoria');
  };
  const camara = () => [...r.camara.matrixWorld.elements, ...r.camara.projectionMatrix.elements];
  const movimiento = f.cam.red;
  for (let k=0; k<(repetir ? 2 : 1); k++) {
    sonidos.length = 0;
    if (k) f.cam.red = .15;
    boton().click();
    exige(r.activa && r.camara !== f.cam.c, 'cámara de repetición');
    exige(!document.querySelector('#rotulo.va, #cuenta.va'), 'rótulo de cuenta sobre la repetición');
    if (tipo === 'poder') exige(anunciado && document.querySelector('#repeticion div span').textContent === anunciado,
      'el título no coincide con el poder anunciado');
    espera(() => r.sono, 2);
    exige(igual(original.d, muestra()), 'el fotograma del impacto cambió');
    exige(enPlano(g.p.clone()), 'golpe fuera del cuadro');
    exige(veces('aireCine').length === 1 && veces('aireCine')[0][1] === yo, 'aire del golpe');
    exige(veces('impactoCine').length === 1 && veces('impactoCine')[0][1] === c.id, 'audio de impacto');
    const corto = camara();
    pasos(.26);
    if (k) exige(igual(corto, camara()), 'movimiento durante el primer plano en modo reducido');
    espera(() => r.t >= r.corte, 1);
    const general = camara();
    for (let i=0; i<5*fps && !r.cayo; i++) {
      const previo = r.camara.fov;
      juego.avanza(1/fps);
      exige(Math.abs(previo - r.camara.fov) * fps < 16, 'salto de zoom en el plano de la caída');
      if (k) exige(igual(general, camara()), 'movimiento al caer en modo reducido');
    }
    exige(r.cayo, 'no se llegó a la lona');
    exige(f.t === marca && veces('fall').length === 1 && veces('count').length === 0, 'tiempo o audio de lona');
    exige(enPlano(victima.headC()) && enPlano(c.enPie.headC()), 'cabeza fuera del encuadre');
    exige(enPlano(victima.world('pelvis')), 'caída fuera de cuadro');
    if (!k) {
      document.querySelector('#volverNocaut').click();
      exige(igual(vuelta, muestra()), 'no se restauró el resultado');
    } else espera(() => !r.activa, 2);
    verifica();
    exige(!veces('locutor').length && veces('impactoCine').length === 1, 'segundo anuncio o doble impacto');
  }
  f.cam.red = movimiento;
  return [r.poses.n * r.cuadros.length * 4, r.duracion, tipo === 'poder' ? keys[0][1] : null];
}
"""


def ultima_caida(j):
    j.js("juego.api.prog().elegido='lobo'")
    for nocaut in (False, True):
        j.pelea('momia', "{practica:'libre'}")
        j.g.evaluate("""nocaut => {
          const f = juego.f, { R, repeticion:r } = f;
          R.espera = R.sinG = 90;
          f.poseGuardia();
          pasa(5, 120);
          exige(r.n > 210 && r.cuadros.length === 210, 'búfer circular');
          f.practica = null;
          f.rg.caidasR = 2;
          R.hp = 1;
          pulsa('gancho');
          hasta(() => f.fase === 'cuentaR', 2);
          const primera = f.caida;
          hasta(() => f.fase === 'pelea', 12);
          exige(!r.lista && !r.caida && !document.querySelector('#verNocaut'), 'primera caída retenida');
          R.espera = R.sinG = 90;
          f.poseGuardia();
          pasa(1);
          if (!nocaut) {
            f.asalto = f.nAs;
            f.finAsalto();
            pasa(4);
            exige(f.por === 'decision' && !document.querySelector('#verNocaut'), 'repetición por puntos');
            return;
          }
          R.hp = 1;
          pulsa('upper');
          hasta(() => !!document.querySelector('#verNocaut'), 17);
          exige(f.cn === 10 && R.caidas === 2 && r.caida !== primera, 'cuenta final');
          document.querySelector('#verNocaut').click();
          hasta(() => r.sono, 2);
          exige(r.caida.impacto.tipo === 'upper' && r.caida.impacto.t > primera.aterriza, 'golpe incorrecto');
          pasa(6);
          exige(!r.activa && f.cn === 10 && f.gana, 'resultado de la segunda caída');
        }""", nocaut)
    print('Recuperación, decisión y segundo derribo con cuenta de diez')


def prueba():
    j = Juego(960, 540, ls=avance(aj={'mus': 0, 'son': 0, 'loc': 0, 'cal': 'baja'}))
    try:
        j.trae(A='audio')
        j.js(INICIO)
        j.js("""() => {
          for (const n of ['aireCine', 'impactoCine']) {
            const suena = A.S[n];
            A.S[n] = (...args) => {
              sonidos.push([n, ...args]);
              suena(...args);
            };
          }
        }""")
        cantidad = memoria = 0
        poderes = set()
        parejas = permutations(TODOS, 2) if '--todos' in sys.argv else zip(TODOS, TODOS[1:] + TODOS[:1])
        for i, (yo, rival) in enumerate(parejas):
            j.js(f"juego.api.prog().elegido='{yo}'")
            for local in (False, True):
                j.g.set_viewport_size(dict(width=390, height=844) if local else dict(width=960, height=540))
                for k, golpe in enumerate(('jab', 'gancho', 'upper', 'cuerpo', 'poder')):
                    fps = (30, 60, 120)[(i + k) % 3]
                    lado = (-1, 1)[(i + local) % 2]
                    j.pelea(rival, "{practica:'libre'}")
                    try:
                        n, duracion, pose = j.g.evaluate(CASO, [local, golpe, fps, lado, k == i % 5])
                    except Exception:
                        print(yo, rival, 'recibido' if local else 'dado', golpe, fps, 'FPS')
                        raise
                    assert 2 < duracion < 7, duracion
                    if pose and not local:
                        poderes.add(str(pose))
                    memoria = max(memoria, n)
                    cantidad += 1
            print(yo, 'contra', rival, 'en ambas esquinas', flush=True)
        assert len(poderes) == 7
        ultima_caida(j)
        assert not j.errores(), j.errores()
        print(cantidad, 'nocauts con repetición, máximo', memoria, 'bytes de poses')
    finally:
        j.b.close()
        j.p.stop()


if __name__ == '__main__':
    prueba()
