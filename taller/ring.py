"""Empaqueta el locutor inglés y dos impactos por receptor.

    python3 taller/ring.py fuentes-locutor

Necesita locutor.wav, contacto.wav y texturas.wav de Sound y los bancos
de efectos y combate ya montados. Las fuentes quedan fuera del juego.
"""
from pathlib import Path
from ast import literal_eval
import sys
import numpy as np

from combate import RAIZ, SR, alinea, banco, corta, exporta, lee, mezcla, nivel


# Pausas de edición, en segundos. El juego coloca cada palabra en su evento.
LLAMADAS = {
    'lobo': (.203, 1.21), 'versus': (1.827, 2.47), 'momia': (3.114, 4.15),
    'galvano': (4.847, 5.82), 'farol': (6.517, 7.36), 'vesperia': (7.93, 9.0),
    'umbra': (9.645, 10.91), 'tizon': (11.54, 12.44),
    '1': (13.147, 14.035), '2': (14.684, 15.63), 'ultimo': (16.322, 17.26),
    'pelea': (17.99, 18.36), 'caida': (19.244, 19.8),
    'nocaut': (31.074, 31.852), 'decision': (32.694, 33.745), 'gana': (34.399, 35.054),
}
CUENTA = [(20.56, 21.09), (21.55, 22.09), (22.49, 23.08), (23.52, 24.11),
          (24.55, 25.14), (25.45, 26.12), (26.45, 27.10), (27.50, 28.04),
          (28.41, 29.16), (29.51, 30.10)]
# Cada toma indica el intervalo fuente en segundos y el adelanto en ms.
# Las dos variantes comparten el ataque y se distinguen por la resonancia.
OBJETOS = {
    'lobo':     ((.090, .52, 63), (.120, .55, 56), 'barrido'),
    'momia':    ((3.071, 3.54, 9), (3.175, 3.86, 11), 'venda'),
    'galvano':  ((6.059, 6.51, 7), (6.077, 6.71, 9), 'arco'),
    'farol':    ((9.049, 9.46, 11), (9.081, 9.8, 15), 'gota'),
    'vesperia': ((12.049, 12.51, 17), (12.178, 12.76, 12), 'ala'),
    'umbra':    ((15.05, 15.49, 12), (15.147, 15.71, 36), 'mascara'),
    'tizon':    ((18.05, 18.52, 13), (18.087, 18.44, 9), 'chispa'),
}


def monta(carpeta):
    agrega, partes, indice = banco(lee(RAIZ / 'assets/efectos.mp3'))
    voz, seco, material = [lee(carpeta / (n + '.wav')) for n in ('locutor', 'contacto', 'texturas')]
    for n, (a, b) in LLAMADAS.items():
        frase = corta(voz, a, b)
        if n == 'gana':
            # La s de «wins» quedó separada y muy baja en la toma original.
            final = nivel(corta(voz, 35.090, 35.258), .069)
            rampa = round(.012 * SR)
            final[:rampa] *= np.linspace(0, 1, rampa)
            frase = mezcla((0, nivel(frase, .29), 1), (.354, final, 1))
        agrega('loc.' + n, frase, .29, .044)
    for i, (a, b) in enumerate(CUENTA, 1):
        agrega('loc.c' + str(i), corta(voz, a, b), .275, .046)

    anterior = lee(RAIZ / 'assets/combate.mp3')
    mapa = literal_eval((RAIZ / 'js/combate.js').read_text().split('= ', 1)[1].strip().rstrip(';'))

    def impacto(wav, corte, rms):
        a, b, ms = corte
        x = alinea(corta(wav, a, b), ms)
        # Dejar el timbre del contacto y suavizar los rebotes de la toma.
        x *= np.interp(np.arange(len(x)) / SR, [0, .012, .041], [1, 1, .52])
        return nivel(x, rms)

    for id_, (tramo, color, cola) in OBJETOS.items():
        golpe = impacto(seco, tramo, .22)
        objeto = impacto(material, color, .24)
        for i in (0, 1):
            a, d = mapa[cola][i % len(mapa[cola])]
            fondo = nivel(corta(anterior, a, a + d), .14)
            x = mezcla((0, golpe, .86 if i else 1.14), (0 if i else .002, objeto, 1 if i else .73),
                       (.032 if i else .052, fondo, .90 if id_ == 'vesperia' else .40))
            # El antiguo margen de 6/18 ms pasa al final. Así siguen siendo
            # válidos los mismos índices si el navegador conserva un MP3 en caché.
            largo = len(objeto) + round((.006 if i else .018) * SR)
            agrega('recibe-' + id_, np.pad(x, (0, max(0, largo - len(x)))), .245, .068)
    exporta('ring', partes, indice)


if __name__ == '__main__':
    monta(Path(sys.argv[1]))
