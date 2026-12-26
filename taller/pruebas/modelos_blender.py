"""Comprueba las escenas del elenco sin guardar los cambios de prueba.

blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P taller/pruebas/modelos_blender.py
"""
import base64
import json
from pathlib import Path
import sys

import bpy
import numpy as np

MODELOS_DIR = Path(__file__).resolve().parents[1] / 'modelos'
sys.path.insert(0, str(MODELOS_DIR))
from exporta_blender import ASSETS, MODELOS, exporta, malla
from leemon import decodifica


def prueba(personaje, archivo):
    datos = exporta(MODELOS_DIR / 'blender' / (archivo + '.blend'), personaje)
    assert datos == (ASSETS / (personaje + '.json')).read_bytes(), personaje
    original = base64.b64decode(json.loads(datos)['malla'])
    h, partes = decodifica(original)
    escena = bpy.context.scene
    for imagen in bpy.data.images:
        if imagen.source == 'FILE':
            nombre = Path(imagen.filepath).name
            assert imagen.packed_file and imagen.packed_file.data == (ASSETS / nombre).read_bytes(), nombre

    # La pose de ataque debe mover el personaje sin deformar la malla exportada.
    rig, = [o for o in escena.objects if o.type == 'ARMATURE']
    punto = 'cab' if personaje == 'caballo' else 'handL'
    escena.frame_set(1)
    inicio = rig.pose.bones[punto].head.copy()
    cambia = False
    for marca in escena.timeline_markers:
        escena.frame_set(marca.frame)
        cambia |= (rig.pose.bones[punto].head - inicio).length > .05
    assert cambia, archivo
    assert malla(personaje).binario() == original, archivo
    for nombre, p in partes.items():
        assert p['SI'].max() < len(h['bones']) and np.allclose(p['SW'].sum(1), 1), nombre
        assert 0 <= p['F'].min() and p['F'].max() < len(p['V']), nombre
    if personaje == 'vesperia':
        assert all(partes[ala]['morphs'][0]['n'] == 'abrir' for ala in ('alaL', 'alaR'))
    if personaje in ('lobo', 'momia'):
        formas = {n: {k['n'] for k in p.get('morphs', [])} for n, p in partes.items()}
        assert {'tensionL', 'tensionR'} <= formas['cuerpo']
        prefijo = 'cadena' if personaje == 'lobo' else 'nemes'
        assert all(prefijo + lado in rig.data.bones for lado in 'LR')
        if personaje == 'momia':
            assert 'sentencia' in formas['cabeza'] & formas['mascara']
        else:
            assert 'grunido' in formas['cabeza']
            for zona in ('cabeza', 'cuerpo'):
                assert np.ptp(partes[zona]['COL'][:, 3]) > 0, zona
            # Las placas de ambos brazos comparten una malla. Cada una debe
            # seguir solo su antebrazo, incluso al girar el guante.
            metal = partes['brazales']
            huesos = [b['n'] for b in h['bones']]
            for lado in 'LR':
                indices = metal['V'][:, 0] > 0 if lado == 'L' else metal['V'][:, 0] < 0
                peso = metal['SW'][indices] * (metal['SI'][indices] == huesos.index('farm' + lado))
                assert indices.any() and np.allclose(peso.sum(1), 1), lado
                garra = partes['garras' + lado]
                assert len(garra['puntas']) == 4
                for punta in garra['puntas']:
                    assert np.linalg.norm(garra['V'] - punta, axis=1).min() < 1e-5
    if personaje == 'lobo':
        assert all(partes[k]['FUR'][:, 3].max() > 0 for k in ('cabeza', 'mandibula', 'cuerpo'))

    # Desplazar el guante (o la silla) en memoria y comprobar la conversión de ejes.
    pieza = 'silla' if personaje == 'caballo' else 'guanteL'
    escena.objects[pieza].location.z += .015
    _, editadas = decodifica(malla(personaje).binario())
    assert np.allclose(editadas[pieza]['V'] - partes[pieza]['V'], [0, .015, 0], atol=1e-6), archivo
    assert np.array_equal(editadas['ojoL']['V'], partes['ojoL']['V']), archivo


if __name__ == '__main__':
    for identificador, nombre in MODELOS.items():
        prueba(identificador, nombre)
    print('Modelos, texturas, poses y edición comprobados en Blender.')
