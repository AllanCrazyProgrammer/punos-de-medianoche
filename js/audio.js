// Bancos independientes. La pelea sigue funcionando mientras cargan o si alguno falla.
import { RING } from './ring.js';
import { COMBATE } from './combate.js';
import { CANCIONES } from './canciones.js';
import { EFECTOS } from './efectos.js';
let C = null, master, mus, sfx, gm, gs, rev, revMus, plano, noiseB, on = { m: .7, s: .9, l: .88 }, track = null, step = 0, nextT = 0, timer = 0, inten = 0, fur = 0, crowdG = null;
const R = (a, b) => a + Math.random() * (b - a), mtof = m => 440 * 2 ** ((m - 69) / 12);
const MUS = .95, CONTACTO = .86;
let vozRing, mezcla, micro, anuncio;
let golpes, gravesGolpe, fondoGolpe;
let medallas, enCine = false;
const roce = { lobo: 'barrido', momia: 'venda', galvano: 'piston', farol: 'aleta', vesperia: 'ala', umbra: 'aspira', tizon: 'chispa' };
function curva(f) { const w = C.createWaveShaper(), q = new Float32Array(2049); for (let i = 0; i < 2049; i++) q[i] = f(i / 1024 - 1); w.curve = q; w.oversample = '2x'; return w; }
function grave(out, k, nivel, tope) { const e = C.createGain(), w = curva(x => Math.tanh((x + .12) * k) - Math.tanh(.12 * k)), h = C.createBiquadFilter(), l = C.createBiquadFilter(), g = C.createGain(); h.type = 'highpass'; h.frequency.value = 190; l.type = 'lowpass'; l.frequency.value = tope; g.gain.value = nivel; e.connect(out); e.connect(w); w.connect(h); h.connect(l); l.connect(g); g.connect(out); return e; }
export function unlock() {
  if (C) { if (C.state !== 'running') C.resume().catch(() => {}); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* no importa */ } // en iPhone suena aunque esté en silencio, como cualquier juego
  try { C = new AC({ latencyHint: 'interactive' }); } catch (e) { return; }
  const comp = C.createDynamicsCompressor(); comp.threshold.value = -15; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .16; master = C.createGain(); master.gain.value = .9; master.connect(comp); const pre = C.createGain(), lim = curva(x => { const y = Math.abs(x * 2); return Math.sign(x) * (y < .64 ? y : .64 + .28 * Math.tanh((y - .64) / .28)); }); pre.gain.value = .5; comp.connect(pre); pre.connect(lim); lim.connect(C.destination);
  // El compresor de la sala retiene unos 6 ms para anticipar los picos.
  // El contacto seco va al limitador final. El eco sí pasa por la sala.
  fondoGolpe = C.createGain(); fondoGolpe.connect(pre);
  golpes = C.createGain(); golpes.gain.value = on.s * CONTACTO; golpes.connect(fondoGolpe);
  gravesGolpe = grave(golpes, 2.6, .42, 2600);
  // La voz tiene su propio retorno corto. La atenuación de la pelea y el
  // silencio del locutor no tocan los niveles que guardó el jugador.
  mezcla = C.createGain(); mezcla.connect(master);
  micro = C.createGain(); micro.gain.value = on.l; micro.connect(master);
  const eco = C.createDelay(.20), ecoG = C.createGain();
  eco.delayTime.value = .083; ecoG.gain.value = .135;
  const directo = C.createGain(); directo.connect(micro); directo.connect(eco); eco.connect(ecoG); ecoG.connect(micro);
  micro.entrada = directo;
  plano = C.createGain(); plano.connect(mezcla);
  mus = C.createGain(); mus.gain.value = on.m * MUS; mus.connect(plano); sfx = C.createGain(); sfx.gain.value = on.s; sfx.connect(mezcla); gm = grave(mus, 3.2, .34, 1500); gs = grave(sfx, 2.6, .42, 2600);
  noiseB = C.createBuffer(1, C.sampleRate * 2, C.sampleRate); const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  rev = C.createConvolver(); const L = C.sampleRate * 2.4 | 0, ir = C.createBuffer(2, L, C.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); let lp = 0; for (let i = 0; i < L; i++) { const t = i / L, k = .25 + .6 * t; lp += ((Math.random() * 2 - 1) - lp) * (1 - k); q[i] = lp * (1 - t) ** 2.6 * (i < 900 ? i / 900 : 1); } } rev.buffer = ir; const rg = C.createGain(); rg.gain.value = .9; rev.connect(rg); rg.connect(sfx);
  // murmullo del publico
  const n = C.createBufferSource(); n.buffer = noiseB; n.loop = true; const b1 = C.createBiquadFilter(); b1.type = 'bandpass'; b1.frequency.value = 420; b1.Q.value = .8; crowdG = C.createGain(); crowdG.gain.value = 0; n.connect(b1); b1.connect(crowdG); crowdG.connect(sfx); crowdG.connect(rev); n.start(); ruidoP = n; gente(); sala(); clearInterval(timer); timer = setInterval(tick, 45); espera = C.currentTime + 5; suena();
}
export function volume(m, s, l = s) {
  on.m = m; on.s = s; on.l = l;
  if (!C) return;
  mus.gain.setTargetAtTime(m * MUS, now(), .05);
  sfx.gain.setTargetAtTime(s, now(), .05);
  golpes.gain.setTargetAtTime(s * CONTACTO, now(), .05);
  micro.gain.setTargetAtTime(l, now(), .018);
  if (!l) S.silenciaLocutor();
}
export function pause(p) { if (C) p ? C.suspend().catch(() => {}) : C.resume().catch(() => {}); }
const now = () => C.currentTime;
function env(g, t, a, d, p, s = 0) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(Math.max(s, .0001), t + a + d); }
// El retorno de sala respeta el volumen de su canal, incluso cuando se silencia.
function reverbera(out) {
  if (out !== mus && out !== gm) return rev;
  if (!revMus) {
    revMus = C.createConvolver(); revMus.buffer = rev.buffer;
    const g = C.createGain(); g.gain.value = .9; revMus.connect(g); g.connect(mus);
  }
  return revMus;
}
function osc(type, f0, f1, t, a, d, p, out = sfx, send = 0, det = 0) { const o = C.createOscillator(), g = C.createGain(); o.type = type; o.detune.value = det; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(f1, 8), t + a + d * .8); env(g, t, a, d, p); o.connect(g); g.connect(out); if (send) { const s = C.createGain(); s.gain.value = send; g.connect(s); s.connect(reverbera(out)); } o.start(t); o.stop(t + a + d + .05); return o; }
function noise(t, a, d, p, type, f0, f1, q = 1, out = sfx, send = 0) { const n = C.createBufferSource(); n.buffer = noiseB; n.loop = true; const f = C.createBiquadFilter(), g = C.createGain(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(f1, 20), t + a + d); env(g, t, a, d, p); n.connect(f); f.connect(g); g.connect(out); if (send) { const s = C.createGain(); s.gain.value = send; g.connect(s); s.connect(reverbera(out)); } n.start(t, R(0, 1.5)); n.stop(t + a + d + .05); }
// garganta: diente de sierra rugoso por formantes
function throat(t, d, f0, f1, fm, p, rough = 28, br = .4) {
  const o = C.createOscillator(), o2 = C.createOscillator(), am = C.createOscillator(), ag = C.createGain(), mx = C.createGain(), g = C.createGain(), n = C.createBufferSource(), ng = C.createGain(); o.type = o2.type = 'sawtooth'; for (const [x, k] of [[o, 1], [o2, .507]]) { x.frequency.setValueAtTime(f0 * k, t); x.frequency.linearRampToValueAtTime(f1 * k, t + d * .35); x.frequency.linearRampToValueAtTime(f0 * .7 * k, t + d); }
  am.type = 'square'; am.frequency.value = rough; ag.gain.value = .45; am.connect(ag); mx.gain.value = .55; ag.connect(mx.gain); o.connect(mx); o2.connect(mx); n.buffer = noiseB; n.loop = true; ng.gain.value = br; n.connect(ng); ng.connect(mx); env(g, t, d * .12, d * .9, p);
  for (const [f, q, k] of fm) { const b = C.createBiquadFilter(); b.type = 'bandpass'; b.frequency.setValueAtTime(f * .8, t); b.frequency.linearRampToValueAtTime(f * 1.15, t + d * .4); b.frequency.linearRampToValueAtTime(f * .75, t + d); b.Q.value = q; const bg = C.createGain(); bg.gain.value = k; mx.connect(b); b.connect(bg); bg.connect(g); } g.connect(sfx); const s = C.createGain(); s.gain.value = .35; g.connect(s); s.connect(rev); for (const x of [o, o2, am, n]) { x.start(t); x.stop(t + d + .1); }
}
// ---- efectos grabados
let efe = null, ring = null, ruidoP = null, ambiente = '', fondo = null;
const ult = {}, habla = {};
// Solo se descarga al cargar a Vukán. Si falla se puede reintentar en la próxima pelea.
const AULLIDO = 'vukan-aullido';
let aullido, cargaAullido, finalLobo;
export function preparaAullido() {
  return cargaAullido ||= banco(AULLIDO)
    .then(b => { aullido = b; return true; })
    .catch(() => { cargaAullido = null; return false; });
}

function cortaVoz(c, t) {
  const h = habla[c];
  if (!h) return;
  h.g.gain.cancelScheduledValues(t);
  h.g.gain.setTargetAtTime(0, t, .016);
  h.s?.stop(t + .09);
  delete habla[c];
}

