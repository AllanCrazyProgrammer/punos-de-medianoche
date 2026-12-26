"""Un control de mentira: pelea, menús, letras de cada marca, conexión y desconexión, y que con él se llegue a todos los botones.

    python3 control.py [844x390] [toque]
"""
import json, sys
from juega import SALIDA, Juego, avance
W,H=(int(x) for x in (sys.argv[1] if len(sys.argv)>1 else '1280x720').split('x')); T='toque' in sys.argv; mal=[]
def va(n,ok,x=''): mal.append(n) if not ok else None; print('bien' if ok else 'MAL ',n,x if not ok else '')
FALSO="""window._p=null;window._r=0;navigator.getGamepads=()=>[null,window._p];
window.conecta=(id,mapping='standard',ejes=4)=>{_p={id,index:1,connected:true,mapping,axes:Array(ejes).fill(0),buttons:Array.from({length:17},()=>({pressed:false,value:0})),vibrationActuator:{playEffect:async()=>{_r++}}};if(ejes>9)_p.axes[9]=3.2857;const e=new Event('gamepadconnected');e.gamepad=_p;dispatchEvent(e)};
window.quita=()=>{const g=_p;g.connected=false;_p=null;const e=new Event('gamepaddisconnected');e.gamepad=g;dispatchEvent(e)};
window.b=(i,v)=>{_p.buttons[i]={pressed:!!v,value:+v}};window.eje=(i,v)=>{_p.axes[i]=v};0"""
j=Juego(W,H,cal='baja',touch=T); g=j.g; j.js(FALSO); foco=lambda: j.js("document.activeElement.id||document.activeElement.textContent"); cua=lambda n=1: j.paso(n/60)
def pulsa(i,n=2): j.js(f'b({i},1)'); cua(n); j.js(f'b({i},0)'); cua(2)
def ve(s): g.wait_for_selector(s,timeout=170000); cua(3)
log=lambda: j.js("(()=>{const r=(window._L||[]).join(' ');window._L=[];return r})()")
def oye(): j.js("(()=>{const f=juego.f,o=f.input.bind(f);window._L=[];f.input=(a,d=true)=>{window._L.push(a+(d?'+':'-'));o(a,d)}})()")
def lista(rival='momia'): j.pelea(rival); j.js("juego.f.R.espera=99"); j.paso(5.4); oye()
j.js("conecta('Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)')"); va('avisa al conectarse',j.js("document.querySelector('#avCon').textContent")=='Control conectado'); j.foto(SALIDA+'control1.png')
# portada
cua(3); pulsa(13); va('marca un botón de la portada',j.js("document.querySelector('#pant').contains(document.activeElement)&&document.body.classList.contains('mando')")); a=foco(); pulsa(13); va('baja al siguiente',foco()!=a,foco()); j.js("juego.ctl.enfoca(document.querySelector('#oP'))"); a=foco(); j.js('eje(1,1)'); cua(2); b=foco(); cua(60); c=foco(); j.js('eje(1,0)'); cua(2); va('la palanca baja y repite',len({a,b,c})==3,(a,b,c))
ALCANZA="""()=>{const c=juego.ctl,L=c.menu,ya=new Set(),q=[c.vuelve(L)];while(q.length){const e=q.pop();if(ya.has(e))continue;ya.add(e);for(const d of [12,13,14,15]){if(e.type==='range'&&d>13)continue;c.enfoca(e);c.mueve(d);q.push(document.activeElement)}}return L.filter(b=>!ya.has(b)).map(b=>b.id||b.textContent)}"""
def todo(n): cua(2); r=j.js(ALCANZA); va('se llega a todo: '+n,not r,r)
todo('portada')
for n,f,s in (('cartelera','cartel()','.esc'),('monstruos',"fichas('lobo')",'.fic'),('ajustes','ajustes(juego.api.titulo)','#rM'),('pelea del día','MT.dia()','.dia'),('noche','MT.noche()','.noc'),('dos jugadores','SALA.entra()','#pant button')):
    j.js(f"void juego.api.{f}"); ve(s); g.wait_for_timeout(500); todo(n)
    if n=='monstruos':
        for k in range(1,4): pulsa(5); todo(f'pestaña {k}'); va(f'pestaña {k}',j.js("document.querySelector('.tb .y').dataset.v")==str(k))
        for _ in range(3): pulsa(4)
        j.js("juego.ctl.enfoca(document.querySelector('.car[data-c=momia]'))"); pulsa(0); g.wait_for_function("document.querySelector('.fic h2').textContent==='Neferkal'"); cua(3); va('sigue en la tira al cambiar',j.js("document.activeElement.dataset.c")=='momia',foco())
    if n=='ajustes':
        j.js("juego.ctl.enfoca(document.querySelector('#rM'))"); v=j.js("+document.querySelector('#rM').value"); pulsa(15); va('sube la música',j.js("juego.api.prog().aj.mus")==v+5); va('ajustes enseña los botones',j.js("document.querySelector('.mov').textContent").find('RT')>0); j.foto(SALIDA+'control2.png')
        pulsa(1); ve('.tit'); va('B vuelve a la portada',True)
