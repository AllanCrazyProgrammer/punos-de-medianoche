"""Una pelea entre dos aparatos: dos páginas que se ven por una sala fingida, con demora de red.

    python3 dos_aparatos.py [lobo] [tizon] [segundos]
"""
import json, random, sys, time
from playwright.sync_api import sync_playwright
from juega import BANDERAS, CLAVE, SALIDA, TODOS, avance, direccion
SALA="""(()=>{const AT=%s,JI=%s,PIERDE=%s;const id=()=>Array.from({length:16},()=>'abcdefghijkmnpqrstuvwxyz234567'[Math.random()*30|0]).join('');
const yo=(sessionStorage.peer)||(sessionStorage.peer=id());const bc=new BroadcastChannel('sala');let mia={},P=new Map(),snap=Object.freeze([]),L=new Set(),suc=0,con=false,red=true;
const hace=()=>{snap=Object.freeze([{peer:yo,by:'u1',isMe:true,sameTab:true,kind:'viewer',guest:false,presence:Object.freeze({...mia}),updatedAt:Date.now()},...P.values()]);for(const f of L)setTimeout(()=>f({peers:snap,joined:[],left:[],updated:[]}),0)};
const manda=m=>{if(!red||Math.random()<PIERDE)return;const t=JSON.stringify(m);window._bytes=(window._bytes||0)+t.length;window._env=(window._env||0)+1;window._max=Math.max(window._max||0,t.length);setTimeout(()=>bc.postMessage(t),AT+Math.random()*JI)};let ns=0;const vis=new Map();
bc.onmessage=e=>{if(!red)return;const m=JSON.parse(e.data);if(m.de===yo)return;if(m.t==='adios'){P.delete(m.de);hace();return}if(m.t==='hola')manda({t:'p',de:yo,n:++ns,p:mia});if(m.t==='p'){if((vis.get(m.de)||0)>m.n)return;vis.set(m.de,m.n);P.set(m.de,Object.freeze({peer:m.de,by:'u1',isMe:true,sameTab:false,kind:'viewer',guest:false,presence:Object.freeze(m.p),updatedAt:Date.now()}));hace()}};
setInterval(()=>{if(suc){suc=0;manda({t:'p',de:yo,n:++ns,p:mia})}},33);addEventListener('pagehide',()=>bc.postMessage(JSON.stringify({t:'adios',de:yo})));
const room={presence:async p=>{const q={...mia};for(const k in p)if(p[k]===null)delete q[k];else q[k]=JSON.parse(JSON.stringify(p[k]));if(JSON.stringify(q).length>4096){window._grande=(window._grande||0)+1;throw Object.assign(new Error('grande'),{code:'invalid_argument'})}mia=q;suc=1;hace()},peers:()=>snap,onPeers:f=>{L.add(f);setTimeout(()=>f({peers:snap,joined:snap,left:[],updated:[]}),0);return()=>L.delete(f)},connected:()=>con,emit:async()=>{},on:()=>()=>{},onConnection:()=>()=>{},join:async()=>room};
window._red=v=>{red=v};window.claude={use:n=>new Promise(r=>setTimeout(()=>{if(n==='room'){con=true;hace();manda({t:'hola',de:yo});r(room)}else r(null)},60))}})()"""
class Dos:
    def __init__(s,sz=((390,780),(390,780)),at=30,ji=30,pierde=0,touch=(True,True),sala=True,cal='baja',abi=TODOS,dib=False,mirrores=None):
        s.p=sync_playwright().start(); s.b=s.p.chromium.launch(channel='chrome',args=BANDERAS+['--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows'])
        s.log=[]; s.pg=[]
        s.c=s.b.new_context(viewport={'width':sz[0][0],'height':sz[0][1]},has_touch=touch[0],is_mobile=touch[0])
        s.c.add_init_script(SALA%(at,ji,pierde)) if sala else None
        s.c.add_init_script(f'try{{if(!localStorage.getItem({json.dumps(CLAVE)}))localStorage.setItem({json.dumps(CLAVE)},{json.dumps(avance(abi,cal))})}}catch(e){{}}')
        for i in range(2):
            g=s.c.new_page(); g.set_viewport_size({'width':sz[i][0],'height':sz[i][1]}); 
            g.on('console',lambda m,i=i:s.log.append(f'{i} {m.type}: {m.text}')); g.on('pageerror',lambda e,i=i:s.log.append(f'{i} ERR {e} '+str(getattr(e,'stack',''))[:600]))
            g.goto(direccion()+'/index.html'); g.wait_for_function('window.juego&&window.juego.listo===true',timeout=170000)
            if not dib: g.evaluate("juego.api.pipe.render=()=>{}")
            s.pg.append(g)
    def js(s,i,x,a=None): return s.pg[i].evaluate(x,a) if a is not None else s.pg[i].evaluate(x)
    def fin(s):
        for l in [x for x in s.log if 'GPU stall' not in x and '404' not in x and 'ERR_FAILED' not in x and 'KHR' not in x and 'ERR_TUNNEL' not in x][:30]: print(l[:800])
        s.b.close(); s.p.stop()

