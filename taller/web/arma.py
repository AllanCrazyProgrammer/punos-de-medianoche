"""Arma la página web pública del juego en una carpeta. Lo corre GitHub Actions con cada cambio en main (.github/workflows/pagina.yml).

    python3 taller/web/arma.py carpeta

Lleva los mismos archivos que la aplicación. A index.html le agrega el ícono, la tarjeta que se ve al compartir el enlace y el
número de versión de cada módulo, para que el navegador nunca mezcle archivos viejos con nuevos.
"""
import json, os, re, shutil, sys
AQUI = os.path.dirname(os.path.abspath(__file__)) + '/'
sys.path.insert(0, AQUI + '../../android')
from lista import RAIZ, lista
CASA = 'https://allancrazyprogrammer.github.io/punos-de-medianoche/'
NOMBRE, DICE = 'Puños de Medianoche', 'Boxeo de monstruos en 3D. Juega gratis en tu celular o computadora, sin instalar nada.'
FICHA = {'name': NOMBRE, 'short_name': 'Puños', 'description': DICE, 'lang': 'es', 'start_url': './', 'scope': './', 'display': 'fullscreen', 'background_color': '#0a080d', 'theme_color': '#0a080d',
         'icons': [{'src': 'web/icono-192.png', 'sizes': '192x192', 'type': 'image/png'}, {'src': 'web/icono-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any'}, {'src': 'web/icono-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]}
CABEZA = f'''<meta name="description" content="{DICE}">
<link rel="canonical" href="{CASA}">
<link rel="icon" href="web/icono-192.png" sizes="192x192">
<link rel="apple-touch-icon" href="web/icono-180.png">
<link rel="manifest" href="manifest.webmanifest">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Puños">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta property="og:type" content="website">
<meta property="og:locale" content="es_MX">
<meta property="og:url" content="{CASA}">
<meta property="og:title" content="{NOMBRE}">
<meta property="og:description" content="{DICE}">
<meta property="og:image" content="{CASA}web/portada.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
'''

def cambia(t, viejo, nuevo):
    if t.count(viejo) != 1: sys.exit(f'index.html cambió: esperaba una sola vez {viejo}')
    return t.replace(viejo, nuevo)

def main():
    S = os.path.abspath(sys.argv[1]) + '/'; _, nombre, L, _ = lista(); v = nombre.split()[-1]
    for _, _, r in L: os.makedirs(os.path.dirname(S + r), exist_ok=True); shutil.copy(RAIZ + r, S + r)
    os.makedirs(S + 'web', exist_ok=True)
    for r in os.listdir(AQUI):
        if r.endswith(('.png', '.jpg')): shutil.copy(AQUI + r, S + 'web/' + r)
    json.dump(FICHA, open(S + 'manifest.webmanifest', 'w', encoding='utf-8'), ensure_ascii=False)
    t = open(S + 'index.html', encoding='utf-8').read(); mapa = re.search(r'<script type="importmap">(.*?)</script>', t); M = json.loads(mapa[1])
    M['imports'].update({'./' + r: f'./{r}?v={v}' for _, _, r in L if re.fullmatch(r'js/.*\.js', r)})
    t = cambia(t, mapa[0], '<script type="importmap">' + json.dumps(M) + '</script>')
    t = cambia(t, 'src="js/main.js"', f'src="js/main.js?v={v}"'); t = cambia(t, 'href="css/juego.css"', f'href="css/juego.css?v={v}"'); t = cambia(t, '</head>', CABEZA + '</head>')
    open(S + 'index.html', 'w', encoding='utf-8').write(t); print(f'{S}: {len(L)} archivos, {nombre}')

if __name__ == '__main__': main()
