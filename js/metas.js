// Metas: campanadas y récords de cada monstruo, aspectos, pelea del día y noche sin fin
import { CHARS, escalera } from './chars.js';
import { M } from './moves.js';
import { ASPECTOS, GUANTES, PIDE, TOTAL, RETO, PROPIO, TOQUES, REGLAS, viste, cuantas, aspAbierto, guaAbierto, mejorNoche, reparte, hoy, fechaLarga, delDia, rivalDia, reglaNoche } from './premios.js';

const CP = '<path d="M12 1.500a2 2 0 012 2v.700c3.100.900 5.200 3.700 5.200 7.100V16l2 3.200H2.800l2-3.200v-4.700c0-3.400 2.100-6.200 5.200-7.100v-.700a2 2 0 012-2zM9.300 20.600h5.400a2.700 2.700 0 01-5.400 0z"/>', bits = v => (v & 1) + (v >> 1 & 1) + (v >> 2 & 1);
export const camp1 = c => `<svg class="cb ${c || ''}" viewBox="0 0 24 24" aria-hidden="true">${CP}</svg>`, camps = v => `<i class="cam" role="img" aria-label="${bits(v)} de 3 campanadas">${[0, 1, 2].map(i => camp1(v >> i & 1 ? 'y' : '')).join('')}</i>`;
export const marcador = t => { const s = Math.round(t * 2); return (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'); }; // el reloj del ring corre al doble

// colores de como salió cada uno: cuerpo y guantes
const ORIG = { lobo: ['#5a4a42', '#8e1f22', '#a02a2a', '#4a0e10'], momia: ['#a89268', '#d0a04a', '#b89c56', '#5f5030'], galvano: ['#928c89', '#8a5a34', '#7c5230', '#3a2619'], farol: ['#1f4248', '#2f9a8c', '#36685c', '#173029'], vesperia: ['#dccbca', '#7a1230', '#43324a', '#1c151e'], umbra: ['#2a2040', '#e6d8cc', '#e6d4ca', '#a8948a'], tizon: ['#d9691c', '#2e2523', '#4a3226', '#1c130f'] };

export function metas(X) {
  const { $, pant, pon, S, au, esc, foco, guarda, game, cam, escena, prepara, termina, trae, ver, cara } = X, P = X.prog, corto = id => CHARS[id].nombre.replace('Maestro ', ''), nada = () => Object.keys(P().vence).every(k => !Object.keys(P().vence[k]).length);
  const conoce = () => [...new Set([...P().abiertos, ...Object.values(P().vence).flatMap(v => Object.keys(v))])];
  const barra = (n, t, marcas = []) => `<div class="mb"><s style="width:${Math.min(100, n / t * 100).toFixed(1)}%"></s>${marcas.map(p => `<q class="${n >= p ? 'y' : ''}" style="left:${(p / t * 100).toFixed(1)}%"></q>`).join('')}</div>`;
  const resumen = yo => { const n = cuantas(P(), yo), i = PIDE.findIndex(p => n < p); return `<div class="meta">${barra(n, TOTAL, PIDE)}<span>${camp1('y')}<b>${n} de ${TOTAL}</b> campanadas</span><em>${n >= TOTAL ? 'Ya las tienes todas' : i < 0 ? 'Ya ganaste sus tres aspectos' : `Con ${PIDE[i]} ganas el aspecto ${esc(ASPECTOS[yo][i].n)}`}</em></div>`; };
  const seguro = () => { const p = P(); for (const k of ['camp', 'prop', 'tiem', 'noche', 'asp', 'gua']) if (!p[k] || typeof p[k] !== 'object') p[k] = {}; if (!Array.isArray(p.sellos)) p.sellos = []; return p; };
  const luce = yo => { const p = seguro(), a = p.asp[yo], g = p.gua[yo]; return [a && aspAbierto(p, yo, a) ? a : '', g && guaAbierto(p, g) ? g : '']; };

  // ---- pestañas de la ficha
  function pestCamp(id) {
    const p = seguro(), L = escalera(id), v = p.vence[id] || {}, sg = L.findIndex(r => !v[r]), q = p.prop[id] | 0, nn = p.noche[id] | 0;
    return `<div class="cmp">${resumen(id)}<ul class="pr">${PROPIO[id].map(([t], i) => `<li class="${q >> i & 1 ? 'y' : ''}">${camp1(q >> i & 1 ? 'y' : '')}<span>${esc(t)}</span></li>`).join('')}</ul><h3>Contra cada rival</h3><ul class="rr">${L.map((r, i) => { const ve = p.abiertos.includes(r) || v[r] || i === sg || sg < 0, c = ((p.camp[id] || {})[r]) | 0, pt = p.mejor[id + r] | 0, t = p.tiem[id + r]; return `<li class="${ve ? '' : 'no'}"><i class="cr" style="${cara(r)}"></i><div><b>${ve ? esc(corto(r)) : 'Aún no'}</b><small>${ve ? esc(RETO[r][0]) : 'Gana la pelea anterior'}</small></div><div class="rc">${camps(c)}${pt ? `<small>${pt} puntos</small>` : ''}${t ? `<small>nocaut en ${marcador(t)}</small>` : ''}</div></li>`; }).join('')}</ul><p class="nota">Cada reto se cumple en una sola pelea de la cartelera, y hay que ganarla.${nn ? ` Su mejor noche sin fin: ${nn} ${nn === 1 ? 'rival' : 'rivales'}.` : ''}</p></div>`;
  }
  const pide = (id, k, x) => { const p = P(); if (k === 'a') { const i = ASPECTOS[id].indexOf(x); return `${x.t}. ${aspAbierto(p, id, x.id) ? '' : `Se gana con ${PIDE[i]} campanadas de ${corto(id)}; lleva ${cuantas(p, id)}.`}`; } return guaAbierto(p, x.id) ? `Guantes ${x.n}. Los puede llevar cualquier monstruo.` : x.s ? `Se ganan con ${x.s === 1 ? 'la primera pelea del día' : x.s + ' peleas del día'}; llevas ${p.sellos.length}.` : `Se ganan al vencer a ${x.v} rivales en una noche sin fin; tu mejor noche es de ${mejorNoche(p)}.`; };
  const mu = (k, id, n, c, ab, y) => `<button class="mu ${ab ? '' : 'no'} ${y ? 'y' : ''}" data-k="${k}" data-i="${id}"><i style="background:linear-gradient(135deg,${c[0]} 49%,${c[1]} 51%)"></i><span>${esc(n)}</span></button>`;
  function pestAsp(id) {
    const p = seguro(), [a, g] = luce(id);
    return `<div class="asp"><b>Aspecto</b><div class="mus">${mu('a', '', 'Original', ORIG[id].slice(0, 2), 1, !a)}${ASPECTOS[id].map(x => mu('a', x.id, x.n, x.col, aspAbierto(p, id, x.id), a === x.id)).join('')}</div><b>Guantes</b><div class="mus">${mu('g', '', 'Los suyos', ORIG[id].slice(2), 1, !g)}${GUANTES.map(x => mu('g', x.id, x.n, [x.col, x.p.b], guaAbierto(p, x.id), g === x.id)).join('')}</div></div><p class="nota" id="aT" aria-live="polite"></p>`;
  }
  // tocar una muestra la prueba en el monstruo; si ya es tuya, se queda puesta
  function armaAsp(id) {
    const cont = $('#fD'), p = seguro(); let [a, g] = luce(id); const T = t => { $('#aT').textContent = t; }, pinta = () => { const s = X.solo(); if (s && s.ch.name === id) viste(s.ch, a, g); }; T('Toca uno para probarlo.');
    cont.querySelectorAll('.mu').forEach(b => b.onclick = () => {
      const k = b.dataset.k, i = b.dataset.i, x = k === 'a' ? ASPECTOS[id].find(q => q.id === i) : GUANTES.find(q => q.id === i), ab = !b.classList.contains('no'); if (k === 'a') a = i; else g = i; pinta(); T(x ? pide(id, k, x) : k === 'a' ? 'Como salió de la noche.' : 'Los guantes con los que empezó.'); cont.querySelectorAll(`.mu[data-k=${k}]`).forEach(q => { q.classList.toggle('ve', q === b); if (ab) q.classList.toggle('y', q === b); });
      if (ab) { S.ui(); if (k === 'a') p.asp[id] = i; else p.gua[id] = i; guarda(); const s = X.solo(); if (s && s.ch.name === id && !s.move) s.play(k === 'a' ? M[id + '_saluda'] || M.rugido : M[id + '_ganchoD'] || M.rugido, { speed: k === 'a' ? 1.1 : 1 }); } else S.block();
    });
    return () => { [a, g] = luce(id); pinta(); }; // al cambiar de pestaña vuelve a lo que lleva puesto
  }

  // ---- durante la pelea
  const lista = (f, v) => TOQUES(f.idR).map((t, i) => `<li class="${v >> i & 1 ? 'y' : ''}">${camp1(v >> i & 1 ? 'y' : '')}<span>${esc(t)}</span></li>`).join('');
  // al final: las tres del rival y las propias que cayeron en esta pelea; las nuevas se encienden una por una
  const logrado = (f, c, g) => `<div class="log"><ul class="toq">${TOQUES(f.idR).map((t, i) => { const y = c.v >> i & 1, n = y && !(c.v0 >> i & 1); return `<li class="${n ? 'n' : y ? 'y' : ''}">${camp1(n ? '' : y ? 'y' : '')}<span>${esc(t)}</span></li>`; }).join('')}${PROPIO[f.idJ].map(([t], i) => (c.q & ~c.q0) >> i & 1 ? `<li class="n">${camp1()}<span>${esc(t)}</span></li>` : '').join('')}</ul>${!g && f.lis && Object.keys(f.lis).length ? '<p class="con">Cumpliste un reto, pero solo cuenta si ganas.</p>' : ''}${g ? resumen(f.idJ) : ''}</div>`;
  const suena = () => pant.querySelectorAll('.toq li.n').forEach((li, i) => setTimeout(() => { if (!li.isConnected) return; li.classList.add('y'); li.querySelector('.cb').classList.add('y'); S.campanada(1); }, 380 + i * 560));
  const enVs = f => { if (f.modo === 'dia') { const q = REGLAS[f.q]; return `<div class="vsr"><b>${esc(q.n)}</b><span>${esc(q.t)}</span></div>`; } if (f.modo) return ''; const v = ((seguro().camp[f.idJ] || {})[f.idR]) | 0; return `<div class="vsr">${camps(v)}<span>${v & 4 ? 'Su reto ya es tuyo.' : 'Reto: ' + esc(RETO[f.idR][0][0].toLowerCase() + RETO[f.idR][0].slice(1)) + '.'}</span></div>`; };
  const enPausa = f => { if (f.modo === 'dia') { const q = REGLAS[f.q]; return `<p class="nota"><b>${esc(q.n)}.</b> ${esc(q.t)}</p>`; } if (f.modo || f.practica) return ''; const p = seguro(), v = ((p.camp[f.idJ] || {})[f.idR]) | 0, q = p.prop[f.idJ] | 0; return `<ul class="toq">${lista(f, v)}${PROPIO[f.idJ].map(([t], i) => q >> i & 1 ? '' : `<li>${camp1()}<span>${esc(t)}</span></li>`).join('')}</ul>`; };
  function mira(f, dt) { // avisa en cuanto un reto queda listo; solo falta ganar
    if (f.modo || f.practica || f.fase !== 'pelea' || (f.miT = (f.miT || 0) - dt) > 0) return; f.miT = .25; const p = seguro(), v = ((p.camp[f.idJ] || {})[f.idR]) | 0, q = p.prop[f.idJ] | 0, y = f.lis || (f.lis = {}), T = RETO[f.idR]; if (!(v & 4) && T[2] && !y.r && T[1](f.stats, f)) { y.r = 1; X.ui.logro(T[0]); return; } PROPIO[f.idJ].forEach(([t, ok, vivo], i) => { if (vivo && !(q >> i & 1) && !y[i] && ok(f.stats, f)) { y[i] = 1; X.ui.logro(t); } });
  }

  // ---- premio: el monstruo se transforma frente a ti
  async function premio(L, sigue) {
    const x = L.shift(); if (!x) { sigue(); return; } termina(); game.pan = 'premio'; const p = seguro(), yo = x.yo || p.elegido, c = CHARS[yo], A = x.a, G = x.g; au.music('menu'); pon(''); cam.bajo = 0; cam.sx = .62; const m = await escena(yo, yo, 'ficha'); if (!m || game.pan !== 'premio') return; const [a0, g0] = luce(yo);
    pon(`<section class="p fic pre"><div class="info"><div><h2>${esc(A ? A.n : 'Guantes ' + G.n)}</h2><p class="tt">${A ? `Aspecto nuevo de ${esc(c.nombre)}` : 'Para cualquiera de tus monstruos'}</p></div><p class="sub">${esc(A ? A.t + '.' : 'Tiñen la estela y las chispas de tus golpes.')}</p><div class="fila"><button class="cta" id="b1">${A ? 'Ponérselo' : 'Ponérselos'}</button><button class="vol" id="b2">Después</button></div></div></section>`);
    const listo = () => { viste(m.ch, A ? A.id : a0, G ? G.id : g0); X.brilla(A ? A.col[0] : G.col); S.unlock(); if (G) { m.stop && m.stop(); setTimeout(() => { if (game.pan === 'premio') X.ensaya(yo, null, 2); }, 650); return; } m.play(M[yo + '_saluda'] || M.rugido, { speed: .8 }); if (m.cara) m.cara.gesto('grito', { d: 1.2, a: .1, s: .4 }); m.wingT = 1; S.growl(c.voz, 1.2, 1); }; let ya = 0; const u = () => { if (!ya && game.pan === 'premio') { ya = 1; listo(); } }; S.campanada(1.5); if (A && M['ira_' + yo]) m.play(M['ira_' + yo], { speed: 1 }); setTimeout(u, 900);
    $('#b1').onclick = () => { S.ui(); if (A) p.asp[yo] = A.id; else p.gua[yo] = G.id; guarda(); u(); premio(L, sigue); }; $('#b2').onclick = () => { S.back(); premio(L, sigue); }; foco('#b1');
  }
  const guantesNuevos = (s0, v0) => { const p = seguro(), s1 = p.sellos.length, v1 = mejorNoche(p); return GUANTES.filter(g => g.s ? s0 < g.s && s1 >= g.s : v0 < g.v && v1 >= g.v).map(g => ({ g })); };

  // ---- pelea del día
  function deHoy() { const p = seguro(), f = hoy(); if (!p.dia || p.dia.f !== f || !REGLAS[p.dia.q] || !CHARS[p.dia.r] || !CHARS[p.dia.r2] || p.dia.r === p.dia.r2) { p.dia = { ...delDia(f, conoce()), p: 0, g: 0 }; guarda(); } return p.dia; }
  const falta = (n, G, uno, mas, ya) => { const t = G ? G.s || G.v : n; return `<div class="meta">${G ? barra(n, t) : ''}<span><b>${G ? `${n} de ${t}` : n}</b> ${t === 1 ? uno : mas}</span><em>${G ? `Siguen los guantes ${esc(G.n)}` : ya}</em></div>`; };
  async function dia() {
    const p = seguro(), d = deHoy(), yo = p.elegido, r = rivalDia(d, yo), q = REGLAS[d.q], c = CHARS[r], ns = p.sellos.length, G = GUANTES.find(g => g.s > ns); if (game.f) termina(); game.pan = 'dia'; game.vuelve = null; au.music('menu'); ver(0); cam.bajo = 0;
    pon(`<section class="p fic dia"><div class="info"><div><h2>Pelea del día</h2><p class="tt">${fechaLarga(d.f)}, contra ${esc(c.nombre)}</p></div><div class="rgl"><b>${esc(q.n)}</b><p>${esc(q.t)}</p></div><p class="con">Vas con ${esc(CHARS[yo].nombre)}. <button class="vol" id="bC">Cambiar</button></p><p class="con">${d.g ? `Hoy ya la ganaste. Tu mejor marca: ${d.p | 0} puntos.` : 'Gánala hoy y te llevas un sello. A medianoche llega otra.'}</p>${falta(ns, G, 'sello', 'sellos', 'Ya tienes todos los guantes del día')}<div class="fila"><button class="cta" id="b1">${d.g ? 'Mejorar marca' : 'Pelear'}</button><button class="vol" id="b2">Volver</button></div></div></section>`);
    const asp = d.a ? ASPECTOS[r][d.a - 1].id : ''; $('#b1').onclick = () => { S.ui(); prepara(r, { modo: 'dia', q: d.q, f: d.f, reglas: q.rg, aspR: asp }); }; $('#bC').onclick = () => { S.ui(); game.vuelve = dia; X.fichas(yo); }; $('#b2').onclick = () => { S.back(); X.titulo(); }; foco('#b1');
    cam.sx = .62; const a = await escena(r, r, 'ficha', [asp, '']); if (a && game.pan === 'dia') { a.caras = ['amenaza', 'burla', 'coraje']; a.ct = 3; a.play(M[r + '_saluda'] || M.rugido, { speed: .9 }); S.growl(c.voz, 1, .9); a.wingT = .6; }
  }
  function finDia(f, g, por, s, pt, res) {
    const p = seguro(), d = deHoy(), s0 = p.sellos.length, v0 = mejorNoche(p), mismo = d.f === f.f, sello = g && !p.sellos.includes(f.f), rec = g && mismo && pt > (d.p | 0) && d.p > 0; if (g) { if (sello) p.sellos.push(f.f); if (mismo) { d.g = 1; d.p = Math.max(d.p | 0, pt); } } guarda(); const N = guantesNuevos(s0, v0), G = GUANTES.find(q => q.s > p.sellos.length); 
    pon(`<section class="p fin"><h2>${g ? 'Día ganado' : por === 'nocaut' ? 'Te noquearon' : 'Derrota por decisión'}</h2>${sello ? `<ul class="toq"><li class="n">${camp1()}<span>Sello del ${fechaLarga(f.f)}</span></li></ul>` : ''}${rec ? '<p class="rec">Nueva mejor marca de hoy</p>' : ''}${res}${g ? falta(p.sellos.length, G, 'sello', 'sellos', 'Ya tienes todos los guantes del día') : ''}<div class="fila"><button class="cta" id="b1">${N.length ? 'Ver guantes nuevos' : 'Otra vez'}</button><button class="vol" id="b2">Volver</button></div></section>`);
    $('#b1').onclick = () => { S.ui(); if (N.length) premio(N, dia); else prepara(f.idR, f.op); }; $('#b2').onclick = () => { S.back(); termina(); au.music('menu'); dia(); }; foco('#b1'); suena();
  }

  // ---- noche sin fin
  let N = null;
  async function noche() {
    const p = seguro(), yo = p.elegido, m = p.noche[yo] | 0, mj = mejorNoche(p), G = GUANTES.find(g => g.v > mj); if (game.f) termina(); game.pan = 'noche'; game.vuelve = null; au.music('menu'); ver(0);
    pon(`<section class="p tit noc"><div><h2>Noche sin fin</h2><p class="sub">Un rival tras otro, cada vez más duros. Con una caída basta: si caen ellos, sigues; si caes tú, amanece. Entre peleas recuperas un poco de vida.</p></div><div class="blo"><p class="con">${m ? `Tu mejor noche con ${esc(CHARS[yo].nombre)}: ${m} ${m === 1 ? 'rival' : 'rivales'}.` : `${esc(CHARS[yo].nombre)} todavía no sale de noche.`} <button class="vol" id="bC">Cambiar</button></p>${falta(mj, G, 'rival en una noche', 'rivales en una noche', 'Ya tienes los guantes de la noche')}<div class="fila"><button class="cta" id="b1">Empezar la noche</button><button class="vol" id="b2">Volver</button></div></div></section>`);
    $('#b1').onclick = () => { S.ui(); N = { yo, n: 0, hp: 0, furia: 0, pts: 0, rev: 1, bolsa: [], r: '', m0: m, v0: mj }; otro(); pelea(); }; $('#bC').onclick = () => { S.ui(); game.vuelve = noche; X.fichas(yo); }; $('#b2').onclick = () => { S.back(); X.titulo(); }; foco('#b1'); cam.sx = -.62; const a = await escena(yo, yo, 'menu'); if (a && game.pan === 'noche') { a.caras = ['coraje', 'amenaza', 'burla']; a.ct = 2; a.wingT = .5; }
  }
  function otro() { if (!N.bolsa.length) { let L = escalera(N.yo).filter(r => conoce().includes(r)); for (const r of escalera(N.yo)) if (L.length < 3 && !L.includes(r)) L.push(r); L = L.map(r => [Math.random(), r]).sort((a, b) => a[0] - b[0]).map(q => q[1]); if (L[0] === N.r) L.push(L.shift()); N.bolsa = L; } N.r = N.bolsa.shift(); }
  const pelea = () => prepara(N.r, { modo: 'noche', nN: N.n, breve: N.n > 0, reglas: { ...reglaNoche(N.n), hpJ: N.hp, furiaJ: N.furia, sinRev: !N.rev }, aspR: N.n >= 4 ? ASPECTOS[N.r][Math.random() * 3 | 0].id : '' });
  function finNoche(f, g, pt) {
    if (!N) return; const p = seguro(), J = f.J; if (!g) { amanece(f); return; } N.n++; N.pts += pt; N.rev = J.rev; N.furia = J.furia; const h0 = Math.max(1, J.hp), h1 = Math.min(J.max, h0 + J.max * .28); N.hp = h1; if (N.n > (p.noche[N.yo] | 0)) p.noche[N.yo] = N.n; guarda(); otro(); const c = CHARS[N.r]; if (!X.movil) trae(N.r).catch(() => { });
    pon(`<section class="p fin ent"><h2>${N.n === 1 ? 'Va uno' : 'Van ' + N.n}</h2><p class="sub">Sigue ${esc(c.nombre)}, ${esc(c.titulo[0].toLowerCase() + c.titulo.slice(1))}.</p>${N.n === N.m0 + 1 && N.m0 ? '<p class="rec">Ya rompiste tu récord</p>' : ''}<div class="vid"><div class="vida"><s style="transform:scaleX(${(h0 / J.max).toFixed(3)});--a:${(h0 / J.max).toFixed(3)};--b:${(h1 / J.max).toFixed(3)}"></s></div><span>${h1 > J.max * .99 ? 'Llegas con la vida completa' : `Te recuperas hasta el ${Math.round(h1 / J.max * 100)}% de tu vida`}</span></div><div class="fila"><button class="cta" id="b1">Seguir</button><button class="vol" id="b2">Terminar aquí</button></div></section>`);
    $('#b1').onclick = () => { S.ui(); termina(); pelea(); }; $('#b2').onclick = () => { S.back(); amanece(f); }; foco('#b1');
  }
  const deja = () => { if (N && N.n) amanece(); else { N = null; noche(); } };
  function amanece() {
    const p = seguro(), n = N.n, yo = N.yo, m0 = N.m0, rec = n > m0, G0 = guantesNuevos(p.sellos.length, N.v0), pts = N.pts; N = null; guarda(); ver(0); if (rec && n) setTimeout(() => S.campanada(1), 300);
    pon(`<section class="p fin ama"><h2>Amaneció</h2><p class="big"><b>${n}</b> ${n === 1 ? 'rival vencido' : 'rivales vencidos'} con ${esc(CHARS[yo].nombre)}</p>${rec ? '<p class="rec">Es tu mejor noche con este monstruo</p>' : m0 ? `<p class="con">Su récord sigue en ${m0}.</p>` : ''}${pts ? `<p class="con">${pts} puntos en total.</p>` : ''}<div class="fila"><button class="cta" id="b1">${G0.length ? 'Ver guantes nuevos' : 'Otra noche'}</button><button class="vol" id="b2">Volver</button></div></section>`);
    $('#b1').onclick = () => { S.ui(); if (G0.length) premio(G0, noche); else { termina(); au.music('menu'); noche(); } }; $('#b2').onclick = () => { S.back(); termina(); au.music('menu'); X.titulo(); }; foco('#b1');
  }
  return { seguro, luce, resumen, logrado, suena, deja, pestCamp, pestAsp, armaAsp, enVs, enPausa, mira, premio, dia, finDia, noche, finNoche, amanece, deHoy, nada, reparte, enNoche: () => !!N, pendiente: () => { const p = seguro(); return !(p.dia && p.dia.f === hoy() && p.dia.g); } };
}
