"""Maneja la aplicación en el emulador por la inspección del WebView: portada dibujada, una pelea, el botón de atrás y volver.

Sin tarjeta gráfica cada cuadro tarda, así que el juego se avanza a mano (juego.manual), igual que en taller/pruebas."""
import base64, io, json, subprocess, sys, time, urllib.request
import websocket
from PIL import Image
class Control:
    """un control de Xbox de mentira, conectado al sistema con el programa uinput de Android"""
    def __init__(s):
        s.p = subprocess.Popen(['adb', 'shell', 'uinput', '-'], stdin=subprocess.PIPE); eje = lambda c, a, b: {'code': c, 'info': {'value': 0, 'minimum': a, 'maximum': b, 'fuzz': 0, 'flat': 0, 'resolution': 0}}
        s.di(command='register', name='Xbox Wireless Controller', vid=0x045e, pid=0x02ea, bus='usb', configuration=[{'type': 100, 'data': [1, 3]}, {'type': 101, 'data': [304, 305, 307, 308, 310, 311, 314, 315, 316, 317, 318]}, {'type': 103, 'data': [0, 1, 2, 3, 4, 5, 16, 17]}], abs_info=[eje(c, -32768, 32767) for c in (0, 1, 3, 4)] + [eje(c, 0, 1023) for c in (2, 5)] + [eje(c, -1, 1) for c in (16, 17)])
    def di(s, **k): s.p.stdin.write((json.dumps({'id': 1, **k}) + '\n').encode()); s.p.stdin.flush()
    def manda(s, g, tipo, cod, v):
        """mueve algo y espera a que la página lo vea: con el emulador ocupado puede tardar más de medio segundo"""
        VE = "JSON.stringify([...navigator.getGamepads()].filter(x=>x).map(x=>[x.buttons.map(b=>+b.pressed),x.axes.map(a=>Math.round(a))]))"; a = g.js(VE); s.di(command='inject', events=[tipo, cod, v, 0, 0, 0]); f = time.time() + 15
        while g.js(VE) == a and time.time() < f: time.sleep(.1)
P = 'io.github.allancrazyprogrammer.punosdemedianoche'; mal = 0
adb = lambda *a: subprocess.run(['adb', *a], capture_output=True).stdout
def va(q, x, n=''):
    global mal; mal += not x; print('bien' if x else 'MAL ', q, n, flush=True)
def foto(n):
    d = adb('exec-out', 'screencap', '-p'); open(f'fotos/{n}.png', 'wb').write(d); i = Image.open(io.BytesIO(d)).convert('RGB'); c = i.copy(); c.thumbnail((640, 640)); b = io.BytesIO(); c.save(b, 'JPEG', quality=60); print(f'FOTO fotos/{n}.png {c.size} {base64.b64encode(b.getvalue()).decode()}', flush=True)
class Pagina:
    def __init__(s):
        for _ in range(60):
            try:
                pid = adb('shell', 'pidof', P).decode().split()[0]; adb('forward', 'tcp:9222', 'localabstract:webview_devtools_remote_' + pid); L = json.load(urllib.request.urlopen('http://127.0.0.1:9222/json', timeout=5)); s.w = websocket.create_connection([x for x in L if x['type'] == 'page'][0]['webSocketDebuggerUrl'], timeout=300, suppress_origin=True); s.n = 0; return
            except Exception as e: u = e; time.sleep(2)
        sys.exit(f'MAL no se pudo entrar al WebView: {u}')
    def js(s, x):
        s.n += 1; s.w.send(json.dumps({'id': s.n, 'method': 'Runtime.evaluate', 'params': {'expression': x, 'awaitPromise': True, 'returnByValue': True}}))
        while True:
            m = json.loads(s.w.recv())
            if m.get('id') == s.n: r = m.get('result', {}); return r['exceptionDetails'] if 'exceptionDetails' in r else r.get('result', {}).get('value')
    def hasta(s, x, t=240):
        f = time.time() + t
        while time.time() < f:
            if s.js(x) is True: return True
            time.sleep(1)
        return False
