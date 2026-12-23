"""Abre el juego en tu computadora.

    python3 taller/servidor.py            solo en esta computadora
    python3 taller/servidor.py --red      también para el celular, en la misma red Wi-Fi
"""
import functools, http.server, os, socket, sys

RAIZ = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + '/..')
RED = '--red' in sys.argv; PUERTO = next((int(a) for a in sys.argv[1:] if a.isdigit()), 8000)

class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self): self.send_header('Cache-Control', 'no-store'); super().end_headers()  # siempre la versión más nueva
    def log_message(self, *a): pass
H.extensions_map.update({'.js': 'text/javascript', '.webp': 'image/webp', '.woff2': 'font/woff2'})

def ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try: s.connect(('10.255.255.255', 1)); return s.getsockname()[0]
    except OSError: return '127.0.0.1'
    finally: s.close()

if __name__ == '__main__':
    s = http.server.ThreadingHTTPServer(('' if RED else '127.0.0.1', PUERTO), functools.partial(H, directory=RAIZ))
    print(f'Juego en http://localhost:{PUERTO}' + (f'\nEn el celular: http://{ip()}:{PUERTO}' if RED else '') + '\nCtrl+C para cerrar', flush=True)
    try: s.serve_forever()
    except KeyboardInterrupt: print()
