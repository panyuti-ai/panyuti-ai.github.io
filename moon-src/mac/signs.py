"""The signs of the programs on the laptop: small things made in Blender, seen from the front.

    python mac/signs.py             writes data/signs.webp, four in a row, 256 dots each
    python mac/signs.py mail shell  only these, as pictures in out/mac, to look at them

Needs data/wall.webp (the photo in the sign of the photos), and fonts in out/mac/fonts: tc.ttf (Noto Sans TC), inter.ttf, jet.ttf."""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "../things"))
import bpy  # noqa: before everything else
from kit import *
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT, DATA = os.path.join(HERE, "../out/mac"), os.path.join(HERE, "../data")
N = 512
COL = None


def lin(h):
    return (*srgb(h), 1)


def mat(name, col, rough=0.45, metal=0.0, col2=None, y=(-0.4, 0.4), coat=0.0, glow=0.0, image=None, spec=0.5, bumpy=0.0):
    """col2: the colour at the lower end, when it changes from top to bottom"""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    p = t.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = lin(col)
    p.inputs["Roughness"].default_value, p.inputs["Metallic"].default_value = rough, metal
    p.inputs["Coat Weight"].default_value, p.inputs["Coat Roughness"].default_value = coat, 0.08
    p.inputs["Specular IOR Level"].default_value = spec
    if col2 or image:
        g = t.nodes.new("ShaderNodeNewGeometry")
        s = t.nodes.new("ShaderNodeSeparateXYZ")
        t.links.new(g.outputs["Position"], s.inputs[0])
    if col2:
        r = t.nodes.new("ShaderNodeMapRange")
        t.links.new(s.outputs[1], r.inputs[0])
        r.inputs[1].default_value, r.inputs[2].default_value = y
        k = t.nodes.new("ShaderNodeMix")
        k.data_type = "RGBA"
        t.links.new(r.outputs[0], k.inputs[0])
        k.inputs[6].default_value, k.inputs[7].default_value = lin(col2), lin(col)
        t.links.new(k.outputs[2], p.inputs["Base Color"])
    if image:
        c = t.nodes.new("ShaderNodeCombineXYZ")
        for i in (0, 1):
            r = t.nodes.new("ShaderNodeMapRange")
            r.clamp = False
            t.links.new(s.outputs[i], r.inputs[0])
            r.inputs[1].default_value, r.inputs[2].default_value = image[1][i * 2], image[1][i * 2 + 1]
            t.links.new(r.outputs[0], c.inputs[i])
        q = t.nodes.new("ShaderNodeTexImage")
        q.image = bpy.data.images.load(image[0], check_existing=True)
        q.extension = "EXTEND"
        t.links.new(c.outputs[0], q.inputs[0])
        t.links.new(q.outputs[0], p.inputs["Base Color"])
        t.links.new(q.outputs[0], p.inputs["Emission Color"])
        p.inputs["Emission Strength"].default_value = image[2]
        p.inputs["Base Color"].default_value = (0, 0, 0, 1)
    elif glow:
        p.inputs["Emission Color"].default_value = lin(col)
        p.inputs["Emission Strength"].default_value = glow
    if bumpy:
        n = t.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = 26
        t.links.new(t.nodes.new("ShaderNodeNewGeometry").outputs["Position"], n.inputs["Vector"])
        n.inputs["Detail"].default_value = 6
        b = t.nodes.new("ShaderNodeBump")
        b.inputs["Distance"].default_value = bumpy
        t.links.new(n.outputs[0], b.inputs["Height"])
        t.links.new(b.outputs[0], p.inputs["Normal"])
    return m


def put(o, m, at=(0, 0, 0), rot=(0, 0, 0), size=1.0):
    move(o, at, rot, size)
    o.data.materials.clear()
    o.data.materials.append(m)
    return o


def squircle(a, n=5.0, k=160):
    t = np.arange(k) / k * 2 * PI
    c, s = np.cos(t), np.sin(t)
    return np.stack([np.sign(c) * np.abs(c) ** (2 / n) * a, np.sign(s) * np.abs(s) ** (2 / n) * a], 1)


