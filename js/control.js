// Control de consola: lo detecta al conectarse, pelea y recorre los menús con él, y pone sus letras en las guías
// botones por su lugar, igual que la cruz de la pantalla: abajo cuerpo, derecha gancho, izquierda jab, arriba upper
const PA = { 0: 'cuerpo', 1: 'gancho', 2: 'jab', 3: 'upper', 4: 'guardia', 5: 'tecnica', 6: 'guardia', 7: 'poder', 12: 'guardia', 13: 'abajo', 14: 'izq', 15: 'der' };
const NOM = { xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menú'], play: ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Share', 'Options'], nin: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+'] };
const TOC = { jab: 2, gancho: 1, cuerpo: 0, upper: 3, guardia: 4, tecnica: 5, poder: 7 }, FL = [[12, -1, -1], [15, -1, 1], [13, 1, 1], [14, 1, -1]];
const marca = id => /xbox|xinput|045e/i.test(id) ? 'xbox' : /054c|playstation|dualshock|dualsense|sony|^wireless controller/i.test(id) ? 'play' : /057e|nintendo|joy-?con|switch|pro controller/i.test(id) ? 'nin' : 'xbox';
// un control de verdad; algunos audífonos y teclados también se anuncian como control
const sirve = g => g && g.connected && (g.mapping === 'standard' || (!g.mapping && g.buttons.length >= 8 && g.axes.length >= 2));
const RAIZ = 'button:not([disabled]),input[type=range]', PRIMERO = ['.uno', '.cta', '.sig', '.sel', 'button'];

export class Control {
  constructor(c) { // {game, pant, tactil, au, manda(a,d), pausa(v), puerta(), cambia()}
    Object.assign(this, c); this.on = false; this.tipo = 'xbox'; this.pv = {}; this.eje = ''; this.rep = 0; this.ult = null; this.av = document.createElement('div'); this.av.id = 'avCon'; this.av.setAttribute('role', 'status'); document.querySelector('#capa').append(this.av);
    this.todos(); // en Android los botones llegan a la página desde la primera vez que se pregunta por ellos
    addEventListener('gamepadconnected', e => { if (sirve(e.gamepad)) { this.tipo = marca(e.gamepad.id); this.avisa('Control conectado'); } });
    addEventListener('gamepaddisconnected', () => { if (!this.on || this.todos().length) return; this.suelta(); this.modo(false); this.pausa(true); this.avisa('Se desconectó el control'); });
    // manda lo último que se usó: con el dedo regresan los botones de la pantalla
    addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') this.modo(false); }, true); addEventListener('keydown', e => { if (e.isTrusted) this.modo(false); }, true);
  }
  todos() { try { return [...navigator.getGamepads()].filter(sirve); } catch (e) { return []; } }
  avisa(t) { this.av.textContent = t; this.av.classList.remove('va'); void this.av.offsetWidth; this.av.classList.add('va'); }
  modo(v, tipo = this.tipo) {
    if (v === this.on && tipo === this.tipo) return; this.on = v; this.tipo = tipo; const c = document.body.classList; c.toggle('mando', v); if (this.tactil) c.toggle('teclas', v); else c.add('teclas');
    for (const e of document.querySelectorAll('.ig[data-t],#mandos button')) e.dataset.m = this.nom(e.dataset.t || e.dataset.a); this.cambia();
  }
  nom(a) { return NOM[this.tipo][TOC[a]] || ''; }
  get menu() { return [...this.pant.querySelectorAll(RAIZ)].filter(b => b.getClientRects().length && !b.closest('[inert]')); }

