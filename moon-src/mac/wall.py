"""The picture on the desktop of the laptop: Yushan, the highest mountain of Taiwan, above a sea of clouds.

    python wall.py heights/        writes ../data/wall.webp, after about ten minutes
    python wall.py heights/ w=480 s=8 rows=700 cols=700 grid=2      a small one within a minute, to look at: ../out/mac/wall.png

The land has its real shape. heights/ holds the six pictures of Taiwan from the Copernicus elevation model (GLO-30),
Copernicus_DSM_COG_10_N24_00_E120_00_DEM.tif and so on: N22, N23, N24, each with E120 and E121, from
https://copernicus-dem-30m.s3.amazonaws.com, and moon.jpg, the colours of the Moon by NASA (lroc_color_poles_1k.jpg from
https://svs.gsfc.nasa.gov/4720). It needs Blender as a Python module: pip install bpy scipy pillow tifffile imagecodecs."""
import glob
import math
import os
import sys
import time

import bpy  # noqa: before everything else
import imagecodecs
import numpy as np
import tifffile
from mathutils import Vector
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
HEIGHTS, OUT = sys.argv[1], os.path.join(HERE, "../out/mac")
os.makedirs(OUT, exist_ok=True)
T0 = time.time()
arg = dict(k.split("=", 1) for k in sys.argv[2:])
g = lambda k, d: type(d)(arg.get(k, d))
W, S = g("w", 2240), g("s", 40)
LAT, LON = 23.4700, 120.9572  # the top
tile = lambda n, e: tifffile.imread(glob.glob(f"{HEIGHTS}/*N{n}*E{e}*.tif")[0]).astype(np.float32)
z = np.vstack([np.hstack([tile(n, e) for e in (120, 121)]) for n in (24, 23, 22)])
MY, MX = 111320 / 3600, 111320 * math.cos(math.radians(LAT)) / 3600  # metres per step
ci, cj = int((25 - LAT) * 3600), int((LON - 120) * 3600)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
az, dist, eye, fov = g("az", 0.0), g("dist", 9.7), g("eye", 3570.0), g("fov", 36.0)
K = 0.001  # one unit is a kilometre
a = math.radians(az)  # where the camera stands, seen from the top of the mountain: 0 north, 90 east
cam = np.array([math.sin(a) * dist, math.cos(a) * dist, eye * K])
side = g("side", 0.0)
f = -np.array([math.sin(a), math.cos(a)])
r = np.array([-f[1], f[0]]) * -1

def hash2(i, j, s):
    q = np.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453
    w = np.sin(i * 269.5 + j * 183.3 + s * 246.1) * 43758.5453
    return q - np.floor(q), w - np.floor(w)


def ground(x0, x1, y0, y1, step):
    """the mountain on an even grid: the heights from space, and what water and falling stones do to them between two measured points"""
    from scipy.ndimage import gaussian_filter as blur, map_coordinates
    xs, ys = np.arange(x0, x1, step), np.arange(y0, y1, step)
    i, j = ci - ys * 1000 / MY, cj + xs * 1000 / MX
    lo, hi = (int(i.min()) - 8, int(j.min()) - 8), (int(i.max()) + 9, int(j.max()) + 9)
    I, J = np.meshgrid(i - lo[0], j - lo[1], indexing="ij")
    H = map_coordinates(np.asarray(z[lo[0] : hi[0], lo[1] : hi[1]], np.float32), [I, J], order=3, mode="nearest").astype(np.float32)
    X, Y = np.meshgrid(xs.astype(np.float32), ys.astype(np.float32))
    m = step * 1000
    for o, (cell, high) in enumerate(((0.60, 58), (0.30, 34), (0.15, 19), (0.075, 10), (0.038, 5))):
        # small valleys that run straight down. they follow the large shape, never each other's little steps
        q = blur(H, cell * 1000 / m * 0.22)
        sy, sx = np.gradient(q, m)
        l = np.hypot(sx, sy) + 1e-4
        dx, dy = -sy / l, sx / l
        k = np.clip(l * 1.5, 0, 1) ** 1.3
        u, v = X / cell, Y / cell
        iu, iv = np.floor(u), np.floor(v)
        tot, wt = 0, 1e-6
        for a in (-1, 0, 1):
            for b in (-1, 0, 1):
                p, q_ = hash2(iu + a, iv + b, o)
                px, py = (u - iu - a - p).astype(np.float32), (v - iv - b - q_).astype(np.float32)
                w = np.exp(-(px * px + py * py) * 2.2)
                tot = tot + w * np.cos((px * dx + py * dy) * 6.283 + (q_ * 3).astype(np.float32))
                wt = wt + w
        H += (0.35 - (1 - np.abs(tot / wt))) * high * k
    # what is too steep falls down, and lies lower
    for it in range(60):
        most = m * 1.75
        for ax in (0, 1):
            d = np.diff(H, axis=ax)
            mv = np.sign(d) * np.clip(np.abs(d) - most, 0, None) * 0.25
            a, b = (slice(None, -1), slice(None)) if ax == 0 else (slice(None), slice(None, -1)), (slice(1, None), slice(None)) if ax == 0 else (slice(None), slice(1, None))
            H[a] += mv
            H[b] -= mv
    return x0, y0, step, H


