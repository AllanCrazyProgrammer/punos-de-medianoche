"""Arma los efectos del juego: recorta las voces grabadas, fabrica los golpes, empareja el volumen y junta todo en un solo MP3.

    python3 taller/efectos.py carpeta_con_los_wav

Deja assets/efectos.mp3 y dónde empieza cada sonido en js/efectos.js. Necesita ffmpeg con libmp3lame y rubberband, y numpy.
"""
import json, os, subprocess, sys
import numpy as np
RAIZ = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + '/..') + '/'; SR = 48000
# de qué grabación sale cada voz, cuántos semitonos se mueve y sus cortes en segundos:
#   ruge: furia, presentación y victoria. gruñe: amagos y burlas. queja: le pegaron
V, NG, FT, VU, PC = 'sfx-vukan', 'sfx-neferkal-galvano', 'sfx-farol-tizon', 'sfx-vesperia-umbra', 'sfx-publico-caballo'
VOCES = {
    'lobo': (V, 0, dict(ruge=[(8.68, 10.95), (5.43, 8.05)], grune=[(11.31, 12.85), (13.04, 14.35), (16.50, 17.85)], queja=[(29.0, 29.55), (29.90, 30.42), (30.78, 31.5)])),
    'momia': (NG, -1, dict(ruge=[(0.12, 2.96), (5.75, 7.14)], grune=[(3.80, 5.17), (10.30, 11.18), (13.05, 14.08)], queja=[(8.66, 9.16), (9.40, 10.06), (11.52, 12.05)])),
    'galvano': (NG, -5, dict(ruge=[(26.40, 28.22), (22.0, 23.15)], grune=[(30.80, 31.92), (28.52, 29.80), (17.30, 18.58)], queja=[(32.10, 32.62), (34.02, 34.62), (34.86, 35.50)])),
    'farol': (FT, -3, dict(ruge=[(5.42, 7.22), (0.14, 2.60)], grune=[(7.55, 9.0), (2.75, 4.30), (9.05, 9.98)], queja=[(10.22, 11.02), (11.34, 11.94), (12.20, 12.95)])),
    'vesperia': (VU, 0, dict(ruge=[(53.76, 55.92), (44.20, 46.60)], grune=[(23.48, 24.90), (59.40, 60.70), (22.66, 23.40)], queja=[(18.38, 19.02), (19.22, 19.80), (20.80, 21.48)])),
    'umbra': (VU, -7, dict(ruge=[(71.12, 72.62), (46.9, 48.68)], grune=[(73.08, 74.75), (38.30, 39.05), (2.4, 3.6)], queja=[(62.34, 63.14), (20.06, 20.68), (69.72, 70.36)])),
    'tizon': (FT, -1, dict(ruge=[(43.0, 45.50), (26.75, 28.62)], grune=[(29.0, 30.34), (22.42, 23.94)], queja=[(46.86, 47.55), (36.86, 37.40), (14.10, 14.96)], rie=[(24.0, 26.20), (20.02, 22.30), (15.55, 17.85)])),
}
rng = np.random.default_rng(7)

def lee(f, a=0, d=None, filtro=None):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(a), *(['-t', str(d)] if d else []), '-i', f, *(['-af', filtro] if filtro else []), '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.float32).astype(np.float64)

def filtra(x, lo=0, hi=1e9, q=2):
    """pasabanda suave por FFT"""
    n = len(x) + SR // 10; F = np.fft.rfft(x, n); f = np.fft.rfftfreq(n, 1 / SR) + 1e-3; return np.fft.irfft(F / np.sqrt(1 + (lo / f) ** (2 * q)) / np.sqrt(1 + (f / hi) ** (2 * q)), n)[:len(x)]

def orilla(x, a=.004, b=.05):
    k, m = int(a * SR), min(len(x), int(b * SR)); x = x.copy(); x[:k] *= np.linspace(0, 1, k); x[-m:] *= np.linspace(1, 0, m) ** 1.5; return x

def nivel(x, rms, tope=.92):
    """volumen por la parte más fuerte (50 ms), con los picos redondeados"""
    w = int(.05 * SR); e = np.sqrt(np.convolve(x * x, np.ones(w) / w, 'same').max()); x = x * rms / (e + 1e-9); return np.where(np.abs(x) < .6, x, np.sign(x) * (.6 + (tope - .6) * np.tanh((np.abs(x) - .6) / (tope - .6))))