  // ---- lectura, una vez por cuadro
  lee() {
    const dt = this.game.t - (this.t0 || 0); this.t0 = this.game.t;
    const L = this.todos(), n = {}; let quien = null, sx = 0, sy = 0, ry = 0;
    for (const g of L) {
      let algo = 0; const pon = i => { n[i] = algo = 1; }; g.buttons.forEach((b, i) => { if (b.pressed || b.value > .4) pon(i); }); const x = g.axes[0] || 0, y = g.axes[1] || 0; if (Math.hypot(x, y) > Math.hypot(sx, sy)) { sx = x; sy = y; if (Math.hypot(x, y) > .55) algo = 1; }
      if (g.mapping === 'standard') { if (Math.abs(g.axes[3] || 0) > .3) ry = g.axes[3]; } else if (g.axes.length > 9) { const k = (g.axes[9] + 1) * 3.5, r = Math.round(k); if (Math.abs(k - r) < .1 && r >= 0 && r < 8) { const X = [0, 1, 1, 1, 0, -1, -1, -1][r], Y = [-1, -1, 0, 1, 1, 1, 0, -1][r]; if (X) pon(X > 0 ? 15 : 14); if (Y) pon(Y > 0 ? 13 : 12); } } // cruz de los controles genéricos
      if (algo) quien = g;
    }
    this.palanca(sx, sy); if (this.eje) n[this.eje] = 1; if (quien) this.modo(true, marca(quien.id));
    const pelea = this.game.f && !this.game.pausa && !this.menu.length, de = o => new Set(Object.keys(o).map(i => PA[i])), antes = de(this.pv), ya = de(n);
    for (const i in n) if (!this.pv[i]) { this.au.unlock(); if (this.puerta()) continue; if (+i === 9 && (pelea || this.game.pausa)) this.pausa(); else if (pelea) { if (PA[i] && !antes.has(PA[i])) this.pulsa(PA[i], true); } else this.elige(+i); }
    for (const a of antes) if (a && !ya.has(a)) this.pulsa(a, false);
    if (!pelea && this.on) this.recorre(n, dt, ry); this.pv = n;
  }
  // una sola dirección a la vez, para que una diagonal no esquive y agache al mismo tiempo
  palanca(x, y) { const v = { 14: -x, 15: x, 12: -y, 13: y }; let m = '', k = .55; for (const i in v) if (v[i] > k) { k = v[i]; m = i; } if (this.eje && v[this.eje] > .4 && v[this.eje] > k * .7) return; this.eje = m; }
  pulsa(a, d) { const b = document.querySelector(`#mandos [data-a=${a}]`); b && b.classList.toggle('on', d); this.manda(a, d); }
  suelta() { for (const i in this.pv) if (PA[i]) this.pulsa(PA[i], false); this.pv = {}; this.eje = ''; }
  vibra(p) { if (!this.on) return false; for (const g of this.todos()) { const v = g.vibrationActuator; if (v && v.playEffect) try { const q = v.playEffect('dual-rumble', { duration: Math.max(40, p * 3), weakMagnitude: Math.min(1, .3 + p / 60), strongMagnitude: Math.min(1, p / 45) }); q && q.catch && q.catch(() => { }); } catch (e) { } } return true; }

