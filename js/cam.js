// Camara: encuadre de pelea segun la forma de la pantalla y planos especiales
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export class Cam {
  constructor() { this.c = new THREE.PerspectiveCamera(42, 1, .05, 80); this.m = 'menu'; this.t = 0; this.p = V(0, 1.6, 4); this.l = V(0, 1.2, 0); this.f = 42; this.sh = 0; this.shT = 0; this.asp = 1; this.red = 1; this.f3 = null; this.k = 6; this.inset = { x: 0, y: 0 }; }
  size(w, h) { this.asp = w / h; this.w = w; this.h = h; this.c.aspect = this.asp; this.c.updateProjectionMatrix(); }
  golpe(k) { this.kg = Math.max(this.kg || 0, k * this.red); }
  shake(a) { this.sh = Math.min(1.6, this.sh + a * this.red); }
  modo(m, d = 0) { this.m = m; this.t = 0; this.dur = d; if (m === 'corte') this.snap = 1; }
  goal(F) { // destino: posicion, mira, campo
    const v = this.asp < .8, m = this.m, J = F && F.aJ, R = F && F.aR, t = this.t; const P = V(), L = V(); let f = 42, k = 7;
    const base = () => { const hR = F ? F.cr.alto : 2.05, e = (hR - 2.05); if (v) { P.set(0, 2.10 + e * .3, 3.05); L.set(0, 1.12 + e * .4, -.5); f = 50 + Math.max(0, .52 - this.asp) * 34; } else { const s = Math.min(1, Math.max(0, (this.asp - .8) / .8)); P.set(0, 1.98 + e * .3, 2.42 - .06 * s); L.set(0, 1.235 + e * .5, -.62); f = 47 - 6 * s; } if (F && F.vista) { const q = F.vista, a = (P.z - q.zr) / (P.z - q.zj), y = (q.yj * a - q.yr) / (a - 1); P.y = Math.min(Math.max(P.y, y), P.y + .62);
      // la cara del rival queda siempre por debajo del marcador
      const mar = v ? .135 : this.h < 480 ? .165 : .125, al = Math.atan((1 - 2 * mar) * Math.tan(f * Math.PI / 360)) - Math.atan2(q.yc - P.y, P.z - q.zr), z = P.z - L.z; if (Math.atan2(P.y - L.y, z) > al) L.y = P.y - Math.tan(al) * z; } };
    if (m === 'pelea' && F) { base(); const o = J.out; P.x += o[F.K.px] * -.34; L.x += o[F.K.px] * -.18; P.y += o[F.K.py] * .10; const ab = F.R.estado === 'mareado' || F.R.estado === 'abierto'; if (ab) { P.z -= .16; f -= 1.5; } const sg = F.fu && F.fu.sig; if (sg && sg.lx) { P.y += .22; P.x -= sg.lx * .30; L.x += sg.lx * .16; } P.x += Math.sin(t * .5) * .03; P.y += Math.sin(t * .37) * .02; k = 7; }
    else if (m === 'intro' && F) { const h = R.headC(V()), u = Math.min(1, t / 2.4), e = u * u * (3 - 2 * u); base(); const jq = R.jin, P0 = V(-.55 + .7 * u, h.y - .30 + .12 * u, h.z + (v ? 1.15 : 1.0) + .35 * u), L0 = V(h.x, h.y - .10, h.z); if (jq) { const n = R.world('neck', V()); P0.set(h.x * .35 - .40 + .55 * u, Math.min(2.05, h.y - .02), h.z + (v ? 1.70 : 1.55) + .30 * u); L0.copy(h).lerp(n, v ? .42 : .30); L0.y += v ? -.10 : .02; } const w = Math.max(0, (e - .55) / .45); P.lerpVectors(P0, P, w * w); L.lerpVectors(L0, L, w * w); f = 38 + (f - 38) * w; k = t < .1 ? 60 : 9; }
    else if (m === 'ko' && F) { // de cerca y de lado en el instante del golpe; luego se abre para ver la caida
      const q = F.ult || { p: R.headC(V()), h: R.headC(V()), s: -1 }, s = q.s || -1, cy = q.p.y * .35 + q.h.y * .65, u = Math.min(1, Math.max(0, (t - .62) / 1.1)), e = u * u * (3 - 2 * u), h = F.cr.alto;
      const hd = R.headC(V()), md = hd.clone().lerp(R.world('pelvis', V()), .45), P0 = V(q.p.x + s * (1.12 - .12 * t), cy - .06 + .05 * t, q.h.z + .92), L0 = V(q.h.x + s * .04, cy - .02, q.h.z + .10), P1 = V(s * (1.75 - .3 * u), 1.05 + .15 * u, 1.35 - .35 * u), L1 = V(-s * .05, h * .52 * (1 - u) + .34 * u, -1.0 - .35 * u);
      if (v) { P0.set(q.h.x + s * (1.30 - .10 * t), cy - .02 + .05 * t, q.h.z + 1.12); L0.set(hd.x + s * .05, cy - .10, hd.z + .12); P1.set(s * (1.62 - .2 * u), 1.25 + .2 * u, 1.55 - .2 * u); L1.copy(md); }
      P.lerpVectors(P0, P1, e); L.lerpVectors(L0, L1, e); f = (v ? 54 : 40) + (v ? 12 : 9) * e; k = t < .06 ? 60 : 9; }
    else if (m === 'caeJ' && F) { base(); P.y += .55; P.z += .10; L.y -= .30; L.z += .35; k = 3.5; }
    else if (m === 'poder' && F) { const h = J.headC(V()), u = Math.min(1, t / 1.5); P.set(-.62 + .34 * u, h.y - .42 + .1 * u, h.z - 1.15 - .15 * u); L.set(0, h.y - .10, h.z); f = v ? 52 : 40; k = t < .05 ? 60 : 9; }
    else if (m === 'furia' && F) { // se junta: la cara, de cerca y desde abajo. Revienta: corte a cuerpo entero
      const h = R.headC(V()), T = this.f0 || .95, z = R.base.z; if (t < T) { const u = t / T; P.set(h.x + .34 - .12 * u, h.y - .16 + .02 * u, h.z + (v ? 1.06 : 1.0) - .20 * u); L.set(h.x, h.y - (v ? .05 : .03), h.z); f = v ? 42 : 40; k = v ? 13 : 30; }
      else { const u = Math.min(1, (t - T) / 1.5), e = u * (2 - u), hR = F.cr.alto / 2.1; P.set(-.42 - .22 * e, (.86 + .08 * e) * hR, z + (v ? 2.30 : 2.05) * hR + .35 * e); L.set(0, (v ? 1.34 : 1.42) * hR, z); f = v ? 60 : 46; if (R.jin && F.arena.id === 'tizon') { P.set(-.05 - .16 * e, (.84 + .10 * e) * hR, z + (v ? 2.95 : 2.35) * hR + .3 * e); L.set((v ? .47 : .42), (v ? 1.22 : 1.36) * hR, z); } k = 9; } }
    else if ((m === 'victoria' || m === 'victoriaR') && F) { // de la cintura a los guantes en alto, siempre por debajo del marcador; cuando salen los datos se hace a un lado
      const a = m === 'victoria' ? J : R, h = a.cr2 || 2, q = h / 2.1, cz = a.base.z, u = Math.min(1, t / 3.5), an = -.5 + .75 * u, w = v ? 0 : Math.min(1, Math.max(0, (t - 4.2) / 1.2)), e = w * w * (3 - 2 * w), d = (v ? 2.65 : 3.05 - .45 * e) * q, sx = .82 * e * q, C = Math.cos(an), S = Math.sin(an);
      P.set(S * d - C * sx, (.95 + .25 * u) * q, cz + C * d + S * sx); L.set(-C * sx, h * (v ? .62 : .83 - .07 * e), cz + S * sx); if (a.jin) { const k = 1 - Math.min(1, Math.max(0, (t - 1.7) / .9)); L.y += (v ? .30 : .15) * k * q; P.z += .28 * k * C; P.x += .28 * k * S; } f = v ? 58 : 42; k = t < .05 ? 60 : 6; }
    else if (m === 'ficha') { const h = this.fh || 2.05, an = Math.sin(t * .22) * .22; const bj = v ? this.bajo === 2 ? 1.9 : this.bajo ? 1 : 0 : 0, d = v ? 3.0 + .4 * bj + (bj > 1 ? .62 : 0) : 3.5; P.set(Math.sin(an) * d + (v ? 0 : this.sx || 0), h * (v ? .72 : .60), Math.cos(an) * d); L.set(v ? 0 : this.sx || 0, v ? (this.hy || h * .85) - .50 - .46 * bj : h * .50, 0); f = v ? 50 : 38; k = 9; }
    else { const h = this.fh || 2.05, an = -.30 + Math.sin(t * .16) * .24; if (v) { P.set(Math.sin(an) * 2.35, h * .74, Math.cos(an) * 2.35); L.set(0, h * .60, 0); f = 52; } else { const sx = this.sx === undefined ? -.55 : this.sx; P.set(Math.sin(an) * 2.15 + sx, h * .78, Math.cos(an) * 2.15); L.set(sx, h * .73, 0); f = 38; } k = 5; }
    return { P, L, f, k };
  }
  update(dt, F) {
    this.t += dt; if (this.m === 'furia') { const q = this.t >= (this.f0 || .95) ? 1 : 0; if (q !== this.toma) { this.toma = q; this.snap = 1; } } const g = this.goal(F), q = this.snap ? 1 : 1 - Math.exp(-dt * g.k); this.snap = 0; this.p.lerp(g.P, q); this.l.lerp(g.L, q); this.f += (g.f - this.f) * q; this.sh *= Math.exp(-dt * 6.5); this.shT += dt * 34; const s = this.sh * .055, c = this.c; this.kg = (this.kg || 0) * Math.exp(-dt * 8);
    c.position.set(this.p.x + Math.sin(this.shT * 1.3) * s, this.p.y + Math.sin(this.shT * 1.9 + 1) * s, this.p.z + Math.sin(this.shT * 1.1 + 2) * s * .5); c.up.set(Math.sin(this.shT * 1.7) * s * .5, 1, 0); c.lookAt(this.l.x + Math.sin(this.shT * 1.6 + 3) * s * .6, this.l.y + Math.sin(this.shT * 2.1) * s * .6, this.l.z); const fv = this.f - 3.4 * this.kg; if (Math.abs(c.fov - fv) > .01) { c.fov = fv; c.updateProjectionMatrix(); } c.updateMatrixWorld();
  }
}
