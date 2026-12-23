"""Carpetas del taller, contadas desde la raíz del repositorio."""
import os
MODELOS = os.path.dirname(os.path.abspath(__file__)) + '/'
RAIZ = os.path.abspath(MODELOS + '../..') + '/'
ASSETS = RAIZ + 'assets/'
ARENAS = MODELOS + 'arenas/'                       # planos que saca arenas.py antes de pasar a assets/
SALIDA = RAIZ + 'taller/salida/'                   # fotos de prueba y archivos de paso
MPFB = os.environ.get('MPFB', RAIZ + 'taller/externo/mpfb2') + '/src/mpfb/data/'
for _d in (ARENAS, SALIDA): os.makedirs(_d, exist_ok=True)
