"""Escultura de Vukán sobre la malla de wolf.py. Ejecutar con Blender en segundo plano.

blender -b --factory-startup -P taller/modelos/vukan.py -- --base assets --blend /tmp/Vukan.blend
La carpeta base contiene lobo.mon (o el JSON original) y los tres albedos previos.
La salida es la malla del juego, sus texturas y una escena editable con el rig.
"""
import argparse
import base64
import json
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))
from leemon import decodifica
from pack import Pack

ASSETS = AQUI.parents[1] / 'assets'
EJES = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], dtype='f')


def paso(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def unidad(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-8)


def musculo(v, w, huesos):
    # Las articulaciones, puños y plantas no se trasladan. Ensanchar el vientre
    # de cada músculo transversalmente al hueso que gobierna sus vértices.
    x, y, z = v.T
    ax = np.abs(x)
    q = v.copy()
    peso = lambda * n: sum(w[:, huesos[k][0]] for k in n)
    tronco = peso('spine1', 'spine2', 'spine3', 'neck', 'clavL', 'clavR', 'pelvis')
    caja = paso(1.08, 1.57, y) * paso(1.83, 1.68, y)
    pectoral = np.exp(-((ax - 0.115) / 0.105)**2 - ((y - 1.543) / 0.089)**2)
    trapecio = np.exp(-((ax - 0.135) / 0.112)**2 - ((y - 1.68) / 0.087)**2)
    cintura = paso(1.04, 1.23, y) * paso(1.42, 1.21, y)
    q[:, 0] += tronco * x * (0.24 * caja + 0.072 * cintura + 0.10 * trapecio)
    q[:, 1] += tronco * (0.064 * trapecio + 0.014 * pectoral)
    q[:, 2] += tronco * ((z - 0.016) * (0.32 * caja + 0.07 * cintura) +
                        0.047 * pectoral * paso(0.025, 0.13, z) - 0.045 * trapecio * paso(0.03, -0.09, z))
    for lado in 'LR':
        for nombre, radio, centro in [('uarm', 0.56, 0.36), ('farm', 0.425, 0.27),
                                        ('thigh', 0.19, 0.40), ('calf', 0.17, 0.27)]:
            i, a, b = huesos[nombre + lado]
            eje = b - a
            t = ((v - a) @ eje) / (eje @ eje)
            r = v - (a + t[:, None] * eje)
            k = radio * (0.36 + 0.64 * np.exp(-((t - centro) / 0.41)**2))
            if nombre == 'farm':
                k *= paso(0.90, 0.45, t)
            q += (k * w[:, i])[:, None] * r
            if nombre == 'uarm':
                q[:, 0] += np.sign(x) * 0.066 * w[:, i] * paso(0.98, 0.05, t)
                q[:, 1] += 0.035 * w[:, i] * np.exp(-(t / 0.27)**2)
    return q


def cara(v, parte):
    x, y, z = v.T
    ax = np.abs(x)
    q = v.copy()
    # Cuenca estable para que sigan cerrando los párpados. Pómulos altos,
    # frente en cuña y orejas más largas, abiertas en la base.
    ojo = np.exp(-((ax - 0.044) / 0.035)**2 - ((y - 1.902) / 0.024)**2 - ((z - 0.206) / 0.052)**2)
    oreja = paso(1.963, 2.058, y) * paso(0.03, 0.068, ax)
    mejilla = paso(0.037, 0.10, ax) * paso(0.265, 0.161, z)
    jeta = paso(0.203, 0.285, z)
    q[:, 0] *= 1 + (0.265 * mejilla + 0.108 * jeta + 0.05) * (1 - ojo)
    q[:, 1] += 0.042 * oreja + 0.012 * paso(1.927, 1.994, y)
    q[:, 2] -= 0.03 * oreja + 0.025 * paso(0.15, -0.04, z)
    if parte == 'cabeza':
        ceja = np.exp(-((y - 1.930 - (ax - 0.045) * 0.22) / 0.014)**2 - ((z - 0.207) / 0.040)**2)
        q[:, 2] += ceja * 0.009
        q[:, 1] -= ceja * 0.003
        # Abrir la zona del lagrimal para que la pupila se lea bajo la ceja.
        borde = np.exp(-((ax - 0.043) / 0.020)**2 - ((z - 0.225) / 0.029)**2
                       - ((y - 1.902 - (ax - 0.043) * 0.34) / 0.016)**2)
        q[:, 0] -= 0.004 * np.sign(x) * borde * paso(0.051, 0.036, ax)
        q[:, 1] += 0.0063 * borde * paso(1.895, 1.900, y - 0.34 * (ax - 0.043))
    if parte == 'mandibula':
        q[:, 1] -= 0.011 * paso(1.811, 1.768, y)
    if parte.startswith('dientes'):
        q[:, 0] = x * 1.14
        if parte == 'dientesS':
            q[:, 1] -= 0.006 * paso(1.825, 1.797, y)
    return q


def esculpe(n, p, w, huesos):
    if n in ('cuerpo', 'mechonC'):
        f = lambda v: musculo(v, w, huesos)
    elif n in ('cabeza', 'mandibula', 'mechonK', 'mechonJ', 'dientesI', 'dientesS'):
        f = lambda v: cara(v, n)
    elif n == 'calzon':
        f = lambda v: v * np.array([1.081, 1, 1.097])
    else:
        return
    v = p['V'].astype(float)
    # La inversa traspuesta del jacobiano mantiene suaves las costuras UV.
    J = np.stack([(f(v + e) - f(v - e)) / 0.0002 for e in 0.0001 * np.eye(3)], axis=2)
    p['N'] = unidad(np.linalg.solve(J.transpose(0, 2, 1), p['N'][:, :, None])[:, :, 0])
    p['V'] = f(v)
    if 'FUR' in p:
        pelo = p['FUR']
        pelo[:, :3] = unidad((J @ pelo[:, :3, None])[:, :, 0])
        if n == 'cuerpo':
            x, y, z = v.T
            pelo[:, 3] *= 1.03 + 0.27 * paso(1.43, 1.69, y) + 0.12 * paso(0.34, 0.44, np.abs(x))
        else:
            pelo[:, 3] *= 1 + 0.27 * paso(0.23, 0.145, v[:, 2])
    if n.startswith('mechon'):
        p['COL'] = p['COL'].copy()
        col = p['COL'][:, :3].astype(float)
        luz = col @ [0.25, 0.62, 0.13]
        p['COL'][:, :3] = (luz[:, None] * [0.42, 0.50, 0.62] + [2, 2, 3]).astype('B')


def melena(p, huesos):
    """Grupos de pelo que caen en punta de la sien, el maxilar y la nuca."""
    rnd = np.random.default_rng(44)
    coords, normales, uv, tri, color, pesos = [], [], [], [], [], []
    for lado in [-1, 1]:
        for raiz, fin, ancho, n, cabeza in [
            ((0.080, 1.953, 0.102), (0.177, 1.923, -0.050), 0.045, 28, 1),
            ((0.086, 1.91, 0.149), (0.204, 1.865, 0.046), 0.047, 44, 1),
            ((0.092, 1.872, 0.148), (0.218, 1.783, 0.065), 0.040, 48, 0.94),
            ((0.068, 1.847, 0.135), (0.178, 1.695, 0.121), 0.054, 39, 0.87),
            ((0.085, 1.821, 0.067), (0.248, 1.642, 0.024), 0.061, 50, 0.63),
            ((0.076, 1.824, -0.008), (0.226, 1.702, -0.151), 0.066, 46, 0.59),
            ((0.039, 1.96, -0.002), (0.121, 1.862, -0.186), 0.054, 42, 0.98),
        ]:
            for _ in range(n):
                a = (np.array(raiz) + rnd.normal(0, [0.011, 0.017, 0.015])) * [lado, 1, 1]
                b = (np.array(fin) + rnd.normal(0, [0.019, 0.023, 0.019])) * [lado, 1, 1]
                frente = unidad(np.array([0.63 * lado, 0.22, 1 if a[2] > 0.05 else -0.7]))
                eje = unidad(b - a)
                cruz = unidad(np.cross(eje, frente) + rnd.normal(0, 0.26, 3))
                raiz_u = rnd.integers(4)
                ancho_t = ancho * rnd.uniform(0.66, 1.28)
                tono = np.array([34, 40, 52]) * rnd.uniform(0.65, 1.46)
                inicio = len(coords) + len(p['V'])
                for j in range(4):
                    t = j / 3
                    c = (1 - t) * a + t * b + (4 * t * (1 - t)) * (0.018 * frente + [0, 0.012, 0])
                    c -= 0.048 * frente * (1 - t)**2
                    for s in [-1, 1]:
                        coords.append(c + cruz * s * ancho_t * (0.16 + 0.33 * np.sin(t * np.pi)))
                        normales.append(unidad(frente + 0.35 * s * cruz + 0.12 * eje))
                        uv.append([(raiz_u + 0.5 + 0.479 * s) / 4, 0.995 - 0.985 * t])
                        color.append([*(tono * (0.74 + 0.42 * t)), 255])
                        w = np.zeros(len(huesos))
                        w[huesos['head'][0]], w[huesos['neck'][0]] = cabeza, 1 - cabeza
                        pesos.append(w)
                    if j:
                        i = inicio + (j - 1) * 2
                        tri += [(i, i + 1, i + 2), (i + 1, i + 3, i + 2)]
    for k, x in zip(('V', 'N', 'UV', 'COL', 'F', 'W'), (coords, normales, uv, color, tri, pesos)):
        p[k] = np.vstack([p[k], x])


def luna(cinto):
    # Dos segmentos de luna rota en acero pavonado sobre un cierre de cuero.
    # Cada vértice sigue el cinturón por la misma combinación de huesos.
    v, n, f, colores = [], [], [], []
    def relieve(x, y, z, normal, c):
        v.append([x, y + 1.194, z + 0.187 - 1.62 * x * x - 0.16 * y])
        n.append(unidad(np.array(normal) + [2 * x, 0.1, 0]))
        colores.append([*c, 85])
    def tira(filas, perfil, tono):
        anterior = None
        for x, y, z, a, r in filas:
            ini = len(v)
            for d, h, inclina, luz in perfil:
                relieve(x + a[0] * r * d, y + a[1] * r * d, z + h,
                        [a[0] * inclina, a[1] * inclina, 1], np.multiply(tono, luz))
            if anterior is not None:
                for j in range(len(perfil) - 1):
                    i, l = anterior + j, ini + j
                    f.extend([(i, i + 1, l), (i + 1, l + 1, l)])
            anterior = ini
    borde = [(-1, 0, -3, 0.45), (-0.68, 0.004, -0.3, 1), (0.68, 0.004, 0.3, 0.95), (1, 0, 3, 0.6)]
    def aro(cx, cy, r, grosor, alto, tono, inicio=0, fin=2 * np.pi, pasos=24):
        filas = []
        for t in np.linspace(0, 1, pasos + 1):
            a = inicio + (fin - inicio) * t
            u = np.array([np.cos(a), np.sin(a)])
            k = 1 if inicio == 0 else 0.08 + 0.98 * np.sin(t * np.pi)**0.84
            filas.append((cx + r * u[0], cy + r * u[1], alto, u, k * grosor))
        tira(filas, borde, tono)
    aro(0, 0, 0.047, 0.006, 0.001, [134, 137, 145])
    aro(0, 0, 0.030, 0.009, 0.005, [229, 185, 125], 0.40 * np.pi, 1.60 * np.pi)
    aro(0.004, 0, 0.029, 0.006, 0.005, [199, 157, 111], -0.36 * np.pi, 0.36 * np.pi)
    for s in (-1, 1):
        for x in [0.074, 0.112, 0.148]:
            aro(s * x, 0, 0.005, 0.004, 0.002, [148, 151, 163], pasos=10)
    w = cinto['W'][np.argmin(np.linalg.norm(cinto['V'] - [0, 1.19, 0.17], axis=1))]
    return dict(name='lunaRota', mat='hierro', V=np.array(v), N=np.array(n), F=np.array(f),
                COL=np.array(colores), W=np.tile(w, (len(v), 1)))


def iris():
    # Textura radial en espacio lineal. El borde incandescente rodea una pupila oscura.
    y, x = np.mgrid[-1:1:256j, -1:1:256j]
    r, a = np.hypot(x, y), np.arctan2(y, x)
    rayos = (0.68 + 0.14 * np.sin(29 * a + r * 7) +
             0.12 * np.sin(79 * a + np.sin(a * 11) * 2) + 0.06 * np.cos(a * 135))
    anillo = np.exp(-((r - 0.453) / 0.042)**2)
    nucleo = np.exp(-((r - 0.258) / 0.046)**2)
    vivo = paso(0.60, 0.415, r) * paso(0.181, 0.214, np.hypot(x, y * 0.73))
    rgb = np.stack([rayos + 0.46 * anillo, 0.002 + 0.035 * nucleo + 0.008 * anillo, 0.006 + 0.012 * nucleo], -1)
    brillo = 0.95 * np.exp(-((x + 0.154)**2 + (y - 0.142)**2) / 0.0019)
    return [0.003, 0.0004, 0.0007] + vivo[:, :, None] * rgb + brillo[:, :, None]


def texturas(origen, destino):
    for pieza in ('cuerpo', 'cabeza', 'mandibula', 'ojo'):
        archivo = 'ojo_lobo.webp' if pieza == 'ojo' else f'lobo_{pieza}_c.webp'
        if pieza == 'ojo':
            rgb = iris()
        else:
            img = bpy.data.images.load(str(origen / archivo))
            pix = np.empty(len(img.pixels), dtype='f')
            img.pixels.foreach_get(pix)
            rgb = pix.reshape(img.size[1], img.size[0], 4)[:, :, :3]
            # Carbón de reflejo frío. Mantener el color de la trufa y las encías.
            luz = rgb @ np.array([0.24, 0.66, 0.10], dtype='f')
            negro = luz[:, :, None] * np.array([0.155, 0.186, 0.245], dtype='f')
            negro += np.array([0.0012, 0.0016, 0.0021], dtype='f')
            mucosa = np.zeros_like(luz)
            if pieza != 'cuerpo':
                mucosa = paso(1.98, 3.15, rgb[:, :, 0] / (rgb[:, :, 1] + 0.002))
            rgb = negro + (rgb - negro) * mucosa[:, :, None]
            bpy.data.images.remove(img)
        alto, ancho = rgb.shape[:2]
        imagen = bpy.data.images.new(archivo, width=ancho, height=alto, alpha=False, float_buffer=True)
        datos = np.ones((alto, ancho, 4), dtype='f')
        datos[:, :, :3] = rgb
        imagen.pixels.foreach_set(datos.ravel())
        ajustes = bpy.context.scene.render.image_settings
        ajustes.file_format = 'WEBP'
        ajustes.color_mode = 'RGB'
        ajustes.quality = 94
        bpy.context.scene.view_settings.view_transform = 'Standard'
        imagen.save_render(filepath=str(destino / archivo))
        bpy.data.images.remove(imagen)


def armadura(h):
    arm = bpy.data.armatures.new('Esqueleto de combate')
    ob = bpy.data.objects.new('Vukán', arm)
    bpy.context.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode='EDIT')
    for b in h['bones']:
        e = arm.edit_bones.new(b['n'])
        e.head, e.tail = np.asarray(b['h']) @ EJES, np.asarray(b['t']) @ EJES
        if b['p']:
            e.parent = arm.edit_bones[b['p']]
    bpy.ops.object.mode_set(mode='OBJECT')
    arm.display_type = 'STICK'
    return ob