def tile(a, b, rough=0.38, **k):
    """the plate everything lies on. its upper side is at z = 0"""
    return put(plate(squircle(0.403), 0.05, 0.010, 4), mat("tile", a, rough, col2=b, coat=0.15, **k), (0, 0, -0.05))


def text(s, font, size, deep, m, at, round_=0.006):
    c = bpy.data.curves.new("t", "FONT")
    c.body, c.size = s, size
    c.font = bpy.data.fonts.load(f"{OUT}/fonts/{font}.ttf", check_existing=True)
    c.align_x, c.align_y = "CENTER", "CENTER"
    c.extrude, c.bevel_depth, c.bevel_resolution = deep / 2, round_, 3
    o = bpy.data.objects.new("t", c)
    bpy.context.scene.collection.objects.link(o)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    bpy.data.objects.remove(o)
    o = bpy.data.objects.new("t", me)
    bpy.context.scene.collection.objects.link(o)
    p = points(o)
    lo, hi = p.min(0), p.max(0)
    return put(o, m, (at[0] - (lo[0] + hi[0]) / 2, at[1] - (lo[1] + hi[1]) / 2, at[2] + deep / 2))


def soft(outline, h, r, seg=4):
    """a plate of any shape with round edges. it lies on z = 0"""
    from shapely.geometry import Polygon

    p = Polygon(np.asarray(outline)[:, :2]).buffer(0)
    p = max(p.geoms, key=lambda q: q.area) if hasattr(p, "geoms") else p
    q = np.array(p.simplify(0.0002).exterior.coords)[:-1]
    c = bpy.data.curves.new("p", "CURVE")
    c.dimensions, c.fill_mode = "2D", "BOTH"
    c.extrude, c.bevel_depth, c.bevel_resolution, c.offset = max(h / 2 - r, 0), r, seg, -r
    k = c.splines.new("POLY")
    k.points.add(len(q) - 1)
    for a, b in zip(k.points, q):
        a.co = (*b, 0, 1)
    k.use_cyclic_u = True
    o = bpy.data.objects.new("p", c)
    bpy.context.scene.collection.objects.link(o)
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o)
    o = bpy.data.objects.new("p", me)
    bpy.context.scene.collection.objects.link(o)
    do(o, "WELD", merge_threshold=0.00005)
    o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))
    sharp(o, 40)
    return move(o, (0, 0, h / 2))


def line(pts, r, m, at=(0, 0, 0), n=40):
    p = np.array(pts, float)
    o = tube(p, r, n, 18)
    put(o, m, at)
    for q in (p[0], p[-1]):
        put(ball(r, 20, 12), m, np.array(q) + np.array(at))
    return o


def corner(pts, r, m, at):
    """a bent stick with sharp turns but round ends"""
    for a, b in zip(pts[:-1], pts[1:]):
        put(tube([(*a, 0), (*b, 0)], r, 0, 20), m, at)
    for a in pts:
        put(ball(r, 22, 14), m, (a[0] + at[0], a[1] + at[1], at[2]))


# ---- the things
def me():
    tile("#ffc46b", "#ee7f2f")
    white = mat("white", "#f3f1ec", 0.3, coat=0.4)
    grey = mat("grey", "#c9cdd4", 0.4, coat=0.3)
    gold = mat("gold", "#e79a2b", 0.12, 1.0)
    # shoulders, cut off by the edge of the plate
    a = np.linspace(0, 2 * PI, 90)[:-1]
    from shapely.geometry import Polygon

    body = Polygon([(math.cos(t) * 0.270, -0.395 + math.sin(t) * 0.265) for t in a]).intersection(Polygon(squircle(0.394))).buffer(-0.024).buffer(0.024)
    put(soft(np.array(body.exterior.coords)[:-1][::-1], 0.075, 0.022, 6), white, (0, 0, 0.0))
    put(soft(rect(0.270, 0.052, 0.024, 8), 0.05, 0.016, 4), grey, (0, -0.138, 0.062))
    put(ball(0.205, 64, 40), white, (0, 0.075, 0.12), (0, 0, 0), (1, 0.98, 0.9))
    v = ball(0.165, 64, 40)
    put(v, gold, (0, 0.062, 0.205), (0, 0, 0), (1.0, 0.80, 0.78))
    put(ring(0.163, 0.013, 70, 12), grey, (0, 0.062, 0.225), (0, 0, 0), (1.0, 0.80, 1))
    for s in (-1, 1):
        put(lathe([(0, 0.05), (0.035, 0.05), (0.046, 0.038), (0.046, 0)], 30), grey, (s * 0.185, 0.07, 0.12), (0, s * 90, 0))
    put(soft(rect(0.105, 0.060, 0.012, 4), 0.02, 0.006), mat("box", "#d5dae2", 0.35), (0, -0.252, 0.074))
    for x, c in ((-0.028, "#e2564a"), (0, "#3f8fe0"), (0.028, "#f2c23e")):
        put(lathe([(0, 0.012), (0.008, 0.012), (0.010, 0.008), (0.010, 0)], 20), mat("b" + c, c, 0.3), (x, -0.252, 0.092))


