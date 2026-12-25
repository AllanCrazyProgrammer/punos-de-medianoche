# Medir la señal del propio juego. No hacen falta micrófono, altavoces ni cambiar el volumen.
MEDIDOR = """
const AC = window.AudioContext;
window.AudioContext = class extends AC {
  constructor(o) {
    super(o);
    window.medidor = this.createAnalyser();
    medidor.fftSize = 8192;
    medidor.connect(super.destination);
  }
  get destination() { return window.medidor || super.destination; }
};
window.pico = () => {
  const x = new Float32Array(medidor.fftSize);
  medidor.getFloatTimeDomainData(x);
  return x.reduce((p, v) => Math.max(p, Math.abs(v)), 0);
};
window.tomas = [];
const inicio = AudioBufferSourceNode.prototype.start;
AudioBufferSourceNode.prototype.start = function(t, a, d) {
  if (this.buffer?.duration > 10) tomas.push({ s: this, t, a, d, fin: false });
  const toma = tomas.at(-1);
  if (toma?.s === this) this.addEventListener('ended', () => toma.fin = true);
  return inicio.apply(this, arguments);
};
"""
