"""Monta los recortes de combate con el cuero, las voces y la sala de Sound.

    python3 taller/combate.py fuentes-combate fuentes-elenco

Usa cuero.wav, ring.wav, bestia.wav, lobo.wav, momia.wav, cripta.wav, aire.wav, nocaut.wav,
las tomas voz-*.wav y fx-*.wav del reparto, el banco original assets/efectos.mp3,
NumPy y FFmpeg con libmp3lame.
El juego solo necesita assets/combate.mp3 y js/combate.js.
"""
import json
import os
from pathlib import Path
import subprocess
import sys

import numpy as np

RAIZ = Path(__file__).resolve().parents[1]
FF = os.getenv('FFMPEG', 'ffmpeg')
SR = 44100


def lee(ruta):
    datos = subprocess.check_output([FF, '-v', 'error', '-i', str(ruta), '-ac', '1',
                                     '-ar', str(SR), '-f', 'f32le', '-'])
    return np.frombuffer(datos, dtype='<f4')


def corta(x, a, b):
    return x[round(SR * a):round(SR * b)].copy()


def nivel(x, rms, pico=.84):
    # Igualar por los 25 ms más fuertes sin aplastar el ataque del cuero.
    n = round(.025 * SR)
    fuerte = np.sqrt(np.mean(x[:len(x) // n * n].reshape((-1, n)) ** 2, axis=1).max())
    return x * min(rms / fuerte, pico / np.max(np.abs(x)))


def mezcla(*capas):
    y = np.zeros(max(round(SR * t) + len(x) for t, x, _ in capas), dtype='f')
    for t, x, k in capas:
        i = round(SR * t)
        y[i:i + len(x)] += k * x
    return y


def reparto(carpeta, original, agrega):
    # Cada fila separa los soplos cortos del esfuerzo, la reacción, el aire y la caída.
    # En Vesperia conservamos sus propias interpretaciones del banco de efectos.
    voces = {
        'galvano': [
            [(.092, .492), (.52, .924), (.937, 1.36)],
            [(2.28, 2.87), (3.34, 3.89), (4.30, 4.87)],
            [(5.62, 6.22), (6.58, 7.18)],
            [(.105, .934), (.53, 1.35)],
            [(8.50, 9.71), (11.02, 12.30)]],
        'farol': [
            [(2.093, 2.41), (3.68, 3.99), (4.115, 4.39)],
            [(.14, .62), (.69, 1.15), (2.52, 2.84)],
            [(5.50, 5.91), (6.93, 7.27)],
            [(.148, 1.13), (2.10, 2.86)],
            [(8.43, 9.51), (11.03, 12.17)]],
        'vesperia': [
            [(50.45, 50.81), (50.82, 51.19)],
            [(51.31, 51.83), (52.07, 52.60)],
            [(52.77, 53.45), (49.03, 49.74)],
            [(50.45, 51.19)],
            [(43.48, 44.85), (46.12, 47.36)]],
        'umbra': [
            [(.12, .397), (.55, .85), (.985, 1.31)],
            [(2.12, 2.36), (2.50, 2.83), (3.70, 4.02)],
            [(9.34, 9.88), (11.92, 12.47)],
            [(5.50, 6.02), (7.00, 7.54)],
            [(8.48, 9.26), (11.00, 11.82)]],
        'tizon': [
            [(.088, .302), (.928, 1.23)],
            [(2.25, 2.58), (2.80, 3.17), (3.38, 3.78)],
            [(5.53, 5.99), (6.26, 6.83)],
            [(8.52, 9.09), (9.46, 10.12)],
            [(11.04, 12.43)]]
    }
    acciones = [('soplo', .24), ('esfuerzo', .28), ('dolor', .29),
                ('aire', .20), ('nocaut', .31)]
    for id_, grupos in voces.items():
        wav = original if id_ == 'vesperia' else lee(carpeta / f'voz-{id_}.wav')
        for (accion, rms), cortes in zip(acciones, grupos):
            for a, b in cortes:
                agrega(f'{id_}.{accion}', corta(wav, a, b), rms, .066)

    # Los sonidos de material se superponen al cuero. No llevan voz ni otro golpe de base.
    tomas = {}
    for nombre, archivo, cortes in [
        ('piston', 'galvano', [(0, .508), (.522, .998), (3.54, 4.04), (4.045, 4.57)]),
        ('arco', 'arco', [(.87, 1.15), (2.898, 3.166), (5.04, 5.29)]),
        ('gota', 'farol', [(.58, .84), (3.62, 3.84)]),
        ('aleta', 'farol', [(.845, 1.42), (3.955, 4.64)]),
        ('ola', 'farol', [(7.045, 8.10)]),
        ('ala', 'vesperia', [(.212, .84), (3.736, 4.49), (7.19, 7.96)]),
        ('corte', 'corte', [(.36, .76), (2.17, 2.56), (3.818, 4.24), (5.69, 6.08)]),
        ('aspira', 'umbra', [(.446, 1.018)]),
        ('mascara', 'umbra', [(3.538, 3.82), (5.05, 5.35)]),
        ('sombra', 'umbra', [(6.989, 8.23)]),
        ('chispa', 'tizon', [(.34, .63), (1.27, 1.59)]),
        ('calabaza', 'tizon', [(3.702, 4.12), (4.636, 4.99)]),
        ('herradura', 'tizon', [(7.017, 7.54), (8.037, 8.52)])
    ]:
        if archivo not in tomas:
            tomas[archivo] = lee(carpeta / f'fx-{archivo}.wav')
        wav = tomas[archivo]
        for a, b in cortes:
            agrega(nombre, corta(wav, a, b), .23, .048)


def banco(base):
    # Copiar la marca de tiempo de efectos.mp3 para compensar el retardo del decodificador.
    partes = [corta(base, 0, .24)]
    indice = {}

    def agrega(n, x, rms, cola=.040, bucle=False):
        x = nivel(x, rms)
        if not bucle:
            k = min(len(x) // 3, round(cola * SR))
            entrada = round(.012 * SR) if '.' in n else 20
            x[:entrada] *= np.linspace(0, 1, entrada)
            x[-k:] *= np.linspace(1, 0, k)
        a = sum(map(len, partes))
        indice.setdefault(n, []).append([round(a / SR, 6), round(len(x) / SR, 6)])
        partes.extend([x, np.zeros(round(.12 * SR), dtype='f')])

    return agrega, partes, indice


def exporta(nombre, partes, indice):
    subprocess.run([FF, '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1',
                    '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '112k',
                    str(RAIZ / f'assets/{nombre}.mp3')], input=np.concatenate(partes).astype('<f4').tobytes(), check=True)
    lineas = [f'// Recortes de assets/{nombre}.mp3 en segundos. Generado por taller/{nombre}.py.',
              'export const ' + nombre.upper() + ' = {']
    lineas.extend(f"  '{n}': {json.dumps(cortes)}," for n, cortes in indice.items())
    (RAIZ / f'js/{nombre}.js').write_text('\n'.join(lineas + ['};', '']))


def monta(carpeta, elenco):
    mapa = json.loads((RAIZ / 'js/efectos.js').read_text().split('= ', 1)[1].strip().rstrip(';'))
    base = lee(RAIZ / 'assets/efectos.mp3')

    def viejo(n, i):
        a, d = mapa[n][i % len(mapa[n])]
        return corta(base, a, a + d)

    agrega, partes, indice = banco(base)
    cuero = lee(carpeta / 'cuero.wav')
    ring = lee(carpeta / 'ring.wav')
    secos = [nivel(corta(cuero, t, t + .17), .15) for t in (.201, .970, 1.772)]
    graves = [nivel(corta(cuero, t, t + .36), .32) for t in (3.180, 4.608, 5.998, 7.642, 9.218, 10.792)]
    for i, grave in enumerate(graves):
        seco = secos[i % 3]
        otro = secos[(i + 1) % 3]
        agrega('jab', mezcla((0, seco, 1), (.002, viejo('golpe.jab', i), .27),
                             (.004, grave, .21)), .23)
        agrega('gancho', mezcla((0, otro, .72), (.003, grave, .99),
                                (.004, viejo('golpe.gancho', i), .27)), .34)
        agrega('cuerpo', mezcla((0, grave, 1), (0, viejo('golpe.cuerpo', i), .16),
                                (.004, seco, .08)), .30)
        agrega('upper', mezcla((0, viejo('golpe.upper', i), .65),
                               (.015, grave, .98), (.002, seco, .54)), .39)
        roce = nivel(corta(ring, 11.064, 11.27), .085)
        agrega('bloqueo', mezcla((0, seco, .83), (.017, otro, .46), (0, roce, .68),
                                 (.002, viejo('golpe.bloqueo', i), .19)), .20)
    for t in (6.316, 7.622):
        agrega('lona', mezcla((0, corta(ring, t, t + .78), 1),
                              (.062, nivel(corta(ring, 3.09, 3.47), .08), .42)), .38)
    tomas = {'ring': ring}
    for nombre, archivo, rms, cortes in [
        ('paso', 'ring', .13, [(.27, .54), (.77, 1.23), (3.09, 3.47), (3.68, 4.22)]),
        ('venda', 'ring', .13, [(9.30, 9.69), (9.93, 10.24), (10.44, 10.82),
                                (11.04, 11.29), (11.51, 11.84)]),
        ('aire', 'aire', .18, [(.22, .61), (1.05, 1.44)]),
        ('barrido', 'aire', .19, [(3.44, 3.95), (4.49, 5.02)]),
        ('latigo', 'aire', .16, [(6.82, 7.01), (7.72, 7.94)]),
        ('momia.nocaut', 'nocaut', .30, [(.14, .92), (2.37, 3.11)]),
        ('lobo.nocaut', 'nocaut', .31, [(4.92, 5.90), (7.35, 8.37)]),
        ('lobo.soplo', 'lobo', .25, [(.13, .325), (.43, .67), (.846, 1.10)]),
        ('lobo.esfuerzo', 'bestia', .28, [(.468, 1.17), (2.19, 3.02)]),
        ('lobo.dolor', 'bestia', .31, [(4.11, 5.33), (5.83, 6.96)]),
        ('lobo.aire', 'bestia', .21, [(8.11, 9.13), (9.21, 10.66)]),
        ('momia.esfuerzo', 'momia', .27, [(.05, .57), (1.28, 1.84), (2.51, 3.20)]),
        ('momia.dolor', 'momia', .30, [(3.78, 4.50), (4.99, 5.77), (6.24, 7.03)]),
        ('momia.aire', 'momia', .22, [(7.58, 8.35), (8.81, 9.50)])
    ]:
        if archivo not in tomas:
            tomas[archivo] = lee(carpeta / (archivo + '.wav'))
        wav = tomas[archivo]
        for a, b in cortes:
            agrega(nombre, corta(wav, a, b), rms, .068)

    sala = lee(carpeta / 'cripta.wav')
    k = round(SR * .85)
    w = np.linspace(0, np.pi / 2, k)
    vuelta = sala[:-k].copy()
    vuelta[:k] = sala[:k] * np.sin(w) + sala[-k:] * np.cos(w)
    agrega('cripta', vuelta, .075, bucle=True)
    reparto(elenco, base, agrega)
    exporta('combate', partes, indice)


if __name__ == '__main__':
    monta(Path(sys.argv[1]), Path(sys.argv[2] if len(sys.argv) > 2 else sys.argv[1]))
