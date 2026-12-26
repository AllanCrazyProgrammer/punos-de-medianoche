// Camara: encuadre de pelea segun la forma de la pantalla y planos especiales
import * as THREE from 'three';
import { miraVukan, planoVukan, victoriaVukan } from './vukan.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// En el plano lateral la longitud de una caída cambia mucho entre rivales.
// Medir las siluetas en el plano de cámara antes de decidir cuánto abrir.
export function limitesCuenta(P, L, caida) {
  const eje = V().subVectors(L, P).normalize();
  const derecha = V(-eje.z, 0, eje.x).normalize(), arriba = V().crossVectors(derecha, eje);
  const p = V();
  let izq = Infinity, der = -Infinity, inf = Infinity, sup = -Infinity;
  function incluye(punto, radio) {
    punto.sub(P);
    const z = Math.max(.2, punto.dot(eje)), x = punto.dot(derecha), y = punto.dot(arriba);
    izq = Math.min(izq, (x - radio) / z); der = Math.max(der, (x + radio) / z);
    inf = Math.min(inf, (y - radio) / z); sup = Math.max(sup, (y + radio) / z);
  }
  for (const a of [caida.a, caida.enPie]) {
    const s = a.rig.k * a.rig.s;
    incluye(a.headC(p), .24 * s);
    if (a.jin && a.rig.cal.v > .25) incluye(a.ch.bones.head.localToWorld(p.copy(a.rig.cal.d)), .19 * s);
    incluye(a.world('pelvis', p), .20 * s);
    incluye(a.world('neck', p), (a.jin ? .35 : .22) * s);
    if (a.lure) incluye(a.world('luz3', p), .075 * s);
    for (const lado of ['L', 'R']) {
      incluye(a.world('uarm' + lado, p), .16 * s);
      incluye(a.world('farm' + lado, p), .11 * s);
      incluye(a.puno(lado, p), .155 * s);
      incluye(a.world('foot' + lado, p), .125 * s);
    }
  }
  return { izq, der, inf, sup };
}
function planoCuenta(P, L, caida, asp) {
  const { izq, der, inf, sup } = limitesCuenta(P, L, caida);
  const h = Math.max(.38, (der - izq) / (1.76 * asp), (sup - inf) / 1.44);
  return { f: 2 * THREE.MathUtils.radToDeg(Math.atan(h)), x: (der + izq) / (4 * h * asp), y: -(sup + inf) / (4 * h) };
}

// Durante el saludo el puño sube por encima del tocado. Reservar también
// el ancho de ambos codos y dejar sitio al marcador cuando aparezca.
function planoNeferkal(cam, a, gloria) {
  const s = a.rig.k * a.rig.s, t = a.mt;
  const gira = THREE.MathUtils.smoothstep(t, .15, 2.65);
  const datos = gloria ? 1 : THREE.MathUtils.smoothstep(t, 1.68, 2.74);
  const ang = -.22 - .18 * (1 - gira) * cam.red;
  const alto = Math.max(2.77 - .58 * gira, 1.79 / cam.asp);
  const f = 36, d = s * alto / (2 * Math.tan(f * Math.PI / 360));
  const alza = THREE.MathUtils.smoothstep(t, .55, 1.22) * (1 - THREE.MathUtils.smoothstep(t, 1.9, 2.6));
  const L = a.base.clone().add(V(0, (1.27 + .26 * gira + .12 * alza) * s, .1 * s));
  const P = a.base.clone().add(V(d * Math.sin(ang), (.87 + .22 * gira) * s, d * Math.cos(ang)));
  const x = -.20 * datos * THREE.MathUtils.smoothstep(cam.asp, .82, 1.32);
  const y = (.06 - .10 * THREE.MathUtils.smoothstep(cam.asp, .50, .96)) * datos;
  return { P, L, f, k: 10, x, y };
}

