"""Lámina con las guardias de cada rival, de frente y de lado: taller/salida/guardias.jpg

    python3 guardias.py [tizon,lobo] [cerca|juego]
"""
import sys
import cv2, numpy as np
from juega import SALIDA, TODOS, Juego
RIV=sys.argv[1].split(',') if len(sys.argv)>1 else TODOS; CAM=sys.argv[2] if len(sys.argv)>2 else 'cerca'
W,H=420,500; j=Juego(W,H,cal='baja'); FI=[]
def inicia(r):
    j.js(f"(()=>{{const p=juego.api.prog();p.elegido='{'lobo' if r!='lobo' else 'momia'}';}})()"); j.pelea(r); j.js("juego.f.practica='libre';juego.f.R.espera=99;document.querySelector('#hud').style.opacity=0;document.querySelector('#mandos').style.opacity=0;document.querySelector('#capa').style.opacity=0"); j.paso(6.2)
def camara():
    if CAM=='juego': return
    j.js("""(()=>{const c=juego.api.cam,A=juego.f.aR;if(!c._u){c._u=c.update;c.update=function(dt,F){const h=A.headC(),b=A.belly(),q=window._lado||0,m=h.clone().lerp(b,.42),d=1.75*A.rig.k*A.rig.s;this.c.position.set(m.x+Math.sin(q)*d,m.y+.10,m.z+Math.cos(q)*d);this.c.up.set(0,1,0);this.c.lookAt(m.x,m.y,m.z);this.c.fov=42;this.c.updateProjectionMatrix()}}})()"""); j.js("juego.f.aJ.root.visible=false")
def foto(s):
    j.paso(.02); j.g.screenshot(path=SALIDA+'paso.jpg',type='jpeg',quality=93); im=cv2.imread(SALIDA+'paso.jpg'); cv2.putText(im,s,(8,22),cv2.FONT_HERSHEY_SIMPLEX,.6,(0,0,0),4); cv2.putText(im,s,(8,22),cv2.FONT_HERSHEY_SIMPLEX,.6,(255,255,255),1); return im
def guarda(z): j.js(f"(()=>{{const R=juego.f.R;R.guardia='{z}';R.zonaN=0;R.espera=99;R.bloq=0;juego.f.poseGuardia()}})()")
for r in RIV:
    inicia(r); camara(); fila=[]
    for z in ('alta','baja'):
        guarda(z); j.js("juego.f.tapaT=-1"); j.paso(1.0); fila.append(foto(f'{r} {z}')); j.js(f"juego.f.tapaZ='{z}';juego.f.tapaT=juego.f.t+9"); j.paso(.5); fila.append(foto(f'{r} {z} cubierto')); j.js("juego.f.tapaT=-1")
    if CAM!='juego':
        for z in ('alta','baja'):
            guarda(z); j.js(f"window._lado=1.15;juego.f.tapaZ='{z}';juego.f.tapaT=juego.f.t+9"); j.paso(1.0); fila.append(foto(f'{r} {z} lado')); j.js("juego.f.tapaT=-1")
        j.js("window._lado=0")
    FI.append(np.hstack(fila))
im=np.vstack(FI); s=min(1,2000/im.shape[1],2600/im.shape[0]); cv2.imwrite(SALIDA+'guardias.jpg',cv2.resize(im,None,fx=s,fy=s,interpolation=cv2.INTER_AREA),[1,90]); print('taller/salida/guardias.jpg'); j.fin()
