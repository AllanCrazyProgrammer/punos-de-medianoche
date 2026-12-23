"""Prepara las canciones para el juego: busca dónde dan la vuelta sin que se note, empareja el volumen y las pasa a MP3.

    python3 taller/musica.py carpeta_con_los_wav [nombre ...]

Deja los MP3 en assets/musica/ y los puntos de vuelta en js/canciones.js. Necesita ffmpeg con libmp3lame y numpy.
"""
import json, os, re, subprocess, sys
import numpy as np
from concurrent.futures import ProcessPoolExecutor
RAIZ = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + '/..') + '/'; SR = 48000; sal = RAIZ + 'assets/musica/'
# nombre: (volumen en LUFS, [inicio mínimo, inicio máximo, final mínimo, final máximo] de la vuelta en segundos, fundido)
# sin vuelta, la canción suena una vez. Las de furia llevan además cuántos semitonos se aceleran, como un disco más rápido, para que siempre corran más que la canción normal
T = {
    'menu-titulo': (-16, [6, 40, 90, 124], .08), 'menu-sala': (-19, [4, 40, 95, 132], 1.2), 'victoria': (-15, None, 0), 'derrota': (-17, None, 0),
    'vukan': (-16, [3, 35, 100, 131], .05), 'neferkal': (-16, [7, 40, 100, 133], .05), 'galvano': (-16, [7, 40, 95, 130], .05), 'farol': (-16, [8, 40, 100, 132], .08),
    'vesperia': (-16, [2, 35, 100, 135], .05), 'umbra': (-16, [3, 35, 100, 133], .05), 'tizon': (-16, [2, 35, 100, 137], .05),
    'vukan-furia': (-15, [1, 28, 52, 86], .04, 2), 'neferkal-furia': (-15, [1, 32, 60, 96], .04, 0), 'galvano-furia': (-15, [1, 32, 60, 97], .04, 0), 'farol-furia': (-15, [1, 28, 48, 80], .05, 2),
    'vesperia-furia': (-15, [1, 32, 60, 96], .04, 0), 'umbra-furia': (-15, [1, 28, 45, 84], .04, 2), 'tizon-furia': (-15, [1, 28, 52, 87], .04, 2),
}

def lee(f, sr=SR, ch=2, st=0):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, *(['-af', f'aresample={SR},asetrate={round(SR * 2 ** (st / 12))}'] if st else []), '-f', 'f32le', '-ar', str(sr), '-ac', str(ch), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.float32).reshape(-1, ch).copy()

def lufs(f):
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', subprocess.run(['ffmpeg', '-hide_banner', '-i', f, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr)[-1])

def ataques(m, h=48):
    """qué tanto sube la energía cada milisegundo: marca los golpes"""
    k = len(m) // h; e = np.log1p(200 * np.sqrt((np.diff(m, prepend=0)[:k * h].reshape(k, h) ** 2).mean(1))); return np.convolve(np.maximum(np.diff(e, prepend=e[0]), 0), np.hanning(25), 'same')

