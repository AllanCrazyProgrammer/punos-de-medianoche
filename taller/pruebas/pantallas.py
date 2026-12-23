"""Pelea del día, noche sin fin, pausas y premios, con toques de verdad; revisa que los botones quepan.

    python3 pantallas.py [390x700]
"""
import json, sys
from juega import Juego
w,h=(int(x) for x in (sys.argv[1] if len(sys.argv)>1 else '390x700').split('x'))
LS={'abiertos':['lobo','momia'],'vence':{'lobo':{'momia':1}},'mejor':{},'elegido':'lobo','visto':2,'aj':{'cal':'baja','mus':0,'son':0,'vibra':0}}
j=Juego(w,h,touch=True,cal='baja',ls=json.dumps(LS)); g=j.g
def ve(s,t=60000): g.wait_for_selector(s,timeout=t); j.paso(.4,.05); return g.inner_text(s).replace('\n',' ')
def dentro():  # todos los botones de la pantalla caben
    m=j.js("()=>[...document.querySelectorAll('#pant button')].filter(b=>{const r=b.getBoundingClientRect(),c=b.closest('.cmp,.asp,.tira,ol,.caja');return r.width&&!c&&(r.bottom>innerHeight+1||r.right>innerWidth+1||r.top<-1||r.left<-1)}).map(b=>b.textContent)"); return 'FUERA '+str(m) if m else 'cabe'
def pelea(): g.wait_for_function("juego.f&&juego.pan==='pelea'&&juego.f.fase!=='fin'",timeout=170000); j.js("()=>{let t=0;const P=juego.api.pipe,r=P.render;P.render=()=>{};while(juego.f.fase!=='pelea'&&t<25){juego.avanza(1/60);t+=1/60}P.render=r}")
def gana():  # derriba de verdad con un gancho
    j.js("()=>{const f=juego.f;f.R.caidas=f.rg.caidasR-1;f.R.hp=1;f.R.inv=0;f.R.estado='abierto';f.R.abierto=9;f.R.golpes=9;f.R.rev=0;juego.api.manda('gancho',true)}"); j.paso(16)
print('titulo:',ve('.tit .ops'),dentro()); g.tap('#oD'); print('dia:',ve('.dia .info'),dentro())
g.tap('#bC'); print('elige:',ve('.fic #bU'),dentro()); g.tap('.car[data-c=momia]'); g.wait_for_function("document.querySelector('.fic h2').textContent==='Neferkal'"); g.wait_for_timeout(300); print(' boton',g.inner_text('#bU')); g.tap('#bU'); print('dia:',ve('.dia .con'),'| rival',g.inner_text('.dia .tt'))
g.tap('#b1'); pelea(); print('pelea',j.js("juego.f.idJ+' contra '+juego.f.idR+' '+juego.f.modo+' '+JSON.stringify(juego.f.op.reglas)")); g.tap('#bPausa'); print('pausa:',ve('.pau'),dentro()); g.tap('#b3'); print('sale a:',ve('.dia h2')); g.tap('#b1'); pelea(); gana(); print('fin dia:',ve('.fin'),dentro()); g.tap('#b1'); print('premio:',ve('.pre'),dentro()); g.wait_for_timeout(1200); g.tap('#b1'); print('vuelve:',ve('.dia .con'),j.js("JSON.stringify(juego.api.prog().gua)+juego.api.prog().sellos")); print(' titulo sin aviso:'); g.tap('#b2'); print(ve('.tit .ops'))
g.tap('#oN'); print('noche:',ve('.noc'),dentro()); g.tap('#b1'); pelea(); g.tap('#bPausa'); print('pausa noche:',ve('.pau'),dentro()); g.tap('#b3'); print('0 rivales ->',ve('.noc h2'))
g.tap('#b1'); 
for k in range(2):
    pelea(); print(' rival',j.js("juego.f.idR+' vida '+juego.f.J.hp.toFixed(0)+' rotulo '+document.querySelector('#hAs').textContent")); gana(); print('  ',ve('.ent'),dentro()); g.tap('#b1')
pelea(); g.tap('#bPausa'); g.tap('#b3'); print('amanece:',ve('.ama'),dentro(),j.js("JSON.stringify(juego.api.prog().noche)")); g.tap('#b2'); print('fin:',ve('.tit h1')); print('fallas',len(j.errores())); j.fin()