def school():
    tile("#74b7f2", "#2a68bd")
    navy = mat("navy", "#20283a", 0.55)
    edge = mat("edge", "#10151f", 0.5)
    gold = mat("gold", "#f4b63f", 0.28, 0.6)
    tilt = dict(rot=(-56, 0, 0))
    skull = lathe([(0.150, 0.0), (0.160, 0.02), (0.166, 0.12), (0.160, 0.128)], 60)
    put(skull, edge, (0, -0.085, 0.10), (-62, 0, 0), (1, 1, 1))
    b = soft(np.array([(0.0, -0.245), (0.245, 0), (0, 0.245), (-0.245, 0)]) * 1.14, 0.022, 0.006, 3)
    put(b, navy, (0, 0.045, 0.20), (-52, 0, 0))
    put(lathe([(0, 0.016), (0.014, 0.016), (0.019, 0.008), (0.019, 0)], 24), gold, (0, 0.063, 0.212), (-52, 0, 0))
    # along the board, over its edge, and down
    on = lambda u, v: (u, 0.045 + 0.616 * v + 0.024, 0.2 - 0.788 * v + 0.020)
    line([on(0, 0), on(0.07, -0.012), on(0.14, -0.034), on(0.200, -0.066), (0.222, 0.000, 0.275), (0.224, -0.05, 0.270), (0.224, -0.115, 0.265)], 0.0075, gold)
    put(lathe([(0, 0.112), (0.014, 0.108), (0.018, 0.092), (0.013, 0.082), (0.026, 0.0), (0, 0.0)], 26), gold, (0.224, -0.225, 0.262), (-90, 0, 0))


def skills():
    tile("#4fd0b0", "#12806f")
    w = mat("white", "#ffffff", 0.28, coat=0.5)
    r, z = 0.030, 0.062
    corner([(-0.135, 0.125), (-0.262, 0), (-0.135, -0.125)], r, w, (0, 0, z))
    corner([(0.135, 0.125), (0.262, 0), (0.135, -0.125)], r, w, (0, 0, z))
    corner([(0.052, 0.182), (-0.052, -0.182)], r, w, (0, 0, z))


def certs():
    tile("#fffaf0", "#ead9b8")
    blue, blue2 = mat("blue", "#2f74c8", 0.5), mat("blue2", "#215aa3", 0.5)
    gold, deep = mat("gold", "#f0ae38", 0.26, 0.75), mat("deep", "#d98f22", 0.3, 0.75)
    for s, m in ((-1, blue2), (1, blue)):
        q = [(-0.066, 0.0), (0.066, 0.0), (0.066, -0.262), (0, -0.212), (-0.066, -0.262)]
        put(soft(np.array(q)[::-1], 0.016, 0.004, 2), m, (s * 0.062, 0.0, 0.028 + 0.004 * s), (0, 0, s * 17))
    n = 18
    t = np.arange(n * 10) / (n * 10) * 2 * PI
    r = 0.190 + 0.0105 * np.cos(t * n)
    put(soft(np.stack([np.cos(t) * r, np.sin(t) * r], 1), 0.045, 0.014, 4), deep, (0, 0.075, 0.045))
    put(lathe([(0.158, 0.0), (0.158, 0.014), (0.150, 0.021), (0.142, 0.014), (0.138, 0.010), (0, 0.010)], 80), gold, (0, 0.075, 0.088))
    w = mat("white", "#ffffff", 0.3, coat=0.4)
    corner([(-0.068, 0.078), (-0.018, 0.026), (0.078, 0.128)], 0.0185, w, (0, 0, 0.112))


