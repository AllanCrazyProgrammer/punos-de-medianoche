// Arranque, pantallas, entrada (tactil, teclado, mando) y bucle principal
import * as THREE from 'three';
import { buildChar, loadStats, dropTex, U, makeFurTexture } from './look.js';
import { Actor } from './actor.js';
import { K, mk, STANCE } from './rig.js';
import { M } from './moves.js';
import { Pipe } from './render.js';
import { Arena, ARENAS } from './arena.js';
import { FX } from './fx.js';
import { Cam } from './cam.js';
import { Fight, NIVEL } from './fight.js';
import { CHARS, ORDEN, escalera, CONSEJOS } from './chars.js';
import { GOLPES, COMBOS, ESTILO } from './golpes.js';
import { Mandos, MAN0, GES, icoGesto } from './mandos.js';
import { PESOS } from './pesos.js';
import { viste, GUANTES, cuantas, TOTAL, reparte } from './premios.js';
import { metas, camps, camp1, marcador } from './metas.js';
import { sala } from './sala.js';
import { Jinete } from './jinete.js';
import { cuadra } from './caballo.js';
import * as au from './audio.js';
import { APOYO, RESPIRO, victoriaVukan } from './vukan.js';
const S = au.S, $ = s => document.querySelector(s), pant = $('#pant'), hud = $('#hud'), mandos = $('#mandos');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tactil = matchMedia('(pointer:coarse)').matches, movil = tactil && Math.min(screen.width, screen.height) < 900, quietoOS = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ------------------------------------------------ progreso
const KEY = 'punos-de-medianoche-1';
// La vista del taller abre una partida temporal, independiente de los guardados.
const temporal = document.documentElement.hasAttribute('data-ensayo');
const P0 = () => ({ abiertos: ['lobo'], vence: {}, mejor: {}, tiem: {}, camp: {}, prop: {}, noche: {}, sellos: [], dia: null, asp: {}, gua: {}, elegido: 'lobo', visto: 0, aj: { nivel: 'normal', mus: 70, son: 90, loc: 88, cal: 'auto', pistas: 1, combos: 1, vibra: 1, calma: quietoOS ? 1 : 0, man: MAN0() } });
let prog = P0();
const une = (a, b) => { if (!b || typeof b !== 'object') return a; const r = { ...a, ...b, aj: { ...a.aj, ...(b.aj || {}), man: { ...MAN0(), ...a.aj.man, ...((b.aj || {}).man || {}) } } }; r.abiertos = [...new Set([...(a.abiertos || []), ...(b.abiertos || [])])].filter(x => CHARS[x]); r.vence = { ...a.vence }; for (const k in b.vence || {}) r.vence[k] = { ...(r.vence[k] || {}), ...b.vence[k] }; r.mejor = { ...a.mejor }; for (const k in b.mejor || {}) if (!r.mejor[k] || b.mejor[k] > r.mejor[k]) r.mejor[k] = b.mejor[k]; if (!CHARS[r.elegido]) r.elegido = 'lobo';
  // Respetar también el silencio en partidas de antes de tener el canal de voz.
  if (b.aj?.son === 0 && b.aj.loc == null) r.aj.loc = 0;
  // campanadas, récords y premios: de cada aparato se queda lo mejor
  const ob = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {}, mez = (k, f) => { const o = { ...ob(a[k]) }, n = ob(b[k]); for (const i in n) o[i] = i in o ? f(o[i], n[i]) : n[i]; return o; }, max = (x, y) => Math.max(x | 0, y | 0), o_ = (x, y) => x | y;
  r.camp = mez('camp', (x, y) => { const o = { ...ob(x) }; for (const i in ob(y)) o[i] = o[i] | y[i]; return o; }); r.prop = mez('prop', o_); r.noche = mez('noche', max); r.tiem = mez('tiem', (x, y) => Math.min(+x || 1e9, +y || 1e9)); r.asp = mez('asp', (x, y) => y); r.gua = mez('gua', (x, y) => y); r.sellos = [...new Set([...(Array.isArray(a.sellos) ? a.sellos : []), ...(Array.isArray(b.sellos) ? b.sellos : [])])].filter(x => /^\d{4}-\d\d-\d\d$/.test(x)).sort();
  const da = a.dia && a.dia.f ? a.dia : null, db = b.dia && b.dia.f ? b.dia : null; r.dia = !da || !db ? da || db : da.f === db.f ? { ...db, p: max(da.p, db.p), g: da.g | db.g } : da.f > db.f ? da : db;
  for (const yo in r.vence) for (const x in r.vence[yo]) if (r.vence[yo][x]) (r.camp[yo] = r.camp[yo] || {})[x] = r.camp[yo][x] | 1; // las victorias de antes ya cuentan
  return r; };