def net(name, n0, n1, rows, cols, tan):
    """a fan: the steps grow with the distance, like the picture needs it"""
    d = n0 * (n1 / n0) ** np.linspace(0, 1, rows)
    u = np.linspace(-tan, tan, cols)
    D, U = np.meshgrid(d, u, indexing="ij")
    X = cam[0] + f[0] * D + r[0] * D * U
    Y = cam[1] + f[1] * D + r[1] * D * U
    from scipy.ndimage import map_coordinates
    i = ci - Y * 1000 / MY
    j = cj + X * 1000 / MX
    lo = (max(0, int(i.min()) - 8), max(0, int(j.min()) - 8))
    part = np.asarray(z[lo[0] : int(i.max()) + 9, lo[1] : int(j.max()) + 9], np.float32)
    H = map_coordinates(part, [i - lo[0], j - lo[1]], order=3, mode="nearest")
    drop = (D * 1000) ** 2 / (2 * 6371000 * 1.17)
    # rock: small ridges the satellite did not see, more of them where it is steep
    gx = np.gradient(H, axis=1) / (np.gradient(U * D, axis=1) * 1000 + 1e-6)
    gy = np.gradient(H, axis=0) / (np.gradient(D, axis=0) * 1000 + 1e-6)
    steep = np.clip(np.hypot(gx, gy), 0, 1.6)
    from scipy.ndimage import gaussian_filter
    x0, y0, st, G = AREA
    gi, gj = (Y - y0) / st, (X - x0) / st
    edge = np.minimum(np.minimum(gi, G.shape[0] - 1 - gi), np.minimum(gj, G.shape[1] - 1 - gj)) * st
    k = np.clip(edge / 0.8, 0, 1)
    H = H * (1 - k) + map_coordinates(G, [gi, gj], order=3, mode="nearest") * k
    gx = np.gradient(H, axis=1) / (np.gradient(U * D, axis=1) * 1000 + 1e-6)
    gy = np.gradient(H, axis=0) / (np.gradient(D, axis=0) * 1000 + 1e-6)
    steep = np.clip(np.hypot(gx, gy), 0, 3)
    V = np.stack([X, Y, (H - drop) * K], -1).reshape(-1, 3)
    me = bpy.data.meshes.new(name)
    q = np.arange(rows * cols).reshape(rows, cols)
    F = np.stack([q[:-1, :-1], q[:-1, 1:], q[1:, 1:], q[1:, :-1]], -1).reshape(-1, 4)
    me.vertices.add(len(V)); me.vertices.foreach_set("co", V.astype(np.float32).ravel())
    me.loops.add(F.size); me.loops.foreach_set("vertex_index", F.astype(np.int32).ravel())
    me.polygons.add(len(F)); me.polygons.foreach_set("loop_start", np.arange(0, F.size, 4, dtype=np.int32))
    at = me.attributes.new("steep", "FLOAT", "POINT"); at.data.foreach_set("value", steep.astype(np.float32).ravel())
    me.update(); me.validate()
    me.shade_smooth()
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)
    return o