def material(p, destino):
    mat = bpy.data.materials.new(p['name'])
    if mat.node_tree is None:
        mat.use_nodes = True
    arbol = mat.node_tree
    bs = arbol.nodes.get('Principled BSDF')
    bs.inputs['Metallic'].default_value = 0.78 if p['mat'] == 'hierro' else 0
    bs.inputs['Roughness'].default_value = 0.68 if 'FUR' in p or p['mat'] == 'mechon' else 0.39

    def imagen(archivo, tipo='sRGB'):
        ruta = destino / archivo if (destino / archivo).exists() else ASSETS / archivo
        nodo = arbol.nodes.new('ShaderNodeTexImage')
        nodo.location = (-740, 240 if tipo == 'sRGB' else -120)
        nodo.image = bpy.data.images.load(str(ruta), check_existing=True)
        nodo.image.colorspace_settings.name = tipo
        return nodo.outputs[0]

    if 'COL' in p:
        nodo = arbol.nodes.new('ShaderNodeVertexColor')
        nodo.layer_name = 'Tono'
        nodo.location = (-450, 310)
        color = nodo.outputs[0]
        if p['mat'] == 'mechon':
            sep = arbol.nodes.new('ShaderNodeSeparateColor')
            sep.location = (-385, -245)
            arbol.links.new(imagen('mechon.webp', 'Non-Color'), sep.inputs[0])
            arbol.links.new(sep.outputs[1], bs.inputs['Alpha'])
    elif p['mat'] == 'ojo':
        color = imagen(p['tex'] + '.webp')
        arbol.links.new(color, bs.inputs['Emission Color'])
        bs.inputs['Emission Strength'].default_value = 2.2
        bs.inputs['Roughness'].default_value = 0.09
    else:
        color = imagen(p['tex'] + '_c.webp')
        normal = arbol.nodes.new('ShaderNodeNormalMap')
        normal.location = (-375, -150)
        arbol.links.new(imagen(p['tex'] + '_n.webp', 'Non-Color'), normal.inputs[1])
        arbol.links.new(normal.outputs[0], bs.inputs['Normal'])
    arbol.links.new(color, bs.inputs['Base Color'])
    return mat