j.js("void juego.api.titulo()"); ve('.tit'); g.wait_for_timeout(300)
# pelea
lista()
for i,a in {0:'cuerpo',1:'gancho',2:'jab',3:'upper',4:'guardia',5:'tecnica',6:'guardia',7:'poder',12:'guardia',13:'abajo',14:'izq',15:'der'}.items(): log(); pulsa(i); r=log(); va(f'botón {i} {a}',r==f'{a}+ {a}-',r)
for e,v,a in ((0,-1,'izq'),(0,1,'der'),(1,1,'abajo'),(1,-1,'guardia')): j.js(f'eje({e},{v})'); cua(2); j.js(f'eje({e},0)'); cua(2); r=log(); va(f'palanca {a}',r==f'{a}+ {a}-',r)
j.js('eje(0,.8);eje(1,.62)'); cua(2); j.js('eje(0,0);eje(1,0)'); cua(2); r=log(); va('una diagonal hace una sola cosa',r=='der+ der-',r)
j.js('eje(0,.3)'); cua(5); j.js('eje(0,0)'); cua(); r=log(); va('una palanca floja no hace nada',r=='',r)
j.js('b(4,1)'); cua(2); j.js('b(6,1)'); cua(2); j.js('b(4,0)'); cua(2); r=log(); va('dos botones de guardia: suelta hasta soltar los dos',r=='guardia+',r); j.js('b(6,0)'); cua(2); log()
j.js('b(4,1)'); cua(2); pulsa(2); j.js('b(4,0)'); cua(2); r=log(); va('jab con la guardia puesta',r=='guardia+ jab+ jab- guardia-',r)
j.js("juego.f.ui.vibra=1;_r=0;juego.f.vib(20);juego.f.ui.vibra=0;juego.f.vib(20)"); va('vibra solo si está encendido',j.js('_r')==1)
j.js("juego.f.ui.ruta({s:['jab','gancho','cuerpo'],n:'Prueba'},0)"); va('la guía dice X B A',j.js("[...document.querySelectorAll('#ruta .ig')].map(e=>e.dataset.m).join('')")=='XBA'); va('sin botones de pantalla',j.js("getComputedStyle(document.querySelector('[data-a=jab]')).display")=='none'); j.foto(SALIDA+'control3.png')
if T:
    g.touchscreen.tap(W*.5,H*.4); cua(2); va('al tocar regresan los botones',j.js("getComputedStyle(document.querySelector('[data-a=jab]')).display")!='none'); pulsa(12); va('y con el control se vuelven a quitar',j.js("getComputedStyle(document.querySelector('[data-a=jab]')).display")=='none')
pulsa(9); va('Start pausa',j.js('juego.pausa')); todo('pausa'); j.foto(SALIDA+'control4.png'); pulsa(1); va('B sigue la pelea',not j.js('juego.pausa')); pulsa(9); pulsa(9); va('Start también la quita',not j.js('juego.pausa'))
j.js('quita()'); cua(2); va('desconectarlo pausa',j.js('juego.pausa')); va('y regresan los controles de antes',j.js("!document.body.classList.contains('mando')")); j.js('juego.f&&document.querySelector("#b1").click()')
j.js("conecta('DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)')"); pulsa(12); va('letras de PlayStation',j.js("juego.ctl.nom('cuerpo')+juego.ctl.nom('poder')")=='✕R2'); j.js('quita()'); cua(2); j.js('document.querySelector("#b1").click()')
j.js("conecta('USB Gamepad (Vendor: 0079 Product: 0011)','',10)"); cua(3); log(); 
for v,a in ((-1,'guardia'),(-.4286,'der'),(.1429,'abajo'),(.7143,'izq')): j.js(f'eje(9,{v})'); cua(2); j.js('eje(9,3.2857)'); cua(2); r=log(); va(f'cruz genérica {a}',r==f'{a}+ {a}-',r)
j.js("_p={id:'Audífonos',connected:true,mapping:'',axes:[],buttons:[{pressed:true,value:1}]}"); cua(3); r=log(); va('no hace caso a unos audífonos',r=='',r)
# el nocaut y su repetición
j.js("conecta('Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 02ea)');juego.pausa=false"); lista(); j.js("()=>{const f=juego.f;f.R.caidas=f.rg.caidasR-1;f.R.hp=1;f.R.inv=0;f.R.estado='abierto';f.R.abierto=9;f.R.golpes=9;f.R.rev=0}"); pulsa(1)
for _ in range(60):
    j.paso(.5)
    if j.js("!!document.querySelector('#verNocaut')"): break
todo('resultado del nocaut'); j.js("juego.ctl.enfoca(document.querySelector('#verNocaut'))"); hay=lambda: j.js("!!document.querySelector('#repeticion')")
for n,i in (('A',0),('B',1),('Start',9)): pulsa(0); va('A abre la repetición',hay()); cua(10); pulsa(i); va(f'{n} la cierra',not hay()); va('y regresa al mismo botón',foco()=='verNocaut',foco())
# entrenamiento
j.js("conecta('Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)');window._f=juego.f;juego.pausa=false;void juego.api.entrena()"); g.wait_for_function("juego.f&&juego.f!==_f&&juego.guia",timeout=170000); pulsa(12); va('el entrenamiento dice el botón',j.js("document.querySelector('#guia span').textContent").startswith('Botón Y.'),j.js("document.querySelector('#guia span').textContent")); j.foto(SALIDA+'control5.png')
g.keyboard.press('ArrowLeft'); cua(2); va('con el teclado regresan las teclas',T or j.js("document.querySelector('#guia span').textContent").startswith('Tecla J'))
mal+=[x for x in j.errores() if 'WebSocket' not in x]; print('fallas',len(mal),mal or ''); j.fin()