def free():
    tile("#ff9a80", "#dd4250")
    w, dark = mat("white", "#fbf7f2", 0.32, coat=0.5), mat("dark", "#2f3442", 0.4, coat=0.3)
    P = [(-0.150, 0.135), (-0.080, 0.150), (0.0, 0.143), (0.080, 0.150), (0.150, 0.135), (0.232, 0.075), (0.272, -0.060), (0.262, -0.165), (0.205, -0.190), (0.150, -0.140), (0.095, -0.080), (0, -0.074), (-0.095, -0.080), (-0.150, -0.140), (-0.205, -0.190), (-0.262, -0.165), (-0.272, -0.060), (-0.232, 0.075)]
    o = smoothline(P, 120, closed=True)[:-1]
    put(soft(o, 0.115, 0.050, 8), w, (0, 0.015, 0.012))
    z = 0.127
    a, b = 0.0525, 0.018
    cross = [(b, b), (b, a), (-b, a), (-b, b), (-a, b), (-a, -b), (-b, -b), (-b, -a), (b, -a), (b, -b), (a, -b), (a, b)]
    put(soft(np.array(cross) + 0, 0.022, 0.007), dark, (-0.142, 0.058, z))
    for a, c in ((0, "#e94f5c"), (90, "#f6b93b"), (180, "#3f8fe0"), (270, "#3dbb7c")):
        put(lathe([(0, 0.019), (0.014, 0.018), (0.0205, 0.011), (0.0205, 0)], 28), mat("b" + c, c, 0.25, coat=0.6), (0.142 + math.cos(math.radians(a)) * 0.043, 0.058 + math.sin(math.radians(a)) * 0.043, z))
    for s in (-1, 1):
        put(lathe([(0.040, 0), (0.042, 0.008), (0.036, 0.010)], 40), dark, (s * 0.068, -0.030, z - 0.004))
        put(lathe([(0, 0.022), (0.020, 0.024), (0.031, 0.030), (0.034, 0.024), (0.026, 0.010), (0.020, 0)], 40), dark, (s * 0.068, -0.030, z))


def bubble(w, h, r, side):
    from shapely.geometry import Polygon

    x = side * (w / 2 - r * 1.05)
    tail = Polygon([(x - side * 0.085, -h / 2 + 0.03), (x + side * 0.020, -h / 2 - 0.070), (x + side * 0.030, -h / 2 + 0.03)])
    p = Polygon(rect(w, h, r, 10)).union(tail)
    return np.array(p.buffer(0.008).buffer(-0.027).buffer(0.019).exterior.coords)[:-1]


def talk():
    tile("#8f95f5", "#4a3fc4")
    w, b = mat("white", "#ffffff", 0.3, coat=0.5), mat("ink", "#4a3fc4", 0.4)
    y, d = mat("yellow", "#ffd15c", 0.3, coat=0.5), mat("ink2", "#6d4300", 0.45)
    put(soft(bubble(0.340, 0.285, 0.085, -1), 0.045, 0.016, 5), w, (-0.095, 0.105, 0.012))
    text("文", "tc", 0.52, 0.012, b, (-0.095, 0.105, 0.055), 0.003)
    put(soft(bubble(0.300, 0.250, 0.080, 1), 0.045, 0.016, 5), y, (0.125, -0.105, 0.072))
    text("A", "inter", 0.30, 0.012, d, (0.125, -0.105, 0.115), 0.003)


