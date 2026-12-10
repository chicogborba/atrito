# Renders do FAÍSCA-01 no Blender (Cycles, CPU). Uso:
#   blender -b -P render.py -- <pasta_saida> [nomes...] [--quick]
import bpy, sys, math, os
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = argv[0] if argv else '/tmp'
QUICK = '--quick' in argv
ONLY = [a for a in argv[1:] if not a.startswith('--')]
HERE = os.path.dirname(os.path.abspath(__file__))

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# ── importa o aparelho ──
bpy.ops.import_scene.gltf(filepath=os.path.join(HERE, 'faisca.glb'))
dev = [o for o in scene.objects]

def principled(mat):
    for n in mat.node_tree.nodes:
        if n.type == 'BSDF_PRINCIPLED':
            return n
    return None

for o in dev:
    if o.type != 'MESH':
        continue
    name = o.name.upper()
    for slot in o.material_slots:
        m = slot.material
        if not m or not m.use_nodes:
            continue
        p = principled(m)
        if name.startswith('TAMPA') and p:
            # acrílico fumê acetinado: transmite, levemente fosco, tingido de grafite
            p.inputs['Base Color'].default_value = (0.2, 0.205, 0.215, 1)
            p.inputs['Transmission Weight'].default_value = 1.0
            p.inputs['Roughness'].default_value = 0.14
            p.inputs['IOR'].default_value = 1.49
            for l in list(m.node_tree.links):
                if l.to_node.type == 'OUTPUT_MATERIAL' and l.to_socket.name == 'Volume':
                    m.node_tree.links.remove(l)
        elif name.startswith('OLED_TELA'):
            nt = m.node_tree
            tex = next((n for n in nt.nodes if n.type == 'TEX_IMAGE'), None)
            out = next((n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'), None)
            if tex and out:
                em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Strength'].default_value = 2.5
                nt.links.new(tex.outputs['Color'], em.inputs['Color']); nt.links.new(em.outputs['Emission'], out.inputs['Surface'])

# bounding box do aparelho (metros)
mn = Vector((1e9, 1e9, 1e9)); mx = Vector((-1e9, -1e9, -1e9))
for o in dev:
    if o.type == 'MESH':
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c)
            mn = Vector((min(mn[i], w[i]) for i in range(3))); mx = Vector((max(mx[i], w[i]) for i in range(3)))
center = (mn + mx) / 2
floor_z = mn.z

# ── render ──
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 24 if QUICK else 40
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.03
scene.cycles.use_denoising = True
scene.cycles.denoiser = 'OPENIMAGEDENOISE'
scene.cycles.max_bounces = 8
scene.cycles.transmission_bounces = 8
scene.cycles.caustics_reflective = False
scene.cycles.caustics_refractive = False
scene.cycles.blur_glossy = 1.0
scene.render.use_persistent_data = True
scene.render.resolution_x = 800 if QUICK else 1400
scene.render.resolution_y = 520 if QUICK else 910
scene.render.image_settings.file_format = 'JPEG'
scene.render.image_settings.quality = 92
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.view_settings.exposure = -1.6
scene.render.threads_mode = 'AUTO'

world = bpy.data.worlds.new('mundo'); scene.world = world; world.use_nodes = True
bg = world.node_tree.nodes['Background']

def clear_set():
    for o in list(scene.objects):
        if o.get('cenario'):
            bpy.data.objects.remove(o, do_unlink=True)

def tag(o):
    o['cenario'] = True
    return o

def mat(name, color, rough=0.6, metal=0.0, tex=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    p = principled(m)
    p.inputs['Base Color'].default_value = (*color, 1); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
    if tex == 'wood':
        nt = m.node_tree
        coord = nt.nodes.new('ShaderNodeTexCoord'); mapping = nt.nodes.new('ShaderNodeMapping'); mapping.inputs['Scale'].default_value = (2, 40, 2)
        wave = nt.nodes.new('ShaderNodeTexWave'); wave.wave_type = 'BANDS'; wave.inputs['Scale'].default_value = 3; wave.inputs['Distortion'].default_value = 6; wave.inputs['Detail'].default_value = 3
        ramp = nt.nodes.new('ShaderNodeValToRGB')
        ramp.color_ramp.elements[0].color = (0.055, 0.03, 0.018, 1); ramp.color_ramp.elements[1].color = (0.16, 0.09, 0.05, 1)
        nt.links.new(coord.outputs['Object'], mapping.inputs['Vector']); nt.links.new(mapping.outputs['Vector'], wave.inputs['Vector'])
        nt.links.new(wave.outputs['Fac'], ramp.inputs['Fac']); nt.links.new(ramp.outputs['Color'], p.inputs['Base Color'])
        p.inputs['Roughness'].default_value = 0.42
        p.inputs['Coat Weight'].default_value = 0.35
    return m

def sweep(color, rough=0.9):
    # fundo infinito: chão + curva + parede
    bpy.ops.mesh.primitive_plane_add(size=1)
    o = tag(bpy.context.object); o.name = 'fundo'
    me = o.data
    R, depth, width, h = 0.35, 1.2, 3.0, 1.4
    prof = [(depth, 0.0)] + [(-0.45 + R - math.sin(a) * R, R - math.cos(a) * R) for a in [i / 16 * math.pi / 2 for i in range(17)]] + [(-0.45, h)]
    # monta direto com from_pydata (mais simples)
    verts, faces = [], []
    for j, (y, z) in enumerate(prof):
        verts += [(-width / 2, y, floor_z + z), (width / 2, y, floor_z + z)]
        if j:
            a = (j - 1) * 2; faces.append((a, a + 1, a + 3, a + 2))
    me.clear_geometry(); me.from_pydata(verts, [], faces); me.update()
    for f in me.polygons: f.use_smooth = True
    o.data.materials.append(mat('papel', color, rough))
    # o fundo fica "atrás" (y positivo no Blender = pra trás do aparelho)
    o.rotation_euler = (0, 0, math.pi)
    return o

def floor_plane(m, size=4):
    bpy.ops.mesh.primitive_plane_add(size=size, location=(0, 0, floor_z))
    o = tag(bpy.context.object); o.data.materials.append(m); return o

def area(name, loc, target, size, power, color=(1, 1, 1), shape='RECTANGLE', size_y=None):
    d = bpy.data.lights.new(name, 'AREA'); d.energy = power; d.color = color; d.shape = shape; d.size = size
    if size_y: d.size_y = size_y
    o = tag(bpy.data.objects.new(name, d)); scene.collection.objects.link(o); o.location = loc
    v = Vector(target) - Vector(loc); o.rotation_euler = v.to_track_quat('-Z', 'Y').to_euler()
    return o

def camera(loc, target, lens=50, fstop=None, focus=None):
    c = bpy.data.cameras.new('cam'); c.lens = lens; c.sensor_width = 36
    o = tag(bpy.data.objects.new('cam', c)); scene.collection.objects.link(o); o.location = loc
    v = Vector(target) - Vector(loc); o.rotation_euler = v.to_track_quat('-Z', 'Y').to_euler()
    if fstop:
        c.dof.use_dof = True; c.dof.aperture_fstop = fstop
        e = tag(bpy.data.objects.new('foco', None)); scene.collection.objects.link(e); e.location = focus or target; c.dof.focus_object = e
    scene.camera = o
    return o

C = center
def P(x, y, z):  # posição relativa ao centro do aparelho
    return (C.x + x, C.y + y, C.z + z)

# ── cenários ──
def estudio():
    sweep((0.62, 0.6, 0.57))
    bg.inputs['Color'].default_value = (0.45, 0.45, 0.47, 1); bg.inputs['Strength'].default_value = 0.25
    area('softbox', P(-0.15, -0.25, 0.75), P(0, 0, 0), 0.9, 160, (1, 0.97, 0.93))
    area('regua', P(0.55, 0.15, 0.25), P(0, 0, 0), 0.08, 40, (0.92, 0.95, 1), size_y=0.9)
    area('rebate', P(-0.6, 0.1, 0.18), P(0, 0, 0), 0.6, 18, (1, 0.96, 0.9))

def madeira():
    floor_plane(mat('madeira', (0.1, 0.06, 0.03), tex='wood'))
    bg.inputs['Color'].default_value = (0.02, 0.02, 0.025, 1); bg.inputs['Strength'].default_value = 1.0
    area('janela', P(-0.6, -0.4, 0.55), P(0, 0, 0), 0.7, 120, (1, 0.9, 0.78))
    area('recorte', P(0.45, 0.45, 0.22), P(0, 0, 0.01), 0.1, 30, (0.75, 0.85, 1), size_y=0.6)

def terracota():
    sweep((0.62, 0.36, 0.27), 0.85)
    bg.inputs['Color'].default_value = (0.5, 0.42, 0.38, 1); bg.inputs['Strength'].default_value = 0.3
    area('softbox', P(0.2, -0.3, 0.7), P(0, 0, 0), 1.0, 170, (1, 0.96, 0.9))
    area('regua', P(-0.55, 0.2, 0.2), P(0, 0, 0), 0.08, 35, (1, 1, 1), size_y=0.9)

SHOTS = {
    # nome: (cenário, câmera)
    'estudio_heroi': (estudio, lambda: camera(P(-0.27, -0.36, 0.25), P(0, -0.004, -0.004), 70, 8)),
    'estudio_de_cima': (estudio, lambda: camera(P(0.0, -0.02, 0.62), P(0, 0, 0), 50)),
    'madeira_heroi': (madeira, lambda: camera(P(0.3, -0.34, 0.2), P(0, 0.0, -0.005), 70, 5.6)),
    'madeira_fios': (madeira, lambda: camera(P(-0.09, -0.16, 0.12), P(0, 0.04, 0.005), 85, 2.8, P(0, 0.035, 0.012))),
    'terracota_lateral': (terracota, lambda: camera(P(-0.36, -0.12, 0.09), P(0, 0, -0.006), 75, 6)),
    'estudio_acordes': (estudio, lambda: camera(P(0.05, -0.2, 0.08), P(0, -0.055, 0.004), 90, 2.8, P(0, -0.063, 0.012))),
}

current = None
for name, (setup, cam) in SHOTS.items():
    if ONLY and name not in ONLY:
        continue
    if current is not setup:
        clear_set(); setup(); current = setup
    else:
        for o in [o for o in scene.objects if o.get('cenario') and o.type in ('CAMERA', 'EMPTY')]:
            bpy.data.objects.remove(o, do_unlink=True)
    cam()
    scene.render.filepath = os.path.join(OUT, f'faisca_{name}.jpg')
    bpy.ops.render.render(write_still=True)
    print('RENDER_OK', name, flush=True)
