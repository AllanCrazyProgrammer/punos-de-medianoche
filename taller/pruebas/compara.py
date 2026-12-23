"""La misma pelea, con la misma suerte, en dos copias del juego: sirve para saber si un cambio movió algo que no debía.

    python3 compara.py carpeta_anterior [lobo-momia,farol-vesperia]
"""
import os, sys
import cv2, numpy as np
from juega import SALIDA, Juego, direccion, sirve
if len(sys.argv)<2: sys.exit(__doc__)
ANTES=sirve(os.path.abspath(sys.argv[1])); PARES=[p.split('-') for p in (sys.argv[2] if len(sys.argv)>2 else 'lobo-momia,farol-vesperia').split(',')]
SEM="(()=>{let s=12345;window._sem=v=>{s=v>>>0};Math.random=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}})()"
PLAN=[(.3,'jab'),(.9,'jab'),(1.4,'gancho'),(2.0,'izq'),(2.8,'cuerpo'),(3.2,'cuerpo'),(3.7,'upper'),(4.6,'abajo'),(5.4,'jab'),(5.7,'gancho'),(6.1,'cuerpo'),(6.5,'upper'),(7.6,'der'),(8.4,'tecnica'),(10.2,'poder')]
def corre(url,a,b):
    j=Juego(480,420,cal='baja',url=url)
    j.js(SEM); j.js(f"(()=>{{const p=juego.api.prog();p.elegido='{a}';}})()"); j.pelea(b); j.js("_sem(777);juego.f.J.furia=3;0"); j.paso(6.0); t=0; F=[]; N=[]
    j.js("juego.f.J.furia=3")
    for q,(x,ac) in enumerate(PLAN):
        j.paso(x-t); t=x; j.js(f"juego.api.manda('{ac}',true);juego.api.manda('{ac}',false)"); j.paso(.12); t+=.12; j.g.screenshot(path=SALIDA+'paso.jpg',type='jpeg',quality=90); F.append(cv2.imread(SALIDA+'paso.jpg')); N.append(j.js("(()=>{const f=juego.f;return [f.fase,f.J.estado,f.R.estado,+f.J.hp.toFixed(3),+f.R.hp.toFixed(3),+f.aR.headC().x.toFixed(4),+f.aR.headC().y.toFixed(4),+f.aJ.handPos('L').y.toFixed(4)].join()})()"))
    j.fin(); return F,N
filas=[]
for a,b in PARES:
    A,NA=corre(ANTES,a,b); B,NB=corre(direccion(),a,b); mal=[(i,x,y) for i,(x,y) in enumerate(zip(NA,NB)) if x!=y]; d=[float(np.abs(x.astype(int)-y).mean()) for x,y in zip(A,B)]
    print(a,b,'IGUAL' if not mal else f'{len(mal)} DISTINTOS',[round(x,2) for x in d]); 
    for m in mal[:2]: print('   ',m)
    i=int(np.argmax(d)); filas.append(np.hstack([A[i],B[i]]))
cv2.imwrite(SALIDA+'compara.jpg',np.vstack(filas),[1,88]); print('las que más cambiaron: taller/salida/compara.jpg')