def photos():
    tile("#ffffff", "#e3e7ee")
    wall = f"{DATA}/wall.webp"
    im = Image.open(wall).convert("RGB")
    w, h = im.size
    s = int(h * 0.80)
    x = int(w * 0.5 - s / 2)
    im.crop((x, int(h * 0.17), x + s, int(h * 0.17) + s)).resize((640, 640), Image.LANCZOS).save(f"{OUT}/sign-photo.png")
    k = 0.330
    put(plate(squircle(k, 5), 0.004, 0.0), mat("photo", "#000000", 0.5, image=(f"{OUT}/sign-photo.png", (-k, k, -k, k), 0.60), spec=0.0), (0, 0, 0.0))
    o = squircle(k + 0.004, 5)
    put(sweep(np.column_stack([o, o[:, 0] * 0]), circle(0.0075, 10), closed=True, smooth=180), mat("rim", "#f4f5f8", 0.3, coat=0.4), (0, 0, 0.004))
    put(lathe([(0, 0.0), (0.034, 0.0)][::-1], 40), mat("moon", "#fff4dc", 0.5, glow=1.1), (0.165, 0.180, 0.010))


def craft():
    white, dark = mat("white", "#eceff4", 0.35, coat=0.3), mat("dark", "#23262e", 0.35)
    foil = mat("foil", "#ffb84a", 0.26, 1.0, bumpy=0.010)
    t = np.arange(8) / 8 * 2 * PI + PI / 8
    put(soft(np.stack([np.cos(t) * 0.150, np.sin(t) * 0.072], 1), 0.13, 0.014, 2), foil, (0, -0.045, 0.02))
    put(soft(np.stack([np.cos(t) * 0.118, np.sin(t) * 0.100], 1), 0.13, 0.018, 3), white, (0, 0.098, 0.02))
    for s in (-1, 1):
        put(soft(np.array([(-0.028, -0.024), (0.032, -0.024), (0.020, 0.030), (-0.028, 0.030)]) * (s, 1), 0.010, 0.003), dark, (s * 0.044, 0.112, 0.148))
        line([(s * 0.105, -0.055, 0.09), (s * 0.205, -0.180, 0.09)], 0.0095, white, n=0)
        line([(s * 0.105, -0.100, 0.09), (s * 0.190, -0.160, 0.09)], 0.006, white, n=0)
        put(ball(0.030, 26, 12, 0.35), foil, (s * 0.210, -0.192, 0.09), (-90, 0, 0))
    line([(0.045, 0.190, 0.08), (0.072, 0.262, 0.08)], 0.0055, white, n=0)
    put(ball(0.030, 24, 14, 0.5), white, (0.078, 0.272, 0.09), (-50, 0, 30))
    put(lathe([(0.018, 0.045), (0.034, 0.0)], 26), dark, (0, -0.158, 0.08), (-90, 0, 0))
    put(lathe([(0, -0.085), (0.012, -0.055), (0.021, -0.022), (0.018, 0.0), (0, 0.0)], 24), mat("fire", "#ffb347", 0.5, glow=5.0), (0, -0.162, 0.08), (-90, 0, 0))


def ship():
    """the same one, without a fire, for the game"""
    craft()
    for o in list(bpy.data.objects):
        if o.data and o.data.materials and o.data.materials[0].name.startswith("fire"):
            bpy.data.objects.remove(o)
    for o in bpy.data.objects:
        o.data.transform(Matrix.Translation((0, -0.045, 0)))


def earth():
    """home, for the sky of the game. Taiwan is in the middle"""
    o = ball(0.44, 96, 64)
    m = bpy.data.materials.new("earth")
    m.use_nodes = True
    t = m.node_tree
    n = lambda kind, **k: (lambda q: [setattr(q, a, b) for a, b in k.items()] and q or q)(t.nodes.new("ShaderNode" + kind))
    geo = n("NewGeometry")
    f, l = math.radians(23.5), math.radians(121)
    east, north, out = (-math.sin(l), math.cos(l), 0), (-math.sin(f) * math.cos(l), -math.sin(f) * math.sin(l), math.cos(f)), (math.cos(f) * math.cos(l), math.cos(f) * math.sin(l), math.sin(f))
    c = n("CombineXYZ")
    for i in range(3):
        d = n("VectorMath", operation="DOT_PRODUCT")
        t.links.new(geo.outputs["Normal"], d.inputs[0])
        d.inputs[1].default_value = [k[i] * (-1 if i == 1 else 1) for k in (east, north, out)]
        t.links.new(d.outputs["Value"], c.inputs[i])
    q = n("TexEnvironment")
    q.image = bpy.data.images.load(f"{DATA}/earth-day.webp")
    t.links.new(c.outputs[0], q.inputs[0])
    s = n("VectorMath", operation="DOT_PRODUCT")
    t.links.new(geo.outputs["Normal"], s.inputs[0])
    s.inputs[1].default_value = Vector((-0.55, 0.45, 0.70)).normalized()
    r = n("MapRange", interpolation_type="SMOOTHSTEP")
    t.links.new(s.outputs["Value"], r.inputs[0])
    r.inputs[1].default_value, r.inputs[2].default_value, r.inputs[4].default_value = -0.12, 0.8, 1.25
    e = n("Emission")
    t.links.new(q.outputs[0], e.inputs[0])
    t.links.new(r.outputs[0], e.inputs[1])
    air, w, k = n("Emission"), n("LayerWeight"), n("Math", operation="MULTIPLY")
    air.inputs[0].default_value = lin("#7db7ff")
    w.inputs[0].default_value = 0.28
    t.links.new(w.outputs["Facing"], k.inputs[0])
    t.links.new(r.outputs[0], k.inputs[1])
    t.links.new(k.outputs[0], air.inputs[1])
    a = n("AddShader")
    t.links.new(e.outputs[0], a.inputs[0])
    t.links.new(air.outputs[0], a.inputs[1])
    t.links.new(a.outputs[0], t.nodes["Material Output"].inputs[0])
    put(o, m)


