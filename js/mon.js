// Lector de mallas con esqueleto, cuantizadas en un formato propio
import * as THREE from 'three';
export async function fetchBin(url, onBytes) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url + ' ' + r.status);
  if (!r.body || !onBytes) return r.arrayBuffer();
  const rd = r.body.getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; onBytes(value.length); }
  const out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  return out.buffer;
}
// La malla viaja como texto base64 dentro de un .json; aqui vuelve a binario
export function decodeMon(buf) {
  const t = JSON.parse(new TextDecoder().decode(new Uint8Array(buf))).malla, s = atob(t), n = s.length, u = new Uint8Array(n);
  for (let i = 0; i < n; i++) u[i] = s.charCodeAt(i);
  return u.buffer;
}
export function parseMon(buf) {
  const dv = new DataView(buf), hl = dv.getUint32(4, true);
  const h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl))), base = 8 + hl;
  const out = { bones: h.bones, parts: [], meta: h.meta || {} };
  for (const p of h.parts) {
    const g = new THREE.BufferGeometry(), n = p.nv;
    const q = new Uint16Array(buf, base + p.pos[0], n * 4), lo = p.pos[1], sc = p.pos[2], P = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = lo[k] + q[i * 4 + k] * sc[k];
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buf, base + p.nor, n * 4), 4, true));
    if (p.uv !== undefined) g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(buf, base + p.uv, n * 2), 2, true));
    if (p.si !== undefined) {
      g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(buf, base + p.si, n * 4), 4, false));
      g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(buf, base + p.sw, n * 4), 4, true));
    }
    if (p.fur !== undefined) g.setAttribute('fur', new THREE.BufferAttribute(new Int8Array(buf, base + p.fur, n * 4), 4, true));
    if (p.col !== undefined) g.setAttribute('vcol', new THREE.BufferAttribute(new Uint8Array(buf, base + p.col, n * 4), 4, true));
    if (p.morphs) {
      g.morphTargetsRelative = true; g.morphAttributes.position = p.morphs.map(m => {
        const s = new Int16Array(buf, base + m.o, n * 4), A = new Float32Array(n * 3), k = m.s / 32767;
        for (let i = 0; i < n; i++) { A[i * 3] = s[i * 4] * k; A[i * 3 + 1] = s[i * 4 + 1] * k; A[i * 3 + 2] = s[i * 4 + 2] * k; }
        const a = new THREE.BufferAttribute(A, 3); a.name = m.n; return a;
      });
    }
    const [io, ic, ib] = p.idx;
    g.setIndex(new THREE.BufferAttribute(ib === 4 ? new Uint32Array(buf, base + io, ic) : new Uint16Array(buf, base + io, ic), 1));
    g.computeBoundingSphere();
    out.parts.push({ ...p, geo: g });
  }
  return out;
}