A,B,SEG=(sys.argv[1:]+['lobo','tizon','45'][len(sys.argv)-1:])[:3]; SEG=float(SEG)
d=Dos(sz=((390,700),(844,390)),at=35,ji=25,touch=(True,True))
LOOP="(()=>{juego.manual=true;let l=performance.now();window._it=setInterval(()=>{const n=performance.now(),d=Math.min(.05,(n-l)/1000);l=n;if(d>0){juego.avanza(d)}},14)})()"
for i,m in ((0,A),(1,B)): d.js(i,f"juego.api.prog().elegido='{m}'"); d.js(i,LOOP); d.js(i,"juego.api.SALA.entra()")
time.sleep(1.5); 
for i,m in ((0,A),(1,B)):
    r=d.js(i,f"(()=>{{const b=document.querySelector('.car[data-c=\"{m}\"]');if(b)b.click();return !!b}})()"); print('elige',m,r)
time.sleep(1.0); d.pg[0].screenshot(path=SALIDA+'dos_sala.png')
for i in (0,1): d.js(i,"document.querySelector('#b1').click()"); time.sleep(.3)
for i in (0,1): d.pg[i].wait_for_function("juego.f&&juego.f.duelo&&juego.f.fase=='pelea'",timeout=120000)
print([d.js(i,"juego.f.idJ+' vs '+juego.f.idR") for i in (0,1)]); t0=time.time(); k=0; foto=0
AC=['jab','gancho','cuerpo','upper','izq','der','abajo','guardia','tecnica','poder']
while time.time()-t0<SEG:
    for i in (0,1):
        a=random.choice(AC); 
        try: d.js(i,f"(()=>{{const f=juego.f;if(!f)return;if(f.fase==='cuentaJ'){{for(let q=0;q<4;q++)f.input('jab',true),f.input('jab',false);return}}if({'1' if a in ('tecnica','poder') else '0'})f.J.furia=3;f.input('{a}',true);setTimeout(()=>juego.f&&juego.f.input('{a}',false),{random.choice([40,40,380])})}})()")
        except Exception as e: print('EXC',str(e)[:300]); SEG=0
    time.sleep(.22); k+=1
    if k%14==0 and foto<8: 
        for i in (0,1): d.pg[i].screenshot(path=f'{SALIDA}dos_{i}_{foto}.png')
        foto+=1
    if d.js(0,"juego.api.SALA.vista")=='fin': print('fin a los',round(time.time()-t0)); break
print([d.js(i,"JSON.stringify([juego.api.SALA.vista,juego.f&&juego.f.fase,juego.f&&[juego.f.J.hp|0,juego.f.R.hp|0,juego.f.J.caidas,juego.f.R.caidas]])") for i in (0,1)])
L=[x for x in d.log if 'ERR' in x or 'error' in x]; L=[x[:300] for x in L if '404' not in x and 'ERR_' not in x]; print('fallas',len(L),L[:6] or ''); d.fin(); sys.exit(bool(L))