// Respaldo si el navegador no puede decodificar ninguna de las dos tomas.
function aullidoSintetico(t, largo = false) {
  const d = largo ? 4.8 : 2.3, tono = largo ? 1.04 : 1;
  const voz = C.createGain(), eco = C.createGain();
  voz.connect(sfx); voz.connect(eco); eco.gain.value = largo ? .37 : .8; eco.connect(rev);
  if (largo) habla.lobo = { g: voz, ini: t, fin: t + d, pri: 4 };
  for (const [m, p, tipo] of [[1, .22, 'triangle'], [2, .07, 'sine'], [3.01, .035, 'sine'], [.5, .05, 'sawtooth']]) {
    const o = C.createOscillator(), g = C.createGain(), l = C.createOscillator(), lg = C.createGain();
    const f = m * tono;
    o.type = tipo;
    o.frequency.setValueAtTime(260 * f, t);
    o.frequency.exponentialRampToValueAtTime((largo ? 550 : 590) * f, t + (largo ? 1.08 : .45));
    if (largo) o.frequency.exponentialRampToValueAtTime(598 * f, t + 2.57);
    o.frequency.setValueAtTime(585 * f, t + (largo ? 2.9 : 1.35));
    o.frequency.exponentialRampToValueAtTime(330 * f, t + d);
    l.frequency.value = 5.2; lg.gain.value = 7 * f;
    l.connect(lg); lg.connect(o.frequency);
    if (largo) {
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(p, t + .3);
      g.gain.linearRampToValueAtTime(.8 * p, t + 3.7);
      g.gain.linearRampToValueAtTime(0, t + d);
    } else env(g, t, .16, d - .2, p);
    o.connect(g); g.connect(voz);
    o.start(t); l.start(t); o.stop(t + d + .1); l.stop(t + d + .1);
  }
  noise(t, .2, 1.8, .03, 'bandpass', 900, 700, 2, voz);
}

const PUB = .5, VOX = .52, REF = .06;
// La primera capa es siempre el contacto del guante. Ésta sigue al atacante
// y distingue el material que mueve, el aviso y lo que choca con el rival.
const TIMBRE = {
  galvano: { aviso: 'arco', sale: 'arco', jab: 'piston', cuerpo: 'piston', gancho: 'piston', upper: 'piston', paso: .68, voz: .89, esfuerzo: 1.32, sala: .12 },
  farol: { aviso: 'gota', sale: 'aleta', jab: 'gota', cuerpo: 'aleta', gancho: 'aleta', upper: 'ola', paso: .94, voz: .78, esfuerzo: 1.21, sala: .13 },
  vesperia: { aviso: 'ala', sale: 'corte', jab: 'corte', cuerpo: 'corte', gancho: 'ala', upper: 'ala', paso: 1.28, voz: .94, esfuerzo: .69, sala: .15 },
  umbra: { aviso: 'mascara', sale: 'aspira', jab: 'mascara', cuerpo: 'sombra', gancho: 'mascara', upper: 'sombra', paso: .83, voz: .76, esfuerzo: 1.27, sala: .34 },
  tizon: { aviso: 'chispa', sale: 'chispa', paso: .86, voz: .88, esfuerzo: 1.13, sala: .16 }
};
function material(id, tipo, mano) {
  if (id === 'tizonF') return 'herradura'; // con la calabaza en el cuello usa los dos hierros
  if (id === 'tizon') return mano === 'R' ? 'herradura' : 'calabaza';
  return TIMBRE[id]?.[tipo];
}
async function banco(archivo, mapa) {
  const r = await fetch('assets/' + archivo + '.mp3');
  if (!r.ok) throw new Error(r.status);
  const b = await abre(await r.arrayBuffer(), 1);
  // Una toma completa no lleva marca de sincronía ni variaciones de velocidad.
  if (!mapa) return { b, mapa: { [archivo]: [[0, b.duration]] }, corre: 0, fijo: true };
  const x = b.getChannelData(0), n = b.sampleRate * .2 | 0;
  // La marca compensa el posible desplazamiento al decodificar cada MP3.
  let i = 0; while (i < n && Math.abs(x[i]) < .3) i++;
  return { b, mapa, corre: i < n ? i / b.sampleRate - REF : 0 };
}
const llegan = banco('efectos', EFECTOS).then(b => { efe = b; gente(); }).catch(() => {});
const lleganRing = banco('combate', COMBATE).then(b => { ring = b; sala(); }).catch(() => {});
const llegaVoz = banco('ring', RING).then(b => { vozRing = b; }).catch(() => {});
export const efectos = () => Promise.all([llegan, lleganRing, llegaVoz]).then(() => !!efe);

// Una garganta por personaje. El jadeo no interrumpe el esfuerzo ni el esfuerzo un grito de dolor.
function graba(n, p = 1, { v = 1, d = 0, send = .12, out = sfx, quien = '', tarda = 0, pri = 2, pausa = 0, pan = 0, desde = 0 } = {}) {
  const archivo = n === AULLIDO ? aullido : RING[n] ? vozRing : COMBATE[n] ? ring : efe;
  const L = archivo?.mapa[n];
  if (!L || !C) return false;
  const t = now() + tarda, h = quien && habla[quien];
  if (h && ((h.fin > t && h.pri > pri) || (h.pri === pri && t - h.ini < pausa))) return true;
  if (quien) p *= VOX;
  // Escoger sin repetir la anterior, incluso en las combinaciones rápidas.
  let i = Math.random() * L.length | 0;
  if (L.length > 1 && i === ult[n]) i = (i + 1 + (Math.random() * (L.length - 1) | 0)) % L.length;
  ult[n] = i;
  const [inicio, largo] = L[i], a = inicio + desde, l = largo - desde;
  if (l <= 0) return false;
  const s = C.createBufferSource(), g = C.createGain(), q = C.createGain();
  if (!archivo.fijo) v *= R(.96, 1.04);
  s.buffer = archivo.b; s.playbackRate.value = v;
  g.gain.setValueAtTime(p, t); q.gain.value = send; s.connect(g); g.connect(q); q.connect(rev);
  if (desde) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(p, t + .045); }
  const lado = pan && C.createStereoPanner ? C.createStereoPanner() : null;
  if (lado) { lado.pan.value = pan; g.connect(lado); lado.connect(out); } else g.connect(out);
  const dur = d ? Math.min(d, l / v) : l / v;
  if (dur < l / v) { g.gain.setValueAtTime(p, t + dur * .68); g.gain.linearRampToValueAtTime(0, t + dur); }
  if (quien) {
    if (h && h.fin > t) cortaVoz(quien, t);
    habla[quien] = { s, g, ini: t - desde, fin: t + dur, pri };
  }
  s.start(t, Math.max(0, a + archivo.corre), Math.min(l, dur * v));
  s.onended = () => { g.disconnect(); q.disconnect(); lado?.disconnect(); if (habla[quien]?.s === s) delete habla[quien]; };
  return true;
}

function sala() {
  if (!C || !ring) return;
  const t = now();
  if (fondo && ambiente !== 'momia') {
    fondo.g.gain.setTargetAtTime(0, t, .07); fondo.s.stop(t + .40); fondo = null;
  }
  if (fondo || ambiente !== 'momia') return;
  const [a, l] = COMBATE.cripta[0], s = C.createBufferSource(), g = C.createGain();
  s.buffer = ring.b; s.loop = true; s.loopStart = a + ring.corre; s.loopEnd = s.loopStart + l;
  g.gain.value = 0; g.gain.setTargetAtTime(.32, t, .45);
  s.connect(g); g.connect(sfx); s.start(t, s.loopStart);
  s.onended = () => g.disconnect(); fondo = { s, g };
}

function gente() { if (!C || !efe || !ruidoP) return; const [a, l] = EFECTOS.publico[0], { b, corre } = efe, s = C.createBufferSource(), g = C.createGain(); s.buffer = b; s.loop = true; s.loopStart = a + corre; s.loopEnd = a + corre + l; g.gain.value = PUB; s.connect(g); g.connect(crowdG); s.start(0, a + corre + R(0, l)); ruidoP.stop(); ruidoP = null; }

const VOZ = { lobo: [105, 170, [[420, 3, 1.6], [950, 5, .8], [2300, 6, .3]], 31, .5], momia: [70, 82, [[320, 3, 1.5], [760, 6, .9]], 17, 1.2], galvano: [58, 84, [[260, 2.4, 2], [620, 4, 1]], 24, .5], farol: [48, 120, [[230, 2, 2], [540, 6, 1.2], [1500, 9, .5]], 13, .9], vesperia: [250, 420, [[850, 4, 1], [1900, 6, .9], [3300, 8, .5]], 62, .9], umbra: [92, 74, [[400, 9, 1.4], [1150, 12, 1.2], [2500, 14, .6]], 8, .7], tizon: [86, 150, [[520, 5, 1.7], [1240, 7, 1.0], [2700, 9, .45]], 19, 1.0] };
// Compensar la salida del dispositivo solo al mover el brazo. El contacto
// y la guardia siempre los decide la pelea, incluso con mucha latencia.
function margenSalida() {
  const salida = (C?.baseLatency || 0) + (C?.outputLatency || 0);
  return Math.min(.075, Math.max(0, salida - .012));
}

function bajoVoz(t, fin = 0) {
  for (const { gain } of [mezcla, fondoGolpe]) {
    gain.cancelScheduledValues(t);
    if (fin) {
      gain.setTargetAtTime(.62, t, .015);
      gain.setTargetAtTime(1, fin, .12);
    } else gain.setTargetAtTime(1, t, .08);
  }
}

