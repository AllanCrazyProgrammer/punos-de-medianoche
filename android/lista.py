"""Hace la lista de archivos del juego con su huella y su peso. La usan el APK y la actualización.

    python3 android/lista.py            la imprime
"""
import hashlib, os, subprocess, time
RAIZ = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + '/..') + '/'
FUERA = ('taller/', 'android/', 'servidor/', '.', 'README.md')
git = lambda *a: subprocess.run(['git', '-C', RAIZ, *a], capture_output=True, check=True, text=True).stdout

def lista():
    """(número, nombre, [(huella, peso, ruta)], texto). El número es la fecha del último commit, así que siempre sube"""
    n = int(git('log', '-1', '--format=%ct')); nombre = time.strftime('%Y-%m-%d', time.gmtime(n - 6 * 3600)) + ' ' + git('rev-parse', '--short=7', 'HEAD').strip(); L = []
    for r in sorted(git('-c', 'core.quotepath=off', 'ls-files').split('\n')):
        if not r or r.startswith(FUERA): continue
        d = open(RAIZ + r, 'rb').read(); L.append((hashlib.sha256(d).hexdigest(), len(d), r))
    return n, nombre, L, f'version {n} {nombre}\n' + ''.join(f'{h} {p} {r}\n' for h, p, r in L)

if __name__ == '__main__': print(lista()[3], end='')
