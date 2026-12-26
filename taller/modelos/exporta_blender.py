"""Exporta los modelos editables de Blender al formato MON1 del juego.

blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
    -P taller/modelos/exporta_blender.py -- [--comprobar] [momia vesperia ...]
"""
import argparse
import base64
from pathlib import Path
import sys

import bpy
import numpy as np

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))
from pack import Pack

MODELOS = {
    'lobo': 'Vukan', 'momia': 'Neferkal', 'galvano': 'Galvano', 'farol': 'Farol',
    'vesperia': 'Vesperia', 'umbra': 'MaestroUmbra', 'tizon': 'Tizon', 'caballo': 'Caballo',
}
ASSETS = AQUI.parents[1] / 'assets'
# En Blender se mira hacia -Y y Z apunta al techo. En el ring son +Z e Y.
AL_RING = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], dtype=float)


def tabla(datos, campo, canales, tipo=np.float32):
    a = np.empty((len(datos), canales), dtype=tipo)
    datos.foreach_get(campo, a.ravel())
    if not np.isfinite(a).all():
        raise ValueError(f'Hay valores no finitos en {campo}')
    return a


def pesos(obj, huesos):
    grupos = {g.index: huesos.index(g.name) for g in obj.vertex_groups if g.name in huesos}
    w = np.zeros((len(obj.data.vertices), len(huesos)), dtype=np.float32)
    for v in obj.data.vertices:
        for g in v.groups:
            if g.group in grupos:
                w[v.index, grupos[g.group]] = g.weight
    if not np.isfinite(w).all() or np.any(w.sum(axis=1) <= 0):
        raise ValueError(f'{obj.name} tiene vértices sin peso válido en el esqueleto')
    return w


def esquinas(m, matriz):
    """Blender guarda UV y normales por esquina. MON usa un índice común por vértice."""
    vi = tabla(m.loops, 'vertex_index', 1, np.int32).ravel()
    tri = tabla(m.loop_triangles, 'loops', 3, np.int32)
    if not len(tri):
        raise ValueError(f'{m.name} no tiene caras')
    if np.linalg.det(matriz) < 0:
        tri = tri[:, [0, 2, 1]]
    normales = tabla(m.corner_normals, 'vector', 3) @ np.linalg.inv(matriz).T
    normales /= np.maximum(1e-10, np.linalg.norm(normales, axis=1, keepdims=True))
    claves = [vi, np.rint(normales * 127)]
    uv = None
    if m.uv_layers.active:
        uv = tabla(m.uv_layers.active.data, 'uv', 2)
        if np.any((uv < -1e-6) | (uv > 1.000001)):
            raise ValueError(f'{m.name} tiene UV fuera del intervalo de 0 a 1')
        claves.append(np.rint(uv * 65535))
    # Separar solo las costuras y aristas duras que se distinguen tras cuantizar.
    _, primera, indice = np.unique(np.column_stack(claves).astype(np.int32), axis=0,
                                   return_index=True, return_inverse=True)
    return vi[primera], normales[primera], None if uv is None else uv[primera], indice.ravel()[tri]


