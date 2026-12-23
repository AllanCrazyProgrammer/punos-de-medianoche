"""Botones y gestos con eventos de dedo reales.

    python3 toques.py [390x780]
"""
import sys, time
import cv2, numpy as np
from juega import SALIDA, Juego
W,H=(int(x) for x in (sys.argv[1] if len(sys.argv)>1 else '390x780').split('x')); j=Juego(W,H,cal='baja',touch=True); cdp=j.c.new_cdp_session(j.g); mal=[]
def t(tipo,pts): cdp.send('Input.dispatchTouchEvent',{'type':tipo,'touchPoints':[{'x':x,'y':y,'id':i} for i,x,y in pts]})
def toca(x,y,ms=40): t('touchStart',[(1,x,y)]); time.sleep(ms/1000); t('touchEnd',[])
def desliza(x,y,dx,dy,n=5,ms=12,suelta=True):
    t('touchStart',[(1,x,y)])
    for k in range(1,n+1): time.sleep(ms/1000); t('touchMove',[(1,x+dx*k/n,y+dy*k/n)])
    if suelta: t('touchEnd',[])
def log(): time.sleep(.05); r=j.js("(()=>{const r=window._L||[];window._L=[];return r})()"); return ' '.join(r)
def espera(n,ok,got): mal.append(n) if ok!=got else None; print('  ','bien' if ok==got else 'MAL ',n,'->',got if ok==got else f'{got!r} (esperaba {ok!r})')
def pelea(r='momia'):
    j.pelea(r); j.js("juego.f.R.espera=99"); j.paso(5.4)
    j.js("(()=>{const f=juego.f,o=f.input.bind(f);window._L=[];f.input=(a,d=true)=>{window._L.push(a+(d?'+':'-'));o(a,d)}})()")
pelea(); print('botones',W,H)
for a in ('guardia','izq','der','abajo','jab','gancho','cuerpo','upper','tecnica','poder'):
    x,y=j.js(f"(()=>{{const r=document.querySelector('[data-a={a}]').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}})()"); toca(x,y); espera(a,f'{a}+ {a}-',log())
x,y,d=j.js("(()=>{const q=juego.man.P.jab;return [q.x,q.y,q.d]})()"); toca(x-d*.60,y); espera('jab por fuera del circulo','jab+ jab-',log())
a=j.js("(()=>{const q=juego.man.P;return [q.guardia.x,q.guardia.y,q.izq.x,q.izq.y]})()"); t('touchStart',[(1,a[0],a[1])]); time.sleep(.05); t('touchMove',[(1,(a[0]+a[2])/2,(a[1]+a[3])/2)]); time.sleep(.03); t('touchMove',[(1,a[2],a[3])]); time.sleep(.03); t('touchEnd',[]); espera('resbala guardia a esquiva','guardia+ guardia- izq+ izq-',log())
toca(W*.5,H*.40); espera('toque en la pantalla','jab+ jab-',log()); desliza(W*.5,H*.4,60,0); espera('deslizar en la pantalla','der+ der-',log())
j.foto(SALIDA+'toques1.png'); j.js("juego.api.prog().visto=9;juego.man.acomoda()"); j.foto(SALIDA+'toques2.png')
print('gestos'); j.js("juego.api.prog().aj.man.modo='gestos';juego.man.acomoda();juego.man.muestraZonas()"); j.g.wait_for_timeout(600); j.foto(SALIDA+'toques3.png'); iz,de,y=W*.22,W*.78,H*.62
toca(de,y); espera('toque derecho','jab+ jab-',log()); toca(de,y,200); espera('toque largo derecho','jab+ jab-',log())
for n,dx,dy,ok in (('derecha a la izquierda',-70,4,'gancho+ gancho-'),('derecha a la derecha',70,-5,'gancho+ gancho-'),('derecha abajo',6,80,'cuerpo+ cuerpo-'),('derecha arriba',-8,-90,'upper+ upper-')): desliza(de,y,dx,dy); espera(n,ok,log())
for n,dx,dy,ok in (('izquierda a la izquierda',-60,3,'izq+ izq-'),('izquierda a la derecha',60,3,'der+ der-'),('izquierda abajo',3,80,'abajo+ abajo-'),('izquierda arriba',3,-80,'tecnica+ tecnica-')): desliza(iz,y,dx,dy,4,8); espera(n,ok,log())
j.js("juego.f.J.furia=3"); desliza(iz,y,3,-80,4,8); espera('izquierda arriba con furia llena','poder+ poder-',log()); j.js("juego.f.J.furia=0")
t('touchStart',[(1,iz,y)]); time.sleep(.16); r1=log(); j.foto(SALIDA+'toques4.png'); t('touchEnd',[]); espera('mantener izquierda','guardia+ | guardia-',r1+' | '+log())
j.g.evaluate("""async ([iz,de,y])=>{const L=document.elementFromPoint(iz,y),R=document.elementFromPoint(de,y),e=(o,k,id,x)=>o.dispatchEvent(new PointerEvent(k,{pointerId:id,clientX:x,clientY:y,bubbles:true,pointerType:'touch'})),w=t=>new Promise(r=>setTimeout(r,t));e(L,'pointerdown',41,iz);await w(150);e(R,'pointerdown',42,de);await w(60);e(R,'pointerup',42,de);await w(90);e(L,'pointerup',41,iz)}""",[iz,de,y]); espera('guardia y jab con los dos pulgares','guardia+ jab+ jab- guardia-',log())
t('touchStart',[(1,iz,y)]); time.sleep(.10); [ (t('touchMove',[(1,iz+k*16,y)]),time.sleep(.01)) for k in range(1,5)]; time.sleep(.05); t('touchEnd',[]); espera('de guardia a esquiva','guardia+ der+ der- guardia-',log())
t('touchStart',[(1,de,y)]); [ (t('touchMove',[(1,de+k*14,y)]),time.sleep(.012)) for k in range(1,6)]; time.sleep(.13); [ (t('touchMove',[(1,de+70,y+k*16)]),time.sleep(.012)) for k in range(1,6)]; t('touchEnd',[]); espera('encadenar sin levantar','gancho+ gancho- cuerpo+ cuerpo-',log())
desliza(de,y,-150,6,14,9); espera('deslizada larga cuenta una vez','gancho+ gancho-',log())
j.js("juego.api.prog().aj.man.zur=1;juego.man.acomoda()"); toca(iz,y); espera('zurdo: toque izquierdo','jab+ jab-',log()); desliza(de,y,60,3,4,8); espera('zurdo: esquiva con la derecha','der+ der-',log()); j.js("juego.api.prog().aj.man.zur=0;juego.man.acomoda()")
mal+=j.errores(); print('fallas',len(mal),mal or ''); S=[cv2.imread(f'{SALIDA}toques{k}.png') for k in (1,2,3,4)]; im=np.hstack(S) if H>W else np.vstack([np.hstack(S[:2]),np.hstack(S[2:])]); s=min(1,1700/im.shape[1]); cv2.imwrite(SALIDA+'toques.png',cv2.resize(im,None,fx=s,fy=s,interpolation=cv2.INTER_AREA)); j.fin(); sys.exit(bool(mal))