CUADRO = """(()=>{const t=performance.now(),g=document.querySelector('#lienzo').getContext('webgl2');juego.avanza(1/60);const w=g.drawingBufferWidth,h=g.drawingBufferHeight,b=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,b);let m=0,x=0;for(let i=0;i<b.length;i+=4){const v=b[i]+b[i+1]+b[i+2];m+=v;x=Math.max(x,v)}return {w,h,medio:m/b.length*4/3,claro:x/3,error:g.getError(),ms:performance.now()-t}})()"""
adb('shell', 'am', 'start', '-W', '-n', P + '/.Principal'); time.sleep(2); foto('abre'); g = Pagina(); va('el juego llega a la portada', g.hasta('!!(window.juego&&juego.listo)'))
g.js("""(()=>{const k='punos-de-medianoche-1',p=JSON.parse(localStorage.getItem(k)||'{}');p.aj={...(p.aj||{}),cal:'baja'};p.visto=3;p.abiertos=['lobo'];localStorage.setItem(k,JSON.stringify(p));location.reload()})()"""); time.sleep(3)
va('vuelve a cargar y guarda los ajustes', g.hasta("!!(window.juego&&juego.listo&&(juego.manual=true)&&JSON.parse(localStorage.getItem('punos-de-medianoche-1')).aj.cal==='baja')"))
print(g.js("(()=>{const g=document.querySelector('#lienzo').getContext('webgl2'),e=g.getExtension('WEBGL_debug_renderer_info');return [g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER),g.getParameter(g.VERSION),navigator.userAgent,!!g.getExtension('EXT_color_buffer_float'),!!g.getExtension('EXT_color_buffer_half_float'),innerWidth,innerHeight]})()"))
va('la canción de la portada suena sin tocar nada', g.js("import('/js/audio.js').then(A=>!A.mudo()&&A.sonando()==='titulo')"))
for _ in range(3): c = g.js(CUADRO)
va('la portada se dibuja', isinstance(c, dict) and c.get('claro', 0) > 60 and not c.get('error'), c); time.sleep(3); foto('portada')
g.js("juego.api.prepara('momia',{})"); va('carga una pelea', g.hasta('juego.f!==null')); print(g.js("(()=>{const P=juego.api.pipe,r=P.render;P.render=()=>{};for(let i=0;i<360;i++)juego.avanza(1/60);P.render=r;return [juego.pan,juego.f.fase]})()")); c = g.js(CUADRO); va('la pelea se dibuja', isinstance(c, dict) and c.get('claro', 0) > 60 and not c.get('error'), c); time.sleep(3); foto('pelea')
adb('shell', 'input', 'keyevent', 'KEYCODE_BACK'); va('atrás pone la pausa', g.hasta('juego.pausa===true', 20)); foto('pausa')
g.js('location.reload()'); time.sleep(3); g.hasta('!!(window.juego&&juego.listo&&(juego.manual=true))'); arriba = lambda: P in adb('shell', 'dumpsys activity activities | grep -E "ResumedActivity"').decode()
va('la aplicación está al frente', arriba()); adb('shell', 'input', 'keyevent', 'KEYCODE_BACK'); time.sleep(4); va('atrás en la portada sale', not arriba())
adb('shell', 'am', 'start', '-W', '-n', P + '/.Principal'); time.sleep(4); va('al volver sigue donde estaba', arriba() and g.js('juego.listo') is True)
# nadie ha tocado la pantalla: el control tiene que llegar igual
c = Control(); time.sleep(5); VE = "JSON.stringify([...navigator.getGamepads()].filter(x=>x).map(x=>[x.id,x.mapping,x.buttons.map((b,i)=>b.pressed?i:-1).filter(i=>i>=0)]))"
g.js("juego.api.prepara('momia',{})"); va('carga otra pelea', g.hasta('juego.f!==null')); g.js("(()=>{const P=juego.api.pipe;P.render=()=>{};for(let i=0;i<360;i++)juego.avanza(1/60);const f=juego.f,o=f.input.bind(f);window._L=[];f.input=(a,d=true)=>{_L.push(a+(d?'+':'-'));o(a,d)}})()")
for n, tipo, cod, v, a in (('A', 1, 304, 1, 'cuerpo'), ('B', 1, 305, 1, 'gancho'), ('X', 1, 307, 1, 'jab'), ('Y', 1, 308, 1, 'upper'), ('LB', 1, 310, 1, 'guardia'), ('cruz a la izquierda', 3, 16, -1, 'izq'), ('palanca a la derecha', 3, 0, 32000, 'der')):
    g.js('window._L=[]'); c.manda(g, tipo, cod, v); q = g.js(VE); g.js('juego.avanza(1/60)'); c.manda(g, tipo, cod, 0); g.js('juego.avanza(1/60)'); r = g.js("_L.join(' ')"); va(f'control: {n} es {a}', r == f'{a}+ {a}-', [r, q])
va('B no saca de la aplicación', arriba()); c.manda(g, 1, 315, 1); g.js('juego.avanza(1/60)'); c.manda(g, 1, 315, 0); va('Menú pone la pausa', g.js('juego.pausa') is True); print('fallas', mal); sys.exit(bool(mal))
