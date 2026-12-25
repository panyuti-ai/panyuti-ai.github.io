"""A room without walls, a camera, and a sheet with several pictures."""
import math

import bpy
from mathutils import Vector


def scene(w=560, h=560, n=24):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.samples = n
    s.cycles.use_denoising = True
    s.cycles.device = "CPU"
    s.render.resolution_x, s.render.resolution_y = w, h
    s.view_settings.view_transform = "AgX"
    s.world = bpy.data.worlds.new("w")
    s.world.use_nodes = True
    return s


def mat(name, col, rough=0.6):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*col, 1)
    b.inputs["Roughness"].default_value = rough
    return m


def shoot(path, at, to, lens=70):
    s = bpy.context.scene
    c = bpy.data.objects.get("cam")
    if not c:
        c = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
        s.collection.objects.link(c)
        s.camera = c
    c.data.lens = lens
    c.data.clip_start = 0.01
    c.location = at
    c.rotation_euler = (Vector(to) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    s.render.filepath = path
    bpy.ops.render.render(write_still=True)


def sheet(files, out, cols=2):
    from PIL import Image

    im = [Image.open(f).convert("RGB") for f in files]
    w, h = im[0].size
    s = Image.new("RGB", (w * cols, h * math.ceil(len(im) / cols)))
    for i, k in enumerate(im):
        s.paste(k, ((i % cols) * w, (i // cols) * h))
    s.save(out)