def lander():
    tile("#2a3a78", "#0b1027")
    ground = mat("ground", "#b4b6bd", 0.95, bumpy=0.006)
    # the ground: a slice of a large ball, cut to the shape of the plate
    q = squircle(0.402)
    low = [p for p in q if p[1] < -0.17]
    low = sorted(low, key=lambda p: math.atan2(p[1], p[0]))
    top = [(x, -0.185 + 0.030 * math.cos(x * 4.0) + 0.006 * math.sin(x * 31)) for x in np.linspace(low[-1][0], low[0][0], 40)]
    put(soft(np.array([tuple(p) for p in low] + top[1:-1]), 0.03, 0.010, 3), ground, (0, 0, 0.001))
    for x, y, k in ((-0.255, -0.275, 0.040), (-0.055, -0.315, 0.062), (0.150, -0.268, 0.030), (0.265, -0.300, 0.046), (-0.170, -0.355, 0.024), (0.105, -0.365, 0.020)):
        put(lathe([(1.28 * k, 0), (1.05 * k, 0.16 * k), (0.92 * k, 0.17 * k), (0.70 * k, 0.03 * k), (0, 0.01 * k)], 40), ground, (x, y, 0.029), (0, 0, 0), (1, 0.62, 1.1))
    craft()
    star = mat("star", "#ffffff", 0.5, glow=2.5)
    for x, y, r in ((-0.25, 0.26, 0.0085), (-0.14, 0.32, 0.005), (0.24, 0.19, 0.007), (0.31, 0.03, 0.005), (-0.31, 0.06, 0.0065), (0.20, 0.315, 0.0045), (-0.22, 0.13, 0.004)):
        put(ball(r, 14, 8), star, (x, y, 0.004))


def shell():
    put(plate(squircle(0.403), 0.05, 0.012, 4), mat("rim", "#dfe3ea", 0.25, 0.9, col2="#8e95a2"), (0, 0, -0.05))
    put(plate(squircle(0.372, 5.2), 0.004, 0.0015, 2), mat("glass", "#2b303a", 0.14, col2="#0c0e13", coat=0.6), (0, 0, 0))
    w = mat("ink", "#f3f6fa", 0.4, glow=0.55)
    corner([(-0.225, 0.190), (-0.130, 0.105), (-0.225, 0.020)], 0.0165, w, (0, 0, 0.010))
    corner([(-0.070, 0.010), (0.075, 0.010)], 0.0165, w, (0, 0, 0.010))