def vuelta(x, lim):
    """El par inicio/final donde la canción se parece más a sí misma: primero por timbre y notas, luego por el ritmo de los golpes."""
    m = x.mean(1); n, h = 4096, 1024; w = np.hanning(n); fr = (len(m) - n) // h
    S = np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(m, n)[::h][:fr] * w, axis=1)); f = np.fft.rfftfreq(n, 1 / SR)
    b = np.geomspace(50, 9000, 73); F = np.log1p(np.stack([S[:, (f >= b[i]) & (f < max(b[i + 1], b[i] + 12))].sum(1) for i in range(72)], 1)); F -= F.mean(0)
    F = np.concatenate([F, np.maximum(np.diff(F, axis=0, prepend=F[:1]), 0) * 2], 1); F /= np.linalg.norm(F, axis=1, keepdims=True) + 1e-9
    a0, a1, b0, b1 = (int(t * SR / h) for t in lim); A, D = int(1.5 * SR / h), int(4 * SR / h); can = []
    for L in range(b0 - a1, b1 - a0):
        i0, i1 = max(0, a0 - A), min(a1 + D, fr - L); a = np.arange(max(a0, b0 - L, i0 + A), min(a1, b1 - L, i1 - D))
        if len(a) == 0: continue
        c = np.concatenate([[0], np.cumsum((F[i0:i1] * F[i0 + L:i1 + L]).sum(1))]); v = (c[a - i0 + D] - c[a - i0 - A]) / (A + D)
        for t in range(0, len(v), 47): j = t + int(v[t:t + 47].argmax()); can.append((float(v[j]), int(a[j]), L))
    can.sort(reverse=True); g = ataques(m); mejor = (-9,); r = 30
    for v, a, L in can[:900]:
        A, Z = ((q * h + n // 2) // 48 for q in (a, a + L)); D = min(8000, len(g) - Z - r - 1); p = g[A - 1000:A + D]; p = p - p.mean(); p /= np.linalg.norm(p) + 1e-9
        u = np.lib.stride_tricks.sliding_window_view(g[Z - 1000 - r:Z + D + r], len(p)); co = (u @ p) / (np.linalg.norm(u - u.mean(1, keepdims=True), axis=1) + 1e-9); j = int(co.argmax()); q = v + float(co[j]) + .001 * L * h / SR
        if q > mejor[0]: mejor = (q, A * 48, (Z + j - r) * 48, v, float(co[j]))
    return mejor[1:]

def hace(orig, n):
    nivel, lim, xf, *ira = T[n]; x = lee(orig + n + '.wav', st=ira[0] if ira else 0); info = 'una vez'; d = {}
    if ira:  # la furia entra de golpe: fuera el silencio del principio
        e = np.convolve(np.abs(x).max(1), np.ones(480) / 480, 'same'); u = max(0, int(np.nonzero(e > .25 * np.median(e))[0][0]) - 240); x = x[u:]; x[:96] *= np.linspace(0, 1, 96)[:, None]
    if lim:
        a, z, v, c = vuelta(x, lim); k = int(xf * SR); t = np.linspace(0, np.pi / 2, k)[:, None]; f0, f1 = np.cos(t), np.sin(t); y = x[:z].copy(); y[z - k:] = x[z - k:z] * f0 + x[a - k:a] * f1
        x = np.concatenate([y, x[a:a + SR // 2]]); d = {'a': round(a / SR, 5), 'b': round(z / SR, 5)}; info = f'vuelta {a/SR:.2f} a {z/SR:.2f} s, parecido {v:.2f}, golpes {c:.2f}'
    else:
        e = np.abs(x).max(1); u = np.nonzero(e > .002)[0][-1]; x = x[:min(len(x), u + SR // 10)]; k = min(len(x), int(.25 * SR)); x[-k:] *= np.linspace(1, 0, k)[:, None]
    g = 10 ** ((nivel - lufs(orig + n + '.wav')) / 20); pk = np.abs(x).max() * g; x = x * g
    if pk > .89: x = np.where(np.abs(x) < .7, x, np.sign(x) * (.7 + .19 * np.tanh((np.abs(x) - .7) / .19)))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '128k', '-ar', '44100', '-map_metadata', '-1', sal + n + '.mp3'], input=x.astype(np.float32).tobytes(), check=True)
    print(f'{n:12s} {info}, {os.path.getsize(sal + n + ".mp3") // 1024} KB', flush=True); return n, d

def main():
    os.makedirs(sal, exist_ok=True); js = RAIZ + 'js/canciones.js'; ns = sys.argv[2:] or list(T); tabla = json.loads(open(js).read().split('= ', 1)[1].rstrip(';\n')) if os.path.exists(js) else {}
    with ProcessPoolExecutor(min(4, os.cpu_count())) as p: tabla.update(p.map(hace, [sys.argv[1].rstrip('/') + '/'] * len(ns), ns))
    open(js, 'w').write('// Dónde da la vuelta cada canción de assets/musica, en segundos (lo escribe taller/musica.py). Sin puntos, suena una vez\nexport const CANCIONES = ' + json.dumps({n: tabla[n] for n in T if n in tabla}) + ';\n')

if __name__ == '__main__': main()
