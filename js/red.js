// Dos jugadores fuera de Claude: la misma sala, pero en un servidor propio (servidor/sala.js)
// La dirección del servidor, con wss:// adelante y /sala al final. Vacía: el modo avisa que aquí no se puede.
export const SERVIDOR = 'wss://punos-de-medianoche.midnight-fists.workers.dev/sala';
const llave = () => [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join(''), ficha = x => x && typeof x === 'object' ? x : null;

// se usa igual que la sala de Claude: presence, peers, onPeers y connected
export function red(url = window.SALA_URL || SERVIDOR) {
  if (!url || !window.WebSocket) return null;
  const s = llave(), P = new Map(), oyen = new Set(); let w = null, yo = null, j = null, para = null, falla = 0, tm = 0, oido = 0, desde = performance.now(), foto = [];
  const cambia = () => { foto = yo ? [{ peer: yo, sameTab: true, kind: 'viewer', presence: { j } }, ...P.values()] : []; for (const f of oyen) f({ peers: foto }); };
  const pon = (id, x) => { P.set(id, { peer: id, sameTab: false, kind: 'viewer', presence: { ...P.get(id)?.presence, ...x } }); cambia(); }, manda = m => { if (w && w.readyState === 1 && yo) w.send(JSON.stringify(m)); };
  function abre() {
    clearTimeout(tm); if (w || (document.hidden && !para)) return; let v; try { v = w = new WebSocket(`${url}?s=${s}`); } catch (e) { return; } oido = performance.now();
    v.onmessage = e => {
      if (v !== w) return; oido = performance.now(); if (typeof e.data !== 'string' || e.data === 'pong') return; let m; try { m = JSON.parse(e.data); } catch (x) { return; }
      if (m.t === 'yo') { yo = m.id; falla = 0; const d = para && P.get(para); P.clear(); for (const p of Array.isArray(m.L) ? m.L : []) if (ficha(p.j)) P.set(p.id, { peer: p.id, sameTab: false, kind: 'viewer', presence: { ...(d && d.peer === p.id ? d.presence : {}), j: p.j } }); manda({ t: 'j', j }); cambia(); }
      else if (m.t === 'p' && ficha(m.j)) pon(m.id, { j: m.j }); else if (m.t === 'x') { if (P.delete(m.id)) cambia(); } else if (m.t === 'd' && m.de === para && P.has(m.de) && ficha(m.d)) pon(m.de, { d: m.d });
    };
    v.onclose = () => { if (v === w) cae(); };
  }
  function cae() { const v = w; w = null; if (yo) desde = performance.now(); yo = null; if (v) { v.onclose = null; try { v.close(); } catch (e) { /* ya */ } } cambia(); clearTimeout(tm); tm = setTimeout(abre, Math.min(15000, 400 * 2 ** falla++) * (.7 + Math.random() * .6)); }
  // late para que el servidor sepa que sigo aquí, y si nadie contesta vuelve a entrar
  let ult = 0; setInterval(() => { const n = performance.now(), c = para ? 3000 : 15000; if (!w) return; if (n - oido > c * 2 + 4000) { cae(); return; } if (yo && n - ult > c) { ult = n; w.send('ping'); } }, 1000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (!para && w) { cae(); clearTimeout(tm); } } else { falla = 0; if (!w) abre(); } }); addEventListener('online', () => { falla = 0; if (!w) abre(); });
  abre();
  return {
    propia: 1, peers: () => foto, connected: () => !!yo, onPeers: f => { oyen.add(f); return () => oyen.delete(f); }, get sinRed() { return yo ? 0 : (performance.now() - desde) / 1000; },
    con: id => { para = id; if (!id && document.hidden && w) { cae(); clearTimeout(tm); } }, // con quién peleo: solo de él recibo golpes
    presence: async p => { if ('j' in p) { j = p.j; manda({ t: 'j', j }); cambia(); } if (p.d && para) manda({ t: 'd', a: para, d: p.d }); }
  };
}