def mail():
    tile("#62c4ff", "#1773ea")
    w, w2, w3 = mat("white", "#ffffff", 0.36, coat=0.3), mat("w2", "#f1f5fa", 0.4), mat("w3", "#dfe8f3", 0.4)
    a, b = 0.275, 0.182
    put(soft(rect(a * 2, b * 2, 0.036, 8), 0.030, 0.008, 3), w3, (0, 0, 0.010))
    # the two sides and the lower flap, then the upper one over them
    put(soft(np.array([(-a + 0.012, -b + 0.006), (a - 0.012, -b + 0.006), (0.024, 0.030), (0, 0.042), (-0.024, 0.030)]), 0.010, 0.004, 3), w2, (0, 0, 0.036))
    q = smoothline([(-a + 0.020, b - 0.006, 0), (0, b, 0), (a - 0.020, b - 0.006, 0)], 9)[:, :2]
    tip = [(a - 0.004, b - 0.030), (0.040, -0.030), (0.016, -0.047), (-0.016, -0.047), (-0.040, -0.030), (-a + 0.004, b - 0.030)]
    put(soft(np.array([tuple(k) for k in q] + tip)[::-1], 0.014, 0.006, 4), w, (0, 0, 0.050))


def folder(extra=None):
    back, front = mat("back", "#3f9be6", 0.45, col2="#3a92da"), mat("front", "#8ad0ff", 0.35, col2="#4ea9ee", y=(-0.27, 0.2), coat=0.2)
    P = [(-0.36, -0.27), (0.36, -0.27), (0.36, 0.235), (-0.055, 0.235), (-0.105, 0.290), (-0.36, 0.290)]
    from shapely.geometry import Polygon  # noqa
    round_ = lambda p, r: np.array(Polygon(p).buffer(-r).buffer(2 * r).buffer(-r).exterior.coords)[:-1]
    put(soft(round_(P, 0.028), 0.030, 0.006, 3), back, (0, 0, -0.02))
    put(soft(rect(0.60, 0.10, 0.012, 4), 0.006, 0.002), mat("paper", "#ffffff", 0.5), (0, 0.175, 0.011))
    put(soft(rect(0.735, 0.450, 0.036, 8), 0.030, 0.010, 4), front, (0, -0.052, 0.020))
    if extra:
        extra(mat("press", "#3f97de", 0.5))


def folder1():
    def cap(m):
        put(soft(np.array([(0, -0.062), (0.135, 0), (0, 0.062), (-0.135, 0)]), 0.006, 0.002), m, (0, -0.028, 0.047))
        a = [(-0.075, -0.005), (-0.075, -0.062), (-0.035, -0.086), (0, -0.090), (0.035, -0.086), (0.075, -0.062), (0.075, -0.005), (0, -0.040)]
        put(soft(np.array(a), 0.006, 0.002), m, (0, -0.052, 0.047))
        corner([(0.128, -0.035), (0.128, -0.110)], 0.007, m, (0, 0, 0.049))

    folder(cap)


def folder2():
    def seal(m):
        put(ring(0.062, 0.011, 50, 12), m, (0, -0.022, 0.050), size=(1, 1, 0.5))
        corner([(-0.027, -0.022), (-0.007, -0.043), (0.030, -0.001)], 0.009, m, (0, 0, 0.049))
        for s in (-1, 1):
            corner([(s * 0.030, -0.090), (s * 0.050, -0.158)], 0.010, m, (0, 0, 0.049))

    folder(seal)


def bin_():
    wire = mat("wire", "#cdd3dc", 0.22, 0.95)
    glass = mat("in", "#e9edf3", 0.35, col2="#bcc4d0")
    r0, r1, h = 0.205, 0.262, 0.56
    y = lambda k: -0.300 + k * h
    # seen from a little above: rings are flat ovals
    f = 0.20
    put(soft(np.array([(-r0, y(0)), *[(math.cos(a) * r0, y(0) + math.sin(a) * r0 * f) for a in np.linspace(PI, 2 * PI, 30)][1:-1], (r0, y(0)), (r1, y(1)), *[(math.cos(a) * r1, y(1) + math.sin(a) * r1 * f) for a in np.linspace(0, PI, 30)][1:-1], (-r1, y(1))]), 0.006, 0), glass, (0, 0, -0.02))
    for k, w in ((0, 0.010), (1, 0.017), (0.94, 0.006)):
        r = r0 + (r1 - r0) * k
        put(ring(r, w, 80, 12), wire, (0, y(k), 0.05), (-(90 - math.degrees(math.asin(f))), 0, 0))
    for i in range(17):
        for d in (-1, 1):
            a0 = PI + (i / 16) * PI
            p = []
            for k in np.linspace(0, 1, 9):
                a, r = a0 + d * k * 0.62, r0 + (r1 - r0) * k
                if not PI <= a <= 2 * PI:
                    continue
                p.append((math.cos(a) * r, y(k) + math.sin(a) * r * f, 0.05 - math.sin(a) * r * 0.5))
            if len(p) > 2:
                put(tube(p, 0.0042, 0, 8), wire)