def env(n, tau, t0=0):
    t = np.arange(n) / SR - t0; return np.where(t < 0, 0, np.exp(-np.maximum(t, 0) / tau))

def granos(n, cuantos, dur, a, b, t0=0):
    """crujido de cuero: muchos chasquidos cortos, cada uno distinto, que se van apagando"""
    x = np.zeros(n)
    for _ in range(cuantos):
        q = t0 + dur * rng.random() ** 1.8; m = int(rng.uniform(.0015, .006) * SR); i = int(q * SR)
        if i + m < n: x[i:i + m] += rng.standard_normal(m) * np.exp(-np.arange(m) / (m / 4)) * np.exp(-(q - t0) / (dur * .5)) * rng.uniform(.4, 1)
    return filtra(x, a, b, 1)

def golpe(tipo, mezcla=(1.5, 1.25, 1.15)):
    """un puñetazo con guante: peso que hunde, carne que cede y encima, sin filo, la cachetada y el crujido del cuero. mezcla: filo, carne y peso"""
    filo, carne, peso, cruje, largo, f1 = dict(jab=(1.0, .9, .7, 8, .05, 92), gancho=(1.0, 1.1, 1.0, 16, .075, 74), upper=(1.1, 1.3, 1.3, 30, .11, 60), cuerpo=(.35, 1.3, 1.3, 8, .09, 66), bloqueo=(.30, 1.0, .7, 12, .05, 100), roce=(.6, .5, .3, 6, .035, 120))[tipo]
    filo *= mezcla[0]; carne *= mezcla[1]; peso *= mezcla[2]
    n = int((.30 + 2.2 * largo) * SR); t = np.arange(n) / SR; x = np.zeros(n); R = lambda a, b: rng.uniform(a, b); ruido = lambda: rng.standard_normal(n); sube = np.minimum(1, t / .003)
    for t0, g in ((0, .6), (R(.007, .013), 1.0), (R(.020, .032), .5)):  # el guante toca, se aplasta y resbala
        x += filo * g * .9 * filtra(ruido() * env(n, .010, t0), 500 * R(.85, 1.2), 2400 * R(.8, 1.15), 1)
        x += carne * g * 2.0 * filtra(ruido() * env(n, largo * .55, t0), 150 * R(.85, 1.2), 520 * R(.85, 1.2), 2)
    f1 *= R(.92, 1.08); hondo = np.sin(2 * np.pi * (f1 * t + f1 * .9 * .012 * (1 - np.exp(-t / .012))) + .6 * np.cumsum(filtra(ruido(), 20, 90)) / SR * 60)  # un tono que tiembla, para que no sea nota
    x += peso * sube * (1.1 * np.tanh(2 * hondo) * env(n, largo * .75) + 2.2 * filtra(ruido() * env(n, largo * .7), 50, 140, 2))
    x += .5 * mezcla[0] * granos(n, cruje, largo * 1.6, 500, 2600, .01)
    k = int(.20 * SR); sala = filtra(rng.standard_normal(k) * np.exp(-np.arange(k) / (.05 * SR)), 200, 1800); sala /= np.sqrt((sala ** 2).sum()); m = n + k
    x += .15 * np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(sala, m), m)[:n]; x /= np.abs(x).max(); return orilla(filtra(np.tanh(x * 3), 40, 5000, 1), .0015, .10)

def caida():
    """un cuerpo contra la lona: la espalda, los brazos y las tablas que truenan debajo"""
    n = int(1.1 * SR); x = np.zeros(n)
    for t0, g in ((0, 1), (.11, .5), (.21, .3), (.30, .15)):
        x += g * 3.0 * filtra(rng.standard_normal(n) * env(n, .14, t0), 38, 120); x += g * 1.6 * filtra(rng.standard_normal(n) * env(n, .05, t0), 160, 900, 1); x += g * .3 * filtra(rng.standard_normal(n) * env(n, .012, t0), 700, 2400, 1)
    x += .5 * granos(n, 30, .45, 250, 1400, .02) + .16 * filtra(rng.standard_normal(n) * env(n, .22, .04) * (.6 + .4 * np.sin(np.arange(n) / SR * 95)), 600, 2600, 1)  # la lona que roza
    x /= np.abs(x).max(); return orilla(np.tanh(x * 2.4), .001, .3)

