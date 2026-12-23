"""Pasa las mallas .mon a los .json que carga el juego: python3 mon2json.py tizon caballo"""
import base64,sys
from rutas import ASSETS as A
for n in sys.argv[1:]: b=open(A+n+'.mon','rb').read(); open(A+n+'.json','w').write('{"malla":"'+base64.b64encode(b).decode()+'"}')
