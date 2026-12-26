// Mandos del celular: botones que se acomodan a gusto, modo de solo gestos y la pantalla para moverlos
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const DEF = ['guardia', 'izq', 'der', 'abajo'], PUN = ['jab', 'gancho', 'cuerpo', 'upper'], ESP = ['tecnica', 'poder'];
const NOM = { guardia: 'Guardia', izq: 'Esquiva izquierda', der: 'Esquiva derecha', abajo: 'Agáchate', jab: 'Jab', gancho: 'Gancho', cuerpo: 'Cuerpo', upper: 'Upper', tecnica: 'Técnica', poder: 'Poder' };
// modo: botones o gestos; t tamaño, o que tanto se ven, n nombres (auto, 1, 0), zur pega con la izquierda, gn gestos hechos, pos lugares propios por orientacion
export const MAN0 = () => ({ modo: 'botones', t: 1, o: .8, n: 'auto', zur: 0, gn: 0, pos: {} });
const f = d => `<svg viewBox="0 0 48 48"><path d="${d}"/></svg>`;
export const GES = { toca: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="8.500"/><path fill-rule="evenodd" d="M24 4a20 20 0 100 40 20 20 0 000-40zm0 5a15 15 0 110 30 15 15 0 010-30z"/></svg>', lados: f('M3 24l12-12v8h18v-8l12 12-12 12v-8H15v8z'), izq: f('M5 24l16-15v10h22v10H21v10z'), der: f('M43 24L27 9v10H5v10h22v10z'), aba: f('M24 44L9 28h10V5h10v23h10z'), arr: f('M24 4l15 16H29v23H19V20H9z'), manten: f('M24 5l15 6v11c0 10-6.500 17-15 21C15.500 39 9 32 9 22V11z') };
const DEL = { jab: 'toca', gancho: 'lados', cuerpo: 'aba', upper: 'arr' };
export const icoGesto = t => GES[DEL[t]];

export class Mandos {
  constructor(c) { // {prog(), game, manda(a,d), suelta(), pon(html), guarda(), S, au, tactil, S}
    Object.assign(this, c); const $ = s => document.querySelector(s); this.el = $('#mandos'); this.capa = $('#capa'); this.lz = $('#lienzo'); this.rutaEl = $('#ruta'); this.zonas = $('#gz'); this.bt = {}; for (const b of this.el.querySelectorAll('button')) this.bt[b.dataset.a] = b;
    this.sonda = document.createElement('div'); this.sonda.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'; document.body.append(this.sonda);
    this.dedo = new Map(); this.toque = new Map(); this.ed = 0; this.P = {}; this.marcas = [0, 1].map(() => { const e = document.createElement('div'); e.className = 'tq'; e.innerHTML = '<i></i>'; $('#tacto').append(e); return e; }); this.escucha();
  }
  get m() { return this.prog().aj.man; }
  get gestos() { return this.tactil && !document.body.classList.contains('mando') && this.m.modo === 'gestos'; }
  get ori() { const r = this.capa.getBoundingClientRect(); return r.width / r.height < .8 ? 'alto' : 'ancho'; }
  // ---- lugares
  porDefecto(w, h, t) {
    const c = getComputedStyle(this.sonda), q = { t: parseFloat(c.paddingTop) || 0, r: parseFloat(c.paddingRight) || 0, b: parseFloat(c.paddingBottom) || 0, l: parseFloat(c.paddingLeft) || 0 }, alto = w / h < .8, tac = this.tactil, m = this.m, z = tac && m.zur ? -1 : 1;
    const b = tac ? clamp(alto ? Math.min(w * .145, h * .080) : Math.min(w * .076, h * .148), 44, 62) * t : alto ? 66 : clamp(Math.min(w * .095, h * .175), 52, 82), an = b * .86 + 3, p = alto ? clamp((w / 2 - 15 - b) / 2, b / 2 + 1.5, an) : an, v = Math.max(an, Math.sqrt(Math.max(0, (b + 3) ** 2 - p * p))), iz = q.l + 12 + p + b / 2, de = w - q.r - 12 - p - b / 2, dx = z > 0 ? iz : de, px = z > 0 ? de : iz, cy = h - q.b - 14 - v - b / 2, ys = cy - v - b - 14, xp = z > 0 ? w - q.r - 12 - b / 2 : q.l + 12 + b / 2;
    this.b = b; this.q = q; const P = { guardia: [dx, cy - v], izq: [dx - p, cy], der: [dx + p, cy], abajo: [dx, cy + v], upper: [px, cy - v], jab: [px - z * p, cy], gancho: [px + z * p, cy], cuerpo: [px, cy + v], poder: [xp, ys], tecnica: [xp - z * b * 1.2, ys] };
    if (document.body.classList.contains('teclas')) { P.poder = [w - q.r - 16 - b / 2, h - q.b - 20 - b / 2]; P.tecnica = [P.poder[0] - b * 1.2, P.poder[1]]; } const o = {}; for (const a in P) o[a] = { x: P[a][0], y: P[a][1], k: 1 }; return o;
  }
  acomoda() {
    const r = this.capa.getBoundingClientRect(), w = this.w = r.width, h = this.h = r.height; if (!w || !h) return; const m = this.m, mio = this.tactil && m.pos[this.ori];
    for (let t = m.t; ; t -= .04) { // si a ese tamaño ya no caben, se usa el mas grande que si cabe
      const P = this.P = this.porDefecto(w, h, t); if (mio) for (const a in mio) if (P[a]) P[a] = { x: mio[a][0] * w, y: mio[a][1] * h, k: mio[a][2] || 1, mio: 1 };
      for (const a in P) { P[a].d = this.b * P[a].k; this.limita(P[a]); } if (!this.tactil || this.relaja() || t < .72) break; }
    for (const a in this.P) this.pinta(a); this.el.style.setProperty('--op', this.tactil ? m.o : .9); this.el.classList.toggle('ges', this.gestos && !this.ed); document.body.classList.toggle('zurdo', !!(this.tactil && m.zur)); this.nombres(); this.ponRuta(); if (this.ed) this.ponPanel();
  }
  relaja() { // separa los que se encimen, sin tocar a los demas
    const P = Object.values(this.P); let mx = 0; for (let n = 0; n < 90; n++) { mx = 0; for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i], b = P[j]; let x = b.x - a.x, y = b.y - a.y; const l = Math.hypot(x, y) || 1, f = (a.d + b.d) / 2 + 2 - l; if (f > .3) { mx = Math.max(mx, f); x /= l; y /= l; const k = f * .52; a.x -= x * k; a.y -= y * k; b.x += x * k; b.y += y * k; } } if (mx < .5) return true; for (const q of P) this.limita(q); } return mx < 2;
  }
  limita(q) { const g = q.d / 2 + 4; q.x = clamp(q.x, this.q.l + g, this.w - this.q.r - g); q.y = clamp(q.y, this.q.t + 106 + g, this.h - this.q.b - g); }
  pinta(a) { const q = this.P[a], s = this.bt[a].style; s.left = q.x.toFixed(1) + 'px'; s.top = q.y.toFixed(1) + 'px'; s.setProperty('--d', q.d.toFixed(1) + 'px'); }
  nombres() { const n = this.m.n; this.el.classList.toggle('nom', !this.tactil || this.ed > 0 || n === 1 || (n === 'auto' && (!!this.game.guia || this.prog().visto < 3))); }
  ponRuta() { // la guia del combo va arriba de la cruz; si ahi no cabe, abajo al centro
    const s = this.rutaEl.style, D = DEF.map(a => this.P[a]), y = Math.min(...D.map(q => q.y - q.d / 2)), x0 = Math.min(...D.map(q => q.x - q.d / 2)), x1 = Math.max(...D.map(q => q.x + q.d / 2)), te = document.body.classList.contains('teclas'); let c = 'centro'; s.left = s.right = s.bottom = '';
    if (te) { s.left = '26px'; s.bottom = '26px'; c = ''; } else if (!this.gestos && !(this.game.guia && this.m.zur && this.ori === 'ancho') && y > this.h * .42 && x1 - x0 < this.w * .6) { s.bottom = (this.h - y + 12) + 'px'; if ((x0 + x1) / 2 < this.w / 2) { s.left = Math.max(12, x0) + 'px'; c = ''; } else { s.right = Math.max(12, this.w - x1) + 'px'; c = 'fin'; } } else { s.left = '0'; s.right = '0'; s.bottom = (this.gestos ? 26 : 16) + this.q.b + 'px'; } this.rutaEl.dataset.c = c;
  }
  muestraZonas() { const v = this.gestos && this.game.f && !this.game.pausa && !this.el.hidden && this.m.gn < 12 && this.game.f.fase !== 'fin'; if (v === this.zv) return; this.zv = v; this.zonas.hidden = !v; if (v) this.zonas.innerHTML = this.ladoTxt(this.m.zur ? 1 : 0) + this.ladoTxt(this.m.zur ? 0 : 1); }
  ladoTxt(pega) { const l = (g, t) => `<span>${GES[g]}${t}</span>`; return `<div>${pega ? '<b>Este lado pega</b>' + l('toca', 'Jab') + l('lados', 'Gancho') + l('aba', 'Cuerpo') + l('arr', 'Upper') : '<b>Este lado defiende</b>' + l('manten', 'Mantén: guardia') + l('lados', 'Esquiva') + l('aba', 'Agáchate') + l('arr', 'Técnica o poder')}</div>`; }
  // ---- entrada
  escucha() {
    const M = this.el, L = this.lz, D = this.dedo, on = (b, v) => { if (b) b.classList.toggle('on', v); };
    M.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); if (this.ed) { this.agarra(e, b); return; } this.au.unlock(); D.set(e.pointerId, b); try { b.setPointerCapture(e.pointerId); } catch (x) { } on(b, true); this.manda(b.dataset.a, true); });
    M.addEventListener('pointermove', e => { // el pulgar puede resbalar de un boton de defensa a otro
      if (this.ed) { this.arrastra(e); return; } const b = D.get(e.pointerId); if (!b || !b.classList.contains('def')) return; const el = document.elementFromPoint(e.clientX, e.clientY), n = el && el.closest && el.closest('#mandos .def'); if (n && n !== b) { on(b, false); this.manda(b.dataset.a, false); D.set(e.pointerId, n); on(n, true); this.manda(n.dataset.a, true); } });
    const alza = e => { if (this.ed) { this.deja(e); return; } const b = D.get(e.pointerId); if (!b) return; D.delete(e.pointerId); on(b, false); this.manda(b.dataset.a, false); }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) M.addEventListener(t, alza);
    M.addEventListener('contextmenu', e => e.preventDefault()); L.addEventListener('contextmenu', e => e.preventDefault());
    L.addEventListener('pointerdown', e => { this.au.unlock(); if (this.ed) { this.elige(null); return; } this.gestos ? this.gBaja(e) : this.sBaja(e); }); L.addEventListener('pointermove', e => this.gestos ? this.gMueve(e) : this.sMueve(e)); for (const t of ['pointerup', 'pointercancel']) L.addEventListener(t, e => { this.gestos ? this.gSube(e, t === 'pointercancel') : this.sSube(e); });
  }
  limpia() { for (const b of Object.values(this.bt)) b.classList.remove('on'); this.dedo.clear(); for (const q of this.toque.values()) { clearTimeout(q.to); this.apaga(q); } this.toque.clear(); if (this.g0) { clearTimeout(this.g0.to); this.g0 = null; } }
  una(a) { this.manda(a, true); this.manda(a, false); }
  // con botones quedan los gestos sencillos de siempre: deslizar esquiva, tocar da jab, dejar el dedo cubre
  sBaja(e) { const g = this.g0 = { x: e.clientX, y: e.clientY, id: e.pointerId, h: 0 }; g.to = setTimeout(() => { if (this.g0 === g && !g.h) { g.h = 2; this.manda('guardia', true); } }, 260); }
  sMueve(e) { const g = this.g0; if (!g || g.h || e.pointerId !== g.id) return; const dx = e.clientX - g.x, dy = e.clientY - g.y; if (Math.hypot(dx, dy) > 26) { g.h = 1; this.una(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'izq' : 'der') : dy > 0 ? 'abajo' : 'upper'); } }
  sSube(e) { const g = this.g0; if (!g || e.pointerId !== g.id) return; clearTimeout(g.to); if (g.h === 2) this.manda('guardia', false); else if (!g.h && e.type === 'pointerup') this.una('jab'); this.g0 = null; }
  // solo gestos: un pulgar defiende y el otro pega; se puede encadenar sin levantar el dedo
  gBaja(e) {
    const f = this.game.f; if (!f || this.game.pausa) return; const pega = (e.clientX > this.w / 2) !== !!this.m.zur, q = { id: e.pointerId, x: e.clientX, y: e.clientY, cx: e.clientX, cy: e.clientY, pega, dir: null, h: 0, mk: this.marcas[pega ? 1 : 0] }; this.toque.set(q.id, q); this.enciende(q);
    if (f.fase === 'cuentaJ' || f.J.estado === 'atrapado' || (f.ven && f.ven.red)) { q.h = 3; this.una('jab'); this.marca(q, 'toca'); return; }
    // dedo quieto: jab o guardia. Si ya se esta moviendo se espera, para no soltar un golpe de mas al deslizar
    const ya = () => { if (q.dir || q.h || !this.toque.has(q.id)) return; if (Math.hypot(q.cx - q.x, q.cy - q.y) > 5) { q.to = setTimeout(ya, 60); return; } q.h = 1; if (pega) this.hecho(q, 'jab', 'toca'); else { this.manda('guardia', true); this.marca(q, 'manten', 1); this.cuenta(); } }; q.to = setTimeout(ya, pega ? 150 : 60);
  }
  gMueve(e) {
    const q = this.toque.get(e.pointerId); if (!q || q.h === 3) return; q.cx = e.clientX; q.cy = e.clientY; const dx = e.clientX - q.x, dy = e.clientY - q.y, l = Math.hypot(dx, dy), U = clamp(Math.min(this.w, this.h) * .048, 16, 26), n = performance.now(); if (l < (q.dir ? U * 1.7 : U)) return;
    const d = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'izq' : 'der') : dy < 0 ? 'arr' : 'aba'; q.x = e.clientX; q.y = e.clientY; if (q.dir && ((d === q.dir && n - q.tm < 190) || n - q.tg < 110)) { q.tm = n; return; } q.dir = d; q.tg = q.tm = n; clearTimeout(q.to); this.mueveMarca(q);
    if (q.pega) { if (d === 'izq' || d === 'der') { const f = this.game.f; if (f && f.J.estado !== 'ataca') f.J.lado = d === 'der' ? 1 : -1; } this.hecho(q, d === 'arr' ? 'upper' : d === 'aba' ? 'cuerpo' : 'gancho', d); }
    else { const f = this.game.f; this.hecho(q, d === 'arr' ? (f && f.J.furia >= 3 ? 'poder' : 'tecnica') : d === 'aba' ? 'abajo' : d, d); }
  }
  gSube(e, corta) { const q = this.toque.get(e.pointerId); if (!q) return; this.toque.delete(e.pointerId); clearTimeout(q.to); if (q.pega && !q.dir && !q.h && !corta) this.hecho(q, 'jab', 'toca'); if (!q.pega && q.h === 1) this.manda('guardia', false); this.apaga(q); }
  hecho(q, a, ic) { this.una(a); this.marca(q, ic); this.cuenta(); }
  cuenta() { if (this.m.gn < 12) { this.m.gn++; if (this.m.gn === 12) this.guarda(); this.muestraZonas(); } }
  enciende(q) { const s = q.mk; clearTimeout(s.to); s.classList.remove('hecho', 'fijo'); s.classList.toggle('pega', q.pega); s.classList.add('va'); this.mueveMarca(q); }
  mueveMarca(q) { q.mk.style.left = q.x + 'px'; q.mk.style.top = q.y + 'px'; }
  marca(q, ic, fijo) { const s = q.mk; s.firstChild.innerHTML = GES[ic]; s.classList.remove('hecho'); void s.offsetWidth; s.classList.toggle('fijo', !!fijo); s.classList.add('hecho'); s.tm = performance.now(); }
  apaga(q) { const s = q.mk, r = s.classList.contains('fijo') ? 0 : 340 - (performance.now() - (s.tm || 0)), x = () => s.classList.remove('va', 'fijo'); clearTimeout(s.to); if (r > 0) s.to = setTimeout(x, r); else x(); }
  // ---- pantalla para acomodar
  editor(vuelve) {
    const m = this.m; this.limpia(); this.ed = 1; this.sel = null; const ver = this.el.hidden; this.el.hidden = false; document.body.classList.add('editando'); this.el.classList.add('edit'); this.acomoda();
    this.pon(`<section class="p ed"><div class="edc"><h2>Tus botones</h2><p>Arrastra cada uno a donde te quede cómodo. Toca uno para cambiar solo su tamaño.</p><label><span id="edL"></span><input type="range" id="edS" min="70" max="160"></label><label><span>Qué tanto se ven</span><input type="range" id="edO" min="25" max="100" value="${Math.round(m.o * 100)}"></label><div class="fila"><button class="cta" id="edB">Listo</button><button class="vol" id="edR">Restablecer</button></div></div></section>`);
    const $ = s => document.querySelector(s); this.panel = $('.edc'); this.ponPanel(); $('#edS').oninput = e => { const v = +e.target.value / 100; if (this.sel) { this.P[this.sel].k = v / m.t; this.guardaPos(this.sel); } else m.t = v; this.acomoda(); if (this.sel) { this.separa(this.sel); this.guardaPos(this.sel); this.pinta(this.sel); } };
    $('#edO').oninput = e => { m.o = +e.target.value / 100; this.el.style.setProperty('--op', m.o); }; $('#edR').onclick = () => { this.S.ui(); delete m.pos[this.ori]; m.t = 1; m.o = .8; $('#edO').value = 80; this.elige(null); this.acomoda(); }; $('#edB').onclick = () => { this.S.back(); this.ed = 0; this.sel = null; this.panel = null; this.marcaSel(); document.body.classList.remove('editando'); this.el.classList.remove('edit'); this.el.hidden = ver; this.acomoda(); this.guarda(); vuelve(); }; this.elige(null);
  }
  ponPanel() { const e = this.panel; if (!e) return; const w = this.w, izq = [], der = []; for (const q of Object.values(this.P)) (q.x < w / 2 ? izq : der).push(q.x < w / 2 ? q.x + q.d / 2 : q.x - q.d / 2); e.style.maxWidth = this.ori === 'ancho' ? Math.max(250, 2 * Math.min(w / 2 - Math.max(0, ...izq), Math.min(w, ...der) - w / 2) - 20) + 'px' : ''; }
  fueraPanel(q) { const e = this.panel; if (!e) return; const r = e.getBoundingClientRect(), c = this.capa.getBoundingClientRect(), g = q.d / 2 + 5, x0 = r.left - c.left - g, x1 = r.right - c.left + g, y1 = r.bottom - c.top + g; if (q.x <= x0 || q.x >= x1 || q.y >= y1) return; const o = [[q.x - x0, () => q.x = x0, x0 >= this.q.l + g], [x1 - q.x, () => q.x = x1, x1 <= this.w - this.q.r - g], [y1 - q.y, () => q.y = y1, y1 <= this.h - this.q.b - g]].filter(z => z[2]).sort((a, b) => a[0] - b[0]); if (o.length) o[0][1](); }
  elige(a) { this.sel = a === this.sel ? null : a; this.marcaSel(); const L = document.querySelector('#edL'), s = document.querySelector('#edS'); if (!L) return; L.textContent = this.sel ? 'Tamaño de ' + NOM[this.sel] : 'Tamaño de todos'; s.value = Math.round((this.sel ? this.P[this.sel].k * this.m.t : this.m.t) * 100); }
  marcaSel() { for (const a in this.bt) this.bt[a].classList.toggle('elegido', a === this.sel); }
  voltea() { const p = this.m.pos; for (const o in p) { const n = {}; for (const a in p[o]) { const [x, y, k] = p[o][a]; n[a === 'izq' ? 'der' : a === 'der' ? 'izq' : a] = [+(1 - x).toFixed(4), y, k]; } p[o] = n; } }
  guardaPos(a) { const q = this.P[a], p = this.m.pos, o = this.ori; (p[o] || (p[o] = {}))[a] = [+(q.x / this.w).toFixed(4), +(q.y / this.h).toFixed(4), +q.k.toFixed(3)]; }
  agarra(e, b) { const a = b.dataset.a, q = this.P[a]; this.ag = { id: e.pointerId, a, dx: e.clientX - q.x, dy: e.clientY - q.y, x0: q.x, y0: q.y, m: 0 }; try { b.setPointerCapture(e.pointerId); } catch (x) { } b.classList.add('tomado'); }
  arrastra(e) {
    const g = this.ag; if (!g || e.pointerId !== g.id) return; const q = this.P[g.a]; let x = e.clientX - g.dx, y = e.clientY - g.dy; if (!g.m) { if (Math.hypot(x - g.x0, y - g.y0) < 6) return; g.m = 1; this.panel && this.panel.classList.add('lejos'); }
    for (const a in this.P) if (a !== g.a) { const o = this.P[a]; if (Math.abs(o.x - x) < 6) x = o.x; if (Math.abs(o.y - y) < 6) y = o.y; } q.x = x; q.y = y; this.limita(q); this.fueraPanel(q); this.pinta(g.a);
  }
  deja(e) { const g = this.ag; if (!g || e.pointerId !== g.id) return; this.ag = null; this.bt[g.a].classList.remove('tomado'); this.panel && this.panel.classList.remove('lejos'); if (!g.m) { this.S.ui(); this.elige(g.a); return; } if (!this.separa(g.a)) { this.P[g.a].x = g.x0; this.P[g.a].y = g.y0; } this.pinta(g.a); this.guardaPos(g.a); this.ponRuta(); this.S.ui(); }
  separa(a) { // si cae encima de otro, se recorre al hueco mas cercano
    const q = this.P[a]; for (let n = 0; n < 40; n++) { let c = null, d = 1e9; for (const o in this.P) if (o !== a) { const p = this.P[o], l = Math.hypot(q.x - p.x, q.y - p.y) - (q.d + p.d) / 2 - 3; if (l < d) { d = l; c = p; } } if (d >= 0) return true; let vx = q.x - c.x, vy = q.y - c.y; const l = Math.hypot(vx, vy); if (l < 1) { vx = 0; vy = -1; } else { vx /= l; vy /= l; } const an = n > 12 ? (n % 2 ? .7 : -.7) : 0, x = vx * Math.cos(an) - vy * Math.sin(an), y = vx * Math.sin(an) + vy * Math.cos(an); q.x += x * (-d + .5); q.y += y * (-d + .5); this.limita(q); this.fueraPanel(q); } return false;
  }
}
