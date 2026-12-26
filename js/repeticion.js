// Repetición local. Se guardan los dos esqueletos ya resueltos por IK,
// no entradas ni imágenes. Reproducir nunca vuelve a resolver un golpe.
import * as THREE from 'three';
import { K, NK } from './rig.js';
import { limitesCuenta } from './cam.js';
import { S } from './audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const { lerp, smoothstep, radToDeg } = THREE.MathUtils;
const CAPACIDAD = 210, ANTES = .53, DESPUES = .49;

class Poses {
  constructor(a, b) {
    this.actores = [a, b];
    this.nodos = [];
    this.visibles = [];
    this.arrays = [];
    this.valores = [];
    this.vectores = [];
    this.pose = new Float32Array(NK);
    const uniforme = u => {
      if (typeof u.value === 'number') this.valores.push([u, 'value']);
      else if (u.value?.toArray) this.vectores.push(u.value);
    };
    for (const a of this.actores) {
      this.nodos.push(a.root, ...Object.values(a.ch.bones));
      this.vectores.push(a.rig.puno.L, a.rig.puno.R);
      this.visibles.push(a.root);
      if (a.cara) this.arrays.push(a.cara.x);
      for (const m of Object.values(a.ch.meshes)) {
        this.visibles.push(m);
        if (m.morphTargetInfluences) this.arrays.push(m.morphTargetInfluences);
      }
      for (const u of Object.values(a.ch.cu)) uniforme(u);
      for (const r of a.ribbons) {
        this.visibles.push(r.mesh);
        this.arrays.push(r.pos.array, r.nor.array);
      }
      if (a.jin) {
        this.valores.push([a.rig.cal, 'v']);
        a.jin.g.traverse(m => {
          this.nodos.push(m); this.visibles.push(m);
          // Las llamas comparten el reloj «t» con el resto de la arena.
          for (const [k, u] of Object.entries(m.material?.uniforms || {})) if (k !== 't') uniforme(u);
          if (m.material?.emissive) {
            this.vectores.push(m.material.emissive);
            this.valores.push([m.material, 'emissiveIntensity']);
          }
        });
      }
    }
    this.n = 10 * this.nodos.length + this.visibles.length + this.valores.length;
    for (const v of this.arrays) this.n += v.length;
    this.pos = this.vectores.map(v => {
      const i = this.n;
      this.n += v.toArray().length;
      return i;
    });
    this.mezcla = new Float32Array(this.n);
  }
  guarda(d) {
    let i = 0;
    for (const n of this.nodos) {
      n.position.toArray(d, i); n.quaternion.toArray(d, i + 3); n.scale.toArray(d, i + 7);
      i += 10;
    }
    for (const n of this.visibles) d[i++] = n.visible ? 1 : 0;
    for (const [obj, k] of this.valores) d[i++] = obj[k];
    for (const a of this.arrays) { d.set(a, i); i += a.length; }
    for (let j = 0; j < this.vectores.length; j++) this.vectores[j].toArray(d, this.pos[j]);
  }
  pinta(izq, der = izq, u = 0) {
    const d = u ? this.mezcla : izq;
    if (u) for (let i = 0; i < d.length; i++) d[i] = lerp(izq[i], der[i], u);
    let i = 0;
    for (const n of this.nodos) {
      n.position.fromArray(d, i); n.scale.fromArray(d, i + 7);
      if (u) THREE.Quaternion.slerpFlat(d, i + 3, izq, i + 3, der, i + 3, u);
      n.quaternion.fromArray(d, i + 3);
      i += 10;
    }
    for (const n of this.visibles) n.visible = d[i++] >= .5;
    for (const [obj, k] of this.valores) obj[k] = d[i++];
    for (const a of this.arrays) for (let j = 0; j < a.length; j++) a[j] = d[i++];
    for (let j = 0; j < this.vectores.length; j++) this.vectores[j].fromArray(d, this.pos[j]);
    for (const a of this.actores) {
      a.cara?.pinta(this.pose.fill(0), K);
      for (const r of a.ribbons) r.pos.needsUpdate = r.nor.needsUpdate = true;
      a.root.updateMatrixWorld(true);
      a.jin?.g.updateMatrixWorld(true);
    }
  }
}