def malla(p, arm, nombres, destino):
    mesh = bpy.data.meshes.new(p['name'])
    mesh.from_pydata((p['V'] @ EJES).tolist(), [], p['F'].astype(int).tolist())
    mesh.update()
    if mesh.validate():
        raise ValueError('Malla no válida ' + p['name'])
    mesh.shade_smooth()
    mesh.normals_split_custom_set_from_vertices((p['N'] @ EJES).tolist())
    if 'UV' in p:
        uv = mesh.uv_layers.new()
        ids = np.empty(len(mesh.loops), dtype=np.int32)
        mesh.loops.foreach_get('vertex_index', ids)
        uv.data.foreach_set('uv', p['UV'][ids].astype('f').ravel())
    if 'COL' in p:
        atr = mesh.color_attributes.new('Tono', 'BYTE_COLOR', 'POINT')
        atr.data.foreach_set('color_srgb', (p['COL'] / 255).astype('f').ravel())
    if 'FUR' in p:
        direcciones = (p['FUR'][:, :3] @ EJES).astype('f')
        mesh.attributes.new('Peinado', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', direcciones.ravel())
        mesh.attributes.new('Largo', 'FLOAT', 'POINT').data.foreach_set('value', p['FUR'][:, 3].astype('f'))
    mesh.materials.append(material(p, destino))
    obj = bpy.data.objects.new(p['name'], mesh)
    bpy.context.collection.objects.link(obj)
    obj.parent = arm
    obj.modifiers.new('Esqueleto', 'ARMATURE').object = arm
    for i, n in enumerate(nombres):
        ids = np.where(p['W'][:, i] > 0.0001)[0]
        if len(ids):
            grupo = obj.vertex_groups.new(name=n)
            for j in ids:
                grupo.add([int(j)], float(p['W'][j, i]), 'REPLACE')
    return obj


def estudio(arm):
    escena = bpy.context.scene
    escena.world = bpy.data.worlds.new('Noche')
    escena.world.color = (0.02, 0.025, 0.04)
    for nombre, lugar, tono, fuerza, tam in [
            ('Luna', (-2, -3, 3.8), (0.79, 0.86, 1), 410, 2.2),
            ('Contorno', (1.7, 1.5, 3.1), (0.32, 0.54, 1), 675, 1.25),
            ('Rincón rojo', (-2.0, 0.4, 1.7), (1, 0.08, 0.04), 235, 0.80),
            ('Ojos', (0.8, -1.7, 1.8), (1, 0.84, 0.62), 65, 0.80)]:
        lam = bpy.data.lights.new(nombre, 'AREA')
        lam.color = tono
        lam.energy = fuerza
        lam.size = tam
        ob = bpy.data.objects.new(nombre, lam)
        escena.collection.objects.link(ob)
        ob.location = lugar
        ob.rotation_euler = (Vector((0, 0, 1.48)) - ob.location).to_track_quat('-Z', 'Y').to_euler()
    cam = bpy.data.cameras.new('Retrato')
    ob = bpy.data.objects.new('Retrato', cam)
    escena.collection.objects.link(ob)
    escena.camera = ob
    ob.location = (1.35, -4.55, 2.15)
    ob.rotation_euler = (Vector((0, 0, 1.25)) - ob.location).to_track_quat('-Z', 'Y').to_euler()
    cam.lens = 65
    escena.render.resolution_x = escena.render.resolution_y = 1200
    escena.render.image_settings.file_format = 'PNG'
    for a in bpy.context.screen.areas:
        if a.type == 'VIEW_3D':
            a.spaces.active.shading.color_type = 'TEXTURE'
            a.spaces.active.overlay.show_overlays = False
            a.spaces.active.region_3d.view_perspective = 'CAMERA'
    bpy.context.view_layer.objects.active = arm
    arm.select_set(True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', type=Path, default=ASSETS)
    ap.add_argument('--salida', type=Path, default=ASSETS)
    ap.add_argument('--blend', type=Path)
    args = ap.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])
    fuente, destino = args.base.resolve(), args.salida.resolve()
    destino.mkdir(exist_ok=True, parents=True)
    base = fuente / 'lobo.mon'
    if base.exists():
        raw = base.read_bytes()
    else:
        raw = base64.b64decode(json.loads((fuente / 'lobo.json').read_text())['malla'])
    h, partes = decodifica(raw)
    if 'lunaRota' in partes:
        raise ValueError('Elige el modelo base anterior al rediseño para evitar aplicar la escultura dos veces')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    texturas(fuente, destino)
    huesos = {b['n']:(i, np.asarray(b['h']), np.asarray(b['t'])) for i, b in enumerate(h['bones'])}
    for n, p in partes.items():
        p['W'] = np.zeros((len(p['V']), len(huesos)))
        np.add.at(p['W'], (np.arange(len(p['V']))[:, None], p['SI']), p['SW'])
        esculpe(n, p, p['W'], huesos)
        if p['mat'] == 'ojo':
            # El ojo base abre nueve grados hacia fuera. Orientar la pupila al frente.
            v = p['N']
            p['UV'] = v[:, :2] * 0.49 + 0.5
            p['glow'] = 2.28
    melena(partes['mechonK'], huesos)
    partes['lunaRota'] = luna(partes['calzon'])
    rig = armadura(h)
    paquete = Pack()
    paquete.h.update(bones=h['bones'], meta=h['meta'])
    for n, p in partes.items():
        obj = malla(p, rig, huesos, destino)
        v = np.empty((len(obj.data.vertices), 3), dtype='f')
        obj.data.vertices.foreach_get('co', v.ravel())
        opc = {k: p[k] for k in ['mat', 'tex', 'doble', 'furmax', 'glow', 'sss'] if k in p}
        paquete.part(n, v @ EJES.T, p['N'], p.get('UV'), p['F'].astype(int), p['W'],
                     fur=p.get('FUR'), col=p['COL'] / 255 if 'COL' in p else None, **opc)
    mon = destino / 'lobo.mon'
    paquete.save(mon)
    datos = {'malla': base64.b64encode(mon.read_bytes()).decode()}
    (destino / 'lobo.json').write_text(json.dumps(datos, separators=(',', ':')))
    if args.blend:
        args.blend.parent.mkdir(parents=True, exist_ok=True)
        estudio(rig)
        bpy.ops.file.pack_all()
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=str(args.blend.resolve()), compress=True)
    print('Vukán listo', len(huesos), 'huesos', sum(len(p['F']) for p in partes.values()), 'triángulos')


if __name__ == '__main__':
    main()