ALL = dict(me=me, school=school, skills=skills, certs=certs, free=free, talk=talk, photos=photos, lander=lander, shell=shell, mail=mail, folder1=folder1, folder2=folder2, bin=bin_, ship=ship, earth=earth)


def shot(name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ALL[name]()
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.cycles.samples = 48
    s.cycles.use_denoising = True
    s.render.film_transparent = True
    s.render.resolution_x = s.render.resolution_y = N
    s.view_settings.view_transform = "Standard"
    s.world = bpy.data.worlds.new("w")
    s.world.use_nodes = True
    # a studio: bright above, dark below, so that gold has something to mirror
    t = s.world.node_tree
    b = t.nodes["Background"]
    b.inputs[1].default_value = 1.0
    g, x = t.nodes.new("ShaderNodeTexCoord"), t.nodes.new("ShaderNodeSeparateXYZ")
    k = t.nodes.new("ShaderNodeValToRGB")
    k.color_ramp.elements[0].color, k.color_ramp.elements[1].color = (0.12, 0.13, 0.17, 1), (1.35, 1.38, 1.45, 1)
    for at, c in ((0.30, (0.34, 0.33, 0.36, 1)), (0.50, (0.52, 0.53, 0.56, 1)), (0.62, (0.78, 0.80, 0.84, 1))):
        k.color_ramp.elements.new(at).color = c
    m = t.nodes.new("ShaderNodeMapRange")
    m.inputs[1].default_value = -1
    t.links.new(g.outputs["Generated"], x.inputs[0])
    t.links.new(x.outputs[1], m.inputs[0])
    t.links.new(m.outputs[0], k.inputs[0])
    t.links.new(k.outputs[0], b.inputs[0])
    for at, e, size in (((-0.5, 1.5, 2.0), 27, 1.2), ((0.9, 0.5, 2.2), 7, 0.7), ((0, -1.6, 1.2), 4, 1.0)):
        l = bpy.data.lights.new("l", "AREA")
        l.energy, l.size = e, size
        o = bpy.data.objects.new("l", l)
        o.location = at
        o.rotation_euler = (-Vector(at)).to_track_quat("-Z", "Y").to_euler()
        s.collection.objects.link(o)
    c = bpy.data.objects.new("c", bpy.data.cameras.new("c"))
    c.data.type, c.data.ortho_scale, c.location = "ORTHO", 1, (0, 0, 3)
    s.collection.objects.link(c)
    s.camera = c
    s.render.filepath = f"{OUT}/sign-{name}.png"
    bpy.ops.render.render(write_still=True)
    if name in ("ship", "earth"):
        return
    # a soft shadow under it
    im = Image.open(s.render.filepath).convert("RGBA")
    a = im.getchannel("A")
    sh = Image.new("L", im.size, 0)
    sh.paste(a, (0, int(N * 0.012)))
    sh = sh.filter(ImageFilter.GaussianBlur(N * 0.014)).point(lambda v: int(v * 0.42))
    out = Image.merge("RGBA", (*[Image.new("L", im.size, 0)] * 3, sh))
    out.alpha_composite(im)
    out.save(s.render.filepath)


want = [a for a in sys.argv[1:] if a in ALL] or list(ALL)
for n in want:
    shot(n)
    print(n, flush=True)
if all(os.path.exists(f"{OUT}/sign-{n}.png") for n in ALL):
    s = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    for i, n in enumerate(ALL):
        s.paste(Image.open(f"{OUT}/sign-{n}.png").resize((256, 256), Image.LANCZOS), ((i % 4) * 256, (i // 4) * 256))
    s.save(f"{DATA}/signs.webp", quality=88, method=6)
    print(os.path.getsize(f"{DATA}/signs.webp") // 1024, "KB")
os._exit(0)
