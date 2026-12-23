"""Mide cada paquete y actualiza js/pesos.js, para que la barra de carga muestre avance real."""
import os,glob,json
from rutas import ASSETS as A, RAIZ
MON=('lobo','momia','galvano','farol','vesperia','umbra','tizon'); t=os.path.getsize; k={}
for n in MON:
    f=[A+n+'.json']+glob.glob(A+n+'_*.webp')+([A+'ojo_'+n+'.webp'] if os.path.exists(A+'ojo_'+n+'.webp') else []); k[n]=sum(map(t,f))//1024
    k['arena_'+n]=sum(t(A+x+n+'.webp') for x in('arena_','env_','lona_') if os.path.exists(A+x+n+'.webp'))//1024
k['tizon']+=sum(map(t,[A+'caballo.json']+glob.glob(A+'caballo_*.webp')))//1024
k['comun']=sum(t(A+x) for x in('fx.webp','mechon.webp','lona_n.webp','mechon_largo.webp'))//1024
open(RAIZ+'js/pesos.js','w').write('// Peso de cada paquete en KB, para que la barra de carga muestre avance real\nexport const PESOS = '+json.dumps(k)+';\n'); print(k)