def pieza(paquete, obj, rig, huesos):
    m = obj.data
    if obj.parent != rig or obj.parent_type != 'OBJECT' or obj.find_armature() != rig:
        raise ValueError(f'{obj.name} debe estar vinculada a {rig.name}')
    for mod in obj.modifiers:
        if mod.type != 'ARMATURE' and not (mod.type == 'NODES' and mod.name.startswith('Previsualizar')):
            raise ValueError(f'Aplica el modificador {obj.name} / {mod.name} antes de exportar')
    if len(m.materials) != 1 or not m.materials[0]:
        raise ValueError(f'{obj.name} debe tener un único material')
    mat = m.materials[0]
    opciones = {k: mat[k] for k in ('tex', 'doble', 'sss', 'glow', 'ojo', 'luz', 'furmax') if k in mat}
    if 'lum' in mat:
        opciones['lum'] = list(mat['lum'])

    # Leer la base sin evaluar los modificadores. Así la pose de prueba, las
    # cámaras y las hebras generadas por Geometry Nodes no entran en el juego.
    local = np.asarray(obj.matrix_parent_inverse @ obj.matrix_basis)
    r = local[:3, :3].T @ AL_RING
    ids, normales, uv, caras = esquinas(m, r)
    v = tabla(m.vertices, 'co', 3).astype(float)
    pos = v[ids] @ r + local[:3, 3] @ AL_RING
    # Un vértice por garra. Leer la malla original para no duplicar las puntas
    # cuando el exportador separa una costura o una arista dura.
    puntas = obj.vertex_groups.get('Puntas')
    if puntas:
        indices = [p.index for p in m.vertices
                   if any(g.group == puntas.index and g.weight > .5 for g in p.groups)]
        if indices:
            opciones['puntas'] = (v[indices] @ r + local[:3, 3] @ AL_RING).round(6).tolist()
    w = pesos(obj, huesos)[ids]
    color = pelo = None
    if 'Tono' in m.color_attributes:
        tono = m.color_attributes['Tono']
        if tono.domain != 'POINT':
            raise ValueError(f'El color Tono de {obj.name} debe ser por vértice')
        color = tabla(tono.data, 'color_srgb', 4)[ids]
    if 'furmax' in opciones:
        peinado = tabla(m.attributes['Peinado'].data, 'vector', 3)[ids] @ r
        largo = tabla(m.attributes['Largo'].data, 'value', 1)[ids]
        pelo = np.column_stack([peinado, largo])
    if ('tex' in opciones or mat['tipo'] == 'mechon') and uv is None:
        raise ValueError(f'{obj.name} necesita un mapa UV')
    if 'tex' not in opciones and mat['tipo'] != 'sombra' and color is None:
        raise ValueError(f'{obj.name} necesita el atributo Tono')

    formas = {}
    if m.shape_keys:
        for clave in list(m.shape_keys.key_blocks)[1:]:
            # Las alas viajan como desplazamientos desde la malla de reposo.
            formas[clave.name] = (tabla(clave.data, 'co', 3)[ids] - v[ids]) @ r
    if obj.name in ('alaL', 'alaR') and list(formas)[:1] != ['abrir']:
        raise ValueError(f'{obj.name} necesita la clave de forma abrir')
    paquete.part(obj.name, pos, normales, uv, caras, w, fur=pelo, col=color,
                 mat=mat['tipo'], morphs=formas, **opciones)


def malla(personaje):
    """Construye el paquete de la escena abierta, sin depender del fotograma actual."""
    escena = bpy.context.scene
    rig, = [o for o in escena.objects if o.type == 'ARMATURE' and o.get('id') == personaje]
    huesos = list(rig['huesos'])
    piezas = list(rig['partes'])
    if set(huesos) != set(rig.data.bones.keys()) or len(set(huesos)) != len(huesos):
        raise ValueError(f'Revisa los nombres de los huesos de {rig.name}')
    if set(piezas) != {o.name for o in rig.children if o.type == 'MESH'} or len(set(piezas)) != len(piezas):
        raise ValueError(f'Revisa la lista de piezas de {rig.name}')
    paquete = Pack()
    bones = rig.data.bones
    paquete.bones(huesos, {n: bones[n].parent.name if bones[n].parent else None for n in huesos},
                  {n: np.asarray(bones[n].head_local) @ AL_RING for n in huesos},
                  {n: np.asarray(bones[n].tail_local) @ AL_RING for n in huesos})
    paquete.h['meta'] = rig['meta'].to_dict()
    for n in piezas:
        pieza(paquete, escena.objects[n], rig, huesos)
    return paquete


def exporta(ruta, personaje):
    bpy.ops.wm.open_mainfile(filepath=str(ruta), load_ui=False, use_scripts=False)
    paquete = malla(personaje)
    partes = paquete.h['parts']
    print(f'{ruta.stem} · {len(paquete.h["bones"])} huesos · {len(partes)} piezas · '
          f'{sum(p["idx"][1] // 3 for p in partes)} triángulos')
    return b'{"malla":"' + base64.b64encode(paquete.binario()) + b'"}'


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('personajes', nargs='*', help=', '.join(MODELOS))
    ap.add_argument('--origen', type=Path, default=AQUI / 'blender')
    ap.add_argument('--salida', type=Path, default=ASSETS)
    ap.add_argument('--comprobar', action='store_true', help='Compara los JSON sin escribir archivos')
    args = ap.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
    nombres = args.personajes or list(MODELOS)
    for n in nombres:
        if n not in MODELOS:
            ap.error(f'Personaje desconocido {n}')
    # Validar el elenco completo antes de tocar la primera malla del juego.
    origen = args.origen.resolve()
    salida = args.salida.resolve()
    datos = {salida / (n + '.json'): exporta(origen / (MODELOS[n] + '.blend'), n) for n in nombres}
    if args.comprobar:
        cambios = [p.name for p, b in datos.items() if not p.is_file() or p.read_bytes() != b]
        if cambios:
            raise ValueError('Falta exportar ' + ', '.join(cambios))
        print('Las mallas del juego coinciden con las escenas de Blender.')
    else:
        salida.mkdir(parents=True, exist_ok=True)
        for p, b in datos.items():
            p.write_bytes(b)


if __name__ == '__main__':
    main()
