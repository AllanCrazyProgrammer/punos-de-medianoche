// Límites de los brazos en la guardia, los golpes y las reacciones.
// Las distancias se expresan en el espacio del esqueleto, antes de la
// escala del jugador o del rival. No se crean vectores por fotograma.
import { MathUtils, Vector3 } from 'three';

const eje = new Vector3(), radio = new Vector3(), centro = new Vector3();
const ajuste = new Vector3(), cara = new Vector3(), medio = new Vector3();

// Vector del punto más cercano del segmento AB a P.
function desde(p, a, b) {
  radio.subVectors(p, a);
  eje.subVectors(b, a);
  const t = MathUtils.clamp(radio.dot(eje) / Math.max(1e-8, eje.lengthSq()), 0, 1);
  return radio.addScaledVector(eje, -t);
}

// Si el codo cae dentro de la caja torácica, rotar su plano de flexión
// alrededor del eje hombro-muñeca. No se desplaza el blanco del puño.
export function abreCodo(r, hombro, dir, polo, x, h) {
  if (h < .03 * r.s) return;
  const w = r.wp;
  centro.copy(hombro).addScaledVector(dir, x).addScaledVector(polo, h);
  const d = desde(centro, w.spine1, w.spine3).length() / r.s;
  if (d >= .265) return;
  eje.subVectors(hombro, w.spine3);
  eje.addScaledVector(dir, -eje.dot(dir));
  if (eje.lengthSq() < .0001) return;
  const k = 1 - MathUtils.smoothstep(d, .10, .265);
  const ang = polo.angleTo(eje), sg = dir.dot(radio.crossVectors(polo, eje)) < 0 ? -1 : 1;
  polo.applyAxisAngle(dir, sg * Math.min(ang, k * .79));
}

// En un gancho la muñeca puede cruzar al otro lado del cuerpo. El codo
// describe un círculo alrededor del eje hombro-muñeca. Buscar el ángulo
// mínimo que despeja la sien, sin mover la muñeca ni alargar el brazo.
export function despejaSien(r, sh, el, dir, polo) {
  if (r.cal) return; // La cabeza del jinete se resuelve después de los brazos.
  const s = r.s, minimo = .206 * s;
  cara.copy(r.wp.head); cara.y += .10 * s;
  if (el.distanceToSquared(cara) >= minimo * minimo) return;
  const h = radio.subVectors(el, sh).dot(polo);
  if (h < .025 * s) return;
  centro.copy(el).addScaledVector(polo, -h);
  eje.subVectors(centro, cara);
  const d2 = eje.lengthSq();
  eje.addScaledVector(dir, -eje.dot(dir));
  const x = eje.length();
  if (x < .001 * s) return;
  const cos = MathUtils.clamp((minimo * minimo - h * h - d2) / (2 * h * x), -1, 1);
  const giro = MathUtils.clamp(polo.angleTo(eje) - Math.acos(cos), 0, .57);
  const signo = dir.dot(radio.crossVectors(polo, eje)) < 0 ? -1 : 1;
  polo.applyAxisAngle(dir, signo * giro);
  el.copy(centro).addScaledVector(polo, h);
}

function separa(v, minimo, fuerza) {
  const d2 = v.lengthSq();
  if (d2 < minimo * minimo) ajuste.addScaledVector(v, fuerza * (minimo / Math.sqrt(Math.max(1e-8, d2)) - 1));
}

// Corrección pequeña de la muñeca libre. Las dos manos pueden cruzarse
// en pantalla, pero una debe pasar por delante de la otra.
export function aparta(r, sd, op) {
  const { s, wp: w, puno: g } = r, mano = w['hand' + sd], codo = w['farm' + sd];
  ajuste.set(0, 0, 0);
  separa(desde(g[sd], w.spine1, w.spine3), .237 * s, .91);
  separa(desde(mano, w.spine1, w.spine3), .185 * s, .90);
  medio.copy(mano).lerp(codo, .46);
  separa(desde(medio, w.spine1, w.spine3), .19 * s, .74);
  if (!r.cal || sd !== 'L') {
    if (r.cal) cara.copy(r.cal.x);
    else { cara.copy(w.head); cara.y += .10 * s; }
    separa(radio.subVectors(g[sd], cara), .217 * s, .92);
    separa(desde(cara, mano, codo).negate(), .165 * s, .82);
  }
  separa(radio.subVectors(g[sd], g[op]), .188 * s, .60);
  separa(desde(g[sd], w['farm' + op], w['hand' + op]), .155 * s, .78);
  separa(desde(g[op], codo, mano).negate(), .145 * s, .66);
  return ajuste.clampLength(0, .165 * s);
}

// Un cambio de animación no puede desplazar una muñeca instantáneamente.
// Al acercarse al impacto, liberar el límite para alcanzar siempre el blanco.
export function frena(r, sd, destino, punta, dt) {
  if (punta.largo && punta.peso >= .94) return;
  const w = r.wp['hand' + sd], s = r.s;
  medio.copy(w);
  if (punta.largo) medio.addScaledVector(eje.subVectors(r.puno[sd], w), punta.largo / (s * r.pu));
  const paso = dt * s * (10.1 + (punta.largo ? 14 * MathUtils.smoothstep(punta.peso, .32, 1) : 0));
  const d = destino.distanceTo(medio);
  if (d > paso) destino.lerp(medio, 1 - paso / d);
}

// Si al recoger el puño la muñeca pasa junto al hombro, el plano
// de flexión puede cambiar de golpe. Acotar el avance del codo y
// volver a trazar los dos segmentos sin acortarlos ni invertir el brazo.
export function recogeCodo(r, sd, dt, peso, sh, el, ha, a, b, dir, polo) {
  if (peso >= .94) return;
  const anterior = r.wp['farm' + sd], d = el.distanceTo(anterior);
  const paso = dt * r.s * (8.3 + 13 * MathUtils.smoothstep(peso, .62, .96));
  if (d <= paso) return;
  centro.copy(anterior).lerp(el, paso / d).sub(sh).setLength(a);
  radio.subVectors(ha, sh).sub(centro).setLength(b);
  eje.copy(centro).add(radio);
  if (eje.lengthSq() < 1e-8) return;
  eje.normalize();
  medio.copy(centro).addScaledVector(eje, -centro.dot(eje));
  if (medio.dot(polo) < .02 * r.s) return;
  el.copy(sh).add(centro);
  ha.copy(el).add(radio);
  dir.copy(eje); polo.copy(medio).normalize();
}
