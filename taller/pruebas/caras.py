"""Retratos de menú en assets/cara_<monstruo>.webp. Tizón usa retrato_tizon.py.

    python3 caras.py [lobo,momia]
"""
import base64, sys
import cv2, numpy as np
from juega import RAIZ, SALIDA, Juego
j=Juego(480,600,cal='alta'); hoja=[]
CF=dict(lobo=(.32,-.015,1.69,4,'{ly:1.05,ry:1.0,lx:.47,rx:-.47,spit:19,hyaw:-4,hpit:4,jaw:12}'),momia=(-.40,.03,1.42,3,'{ly:.95,ry:.9,lx:.36,rx:-.36,hyaw:8,hrol:9,jaw:14,spit:4}'),galvano=(.40,.02,1.62,5,'{ly:.95,ry:.9,lx:.46,rx:-.46,hyaw:-8,hpit:6,jaw:8}'),farol=(.50,.05,1.85,2,'{ly:.95,ry:.9,lx:.40,rx:-.40,hyaw:-14,hpit:-4,jaw:22,spit:18}'),vesperia=(-.38,.02,1.50,3,'{ly:.95,ry:.9,lx:.36,rx:-.36,hyaw:10,hpit:6,pyaw:-20,jaw:0}'),umbra=(.38,.07,1.68,4,'{ly:1.0,ry:.95,lx:.40,rx:-.40,hyaw:-8,hpit:8,hrol:-6}'))
for n in (sys.argv[1].split(',') if len(sys.argv) > 1 else CF):
    cx, dy, d, _, st = CF[n]
    j.js(f"juego.api.fichas('{n}')"); j.g.wait_for_function(f"juego.api.solo&&juego.api.solo.ch.name==='{n}'&&juego.api.arena.id==='{n}'",timeout=170000); j.paso(.1)
    b=j.g.evaluate("""([st,cx,dy,d])=>{st=eval('('+st+')');const A=juego.api.solo,P=juego.api.pipe,C=juego.api.cam.c,K=A.K;A.move=null;for(const k in st)A.stance[K[k]]=st[k];A.cur.set(A.stance);A.breath=0;A.wingT=.75;A.wings=.75;A.ch.cu.uTint.value.setRGB(1,1,1);const c=A.cara;c.animo({});c.suelta();c.pp=9;c.pt=9;c.sx=c.sy=0;c.st=9;for(let i=0;i<50;i++)A.update(.02);A.breath=1;juego.api.arena.update(.02,900);const h=A.headC();C.position.set(h.x+cx,h.y+dy,h.z+d);C.fov=24;C.aspect=480/600;C.updateProjectionMatrix();C.lookAt(h.x,h.y-.045,h.z);C.updateMatrixWorld();P.fx.bars=0;P.render(juego.api.arena.scene,C,3);return document.querySelector('#lienzo').toDataURL('image/png')}""",[st,cx,dy,d])
    im=cv2.imdecode(np.frombuffer(base64.b64decode(b.split(',')[1]),np.uint8),1); im=cv2.resize(im,(480,600),interpolation=cv2.INTER_AREA); cv2.imwrite(f'{RAIZ}assets/cara_{n}.webp',im,[cv2.IMWRITE_WEBP_QUALITY,82]); hoja.append(im)
cv2.imwrite(SALIDA+'caras.png',np.hstack(hoja)); j.fin()