def campana():
    """campana de box: el martillazo y sus parciales, que laten porque el metal no es parejo"""
    n = int(2.6 * SR); t = np.arange(n) / SR; x = .5 * filtra(rng.standard_normal(n) * env(n, .003), 2500, 12000)
    for f, g, d in ((620, .30, 1.1), (1187, 1.0, .95), (1742, .45, .7), (2466, .60, .55), (3390, .34, .38), (4521, .22, .25), (5880, .13, .16), (7300, .08, .1)):
        for s in (-1, 1): x += g * .5 * np.sin(2 * np.pi * (f + s * rng.uniform(.5, 1.6)) * t + rng.uniform(0, 6)) * np.exp(-t / d)
    return orilla(x, .0008, .5)

def main():
    D = sys.argv[1].rstrip('/') + '/'; piezas = []
    pon = lambda n, x: piezas.append((n, x))
    for quien, (f, st, G) in VOCES.items():
        for g, L in G.items():
            for a, b in L: pon(f'{quien}.{g}', nivel(orilla(filtra(lee(D + f + '.wav', a, b - a, f'rubberband=pitch={2 ** (st / 12)}:formant=shifted' if st else None), 70), .006, .09), .30 if g != 'queja' else .32))
    # el aullido largo, un poco más corto para que quepa en la pelea
    for a, b, v in ((21.55, 27.45, 1.75), (.17, 3.85, 1.3)): pon('lobo.aulla', nivel(orilla(filtra(lee(D + V + '.wav', a, b - a, f'rubberband=tempo={v}'), 120), .03, .35), .27))
    for a, b in ((36.44, 38.7), (30.32, 31.9)): pon('caballo.relincha', nivel(orilla(filtra(lee(D + PC + '.wav', a, b - a), 420), .008, .3), .28))
    # público: diez segundos que dan la vuelta sin que se note
    x = lee(D + PC + '.wav', 6.6, 11.2); k = int(1.2 * SR); w = np.linspace(0, np.pi / 2, k); y = x[:-k].copy(); y[:k] = x[:k] * np.sin(w) + x[-k:] * np.cos(w); y *= .25 / np.sqrt((y ** 2).mean()); pon('publico', np.clip(y, -.95, .95))
    for tipo, c, r in (('roce', 2, .22), ('jab', 4, .30), ('gancho', 4, .36), ('upper', 3, .42), ('cuerpo', 4, .36), ('bloqueo', 3, .28)):
        for _ in range(c): pon('golpe.' + tipo, nivel(golpe(tipo), r))
    pon('caida', nivel(caida(), .42)); pon('campana', nivel(campana(), .28))
    aire, t, donde, todo = np.zeros(int(.12 * SR)), .24, {}, [np.zeros(int(.24 * SR))]
    todo[0][int(.06 * SR):int(.06 * SR) + 60] = .9  # chasquido de referencia: el juego lo busca para saber cuánto corrió el sonido el navegador al abrir el MP3
    for n, x in piezas: donde.setdefault(n, []).append([round(t, 4), round(len(x) / SR, 4)]); todo += [x, aire]; t += (len(x) + len(aire)) / SR
    x = np.concatenate(todo); sal = RAIZ + 'assets/efectos.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '96k', '-ar', '44100', '-map_metadata', '-1', sal], input=x.astype(np.float32).tobytes(), check=True)
    open(RAIZ + 'js/efectos.js', 'w').write('// Dónde empieza y cuánto dura cada efecto dentro de assets/efectos.mp3, en segundos (lo escribe taller/efectos.py)\nexport const EFECTOS = ' + json.dumps(donde) + ';\n')
    for n, L in donde.items(): print(f'{n:18s}', ' '.join(f'{d:.2f}' for _, d in L))
    print(f'{len(piezas)} sonidos, {t:.0f} s, {os.path.getsize(sal) // 1024} KB')

if __name__ == '__main__': main()
