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
    v += 0.011 * np.sin(t * 32) * np.sin(t * 3.8) + 0.007 * np.sin(t * 17.8)
    return np.interp(np.cumsum(v), np.arange(len(x)), x, right=0)


def garganta(voz):
    # La mitad de la fase de la vocal reproduce el registro grave de la
    # criatura. Limitarlo al tramo tonal para que el aliento quede limpio.
    espectro = np.fft.rfft(voz)
    f = np.fft.rfftfreq(len(voz), 1 / SR)
    banda = np.interp(f, [0, 150, 210, 498, 534], [0, 0, 1, 1, 0])
    analitica = np.zeros(len(voz), dtype=complex)
    analitica[:len(espectro)] = espectro * banda * 2
    v = np.fft.ifft(analitica)
    fase = np.unwrap(np.angle(v))
    grave = np.abs(v) * np.sin(fase * 0.5)
    pulso = np.sin(fase / 8)
    peso = np.interp(np.arange(len(voz)) / SR, [0, 0.18, 1.25, 3.6, 4.4, 4.83], [0, 0.92, 0.27, 0.45, 0.74, 0])
    aspero = np.sin(fase / 19 + 0.7 * np.sin(fase / 61)) * np.sin(fase / 13)
    onda = voz + peso * (grave + (0.29 * pulso + 0.14 * np.sin(0.0625 * fase) + 0.34 * aspero) * voz)
    # Fricción en el segundo impulso del pecho.
    friccion = 0.092 * np.abs(v) * np.cos(fase * 2 + 0.8 * aspero)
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
    voz = garganta(curva(corta(lee(ruta), 0.35, 4.87)))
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
