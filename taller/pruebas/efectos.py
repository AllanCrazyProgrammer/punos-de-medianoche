"""Revisa que los efectos grabados carguen y suenen, que ninguno se corte ni se encime con el vecino, y que sin el archivo sigan los sintetizados."""
import sys
from playwright.sync_api import sync_playwright
from juega import BANDERAS, TODOS, direccion
mal = 0
def va(q, x, n=''):
    global mal; mal += not x; print('bien' if x else 'MAL ', q, n, flush=True)
# anota cada pedazo de grabación que se toca y si se usó un oscilador
ESPIA = """window._t=[];window._o=0;const P=AudioBufferSourceNode.prototype,s=P.start;P.start=function(a,b,c){if(this.buffer&&this.buffer.duration>60)window._t.push([b||0,c||0,this.loop]);return s.apply(this,arguments)};const O=OscillatorNode.prototype,q=O.start;O.start=function(){window._o++;return q.apply(this,arguments)}"""
JUEGA = [('S.punch(.4)', 'golpe.roce'), ('S.punch(.9)', 'golpe.jab'), ('S.punch(1.15)', 'golpe.gancho'), ('S.punch(1.6)', 'golpe.upper'), ('S.punch(.9,1)', 'golpe.cuerpo'), ("S.punch(.45,0,'jab')", 'golpe.jab'), ("S.punch(.95,0,'gancho')", 'golpe.gancho'), ('S.block()', 'golpe.bloqueo'), ('S.fall()', 'caida'), ('S.bell(1)', 'campana'), ('S.risaC(5,.8)', 'tizon.rie'), ('S.relincho(1)', 'caballo.relincha')]
for m in TODOS:
    JUEGA += [(f"S.growl('{m}',1.6,1.4)", m + '.ruge'), (f"S.growl('{m}',.9,.6)", m + '.grune'),
              (f"S.grunt('{m}',.9)", m + '.queja')]
    # El aullido tiene prioridad de nocaut y silencia las quejas de Vukán.
    if m == 'lobo':
        JUEGA.append(('S.howl()', 'lobo.aulla'))
    JUEGA.append((f"S.grito('{m}')", m + '.ruge'))
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=BANDERAS)
    def abre(corta=False):
        g = b.new_page(); g.add_init_script(ESPIA); err = []; g.on('pageerror', lambda e: err.append(str(e)))
        # Aislar el banco original y su respaldo. audio_combate.py prueba los dos juntos.
        g.route('**/assets/combate.mp3', lambda r: r.abort())
        if corta: g.route('**/assets/efectos.mp3', lambda r: r.abort())
        g.goto(direccion() + '/licencias.txt'); ok = g.evaluate("async()=>{window.A=await import('/js/audio.js');window.S=A.S;window.E=(await import('/js/efectos.js')).EFECTOS;A.unlock();return A.efectos()}"); return g, ok, err
    g, ok, err = abre(); E = g.evaluate('E'); va('carga el archivo', ok); va('el público queda sonando en vuelta', any(t[2] for t in g.evaluate('_t')))
    # cada pedazo empieza con sonido, acaba en silencio y trae volumen
    M = g.evaluate("""async()=>{const d=await (await fetch('/assets/efectos.mp3')).arrayBuffer(),o=new OfflineAudioContext(1,1,32000),x=(await o.decodeAudioData(d)).getChannelData(0),w=(a,b)=>{let m=0;for(let i=a*32000|0;i<b*32000;i++)m=Math.max(m,Math.abs(x[i]||0));return m},R=[];for(const n in E)for(const [a,l] of E[n])R.push([n,w(a-.06,a-.01),w(a,a+.12),w(a,a+l),n==='publico'?0:w(a+l+.01,a+l+.07)]);let i=0;while(Math.abs(x[i])<.3)i++;return [R,i/32000-.06]}""")
    F = [r for r in M[0] if r[1] > .02 or r[2] < .03 or not .3 < r[3] <= 1.05 or r[4] > .02]; va(f'{len(M[0])} recortes limpios', not F, [(r[0], *[round(v, 3) for v in r[1:]]) for r in F]); print('     corrimiento al abrir', round(M[1] * 1000, 1), 'ms')
    for js, n in JUEGA:
        r = g.evaluate(f"()=>{{const T=new Set();let o=0;for(let i=0;i<8;i++){{_t=[];_o=0;{js};o+=_o;T.add(_t.length===1?_t[0][0]:-1)}}return [[...T],o]}}"); L = [a + M[1] for a, _ in E[n]]
        va(js, not r[1] and all(any(abs(t - a) < .002 for a in L) for t in r[0]) and len(r[0]) >= min(2, len(L)), f'{n}, {len(r[0])} de {len(L)} variantes')
        if n == 'lobo.aulla':
            va('una queja no corta el aullido', g.evaluate("() => { _t=[]; S.grunt('lobo',.9); return !_t.length; }"))
    va('sin errores', not err, err)
    g, ok, err = abre(True); va('sin el archivo no truena', not ok and not err, err); r = [js for js, _ in JUEGA if 'grito' not in js and not g.evaluate(f'()=>{{_o=0;{js};return _o}}')]; va('sin el archivo suenan los sintetizados', not r, r); b.close()
print('fallas', mal); sys.exit(bool(mal))
