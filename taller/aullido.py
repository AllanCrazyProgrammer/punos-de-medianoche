"""Edita el aullido de Sound y la respiración de Vukán para su victoria.

    python3 taller/aullido.py aullido.wav

El reloj de la animación espera el inicio de la voz a los 1,12 s y la
caída del tono hacia los 5,8 s. No se retoca el aullido del poder especial.
"""
from ast import literal_eval
from pathlib import Path
import subprocess
import sys
import numpy as np
from combate import FF, RAIZ, SR, corta, lee, mezcla, nivel


def velocidad(x, v):
    return np.interp(np.arange(0, len(x) - 1, v), np.arange(len(x)), x)


def perfila(x, tiempos, niveles):
    return x * np.interp(np.arange(len(x)) / SR, tiempos, niveles)


def curva(x):
    # Arranque desde el pecho, segundo esfuerzo y caída al quedarse sin aire.
    t = np.arange(round(5.62 * SR)) / SR
    v = np.interp(t, [0, 0.25, 0.9, 1.32, 1.85, 2.64, 2.99, 3.34, 3.92, 4.54, 5.62],
                  [0.56, 0.69, 0.86, 0.886, 0.796, 0.938, 0.97, 0.86, 0.768, 0.575, 0.705])
    v += 0.008 * np.sin(t * 30) * np.sin(t * 4.5) + 0.006 * np.sin(t * 21.3)
    return np.interp(np.cumsum(v), np.arange(len(x)), x, right=0)


def fundamental(x, limites):
    espectro = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    banda = np.interp(f, limites, [0, 0, 1, 1, 0])
    analitica = np.zeros(len(x), dtype=complex)
    analitica[:len(espectro)] = espectro * banda * 2
    return np.fft.ifft(analitica)


def afina(x):
    # PSOLA. Solapar períodos de la vocal más juntos permite subir el tono
    # sin adelantar la segunda bocanada ni acelerar el ruido de la respiración.
    fase = np.unwrap(np.angle(fundamental(x, [0, 105, 180, 490, 560])))
    marcas = np.flatnonzero(np.diff(np.floor(fase / (2 * np.pi))) > 0)
    tiempos = [0, .18, .37, .66, 1.02, 1.48, 1.96, 2.54, 2.89, 3.22, 3.77, 4.12, 4.38, 4.64, 4.94]
    escala = [1, 1.045, 1.14, 1.35, 1.358, 1.35, 1.385, 1.355, 1.28, 1.407, 1.56, 1.69, 1.78, 1.92, 1.23]
    voz, peso = np.zeros_like(x), np.zeros_like(x)
    pos = int(.16 * SR)
    while pos < 4.93 * SR:
        i = np.searchsorted(marcas, pos)
        if i < 2 or i + 1 >= len(marcas):
            raise ValueError('La toma no contiene el tramo tonal completo del aullido')
        if pos - marcas[i - 1] < marcas[i] - pos:
            i -= 1
        centro = marcas[i]
        periodo = round((marcas[i + 1] - marcas[i - 1]) / 2)
        largo = max(round(SR / 660), min(round(SR / 178), periodo))
        j = round(pos)
        ventana = np.hanning(2 * largo + 1)
        voz[j-largo:j+largo+1] += x[centro-largo:centro+largo+1] * ventana
        peso[j-largo:j+largo+1] += ventana
        pos += largo / np.interp(pos / SR, tiempos, escala)
    k = np.interp(np.arange(len(x)) / SR, [.16, .28, 4.54, 4.85], [0, 1, 1, 0])
    return (1 - k) * x + k * voz / np.maximum(peso, 1e-9)


def garganta(voz):
    # Conservar un apoyo ronco en la entrada. La vocal aguda domina la cresta.
    v = fundamental(voz, [0, 150, 210, 685, 740])
    fase = np.unwrap(np.angle(v))
    grave = np.abs(v) * np.sin(fase * 0.5)
    pulso = np.sin(fase / 8)
    peso = np.interp(np.arange(len(voz)) / SR, [0, 0.18, 1.25, 3.6, 4.4, 4.83], [0, 0.91, 0.145, 0.21, 0.33, 0])
    aspero = np.sin(fase / 19 + 0.7 * np.sin(fase / 61)) * np.sin(fase / 13)
    onda = voz + peso * (grave + (0.25 * pulso + 0.16 * np.sin(0.0625 * fase) + 0.36 * aspero) * voz)
    # Fricción en el segundo impulso del pecho.
    friccion = np.abs(v) * (.117 * np.cos(fase * 2 + .98 * aspero) + .045 * np.cos(fase * 3 + 1.43 * aspero))
    return np.tanh((onda + friccion) * 4.3)


def monta(ruta, salida):
    banco = lee(RAIZ / 'assets/combate.mp3')
    mapa = literal_eval((RAIZ / 'js/combate.js').read_text().split('= ', 1)[1].strip().rstrip(';'))

    def toma(n, i, v):
        a, d = mapa['lobo.' + n][i]
        x = velocidad(corta(banco, a, a + d), v)
        # Apartar el retumbo grave del movimiento de aire y del gruñido.
        f = np.fft.rfftfreq(len(x), 1 / SR)
        return np.fft.irfft(np.fft.rfft(x) * np.interp(f, [30, 95, 180], [0.04, 0.72, 1]), n=len(x))

    aire = perfila(toma('aire', 0, 0.93), [0, 0.15, 0.72, 1.08], [0, 0.48, 1, 0])
    voz = garganta(afina(curva(corta(lee(ruta), 0.35, 4.87))))
    voz = perfila(voz, [0, 0.09, 0.4, 2.44, 3.26, 4.24, 4.7, 5.55], [0, 0.46, 0.80, 1, 0.78, 0.93, 0.81, 0])
    ronco = perfila(toma('esfuerzo', 1, 0.74), [0, 0.13, 0.47, 0.81], [0, 1, 0.68, 0])
    vaho = perfila(toma('aire', 1, 0.86), [0.13, 0.38, 0.78, 1.43], [0, 0.66, 1, 0])
    pista = mezcla((0, nivel(aire, 0.175), 0.94), (1.045, nivel(voz, 0.37), 1),
                   (0.96, nivel(ronco, 0.27), 0.94), (5.41, nivel(vaho, 0.145), 0.65))
    pista = nivel(pista, 0.36, 0.81).astype('<f4')
    subprocess.run([FF, '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1',
                    '-i', '-', '-c:a', 'libmp3lame', '-b:a', '112k', str(salida)],
                   input=pista.tobytes(), check=True)


if __name__ == '__main__':
    monta(Path(sys.argv[1]), RAIZ / 'assets/vukan-aullido.mp3')
