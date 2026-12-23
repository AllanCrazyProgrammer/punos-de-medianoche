"""El entrenamiento de principio a fin y levantarse de la lona, con eventos de dedo reales.

    python3 entrenamiento.py [390x780] [botones|gestos] [zurdo: 0|1] [monstruo]
"""
import sys
import cv2, numpy as np
from juega import SALIDA, Juego
sys.argv+=['390x780','botones'][len(sys.argv)-1:]
W,H=(int(x) for x in sys.argv[1].split('x')); modo=sys.argv[2]; zur=int(sys.argv[3]) if len(sys.argv)>3 else 0; yo=sys.argv[4] if len(sys.argv)>4 else 'lobo'
j=Juego(W,H,touch=True,cal='baja'); S=[]
def f(): j.foto(SALIDA+'paso.png'); S.append(cv2.imread(SALIDA+'paso.png'))
j.js(f"(()=>{{const p=juego.api.prog();p.elegido='{yo}';p.aj.man.modo='{modo}';p.aj.man.zur={zur};juego.man.acomoda()}})()")
j.trae(_C='golpes.COMBOS')
j.js("""(()=>{let id=100;const L=document.querySelector('#lienzo'),ev=(o,k,i,x,y)=>o.dispatchEvent(new PointerEvent(k,{pointerId:i,clientX:x,clientY:y,bubbles:true,cancelable:true,pointerType:'touch'})),w=t=>new Promise(r=>setTimeout(r,t));
 const G={jab:[1,0,0],gancho:[1,70,0],cuerpo:[1,0,70],upper:[1,0,-70],izq:[0,-70,0],der:[0,70,0],abajo:[0,0,70],tecnica:[0,0,-70],poder:[0,0,-70]};
 window.dedo=(a)=>{const m=juego.api.prog().aj.man;if(m.modo!=='gestos'){const b=document.querySelector(`#mandos [data-a=${a}]`),q=juego.man.P[a],i=++id,el=document.elementFromPoint(q.x,q.y);if(!el||el.closest('button')!==b){window._tapado=(window._tapado||'')+a+' ';}ev(b,'pointerdown',i,q.x,q.y);ev(b,'pointerup',i,q.x,q.y);return}
  const g=G[a],lado=g[0]!==(m.zur?1:0)?0:1,x=innerWidth*((g[0]===1)!==!!m.zur?.78:.22),y=innerHeight*.6,i=++id;ev(L,'pointerdown',i,x,y);if(g[1]||g[2])for(let k=1;k<=5;k++)ev(L,'pointermove',i,x+g[1]*k/5,y+g[2]*k/5);ev(L,'pointerup',i,x+g[1],y+g[2])};
 window.cubre=async v=>{const m=juego.api.prog().aj.man;if(m.modo!=='gestos'){const b=document.querySelector('#mandos [data-a=guardia]'),q=juego.man.P.guardia;ev(b,v?'pointerdown':'pointerup',77,q.x,q.y);return}const x=innerWidth*(m.zur?.78:.22),y=innerHeight*.6;ev(L,v?'pointerdown':'pointerup',77,x,y);if(v)await w(75)}})()""")
j.js("juego.api.entrena()"); j.g.wait_for_function("juego.f!==null",timeout=170000); j.paso(1); j.g.wait_for_timeout(500); f()
bot="""async(n)=>{const P=juego.api.pipe,r=P.render;P.render=()=>{};const A=window.dedo;let last=-1,g0=0;const out=[];
 for(let k=0;k<n;k++){const f=juego.f,g=document.querySelector('#guia b').textContent,R=f.R,J=f.J;if(g!==last){out.push((k/60).toFixed(0)+'s '+g+' «'+document.querySelector('#guia span').textContent+'»');last=g;if(g===window._hasta)break;if(g==='Listo para el ring')break}
  const libre=J.estado==='libre';const falta=R.estado==='aviso'?R.atk.w*R.wk-R.t:9;
  if(g==='Dale con el jab'&&libre&&k%25===0)A('jab');
  if(g==='Ahora abajo'&&libre&&k%25===0)A('cuerpo');
  if(g==='Esquiva el directo'&&R.estado==='golpea'&&libre)A('der');
  if(g.startsWith('Ag')&&R.estado==='golpea'&&libre)A('abajo');
  if(g==='Haz una parada'){if(R.estado==='golpea'&&libre&&!g0){await cubre(true);g0=k||1}else if(g0&&k-g0>24){await cubre(false);g0=0}}
  if(g==='Contragolpea'){if(g0){await cubre(false);g0=0} if(R.estado==='aviso'&&falta<.30&&libre)A('jab')}
  if(g==='Haz un combo'&&k%16===0){const c=_C[f.idJ][0].s;window._q=window._q||0;A(c[window._q%c.length]);window._q++}
  if(g==='Suelta el poder'&&libre&&k%40===0)A('poder');
  juego.avanza(1/60);} P.render=r;juego.avanza(1/60);return out}"""
j.js("window._hasta='Haz un combo'"); r=j.g.evaluate(bot,60*70); j.paso(.4); j.g.wait_for_timeout(400); f(); j.js("window._hasta=0"); r+=j.g.evaluate(bot,60*40)[1:]; print('\n'.join(r)); print('termina:',r[-1].endswith('gustes.»'),'tapados:',j.js("window._tapado||'ninguno'"))
j.js("document.querySelector('#gSalir').click()"); j.paso(.5); j.g.wait_for_timeout(300)
# caida: tocar rapido para levantarse
j.js("juego.api.prepara('galvano')"); j.g.wait_for_function("juego.f!==null&&!juego.f.practica",timeout=170000); j.paso(5.2); j.js("juego.f.J.hp=1;juego.f.R.espera=0"); 
for k in range(40):
    j.paso(.5)
    if j.js("juego.f.fase")=='cuentaJ': break
print('fase',j.js("juego.f.fase"),'texto:',j.js("document.querySelector('#lvT').textContent")); j.paso(.8); f()
for k in range(90):
    j.js("dedo('jab')"); j.paso(.09)
    if j.js("juego.f.fase")!='cuentaJ': break
print('tras tocar',k+1,'veces:',j.js("juego.f.fase"),'vida',j.js("juego.f.J.hp|0")); j.paso(.8); f()
while len(S)%4: S.append(np.zeros_like(S[0]))
im=np.hstack(S) if H>W else np.vstack([np.hstack(S[:2]),np.hstack(S[2:4])]); s=min(1,1650/im.shape[1]); cv2.imwrite(f'{SALIDA}entrenamiento_{modo}_{W}.png',cv2.resize(im,None,fx=s,fy=s,interpolation=cv2.INTER_AREA)); print('fallas',len(j.errores())); j.fin()
