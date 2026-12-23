"""Quince peleas seguidas: las texturas y mallas en memoria no deben crecer sin parar."""
from juega import Juego
j=Juego(390,700,touch=True,cal='baja'); g=j.g
def inf(t): print(t,j.js("(()=>{const m=juego.api.pipe.r.info.memory;let n=0,s=[];juego.api.arena.scene.traverse(o=>{if(o.isSkinnedMesh)n++});return 'tex '+m.textures+' geo '+m.geometries+' skinned '+n+' chars '+[...juego.chars.keys()]})()"))
inf('titulo')
for r in ('tizon','momia','galvano','farol','vesperia','tizon','momia','galvano','farol','vesperia','tizon','momia','galvano','farol','vesperia'):
    j.pelea(r); j.paso(1); inf(r)
j.fin()
