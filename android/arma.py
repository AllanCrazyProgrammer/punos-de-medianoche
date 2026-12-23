"""Arma el APK con el juego dentro. Todo sale de los paquetes de Ubuntu; no hace falta el SDK de Google ni Android Studio.

    sudo apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java openjdk-21-jdk-headless
    FIRMA=... python3 android/arma.py PunosDeMedianoche.apk

FIRMA es la llave privada (PKCS8 en base64) que va con certificado.pem; en GitHub es un secreto del repositorio. Sin ella usa una llave de prueba y deja abierta la inspección del WebView, que usan las pruebas. Android solo deja instalar encima si la llave es la misma, así que el del release siempre lleva la buena.
"""
import base64, glob, os, shutil, subprocess, sys, tempfile, zipfile
from lista import RAIZ, lista
CODIGO, NOMBRE = 1, '1.0'  # subirlos cuando cambie la aplicación; para cambios del juego no hace falta
AQUI, JAR = RAIZ + 'android/', os.environ.get('ANDROID_JAR', '/usr/lib/android-sdk/platforms/android-23/android.jar')
hace = lambda *a: subprocess.run([str(x) for x in a], check=True)

def main():
    sal = os.path.abspath(sys.argv[1]); T = tempfile.mkdtemp() + '/'; J = T + 'assets/juego/'; _, nombre, L, texto = lista()
    for _, _, r in L: os.makedirs(os.path.dirname(J + r), exist_ok=True); shutil.copy(RAIZ + r, J + r)
    open(J + 'lista.txt', 'w').write(texto)
    fuentes = lambda d: glob.glob(AQUI + d + '/**/*.java', recursive=True); os.makedirs(T + 'extra'); os.makedirs(T + 'clases')
    hace('javac', '-nowarn', '-source', 8, '-target', 8, '-bootclasspath', JAR, '-encoding', 'UTF-8', '-d', T + 'extra', *fuentes('compila'))
    hace('javac', '-nowarn', '-source', 8, '-target', 8, '-bootclasspath', JAR + ':' + T + 'extra', '-encoding', 'UTF-8', '-d', T + 'clases', *fuentes('src'))
    hace('dalvik-exchange', '--dex', '--min-sdk-version=24', '--output=' + T + 'classes.dex', T + 'clases')
    hace('aapt', 'package', '-f', '-M', AQUI + 'AndroidManifest.xml', '-S', AQUI + 'res', '-A', T + 'assets', '-I', JAR, '--version-code', CODIGO, '--version-name', NOMBRE + ' (' + nombre + ')', '-0', 'webp', '-0', 'mp3', '-0', 'woff2', '-0', 'arsc', *([] if os.environ.get('FIRMA', '').strip() else ['--debug-mode']), '-F', T + 'crudo.apk')
    with zipfile.ZipFile(T + 'crudo.apk', 'a', zipfile.ZIP_DEFLATED) as z: z.write(T + 'classes.dex', 'classes.dex')
    hace('zipalign', '-f', '-p', 4, T + 'crudo.apk', T + 'liso.apk'); llave = os.environ.get('FIRMA', '').strip(); cert = AQUI + 'certificado.pem'
    if llave: open(T + 'llave.pk8', 'wb').write(base64.b64decode(llave))
    else: cert = T + 'prueba.pem'; hace('openssl', 'req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-days', 10000, '-subj', '/CN=Prueba', '-keyout', T + 'k.pem', '-out', cert); hace('openssl', 'pkcs8', '-topk8', '-nocrypt', '-in', T + 'k.pem', '-outform', 'DER', '-out', T + 'llave.pk8')
    hace('apksigner', 'sign', '--key', T + 'llave.pk8', '--cert', cert, '--min-sdk-version', 24, '--v4-signing-enabled', 'false', '--out', sal, T + 'liso.apk'); shutil.rmtree(T)
    hace('apksigner', 'verify', '--print-certs', sal); print(f'{sal}: {os.path.getsize(sal) / 1048576:.1f} MB, juego {nombre}, {"llave buena" if llave else "llave de PRUEBA"}')

if __name__ == '__main__': main()