export class Cam {
  constructor() { this.c = new THREE.PerspectiveCamera(42, 1, .05, 80); this.m = 'menu'; this.t = 0; this.p = V(0, 1.6, 4); this.l = V(0, 1.2, 0); this.f = 42; this.sh = 0; this.shT = 0; this.asp = 1; this.red = 1; this.f3 = null; this.k = 6; this.inset = { x: 0, y: 0 }; }
  size(w, h) { this.asp = w / h; this.w = w; this.h = h; this.c.aspect = this.asp; this.c.updateProjectionMatrix(); }
  golpe(k) { this.kg = Math.max(this.kg || 0, k * this.red); }
  shake(a) { this.sh = Math.min(1.6, this.sh + a * this.red); }
  modo(m, d = 0) { this.m = m; this.t = 0; this.dur = d; if (m === 'corte') this.snap = 1; }
  goal(F, solo) { // destino: posicion, mira, campo
    const ganador = this.m === 'victoria' ? F?.aJ : this.m === 'victoriaR' ? F?.aR : solo;
    if (ganador?.move === victoriaVukan) return planoVukan(this, ganador, !F);
    if (ganador?.move?.corona) return planoNeferkal(this, ganador, !F);
    const v = this.asp < .8, m = this.m, J = F && F.aJ, R = F && F.aR, t = this.t; const P = V(), L = V(); let f = 42, k = 7, x = 0, y = 0;
    const base = () => { const hR = F ? F.cr.alto : 2.05, e = (hR - 2.05); if (v) { P.set(0, 2.10 + e * .3, 3.05); L.set(0, 1.12 + e * .4, -.5); f = 50 + Math.max(0, .52 - this.asp) * 34; } else { const s = Math.min(1, Math.max(0, (this.asp - .8) / .8)); P.set(0, 1.98 + e * .3, 2.42 - .06 * s); L.set(0, 1.235 + e * .5, -.62); f = 47 - 6 * s; } if (F && F.vista) { const q = F.vista, a = (P.z - q.zr) / (P.z - q.zj), y = (q.yj * a - q.yr) / (a - 1); P.y = Math.min(Math.max(P.y, y), P.y + .62);
      // la cara del rival queda siempre por debajo del marcador
      const mar = v ? .135 : this.h < 480 ? .165 : .125, al = Math.atan((1 - 2 * mar) * Math.tan(f * Math.PI / 360)) - Math.atan2(q.yc - P.y, P.z - q.zr), z = P.z - L.z; if (Math.atan2(P.y - L.y, z) > al) L.y = P.y - Math.tan(al) * z; } };
    const sube = m === 'pelea' && F?.caida?.a.move?.levanta;
    if (m === 'pelea' && F && !sube) { base(); const o = J.out; P.x += o[F.K.px] * -.34; L.x += o[F.K.px] * -.18; P.y += o[F.K.py] * .10; // Separa la silueta del puño de la cabeza del jugador durante el ascenso.
      const luna = (F.J.estado === 'remate' || F.J.estado === 'ataca') && J.move?.ascenso;
      if (luna || (F.J.estado === 'ataca' && F.J.tipo === 'upper' && F.J.hitT > 0)) {
        const u = luna ? J.mt / J.move.hit : F.J.t / F.J.hitT;
        const a = Math.max(0, Math.min(1, u * 1.65, luna ? (2.25 - u) * 1.7 : (1.75 - u) * 2));
        P.x += F.J.lado * (v ? .36 : .53) * a * this.red;
        if (luna) {
          // Darle sitio al salto hasta el punto más alto, aun con movimiento reducido.
          const q = a * (v ? .58 : 1);
          P.z += .48 * q; P.y += .29 * q; L.y += .22 * q; f += 4 * q;
        } else { P.y += .08 * a * this.red; L.y += .06 * a * this.red; }
      }
      // En un gancho o al cuerpo, la melena y el nemes pueden tapar el contacto.
      // Abrir por el hombro que ataca y acompañar la vuelta sin cambiar la puntería.
      const golpe = J.move?.golpe;
      if (F.J.estado === 'ataca' && (F.idJ === 'lobo' || F.idJ === 'momia') &&
          (golpe === 'gancho' || golpe === 'cuerpo') && this.red === 1) {
        const u = J.mt / J.move.hit, bajo = golpe === 'cuerpo';
        const peso = THREE.MathUtils.smoothstep(u, 0, .81) * (1 - THREE.MathUtils.smoothstep(u, 1.13, 1.82));
        const arco = peso * (v ? .63 : 1);
        P.x += F.J.lado * arco * (bajo ? .96 : .50);
        P.y += (bajo ? .11 : .04) * arco;
        P.z -= .09 * arco;
        L.y -= (bajo ? .095 : .015) * arco;
      }
      const r = F.R;
      if (r.atk && (r.mv?.ascenso || r.atk.low)) {
        const cabeza = r.mv?.hand === 'h';
        const a = r.estado === 'aviso' ? 1 - (r.atk.w * r.wk - r.t) / (cabeza ? .54 : .35) :
          r.estado === 'golpea' ? 1 : r.estado === 'recupera' ? 1 - r.t / .28 : 0;
        const u = Math.max(0, Math.min(1, a)) * (v ? .55 : 1);
        if (r.mv?.ascenso) {
          P.z += .38 * u; P.y += .20 * u; L.y += .21 * u; f += 4.5 * u;
          P.x += (r.atk.s || 1) * .34 * u * this.red;
        } else {
          // Al embestir, la frente de Farol llega mucho más abajo que un guante.
          // El punto de mira se acerca a la cintura y deja ver el hombro que entra.
          const lado = cabeza ? 1.38 : .62;
          P.x += (r.atk.s || 1) * lado * u * this.red; P.z += (cabeza ? .24 : .11) * u;
          P.y -= (cabeza ? .25 : 0) * u * this.red;
          L.y -= (cabeza ? .29 : .17) * u; L.z += (cabeza ? .54 : .20) * u;
          if (cabeza) f += 2 * u;
        }
      }
      const ab = F.R.estado === 'mareado' || F.R.estado === 'abierto'; if (ab) { P.z -= .16; f -= 1.5; } const sg = F.fu && F.fu.sig; if (sg && sg.lx) { P.y += .22; P.x -= sg.lx * .30; L.x += sg.lx * .16; } P.x += Math.sin(t * .5) * .03; P.y += Math.sin(t * .37) * .02; k = 7; }
    else if (m === 'intro' && F) { const h = R.headC(V()), u = Math.min(1, t / 2.4), e = u * u * (3 - 2 * u); base(); const jq = R.jin, P0 = V(-.55 + .7 * u, h.y - .30 + .12 * u, h.z + (v ? 1.15 : 1.0) + .35 * u), L0 = V(h.x, h.y - .10, h.z); if (jq) { const n = R.world('neck', V()); P0.set(h.x * .35 - .40 + .55 * u, Math.min(2.05, h.y - .02), h.z + (v ? 1.70 : 1.55) + .30 * u); L0.copy(h).lerp(n, v ? .42 : .30); L0.y += v ? -.10 : .02; } const w = Math.max(0, (e - .55) / .45); P.lerpVectors(P0, P, w * w); L.lerpVectors(L0, L, w * w); f = 38 + (f - 38) * w; k = t < .1 ? 60 : 9; }
    else if ((m === 'ko' || m === 'caeJ' || sube) && F?.caida) {
      // El cuerpo manda el encuadre, también si el jugador se desploma
      // hacia la cámara. El centro de la calabaza se separa del torso.
      const yo = sube ? F.caida.local : m === 'caeJ', a = yo ? J : R, q = F.ult;
      const lado = F.caida.lado, cabeza = a.headC(V());
      const fino = 1 - THREE.MathUtils.smoothstep(this.asp, .44, 1.20);
      P.set(lado * (2.65 - .93 * fino), 1.30 + 1.18 * fino, yo ? 1.88 + .95 * fino : .74 + 2.02 * fino);
      L.set(0, yo ? 1.02 : .83, yo ? .52 : -.69);
      const plano = planoCuenta(P, L, F.caida, this.asp);
      f = plano.f; x = plano.x; y = plano.y; k = 8;
      // La caída del jugador hacia el objetivo atraviesa mucho más plano
      // que la del rival. Seguirla de cerca hasta el rebote en la lona.
      if (yo && t > .54 && t < 1.5) k = 34;
      if (sube) {
        // El plano de pelea pasa por encima de quien sigue tendido.
        // Volver detrás del jugador solo cuando se incorpora el torso.
        const u = Math.min(1, Math.max(0, (a.mt - .72) / .78));
        const w = 1 - u * u * (3 - 2 * u);
        const p = P.clone(), l = L.clone(), campo = f;
        base();
        const radio = THREE.MathUtils.lerp(P.distanceTo(L), p.distanceTo(l), w);
        P.lerp(p, w); L.lerp(l, w); f += (campo - f) * w;
        P.sub(L).setLength(radio).add(L); x *= 1 - w; y *= 1 - w;
        k = 14;
      } else if (!yo && q) {
        // Conservar el contacto en primer plano. Abrir a tiempo para el
        // salto de Vesperia y seguir el descenso con la mirada.
        const u = Math.min(1, Math.max(0, (t - .39) / .81)), w = 1 - u * u * (3 - 2 * u);
        const cy = q.p.y * .32 + q.h.y * .68;
        P.lerp(V(q.p.x + lado * (v ? 1.49 : 1.27), cy - .025, q.h.z + (v ? 1.35 : 1.12)), w);
        L.lerp(V(q.h.x * .60 + cabeza.x * .40, cy - .035, q.h.z + .06), w);
        f += ((v ? 58 : 42) - f) * w; x *= 1 - w; y *= 1 - w;
        k = t < .06 ? 60 : 11;
      }
    }
    else if (m === 'poder' && F) { const h = J.headC(V()), u = Math.min(1, t / 1.5); P.set(-.62 + .34 * u, h.y - .42 + .1 * u, h.z - 1.15 - .15 * u); L.set(0, h.y - .10, h.z); f = v ? 52 : 40; k = t < .05 ? 60 : 9; }
    else if (m === 'furia' && F) { // se junta: la cara, de cerca y desde abajo. Revienta: corte a cuerpo entero
      const h = R.headC(V()), T = this.f0 || .95, z = R.base.z; if (t < T) { const u = t / T; P.set(h.x + .34 - .12 * u, h.y - .16 + .02 * u, h.z + (v ? 1.06 : 1.0) - .20 * u); L.set(h.x, h.y - (v ? .05 : .03), h.z); f = v ? 42 : 40; k = v ? 13 : 30; }
      else { const u = Math.min(1, (t - T) / 1.5), e = u * (2 - u), hR = F.cr.alto / 2.1; P.set(-.42 - .22 * e, (.86 + .08 * e) * hR, z + (v ? 2.30 : 2.05) * hR + .35 * e); L.set(0, (v ? 1.34 : 1.42) * hR, z); f = v ? 60 : 46; if (R.jin && F.arena.id === 'tizon') { P.set(-.05 - .16 * e, (.84 + .10 * e) * hR, z + (v ? 2.95 : 2.35) * hR + .3 * e); L.set((v ? .47 : .42), (v ? 1.22 : 1.36) * hR, z); } k = 9; } }
    else if ((m === 'victoria' || m === 'victoriaR') && F) { // de la cintura a los guantes en alto, siempre por debajo del marcador; cuando salen los datos se hace a un lado
      const a = m === 'victoria' ? J : R, h = a.cr2 || 2, q = h / 2.1, cz = a.base.z, u = Math.min(1, t / 3.5), an = -.5 + .75 * u, w = v ? 0 : Math.min(1, Math.max(0, (t - 4.2) / 1.2)), e = w * w * (3 - 2 * w), d = (v ? 2.65 : 3.05 - .45 * e) * q, sx = .82 * e * q, C = Math.cos(an), S = Math.sin(an);
      P.set(S * d - C * sx, (.95 + .25 * u) * q, cz + C * d + S * sx); L.set(-C * sx, h * (v ? .62 : .83 - .07 * e), cz + S * sx); if (a.jin) { const k = 1 - Math.min(1, Math.max(0, (t - 1.7) / .9)); L.y += (v ? .30 : .15) * k * q; P.z += .28 * k * C; P.x += .28 * k * S; } f = v ? 58 : 42; k = t < .05 ? 60 : 6; }
    else if (m === 'ficha' && this.panel) {
      // Centrar el torso en la parte libre de la ficha. Reservar sitio para el arco
      // de los brazos y la subida completa de los guantes, incluso en vertical.
      const b = this.panel, d = 4.9, an = -.4 + Math.sin(t * .22) * .06 * this.red;
      const alto = Math.max(3.04 / b.h, 2.95 / (b.w * this.asp));
      P.set(Math.sin(an) * d, 1.68, Math.cos(an) * d); L.set(0, 1.63, 0);
      f = 360 / Math.PI * Math.atan(alto / (2 * d)); k = 11;
      x = .5 - b.x; y = .5 - b.y;
    }
    else if (m === 'ficha') { const h = this.fh || 2.05, an = Math.sin(t * .22) * .22; const bj = v ? this.bajo === 2 ? 1.9 : this.bajo ? 1 : 0 : 0, d = v ? 3.0 + .4 * bj + (bj > 1 ? .62 : 0) : 3.5; P.set(Math.sin(an) * d + (v ? 0 : this.sx || 0), h * (v ? .72 : .60), Math.cos(an) * d); L.set(v ? 0 : this.sx || 0, v ? (this.hy || h * .85) - .50 - .46 * bj : h * .50, 0); f = v ? 50 : 38; k = 9; }
    else { const h = this.fh || 2.05, an = -.30 + Math.sin(t * .16) * .24; if (v) { P.set(Math.sin(an) * 2.35, h * .74, Math.cos(an) * 2.35); L.set(0, h * .60, 0); f = 52; } else { const sx = this.sx === undefined ? -.55 : this.sx; P.set(Math.sin(an) * 2.15 + sx, h * .78, Math.cos(an) * 2.15); L.set(sx, h * .73, 0); f = 38; } k = 5; }
    return { P, L, f, k, x, y };
  }
  update(dt, F, solo) {
    this.t += dt; if (this.m === 'furia') { const q = this.t >= (this.f0 || .95) ? 1 : 0; if (q !== this.toma) { this.toma = q; this.snap = 1; } } const g = this.goal(F, solo), q = this.snap ? 1 : 1 - Math.exp(-dt * g.k); this.snap = 0; this.p.lerp(g.P, q); this.l.lerp(g.L, q); this.f += (g.f - this.f) * q; this.sh *= Math.exp(-dt * 6.5); this.shT += dt * 34; const s = this.sh * .055, c = this.c; this.kg = (this.kg || 0) * Math.exp(-dt * 8);
    c.position.set(this.p.x + Math.sin(this.shT * 1.3) * s, this.p.y + Math.sin(this.shT * 1.9 + 1) * s, this.p.z + Math.sin(this.shT * 1.1 + 2) * s * .5); c.up.set(Math.sin(this.shT * 1.7) * s * .5, 1, 0); c.lookAt(this.l.x + Math.sin(this.shT * 1.6 + 3) * s * .6, this.l.y + Math.sin(this.shT * 2.1) * s * .6, this.l.z); const fv = this.f - 3.4 * this.kg; if (Math.abs(c.fov - fv) > .01) { c.fov = fv; c.updateProjectionMatrix(); }
    // Desplazar el encuadre sin inclinar la cámara ni deformar el salto.
    const o = this.inset;
    if (o.x || o.y || g.x || g.y) {
      o.x += (g.x - o.x) * q; o.y += (g.y - o.y) * q;
      if (Math.abs(o.x) + Math.abs(o.y) < .0001) {
        o.x = o.y = 0; c.clearViewOffset();
      } else c.setViewOffset(this.w, this.h, this.w * o.x, this.h * o.y, this.w, this.h);
    }
    c.updateMatrixWorld();
    if (g.vukan) miraVukan(g.vukan, c);
  }
}
