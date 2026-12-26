// El rival decide al empezar una serie. Solo recibe resultados de contactos
// anteriores, nunca botones, acciones en cola ni el estado actual del jugador.
const LECTURA = { suave: .28, normal: .73, brutal: 1 };
// El primer ataque orienta la respuesta. El estilo cuenta la serie completa,
// incluso si el movimiento característico llega después de un golpe normal.
const RASGO = {
  // El lobo persigue al que se aparta. El faraón retrasa el golpe ante la presión.
  lobo: (p, a, r) => p.length > 1
    ? .58 + .95 * (p.some(g => g.e === 'D') ? r.lateral : r.agacha) * r.lectura : 0,
  momia: (p, a, r) => a.m === 'rGancho' || p.some(g => g.sp === 'estatua')
    ? .48 + .65 * r.ataca * r.lectura : 0,
  // El coloso carga el mazo contra la guardia. Farol provoca una reacción temprana.
  galvano: (p, a, r) => p.some(g => g.b >= 1) ? .45 + r.cubre * r.lectura : 0,
  farol: (p, a, r) => p[0].finta || p.some(g => g.sp === 'destello')
    ? .65 + .8 * r.ataca * r.lectura : 0,
  // Vesperia cambia de lado. Umbra alterna las entradas y amaga ante el ataque.
  vesperia: (p, a, r) => p.some(g => g.sp === 'bruma') || p.length > 1 && !p[0].finta
    ? .45 + .6 * r.cubre * r.lectura : 0,
  umbra: (p, a, r) => p[0].finta || p.some(g => g.sp === 'bruma' || g.sp === 'sombras')
    ? .6 + r.ataca * r.lectura : a.low ? .35 + .65 * r.cubre * r.lectura : 0,
  // El jinete persigue el paso lateral con la vuelta de la calabaza.
  tizon: (p, a, r) => p.some(g => g.sp === 'regresa' || g.sp === 'cabalgata')
    ? .52 + 1.15 * r.lateral * r.lectura : a.sp === 'lanza' ? .36 + .56 * r.agacha * r.lectura : 0
};

export class Estrategia {
  constructor(id, nivel) {
    this.rasgo = RASGO[id];
    this.lectura = LECTURA[nivel] ?? LECTURA.normal;
    this.lateral = this.agacha = this.cubre = this.ataca = this.zona = 0;
    this.t = 0;
    this.ultima = this.anterior = null;
  }
  olvida(t) {
    // La presión de una ráfaga se recuerda más que una acción aislada.
    const k = Math.exp(-Math.max(0, t - this.t) / 9);
    this.t = t;
    this.lateral *= k; this.agacha *= k; this.cubre *= k; this.ataca *= k;
    this.zona *= k;
  }
  defensa(t, ev, estado) {
    if (ev === 'X') return;
    this.olvida(t);
    this.lateral = .48 * this.lateral + (ev === 'L' || ev === 'R' ? .52 : 0);
    this.agacha = .48 * this.agacha + (ev === 'D' ? .52 : 0);
    this.cubre = .48 * this.cubre + (estado === 'guardia' ? .52 : 0);
    this.ataca = .48 * this.ataca + (estado === 'ataca' ? .52 : 0);
  }
  recibe(t, tipo) {
    this.olvida(t);
    this.zona = .56 * this.zona + (tipo === 'cuerpo' ? -.44 : .44);
  }
  guardia(t, base) {
    this.olvida(t);
    // Incluso habiendo visto la misma zona muchas veces queda un hueco.
    const alta = base + this.lectura * this.zona * (this.zona > 0 ? .23 : .37);
    return Math.random() < alta ? 'alta' : 'baja';
  }
  peso(p) {
    if (p === this.ultima) return 0;
    const a = p.find(g => !g.finta) || p[0];
    let respuesta = 0;
    // Después de varios pasos laterales interesa un barrido, y al revés.
    if (a.guardia) respuesta = this.lateral + this.agacha - this.cubre;
    else if (a.e) {
      respuesta = a.e === 'D' ? this.lateral - this.agacha : this.agacha - this.lateral;
      if (a.b >= 1) respuesta += this.cubre;
    }
    if (p[0].finta) respuesta += this.ataca;
    const peso = 1 + this.rasgo(p, a, this) + this.lectura * respuesta;
    return Math.max(.33, peso) * (p === this.anterior ? .68 : 1);
  }
  elige(t, lista) {
    this.olvida(t);
    const pesos = lista.map(p => this.peso(p));
    let u = Math.random() * pesos.reduce((a, b) => a + b, 0);
    let serie = lista[0];
    for (let i = 0; i < lista.length; i++) {
      if ((u -= pesos[i]) < 0) { serie = lista[i]; break; }
    }
    this.anterior = this.ultima;
    this.ultima = serie;
    // El aviso puede resolver una dirección o retrasar la máscara de Umbra.
    // Esas decisiones pertenecen solo a esta copia.
    return serie.map(g => ({ ...g }));
  }
}