tan = math.tan(math.radians(fov / 2)) * 1.15 + abs(side)
rows, cols = g("rows", 2600), g("cols", 2400)
AREA = ground(-5.6, 5.6, -8.0, 8.4, g("cell", 0.010))
print("ground", AREA[3].shape, round(time.time() - T0, 1), flush=True)
land = net("land", g("near", 1.2), g("far", 60.0), rows, cols, tan)
print("net", round(time.time() - T0, 1), flush=True)
# ---- how it looks
R = sc.render; C = sc.cycles
R.engine = "CYCLES"; C.device = "CPU"; C.samples = S; C.use_denoising = True; C.use_adaptive_sampling = True; C.adaptive_threshold = g("noise", 0.02)
C.volume_bounces = g("vb", 9); C.max_bounces = 8; C.diffuse_bounces = 2
R.resolution_x, R.resolution_y = W, round(W * 0.65)
c = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(c); sc.camera = c
c.data.lens_unit = "FOV"; c.data.angle = math.radians(fov); c.data.clip_end = 1000; c.data.clip_start = .01
c.location = cam
c.data.shift_x, c.data.shift_y = g("sx", 0.0), g("sy", 0.055)
c.rotation_euler = (Vector((0, 0, cam[2])) - Vector(cam)).to_track_quat("-Z", "Y").to_euler()
def nodes(m):
    t = m.node_tree
    def n(kind, inp=None, **k):
        q = t.nodes.new("ShaderNode" + kind)
        for a_, b_ in k.items(): setattr(q, a_, b_)
        for a_, b_ in (inp or {}).items():
            if hasattr(b_, "is_output"): t.links.new(b_, q.inputs[a_])
            else: q.inputs[a_].default_value = b_
        return q
    return t, n
sunaz, el = math.radians(g("sun", 274.0)), math.radians(g("el", 7.0))
D = Vector((math.sin(sunaz) * math.cos(el), math.cos(sunaz) * math.cos(el), math.sin(el)))
# ---- the ground: forest, grass, rock, and the first snow
m = bpy.data.materials.new("m"); m.use_nodes = True; t, n = nodes(m)
geo = n("NewGeometry"); xyz = n("SeparateXYZ", {0: geo.outputs["Position"]}); nz = n("SeparateXYZ", {0: geo.outputs["Normal"]})
def noise(sc_, det=8, rough=.6): return n("TexNoise", {"Vector": geo.outputs["Position"], "Scale": sc_, "Detail": det, "Roughness": rough}).outputs[0]
def M(op, a_, b_=0.0, c_=0.0): return n("Math", {0: a_, 1: b_, 2: c_}, operation=op).outputs[0]
def ramp(v, a_, b_, lo=0.0, hi=1.0): return n("MapRange", {0: v, 1: a_, 2: b_, 3: lo, 4: hi}, interpolation_type="SMOOTHSTEP").outputs[0]
def mix(a_, b_, k): 
    q = n("Mix", data_type="RGBA")
    for i, v in ((0, k), (6, a_), (7, b_)):
        if hasattr(v, "is_output"): t.links.new(v, q.inputs[i])
        else: q.inputs[i].default_value = v if i == 0 else (*v, 1)
    return q.outputs[2]