if (!temporal) try { prog = une(prog, JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { }
let nube = null, nubeT = 0;
function guarda() { if (temporal) return; try { localStorage.setItem(KEY, JSON.stringify(prog)); } catch (e) { } if (nube) { clearTimeout(nubeT); nubeT = setTimeout(() => { nube.set({ abiertos: prog.abiertos, vence: prog.vence, mejor: prog.mejor, elegido: prog.elegido, tiem: prog.tiem, camp: prog.camp, prop: prog.prop, noche: prog.noche, sellos: prog.sellos, dia: prog.dia, asp: prog.asp, gua: prog.gua }).catch(() => { }); }, 900); } }
(async () => { // progreso compartido entre el celular y la computadora de la misma cuenta, si la pagina lo ofrece
  if (temporal) return;
  try { const c = window.claude; if (!c || !c.use) return; const [db, us] = await Promise.all([c.use('db'), c.use('user')]); if (!db || !us) return; const id = await us.id(); if (!id) return; const d = db.doc('data/users/' + id + '/progreso'), s = await d.get(); if (s.metadata && s.metadata.fromCache) return; if (s.exists) { const el = prog.elegido; prog = une(prog, { ...s.data(), aj: prog.aj }); if (game.pan !== 'titulo') prog.elegido = el; if (Object.keys(prog.vence).length) prog.visto = Math.max(prog.visto, 1); } nube = d; guarda(); if (game.pan === 'titulo') titulo(); } catch (e) { }
})();

// ------------------------------------------------ motor
const CAL = { alta: { dpr: 2, msaa: 4, capas: 18, sombra: 2048, bloom: true, tex: 0, lowq: 1 }, media: { dpr: 1.5, msaa: 4, capas: 12, sombra: 1024, bloom: true, tex: 0, lowq: .8 }, baja: { dpr: 1, msaa: 0, capas: 7, sombra: 512, bloom: true, tex: 1024, lowq: .5 }, minima: { dpr: .75, msaa: 0, capas: 4, sombra: 512, bloom: true, tex: 1024, lowq: .35, corta: 1 } };
// calidad automática: escalones de más a menos. Cada aparato empieza en el suyo y baja si no alcanza a dibujar
const ESCALA = [['alta', 2], ['alta', 1.7], ['alta', 1.4], ['alta', 1.1], ['media', 1.5], ['media', 1.2], ['media', 1], ['baja', 1], ['baja', .75], ['minima', .75], ['minima', .6]], TOPE = 8, ESC0 = movil ? (navigator.deviceMemory || 8) <= 3 ? 7 : 4 : 0, KEYC = KEY + '-graficos';
let esc1 = ESC0; if (!temporal) try { const v = parseInt(localStorage.getItem(KEYC)); if (v > ESC0 && v < ESCALA.length) esc1 = v - 1; } catch (e) { } // si la otra vez iba muy lento, empieza un escalón arriba de donde acabó
const game = window.juego = { pan: 'carga', f: null, chars: new Map(), pausa: false, t: 0 };
let pipe, arena, fx, cam = new Cam(), nivelCal = prog.aj.cal === 'auto' ? ESCALA[esc1][0] : CAL[prog.aj.cal] ? prog.aj.cal : 'media', solo = null, soloR = null;
function calidad(n, dpr = CAL[n].dpr) { nivelCal = n; const q = CAL[n]; Object.assign(pipe.q, { dpr, corta: q.corta, msaa: q.msaa, bloom: q.bloom }); arena.setShadow(q.sombra); fx.lowq = q.lowq; for (const c of new Set([...game.chars.values(), ...(game.f ? [game.f.aJ.ch, game.f.aR.ch] : [])])) capas(c); talla(); }
function escalon(i) { esc1 = i; calidad(...ESCALA[i]); }
function capas(c) { const n = CAL[nivelCal].capas; for (const k in c.meshes) { const m = c.meshes[k]; if (m.userData.recibe === undefined) m.userData.recibe = m.receiveShadow; m.receiveShadow = m.userData.recibe && !CAL[nivelCal].corta; if (m.geometry.isInstancedBufferGeometry && m.userData.nl) { m.geometry.instanceCount = n; m.userData.nl.value = n; } } }
function talla() { const w = innerWidth, h = innerHeight; cam.size(w, h); document.body.classList.toggle('alto', w / h < .8); pipe.size(w, h); man.acomoda(); encuadraFicha(); }
function calma() { cam.red = prog.aj.calma ? .15 : 1; arena.red = prog.aj.calma ? .2 : 1; document.body.classList.toggle('quieto', !!prog.aj.calma); }

// ------------------------------------------------ carga
const carga = $('#carga'); let pesoTot = 0, peso0 = 0;
function cargando(txt, kb, mini) { carga.classList.remove('ido'); carga.classList.toggle('mini', !!mini); $('#cTxt').textContent = txt; pesoTot = kb * 1024; peso0 = loadStats.bytes; pinta(); }
function pinta() { const b = loadStats.bytes - peso0, u = Math.min(1, b / Math.max(pesoTot, 1)); $('#cBar').style.width = (u * 100).toFixed(1) + '%'; $('#cNum').textContent = pesoTot ? (b / 1048576).toFixed(1) + ' de ' + (pesoTot / 1048576).toFixed(1) + ' MB' : ''; }
loadStats.on = pinta; const listo = () => { if (!puerta) carga.classList.add('ido'); };
// la cancion de la portada suena con la portada. Si el navegador pide un toque antes, se pide aqui, no a media partida
let puerta = null;
function entrada() {
  if (!au.mudo()) { puerta = null; listo(); return; }
  carga.classList.remove('mini'); carga.classList.add('toca'); $('#cTxt').textContent = tactil ? 'Toca para empezar' : 'Haz clic o presiona una tecla para empezar'; $('#cNum').textContent = '';
  const tecla = e => { if (['Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return; e.preventDefault(); e.stopImmediatePropagation(); puerta(); };
  puerta = () => { au.unlock(); puerta = null; carga.classList.remove('toca'); carga.removeEventListener('click', puerta0); removeEventListener('keydown', tecla, true); listo(); foco('#oP'); }; const puerta0 = puerta; carga.addEventListener('click', puerta0); addEventListener('keydown', tecla, true);
}
const falta = (ids, ar) => ids.reduce((s, i) => s + (game.chars.has(i) ? 0 : PESOS[i] || 0), 0) + (ar && !game.arOk?.has(ar) ? PESOS['arena_' + ar] || 0 : 0);
async function trae(id) { // personaje con cache de tres
  if (id === 'lobo') au.preparaAullido();
  let c = game.chars.get(id); if (c) { game.chars.delete(id); game.chars.set(id, c); return c; }
  const tm = CAL[nivelCal].tex || ((navigator.deviceMemory || (movil ? 4 : 8)) <= 4 ? 1024 : 0); [c] = await Promise.all([buildChar(id, { texMax: tm, layers: CAL[nivelCal].capas, a2c: CAL[nivelCal].msaa > 0 }), id === 'tizon' ? cuadra.trae({ texMax: tm }) : null]); game.chars.set(id, c);
  while (game.chars.size > (movil ? 2 : 4)) { const v = [...game.chars.keys()].find(k => k !== id && !(game.f && (k === game.f.idJ || k === game.f.idR)) && !(solo && solo.ch.name === k)); if (!v) break; const o = game.chars.get(v); game.chars.delete(v); o.root.parent && o.root.parent.remove(o.root); for (const k in o.meshes) { o.meshes[k].geometry.dispose(); o.meshes[k].material.dispose(); } o.skel.dispose(); dropTex(['/' + v + '_', '/ojo_' + v]); if (v === 'tizon' && arena.id !== 'tizon') cuadra.suelta(); }
  return c;
}
async function traeArena(id) { const v = arena.id; if (v !== id) { await arena.load(id, 'assets/', CAL[nivelCal].tex); (game.arOk = game.arOk || new Set()).add(id); if (v && arena.id === id) dropTex(['/arena_' + v, '/env_' + v, '/lona_' + v + '.']); } }
function monta(ch, o) { capas(ch); ch.root.visible = true; ch.cu.uFade.value = 1; ch.cu.uDiss.value = 0; ch.cu.uRim.value.set(0, 0, 0); ch.cu.uFlash.value.set(0, 0, 0); ch.cu.uGolA.value = 0; ch.cu.uGolP.value.y = -9; ch.cu.uGolF.value.set(0, 0, 0); ch.bones.handL.scale.setScalar(1); ch.bones.handR.scale.setScalar(1); ch.cu.uDan.value.set(0, 0, 0, 0); arena.scene.add(ch.root); const a = new Actor(ch, o); if (ch.name === 'tizon') new Jinete(a, { scene: arena.scene, cam: cam.c, fx, yo: o.facing < 0, son: { apaga: n => S.anillo(n), prende: n => S.prende(n), cae: k => S.fierro(k), golpe: () => S.bolos(), regana: () => S.risaC(3, .45) } }); if (ch.meshes.mascara_risa) { ch.meshes.mascara_risa.visible = true; ch.meshes.mascara_llanto.visible = false; } return a; }
function quita(a) { if (!a) return; if (a.move === victoriaVukan) S.cortaAullido(); if (a.jin) a.jin.quita(); fx.trailOff(a); fx.tr = fx.tr.filter(t => { if (t.a === a) { t.s.mesh.parent.remove(t.s.mesh); t.s.mesh.geometry.dispose(); return false; } return true; }); a.ribbons.forEach(r => r.dispose()); a.root.parent && a.root.parent.remove(a.root); }

// ------------------------------------------------ interfaz del combate
const HU = { nJ: $('#nJ'), nR: $('#nR'), pJ: $('#pJ'), pR: $('#pR'), vJ: $('#vJ'), vR: $('#vR'), vJd: $('#vJd'), vRd: $('#vRd'), aJ: $('#aJ'), re: $('#hRe'), as: $('#hAs'), fJ: [...document.querySelectorAll('#fJ q')], fR: [...document.querySelectorAll('#fR q')], aR: $('#aR'), eR: $('#eR'), mR: $('#mR') }; const again = el => { el.classList.remove('va'); void el.offsetWidth; el.classList.add('va'); };
const LLAMA = '<svg viewBox="0 0 48 48"><path d="M25 4c2 8 12 12 12 24a13 13 0 01-26 0c0-6 4-9 5-14 3 2 4 5 4 8 4-4 6-10 5-18z"/></svg>', FLE = { L: ['a', 'M15 4L6 12l9 8z'], R: ['b', 'M9 4l9 8-9 8z'], D: ['c', 'M4 9l8 9 8-9z'] }, flechas = (e, c) => [...e].map(k => `<svg class=${FLE[k][0]} viewBox="0 0 24 24" style="color:${c}"><path d="${FLE[k][1]}"/></svg>`).join('');
const ui = {
  vibra: 1, vida() { const f = game.f; if (!f) return; const a = f.J.hp / f.J.max, b = f.R.hp / f.R.max; HU.vJ.style.transform = HU.vJd.style.transform = `scaleX(${a})`; HU.vR.style.transform = HU.vRd.style.transform = `scaleX(${b})`; HU.vJ.parentNode.classList.toggle('baja', a < .3); HU.vR.parentNode.classList.toggle('baja', b < .3); HU.eR.innerHTML = '<q></q>'.repeat(f.R.caidas); },
  barras(J, R) { HU.aJ.style.transform = `scaleX(${(J.st / 100).toFixed(3)})`; HU.aJ.parentNode.classList.toggle('no', J.cansado > 0); for (const [L, x] of game.f && game.f.duelo ? [[HU.fJ, J.furia], [HU.fR, R.furia || 0]] : [[HU.fJ, J.furia]]) L.forEach((q, i) => { const v = Math.max(0, Math.min(1, x - i)); q.style.setProperty('--f', v.toFixed(2)); q.classList.toggle('ya', v >= 1); }); if (game.f && game.f.duelo) HU.aR.style.transform = `scaleX(${((R.st || 0) / 100).toFixed(3)})`; const t = J.furia >= 1, p = J.furia >= 3; if (t !== this._t) { this._t = t; bt('tecnica').classList.toggle('ya', t); } if (p !== this._p) { this._p = p; bt('poder').classList.toggle('ya', p); } if (this.pi && (this.piT -= 1 / 60) <= 0) { $('#pista').classList.remove('va'); this.pi = 0; } },
  // la carita del marcador hace el mismo gesto que el monstruo; con el golpe se sacude
  retrato(q, i) { const e = HU['p' + q]; if (e._g === i) return; e._g = i; e.style.setProperty('--g', i); if (i === 2 && e.animate && !prog.aj.calma) e.animate([{ translate: '0 0', rotate: '0deg' }, { translate: q === 'J' ? '-5px 2px' : '5px 2px', rotate: '-11deg' }, { translate: q === 'J' ? '3px -1px' : '-3px -1px', rotate: '7deg' }, { translate: '0 0', rotate: '0deg' }], 280); },
  furia(n) { if (n === 3) this.aviso('Poder listo', 'oro'); else if (n === 1 && prog.visto < 2) this.aviso('Técnica lista', 'oro'); },
  aviso(t, c = '') { const e = $('#aviso'); e.textContent = t; e.dataset.t = c; again(e); }, combo(n) { const e = $('#combo'); if (n >= 3) { e.innerHTML = `${n | 0}<span>golpes</span>`; e.classList.add('va'); } else e.classList.remove('va'); },
  // guia: los golpes del combo que vas armando; el boton que sigue se ilumina
  ruta(c, n = 0) { const e = $('#ruta'); mandos.querySelectorAll('.sig').forEach(b => b.classList.remove('sig')); if (!c || !prog.aj.combos) { e.classList.remove('va'); return; } e.className = 'va'; e.innerHTML = `<span>${c.s.map((t, i) => ig(t, i < n ? 'y' : i === n ? 'x' : '')).join('')}</span><b>${esc(c.n)}</b>`; bt(c.s[n]).classList.add('sig'); },
  remate(c) { const e = $('#ruta'); if (prog.aj.combos) { e.innerHTML = `<span>${c.s.map(t => ig(t, 'y')).join('')}</span>`; e.className = 'va ok'; clearTimeout(this.rT); this.rT = setTimeout(() => { if (e.classList.contains('ok')) e.className = ''; }, 900); } this.aviso(c.n, 'remate'); },
  efecto(e, d) { const q = $('#efR'); if (!e) { q.innerHTML = ''; return; } q.innerHTML = `<em>${{ sangra: 'Sangrando', plaga: 'Plaga', quema: 'Quemándose', guardia: 'Sin guardia', lento: 'Lento' }[e]}<s style="animation-duration:${d}s"></s></em>`; },
  miEfecto(e, d) { this.aviso({ sangra: 'Estás sangrando', plaga: 'Te cayó la plaga', quema: 'Te estás quemando', guardia: 'No puedes cubrirte', lento: 'Tus golpes salen lentos' }[e] || '', 'rojo'); }, sinPista() { $('#pista').classList.remove('va'); this.pi = 0; },
  reloj(t) { const s = Math.max(0, Math.ceil(t * 2)), x = game.f && game.f.practica ? '' : (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'); if (x !== this._r) { this._r = x; HU.re.textContent = x; } },
  rotulo(a, b, lona = false) { $('#rotulo').classList.remove('ira'); $('#rotulo').classList.toggle('lona', lona); $('#rotulo b').textContent = a; $('#rotulo b').style.setProperty('--n', a.length); $('#rotulo small').textContent = b || ''; again($('#rotulo')); }, asalto(n) { const f = game.f; if (f.duelo) { HU.as.textContent = ''; this.rotulo('¡A pelear!', ''); } else if (f.modo === 'noche') { HU.as.textContent = 'Rival ' + (f.nN + 1); this.rotulo('Rival ' + (f.nN + 1), f.cr.nombre); } else { HU.as.textContent = 'Asalto ' + n; this.rotulo(f.nAs === 1 ? 'Asalto único' : n >= 3 ? 'Último asalto' : 'Asalto ' + n, n === 1 ? 'Que suene la campana' : ''); } hud.hidden = false; ver(1); },
  cuenta(n, q) { const e = $('#cuenta'); if (n > 0) { $('#rotulo.lona')?.classList.remove('va'); e.textContent = n; again(e); } else { e.classList.remove('va'); e.textContent = ''; if (n === 0 && q === 'R') this.rotulo('¡A la lona!', game.f.cr.nombre + ' está en el suelo', true); } },
  levanta(f) { const e = $('#levanta'); e.hidden = f < 0; if (f >= 0) $('#levanta s').style.transform = `scaleX(${Math.min(1, f)})`; }, zafa(f) { this.levanta(f); $('#levanta b').textContent = f >= 0 ? '¡Zafa las vendas!' : '¡Levántate!'; },
  // furia del rival: nombre en grande, llamas que se le van apagando y un consejo la primera vez que usa cada ataque
  furia(n, sub, col, k, max) { const e = $('#rotulo'); this.rotulo(n, sub); e.style.setProperty('--fu', col); e.classList.add('ira'); this.marcas(k, max, col); },
  marcas(n, max, col) { const e = HU.mR, on = n >= 0; HU.pR.closest('.lado').classList.toggle('ira', on); e.hidden = !on; if (!on) return; if (col) { hud.style.setProperty('--fu', col); e.innerHTML = LLAMA.repeat(max); } [...e.children].forEach((q, i) => q.classList.toggle('no', i >= n)); },
  furiaRota() { this.rotulo('¡Furia rota!', 'Aprovecha'); }, vioFuria(id) { const v = prog.fur || (prog.fur = {}), ya = v[id]; v[id] = (ya || 0) + 1; guarda(); return ya; },
  consejo(t, k) { const v = prog.fur || (prog.fur = {}); if ((v[k] || 0) >= 3) return; v[k] = (v[k] || 0) + 1; const e = $('#consejo'); e.textContent = t; again(e); this.con = 1; },
  // golpes que faltan para cortarle la carga
  rompe(n, w) { const e = $('#rompe'); if (!n) { e.classList.remove('va'); return; } if (w) { const p = game.f.aR.belly().project(cam.c); e.style.left = ((p.x * .5 + .5) * 100).toFixed(1) + '%'; e.style.top = ((-p.y * .5 + .5) * 100).toFixed(1) + '%'; e.innerHTML = ig('cuerpo') + '<span>' + '<q></q>'.repeat(n) + '</span>'; e._n = n; again(e); } [...e.querySelectorAll('q')].forEach((q, i) => q.classList.toggle('y', i < e._n - n)); },
  flecha(d, t, col) { const f = game.f, e = $('#pista'), p = f.aR.chest(); p.y -= .02; p.project(cam.c); e.style.left = ((p.x * .5 + .5) * 100).toFixed(1) + '%'; e.style.top = ((-p.y * .5 + .5) * 100).toFixed(1) + '%'; e.innerHTML = flechas(d, col); e.classList.add('va'); this.pi = 1; this.piT = t; },
  logro(t) { const e = $('#logro'); e.innerHTML = `${camp1('y')}<b>Reto listo</b><span>${esc(t)}</span>`; again(e); S.listo(); },
  tecnica(n) { this.aviso(n, 'oro'); }, poder(n) { this.rotulo(n, game.f.cj.nombre); }, especialR(n) { if (game.f.duelo) this.rotulo(n, 'Defiéndete'); else this.aviso(n, 'rojo'); S.growl(game.f.cr.voz, 1.2, .9); },
  pista(a, w) { if (!prog.aj.pistas || a.finta || a.callado) return; const f = game.f, e = $('#pista'), p = f.aR.chest(); p.y -= .02; p.project(cam.c); const x = ((p.x * .5 + .5) * 100).toFixed(1) + '%', y = Math.min(50, (-p.y * .5 + .5) * 100).toFixed(1) + '%'; setTimeout(() => { if (game.f !== f || f.R.atk !== a || f.R.estado !== 'aviso') return; e.style.left = x; e.style.top = y; e.innerHTML = a.guardia ? `<svg class=c viewBox="0 0 48 48" style="color:#9dffc0">${bt('guardia').querySelector('svg').innerHTML}</svg>` : flechas(a.e, a.b >= 1 ? '#ff6a55' : a.e === 'D' ? '#8fd8ff' : '#ffd070'); e.classList.add('va'); this.pi = 1; this.piT = .55; }, Math.max(0, (w - .52) * 1000)); },
  descanso(n, sigue) { const c = CONSEJOS[Math.random() * CONSEJOS.length | 0]; ver(0); pon(`<section class="p" style="background:#120c18b8"><div class="caja"><h2>Fin del asalto ${n}</h2><p style="font-size:23px">${esc(c)}</p>${(q => `<div class="lg"><div class="mc"><span>${q.s.map(t => ig(t)).join('')}</span><b>${esc(q.n)}</b><small>${esc(q.t)}</small></div></div>`)(COMBOS[game.f.idJ][(n - 1) % 3])}<button class="cta" id="b1">Volver al centro</button></div></section>`); $('#b1').onclick = () => { S.ui(); pon(''); sigue(); }; foco('#b1'); },
  fin(g, por, s) {
    const f = game.f;
    // La animación de los rótulos usa el reloj del navegador y puede
    // seguir visible si se adelanta la cuenta o se reanuda la pestaña.
    for (const e of document.querySelectorAll('#capa > .va')) e.classList.remove('va');
    finPelea(g, por, s);
    if (f && f === game.f && por === 'nocaut') ofreceRepeticion(f);
  }, manos(v) { mandos.hidden = !v; man.muestraZonas(); }, presenta() { if (pant.querySelector('.vs')) pon(''); }, practica(f) { guiaAtaca(f); }
};
function ver(v) { mandos.hidden = !v; hud.hidden = !v; $('#guia').hidden = !(v && game.guia); man.acomoda(); man.muestraZonas(); }
const bt = a => mandos.querySelector(`[data-a=${a}]`), ico = t => man.gestos ? icoGesto(t) : bt(t).querySelector('svg').outerHTML, TEC = { jab: 'J', gancho: 'K', cuerpo: 'L', upper: 'I' }, ig = (t, c = '') => `<i class="ig ${c}" data-k="${TEC[t]}">${ico(t)}</i>`;

// ------------------------------------------------ pantallas
function pon(h) { cierraRepeticion(false); cam.panel = null; pant.innerHTML = h; } const foco = s => { if (!tactil && navigator.userActivation?.hasBeenActive !== false) { const e = $(s); e && e.focus({ preventScroll: true }); } };
const cara = id => `background-image:url(assets/cara_${id}.webp)`, rostros = id => `background-image:url(assets/gestos_${id}.webp)`;
async function escena(id, arId, modo, traje) { // un solo monstruo en su arena
  const tk = game.tk = (game.tk || 0) + 1, kb = falta([id], arId); if (kb > 60) cargando(CHARS[id].nombre + ' viene en camino', kb, 1); const [c] = await Promise.all([trae(id), traeArena(arId)]); if (tk !== game.tk) return; listo(); if (game.f) return; if (solo) quita(solo); arena.dark = 0; const d = CHARS[id];
  viste(c, ...(traje || MT.luce(id))); solo = monta(c, { height: d.alto, stance: d.pose, idle: d.idle, facing: 1 }); solo.K = K; solo.base.set(0, 0, 0); cam.fh = d.alto + (id === 'umbra' ? .24 : id === 'farol' ? .08 : 0); solo.update(.016); cam.hy = solo.headC().y; cam.modo(modo || 'menu'); return solo;
}
const brilla = col => { fx.rise(new THREE.Vector3(0, .8, 0), col, 60, 0, .09, 2.4, .9, 1.8); pipe.fx.flash.set(col).multiplyScalar(prog.aj.calma ? .1 : .7); };
const SALA = temporal ? null : sala({ $, pant, pon, au, esc, foco, guarda, game, cam, escena, ver, cara, titulo, trae, traeArena, termina, empieza, falta, fallo, cargando, listo, controles: () => controles(), prog: () => prog, luce: id => MT.luce(id), cal: () => CAL[nivelCal], arena: () => arena, pipe: () => pipe });
const MT = metas({ $, pant, pon, S, au, esc, foco, guarda, game, cam, escena, prepara, termina, trae, ver, cara, ui, movil, brilla, titulo, fichas, cartel, ensaya, prog: () => prog, solo: () => solo });
async function titulo() {
  if (temporal) return location.reload();
  game.pan = 'titulo'; game.vuelve = null; au.music('titulo'); au.intensity(.1); ver(0); const sig = escalera(prog.elegido).find(r => !(prog.vence[prog.elegido] || {})[r]), reta = prog.visto && !prog.abiertos.includes('tizon') && sig !== 'tizon'; // el jinete recién llegado se puede retar sin subir toda la cartelera
  pon(`<section class="p tit"><div><h1><span>Puños de</span><span>Medianoche</span></h1><p class="sub">Siete monstruos, un ring y la campana de las doce.</p></div><nav class="ops"><button class="op uno" id="oP">${prog.visto ? 'Pelear' : 'Entrar al ring'}</button>${reta ? '<button class="op" id="oJ">Tizón te reta<i class="nue">Nuevo</i></button>' : ''}${MT.nada() ? '' : `<button class="op" id="oD">Pelea del día${MT.pendiente() ? '<em>Nueva</em>' : ''}</button><button class="op" id="oN">Noche sin fin</button>`}<button class="op" id="oQ">Dos jugadores${SALA.nuevo() ? '<i class="nue">Nuevo</i>' : ''}</button><button class="op ch" id="oE">Monstruos</button><button class="op ch" id="oT">Entrenar</button>${tactil ? '<button class="op ch" id="oC">Controles</button>' : ''}<button class="op ch" id="oA">${tactil ? 'Ajustes' : 'Ajustes y controles'}</button><claude-share hidden><button class="op ch">Compartir</button></claude-share></nav></section>`);
  $('#oP').onclick = () => { S.ui(); prog.visto ? cartel() : prepara(sig || 'momia'); }; if ($('#oD')) { $('#oD').onclick = () => { S.ui(); MT.dia(); }; $('#oN').onclick = () => { S.ui(); MT.noche(); }; } if ($('#oJ')) $('#oJ').onclick = () => { S.ui(); prepara('tizon'); }; $('#oQ').onclick = () => { S.ui(); SALA.entra(); }; $('#oE').onclick = () => { S.ui(); fichas(prog.elegido); }; $('#oT').onclick = () => { S.ui(); entrena(); }; $('#oA').onclick = () => { S.ui(); ajustes(titulo); }; if ($('#oC')) $('#oC').onclick = () => { S.ui(); mandosPant(titulo); }; foco('#oP'); cam.sx = -.62; await escena(prog.elegido, prog.elegido, 'menu'); if (solo && game.pan === 'titulo') { solo.wingT = .5; solo.caras = ['coraje', 'burla', 'amenaza']; solo.ct = 3; }
}
const lista = (id, b = 'button') => `<div class="lg"><div class="g4">${Object.entries(GOLPES[id]).map(([t, g]) => `<${b} class="mg" data-g="${t}">${ig(t)}<b>${esc(g[0])}</b></${b}>`).join('')}</div>${COMBOS[id].map((c, i) => `<${b} class="mc" data-c="${i}"><span>${c.s.map(t => ig(t)).join('')}</span><b>${esc(c.n)}</b><small>${esc(c.t)}</small></${b}>`).join('')}</div>`;
// el monstruo de la ficha ensaya el golpe o el combo que tocas
function ensaya(id, t, k) {
  const a = solo; if (!a || a.ch.name !== id) return; S.ui(); a.cola = []; a.wingT = .35; fx.clear(); const q = [], en = (x, f) => a.cola.push({ t: x, f }); let T = .05; const lz = a.root.position, T0 = () => new THREE.Vector3(lz.x, a.headC().y, lz.z + 1.1);
  const tira = (tp, s, x) => en(x, () => { if (a.cara) { a.cara.gesto('esfuerzo', { d: .42, a: .05, pri: 1 }); a.ct = 2.5; } const mv = M[id + '_' + tp + (s < 0 ? 'I' : 'D')], sd = mv.hand === 'r' ? 'R' : 'L'; a.play(mv);
    // El ensayo también deja oír al personaje, pero no simula un impacto sin rival.
    const aire = Math.min(mv.hit, S.anticipo(id, tp));
    en(mv.hit - aire, () => { if (a.move === mv) S.lanza(id, tp, aire, sd); });
    ESTILO[id].sale({ fx, A: a, s, sd, t: tp, h: mv.hit, T: T0, en }); en(mv.hit + .2, () => fx.trailOff(a)); });
  if (t) { a.ld = -(a.ld || 1); tira(t, a.ld, T); return; }
  const c = COMBOS[id][k]; let s = -1; for (const tp of c.s.slice(0, -1)) { tira(tp, s, T); T += M[id + '_' + tp + 'I'].keys.at(-1)[0] * .72; s = -s; }
  for (const n of c.ver) if (typeof n === 'string') { const mv = M[n] || M[n + (s < 0 ? 'I' : 'D')]; en(T, () => { if (a.cara) { a.cara.gesto('grito', { d: .7, a: .05, pri: 1 }); a.ct = 3; } a.play(mv); S.whoosh(1.4); if (n === c.ver[0]) S.remate(id); if (mv.hand !== 'h') for (const d of ['L', 'R']) fx.trail(a, d, c.col || CHARS[id].color, .05); en(mv.keys.at(-1)[0] * .7, () => fx.trailOff(a)); }); T += mv.keys.at(-1)[0] * .8; }
}
const barra = n => `<div>${[1, 2, 3, 4, 5].map(i => `<s class="${i <= n ? 'y' : ''}"></s>`).join('')}</div>`;
// La lista de combos cambia de alto según los nombres y el ancho de la pantalla.
function encuadraFicha() {
  const panel = $('.fic.ensayo');
  if (!panel) { cam.panel = null; return; }
  const alto = innerWidth / innerHeight <= .8;
  const w = alto ? 1 : panel.querySelector('.info').getBoundingClientRect().left / innerWidth;
  const top = alto ? panel.querySelector('h2').getBoundingClientRect().bottom / innerHeight : 0;
  const fin = panel.querySelector(alto ? '#fT' : '.tira').getBoundingClientRect().top / innerHeight;
  cam.panel = { x: w / 2, y: (top + fin) / 2, w: Math.max(.32, w), h: Math.max(.26, fin - top) };
}
async function fichas(id) {
  game.pan = 'fichas'; au.music('menu'); cam.bajo = 0; const c = CHARS[id], ab = prog.abiertos.includes(id), todos = ['lobo', ...ORDEN];
  pon(`<section class="p fic"><div class="info"><div><h2>${esc(c.nombre)}</h2><p class="tt">${esc(c.titulo)}</p></div>${ab ? `<div class="seg tb" id="fT"><button class="y" data-v="0">Ficha</button><button data-v="1">Golpes</button><button data-v="2">Campanadas</button><button data-v="3">Aspecto</button></div><div id="fA"><p class="bio">${esc(c.bio)}</p><div class="stat">${Object.entries(c.stats).map(([k, v]) => `<span>${k}</span>${barra(v)}`).join('')}</div><dl class="hab"><div><dt>Técnica</dt><dd><b>${esc(c.tecnica[0])}</b>${esc(c.tecnica[1])}</dd></div><div><dt>Poder</dt><dd><b>${esc(c.poder[0])}</b>${esc(c.poder[1])}</dd></div><div><dt>Rasgo</dt><dd><b>${esc(c.pasivo[0])}</b>${esc(c.pasivo[1])}</dd></div></dl></div><div id="fB" hidden>${lista(id)}</div><div id="fC" hidden>${MT.pestCamp(id)}</div><div id="fD" hidden>${MT.pestAsp(id)}</div>` : `<p>Gánale una pelea a ${esc(c.nombre)} para poder jugar con sus golpes.</p>`}<div class="fila">${ab ? `<button class="cta" id="bU">${game.vuelve ? 'Usar a' : 'Pelear con'} ${esc(c.nombre.replace('Maestro ', ''))}</button>` : `<button class="cta" id="bU">Ir a la cartelera</button>`}<button class="vol" id="bV">Volver</button></div></div><div class="tira" role="list">${todos.map(t => { const a = prog.abiertos.includes(t); return `<span class="can ${a ? '' : 'no'}" role="listitem"><button class="car ${t === id ? 'sel' : ''} ${a ? '' : 'no'}" data-c="${t}" style="${cara(t)}" aria-label="${a ? esc(CHARS[t].nombre) + ', ' + cuantas(prog, t) + ' de ' + TOTAL + ' campanadas' : 'Bloqueado'}">${a ? `<span>${esc(CHARS[t].nombre.replace('Maestro ', ''))}</span><em>${camp1('y')}${cuantas(prog, t)}</em>` : ''}</button></span>`; }).join('')}</div></section>`);
  if (ab) { const suyo = MT.armaAsp(id), v = q => { ['A', 'B', 'C', 'D'].forEach((k, i) => { $('#f' + k).hidden = i !== q; }); $('#fT').querySelectorAll('button').forEach(b => b.classList.toggle('y', +b.dataset.v === q)); game.fT = q; pant.querySelector('.fic').classList.toggle('gol', !!q);
    pant.querySelector('.fic').classList.toggle('ensayo', q === 1);
    encuadraFicha(); cam.bajo = q === 3 ? 2 : q || innerHeight < 720 ? 1 : 0; if (q !== 3) suyo(); }; $('#fT').querySelectorAll('button').forEach(b => b.onclick = () => { S.ui(); v(+b.dataset.v); }); $('#fB').querySelectorAll('.mg').forEach(b => b.onclick = () => ensaya(id, b.dataset.g)); $('#fB').querySelectorAll('.mc').forEach(b => b.onclick = () => ensaya(id, null, +b.dataset.c)); v(game.fT || 0); }
  $('#bU').onclick = () => { S.ui(); const v = game.vuelve; game.vuelve = null; if (ab) { prog.elegido = id; guarda(); } ab && v ? v() : cartel(); }; $('#bV').onclick = () => { S.back(); const v = game.vuelve; game.vuelve = null; v ? v() : titulo(); }; pant.querySelectorAll('.car').forEach(b => b.onclick = () => { S.ui(); fichas(b.dataset.c); }); { const t = pant.querySelector('.tira'), k = t && t.querySelector('.car.sel'); if (k) { const x = k.getBoundingClientRect(), y = t.getBoundingClientRect(); t.scrollLeft += x.left - y.left - (y.width - x.width) / 2; } } cam.sx = .62; const a = await escena(id, id, 'ficha'); if (a && game.pan === 'fichas') { if (a.jin) a.jin.vis = !!ab; if (!ab) a.ch.cu.uTint.value.setRGB(.05, .05, .07); else { a.ch.cu.uTint.value.setRGB(1, 1, 1); a.caras = ['burla', 'coraje', 'risa', 'burla', 'sorpresa', 'amenaza']; a.ct = 4; if (a.cara) { a.cara.animo({ foco: .5, calma: .5 }); a.cara.gesto('grito', { tras: .28, d: 1.25, a: .14, s: .4 }); } a.play(M[id + '_saluda'] || M.rugido, { speed: .9 }); a.wingT = 1; S.growl(c.voz, 1, .9); setTimeout(() => { a.wingT = .35; }, 1800); } }
}
function cartel() {
  if (temporal) return location.reload();
  game.pan = 'cartel'; au.music('menu'); const yo = prog.elegido, L = escalera(yo), v = prog.vence[yo] || {}; let sg = L.findIndex(r => !v[r]); if (sg < 0) sg = 99; ver(0);
  pon(`<section class="p esc"><div class="fila" style="justify-content:space-between"><h2>${sg === 99 ? 'Campeón de la medianoche' : 'Cartelera'}</h2><button class="vol" id="bV">Volver</button></div><p style="font-size:22px">Peleas con ${esc(CHARS[yo].nombre)}. <button class="vol" id="bC" style="font-size:21px">Cambiar de monstruo</button></p>${MT.resumen(yo)}<ol>${L.map((r, i) => { const c = CHARS[r], ok = v[r], ce = i > sg && !ok; return `<li><button class="riv ${ok ? 'ok' : ''} ${ce ? 'cer' : ''} ${i === sg ? 'sig' : ''}" data-r="${r}" ${ce ? 'disabled' : ''} style="${cara(r)}">${ok ? `<em>${prog.mejor[yo + r] ? (prog.mejor[yo + r] | 0) + ' puntos' : 'Vencido'}</em>` : i === sg ? '<em>Siguiente</em>' : ''}<div class="nm"><b>${ce ? 'Aún no' : esc(c.nombre)}</b>${ce ? '' : camps(((prog.camp[yo] || {})[r]) | 0)}</div><span>${ce ? 'Gana la pelea anterior' : esc(ARENAS[r].nombre)}</span></button></li>`; }).join('')}</ol></section>`);
  $('#bV').onclick = () => { S.back(); titulo(); }; $('#bC').onclick = () => { S.ui(); fichas(yo); }; pant.querySelectorAll('.riv:not([disabled])').forEach(b => b.onclick = () => { S.ui(); prepara(b.dataset.r); }); foco('.sig'); if (!solo) escena(yo, yo);
}
const seg = (id, o, v) => `<div class="seg" id="${id}">${o.map(([k, t]) => `<button data-v="${k}" class="${String(k) === String(v) ? 'y' : ''}">${t}</button>`).join('')}</div>`;
// controles del celular: con botones o solo con gestos
function mandosPant(vuelve) {
  const a = prog.aj.man, bo = a.modo !== 'gestos', L = a.zur ? 'derecho' : 'izquierdo', R = a.zur ? 'izquierdo' : 'derecho', G = (t, l) => `<div class="lado"><b>${t}</b>${l.map(([g, x]) => `<span><i class="ig">${g}</i>${x}</span>`).join('')}</div>`, B = t => bt(t).querySelector('svg').outerHTML;
  pon(`<section class="p" style="background:#120c18b8"><div class="caja"><h2>Controles</h2><div class="aj"><div class="gr"><span>Jugar con</span>${seg('kM', [['botones', 'Botones'], ['gestos', 'Solo gestos']], a.modo)}</div><div class="gr"><span>Mano para pegar</span>${seg('kZ', [[0, 'Derecha'], [1, 'Izquierda']], a.zur)}</div>${bo ? `<div class="gr"><span>Nombres en los botones</span>${seg('kN', [['auto', 'Al principio'], [1, 'Siempre'], [0, 'Nunca']], a.n)}</div>` : ''}</div><div class="fila">${bo ? '<button class="cta" id="kE">Mover y cambiar tamaño</button>' : ''}<button class="cta" id="kL">Listo</button>${bo || game.f ? '' : '<button class="vol" id="kP">Probar en el entrenamiento</button>'}</div><div class="lados">${bo ? G('Defensa', [[B('guardia'), 'Guardia, mantén el dedo'], [B('izq'), 'Esquiva a los lados'], [B('abajo'), 'Agáchate']]) + G('Ataque', [[B('jab'), 'Jab'], [B('gancho'), 'Gancho'], [B('cuerpo'), 'Cuerpo'], [B('upper'), 'Upper']]) : G('Pulgar ' + L, [[GES.manten, 'Mantén: guardia'], [GES.lados, 'Desliza: esquiva'], [GES.aba, 'Agáchate'], [GES.arr, 'Técnica, o poder si la furia está llena']]) + G('Pulgar ' + R, [[GES.toca, 'Toca: jab'], [GES.lados, 'Gancho'], [GES.aba, 'Cuerpo'], [GES.arr, 'Upper']])}</div><p class="nota">${bo ? 'También puedes deslizar en la pantalla para esquivar y tocarla para dar jab.' : 'Puedes encadenar movimientos sin levantar el dedo.'}</p></div></section>`);
  const g = (id, f) => { const e = $(id); e && e.querySelectorAll('button').forEach(b => b.onclick = () => { S.ui(); f(b.dataset.v); man.acomoda(); guarda(); mandosPant(vuelve); }); }; g('#kM', v => { if (a.modo !== v) { a.modo = v; a.gn = 0; } }); g('#kZ', v => { if (a.zur !== +v) { a.zur = +v; man.voltea(); } }); g('#kN', v => a.n = v === 'auto' ? v : +v);
  if ($('#kE')) $('#kE').onclick = () => { S.ui(); man.editor(() => mandosPant(vuelve)); }; $('#kL').onclick = () => { S.back(); guarda(); vuelve(); }; if ($('#kP')) $('#kP').onclick = () => { S.ui(); guarda(); entrena(); };
}
function ajustes(vuelve) {
  const a = prog.aj;
  pon(`<section class="p" style="background:#120c18a8"><div class="caja"><h2>Ajustes</h2><div class="aj"><div class="gr"><span>Dificultad</span>${seg('sN', [['suave', 'Suave'], ['normal', 'Normal'], ['brutal', 'Brutal']], a.nivel)}</div><label><span>Música</span><input type="range" id="rM" min="0" max="100" value="${a.mus | 0}"></label><label><span>Sonido</span><input type="range" id="rS" min="0" max="100" value="${a.son | 0}"></label><label><span>Locutor (inglés)</span><input type="range" id="rL" min="0" max="100" value="${a.loc | 0}"></label><div class="gr"><span>Gráficos</span>${seg('sC', [['auto', 'Auto'], ['baja', 'Ligeros'], ['media', 'Medios'], ['alta', 'Altos']], a.cal)}</div><div class="gr"><span>Flechas de aviso</span>${seg('sP', [[1, 'Sí'], [0, 'No']], a.pistas)}</div><div class="gr"><span>Guía de combos</span>${seg('sG', [[1, 'Sí'], [0, 'No']], a.combos)}</div><div class="gr"><span>Vibración</span>${seg('sV', [[1, 'Sí'], [0, 'No']], a.vibra)}</div><div class="gr"><span>Destellos y sacudidas</span>${seg('sQ', [[0, 'Completos'], [1, 'Mínimos']], a.calma)}</div></div>${tactil ? '' : controles()}<div class="fila"><button class="cta" id="bL">Listo</button><button class="vol" id="bF">Pantalla completa</button></div></div></section>`);
  const g = (id, f) => $(id).querySelectorAll('button').forEach(b => b.onclick = () => { S.ui(); $(id).querySelectorAll('button').forEach(x => x.classList.toggle('y', x === b)); f(b.dataset.v); aplica(); guarda(); }); g('#sN', v => a.nivel = v); g('#sC', v => { a.cal = v; v === 'auto' ? escalon(ESC0) : calidad(v); limpiaMs(.5); }); g('#sP', v => a.pistas = +v); g('#sG', v => a.combos = +v); g('#sV', v => a.vibra = +v); g('#sQ', v => a.calma = +v);
  $('#rL').oninput = e => { a.loc = +e.target.value; aplica(); };
  $('#rL').onchange = () => { S.locutor('pelea'); guarda(); };
  $('#rM').oninput = e => { a.mus = +e.target.value; aplica(); }; $('#rS').oninput = e => { a.son = +e.target.value; aplica(); }; $('#rS').onchange = () => { S.punch(.8); guarda(); }; $('#rM').onchange = guarda; $('#bL').onclick = () => { S.back(); guarda(); vuelve(); }; $('#bF').onclick = () => { try { const d = document; (d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen({ navigationUI: 'hide' })).catch(() => { $('#bF').textContent = 'Este visor no la permite'; }); } catch (e) { $('#bF').textContent = 'Este visor no la permite'; } };
}
const controles = () => tactil ? '' : `<dl class="mov"><div><dt><kbd>←</kbd><kbd>→</kbd></dt><dd>Esquivar (o A y D)</dd></div><div><dt><kbd>↓</kbd></dt><dd>Agacharse (o S)</dd></div><div><dt><kbd>↑</kbd></dt><dd>Guardia, mantener (o W)</dd></div><div><dt><kbd>J</kbd><kbd>K</kbd></dt><dd>Jab y gancho</dd></div><div><dt><kbd>L</kbd><kbd>I</kbd></dt><dd>Cuerpo y upper</dd></div><div><dt><kbd>U</kbd><kbd>Espacio</kbd></dt><dd>Técnica y poder</dd></div><div><dt><kbd>P</kbd></dt><dd>Pausa. También sirve un control de consola</dd></div></dl>`;
function aplica() { au.volume(prog.aj.mus / 100, prog.aj.son / 100, prog.aj.loc / 100); ui.vibra = prog.aj.vibra; calma(); }

// ------------------------------------------------ pelea
async function prepara(r, op) {
  if (!op || typeof op !== 'object') op = {}; const yo = prog.elegido, c = CHARS[r], J = CHARS[yo]; game.pan = 'vs'; game.guia = null; game.tk = (game.tk || 0) + 1; const tk = game.tk; cargando(`${J.nombre} contra ${c.nombre}`, falta([yo, r], r), 1); pon(''); au.music(null); if (!temporal) au.precarga(op.ar || r);
  try { const cj = await trae(yo); const [cr] = await Promise.all([trae(r), traeArena(r)]); if (tk !== game.tk) return; await pipe.calienta(arena.scene, cam.c, [cj.root, cr.root]); if (tk !== game.tk) return; empieza(yo, r, cj, cr, op); listo(); } catch (e) { fallo(e); }
}
function empieza(yo, r, cj, cr, op = {}) {
  if (solo) { quita(solo); solo = null; } if (game.f) termina(); fx.clear(); const J = CHARS[yo], R = CHARS[r]; cj.cu.uTint.value.setRGB(1, 1, 1); cr.cu.uTint.value.setRGB(1, 1, 1); const [asJ, guJ] = MT.luce(yo); viste(cj, asJ, guJ); viste(cr, op.aspR || '', op.guaR || '');
  const aJ = monta(cj, { height: J.altoJ, stance: J.poseJ, idle: J.idleJ, facing: -1 }), aR = monta(cr, { height: R.alto, stance: R.pose, idle: R.idle, facing: 1 }); aJ.cr2 = J.altoJ; aR.cr2 = R.alto; ui._t = ui._p = undefined; ui.pi = 0; HU.vJ.parentNode.classList.toggle('siete', J === CHARS.tizon); HU.vR.parentNode.classList.toggle('siete', R === CHARS.tizon); $('#pista').classList.remove('va'); ui.levanta(-1); ui.cuenta(-1); $('#rotulo').classList.remove('va'); $('#combo').classList.remove('va'); HU.nJ.textContent = J.nombre.replace('Maestro ', ''); HU.nR.textContent = R.nombre.replace('Maestro ', ''); document.documentElement.style.setProperty('--cj', J.color); ui.efecto(null); ui.ruta(null); HU.pJ.style.cssText = rostros(yo); HU.pR.style.cssText = rostros(r); HU.pJ._g = HU.pR._g = 0; HU.pJ.dataset.asp = asJ; HU.pR.dataset.asp = op.aspR || ''; $('#mT').textContent = 'Técnica'; HU.as.textContent = '';
  const f = game.f = new (op.Clase || Fight)({ idJ: yo, idR: r, aJ, aR, fx, arena, pipe, cam, ui, nivel: prog.aj.nivel, K, colG: guJ ? GUANTES.find(g => g.id === guJ).col : 0, ...op, op }); game.pan = 'pelea'; game.pausa = false; pon(''); if (!temporal) au.music(op.ar || r); S.ambiente(op.ar || r); au.intensity(0); S.murmur(.014); $('#fR').hidden = $('#aR').parentNode.hidden = !f.duelo; ui.vida(); if (op.practica) { f.fase = 'pelea'; cam.modo('pelea'); cam.snap = 1; ver(1); } else { ver(0); f.intro(op.breve); cam.snap = 1; if (!op.breve) pon(`<section class="p vs" style="pointer-events:none"><h2>${esc(R.nombre)}</h2><p style="font-size:25px">${esc(R.titulo)}. ${esc(ARENAS[op.ar || r].nombre)}.</p>${f.duelo ? `<p class="cj">${op.tip}</p>` : MT.enVs(f)}</section>`); }
}
function termina() { const f = game.f; if (!f) return;
  cierraRepeticion(false);
  pant.classList.remove('aullido');
  S.silenciaLocutor(); S.ambiente(); game.f = null; f.fu.fuera(); f.limpiaAmb(); ui.marcas(-1); $('#consejo').classList.remove('va'); $('#logro').classList.remove('va'); arena.dark = 0; Object.assign(pipe.fx, { sand: 0, water: 0, hurt: 0, chroma: 0, radial: 0, sat: 1, bars: 0 }); pipe.fx.flash.set(0, 0, 0); fx.clear(); quita(f.aJ); quita(f.aR); ver(0); S.murmur(.004); $('#combo').classList.remove('va'); ui.levanta(-1); $('#pista').classList.remove('va'); }
function puntos(g, s, f) { return g ? Math.max(100, Math.round((1500 + f.J.hp * 12 + s.perfectos * 60 + s.contras * 70 + s.maxCombo * 25 + s.combos * 40 + (s.furias || 0) * 250 - s.recibidos * 45 - s.tiempo * 3) * PESO[f.nivel || 'normal'])) : 0; }
const PESO = { suave: .8, normal: 1, brutal: 1.4 }, resul = (g, pt, s) => `<dl class="res">${[[g ? pt : '0', 'puntos'], [s.perfectos, 'defensas perfectas'], [s.contras, 'contragolpes'], [s.combos, 'combos'], [s.maxCombo, 'golpes seguidos'], [s.recibidos, 'golpes recibidos']].map(([a, b]) => `<div><dd>${a}</dd><dt>${b}</dt></div>`).join('')}</dl>`;
// El resultado ya quedó anotado al llegar aquí. Conservar sus botones, su
// posición de desplazamiento y su foco mientras el usuario vuelve a ver el KO.
let pase = null;
function ofreceRepeticion(f) {
  const r = f.repeticion, resultado = pant.querySelector('.fin'), h = resultado?.querySelector('h2');
  if (!r.lista || !h || r.caida.local === f.gana || $('#verNocaut')) return;
  const titulo = document.createElement('div'), ver = document.createElement('button');
  titulo.className = 'tituloNocaut';
  ver.id = 'verNocaut';
  ver.title = 'Ver repetición (R)';
  ver.setAttribute('aria-keyshortcuts', 'R');
  ver.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M5 6a9 9 0 1 1-2 7M5 1v6h6"/><path fill="currentColor" d="M10 8.5v8l6-4z"/></svg>Ver repetición';
  h.replaceWith(titulo);
  titulo.append(h, ver);
  ver.onclick = () => {
    if (pase || game.f !== f || !r.abre()) return;
    const { tipo, nombrePoder } = r.caida.impacto, autor = f.gana ? f.cj : f.cr;
    const nombre = nombrePoder || ({ jab: 'Jab', gancho: 'Gancho', upper: 'Uppercut', cuerpo: 'Golpe al cuerpo' })[tipo];
    const marco = document.createElement('div');
    marco.id = 'repeticion';
    marco.innerHTML = `<strong>Repetición</strong><button id="volverNocaut" title="Volver (Esc)" aria-keyshortcuts="Escape">Volver <span aria-hidden="true">×</span></button>
      <div role="status"><b>${esc(autor.nombre)}</b> <span>${esc(nombre || 'Nocaut')}</span></div><i aria-hidden="true"></i>`;
    pase = { r, resultado, ver, marco, barra: marco.querySelector('i') };
    resultado.inert = true; resultado.style.visibility = 'hidden';
    pant.append(marco);
    $('#volverNocaut').onclick = () => cierraRepeticion();
    $('#volverNocaut').focus({ preventScroll: true });
  };
}
function cierraRepeticion(foco = true) {
  if (!pase) return;
  const { r, resultado, ver, marco } = pase;
  pase = null;
  r.cierra(foco); marco.remove();
  resultado.inert = false; resultado.style.visibility = '';
  if (foco) ver.focus({ preventScroll: true });
}
function finPelea(g, por, s) {
  const f = game.f; if (!f) return;
  pant.classList.toggle('aullido', (g ? f.aJ : f.aR).move === victoriaVukan);
  S.ambiente(); if (f.modo === 'duo') { ver(0); SALA.fin(f, g, por, s, `<dl class="res">${[[s.perfectos, 'defensas perfectas'], [s.contras, 'contragolpes'], [s.combos, 'combos'], [s.maxCombo, 'golpes seguidos'], [s.recibidos, 'golpes recibidos']].map(([a, b]) => `<div><dd>${a}</dd><dt>${b}</dt></div>`).join('')}</dl>`); return; } const r = f.idR, yo = f.idJ, pt = puntos(g, s, f); ver(0); $('#logro').classList.remove('va'); if (f.modo === 'noche') { MT.finNoche(f, g, pt); return; } if (f.modo === 'dia') { MT.finDia(f, g, por, s, pt, resul(g, pt, s)); return; }
  if (temporal) return f.op.fin(g, por, resul(g, pt, s));
  MT.seguro(); const L = escalera(yo), ya = L.every(x => (prog.vence[yo] || {})[x]), k = yo + r, p0 = prog.mejor[k] | 0, t0 = prog.tiem[k], ko = g && por === 'nocaut'; let nuevo = 0; if (g) { prog.vence[yo] = { ...(prog.vence[yo] || {}), [r]: 1 }; if (pt > p0) prog.mejor[k] = pt; if (ko && !(t0 <= s.tiempo)) prog.tiem[k] = +s.tiempo.toFixed(1); if (!prog.abiertos.includes(r)) { prog.abiertos.push(r); nuevo = 1; } } const c = reparte(prog, f, g); prog.visto = Math.max(prog.visto, 1) + (prog.visto ? 1 : 0); guarda(); const todo = L.every(x => (prog.vence[yo] || {})[x]), rec = [];
  if (g && p0 && pt > p0) rec.push('Nuevo récord de puntos.'); if (ko && t0 && s.tiempo < t0) rec.push(`Tu nocaut más rápido: ${marcador(s.tiempo)}.`);
  pon(`<section class="p fin"><h2>${g ? (por === 'nocaut' ? 'Nocaut' : 'Victoria por decisión') : (por === 'nocaut' ? 'Te noquearon' : 'Derrota por decisión')}</h2>${rec.length ? `<p class="rec">${rec.join(' ')}</p>` : ''}<div class="dos">${MT.logrado(f, c, g)}${resul(g, pt, s)}</div><div class="fila"><button class="cta" id="b1">${c.asp.length ? 'Ver aspecto nuevo' : nuevo ? 'Ver monstruo nuevo' : !g ? 'Revancha' : !todo ? 'Siguiente pelea' : !ya ? 'Ver final' : 'Cartelera'}</button><button class="vol" id="b2">${g && ya && !c.asp.length ? 'Otra vez' : 'Cartelera'}</button></div></section>`); MT.suena();
  const sale = () => { termina(); au.music('menu'); cartel(); }, sigue = () => { if (nuevo) abre(r, todo); else if (todo && !ya) gloria(yo); else cartel(); };
  $('#b1').onclick = () => { S.ui(); if (c.asp.length) MT.premio(c.asp.map(a => ({ a, yo })), sigue); else if (nuevo) abre(r, todo); else if (!g) prepara(r); else if (!todo) { const n = L.find(x => !(prog.vence[yo] || {})[x]); termina(); prepara(n); } else if (!ya) gloria(yo); else sale(); }; $('#b2').onclick = () => { if (g && ya && !c.asp.length) { S.ui(); prepara(r); return; } S.back(); sale(); }; foco('#b1');
}
async function abre(id, todo) {
  termina(); game.pan = 'abre'; cam.bajo = 0; const c = CHARS[id]; au.music('menu'); pon(''); cam.sx = .62; const a = await escena(id, id, 'ficha'); if (!a) return; S.unlock(); a.play(M[id + '_saluda'] || M.rugido, { speed: .75 }); a.wingT = 1; fx.rise(new THREE.Vector3(0, .8, 0), c.color, 60, 0, .09, 2.4, .9, 1.8); setTimeout(() => S.growl(c.voz, 1.2, 1.1), 500); pipe.fx.flash.set(c.color).multiplyScalar(prog.aj.calma ? .1 : .7);
  pon(`<section class="p fic"><div class="info"><div><h2>${esc(c.nombre)}</h2><p class="tt">Ahora pelea de tu lado</p></div><p class="bio">${esc(c.bio)}</p><dl class="hab"><div><dt>Técnica</dt><dd><b>${esc(c.tecnica[0])}</b>${esc(c.tecnica[1])}</dd></div><div><dt>Poder</dt><dd><b>${esc(c.poder[0])}</b>${esc(c.poder[1])}</dd></div><div><dt>Rasgo</dt><dd><b>${esc(c.pasivo[0])}</b>${esc(c.pasivo[1])}</dd></div></dl><p class="nota">Pega distinto y tiene tres combos. Míralos en Monstruos.</p><div class="fila"><button class="cta" id="b1">${todo ? 'Ver final' : 'Seguir con ' + esc(CHARS[prog.elegido].nombre)}</button><button class="vol" id="b2">Usar a ${esc(c.nombre)}</button></div></div></section>`);
  $('#b1').onclick = () => { S.ui(); todo ? gloria(prog.elegido) : cartel(); }; $('#b2').onclick = () => { S.ui(); prog.elegido = id; guarda(); cartel(); }; foco('#b1');
}
async function gloria(yo) {
  if (game.f) termina(); game.pan = 'gloria'; const c = CHARS[yo]; au.music('menu'); pon(''); cam.sx = -.62; const a = await escena(yo, yo, 'menu'); if (!a) return; S.win(); a.play(M[yo + '_victoria'] || M.victoria); a.wingT = 1;
  if (a.move === victoriaVukan || a.move.corona) {
    a.cara?.suelta(); cam.snap = 1;
  }
  if (a.move === victoriaVukan) {
    a.cola = [{ t: RESPIRO, f: () => S.victoriaLobo() }, { t: APOYO, f: () => S.paso('lobo', 1.3) }];
  }
  const faltan = ['lobo', ...ORDEN].filter(x => !escalera(x).every(r => (prog.vence[x] || {})[r])).length;
  pon(`<section class="p tit"><div><h2>Campeón de la medianoche</h2></div><div class="blo"><p class="sub">${esc(c.nombre)} venció a los seis. ${cuantas(prog, yo) >= TOTAL ? 'Y se llevó sus veintiuna campanadas: no le queda nada por probar.' : `Le faltan ${TOTAL - cuantas(prog, yo)} campanadas para tenerlas todas.`}</p><div class="fila"><button class="cta" id="b1">${faltan ? 'Subir con otro monstruo' : 'Volver al inicio'}</button><button class="vol" id="b2">Inicio</button></div></div></section>`); $('#b1').onclick = () => { S.ui(); faltan ? fichas(prog.abiertos.find(x => !(prog.vence[x]) || Object.keys(prog.vence[x]).length < ORDEN.length) || yo) : titulo(); }; $('#b2').onclick = () => { S.back(); titulo(); };
}
// ------------------------------------------------ entrenamiento guiado
const como = (bot, tec, ges) => !tactil ? tec : !man.gestos ? bot : ges.replace('{L}', prog.aj.man.zur ? 'derecho' : 'izquierdo').replace('{R}', prog.aj.man.zur ? 'izquierdo' : 'derecho');
const GUIA = [
  ['Dale con el jab', () => como('Toca Jab. Es rápido y casi no cansa.', 'Tecla J. Es rápido y casi no cansa.', 'Toca del lado {R}. Es rápido y casi no cansa.'), null, f => f.practicado === 'jab', 'baja'], ['Ahora abajo', () => como('Subió la guardia: usa Cuerpo.', 'Subió la guardia: tecla L, al cuerpo.', 'Subió la guardia: desliza hacia abajo del lado {R}.'), null, f => f.practicado === 'cuerpo', 'alta'],
  ['Esquiva el directo', () => como('Cuando el puño brille en dorado, muévete a un lado.', 'Cuando el puño brille en dorado, muévete a un lado.', 'Cuando el puño brille en dorado, desliza a un lado con el pulgar {L}.'), { m: 'rDirecto', w: 1.25, d: 4, e: 'LR', b: .1, o: 1.6, n: 6 }, f => f.stats.esquives >= 2], ['Agáchate', () => como('El gancho brilla en azul y barre los lados. Pasa por debajo.', 'El gancho brilla en azul y barre los lados. Pasa por debajo.', 'El gancho brilla en azul. Desliza hacia abajo con el pulgar {L}.'), { m: 'rGancho', w: 1.25, d: 4, e: 'D', b: .1, o: 1.6, n: 6 }, f => f.stats.esquives >= 4],
  ['Haz una parada', () => como('Pulsa Guardia justo antes del impacto.', 'Pulsa ↑ justo antes del impacto.', 'Pon el pulgar {L} justo antes del impacto.'), { m: 'rDirecto', w: 1.1, d: 4, e: 'LR', b: .1, o: 1.4, n: 6 }, f => f.stats.perfectos >= 1 + (f.pf0 || 0)], ['Contragolpea', () => 'Quédate quieto y pégale justo cuando brille su puño. Si golpeas sin pausa no cuenta.', { m: 'rGancho', w: 1.3, d: 4, e: 'D', b: .1, o: 1.4, n: 6 }, f => f.stats.contras >= 1],
  ['Haz un combo', () => como('Toca los golpes en orden y sin parar. El que sigue se ilumina.', 'Pulsa los golpes en orden y sin parar. El que sigue se ilumina.', 'Haz los gestos en orden y sin parar. El que sigue se ilumina.'), null, f => f.stats.combos >= 1, 'combo', f => { f.stats.combos = 0; }],
  ['Suelta el poder', () => como('Furia llena: toca la luna.', 'Furia llena: barra espaciadora.', 'Furia llena: desliza hacia arriba con el pulgar {L}.'), null, f => f.usoP, 'alta', f => { f.J.furia = 3; }], ['Listo para el ring', () => 'Sigue golpeando lo que quieras o sal cuando gustes.', 'mix', () => false]
];
async function entrena() { const yo = prog.elegido, r = yo === 'momia' ? 'lobo' : 'momia'; game.pan = 'vs'; game.tk = (game.tk || 0) + 1; const tk = game.tk; cargando('Calentando', falta([yo, r], r), 1); pon(''); try { const cj = await trae(yo); const [cr] = await Promise.all([trae(r), traeArena(r)]); if (tk !== game.tk) return; await pipe.calienta(arena.scene, cam.c, [cj.root, cr.root]); if (tk !== game.tk) return; game.guia = { i: -1 }; empieza(yo, r, cj, cr, { practica: 'libre' }); listo(); paso(0); } catch (e) { fallo(e); } }
function paso(i) { const f = game.f, g = GUIA[i]; if (!f) return; game.guia.i = i; f.practica = g[2] ? 1 : 'libre'; f.pf0 = f.stats.perfectos; f.stats.contras = 0; f.practicado = null; f.J.dano = 0; f.R.espera = 1; if (g[4] === 'combo') f.marea(99, 99); else { if (f.R.estado === 'mareado') { f.setR('espera'); f.aR.stop(); f.R.espera = 1; } if (g[4]) { f.R.guardia = g[4]; f.poseGuardia(); } } g[5] && g[5](f); $('#guia').hidden = false; $('#guia b').textContent = g[0]; $('#guia span').textContent = g[1](); if (i) S.perfect(); }
function guiaAtaca(f) { const g = GUIA[game.guia.i]; f.R.espera = .7; if (!g || !g[2]) return; f.R.cola = []; f.lanza(g[2] === 'mix' ? { ...GUIA[2 + (Math.random() * 2 | 0)][2] } : { ...g[2] }); }
function guiaMira(f) { const g = GUIA[game.guia.i]; if (!g) return; if (g[4] === 'combo') { if (f.J.estado !== 'remate') { if (f.R.estado !== 'mareado' || f.R.abierto < 50) f.marea(99, 99); if (!f.J.sec.length && !$('#ruta').classList.contains('va')) ui.ruta(COMBOS[f.idJ][0], 0); } } else if (g[4] && f.R.estado === 'espera') { if (f.R.guardia !== g[4]) { f.R.guardia = g[4]; f.R.zonaN = 0; f.poseGuardia(); } } if (g[3](f) && !['especial'].includes(f.J.estado)) paso(Math.min(GUIA.length - 1, game.guia.i + 1)); }
$('#gSalir').onclick = () => { S.back(); game.guia = null; termina(); titulo(); };

// ------------------------------------------------ pausa
function pausa(v) { if (game.f && game.f.modo === 'duo') { if (v !== true) SALA.pausa(); return; } if (!game.f || game.f.fase === 'fin' || game.f.fase === 'descanso') return; if (v === undefined) v = !game.pausa; if (v === game.pausa) return; game.pausa = v; if (v) { S.silenciaLocutor(); S.back(); suelta(); mandos.hidden = true; man.muestraZonas(); const m = () => { pon(`<section class="p" style="background:#120c18b8"><div class="caja pau"><h2>Pausa</h2><div class="ladoP">${MT.enPausa(game.f)}${controles()}</div><div class="ops"><button class="op uno" id="b1">Seguir</button><button class="op" id="b4">Golpes y combos</button>${tactil ? '<button class="op" id="b5">Controles</button>' : ''}<button class="op" id="b2">Ajustes</button><button class="op" id="b3">${game.guia ? 'Salir' : game.f.modo === 'noche' ? 'Terminar la noche' : 'Abandonar la pelea'}</button></div></div></section>`); $('#b1').onclick = () => pausa(false); $('#b2').onclick = () => ajustes(m); if ($('#b5')) $('#b5').onclick = () => { S.ui(); mandosPant(m); }; $('#b4').onclick = () => { S.ui(); pon(`<section class="p" style="background:#120c18b8"><div class="caja"><h2>${esc(game.f.cj.nombre)}</h2>${lista(game.f.idJ, 'div')}<p class="nota">Los combos salen cuando el rival está abierto o mareado.</p><button class="cta" id="bL">Listo</button></div></section>`); $('#bL').onclick = () => { S.back(); m(); }; foco('#bL'); }; $('#b3').onclick = () => { S.back(); game.pausa = false; const g = game.guia, m = game.f.modo; game.guia = null; termina(); au.music('menu'); if (m === 'noche') MT.deja(); else if (m === 'dia') MT.dia(); else g ? titulo() : cartel(); }; foco('#b1'); }; m(); } else { S.ui(); pon(''); mandos.hidden = false; suelta(); man.nombres(); man.muestraZonas(); if (game.guia) $('#guia span').textContent = GUIA[game.guia.i][1](); } }
$('#bPausa').onclick = () => pausa();
document.addEventListener('visibilitychange', () => { if (document.hidden) { pausa(true); au.pause(true); } else au.pause(false); });

// ------------------------------------------------ entrada
function manda(a, d) { const f = game.f; if (!f || game.pausa) return; if (a === 'poder' && d && f.J.furia >= 3) f.usoP = 1; f.input(a, d); }
function suelta() { if (game.f) for (const k in game.f.held) game.f.held[k] = false; man.limpia(); }
const man = game.man = new Mandos({ prog: () => prog, game, manda, pon, guarda, S, au, tactil });
const TE = { ArrowLeft: 'izq', KeyA: 'izq', ArrowRight: 'der', KeyD: 'der', ArrowDown: 'abajo', KeyS: 'abajo', ArrowUp: 'guardia', KeyW: 'guardia', KeyJ: 'jab', KeyZ: 'jab', KeyK: 'gancho', KeyX: 'gancho', KeyL: 'cuerpo', KeyC: 'cuerpo', KeyI: 'upper', KeyV: 'upper', KeyU: 'tecnica', Space: 'poder', KeyO: 'poder' };
addEventListener('keydown', e => {
  au.unlock();
  if (!document.body.classList.contains('teclas') && !tactil) document.body.classList.add('teclas');
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (game.f) {
      e.preventDefault();
      if (pase) cierraRepeticion();
      else pausa();
    }
    return;
  }
  if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && e.code === 'KeyR' && $('#verNocaut')) {
    e.preventDefault();
    if (!pase) $('#verNocaut').click();
    return;
  }
  const a = TE[e.code];
  if (!a || !game.f || game.pausa || pant.querySelector('button')) return;
  e.preventDefault();
  if (e.repeat) return;
  bt(a)?.classList.add('on');
  manda(a, true);
});
addEventListener('keyup', e => { const a = TE[e.code]; if (!a) return; bt(a) && bt(a).classList.remove('on'); manda(a, false); }); addEventListener('blur', suelta); for (const e of ['pointerdown', 'pointerup', 'touchend']) addEventListener(e, () => au.unlock(), { capture: true }); // con el dedo, el permiso para sonar llega al levantarlo
addEventListener('touchmove', e => { if (!e.target.closest('.caja,.tira,ol,input,.cmp,.asp,.dos,.dsel,#fB')) e.preventDefault(); }, { passive: false });
const PA = { 0: 'cuerpo', 1: 'gancho', 2: 'jab', 3: 'upper', 4: 'guardia', 5: 'tecnica', 6: 'guardia', 7: 'poder', 12: 'guardia', 13: 'abajo', 14: 'izq', 15: 'der' }; let pv = {};
function padMenu(i) { if (i === 0) { const f = document.activeElement; f && f.click && f !== document.body ? f.click() : pant.querySelector('button')?.focus(); } else if (i >= 12) { const L = [...pant.querySelectorAll('button:not([disabled])')], k = L.indexOf(document.activeElement); L[(k + (i === 13 || i === 15 ? 1 : L.length - 1)) % L.length]?.focus(); } }
function pad() { let g; try { g = [...navigator.getGamepads()].find(x => x && x.connected); } catch (e) { return; } if (!g) return; const n = {}; g.buttons.forEach((b, i) => { if (b.pressed) n[i] = 1; }); const x = g.axes[0] || 0, y = g.axes[1] || 0; if (x < -.55) n[14] = 1; if (x > .55) n[15] = 1; if (y > .55) n[13] = 1; if (y < -.6) n[12] = 1; for (const i in n) if (!pv[i]) { au.unlock(); if (puerta) puerta(); else if (pase) { if ([0, 1, 9].includes(+i)) cierraRepeticion(); } else if (+i === 9) pausa(); else if (game.f && !game.pausa && !pant.querySelector('button')) manda(PA[i], true); else padMenu(+i); } for (const i in pv) if (!n[i] && PA[i]) manda(PA[i], false); pv = n; }

// ------------------------------------------------ bucle
let last = 0, tms = [], acu = 0, calma0 = .6, med = 0, lentos = 0;
const limpiaMs = t => { tms = []; acu = 0; calma0 = t; };
function cuadro(t) {
  requestAnimationFrame(cuadro); if (game.manual) return; const raw = (t - last) / 1000; last = t; if (raw <= 0) return;
  // si el aparato dibuja menos de 20 cuadros por segundo, la pelea avanza en varios pasos por cuadro para no verse en cámara lenta
  const n = med > .045 ? Math.min(3, Math.ceil(raw / .05)) : 1, dt = Math.min(raw / n, .05); for (let i = 1; i < n; i++) avanza(dt, false); avanza(dt); mide(raw);
}
// mide cuánto tarda cada cuadro, en los menús y en la pelea, y baja la calidad si va lento. Usa la mediana para no contar tirones sueltos
function mide(raw) {
  if (raw > 2 || game.pausa || !(puerta || carga.classList.contains('ido'))) { limpiaMs(.6); return; } if (calma0 > 0) { calma0 -= Math.min(raw, .2); return; }
  tms.push(raw); acu += raw; if (tms.length < 60 && (acu < 1.5 || tms.length < 5)) return; med = tms.sort((a, b) => a - b)[tms.length >> 1]; limpiaMs(0); if (rotuloMs) rotuloMs();
  if (prog.aj.cal !== 'auto' || med <= .025) { lentos = 0; return; } if (med <= .04 && ++lentos < 2) return; lentos = 0;
  // los escalones mínimos son solo para menos de 25 cuadros por segundo: hay celulares que se limitan solos a 30 para ahorrar batería
  const d = window.devicePixelRatio || 1, ve = i => ESCALA[i][0] + Math.min(d, ESCALA[i][1]), fin = med > .04 ? ESCALA.length - 1 : TOPE; let i = esc1; for (let k = med > .08 ? 3 : med > .05 ? 2 : 1; k && i < fin; k--) { const v = ve(i); while (i < fin && ve(i) === v) i++; }
  if (i === esc1) return; escalon(i); limpiaMs(.3); if (med > .04 && !temporal) try { localStorage.setItem(KEYC, i); } catch (e) { }
}
// con ?fps en la dirección se ve en pantalla qué tan rápido va y con qué gráficos, para revisar un aparato
let rotuloMs = null;
function rotula() {
  const e = document.createElement('div'), gl = pipe.r.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'), gpu = gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER); e.id = 'fps'; e.style.cssText = 'position:fixed;left:0;bottom:0;z-index:99;padding:3px 8px;background:#000c;color:#fff;font:13px/1.35 monospace;pointer-events:none;max-width:100vw'; e.textContent = 'Midiendo'; document.body.append(e);
  rotuloMs = () => { e.textContent = `${Math.round(1 / med)} cuadros por segundo | ${nivelCal} ${pipe.q.dpr} | ${pipe.W}x${pipe.H} | ${gpu} | memoria ${navigator.deviceMemory || '?'}`; };
}
function avanza(dt, dibuja = true) {
  pad();
  if (pase) {
    const { r, barra } = pase;
    if (r.avanza(dt, dibuja)) { barra.style.transform = 'scaleX(' + r.t / r.duracion + ')'; return; }
    cierraRepeticion();
  }
  game.t += dt; const f = game.f; if (f && !game.pausa) { if (f.modo !== 'duo' || !SALA.vigila()) f.update(dt); if (game.guia && game.f) guiaMira(f); else if (game.f) MT.mira(f, dt); } else if (solo) { if (solo.cola) for (let i = 0; i < solo.cola.length; i++) { const q = solo.cola[i]; q.t -= dt; if (q.t <= 0) { solo.cola.splice(i--, 1); q.f(); } } if (solo.caras && solo.cara && (solo.ct -= dt) < 0) { const L = solo.caras, n = L[(solo.ci = (solo.ci || 0) + 1) % L.length]; solo.ct = 3.2 + Math.random() * 3.5; solo.cara.gesto(n, { d: n === 'risa' ? 1.7 : 1.3, a: .16, s: .4, lado: Math.random() < .5 ? 1 : -1 }); } solo.update(dt); fx.update(dt, cam.c); pipe.fx.flash.multiplyScalar(Math.exp(-dt * 5)); }
  if (ui.con && (!f || f.fase !== 'pelea' || f.t < f.fu.rotaT)) { ui.con = 0; $('#consejo').classList.remove('va'); } if (prog.aj.calma) pipe.fx.flash.multiplyScalar(.5); if (!game.pausa) cam.update(dt, f, solo); const enLona = !!f && (cam.m === 'caeJ' || cam.m === 'ko' || f.fase === 'subeR');
  if (game.enLona !== enLona) { game.enLona = enLona; document.body.classList.toggle('enLona', enLona); }
  const ci = !!f && ((cam.m === 'ko' && cam.t < 1.3) || cam.m === 'furia'); if (ci !== game.cine) { game.cine = ci; document.body.classList.toggle('cine', ci); } arena.update(game.pausa ? 0 : dt, pipe.H, game.f?.caida?.a); if (dibuja) pipe.render(arena.scene, cam.c, game.t);
}
game.avanza = avanza; game.api = { MT, SALA, viste, une, puntos, prepara, titulo, fichas, cartel, entrena, abre, gloria, ajustes, finPelea, trae, traeArena, empieza, calidad, talla, prog: () => prog, cam, get fx() { return fx; }, get pipe() { return pipe; }, get arena() { return arena; }, get solo() { return solo; }, manda, M, THREE };
function fallo(e) { console.error(e); carga.classList.remove('ido'); $('#cTxt').textContent = 'No se pudo cargar. Revisa tu conexión y vuelve a abrir la página.'; $('#cNum').textContent = ''; }
export async function inicio(pantalla = titulo) {
  puerta = () => {}; if (!document.hidden) au.unlock(); if (pantalla === titulo) au.music('titulo');
  try { pipe = new Pipe($('#lienzo')); } catch (e) { $('#cTxt').textContent = 'Este navegador no tiene WebGL activo. Prueba con Chrome, Safari o Firefox actualizados.'; return; }
  $('#lienzo').addEventListener('webglcontextlost', e => { e.preventDefault(); carga.classList.remove('ido'); $('#cTxt').textContent = 'El sistema cerró los gráficos. Vuelve a cargar la página para seguir.'; });
  arena = new Arena(pipe); fx = new FX(arena.scene, pipe); U.furTex.value = makeFurTexture(); prog.aj.cal === 'auto' ? escalon(esc1) : calidad(nivelCal); if (/[?&]fps\b/.test(location.search)) rotula(); aplica(); addEventListener('resize', talla); addEventListener('orientationchange', () => setTimeout(talla, 250)); if (!tactil) document.body.classList.add('teclas'); else $('#lvT').textContent = 'Toca rápido la pantalla';
  try { cargando('Afilando garras', falta([prog.elegido], prog.elegido) + (PESOS.comun || 0)); await fx.load(); await pantalla(); game.listo = true; entrada(); } catch (e) { fallo(e); return; } requestAnimationFrame(t => { last = t; requestAnimationFrame(cuadro); });
}
if (!temporal) inicio();
