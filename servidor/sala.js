// La sala en internet: dice quién está buscando pelea y pasa los golpes de un aparato al otro. No guarda nada.
//   Del aparato: {t:'j',j} lo que se ve de mí en la sala (null: ya no estoy)   {t:'d',a,d} para un solo aparato   'ping'
//   Al aparato:  {t:'yo',id,L} quién soy y quiénes están   {t:'p',id,j} alguien cambió   {t:'x',id} alguien se fue   {t:'d',de,d}   'pong'
import { DurableObject } from 'cloudflare:workers';
const CASAS = /^https:\/\/appassets\.androidplatform\.net$|^https:\/\/allancrazyprogrammer\.github\.io$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/; // la aplicación, la página web y las pruebas en la computadora
const CUPO = 400, LARGO = 4096, FICHA = 1024, RAFAGA = 150, CALLADO = 45e3;
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');

export default {
  async fetch(q, env) {
    if (new URL(q.url).pathname !== '/sala') return new Response('Puños de Medianoche');
    if (q.headers.get('Upgrade') !== 'websocket') return new Response('Aquí solo entra el juego', { status: 426 });
    if (!CASAS.test(q.headers.get('Origin') || '')) return new Response('No', { status: 403 });
    return env.SALA.get(env.SALA.idFromName('unica')).fetch(q);
  }
};

export class Sala extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.ritmo = new WeakMap(); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); }
  async fetch(q) {
    // la llave es secreta y la inventa el aparato; con ella recupera su lugar si se le corta la señal
    const s = new URL(q.url).searchParams.get('s') || ''; if (!/^[0-9a-f]{32}$/.test(s)) return new Response('Falta la llave', { status: 400 });
    this.barre(); const id = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))).slice(0, 16), [suyo, mio] = Object.values(new WebSocketPair());
    let j = null; for (const v of this.ctx.getWebSockets(id)) { const a = v.deserializeAttachment(); if (a && !a.fuera) j = a.j; this.saca(v, 1); }
    if (this.vivos().length >= CUPO) return new Response('Está lleno', { status: 503 });
    this.ctx.acceptWebSocket(mio, [id]); mio.serializeAttachment({ id, j, t: Date.now() });
    this.di(mio, { t: 'yo', id, L: this.vivos().map(v => v.deserializeAttachment()).filter(a => a.id !== id && a.j).map(a => ({ id: a.id, j: a.j })) });
    return new Response(null, { status: 101, webSocket: suyo });
  }
  vivos() { return this.ctx.getWebSockets().filter(v => { const a = v.deserializeAttachment(); return a && !a.fuera && v.readyState === 1; }); }
  di(v, m) { try { v.send(typeof m === 'string' ? m : JSON.stringify(m)); } catch (e) { /* ya se fue */ } }
  todos(m, menos) { const t = JSON.stringify(m); for (const v of this.vivos()) if (v !== menos) this.di(v, t); }
  // callado: lo reemplaza otra conexión del mismo aparato, así que nadie se entera
  saca(v, callado) { const a = v.deserializeAttachment(); if (!a || a.fuera) return; v.serializeAttachment({ ...a, fuera: 1 }); try { v.close(callado ? 4001 : 4000); } catch (e) { /* ya estaba cerrada */ } if (!callado && a.j) this.todos({ t: 'x', id: a.id }, v); }
  // el que perdió la señal no avisa: si lleva rato sin latir, se va
  barre() { const n = Date.now(); for (const v of this.vivos()) { const l = this.ctx.getWebSocketAutoResponseTimestamp(v); if (n - Math.max(v.deserializeAttachment().t, l ? l.getTime() : 0) > CALLADO) this.saca(v); } }
  async webSocketMessage(v, x) {
    const a = v.deserializeAttachment(); if (!a || a.fuera) return; const n = Date.now(); let r = this.ritmo.get(v); if (!r || n - r.t > 1000) this.ritmo.set(v, r = { t: n, n: 0 }); if (++r.n > RAFAGA) { this.saca(v); return; }
    if (typeof x !== 'string' || x.length > LARGO) return; let m; try { m = JSON.parse(x); } catch (e) { return; } if (!m || typeof m !== 'object') return;
    if (m.t === 'd') { if (typeof m.a !== 'string' || m.a === a.id || !/^[0-9a-f]{16}$/.test(m.a) || !m.d || typeof m.d !== 'object') return; for (const o of this.ctx.getWebSockets(m.a)) { const b = o.deserializeAttachment(); if (b && !b.fuera) this.di(o, { t: 'd', de: a.id, d: m.d }); } return; }
    if (m.t === 'j') { const j = m.j && typeof m.j === 'object' && !Array.isArray(m.j) ? m.j : null; if (j && JSON.stringify(j).length > FICHA) return; this.barre(); v.serializeAttachment({ ...a, j }); if (j) this.todos({ t: 'p', id: a.id, j }, v); else if (a.j) this.todos({ t: 'x', id: a.id }, v); }
  }
  async webSocketClose(v) { this.saca(v); }
  async webSocketError(v) { this.saca(v); }
}