big, small = noise(1.6), noise(22)
rock = mix((.10, .085, .075), (.27, .235, .205), ramp(noise(9, 10, .7), .35, .68))
grass = mix((.045, .05, .022), (.12, .10, .045), ramp(small, .35, .65))
trees = mix((.008, .014, .010), (.022, .032, .018), ramp(noise(60, 4), .35, .65))
flat = nz.outputs[2]
c1 = mix(rock, grass, ramp(M("ADD", flat, M("MULTIPLY", M("SUBTRACT", big, .5), .7)), .62, .80))
line = M("ADD", xyz.outputs[2], M("MULTIPLY", M("SUBTRACT", big, .5), 1.1))
c1 = mix(trees, c1, ramp(line, 3.05, 3.38))
snow = M("MULTIPLY", ramp(M("ADD", xyz.outputs[2], M("ADD", M("MULTIPLY", M("SUBTRACT", big, .5), .5), M("MULTIPLY", M("SUBTRACT", small, .5), .35))), g("snow", 3.4), g("snow", 3.4) + .3), ramp(M("ADD", flat, M("MULTIPLY", M("SUBTRACT", noise(45, 6), .5), .55)), .48, .66))
c1 = mix(c1, (.80, .83, .88), snow)
b = t.nodes["Principled BSDF"]; t.links.new(c1, b.inputs["Base Color"]); b.inputs["Roughness"].default_value = .9; b.inputs["Specular IOR Level"].default_value = .15
bump = n("Bump", {"Height": noise(70, 9, .72), "Distance": .012, "Strength": .8}); t.links.new(bump.outputs[0], b.inputs["Normal"])
view = n("CameraData").outputs["View Distance"]
far_ = M("SUBTRACT", 1.0, M("EXPONENT", M("DIVIDE", view, -g("haze", 60.0))))
air = n("Emission", {0: (.36, .42, .60, 1), 1: g("air", .55)}); ms = n("MixShader", {0: far_}); t.links.new(b.outputs[0], ms.inputs[1]); t.links.new(air.outputs[0], ms.inputs[2])
t.links.new(ms.outputs[0], t.nodes["Material Output"].inputs[0])
land.data.materials.append(m)
# ---- sun and sky
sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN")); sc.collection.objects.link(sun)
sun.data.energy = g("sunk", 5.0); sun.data.color = (1, .56, .30); sun.data.angle = math.radians(.6)
sun.rotation_euler = D.to_track_quat("Z", "Y").to_euler()
sc.world = bpy.data.worlds.new("w"); sc.world.use_nodes = True; t, n = nodes(sc.world)
tc = n("TexCoord").outputs["Generated"]; q = n("SeparateXYZ", {0: tc}); up = q.outputs[2]
towards = n("VectorMath", {0: tc, 1: tuple(Vector((D.x, D.y, 0)).normalized())}, operation="DOT_PRODUCT").outputs["Value"]
ramp_ = n("ValToRGB", {0: n("MapRange", {0: up, 1: -.02, 2: .62}).outputs[0]}); e = ramp_.color_ramp; e.interpolation = "B_SPLINE"
stops = [(0, (.80, .47, .40)), (.05, (.78, .47, .44)), (.13, (.48, .40, .52)), (.24, (.205, .27, .50)), (.40, (.085, .155, .38)), (.65, (.030, .070, .22)), (1, (.014, .034, .13))]
while len(e.elements) < len(stops): e.elements.new(.5)
for q_, (p_, c_) in zip(e.elements, stops): q_.position = p_; q_.color = (*c_, 1)
warm = n("ValToRGB", {0: n("MapRange", {0: up, 1: -.02, 2: .5}).outputs[0]}); e = warm.color_ramp
for q_, (p_, c_) in zip(e.elements, ((0, (.85, .27, .07)), (1, (0, 0, 0)))): q_.position = p_; q_.color = (*c_, 1)
k = n("MapRange", {0: towards, 1: -.2, 2: 1.0, 3: 0, 4: 1}, interpolation_type="SMOOTHSTEP").outputs[0]
bg = t.nodes["Background"]; add = n("Mix", {0: k}, data_type="RGBA", blend_type="ADD"); t.links.new(ramp_.outputs[0], add.inputs[6]); t.links.new(warm.outputs[0], add.inputs[7])
t.links.new(add.outputs[2], bg.inputs[0]); bg.inputs[1].default_value = g("sky", 1.0)
# ---- the sea of clouds: heaps on heaps, cut out of the air on a grid first, so that the light finds its way through them
L = g("cloud", 2860.0) * K
v = bpy.data.materials.new("v"); v.use_nodes = True; t, n = nodes(v)
for q_ in list(t.nodes):
    if q_.type != "OUTPUT_MATERIAL": t.nodes.remove(q_)
pv = n("VolumePrincipled", {"Color": (.975, .98, .99, 1), "Anisotropy": .35, "Density": 1.0, "Density Attribute": "density"})
t.links.new(pv.outputs[0], t.nodes["Material Output"].inputs["Volume"])