  // ---- menús
  recorre(n, dt, ry) {
    const L = this.menu; if (!L.length) return; const a = document.activeElement; if (!L.includes(a)) this.enfoca(this.vuelve(L)); else this.ult = this.seña(a);
    let d = 0; for (const [i] of FL) if (n[i]) d = i; if (!d) this.rep = 0; else if (this.pv[d] && (this.rep -= dt) < 0) { this.rep = .12; this.mueve(d); }
    if (ry) { const e = [...this.pant.querySelectorAll('*')].find(e => e.scrollHeight > e.clientHeight + 4 && e.getClientRects().length && /auto|scroll/.test(getComputedStyle(e).overflowY)); if (e) e.scrollTop += ry * dt * 900; }
  }
  // al redibujarse la pantalla, sigue en el mismo botón si todavía existe
  seña(e) { const t = this.pant.querySelector('h2'); return { id: e.id, car: e.classList.contains('car'), pa: (e.closest('.seg[id]') || {}).id, v: e.dataset.v, h: t && t.textContent }; }
  vuelve(L) {
    const u = this.ult, t = this.pant.querySelector('h2'), igual = u && u.h === (t && t.textContent); let e = null; if (u && u.car) e = L.find(b => b.matches('.car.sel')); if (!e && igual) e = L.find(b => u.id ? b.id === u.id : u.pa && b.dataset.v === u.v && (b.closest('.seg[id]') || {}).id === u.pa);
    for (const s of PRIMERO) e = e || L.find(b => b.matches(s)); return e || L[0];
  }
  enfoca(e) { if (!e) return; e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); this.ult = this.seña(e); }
  mueve(d) {
    const L = this.menu, a = document.activeElement; if (!L.includes(a)) { this.enfoca(this.vuelve(L)); return; } const [, s, lado] = FL.find(f => f[0] === d), hz = d > 13;
    if (hz && a.type === 'range') { const p = (a.max - a.min) / 20; a.value = +a.value + lado * p; a.dispatchEvent(new Event('input', { bubbles: true })); a.dispatchEvent(new Event('change', { bubbles: true })); return; }
    const r = a.getBoundingClientRect(), w = hz ? lado : s; let m = null, mp = 1e9; // el más cercano hacia ese lado
    for (const b of L) { if (b === a) continue; const q = b.getBoundingClientRect(), av = hz ? (w > 0 ? q.left - r.right : r.left - q.right) : (w > 0 ? q.top - r.bottom : r.top - q.bottom); if (av < -6) continue; const o = hz ? Math.max(0, q.top - r.bottom, r.top - q.bottom) : Math.max(0, q.left - r.right, r.left - q.right), c = hz ? Math.abs(q.top + q.bottom - r.top - r.bottom) / 2 : Math.abs(q.left + q.right - r.left - r.right) / 2; if (hz && o > 0) continue; const p = Math.max(0, av) + o * 2 + c * .15; if (p < mp) { mp = p; m = b; } }
    if (m) this.enfoca(m);
  }
  elige(i) {
    const L = this.menu; if (!L.length) return; if (i >= 12 && i < 16) { this.rep = .38; this.mueve(i); return; }
    if (i === 0 || i === 9) { const a = document.activeElement; if (!L.includes(a)) this.enfoca(this.vuelve(L)); else if (a.type !== 'range') a.click(); }
    else if (i === 1) this.atras(L);
    else if (i === 4 || i === 5) { const T = L.filter(b => b.closest('.tb')), k = T.findIndex(b => b.classList.contains('y')), b = T[k + (i === 5 ? 1 : -1)]; if (k >= 0 && b) { b.click(); this.enfoca(b); } } // pestañas de la ficha
  }
  atras(L) { for (const t of ['Volver', 'Listo', 'Seguir', 'Cancelar', 'Salir', 'Inicio', 'Menú', 'Después', 'Cartelera']) { const b = L.find(b => { const x = b.textContent.trim(); return x.startsWith(t) && !x.startsWith('Salir de la pelea'); }); if (b) { b.click(); return; } } }
  tabla() { const N = NOM[this.tipo], k = (...l) => l.map(x => `<kbd>${x}</kbd>`).join(''), f = (t, d) => `<div><dt>${t}</dt><dd>${d}</dd></div>`; return `<dl class="mov">${f(k('←', '→'), 'Esquivar, con la cruz o la palanca')}${f(k('↓'), 'Agacharse')}${f(k(N[4], N[6]), 'Guardia, mantener (o ↑)')}${f(k(N[2], N[1]), 'Jab y gancho')}${f(k(N[0], N[3]), 'Cuerpo y upper')}${f(k(N[5], N[7]), 'Técnica y poder')}${f(k(N[9]), 'Pausa')}${f(k(N[0], N[1]), 'En los menús: elegir y volver')}</dl>`; }
}
