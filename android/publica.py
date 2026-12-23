"""Pone la versión actual del juego en el release «contenido», de donde la bajan los teléfonos, y el APK recién armado en el release «android».

Lo corre GitHub Actions con cada cambio en main (.github/workflows/publica.yml). Usa gh, con GH_TOKEN y GITHUB_REPOSITORY.
Cada archivo se sube con su huella por nombre, así que solo viaja lo nuevo. La lista va al final: mientras no cambie, nadie ve la versión a medias.
"""
import json, os, re, subprocess, sys, time
from datetime import datetime, timedelta, timezone
from lista import RAIZ, git, lista
REPO = os.environ['GITHUB_REPOSITORY']; TAG = 'contenido'; DIAS = 7  # lo que ya no se usa se borra si tiene más de estos días
TEXTO = '''Boxeo de monstruos en 3D para Android.

**Para instalarlo**
1. Descarga `PunosDeMedianoche.apk`, aquí abajo.
2. Ábrelo. Si Android lo pide, permite instalar aplicaciones desde tu navegador.
3. Juega. No hay que volver a descargarlo: cada vez que lo abres con internet, baja solo lo que haya cambiado.

Necesita Android 7 o más nuevo y unos 100 MB libres. El modo de dos jugadores todavía no funciona en esta aplicación.

**Versión del juego:** {nombre}. {cambio}'''

def gh(*a, falla=True):
    for i in range(6):
        r = subprocess.run(['gh', 'api', *a], capture_output=True, text=True)
        if not r.returncode: return json.loads(r.stdout) if r.stdout.strip() else None
        if re.search(r'HTTP (403|429|5\d\d)|timeout|connection', r.stderr, re.I) and i < 5: time.sleep(20 * (i + 1)); continue  # GitHub pide ir más despacio
        if falla: sys.exit(r.stderr)
        return None

def sube(rel, nom, ruta): return gh('-X', 'POST', f'https://uploads.github.com/repos/{REPO}/releases/{rel["id"]}/assets?name={nom}', '-H', 'Content-Type: application/octet-stream', '--input', ruta)

def main():
    n, nombre, L, texto = lista(); rel = gh(f'repos/{REPO}/releases/tags/{TAG}', falla=False) or gh(f'repos/{REPO}/releases', '-f', f'tag_name={TAG}', '-f', 'name=Contenido del juego (no descargar)', '-F', 'prerelease=true', '-f', 'make_latest=false', '-f', 'body=De aquí toma la aplicación los archivos que cambiaron. Para jugar, descarga el APK del otro release.')
    hay, p = {}, 1
    while True:
        A = gh(f'repos/{REPO}/releases/{rel["id"]}/assets?per_page=100&page={p}'); hay.update({a['name']: a for a in A}); p += 1
        if len(A) < 100: break
    for x in [a for a in hay.values() if a['state'] != 'uploaded']: gh('-X', 'DELETE', f'repos/{REPO}/releases/assets/{x["id"]}'); del hay[x['name']]  # se cortó a media subida
    falta = {h: r for h, _, r in L if h not in hay}; print(f'{nombre}: {len(L)} archivos, {len(falta)} por subir', flush=True)
    for h, r in falta.items(): sube(rel, h, RAIZ + r); time.sleep(.8)
    antes = set()
    if 'lista.txt' in hay: antes = set(re.findall('^[0-9a-f]{64}', subprocess.run(['gh', 'api', f'repos/{REPO}/releases/assets/{hay["lista.txt"]["id"]}', '-H', 'Accept: application/octet-stream'], capture_output=True, text=True).stdout, re.M)); gh('-X', 'DELETE', f'repos/{REPO}/releases/assets/{hay["lista.txt"]["id"]}')
    open('/tmp/lista.txt', 'w').write(texto); sube(rel, 'lista.txt', '/tmp/lista.txt'); usa = antes | {h for h, _, _ in L}; viejo = datetime.now(timezone.utc) - timedelta(days=DIAS)
    for nom, a in hay.items():  # lo de la versión anterior se conserva, por si alguien la está bajando
        if re.fullmatch('[0-9a-f]{64}', nom) and nom not in usa and datetime.fromisoformat(a['created_at'].replace('Z', '+00:00')) < viejo: gh('-X', 'DELETE', f'repos/{REPO}/releases/assets/{a["id"]}')
    if len(sys.argv) > 1: apk(sys.argv[1], nombre)
    print('listo')

def apk(ruta, nombre):
    """el release que ve la gente: el mismo enlace siempre, con el APK más nuevo"""
    cambio = git('log', '-1', '--format=%s').strip()
    if cambio.startswith('Merge '): cambio = (git('log', '-1', '--format=%b').strip() or cambio).splitlines()[0]  # al unir un pull request, su título
    cuerpo = TEXTO.format(nombre=nombre, cambio=cambio); NOM = 'PunosDeMedianoche.apk'
    rel = gh(f'repos/{REPO}/releases/tags/android', falla=False) or gh(f'repos/{REPO}/releases', '-f', 'tag_name=android', '-f', 'name=Puños de Medianoche para Android', '-f', 'make_latest=true', '-f', 'body=' + cuerpo)
    for a in rel['assets']:
        if a['name'] == 'nuevo.apk': gh('-X', 'DELETE', f'repos/{REPO}/releases/assets/{a["id"]}')
    n = sube(rel, 'nuevo.apk', ruta)  # primero sube y luego cambia de lugar, para que el enlace casi nunca falte
    for a in rel['assets']:
        if a['name'] == NOM: gh('-X', 'DELETE', f'repos/{REPO}/releases/assets/{a["id"]}')
    gh('-X', 'PATCH', f'repos/{REPO}/releases/assets/{n["id"]}', '-f', 'name=' + NOM); gh('-X', 'PATCH', f'repos/{REPO}/releases/{rel["id"]}', '-f', 'body=' + cuerpo)

if __name__ == '__main__': main()
