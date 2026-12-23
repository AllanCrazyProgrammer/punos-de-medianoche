"""Cada combo de los siete monstruos, tocado botón por botón y a dos velocidades."""
import sys
from juega import TODOS as IDS, Juego
j=Juego(390,300,cal='baja',touch=True); mal=0
j.trae(_C='golpes.COMBOS')
for n,a in enumerate(IDS):
    b=IDS[(n+2)%len(IDS)]; j.js(f"juego.api.prog().elegido='{a}'"); j.pelea(b); j.js("juego.f.R.espera=99"); j.paso(5.4)
    for i in range(3):
        for ritmo in (6,14):
            r=j.g.evaluate("""([a,i,ritmo])=>{const P=juego.api.pipe,q=P.render;P.render=()=>{};const f=juego.f,R=f.R,c=_C[a][i];f.setR('abierto');R.abierto=1.6;R.golpes=5;R.hp=R.max;R.inv=0;R.remT=-9;f.J.st=100;f.J.cansado=0;f.J.sec=[];f.setJ('libre');const n0=f.stats.combos;let k=0,t=0,ini=-1,fin=-1;while(t<400){if(k<c.s.length&&t%ritmo===0){juego.api.manda(c.s[k],true);juego.api.manda(c.s[k],false);k++}juego.avanza(1/120);t++;if(ini<0&&f.J.estado==='remate')ini=t;if(ini>0&&fin<0&&f.J.estado!=='remate')fin=t}const o={n:c.n,ok:f.stats.combos-n0,ini:+(ini/120).toFixed(2),dur:+((fin-ini)/120).toFixed(2),R:R.estado,J:f.J.estado,vis:f.aJ.ch.root.visible,x:+f.aJ.off.x.toFixed(2),y:+(f.aJ.yaw||0).toFixed(2),fb:R.finBloq,esc:+f.aR.off.y.toFixed(2),nan:[...f.aJ.out].some(x=>x!==x)||[...f.aR.out].some(x=>x!==x)};R.dot=null;R.sinG=0;f.setR('espera');R.espera=99;R.cola=[];for(let z=0;z<120;z++)juego.avanza(1/60);R.espera=99;P.render=q;juego.avanza(1/60);return o}""",[a,i,ritmo])
            m=r['ok']!=1 or r['J']=='remate' or not r['vis'] or r['x'] or r['y'] or r['fb'] or r['nan']; mal+=bool(m); print(a,'MAL' if m else 'bien',r if m or ritmo==14 else r['n'])
mal+=len(j.errores()); print('fallas',mal); j.fin(); sys.exit(bool(mal))