def clouds(name, lo, hi, step, detail):
    t = bpy.data.node_groups.new(name, "GeometryNodeTree")
    t.interface.new_socket("Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
    def n(kind, inp=None, **k):
        q = t.nodes.new(kind)
        for a_, b_ in k.items(): setattr(q, a_, b_)
        for a_, b_ in (inp or {}).items():
            if hasattr(b_, "is_output"): t.links.new(b_, q.inputs[a_])
            else: q.inputs[a_].default_value = b_
        return q
    def M(op, a_, b_=0.0): return n("ShaderNodeMath", {0: a_, 1: b_}, operation=op).outputs[0]
    p = n("GeometryNodeInputPosition").outputs[0]; z_ = n("ShaderNodeSeparateXYZ", {0: p}).outputs[2]
    def noise(sc_, det=2.0, rough=.5, at=p): return n("ShaderNodeTexNoise", {"Vector": at, "Scale": sc_, "Detail": det, "Roughness": rough}).outputs[0]
    warp = n("ShaderNodeVectorMath", {0: n("ShaderNodeTexNoise", {"Vector": p, "Scale": 2.6, "Detail": 3.0}).outputs[1], 1: (.5, .5, .5)}, operation="SUBTRACT").outputs[0]
    warp = n("ShaderNodeVectorMath", {0: warp, 3: g("warp", .22)}, operation="SCALE"); warp.inputs[3].default_value = g("warp", .22)
    at = n("ShaderNodeVectorMath", {0: p, 1: warp.outputs[0]}, operation="ADD").outputs[0]
    flat = n("ShaderNodeVectorMath", {0: p, 1: (1, 1, 0)}, operation="MULTIPLY").outputs[0]
    top = M("ADD", M("MULTIPLY", M("SUBTRACT", noise(.17, 2.0, .5, flat), .5), g("swell", 1.4)), M("MULTIPLY", M("SUBTRACT", noise(.75, 2.0, .5, flat), .5), g("hill", .75)))
    h = M("SUBTRACT", M("ADD", top, L), z_)
    for cell, high in ((.95, .30), (.44, .165), (.20, .085), (.092, .044), (.042, .022), (.019, .011))[:detail]:
        d = n("ShaderNodeTexVoronoi", {"Vector": at, "Scale": 1 / cell, "Randomness": 1.0}, feature="F1")
        h = M("ADD", h, M("MULTIPLY", M("SUBTRACT", .55, d.outputs["Distance"]), high * g("puff", 1.15)))
    dens = n("ShaderNodeMapRange", {0: h, 1: 0.0, 2: g("skin", 0.03), 3: 0.0, 4: g("dens", 32.0)}).outputs[0]
    c = n("GeometryNodeVolumeCube", {"Density": dens, "Min": lo, "Max": hi})
    for k, i in zip("XYZ", range(3)): c.inputs["Resolution " + k].default_value = max(2, int((hi[i] - lo[i]) / step[i]))
    t.links.new(c.outputs[0], n("GeometryNodeSetMaterial", {"Material": v}).inputs[0]); s_ = t.nodes[-1]
    t.links.new(s_.outputs[0], n("NodeGroupOutput").inputs[0])
    o = bpy.data.objects.new(name, bpy.data.meshes.new(name)); sc.collection.objects.link(o)
    o.modifiers.new("c", "NODES").node_group = t
    return o
y0, q = float(cam[1]), g("grid", 1.0)  # the farther away, the larger the steps of the grid
for name, a_, b_, wide, step, det in (("near", 2.1, 4.9, 1.9, .0062, 6), ("mid", 4.9, 9.4, 3.6, .0115, 5), ("far", 9.4, 66.0, 26.0, .065, 2)):
    clouds(name, (-wide, y0 - b_, L - .62), (wide, y0 - a_, L + .70), (step * q, step * q, min(step * q, .045)), det)
bpy.context.evaluated_depsgraph_get().update(); print("clouds", round(time.time() - T0, 1), flush=True)
sc.view_settings.view_transform, sc.view_settings.look, sc.view_settings.exposure = "AgX", "AgX - Medium High Contrast", g("exp", 0.35)
R.image_settings.file_format, R.image_settings.color_depth = "PNG", "16"
R.filepath = f"{OUT}/wall.png"
bpy.ops.render.render(write_still=True)
print("done", round(time.time() - T0, 1))
# ---- the last touch: a pale Moon with a light on, where the house stands, more light and colour, and fine grain, so that the sky has no steps
from numpy.lib.stride_tricks import sliding_window_view as win

a = imagecodecs.png_decode(open(f"{OUT}/wall.png", 'rb').read())[..., :3].astype(np.float32) / 65535
H, W = a.shape[:2]
size = W / 2240
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 0) ** (1 / 2.4) - .055)
# the sky alone: smooth away what the clean-up of the picture left in it
def blur(x, r):
    k = np.exp(-.5 * (np.arange(-3 * r, 3 * r + 1) / r) ** 2); k /= k.sum()
    p = np.pad(x, ((3 * r, 3 * r), (0, 0), (0, 0)), 'edge'); p = np.einsum('ijck,k->ijc', win(p, len(k), axis=0), k)
    p = np.pad(p, ((0, 0), (3 * r, 3 * r), (0, 0)), 'edge'); return np.einsum('ijck,k->ijc', win(p, len(k), axis=1), k).astype(np.float32)
