"""Retrato y tira de gestos de Tizón, que lleva la cara en la mano.

    python3 retrato_tizon.py [cara|gestos|todo]
"""
import base64, os, sys
import cv2, numpy as np
from juega import RAIZ, Juego
Q=sys.argv[1] if len(sys.argv)>1 else 'todo'; j=Juego(480,600,cal='alta'); A=RAIZ+'assets/'
j.js("void juego.api.fichas('tizon')"); j.g.wait_for_function("juego.api.solo&&juego.api.solo.ch.name==='tizon'&&juego.api.arena.id==='tizon'",timeout=170000); j.paso(.1)
def shot(): return j.g.evaluate("()=>{const P=juego.api.pipe,C=juego.api.cam.c;P.fx.bars=0;P.render(juego.api.arena.scene,C,3);return document.querySelector('#lienzo').toDataURL('image/png')}")
def deco(b): return cv2.imdecode(np.frombuffer(base64.b64decode(b.split(',')[1]),np.uint8),1)
if Q in ('cara','todo'):
    j.js("""(()=>{const A=juego.api.solo,C=juego.api.cam.c,K=A.K,st={lx:.34,ly:1.60,lz:.47,le:50,lr:20,cal:1,rx:-.30,ry:1.24,rz:.36,spit:2,pyaw:-10,syaw:-6,hyaw:-4,hpit:4,hrol:-8,jaw:4};A.move=null;for(const k in st)A.stance[K[k]]=st[k];A.cur.set(A.stance);A.breath=0;A.ch.cu.uTint.value.setRGB(1,1,1);if(A.cara){A.cara.animo({});A.cara.suelta();A.cara.gesto('risa',{d:99})}A.jin.gi=2.9;A.jin.vis=1;for(let i=0;i<70;i++)A.update(.02);A.jin.fl=.7;juego.api.arena.update(.02,900);const h=A.headC();C.position.set(h.x+.10,h.y+.05,h.z+1.95);C.fov=24;C.aspect=480/600;C.updateProjectionMatrix();C.lookAt(h.x-.035,h.y+.045,h.z);C.updateMatrixWorld();A.update(.016)})()""")
    im=cv2.resize(deco(shot()),(480,600),interpolation=cv2.INTER_AREA); cv2.imwrite(A+'cara_tizon.webp',im,[cv2.IMWRITE_WEBP_QUALITY,82]); print('cara',os.path.getsize(A+'cara_tizon.webp'))
if Q in ('gestos','todo'):
    N=128; G=['foco','coraje','dolorL','burla','cansancio','ko','mareo','risa']; fila=[]
    j.js("""(()=>{const A=juego.api.solo,K=A.K,S=juego.api.arena.scene,q=A.jin;q.vis=1;A.move=null;const st={lx:.44,ly:1.60,lz:.55,le:50,lr:20,cal:1,rx:-.46,ry:.9,rz:.2,spit:0,pyaw:0,syaw:0,hyaw:0,hpit:0,hrol:0,jaw:0};for(const k in st)A.stance[K[k]]=st[k];A.cur.set(A.stance);A.breath=0;for(const a of q.aros){a.on=0;a.t=9;a.s=0;a.k=0}q.esp=null;q.cue.material.uniforms.k.value=0;q.ganas=0;for(const k in A.ch.meshes)if(!/^(cabeza|mandibula|ascua|ojo[LR]|parpados)/.test(k))A.ch.meshes[k].visible=false;const mio=o=>{for(let p=o;p;p=p.parent)if(p===A.root||p===q.g)return true;return false};S.traverse(o=>{if((o.isMesh||o.isPoints||o.isSprite||o.isInstancedMesh)&&o.visible&&!mio(o))o.visible=false})})()""")
    for g in G:
        j.js("""((g)=>{const A=juego.api.solo,c=A.cara,C=juego.api.cam.c,q=A.jin;c.animo({});c.suelta();c.pp=9;c.pt=9;c.sx=c.sy=0;c.st=9;c.gesto(g,{d:99,lado:1});for(let i=0;i<34;i++)A.update(.02);c.st=9;q.fl=({coraje:.9,risa:1.0,foco:.30,burla:.4})[g]||0;A.update(.001);for(const k of ['herraduraL','herraduraR'])A.ch.meshes[k].visible=false;const h=A.headC(),a=12*Math.PI/180;C.position.set(h.x+Math.sin(a)*2,h.y+.03,h.z+Math.cos(a)*2);C.fov=2*Math.atan(.205*A.rig.k/2)*180/Math.PI;C.aspect=1;C.updateProjectionMatrix();C.lookAt(h.x,h.y+.022,h.z);C.updateMatrixWorld()})('%s')"""%g)
        im=cv2.resize(deco(shot()),(N*2,N*2),interpolation=cv2.INTER_AREA); f=((im.astype(np.float32)/255)**.82)*1.25; f=f+.2*(f-cv2.GaussianBlur(f,(0,0),3)); f=np.clip(f*255,0,255).astype(np.uint8); fila.append(cv2.resize(f,(N,N),interpolation=cv2.INTER_AREA))
    t=np.hstack(fila); cv2.imwrite(A+'gestos_tizon.webp',t,[cv2.IMWRITE_WEBP_QUALITY,80]); print('gestos',os.path.getsize(A+'gestos_tizon.webp'))
j.fin()
