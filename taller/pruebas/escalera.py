"""La cartelera completa desde cero, con toques de verdad: seis rivales, premios y final."""
from juega import CLAVE, Juego, avance
j=Juego(390,700,touch=True,ls=avance(['lobo'],cal='baja',visto=0),cal='baja'); g=j.g
print('inicio:',g.inner_text('.ops').replace('\n',' | '))
g.tap('#oP'); g.wait_for_function("juego.f!==null",timeout=170000); j.paso(5); print('pelea',j.js("juego.f.idR+' '+juego.f.fase"))
b=g.query_selector('[data-a=jab]').bounding_box(); g.touchscreen.tap(b['x']+20,b['y']+20); j.paso(.05); print('jab ->',j.js("juego.f.J.estado+' '+juego.f.J.tipo")); j.paso(1)
b=g.query_selector('[data-a=izq]').bounding_box(); g.touchscreen.tap(b['x']+20,b['y']+20); j.paso(.05); print('izq ->',j.js("juego.f.J.estado+' dir '+juego.f.J.dir")); j.paso(1)
g.tap('#bPausa'); print('pausa:',g.inner_text('.caja h2')); g.tap('#b1'); print('sigue',j.js('juego.pausa'))
for r in range(6):
    j.js("juego.f.R.caidas=2;juego.f.R.hp=1;juego.f.R.inv=0;juego.f.R.estado='abierto';juego.f.R.abierto=9;juego.f.R.golpes=9"); j.js("juego.api.manda('gancho',true)"); j.paso(.6); f=j.js("juego.f.fase"); j.paso(14); g.wait_for_selector('.fin #b1',timeout=20000); print(j.js("juego.f&&juego.f.idR"),f,'->',g.inner_text('.fin h2'),'|',g.inner_text('#b1')); g.tap('#b1'); g.wait_for_selector('.fic #b1',timeout=170000); j.paso(1)
    while g.query_selector('.fic.pre'): print('  premio',g.inner_text('.pre h2'),'|',g.inner_text('.pre .tt'),'|',g.inner_text('.pre #b1')); g.wait_for_timeout(1000); g.tap('.pre #b1'); g.wait_for_function("!document.querySelector('.fic.pre')&&!!document.querySelector('.p #b1')",timeout=170000); j.paso(1)
    t=g.inner_text('.fic h2'); bt=g.inner_text('#b1'); print('  abre',t,'|',bt); g.tap('#b1'); 
    if r<5: g.wait_for_selector('.esc .sig',timeout=60000); print('  siguiente:',g.inner_text('.esc .sig b')); g.tap('.esc .sig'); g.wait_for_function("juego.f!==null",timeout=170000); j.paso(5.2)
    else: g.wait_for_selector('.tit #b1',timeout=170000); print('  final:',g.inner_text('.tit h2'),'|',g.inner_text('#b1')); g.tap('#b1'); g.wait_for_selector('.fic h2',timeout=60000); print('  fichas:',g.inner_text('.fic h2'))
print('guardado',j.js("localStorage.getItem('"+CLAVE+"')")[:900]); print('personajes en memoria',j.js("[...juego.chars.keys()].join()"),'texturas',j.js("juego.api.pipe.r.info.memory.textures"),'geom',j.js("juego.api.pipe.r.info.memory.geometries")); print('fallas',len(j.errores())); j.fin()