TOP = round(690 * size)  # above this line there is only sky
top = a[:TOP]
soft = blur(top, max(2, round(14 * size))); fade = np.clip((TOP - 60 * size - np.arange(TOP)) / (60 * size), 0, 1)[:, None, None]
a[:TOP] = top * (1 - fade) + soft * fade
c = lin(a)
# the Moon as you see it from Taiwan: north is up, a bit turned
R, cx, cy, n = 33.0 * size, .665 * W, .218 * H, 4
m = lin(np.asarray(Image.open(f"{HEIGHTS}/moon.jpg").convert('RGB')).astype(np.float32) / 255)
y, x = np.mgrid[int((cy - R - 3)) * n:int(cy + R + 4) * n, int(cx - R - 3) * n:int(cx + R + 4) * n] / n
u, v = (x + .5 / n - cx) / R, -(y + .5 / n - cy) / R
t = -.42; u, v = u * np.cos(t) + v * np.sin(t), -u * np.sin(t) + v * np.cos(t)
r2 = u * u + v * v; on = r2 < 1; z = np.sqrt(np.clip(1 - r2, 0, 1))
la, lo = np.arcsin(np.clip(v, -1, 1)), np.arctan2(u, z)
mx, my = ((lo / (2 * np.pi) + .5) * m.shape[1]).astype(int) % m.shape[1], np.clip((.5 - la / np.pi) * m.shape[0], 0, m.shape[0] - 1).astype(int)
sun = np.array([.80, -.18, .57]); sun /= np.linalg.norm(sun)
s2 = np.array([sun[0] * np.cos(t) + sun[1] * np.sin(t), -sun[0] * np.sin(t) + sun[1] * np.cos(t), sun[2]])
lit = np.clip(u * s2[0] + v * s2[1] + z * s2[2], 0, 1) ** .75
g = (m[my, mx] * 1.5 - .30) * lit[..., None] * on[..., None]
g = np.clip(g, 0, None).reshape(y.shape[0] // n, n, y.shape[1] // n, n, 3).mean((1, 3)) * np.array([1, .965, .90])
Y, X = int(cy - R - 3), int(cx - R - 3)
c[Y:Y + g.shape[0], X:X + g.shape[1]] += g * .62
# the light in the house, 77 degrees north
hu, hv = 0.05, np.sin(np.radians(77)); hx, hy = hu * np.cos(t) - hv * np.sin(t), hu * np.sin(t) + hv * np.cos(t)
px, py = cx + hx * R, cy - hy * R
yy, xx = np.mgrid[0:H, 0:W]; d2 = (xx - px) ** 2 + (yy - py) ** 2
c += (np.exp(-d2 / 1.1)[..., None] * .9 + np.exp(-d2 / 14)[..., None] * .05) * np.array([1, .62, .22])
c *= 1.17
p = np.clip(srgb(c), 0, 1.2)
l = (p @ np.array([.3, .59, .11]))[..., None]
p = l + (p - l) * 1.14
p = p + .10 * (p * p * (3 - 2 * p) - p)
p = np.where(p > .9, .9 + (p - .9) * .6, p)
rng = np.random.default_rng(3)
q = Image.fromarray((np.clip(p, 0, 1) * 255 + rng.normal(0, .55, p.shape) + .5).clip(0, 255).astype(np.uint8))
if W < 2048:
    q.save(f"{OUT}/wall.png")
    os._exit(0)
q.resize((2048, round(2048 * H / W)), Image.LANCZOS).save(os.path.join(HERE, "../data/wall.webp"), quality=91, method=6)
os._exit(0)
