"""Pone la versión actual del juego en el release «contenido», de donde la bajan los teléfonos, y anota la fecha en el release del APK.

Lo corre GitHub Actions con cada cambio en main (.github/workflows/publica.yml). Usa gh, con GH_TOKEN y GITHUB_REPOSITORY.
Cada archivo se sube con su huella por nombre, así que solo viaja lo nuevo. La lista va al final: mientras no cambie, nadie ve la versión a medias.
"""
import json, os, re, subprocess, sys, time
from datetime import datetime, timedelta, timezone
from lista import RAIZ, git, lista
REPO = os.environ['GITHUB_REPOSITORY']; TAG = 'contenido'; DIAS = 7  # lo que ya no se usa se borra si tiene más de estos días

def gh(*a, falla=True):
    for i in range(6):
        r = subprocess.run(['gh', 'api', *a], capture_output=True, text=True)
        if not r.returncode: return json.loads(r.stdout) if r.stdout.strip() else None
        if re.search(r'HTTP (403|429|5\d\d)|timeout|connection', r.stderr, re.I) and i < 5: time.sleep(20 * (i + 1)); continue  # GitHub pide ir más despacio
        if falla: sys.exit(r.stderr)
        return None

def main():
    n, nombre, L, texto = lista(); rel = gh(f'repos/{REPO}/releases/tags/{TAG}', falla=False) or gh(f'repos/{REPO}/releases', '-f', f'tag_name={TAG}', '-f', 'name=Contenido del juego (no descargar)', '-F', 'prerelease=true', '-f', 'make_latest=false', '-f', 'body=De aquí toma la aplicación los archivos que cambiaron. Para jugar, descarga el APK del otro release.')
    hay, p = {}, 1
    while True:
        A = gh(f'repos/{REPO}/releases/{rel["id"]}/assets?per_page=100&page={p}'); hay.update({a['name']: a for a in A}); p += 1
        if len(A) < 100: break
    for x in [a for a in hay.values() if a['state'] != 'uploaded']: gh('-X', 'DELETE', f'repos/{REPO}/releases/assets/{x["id"]}'); del hay[x['name']]  # se cortó a media subida
    sube = lambda nom, ruta: gh('-X', 'POST', f'https://uploads.github.com/repos/{REPO}/releases/{rel["id"]}/assets?name={nom}', '-H', 'Content-Type: application/octet-stream', '--input', ruta)
    falta = {h: r for h, _, r in L if h not in hay}; print(f'{nombre}: {len(L)} archivos, {len(falta)} por subir', flush=True)
    for h, r in falta.items(): sube(h, RAIZ + r); time.sleep(.8)
    antes = set()
    if 'lista.txt' in hay: antes = set(re.findall('^[0-9a-f]{64}', subprocess.run(['gh', 'api', f'repos/{REPO}/releases/assets/{hay["lista.txt"]["id"]}', '-H', 'Accept: application/octet-stream'], capture_output=True, text=True).stdout, re.M)); gh('-X', 'DELETE', f'repos/{REPO}/releases/assets/{hay["lista.txt"]["id"]}')
    open('/tmp/lista.txt', 'w').write(texto); sube('lista.txt', '/tmp/lista.txt'); usa = antes | {h for h, _, _ in L}; viejo = datetime.now(timezone.utc) - timedelta(days=DIAS)
    for nom, a in hay.items():  # lo de la versión anterior se conserva, por si alguien la está bajando
        if re.fullmatch('[0-9a-f]{64}', nom) and nom not in usa and datetime.fromisoformat(a['created_at'].replace('Z', '+00:00')) < viejo: gh('-X', 'DELETE', f'repos/{REPO}/releases/assets/{a["id"]}')
    # el release que ve la gente
    app = gh(f'repos/{REPO}/releases/latest', falla=False)
    if app:
        linea = f'**Versión del juego:** {nombre}. {git("log", "-1", "--format=%b%n%s").strip().splitlines()[0]}'; b = re.sub(r'\*\*Versión del juego:\*\*.*', lambda m: linea, app['body'] or ''); b = b if linea in b else b + '\n\n' + linea
        gh('-X', 'PATCH', f'repos/{REPO}/releases/{app["id"]}', '-f', 'body=' + b)
    print('listo')

if __name__ == '__main__': main()
