"""Tiras de gestos del marcador: assets/gestos_<monstruo>.webp, ocho caras de 128 px (la de Tizón sale de retrato_tizon.py)

    python3 gestos.py [lobo,momia]
"""
import base64, os, sys
import cv2, numpy as np
from juega import RAIZ, SALIDA, Juego
N=128; G=['foco','coraje','dolorL','burla','cansancio','ko','mareo','risa']
CF=dict(lobo=(8,1.898,.160,1.50),momia=(12,1.932,.112,1.25),galvano=(-12,1.998,.122,1.15),farol=(16,1.932,.142,1.25),vesperia=(14,1.962,.104,1.15),umbra=(12,2.318,.112,1.15)) # angulo, altura de la cara en reposo, medio cuadro, luz
j=Juego(400,400,cal='alta'); hojas=[]
for n in (sys.argv[1].split(',') if len(sys.argv)>1 else CF):
    an,dy,d,lz=CF[n]
    j.js(f"void juego.api.fichas('{n}')"); j.g.wait_for_function(f"juego.api.solo&&juego.api.solo.ch.name==='{n}'&&juego.api.arena.id==='{n}'",timeout=170000); j.paso(.1)
    j.js("""(()=>{const A=juego.api.solo,K=A.K,st={ly:.85,ry:.8,lx:.46,rx:-.46,spit:6,hyaw:0,hpit:0,hrol:0,pyaw:0,syaw:0,jaw:0};A.move=null;for(const k in st)A.stance[K[k]]=st[k];A.cur.set(A.stance);A.breath=0;A.wingT=.75;A.wings=.75;A.ch.cu.uTint.value.setRGB(1,1,1);for(let i=0;i<50;i++)A.update(.02);juego.api.arena.update(.02,900);const S=juego.api.arena.scene;window._v=[];const mio=o=>{for(let p=o;p;p=p.parent)if(p===A.root)return true;return false};S.traverse(o=>{if((o.isMesh||o.isPoints||o.isSprite||o.isInstancedMesh)&&o.visible&&!mio(o)){_v.push(o);o.visible=false}})})()""")
    fila=[]
    for g in G:
        lado=1 if an>0 else -1
        j.js(f"(()=>{{const A=juego.api.solo,c=A.cara;c.animo({{}});c.suelta();c.pp=9;c.pt=9;c.sx=c.sy=0;c.st=9;c.gesto('{g}',{{d:99,lado:{lado}}});A.ch.meshes.mascara_risa&&(A.ch.meshes.mascara_risa.visible={'false' if g in ('dolorL','cansancio','ko','mareo') else 'true'},A.ch.meshes.mascara_llanto.visible={'true' if g in ('dolorL','cansancio','ko','mareo') else 'false'});for(let i=0;i<34;i++)A.update(.02);A.cara.st=9}})()")
        b=j.g.evaluate("""([an,dy,d,lz])=>{const A=juego.api.solo,P=juego.api.pipe,C=juego.api.cam.c,h=A.world('head'),a=an*Math.PI/180,k=A.rig.k,H=A.ch.bones.head.userData.h;h.y+=(dy-H.y)*k;h.z+=.05*k;C.position.set(h.x+Math.sin(a)*2,h.y+.03,h.z+Math.cos(a)*2);C.fov=2*Math.atan(d*k/2)*180/Math.PI;C.aspect=1;C.updateProjectionMatrix();C.lookAt(h.x,h.y,h.z);C.updateMatrixWorld();P.fx.bars=0;const e0=P.fx.exp;P.render(juego.api.arena.scene,C,3);return document.querySelector('#lienzo').toDataURL('image/png')}""",[an,dy,d,lz])
        im=cv2.imdecode(np.frombuffer(base64.b64decode(b.split(',')[1]),np.uint8),1); im=cv2.resize(im,(N*2,N*2),interpolation=cv2.INTER_AREA); f=((im.astype(np.float32)/255)**(.70 if n=='lobo' else .88))*lz; f=f+(.22 if n=='lobo' else .2)*(f-cv2.GaussianBlur(f,(0,0),3)); g=f.mean(2,keepdims=True); f=np.clip((g+(f-g)*(1.35 if n=='lobo' else 1.1))*255,0,255).astype(np.uint8); fila.append(cv2.resize(f,(N,N),interpolation=cv2.INTER_AREA))
    j.js("for(const o of window._v)o.visible=true")
    t=np.hstack(fila); p=f'{RAIZ}assets/gestos_{n}.webp'; cv2.imwrite(p,t,[cv2.IMWRITE_WEBP_QUALITY,80]); print(n,os.path.getsize(p)); hojas.append(t)
cv2.imwrite(SALIDA+'gestos.png',np.vstack(hojas)); j.fin()