export class Repeticion {
  constructor(f) {
    this.f = f;
    this.poses = new Poses(f.aJ, f.aR);
    this.cuadros = [];
    this.n = 0;
    this.activa = false;
    this.camara = new THREE.PerspectiveCamera(45, 1, .045, 80);
  }
  // Búfer circular limitado, también en entrenamientos largos y pantallas
  // de 120 Hz. El contacto y la llegada a la lona siempre tienen muestra.
  graba() {
    const { f } = this, { t, caida: c } = f;
    if (f.fase === 'pelea') {
      if (this.caida) { this.caida = null; this.n = 0; this.lista = false; }
    } else if (!c?.impacto || c.a.move !== c.perfil.cae || this.lista) return;
    else this.caida = c;
    const ultimo = this.n && this.cuadros[(this.n - 1) % CAPACIDAD].t;
    if (this.n && (t <= ultimo || (t - ultimo < 1/60 - 1e-6 &&
        t !== f.R.impacto?.t && t !== f.J.impacto?.t && t !== c?.aterriza && t !== c?.inicio))) return;
    const i = this.n++ % CAPACIDAD;
    const q = this.cuadros[i] ??= { d: new Float32Array(this.poses.n) };
    q.t = t; this.poses.guarda(q.d);
    if (this.caida?.aterriza && t >= this.caida.aterriza + DESPUES) this.lista = true;
  }
  cuadro(i) { return this.cuadros[i % CAPACIDAD]; }
  muestra(t) {
    while (this.indice + 1 < this.n && this.cuadro(this.indice + 1).t <= t) this.indice++;
    const a = this.cuadro(this.indice), b = this.cuadro(Math.min(this.indice + 1, this.n - 1));
    this.poses.pinta(a.d, b.d, a === b ? 0 : Math.max(0, (t - a.t) / (b.t - a.t)));
  }
  abre() {
    if (!this.lista || this.activa) return;
    const { f, caida: c } = this, { t } = c.impacto;
    this.indice = Math.max(0, this.n - CAPACIDAD);
    this.antes = Math.min(ANTES, t - this.cuadro(this.indice).t);
    if (this.antes < 0) return;
    this.golpe = this.antes * 2.06;
    this.corte = this.golpe + .79;
    this.lona = this.golpe + 1.04 + (c.aterriza - t) * 1.42;
    this.duracion = this.lona + .96;
    this.t = 0; this.anterior = t - this.antes;
    this.activa = true;
    this.vuelta = new Float64Array(this.poses.n);
    this.poses.guarda(this.vuelta);
    this.plano = null;
    this.aire = this.sono = this.cayo = false;
    f.fx.clear();
    this.voz = S.entraCine(f.arena.id);
    return true;
  }
  // Frenar antes de conectar, sostener el fotograma exacto y recuperar
  // velocidad al caer. Los tres tramos usan el tiempo real del combate.
  instante(t = this.t) {
    const { antes, golpe, lona, caida: c } = this, choque = c.impacto.t;
    if (t < golpe) {
      const u = t / golpe;
      return choque - antes * (1 - u) * (1 - .74 * u);
    }
    if (t <= golpe + .10) return choque;
    if (t < lona) {
      const u = (t - golpe - .10) / (lona - golpe - .10);
      return lerp(choque, c.aterriza, u * (.38 + .62 * u));
    }
    return c.aterriza + DESPUES * (t - lona) / (this.duracion - lona);
  }
  posicion(u) {
    const { asp, red } = this.f.cam, fino = 1 - smoothstep(asp, .47, 1.26);
    const { a, impacto } = this.caida, avance = red === 1 ? u : 0;
    return V(impacto.lado * (2.65 - .58 * fino - .22 * avance), 1.32 + .95 * fino + .46 * avance,
      -a.facing * (.78 + 1.32 * avance + .78 * fino));
  }
  // Anticipar la trayectoria completa evita que el zoom siga los tirones de
  // los brazos o el rebote al caer. Con movimiento reducido el plano es fijo.
  preparaPlano() {
    const { asp, red } = this.f.cam;
    const L = V(0, .88, -this.caida.a.facing * .25), muestras = [];
    const inicio = this.indice;
    this.indice = Math.max(0, this.n - CAPACIDAD);
    for (let i = 0; i <= 24; i++) {
      const t = lerp(this.corte, this.duracion, i / 24);
      this.muestra(this.instante(t));
      const u = smoothstep(t, this.corte, this.lona + .46);
      const q = limitesCuenta(this.posicion(u), L, this.caida);
      muestras.push({ t, ...q });
    }
    this.indice = inicio;
    // Seguir el centro de la acción, no un guante aislado. A cada instante
    // aportan más las posturas cercanas, antes y después de ese instante.
    const centro = t => {
      let x = 0, y = 0, peso = 0;
      for (const q of muestras) {
        const k = red === 1 ? Math.exp(-.5 * ((q.t - t) / .20) ** 2) : 1;
        x += (q.izq + q.der) * k; y += (q.inf + q.sup) * k; peso += 2 * k;
      }
      return { x: x / peso, y: y / peso };
    };
    let antes = .38, fin = .38;
    for (const q of muestras) {
      const { x, y } = centro(q.t);
      const ancho = Math.max(x - q.izq, q.der - x) / (.90 * asp);
      const alto = Math.max(y - q.inf, q.sup - y) / .75;
      q.h = Math.max(ancho, alto);
      if (q.t < this.lona + .12) antes = Math.max(antes, q.h);
      else fin = Math.max(fin, q.h);
    }
    const zoom = red === 1 ? THREE.MathUtils.clamp(fin / antes, .90, 1.08) : 1;
    const escala = t => lerp(1, zoom, smoothstep(t, this.lona - .69, this.lona + .74));
    const radio = Math.max(.38, ...muestras.map(q => q.h / escala(q.t)));
    this.plano = { asp, red, L, centro, radio: t => radio * escala(t) };
  }
  encuadra() {
    const { caida: c, f, camara: cam } = this, { lado, p, tipo, poder } = c.impacto;
    const { w, h, asp, red } = f.cam, dir = c.a.facing, mov = red === 1 ? 1 : 0;
    const fino = 1 - smoothstep(asp, .47, 1.26);
    const desde = this.t - this.golpe, P = cam.position;
    cam.aspect = asp;
    // Mantener el eje de los boxeadores al cortar del guante a la lona.
    if (this.t < this.corte) {
      const acerca = smoothstep(desde, -1.12, .14) * mov;
      // El chorro de Farol viene de abajo. Mirar por encima de la guardia.
      const agua = poder === 'farol';
      const ang = (agua ? .42 : .13) + .28 * smoothstep(desde, -1, .88) * mov;
      const mira = c.a.jin ? c.a.world('neck') : c.a.headC();
      const L = p.clone().lerp(mira, mov * (tipo === 'cuerpo' ? .22 : .30));
      L.z += dir * .055;
      const d = 1.58 + .20 * fino;
      const altura = agua ? .32 : tipo === 'upper' ? -.35 : .09;
      P.set(lado * d * Math.cos(ang), altura + .12 * (1 - acerca),
        dir * d * Math.sin(ang)).add(L);
      const alto = Math.max(1.48 - .51 * acerca, (1.27 - .17 * acerca) / asp);
      cam.fov = 2 * radToDeg(Math.atan(alto / (2 * d)));
      cam.clearViewOffset(); cam.lookAt(L);
      cam.rotateZ(mov * lado * (.034 + .024 * Math.exp(-Math.abs(desde) * 9)));
    } else {
      const u = smoothstep(this.t, this.corte, this.lona + .46);
      const { L, centro } = this.plano, { x, y } = centro(this.t);
      const radio = this.plano.radio(this.t);
      P.copy(this.posicion(u));
      cam.fov = 2 * radToDeg(Math.atan(radio)); cam.lookAt(L);
      cam.setViewOffset(w, h, w * x / (2 * radio * asp), -h * y / (2 * radio), w, h);
    }
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
  }
  avanza(dt, dibuja = true) {
    const { f, caida: c, camara } = this;
    this.t += dt;
    if (this.t >= this.duracion) return false;
    const t = this.instante();
    if (this.plano?.asp !== f.cam.asp || this.plano.red !== f.cam.red) this.preparaPlano();
    this.muestra(t);
    this.encuadra();
    const { tipo, poder, lado, p } = c.impacto, { fx, arena } = f;
    if (!this.aire && this.t >= this.golpe - .32 && this.t < this.golpe) {
      this.aire = true;
      S.aireCine(c.enPie.personaje, tipo, lado);
    }
    if (!this.sono && t >= c.impacto.t) {
      this.sono = true;
      S.impactoCine(c.id, tipo, lado, poder);
      const objetivo = c.local ? f.cj : f.cr;
      fx.hit(p, 1.05 * f.cam.red, objetivo.guantes, tipo === 'upper' ? 0 : -.65 * lado, objetivo.mat);
      if (poder && f.cam.red === 1) efectoPoder(fx, poder, p, lado);
      arena.light(p, '#ffe0b1', .62 * f.cam.red);
    }
    if (!this.cayo && t >= c.aterriza) {
      this.cayo = true;
      const v = c.a.world('pelvis'); v.y = .04;
      S.fall(c.id, c.perfil.peso);
      fx.puff(v, '#cab59c', 14, .49, .32);
      arena.golpeLona(v, c.perfil.peso);
    }
    const paso = t - this.anterior;
    fx.update(paso, camara, dt);
    arena.update(paso, f.pipe.H, c.a);
    if (dibuja) f.pipe.render(arena.scene, camara, f.t + this.t);
    this.anterior = t;
    return true;
  }
  cierra(reanuda) {
    if (!this.activa) return;
    this.activa = false;
    this.poses.pinta(this.vuelta);
    this.vuelta = null;
    const { fx, arena, cam } = this.f;
    fx.clear(); fx.update(0, cam.c);
    if (this.sono) arena.finImpacto();
    arena.apoyo(this.caida.a);
    S.saleCine(reanuda ? this.voz : null);
  }
}

function efectoPoder(fx, id, p, lado) {
  if (id === 'lobo') fx.claws(p, lado, '#dceaff', 1.14);
  if (id === 'momia') fx.swarm(() => p, 16, 9, '#23140a', .66, .45);
  if (id === 'galvano') fx.bolt(p.clone().add(V(.24, 2, -.12)), p, '#92ceff', .29, .021, .17);
  if (id === 'farol') { fx.geiser(p); fx.salpica(p, 40, 2.4); }
  if (id === 'vesperia') fx.bats(p, p.clone().add(V(.18, .74, -.12)), 9, .67, .52);
  if (id === 'umbra') fx.puff(p, '#6542a4', 14, .32, .49);
  if (id === 'tizon') fx.rise(p, '#ff792b', 34, 5, .05, 2.2, .48, .65);
}