export const S = {
  silenciaLocutor() {
    if (!anuncio) return;
    const t = now(), { bus, fuentes } = anuncio;
    bus.gain.setTargetAtTime(0, t, .008);
    for (const s of fuentes) s.stop(t + .04);
    bajoVoz(t);
    anuncio = null;
  },
  // Un solo anuncio a la vez. El reloj de audio mantiene juntos el nombre
  // y el veredicto incluso cuando el juego pierde algún cuadro.
  locutor(palabras, limite = 0, pausa = .035) {
    if (!C || !vozRing || !on.l) return false;
    const lista = Array.isArray(palabras) ? palabras : [palabras];
    const tomas = lista.map(n => RING['loc.' + n]?.[0]);
    if (tomas.some(x => !x)) return false;
    S.silenciaLocutor();
    const bus = C.createGain(), fuentes = new Set();
    anuncio = { bus, fuentes };
    bus.connect(micro.entrada);
    const dur = tomas.reduce((s, [, d]) => s + d, 0);
    const v = limite ? Math.max(.98, dur / (limite - pausa * (tomas.length - 1))) : .98;
    let t = now();
    const inicio = t;
    for (const [a, d] of tomas) {
      const s = C.createBufferSource(); s.buffer = vozRing.b; s.playbackRate.value = v;
      s.connect(bus); fuentes.add(s);
      s.onended = () => {
        s.disconnect(); fuentes.delete(s);
        if (!fuentes.size) { bus.disconnect(); if (anuncio?.bus === bus) anuncio = null; }
      };
      s.start(t, a + vozRing.corre, d);
      t += d / v + pausa;
    }
    bajoVoz(inicio, t - pausa - .035);
    return true;
  },
  esquiva(id, dir) {
    if (!C) return;
    S.whoosh(dir ? .36 : .22);
    if (dir) S.paso(id);
    graba(roce[id], dir ? .37 : .26, { v: dir ? 1.28 : 1.05, pan: .28 * dir, send: .06, d: .28 });
  },
  // La mano que ataca y la superficie que recibe son capas distintas.
  recibe(id, tipo, k, lado = 0) {
    if (!C || !id) return;
    const cubre = tipo === 'bloqueo', bajo = tipo === 'cuerpo', leve = tipo === 'roce' || tipo === 'jab';
    const v = cubre ? 1.38 : bajo ? .78 : leve ? 1.17 : tipo === 'upper' ? .92 : 1;
    const vol = cubre ? .24 : tipo === 'roce' ? .19 : .41 + .25 * Math.min(k, 1.6);
    if (!graba('recibe-' + id, vol, { v, d: cubre ? .135 : leve ? .23 : bajo ? .32 : .51,
      out: golpes, pan: lado * .14, send: cubre ? .03 : .12 })) {
      graba(roce[id], .65 * vol, { v, out: golpes, d: cubre ? .11 : .23, send: .07 });
    }
  },
  ui() { if (!C) return; const t = now(); osc('triangle', 520, 700, t, .003, .07, .16); noise(t, .001, .03, .08, 'highpass', 3000, 3000); },
  back() { if (!C) return; osc('triangle', 460, 260, now(), .003, .09, .15); },
  whoosh(k = 1) { if (!C) return; noise(now(), .04, .12 + .05 * k, .44 + .24 * k, 'bandpass', 500 + 300 * k, 1900, 1.2); },
  ambiente(id = '') { ambiente = id; sala(); },
  paso(c, k = 1) {
    if (!C || !ring) return;
    const peso = c === 'galvano' ? 1.4 : c === 'umbra' ? .44 : c === 'vesperia' ? .67 : 1;
    graba('paso', .21 * k * peso, { v: TIMBRE[c]?.paso || (c === 'momia' ? .82 : 1.08), send: .06 });
  },
  // La salida de voz es más larga que el roce del aire en los golpes pesados.
  anticipo(c, tipo) {
    const margen = margenSalida();
    if (!TIMBRE[c]) return margen + (tipo === 'upper' ? .15 : .105);
    return margen + (tipo === 'upper' ? .255 : tipo === 'gancho' ? .215 : tipo === 'cuerpo' ? .16 : .135);
  },
  lanza(c, tipo, falta = .11, mano = '') {
    if (!C) return;
    const fuerte = tipo === 'gancho' || tipo === 'upper', actor = TIMBRE[c];
    if (!ring) { S.whoosh(fuerte ? 1 : .56); if (fuerte) graba(c + '.grune', .68, { quien: c, d: .44, pri: 1 }); return; }
    // El acento del aire va antes del contacto, también en los jabs cortos.
    const hasta = Math.max(.045, falta - margenSalida() - .025);
    const aire = fuerte ? .16 : .12, v = aire / hasta;
    const tarda = Math.max(0, hasta - aire);
    const pan = mano === 'L' ? -.15 : mano === 'R' ? .15 : 0;
    graba(fuerte ? 'barrido' : 'aire', (fuerte ? .51 : .36) * (actor ? .53 : 1),
      { v: Math.max(1, Math.min(2.05, v)), tarda, send: .06, pan });
    if (c === 'momia') graba('venda', fuerte ? .42 : .30, { v: fuerte ? .94 : 1.16, send: .06 });
    if (actor) {
      // El aire invertido tarda más en llegar al acento. Acelerarlo en los jabs.
      const vel = c === 'umbra' ? (fuerte ? 1.78 : 2.75) : fuerte ? 1 : 1.3;
      graba(actor.sale, fuerte ? .41 : .255, { v: vel, d: fuerte ? .32 : .18, send: actor.sala, pan });
    }
    const corto = !fuerte && !!COMBATE[c + '.soplo'];
    graba(c + (corto ? '.soplo' : '.esfuerzo'), (fuerte ? .87 : .53) * (actor?.esfuerzo || 1),
      { quien: c, v: actor?.voz || (corto ? .83 : 1.03), d: fuerte ? .49 : .24, send: actor?.sala || .10, pri: 1, pausa: .24 });
  },
  dolor(c, tipo, k = 1) {
    if (!C) return;
    const bajo = tipo === 'cuerpo', corto = tipo === 'jab';
    const muestra = bajo && c === 'momia' ? '.esfuerzo' : '.dolor';
    const actor = TIMBRE[c];
    if (graba(c + muestra, (corto ? .50 : bajo ? .83 : 1) * k * (c === 'vesperia' ? .48 : 1), {
      quien: c, v: (bajo ? .83 : corto ? 1.12 : .97) * (actor?.voz || 1), tarda: bajo ? .035 : .052,
      d: corto ? .25 : bajo ? .43 : .68, send: actor?.sala || .16, pri: 2, pausa: corto ? .44 : .17
    })) return;
    if (!corto && !bajo) S.grunt(c, k);
  },
  respira(c, k = 1) {
    return graba(c + '.aire', .65 * k, { quien: c, v: TIMBRE[c]?.voz || 1, pri: 0, pausa: 1.9, send: .08 });
  },
  derribo(c, publico) {
    if (!C) return;
    // Este control temporal deja intacto el volumen elegido por el jugador.
    const t = now(), g = plano.gain;
    g.cancelScheduledValues(t); g.setTargetAtTime(.32, t, .028); g.setTargetAtTime(1, t + .82, .33);
    S.grito(c); S.crowd(publico, 3, .26);
  },
  punch(k = 1, body = 0, tipo = '', id = '', rival = '', lado = 0) {
    if (!C) return;
    const n = tipo || (body ? 'cuerpo' : k < .65 ? 'roce' : k < 1.05 ? 'jab' : k < 1.3 ? 'gancho' : 'upper');
    if (rival) S.recibe(rival, n, k, lado);
    const op = { v: k > 1.7 ? .90 : 1, send: .045 + .07 * k, out: gravesGolpe };
    // Reservar sitio para el material que acompaña al cuero.
    const vol = n === 'roce' ? .57 : (.82 + .34 * Math.min(1.8, k)) * (ring && TIMBRE[id] ? .74 : 1);
    if ((tipo && graba(n, vol, op)) || graba('golpe.' + n, vol, op)) return;
    // Si los bancos aún no están listos, el golpe sintetizado también va directo.
    const t = now();
    osc('sine', body ? 110 : 165, 38, t, .002, .16 + .10 * k, .45 + .18 * k, gravesGolpe);
    osc('triangle', body ? 260 : 360, 80, t, .001, .07, .28 * k + .08, gravesGolpe);
    noise(t, .001, .05 + .03 * k, .85 + .4 * k, 'bandpass', body ? 620 : 1250, 420, .7, golpes, .10 + .12 * k);
    noise(t, .001, .030 + .012 * k, (body ? .5 : 1) * (.66 + .33 * k), 'bandpass', body ? 1500 : 2700, 1500, .8, golpes, .06);
    noise(t, .001, .016, .26, 'highpass', 4200, 4200, 1, golpes);
    if (k > 1.2) {
      noise(t + .01, .004, .4, .22, 'lowpass', 900, 90, .7, sfx, .4);
      osc('sine', 62, 28, t, .004, .5, .6);
    }
  },
  // segunda capa del impacto: cada monstruo suena a lo que es
  capa(id, k = 1, tipo = 'gancho', mano = '', cubierto = false) {
    if (!C) return;
    const actor = TIMBRE[id === 'tizonF' ? 'tizon' : id], fx = material(id, tipo, mano);
    if (ring && fx) {
      const fuerte = tipo === 'gancho' || tipo === 'upper';
      const v = cubierto ? .82 : tipo === 'jab' ? 1.22 : tipo === 'cuerpo' ? .86 : 1;
      const pan = mano === 'L' ? -.10 : mano === 'R' ? .10 : 0;
      const cola = fx === 'herradura' || fx === 'ala' || fx === 'ola';
      const nivel = fx === 'ala' || fx === 'calabaza' ? 1.16 : fx === 'piston' ? .82 : 1;
      graba(fx, (cubierto ? .30 : .43 + .42 * k) * nivel,
        { v, out: golpes, d: cubierto ? .19 : fuerte || cola ? .62 : .32, send: actor.sala, pan });
      if (!cubierto && fuerte && id === 'galvano') graba('arco', .45, { out: golpes, send: .09 });
      if (!cubierto && tipo === 'gancho' && id === 'umbra') graba('sombra', .52, { out: golpes, send: .26 });
      return;
    }
    if (cubierto) return;
    if (ring && id === 'momia') { graba('venda', .15 * k, { v: .84, send: .05 }); return; }
    const t = now(); k *= ring && id === 'lobo' ? .52 : 1.15;
    if (id === 'lobo') { for (let i = 0; i < 3; i++) noise(t + i * .013, .001, .05 + .03 * k, .34 * k + .1, 'bandpass', 3600 - i * 500, 1500, 1.3); }
    else if (id === 'momia') { noise(t, .001, .035, .6 * k + .2, 'bandpass', 1900, 900, .8); noise(t + .02, .02, .24 + .1 * k, .16 * k + .05, 'bandpass', 700, 2200, .7, sfx, .15); }
    else if (id === 'galvano') { for (const [f, p] of [[318, .16], [742, .11], [1187, .07]]) osc('triangle', f, f * .985, t, .001, .16 + .12 * k, p * k + .02, sfx, .3); for (let i = 0; i < 3; i++) noise(t + R(0, .09), .001, .03, .34 * k, 'bandpass', R(2200, 5000), 1200, 1.6); }
    else if (id === 'farol') { noise(t, .002, .10 + .05 * k, .7 * k + .2, 'lowpass', 1500, 260, .9); for (let i = 0; i < 3; i++) osc('sine', R(300, 700), R(900, 1500), t + R(.01, .12), .004, .06, .07 * k, sfx, .3); }
    else if (id === 'vesperia') { noise(t, .002, .09 + .05 * k, .14 * k + .04, 'highpass', 3400, 7200, .8, sfx, .2); osc('sine', 2650, 2480, t, .001, .18, .045 * k, sfx, .5); }
    else if (id === 'umbra') { osc('sine', 190, 46, t, .004, .26 + .1 * k, .40 * k, gs); noise(t, .05, .16, .14 * k, 'bandpass', 2600, 500, 2.2, sfx, .5); }
    else if (id === 'tizon') { osc('triangle', 300, 120, t, .001, .07, .34 * k, gs); noise(t, .001, .05 + .02 * k, .5 * k + .1, 'bandpass', 980, 420, 1.1); for (let i = 0; i < 4; i++) noise(t + R(.01, .16), .001, .018, .30 * k, 'bandpass', R(1800, 4600), 1300, 2.2, sfx, .15); }
  },
  remate(id) {
    if (!C) return;
    if (graba(id + '.esfuerzo', 1.12 * (TIMBRE[id]?.esfuerzo || 1), { v: (TIMBRE[id]?.voz || 1) * .88, quien: id, pri: 2, send: .22 })) {
      graba(TIMBRE[id]?.sale || (id === 'momia' ? 'venda' : 'barrido'), .58, { v: .92, send: .14 }); return;
    }
    const t = now(), b = { lobo: 57, momia: 50, galvano: 45, farol: 47, vesperia: 62, umbra: 49, tizon: 52 }[id] || 52; [0, 7, 12, 15].forEach((n, i) => { osc('sawtooth', mtof(b + n), mtof(b + n), t + i * .012, .004, .42, .085, sfx, .45, i % 2 ? 6 : -6); }); osc('sine', 62, 34, t, .004, .5, .5, gs); noise(t, .10, .14, .24, 'bandpass', 700, 4200, 1.1, sfx, .3); },
  block(id, mano, tipo = 'jab', rival = '') {
    if (rival) S.recibe(rival, 'bloqueo', .5, mano === 'L' ? -1 : mano === 'R' ? 1 : 0);
    if (id) S.capa(id, .5, tipo, mano, true);
    if (!C || graba('bloqueo', .95, { out: golpes, send: .06 }) || graba('golpe.bloqueo', 1, { out: gravesGolpe })) return;
    const t = now();
    osc('sine', 130, 66, t, .002, .10, .5, gravesGolpe);
    noise(t, .001, .06, .9, 'bandpass', 760, 320, .7, golpes);
    noise(t, .001, .02, .4, 'bandpass', 2100, 1500, 1, golpes);
  },
  parry(id, mano, tipo, rival) { if (!C) return; const t = now(); S.block(id, mano, tipo, rival); for (const [f, p] of [[1240, .12], [1870, .08], [2810, .06]]) osc('sine', f, f * .995, t, .001, .4, p, sfx, .5); },
  tell(v = 0, c = '') {
    if (!C) return;
    if (TIMBRE[c] && graba(TIMBRE[c].aviso, .52, { v: v ? .78 : 1.2, d: .26, send: .18 })) return;
    // La venda se tensa antes del ataque. La variante grave conserva la pista de agacharse.
    if (c === 'momia' && graba('latigo', .64, { v: v ? .72 : 1.12, send: .24 })) return;
    const t = now(), f = v ? 1580 : 2100; osc('sine', f, f, t, .002, .18, .19, sfx, .25); osc('sine', f * 1.5, f * 1.5, t + .035, .002, .16, .13, sfx, .25); },
  perfect() { if (!C) return; const t = now(); [880, 1174, 1760].forEach((f, i) => osc('triangle', f, f, t + i * .035, .002, .24, .17, sfx, .4)); noise(t, .02, .35, .22, 'bandpass', 3800, 700, 2, sfx, .3); },
  counter() { if (!C) return; const t = now(); [392, 587, 784, 1174].forEach((f, i) => osc('sawtooth', f, f, t + i * .028, .003, .24, .11, sfx, .35)); },
  // campana de torre: una por cada campanada ganada; k mas grande suena mas honda
  campanada(k = 1) {
    if (!C || enCine) return;
    if (!medallas) {
      medallas = C.createGain(); medallas.connect(sfx);
      const eco = C.createGain(); eco.gain.value = .5;
      medallas.connect(eco); eco.connect(rev);
    }
    const t = now(), b = 233 / k;
    // Las medallas aparecen al mismo tiempo que la voz de Vukán.
    const volumen = finalLobo?.fin > t ? .085 : 1;
    for (const [f, p, d] of [[b, .34, 3.2], [b * 2.0, .24, 2.4], [b * 2.4, .17, 1.9], [b * 3.0, .12, 1.5], [b * 4.02, .10, 1.1], [b * 5.4, .06, .7], [b * .5, .22, 3.4]]) {
      osc('sine', f, f * .999, t, .002, d, p * volumen, medallas);
    }
    noise(t, .001, .05, .45 * volumen, 'bandpass', 2400, 1200, 1.2, medallas);
  },
  listo() { if (!C) return; const t = now(); [784, 1047, 1319].forEach((f, i) => osc('triangle', f, f, t + i * .07, .002, .34, .15, sfx, .4)); osc('sine', 392, 391, t, .002, .9, .16, sfx, .5); },
  bell(n = 1) { if (!C) return; const nivel = n > 1 && vozRing && on.l ? .52 : 1; if (efe) { for (let i = 0; i < n; i++) graba('campana', nivel, { send: .3, tarda: i * .34 }); return; } for (let i = 0; i < n; i++) { const t = now() + i * .34; for (const [f, p, d] of [[812, .30, 1.6], [1340, .17, 1.1], [1985, .13, .8], [2790, .09, .5], [406, .10, 1.9]]) osc('sine', f, f * .998, t, .001, d, p * nivel, sfx, .35); noise(t, .001, .03, .3 * nivel, 'highpass', 2600, 2600); } },
  crowd(k = 1, d = 1.6, tarda = 0) { if (!C || !crowdG) return; const t = now() + tarda; crowdG.gain.cancelScheduledValues(t); crowdG.gain.setTargetAtTime(.24 * k, t, .09); crowdG.gain.setTargetAtTime(crowdG.base || .012, t + d * .4, d * .35); if (efe) return; for (let i = 0; i < 4 * k; i++) { const tt = t + R(0, .4), f = R(240, 520); const o = osc('sawtooth', f, f * R(.8, 1.35), tt, .12, R(.4, .9), .022 * k, rev); } },
  murmur(v) { if (crowdG) { crowdG.base = v; crowdG.gain.setTargetAtTime(v, now(), .6); } },
  growl(c = 'lobo', k = 1, d = .8, pri = 2, victoria = false) {
    if (!C) return;
    const fondo = victoria && anuncio, nivel = fondo ? .43 : 1;
    const corte = fondo ? .69 : pri === 1 ? d : 0;
    if (graba(c + (k > 1.15 || d > 1.05 ? '.ruge' : '.grune'), (.55 + .45 * k) * nivel,
      { send: .3, quien: c, pri, d: corte })) return;
    const v = VOZ[c] || VOZ.lobo;
    throat(now(), corte || d, v[0], v[1] * (1 + .15 * k), v[2], .62 * k * nivel, v[3], v[4]);
  },
  grunt(c = 'lobo', k = 1) { if (!C || graba(c + (k > 1.1 ? '.grune' : '.queja'), .4 + .6 * k, { send: .2, quien: c, d: k > 1.1 ? .9 : 0 })) return; const v = VOZ[c] || VOZ.lobo; throat(now(), .24, v[1] * 1.05, v[0], v[2], .95 * k, v[3], v[4]); },
  // grito largo de quien cae noqueado
  grito(c = 'lobo') {
    if (!C) return;
    const op = { v: (TIMBRE[c]?.voz || 1) * .88, send: .32, quien: c, tarda: .08, pri: 3 };
    if (!graba(c + '.nocaut', c === 'vesperia' ? .70 : 1.12, op)) graba(c + '.ruge', 1, op);
  },
  victoriaLobo(desde = 0) {
    if (!C || !on.s) return;
    S.cortaAullido();
    const t = now();
    cortaVoz('lobo', t);
    // La entrada de la música queda por detrás del aullido. No se cambian
    // los niveles elegidos por el jugador ni el canal del locutor.
    plano.gain.cancelScheduledValues(t);
    plano.gain.setTargetAtTime(.24, t, .19);
    plano.gain.setTargetAtTime(1, t + Math.max(0, 6.27 - desde), .52);
    const voz = { quien: 'lobo', pri: 4 };
    if (!graba(AULLIDO, 1.23, { ...voz, send: .23, desde }) &&
        !graba('lobo.aulla', 1.25, { ...voz, v: .65, tarda: 1.08, send: .4 })) aullidoSintetico(t + 1.08, true);
    finalLobo = habla.lobo;
  },
  cortaAullido() {
    if (!finalLobo) return;
    const t = now();
    if (habla.lobo === finalLobo) cortaVoz('lobo', t);
    plano.gain.cancelScheduledValues(t);
    plano.gain.setTargetAtTime(1, t, .08);
    finalLobo = null;
  },
  howl(dur = 0) {
    if (!C || graba('lobo.aulla', dur ? .78 : 1, { d: dur, send: .55, quien: 'lobo', pri: 3 })) return;
    aullidoSintetico(now());
  },
  zap(d = .3, p = .3) {
    if (!C) return;
    if (ring) {
      const n = Math.ceil(d / .25);
      for (let i = 0; i < n; i++) graba('arco', p * 2, { v: .85 + .13 * (i % 2), tarda: i * d / n, d: d / n + .03, send: .16 });
      return;
    }
    const t = now(); for (let i = 0; i < 7; i++) noise(t + R(0, d), .001, R(.02, .06), p * 2, 'bandpass', R(1800, 5200), 900, 1.6, sfx, .2); osc('square', 100, 96, t, .004, d, p * .34); osc('sawtooth', 201, 190, t, .004, d, p * .3); },
  thunder() { if (!C) return; const t = now(); noise(t, .004, .12, .8, 'highpass', 1800, 500, .7, sfx, .6); noise(t + .03, .02, 1.9, .75, 'lowpass', 420, 55, .7, sfx, .8); osc('sine', 70, 26, t, .01, 1.0, .7); },
  sand(d = 2) { if (!C) return; const t = now(); noise(t, d * .3, d * .7, .30, 'bandpass', 500, 1700, .9, sfx, .3); noise(t, d * .4, d * .6, .14, 'highpass', 3200, 5000, .7); },
  whip(c = '') { if (!C || (c === 'momia' && graba('latigo', .42, { v: 1.25, send: .11 }))) return; const t = now(); noise(t, .10, .06, .22, 'bandpass', 500, 4200, 1.8); noise(t + .15, .001, .05, .75, 'highpass', 2200, 1200, .8, sfx, .4); },
  bats(d = .8) {
    if (!C) return;
    if (ring) {
      graba('ala', .62, { pan: -.29, v: 1.14, d, send: .19 });
      graba('ala', .51, { pan: .29, v: .88, tarda: d * .32, d: d * .68, send: .23 });
      return;
    }
    const t = now(); for (let i = 0; i < 16; i++) { const q = t + R(0, d), f = R(2600, 5200); osc('sine', f, f * R(.6, 1.4), q, .003, R(.02, .05), .06, sfx, .3); noise(q, .004, .04, .24, 'bandpass', 700, 500, 1.2); } },
  water(d = 1) {
    if (!C || graba(d < .8 ? 'aleta' : 'ola', .76, { v: Math.max(.76, Math.min(1.24, 1 / d)), d, send: .17 })) return;
    const t = now(); noise(t, .06, d, .5, 'lowpass', 1500, 180, .8, sfx, .4); for (let i = 0; i < 14; i++) { const f = R(260, 900); osc('sine', f, f * 2.1, t + R(0, d), .004, .07, .07, sfx, .3); } },
  dark() { if (!C) return; const t = now(); osc('sine', 220, 40, t, .02, 1.3, .45, sfx, .5); noise(t, .4, .9, .12, 'lowpass', 600, 80, 1, sfx, .5); },
  mask() { if (!C || graba('mascara', .69, { v: .89, send: .32 })) return; const t = now();[1046, 1318, 1568].forEach((f, i) => osc('sine', f, f * .99, t + i * .05, .002, .30, .08, sfx, .6)); noise(t, .001, .04, .2, 'highpass', 3000, 3000); },
  heart() { if (!C) return; const t = now(); osc('sine', 70, 40, t, .006, .14, .6, gs); osc('sine', 60, 36, t + .17, .006, .16, .45, gs); },
  count(n) { if (!C) return; S.locutor('c' + n); const t = now(); osc('sine', 96, 48, t, .003, .3, .6, gs); noise(t, .002, .08, .5, 'lowpass', 700, 200, .8, sfx, .3); osc('triangle', 392 + n * 18, 392 + n * 18, t, .004, .24, .20, sfx, .4); },
  aleteo(id) {
    graba(id === 'farol' ? 'aleta' : 'ala', .75, { v: .89, send: .15 });
  },
  // Si se pide la repetición durante el aullido, al volver la voz
  // continúa en la misma sílaba que la animación de victoria.
  entraCine(arena) {
    if (!C) return;
    enCine = true;
    const t = now(), v = finalLobo;
    const desde = aullido && v?.fin > t && v.s?.buffer === aullido.b ? Math.max(0, t - v.ini) : null;
    // Puede quedar sonando una medalla o estar pendiente la siguiente.
    medallas?.gain.setTargetAtTime(0, t, .024);
    medallas = null;
    S.cortaAullido(); S.silenciaLocutor(); S.ambiente(arena);
    plano.gain.cancelScheduledValues(t);
    plano.gain.setTargetAtTime(.37, t, .14);
    S.whoosh(.65);
    return desde;
  },
  saleCine(desde) {
    enCine = false;
    if (!C) return;
    const t = now();
    S.ambiente();
    crowdG.gain.cancelScheduledValues(t);
    crowdG.gain.setTargetAtTime(crowdG.base || .012, t, .12);
    plano.gain.setTargetAtTime(1, t, .24);
    if (desde != null) S.victoriaLobo(desde);
  },
  aireCine(id, tipo, lado) {
    if (!C || !on.s) return;
    const corto = tipo === 'jab' || tipo === 'cuerpo';
    const op = { v: corto ? .65 : .59, d: .37, send: .16, pan: lado * .18 };
    const aire = corto ? 'aire' : 'barrido';
    if (!graba(aire, .54, op)) S.whoosh(1.1);
    if (roce[id] && roce[id] !== aire) graba(roce[id], .29, { ...op, v: .72 });
  },
  // Cuero ralentizado, material del defensor y un grave corto en el mismo
  // instante de audio. La reacción de las gradas entra un poco después.
  impactoCine(id, tipo, lado, poder) {
    if (!C || !on.s) return;
    const t = now(), grave = tipo === 'cuerpo' || poder;
    const op = { v: grave ? .69 : .76, send: .23, out: gravesGolpe };
    S.recibe(id, tipo, 1.5, lado);
    if (poder) S.capa(poder, .65, tipo);
    if (!graba(tipo, 1.03, op) && !graba('golpe.' + tipo, 1.03, op))
      noise(t, .001, .16, 1.1, 'bandpass', 1100, 180, .74, golpes, .2);
    osc('sine', grave ? 94 : 122, 32, t, .002, .44, .76, gravesGolpe);
    noise(t, .005, .51, .32, 'lowpass', 530, 95, .7, sfx, .32);
    S.crowd(1.65, 2.8, .11);
  },
  fall(id, peso = 1) {
    if (id) S.recibe(id, 'cuerpo', peso);
    if (!C || graba('lona', 1.20 * Math.sqrt(peso), { v: 1 / Math.sqrt(peso), send: .20, out: gs }) || graba('caida', 1, { send: .3, out: gs })) return; const t = now(); osc('sine', 88, 26, t, .003, .6, .8, gs); noise(t, .002, .26, .9, 'lowpass', 900, 90, .8, sfx, .4); noise(t, .001, .05, .6, 'bandpass', 1300, 600, .7, sfx, .2); },
  special(id) {
    if (!C) return;
    if (TIMBRE[id] && graba(TIMBRE[id].sale, .57, { v: .79, send: .24 })) return;
    const t = now(); noise(t, .35, .2, .35, 'bandpass', 200, 3600, 1.1, sfx, .4); osc('sawtooth', 110, 440, t, .4, .25, .16, sfx, .4); osc('sine', 44, 98, t, .3, .5, .42, gs); },
  // furia del rival
  tension(d = 1) { if (!C) return; const t = now(); noise(t, d * .92, .08, .34, 'bandpass', 160, 2600, 1.4, sfx, .3); osc('sawtooth', 38, 92, t, d * .9, .1, .30, gs); osc('sine', 60, 190, t, d * .9, .1, .20, sfx, .4); for (let i = 0; i < 4; i++) osc('sine', 70, 42, t + d * (.1 + i * .24), .006, .13, .5, gs); },
  estallido() { if (!C) return; const t = now(); osc('sine', 120, 24, t, .003, 1.1, 1.0, gs); noise(t, .002, .30, 1.1, 'lowpass', 2200, 120, .7, sfx, .5); noise(t, .001, .05, .9, 'highpass', 2600, 1800, .8, sfx, .3); noise(t + .05, .10, 1.5, .24, 'bandpass', 900, 160, .8, sfx, .8); for (const n of [0, 6, 12, 13]) osc('sawtooth', mtof(33 + n), mtof(33 + n) * .97, t, .01, 1.1, .11, sfx, .5, n); },
  apaga() { if (!C) return; const t = now(); noise(t, .004, .34, .32, 'highpass', 4600, 1300, .8, sfx, .3); osc('triangle', 880, 330, t, .002, .20, .14, sfx, .4); osc('sine', 150, 60, t, .003, .16, .4, gs); },
  rompeFuria() { if (!C) return; const t = now(); osc('sine', 140, 26, t, .003, .8, .9, gs); noise(t, .001, .9, .5, 'highpass', 6200, 900, .8, sfx, .6); [1318, 1760, 2093, 2637, 3136].forEach((f, i) => osc('triangle', f, f * .98, t + i * .03, .002, .5, .10, sfx, .6)); [57, 64, 69, 73].forEach(m => osc('sawtooth', mtof(m), mtof(m), t + .06, .01, .9, .08, sfx, .5)); },
  piedra() { if (!C) return; const t = now(); noise(t, .06, .42, 1.5, 'lowpass', 620, 170, 1.2, sfx, .2); for (let i = 0; i < 7; i++) noise(t + R(0, .4), .002, .05, 1.0, 'bandpass', R(500, 1500), 320, 2); },
  despierta() { if (!C) return; const t = now(); [659, 988, 1318].forEach((f, i) => osc('sine', f, f, t + i * .02, .002, .30, .14, sfx, .5)); noise(t, .001, .06, .5, 'bandpass', 1900, 700, 1.2); },
  enjambre() { if (!C) return; const t = now(); for (let i = 0; i < 22; i++) noise(t + R(0, .4), .001, R(.01, .03), .95, 'bandpass', R(2200, 5400), 1900, 3, sfx, .1); noise(t, .08, .40, 1.2, 'bandpass', 900, 2600, 1.1); },
  carga(q = 0) { if (!C) return; const t = now(), f = 180 + 760 * q * q; osc('square', f, f * 1.12, t, .004, .16, .06 + .07 * q, sfx, .2); osc('sawtooth', f * .5, f * .56, t, .004, .18, .08 + .06 * q); for (let i = 0; i < 3; i++) noise(t + R(0, .12), .001, .03, .3 + .5 * q, 'bandpass', R(2200, 5600), 1400, 1.6); },
  trueno2() { if (!C) return; const t = now(); noise(t + .15, .10, 1.5, .9, 'lowpass', 420, 80, .7, sfx, .9); },
  brillo(d = 1) { if (!C) return; const t = now(); for (const [f, p] of [[620, .10], [932, .07], [1244, .05]]) osc('sine', f, f * 2.4, t, d * .9, .06, p, sfx, .5); },
  flash() { if (!C) return; const t = now(); noise(t, .001, .5, .46, 'highpass', 3400, 700, .7, sfx, .6); osc('sine', 2600, 2540, t, .002, 1.2, .07, sfx, .4); },
  mordida() { if (!C) return; const t = now(); noise(t, .001, .035, 1.3, 'bandpass', 2300, 1500, 1.1, sfx, .15); osc('triangle', 520, 130, t, .001, .06, .6, gs); osc('sine', 120, 48, t, .002, .14, .6, gs); },
  fuego(d = 1.5) { if (!C) return; const t = now(); noise(t, d * .25, d * .75, 1.1, 'lowpass', 800, 260, .7, sfx, .3); for (let i = 0; i < 16; i++) noise(t + R(0, d), .001, .02, .9, 'bandpass', R(1500, 4200), 1200, 2, sfx, .15); },
  nota(i = 0) { if (!C) return; const t = now(), f = [587, 740, 880][i % 3]; osc('triangle', f, f, t, .003, .36, .22, sfx, .5); osc('sine', f * 2, f * 2, t, .002, .26, .10, sfx, .5); noise(t, .001, .02, .2, 'highpass', 4200, 4200); },
  suelo() { if (!C) return; const t = now(); osc('sine', 92, 34, t, .003, .26, .8, gs); noise(t, .001, .12, .7, 'lowpass', 900, 140, .8, sfx, .2); },
  // ---- Tizón: aros, calabaza y caballo
  prende(i = 0) { if (!C) return; const t = now(); noise(t, .02, .26, .44, 'bandpass', 500 + i * 60, 2400, 1.0, sfx, .25); osc('triangle', 262 * 2 ** (i / 12 * 1.4), 262 * 2 ** (i / 12 * 1.4), t, .003, .30, .07, sfx, .5); },
  aro(i = 0) { if (!C) return; const t = now(), f = 640 * 2 ** (i * 2 / 12); for (const [m, p, d] of [[1, .13, .5], [2.76, .08, .32], [5.4, .04, .18]]) osc('sine', f * m, f * m * .996, t, .001, d, p, sfx, .45); noise(t, .002, .10, .5, 'bandpass', 2600, 800, 1.1, sfx, .2); },
  // se apaga un anillo: siseo y fierro que pierde el fuego
  anillo(q = 0) { if (!C) return; const t = now(), f = 392 * 2 ** (q / 12); noise(t, .003, .50, .60, 'highpass', 5200, 1500, .8, sfx, .35); for (const [m, p, d] of [[1, .20, 1.1], [2.41, .12, .8], [3.9, .07, .5], [5.8, .04, .3]]) osc('sine', f * m, f * m * .985, t, .001, d, p, sfx, .5); osc('sine', 170, 52, t, .002, .20, .5, gs); },
  fierro(k = 1) { if (!C) return; const t = now(), f = R(880, 1060); for (const [m, p, d] of [[1, .13, .34], [2.32, .10, .26], [4.1, .06, .16]]) osc('sine', f * m, f * m * .99, t, .001, d, p * k, sfx, .4); noise(t, .001, .02, .4 * k, 'highpass', 3200, 2600); },
  rueda(d = .5) { if (!C) return; const t = now(); for (let i = 0; i < 9; i++) { const q = t + d * i / 9; osc('sine', 104 - i * 2, 62, q, .004, .07, .34, gs); noise(q, .002, .05, .34, 'lowpass', 620, 240, .9); } },
  bolos() { if (!C) return; const t = now(); for (let i = 0; i < 5; i++) { osc('triangle', R(420, 760), 240, t + i * .022, .001, .09, .16, sfx, .3); noise(t + i * .022, .001, .04, .5, 'bandpass', R(1100, 2100), 700, 1.4); } osc('sine', 120, 42, t, .002, .2, .6, gs); },
  herrar() { if (!C) return; const t = now(); for (const [f, p, d] of [[980, .14, .5], [2230, .10, .4], [3610, .06, .25]]) osc('sine', f, f * .992, t, .001, d, p, sfx, .45); noise(t + .02, .02, .50, .28, 'highpass', 4600, 2200, .8, sfx, .3); },
  // carcajada hueca de calabaza
  risaC(n = 5, k = 1) { if (!C || graba('tizon.rie', .5 + .5 * k, { send: .35, d: .5 + n * .28, quien: 'tizon' })) return; const t = now(); for (let i = 0; i < n; i++) { const q = t + i * .115; throat(q, .10, 210 - i * 9, 270 - i * 8, [[430, 6, 1.9], [900, 7, 1.0], [2100, 9, .35]], .68 * k * (1 - i * .08), 34, .5); } },
  relincho(k = 1) {
    if (!C || graba('caballo.relincha', k, { send: .4, quien: 'caballo' })) return; const t = now(), d = 1.55; for (const [m, p, ty] of [[1, .26, 'sawtooth'], [2, .10, 'triangle'], [.5, .10, 'sawtooth']]) { const o = C.createOscillator(), g = C.createGain(), l = C.createOscillator(), lg = C.createGain(), b = C.createBiquadFilter(); o.type = ty; o.frequency.setValueAtTime(420 * m, t); o.frequency.exponentialRampToValueAtTime(1180 * m, t + .20); o.frequency.exponentialRampToValueAtTime(920 * m, t + .60); o.frequency.exponentialRampToValueAtTime(360 * m, t + d); l.type = 'triangle'; l.frequency.setValueAtTime(11, t); l.frequency.linearRampToValueAtTime(15, t + d); lg.gain.setValueAtTime(30 * m, t); lg.gain.linearRampToValueAtTime(120 * m, t + d * .8); l.connect(lg); lg.connect(o.frequency); b.type = 'bandpass'; b.frequency.setValueAtTime(1500, t); b.frequency.linearRampToValueAtTime(2300, t + .3); b.frequency.linearRampToValueAtTime(1100, t + d); b.Q.value = .9; env(g, t, .05, d - .1, p * 1.7 * k); o.connect(b); b.connect(g); g.connect(sfx); const s = C.createGain(); s.gain.value = .7; g.connect(s); s.connect(rev); o.start(t); l.start(t); o.stop(t + d + .1); l.stop(t + d + .1); }
    noise(t, .05, d * .8, .16 * k, 'bandpass', 2600, 1100, 1.6, sfx, .5); noise(t + d * .85, .03, .30, .30 * k, 'lowpass', 900, 260, 1.2, sfx, .4);
  },
  casco(k = 1) { if (!C) return; const t = now(); osc('sine', R(118, 146), 46, t, .002, .10, .6 * k, gs); osc('triangle', R(420, 520), 230, t, .001, .05, .42 * k); noise(t, .001, .035, .9 * k, 'bandpass', R(900, 1500), 500, 1.2, sfx, .15); },
  galope(d = 1, k = 1) { if (!C) return; for (let q = 0; q < d; q += .30) for (const o of [0, .075, .15]) setTimeout(() => S.casco(k * (.6 + .5 * Math.min(1, q / d + .3))), (q + o) * 1000); },
  llamarada(d = .9) { if (!C) return; const t = now(); noise(t, .06, d, 1.3, 'lowpass', 2400, 320, .7, sfx, .4); noise(t, .04, d * .8, .5, 'bandpass', 900, 380, .8, sfx, .3); osc('sawtooth', 74, 46, t, .05, d, .22, gs); for (let i = 0; i < 12; i++) noise(t + R(0, d), .001, .02, .7, 'bandpass', R(1500, 4000), 1200, 2); },
  tired() { if (!C) return; const t = now(); noise(t, .10, .22, .10, 'bandpass', 900, 600, 1); noise(t + .36, .10, .22, .08, 'bandpass', 700, 480, 1); },
  unlock() { if (!C) return; const t = now(); [[57, 0], [64, .14], [69, .28], [73, .42], [76, .56], [81, .84]].forEach(([m, d]) => { osc('sawtooth', mtof(m), mtof(m), t + d, .01, .55, .07, sfx, .5); osc('triangle', mtof(m - 12), mtof(m - 12), t + d, .01, .6, .12, sfx, .4); }); osc('sine', 60, 30, t + .84, .004, .8, .7); noise(t + .84, .01, 1.4, .14, 'highpass', 5000, 3000, .7, sfx, .5); },
  win() { if (!C || remate('victoria')) return; const t = now(); [[50, 57, 62], [53, 60, 65], [55, 62, 67], [57, 64, 69, 73]].forEach((c, i) => c.forEach(m => { osc('sawtooth', mtof(m), mtof(m), t + i * .24, .01, i === 3 ? 1.6 : .28, .115, sfx, .5); osc('triangle', mtof(m + 12), mtof(m + 12), t + i * .24, .01, i === 3 ? 1.4 : .25, .09, sfx, .5); })); },
  lose() { if (!C || remate('derrota')) return; const t = now(); [[57, 60, 64], [55, 58, 62], [53, 56, 60], [45, 52, 57, 60]].forEach((c, i) => c.forEach(m => osc('triangle', mtof(m), mtof(m), t + i * .42, .03, i === 3 ? 2 : .5, .12, sfx, .6))); }
};
// ---------------------------------------------------------------- musica
// escalas y motivos propios; grados de la escala, null = silencio
const ESC = { eolia: [0, 2, 3, 5, 7, 8, 10], frigd: [0, 1, 4, 5, 7, 8, 10], arm: [0, 2, 3, 5, 7, 8, 11], dor: [0, 2, 3, 5, 7, 9, 10], loc: [0, 1, 3, 5, 6, 8, 10] }, _ = null;
const TR = {
  menu: { bpm: 74, root: 38, sc: 'arm', bass: [0, _, _, _, _, _, _, _, 0, _, _, _, 4, _, _, _, 5, _, _, _, _, _, _, _, 4, _, _, _, 4, _, 6, _], pad: [[0, 2, 4], [0, 2, 5], [5, 7, 9], [4, 6, 8]], lead: [7, _, _, 9, _, _, 8, _, 7, _, _, _, 4, _, _, _, 5, _, _, 7, _, _, 9, _, 8, _, _, _, 6, _, _, _], lv: 'caja', k: 'x.......x.......', s: '................', h: '................' },
  lobo: { bpm: 126, root: 40, sc: 'eolia', bass: [0, _, 0, 0, _, 0, _, 0, 0, _, 0, _, 2, _, 1, _, 5, _, 5, 5, _, 5, _, 5, 6, _, 6, _, 4, _, 6, _], pad: [[0, 2, 4], [5, 7, 9]], lead: [7, _, _, 7, 9, _, 8, _, 7, _, 4, _, _, _, _, _, 5, _, _, 5, 7, _, 9, _, 8, _, 6, _, _, _, 8, _], lv: 'cuerda', k: 'x..x..x.x..x..x.', s: '....x.......x..x', h: 'x.xxx.xxx.xxx.xx' },
  momia: { bpm: 104, root: 38, sc: 'frigd', bass: [0, _, _, 0, _, _, 0, _, 1, _, _, 1, _, _, 0, _, 0, _, _, 0, _, _, 0, _, 3, _, 2, _, 1, _, _, _], pad: [[0, 2, 4], [1, 3, 5]], lead: [7, 8, 9, _, 8, 7, _, _, 8, _, 7, 6, 7, _, _, _, 4, _, 5, 7, _, 8, 7, _, 5, 4, 5, _, 4, _, _, _], lv: 'laud', k: 'x.....x.x.......', s: '....x......x.x..', h: '..x.x.x...x.x.xx' },
  galvano: { bpm: 112, root: 36, sc: 'dor', bass: [0, _, 0, _, _, 0, 0, _, 0, _, 0, _, 3, _, 2, _, 0, _, 0, _, _, 0, 0, _, 5, _, 5, _, 6, _, 4, _], pad: [[0, 2, 4], [3, 5, 7]], lead: [_, _, 7, _, _, _, 7, 8, _, _, 9, _, _, _, 8, _, _, _, 7, _, _, _, 5, 4, _, _, 5, _, 7, _, _, _], lv: 'metal', k: 'x...x...x...x.x.', s: '..x...x...x...x.', h: 'x...x.x.x...x.xx' },
  farol: { bpm: 92, root: 35, sc: 'loc', bass: [0, _, _, _, _, 0, _, _, 0, _, _, _, 1, _, _, _, 4, _, _, _, _, 4, _, _, 3, _, _, _, 1, _, _, _], pad: [[0, 2, 4], [3, 5, 7], [1, 3, 5], [4, 6, 8]], lead: [9, _, _, _, 7, _, _, _, _, _, 8, _, _, _, _, _, 11, _, _, _, 9, _, _, 8, _, _, 7, _, _, _, _, _], lv: 'gota', k: 'x.....x...x.....', s: '........x.......', h: '..x...x...x...x.' },
  vesperia: { bpm: 138, root: 38, sc: 'arm', bass: [0, _, 4, _, 7, _, 4, _, 0, _, 4, _, 2, _, 1, _, 5, _, 2, _, 5, _, 4, _, 4, _, 6, _, 8, _, 6, _], pad: [[0, 2, 4], [5, 7, 9], [3, 5, 7], [4, 6, 8]], lead: [7, 9, 11, 9, 7, 8, 9, _, 12, 11, 9, 8, 9, _, 7, _, 5, 7, 9, 7, 12, 11, 9, _, 8, 6, 8, 10, 11, _, _, _], lv: 'clave', k: 'x.......x.....x.', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
  umbra: { bpm: 144, root: 37, sc: 'arm', bass: [0, _, _, 4, _, _, 0, _, _, 4, _, _, 5, _, _, 2, _, _, 4, _, _, 6, _, _], pad: [[0, 2, 4], [0, 2, 4], [5, 7, 9], [4, 6, 8]], lead: [7, _, 9, 11, _, 9, 12, _, 11, 9, _, 7, 5, _, 7, 9, _, 12, 11, _, 10, 8, _, 6], lv: 'organo', k: 'x.....x.....', s: '...x.....x.x', h: '..x..x..x..x', len: 12 },
  tizon: { bpm: 150, root: 40, sc: 'arm', bass: [0, _, 0, 0, 0, _, 0, 0, 0, _, 0, 0, 4, _, 4, 4, 5, _, 5, 5, 5, _, 5, 5, 4, _, 4, 4, 6, _, 6, 6], pad: [[0, 2, 4], [5, 7, 9], [3, 5, 7], [4, 6, 8]], lead: [7, _, _, _, 9, _, 8, 7, 6, _, _, _, 7, _, _, _, 11, _, _, 9, 10, _, 9, 8, 7, _, _, _, 4, _, 6, _], lv: 'cuerda', k: 'x.xxx.xxx.xxx.xx', s: '....x.......x...', h: 'x...x...x...x.x.' }
};
function deg(tr, d) { const s = ESC[tr.sc], n = s.length, o = Math.floor(d / n); return tr.root + s[((d % n) + n) % n] + 12 * o; }
function voice(kind, m, t, d, p) {
  const f = mtof(m), S2 = (ty, k, g, a, dd, det = 0, send = .3) => osc(ty, f * k, f * k, t, a, dd, p * g, mus, send, det);
  if (kind === 'cuerda') { for (const e of [-9, 8]) lpo('sawtooth', f, t, .03, d * 1.6, p * .55, 1900, mus, .35, e); }
  else if (kind === 'laud') { lpo('sawtooth', f, t, .002, .34, p * 1.1, 2600, mus, .3, 0, 500); lpo('triangle', f * 2, t, .002, .16, p * .5, 5200, mus, .2, 4); }
  else if (kind === 'clave') { lpo('square', f, t, .001, .30, p * .55, 4200, mus, .3, 0, 900); lpo('sawtooth', f * 2, t, .001, .16, p * .35, 6000, mus, .2, 5); }
  else if (kind === 'caja') { S2('sine', 2, 1, .002, 1.1, 0, .6); S2('sine', 5.4, .25, .001, .3, 0, .5); }
  else if (kind === 'metal') { S2('square', 1, .28, .002, .14); S2('sine', 2.76, .5, .001, .5, 0, .5); S2('sine', 5.4, .22, .001, .3); }
  else if (kind === 'gota') { osc('sine', f * 2.1, f * 2, t, .01, .9, p * .9, mus, .8); S2('sine', 3, .2, .02, .5, 0, .6); }
  else if (kind === 'organo') { for (const [k, g] of [[1, .6], [2, .45], [3, .25], [4, .22], [6, .10]]) S2('sine', k, g, .012, d * 1.1, R(-3, 3), .35); }
}
function lpo(type, f, t, a, d, p, cut, out, send, det = 0, cut2 = 0) { const o = C.createOscillator(), g = C.createGain(), l = C.createBiquadFilter(); o.type = type; o.frequency.value = f; o.detune.value = det; l.type = 'lowpass'; l.frequency.setValueAtTime(cut, t); if (cut2) l.frequency.exponentialRampToValueAtTime(cut2, t + a + d); l.Q.value = .8; env(g, t, a, d, p); o.connect(l); l.connect(g); g.connect(out); if (send) { const s = C.createGain(); s.gain.value = send; g.connect(s); s.connect(reverbera(out)); } o.start(t); o.stop(t + a + d + .05); }
function tick() {
  if (!C || !track || !TR[SINT(track)] || C.state !== 'running') return; if (son || C.currentTime < espera) { nextT = C.currentTime + .05; step = 0; return; } const tr = TR[SINT(track)], sd = 60 / tr.bpm / 4 / (fur > 0 ? 1.12 : 1); if (fur < 0) { nextT = C.currentTime + .05; step = 0; return; } if (nextT < C.currentTime - .3) nextT = C.currentTime + .05;
  while (nextT < C.currentTime + .16) { play(tr, step, nextT, sd); nextT += sd; step++; }
}
function play(tr, s, t, sd) {
  const bar = tr.len || 16, i = s % bar, b = tr.bass[s % tr.bass.length], cyc = Math.floor(s / (bar * 4)), full = inten > .25 || cyc % 4 >= 1;
  if (b !== null) { const fb = mtof(deg(tr, b)); lpo('sawtooth', fb, t, .004, sd * 1.7, .17, 520 + 600 * inten, gm, 0, 0, 200); osc('sine', fb, fb, t, .004, sd * 1.8, .19, gm); lpo('sawtooth', fb * 2, t, .004, sd * 1.5, .13 + .06 * inten, 1100 + 700 * inten, mus, .06, 6, 380); }
  if (s % bar === 0) { const c = tr.pad[Math.floor(s / bar) % tr.pad.length]; for (const d of c) for (const e of [-7, 7]) lpo('sawtooth', mtof(deg(tr, d) + 12), t, .35, sd * bar * .95, .058, 1000 + 700 * inten, mus, .5, e); }
  const l = tr.lead[s % tr.lead.length]; if (l !== null && l !== undefined && full && (cyc % 4 !== 3 || inten > .6)) voice(tr.lv, deg(tr, l) + 12 + (cyc % 8 >= 6 && inten > .5 ? 12 : 0), t, sd * 1.5, .23);
  if (tr.k[i] === 'x') { osc('sine', 130, 44, t, .002, .18, .40, gm); noise(t, .001, .03, .30, 'bandpass', 1400, 600, .8, mus); }
  if (tr.s[i] === 'x' && (full || SINT(track) === 'menu')) { osc('triangle', 220, 130, t, .001, .10, .16, gm); noise(t, .001, .11, .34, 'bandpass', 1800, 1000, .7, mus, .15); }
  if (tr.h[i] === 'x' && (full || inten > .1)) noise(t, .001, .035, .07 + .04 * inten, 'highpass', 6500, 7000, .7, mus);
  if (fur > 0) { if (i % 4 === 2) { osc('sine', 118, 44, t, .002, .13, .30, gm); noise(t, .001, .02, .16, 'bandpass', 1300, 700, .8, mus); } if (s % bar === 0) { const q = mtof(deg(tr, tr.bass[0] || 0) - 12); lpo('sawtooth', q, t, .02, sd * bar * .9, .10, 340, gm, .1, 7); } if (i % 8 === 4) lpo('square', mtof(deg(tr, 7 + (s % 3)) + 12), t, .002, sd * .9, .05, 2600, mus, .3, 9, 700); }
  if (inten > .55 && i % 4 === 2) noise(t, .001, .05, .05, 'bandpass', 3800, 2500, 2, mus);
}
// ---------------------------------------------------------------- canciones
// tema del juego: archivo. 'menu' es la calmada de escoger y esperar; 'titulo', la de la portada
const ARCH = { titulo: 'menu-titulo', menu: 'menu-sala', victoria: 'victoria', derrota: 'derrota', lobo: 'vukan', momia: 'neferkal', galvano: 'galvano', farol: 'farol', vesperia: 'vesperia', umbra: 'umbra', tizon: 'tizon' };
for (const t of ['lobo', 'momia', 'galvano', 'farol', 'vesperia', 'umbra', 'tizon']) ARCH[t + '!'] = ARCH[t] + '-furia'; // con '!', la misma cancion en furia
const SINT = t => t === 'titulo' ? 'menu' : t, GRAB = 1.6, TOPE = 330; // volumen de lo grabado junto a los efectos; segundos de canciones abiertas a la vez
const cajas = new Map(); let son = null, espera = 0, punto = 0; // son: lo que suena; espera: hasta cuando se aguanta en silencio una descarga; punto: por donde iba la cancion al entrar la furia
function abre(d, c = 2) { // a 32 kHz pesa un tercio menos en memoria y no se nota
  const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext; let o; try { o = new OC(c, 1, 32000); } catch (e) { o = new OC(c, 1, 44100); }
  return new Promise((si, no) => { const p = o.decodeAudioData(d, si, no); if (p && p.catch) p.catch(no); });
}
function trae(t) {
  let c = cajas.get(t); if (c) { cajas.delete(t); cajas.set(t, c); return c; } c = { b: null, mal: 0 }; cajas.set(t, c);
  c.p = fetch(`assets/musica/${ARCH[t]}.mp3`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(abre).then(b => { c.b = b; limpia(); suena(); }).catch(() => { c.mal = 1; setTimeout(() => { if (cajas.get(t) === c) cajas.delete(t); }, 20000); if (t === track) espera = 0; });
  return c;
}
function limpia() { let s = 0; for (const c of cajas.values()) s += c.b ? c.b.duration : 0; for (const [t, c] of cajas) { if (s <= TOPE) return; if (!c.b || t === track || (son && t === son.t) || t === track + '!') continue; s -= c.b.duration; cajas.delete(t); } }
function calla(d) { if (!son) return; const { s, g, t } = son, a = C.currentTime; if (t === track && fur) punto = donde(); son = null; s.onended = null; const v = g.gain.value; g.gain.cancelScheduledValues(a); g.gain.setValueAtTime(v, a); g.gain.setTargetAtTime(0, a, d / 3); s.stop(a + d * 1.6); s.addEventListener('ended', () => g.disconnect()); }
function donde() { const { s, t0, de } = son, x = de + Math.max(0, C.currentTime - t0); return s.loop && x > s.loopEnd ? s.loopStart + (x - s.loopEnd) % (s.loopEnd - s.loopStart) : x; }
function toca(t, b, de, d) {
  const k = CANCIONES[ARCH[t]] || {}, s = C.createBufferSource(), g = C.createGain(), a = C.currentTime + .02; g.gain.value = 0; s.buffer = b; if (k.b) { s.loop = true; s.loopStart = k.a; s.loopEnd = k.b; }
  g.gain.setValueAtTime(d ? 0 : GRAB, a); if (d) g.gain.linearRampToValueAtTime(GRAB, a + d); s.connect(g); g.connect(mus); s.start(a, de); son = { t, s, g, t0: a, de };
  if (!s.loop) s.onended = () => { if (son && son.s === s) { son = null; if (track === t) music('menu'); } };
}
// pone lo que toca segun el tema y la furia; se llama cada vez que algo cambia o termina de cargar
function suena() {
  if (!C) return; if (fur < 0 || !track) { calla(fur < 0 ? .3 : .6); return; }
  const F = fur > 0 && ARCH[track + '!'] && trae(track + '!'), t = F && F.b ? track + '!' : track, ira = t !== track; if (son && son.t === t) return;
  const c = trae(t); if (!c.b) { if (son && son.t !== track) calla(.8); return; }
  const vuelve = son && son.t === track + '!' || (t === track && punto > 0); calla(ira ? .12 : .9); toca(t, c.b, t === track ? punto : 0, ira ? 0 : vuelve ? .7 : t === 'menu' ? 1 : 0); if (t === track) punto = 0;
}
// cancion de una sola vez al terminar la pelea; al acabarse sigue la de los menus. Dice si la hay
function remate(t) { const c = cajas.get(t); if (c && c.b) { music(t); return true; } setTimeout(() => { if (!track) music('menu'); }, 3500); return false; }
export function precarga(...l) { return Promise.all(l.flatMap(t => [t, t + '!']).filter(t => ARCH[t]).map(t => trae(t).p)); } // la de un monstruo trae tambien su furia
export function music(n) {
  fur = 0; n = n && ARCH[n] ? n : null; if (track === n) { suena(); return; } track = n; step = 0; punto = 0; if (C) { nextT = C.currentTime + .08; espera = C.currentTime + 5; }
  if (n) { const c = trae(n); if (c.mal) espera = 0; } suena();
}
export function intensity(v) { inten = v; }
export function furia(v) { fur = v; suena(); } // -1 se corta la musica, 0 normal, 1 entra la version furiosa de la misma cancion (sintetizada: mas rapida y con mas golpe)
export const ready = () => !!C;
export const mudo = () => !C || C.state !== 'running'; // el navegador no deja sonar nada hasta el primer toque
export const sonando = () => (son ? son.t : null); // para las pruebas
