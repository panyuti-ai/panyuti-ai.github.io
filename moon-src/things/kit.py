"""Building blocks for the small things in the room: shapes, surfaces, and quick pictures to look at them.

Everything is in metres, z is up, and the front of a thing looks towards -y. A thing is a list of pieces. Every piece has a surface
("look"), and a group ("sort") that says how the web page should draw it: matt, satin, glossy, metal, leaf."""
import math
import os

import bpy  # first: it brings the others along
import bmesh
import numpy as np
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "../out/things")
os.makedirs(OUT, exist_ok=True)
PI = math.pi
THINGS = {}  # name: list of pieces
NOW = [None]
rng = np.random.default_rng


def start():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def thing(name):
    THINGS[name] = []
    NOW[0] = name


def srgb(h):
    c = np.array([int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)])
    return tuple(np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4))


# ---- shapes
def new(v, f, uv=None, smooth=40):
    """uv: one pair for every corner of every face, in metres"""
    me = bpy.data.meshes.new("m")
    me.from_pydata([tuple(map(float, p)) for p in v], [], [tuple(map(int, q)) for q in f])
    if uv is not None:
        me.uv_layers.new(name="own").data.foreach_set("uv", np.asarray(uv, np.float32).ravel())
    o = bpy.data.objects.new("o", me)
    bpy.context.scene.collection.objects.link(o)
    me.shade_smooth()
    if smooth < 180:
        me.set_sharp_from_angle(angle=math.radians(smooth))
    return o


def do(o, kind, **k):
    """one of Blender's modifiers, put on at once"""
    m = o.modifiers.new("m", kind)
    for a, b in k.items():
        setattr(m, a, b)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    o.modifiers.clear()
    old, o.data = o.data, me
    bpy.data.meshes.remove(old)
    return o


def sharp(o, deg=40):
    o.data.shade_smooth()
    o.data.set_sharp_from_angle(angle=math.radians(deg))
    return o


def cuts(o, step):
    """more points on large flat faces, so that light can change along them"""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    lo = np.min([v.co[:] for v in bm.verts], 0)
    hi = np.max([v.co[:] for v in bm.verts], 0)
    for a in range(3):
        n = int((hi[a] - lo[a]) / step)
        for i in range(1, n + 1):
            p = [0, 0, 0]
            q = [0, 0, 0]
            p[a] = lo[a] + (hi[a] - lo[a]) * i / (n + 1)
            q[a] = 1
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=p, plane_no=q, dist=1e-5)
    bm.to_mesh(o.data)
    bm.free()
    return o


def box(w, d, h, r=0.002, seg=2, step=None, open_=()):
    """stands on z = 0. r: how round the edges are. open_: sides that nobody sees ('z-' is the bottom)"""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation((0, 0, h / 2)) @ Matrix.Diagonal((w, d, h, 1)))
    if r:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(r, w / 2.05, d / 2.05, h / 2.05), segments=seg, profile=0.5, affect="EDGES")
    kill = []
    for f in bm.faces:
        for q in open_:
            a = "xyz".index(q[0])
            if f.normal[a] * (1 if q[1] == "+" else -1) > 0.99:
                kill.append(f)
    if kill:
        bmesh.ops.delete(bm, geom=list(set(kill)), context="FACES")
    me = bpy.data.meshes.new("m")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("o", me)
    bpy.context.scene.collection.objects.link(o)
    if step:
        cuts(o, step)
    # large faces stay flat, only the round edges are smooth
    me = o.data
    me.shade_smooth()
    if r:
        do(o, "WEIGHTED_NORMAL", keep_sharp=True, weight=100)
    else:
        me.set_sharp_from_angle(angle=0.5)
    return o


def lathe(prof, seg=32, sweep=2 * PI, smooth=40, crease=None):
    """turns a line (distance, height) around z"""
    P = np.array(prof, float)
    full = abs(sweep - 2 * PI) < 1e-6
    n = len(P)
    a = np.linspace(0, sweep, seg + 1)
    v, ids = [], np.zeros((n, seg + 1), int)
    for i, (r, z) in enumerate(P):
        for j in range(seg + 1):
            if r < 1e-6 and j:
                ids[i, j] = ids[i, 0]
            elif full and j == seg:
                ids[i, j] = ids[i, 0]
            else:
                ids[i, j] = len(v)
                v.append((r * math.sin(a[j]), -r * math.cos(a[j]), z))
    l = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(P, axis=0).T))])
    f, uv = [], []
    # pieces that lie flat are seen from above, pieces that stand are unrolled
    wall = [abs(P[i + 1, 1] - P[i, 1]) > abs(P[i + 1, 0] - P[i, 0]) for i in range(n - 1)]
    run, R = np.zeros(n - 1, int), []
    for i in range(1, n - 1):
        run[i] = run[i - 1] + (wall[i] != wall[i - 1])
    for k in range(run[-1] + 1):
        R.append(np.mean([P[i, 0] + P[i + 1, 0] for i in range(n - 1) if run[i] == k]) / 2)
    for i in range(n - 1):
        for j in range(seg):
            q = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]
            c, t = [], []
            for (x, y) in q:
                if ids[x, y] in c:
                    continue
                c.append(ids[x, y])
                shift = run[i] * 3.0
                if wall[i]:
                    t.append((R[run[i]] * a[y] + shift, l[x]))
                else:
                    t.append((P[x, 0] * math.sin(a[y]) + shift, -P[x, 0] * math.cos(a[y])))
            if len(c) > 2:
                f.append(c)
                uv += t
    return new(v, f, uv, smooth)


def smoothline(p, n, closed=False):
    """a soft line through points, the same distance between all its points"""
    p = np.array(p, float)
    if closed:
        p = np.vstack([p[-1], p, p[0], p[1]])
    else:
        p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for i in range(1, len(p) - 2):
        a, b, c, d = p[i - 1 : i + 3]
        for t in np.linspace(0, 1, 24, endpoint=False):
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3))
    out = np.array(out + [p[-2]])
    l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(out, axis=0), axis=1))])
    s = np.linspace(0, l[-1], n)
    return np.stack([np.interp(s, l, out[:, k]) for k in range(p.shape[1])], 1)


def frames(p, up=(0, 0, 1)):
    """for every point of a line: along, side, up. nothing twists"""
    t = np.gradient(p, axis=0)
    t /= np.linalg.norm(t, axis=1)[:, None] + 1e-12
    u = np.array(up, float)
    if abs(t[0] @ u) > 0.95:
        u = np.array([0, 1.0, 0]) if abs(t[0][1]) < 0.9 else np.array([1.0, 0, 0])
    S, U = [], []
    for k in t:
        u = u - k * (k @ u)
        u /= np.linalg.norm(u) + 1e-12
        S.append(np.cross(k, u))
        U.append(u)
    return t, np.array(S), np.array(U)


def sweep(line, shape, scale=None, closed=False, ends=True, smooth=40, up=(0, 0, 1), turn=None):
    """pushes a closed outline (points side, up) along a line"""
    p = np.array(line, float)
    q = np.array(shape, float)
    n, m = len(p), len(q)
    if closed:
        t = np.roll(p, -1, 0) - np.roll(p, 1, 0)
        w = np.vstack([p[-3:], p, p[:3]])
        _, S, U = frames(w, up)
        S, U = S[3:-3], U[3:-3]
        # the last turn has to meet the first one
        S2 = S - 0
        ang = math.atan2(S[0] @ U[-1], S[0] @ S[-1])
        k = np.linspace(0, ang, n)[:, None]
        S, U = S * np.cos(k) + U * np.sin(k), U * np.cos(k) - S * np.sin(k)
    else:
        _, S, U = frames(p, up)
    if turn is not None:
        k = np.asarray(turn)[:, None]
        S, U = S * np.cos(k) + U * np.sin(k), U * np.cos(k) - S * np.sin(k)
    sc = np.ones(n) if scale is None else np.asarray(scale, float)
    if sc.ndim == 1:
        sc = np.stack([sc, sc], 1)
    v = (p[:, None] + S[:, None] * (q[None, :, 0] * sc[:, :1])[..., None] + U[:, None] * (q[None, :, 1] * sc[:, 1:])[..., None]).reshape(-1, 3)
    ln = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.vstack([p, p[:1]]), axis=0), axis=1))])
    lm = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.vstack([q, q[:1]]), axis=0), axis=1))])
    f, uv = [], []
    for i in range(n if closed else n - 1):
        for j in range(m):
            a, b = (i + 1) % n, (j + 1) % m
            f.append((i * m + j, i * m + b, a * m + b, a * m + j))
            uv += [(ln[i], lm[j]), (ln[i], lm[j + 1]), (ln[i + 1], lm[j + 1]), (ln[i + 1], lm[j])]
    if ends and not closed:
        f.append(list(range(m))[::-1])
        uv += [(q[j, 0] + 5, q[j, 1]) for j in range(m)][::-1]
        f.append([(n - 1) * m + j for j in range(m)])
        uv += [(q[j, 0] + 6, q[j, 1]) for j in range(m)]
    o = new(v, f, uv, 180)
    fix(o)
    return sharp(o, smooth) if smooth < 180 else o


def fix(o):
    """all faces look outwards"""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(o.data)
    bm.free()
    o.data.shade_smooth()
    return o


def circle(r, n=10, ry=None):
    a = np.arange(n) / n * 2 * PI
    return np.stack([np.cos(a) * r, np.sin(a) * (ry or r)], 1)


def rect(w, h, r=0.0, n=3):
    """an outline with round corners"""
    if not r:
        return np.array([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)])
    r = min(r, w / 2.01, h / 2.01)
    out = []
    for cx, cy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for k in range(n + 1):
            a = math.radians(a0 + 90 * k / n)
            out.append((cx * (w / 2 - r) + math.cos(a) * r, cy * (h / 2 - r) + math.sin(a) * r))
    return np.array(out)


def tube(pts, r, n=24, seg=10, **k):
    return sweep(smoothline(pts, n) if n else np.array(pts, float), circle(r, seg), **k)


def ring(R, r, seg=40, rs=10, at=(0, 0, 0), axis="z"):
    a = np.arange(seg) / seg * 2 * PI
    p = np.stack([np.cos(a) * R, np.sin(a) * R, a * 0], 1)
    o = sweep(p, circle(r, rs), closed=True, smooth=180)
    if axis != "z":
        move(o, rot=dict(x=(0, 90, 0), y=(90, 0, 0))[axis])
    return move(o, at)


def ball(r, seg=24, rings=14, sz=1.0):
    a = np.linspace(-PI / 2, PI / 2, rings + 1)
    return lathe([(max(0, math.cos(t)) * r if 0 < i < rings else 0, math.sin(t) * r * sz) for i, t in enumerate(a)], seg, smooth=180)


def plate(outline, h, r=0.001, seg=2, step=None):
    """a flat outline (x, y) with a thickness"""
    bm = bmesh.new()
    f = bm.faces.new([bm.verts.new((x, y, 0)) for x, y in outline])
    bm.normal_update()
    if f.normal.z > 0:
        f.normal_flip()
    e = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, vec=(0, 0, h), verts=[q for q in e["geom"] if isinstance(q, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    if r:
        rim = [q for q in bm.edges if abs(q.verts[0].co.z - q.verts[1].co.z) < 1e-7]
        bmesh.ops.bevel(bm, geom=rim, offset=r, segments=seg, profile=0.5, affect="EDGES")
    bmesh.ops.triangulate(bm, faces=[q for q in bm.faces if len(q.verts) > 4])
    me = bpy.data.meshes.new("m")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("o", me)
    bpy.context.scene.collection.objects.link(o)
    if step:
        cuts(o, step)
    sharp(o, 50)
    return do(o, "WEIGHTED_NORMAL", keep_sharp=True, weight=100)


def move(o, at=(0, 0, 0), rot=(0, 0, 0), size=1.0):
    s = size if hasattr(size, "__len__") else (size,) * 3
    M = Matrix.Translation(at) @ Matrix.Rotation(math.radians(rot[2]), 4, "Z") @ Matrix.Rotation(math.radians(rot[1]), 4, "Y") @ Matrix.Rotation(math.radians(rot[0]), 4, "X") @ Matrix.Diagonal((*s, 1))
    o.data.transform(M)
    if s[0] * s[1] * s[2] < 0:
        o.data.flip_normals()
    o.data.update()
    return o


def points(o):
    v = np.zeros(len(o.data.vertices) * 3, np.float32)
    o.data.vertices.foreach_get("co", v)
    return v.reshape(-1, 3).astype(float)


def shape(o, fn, smooth=None):
    """moves every point: fn(points) gives the new ones"""
    o.data.vertices.foreach_set("co", np.asarray(fn(points(o)), np.float32).ravel())
    o.data.update()
    if smooth:
        sharp(o, smooth)
    return o


def add(o, look, sort="matt", fine=1.0, loc=None):
    """puts a piece into the thing. fine: how many dots of the picture it gets, compared to the others"""
    o["look"], o["sort"], o["fine"] = look, sort, float(fine)
    p = points(o) if loc is None else loc
    a = o.data.attributes.new("loc", "FLOAT_VECTOR", "POINT")
    a.data.foreach_set("vector", np.asarray(p, np.float32).ravel())
    THINGS[NOW[0]].append(o)
    return o


def copy(o, **k):
    q = o.copy()
    q.data = o.data.copy()
    bpy.context.scene.collection.objects.link(q)
    return move(q, **k) if k else q


def cloud(p, seed=1, f=1.0):
    """soft noise, about -1 to 1"""
    from mathutils import noise

    return np.array([noise.noise(Vector((q[0] * f + seed * 7.3, q[1] * f + seed * 3.1, q[2] * f - seed * 5.7))) for q in np.atleast_2d(p)]) * 1.6


# ---- surfaces. every look is a small tree that gives a colour and a height (0 to 1, 0.5 is flat; 1 is one millimetre higher)
LOOKS = {}


class Tree:
    def __init__(s, nt):
        s.t = nt
        a = nt.nodes.new("ShaderNodeAttribute")
        a.attribute_name = "loc"
        s.loc = a.outputs["Vector"]
        g = nt.nodes.new("ShaderNodeNewGeometry")
        s.normal = g.outputs["Normal"]

    def node(s, kind, **k):
        n = s.t.nodes.new(kind)
        for a, b in k.items():
            setattr(n, a, b)
        return n

    def put(s, sock, v):
        if hasattr(v, "is_output"):
            s.t.links.new(v, sock)
        elif isinstance(v, str):
            sock.default_value = (*srgb(v), 1)
        elif hasattr(v, "__len__") and len(v) == 3 and sock.type == "RGBA":
            sock.default_value = (*v, 1)
        else:
            sock.default_value = v

    def math(s, op, a, b=0.0, c=0.0):
        n = s.node("ShaderNodeMath", operation=op)
        for i, q in enumerate((a, b, c)):
            s.put(n.inputs[i], q)
        return n.outputs[0]

    def scale(s, k):
        n = s.node("ShaderNodeMapping")
        s.put(n.inputs["Vector"], s.loc)
        n.inputs["Scale"].default_value = k if hasattr(k, "__len__") else (k,) * 3
        return n.outputs[0]

    def noise(s, f, detail=3, rough=0.55, v=None, warp=0.0):
        n = s.node("ShaderNodeTexNoise")
        s.put(n.inputs["Vector"], v if v is not None else (s.scale(f) if hasattr(f, "__len__") else s.loc))
        n.inputs["Scale"].default_value = 1 if hasattr(f, "__len__") else f
        n.inputs["Detail"].default_value = detail
        n.inputs["Roughness"].default_value = rough
        n.inputs["Distortion"].default_value = warp
        return n.outputs[0]

    def cells(s, f, kind="F1", out="Distance", rand=1.0, v=None):
        n = s.node("ShaderNodeTexVoronoi", feature=kind)
        s.put(n.inputs["Vector"], v if v is not None else (s.scale(f) if hasattr(f, "__len__") else s.loc))
        n.inputs["Scale"].default_value = 1 if hasattr(f, "__len__") else f
        n.inputs["Randomness"].default_value = rand
        return n.outputs[out]

    def mix(s, a, b, k):
        n = s.node("ShaderNodeMix", data_type="RGBA")
        s.put(n.inputs[0], k)
        s.put(n.inputs[6], a)
        s.put(n.inputs[7], b)
        return n.outputs[2]

    def ramp(s, k, a=0.0, b=1.0, lo=0.0, hi=1.0):
        n = s.node("ShaderNodeMapRange", interpolation_type="SMOOTHSTEP")
        for i, q in enumerate((k, a, b, lo, hi)):
            s.put(n.inputs[i], q)
        return n.outputs[0]

    def xyz(s, v=None):
        n = s.node("ShaderNodeSeparateXYZ")
        s.put(n.inputs[0], v if v is not None else s.loc)
        return n.outputs

    def light(s, c, k):
        """brighter or darker"""
        n = s.node("ShaderNodeHueSaturation")
        s.put(n.inputs["Value"], k)
        s.put(n.inputs["Color"], c)
        return n.outputs[0]

    def picture(s, file, x0, z0, x1, z1, axes="xz"):
        """a picture lying on the thing, from corner to corner"""
        q = s.xyz()
        c = s.node("ShaderNodeCombineXYZ")
        for i, (a, lo, hi) in enumerate(((axes[0], x0, x1), (axes[1], z0, z1))):
            n = s.node("ShaderNodeMapRange", clamp=False)
            for k, v in enumerate((q["xyz".index(a)], lo, hi, 0.0, 1.0)):
                s.put(n.inputs[k], v)
            s.put(c.inputs[i], n.outputs[0])
        n = s.node("ShaderNodeTexImage", extension="EXTEND")
        n.image = bpy.data.images.load(file, check_existing=True)
        s.put(n.inputs[0], c.outputs[0])
        return n.outputs


def look(name, fn, rough=0.6, metal=0.0):
    LOOKS[name] = (fn, rough, metal)
    return name


def plain(name, col, var=0.05, f=30, bumps=0.0, bf=900, rough=0.6, metal=0.0, second=None, sf=14, speck=None):
    """one colour that is never quite even. bumps: a fine grain. second: another colour in soft spots. speck: colour of small dots"""

    def fn(t):
        c = t.mix(col, second, t.ramp(t.noise(sf, 4), 0.42, 0.66)) if second else col
        c = t.light(c, t.ramp(t.noise(f, 5), 0.2, 0.8, 1 - var * 1.6, 1 + var * 1.6))
        if speck:
            c = t.mix(c, speck, t.ramp(t.cells(420), 0.20, 0.12))
        h = t.ramp(t.noise(bf, 2), 0.2, 0.8, 0.5 - bumps, 0.5 + bumps) if bumps else 0.5
        return c, h

    return look(name, fn, rough, metal)


def material(name):
    m = bpy.data.materials.get(name)
    if m:
        return m
    fn, rough, metal = LOOKS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    t = Tree(nt)
    c, h = fn(t)
    p = nt.nodes["Principled BSDF"]
    t.put(p.inputs["Base Color"], c)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    b = t.node("ShaderNodeBump")
    b.inputs["Distance"].default_value = 0.002
    t.put(b.inputs["Height"], h)
    t.put(p.inputs["Normal"], b.outputs[0])
    for k, v in (("colour", c), ("height", h)):
        e = t.node("ShaderNodeEmission", name=k)
        t.put(e.inputs[0], v if hasattr(v, "is_output") or isinstance(v, str) else (v, v, v, 1) if isinstance(v, (int, float)) else (*v, 1))
    return m


# ---- quick pictures
def shoot(name, at, to, lens=60, w=560, h=420, n=24, floor=0.0, only=None):
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.samples = n
    s.cycles.use_denoising = True
    s.cycles.device = "CPU"
    s.render.resolution_x, s.render.resolution_y = w, h
    s.view_settings.view_transform = "AgX"
    if not s.world:
        s.world = bpy.data.worlds.new("w")
        s.world.use_nodes = True
        s.world.node_tree.nodes["Background"].inputs[0].default_value = (0.55, 0.5, 0.45, 1)
        s.world.node_tree.nodes["Background"].inputs[1].default_value = 0.5
        for p, e, q in (((-1.2, -1.5, 2.0), 38, 0.8), ((1.6, -0.6, 1.2), 14, 0.5)):
            l = bpy.data.lights.new("l", "AREA")
            l.energy, l.size = e, q
            o = bpy.data.objects.new("light", l)
            o.location = p
            o.rotation_euler = (-Vector(p)).to_track_quat("-Z", "Y").to_euler()
            s.collection.objects.link(o)
        c = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
        c.data.clip_start = 0.005
        s.collection.objects.link(c)
        s.camera = c
        me = bpy.data.meshes.new("floor")
        me.from_pydata([(-3, -3, 0), (3, -3, 0), (3, 3, 0), (-3, 3, 0)], [], [(0, 1, 2, 3)])
        g = bpy.data.objects.new("floor", me)
        m = bpy.data.materials.new("floor")
        m.use_nodes = True
        m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.30, 0.17, 0.09, 1)
        me.materials.append(m)
        s.collection.objects.link(g)
    bpy.data.objects["floor"].location.z = floor
    for k, l in THINGS.items():
        for o in l:
            o.hide_render = only is not None and k not in only
            if not o.data.materials:
                o.data.materials.append(material(o["look"]) if o["look"] in LOOKS else leafmat(o["look"]))
    c = s.camera
    c.data.lens = lens
    c.location = at
    c.rotation_euler = (Vector(to) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    s.render.filepath = f"{OUT}/{name}.png"
    bpy.ops.render.render(write_still=True)


def leafmat(name):
    """leaves share one picture (leaves.py)"""
    m = bpy.data.materials.get("leaf")
    if m:
        return m
    m = bpy.data.materials.new("leaf")
    m.use_nodes = True
    n = m.node_tree.nodes.new("ShaderNodeTexImage")
    n.image = bpy.data.images.load(f"{OUT}/leaves.png")
    p = m.node_tree.nodes["Principled BSDF"]
    m.node_tree.links.new(n.outputs[0], p.inputs["Base Color"])
    p.inputs["Roughness"].default_value = 0.45
    p.inputs["Subsurface Weight"].default_value = 0.0
    return m


def sheet(names, out, cols=3):
    from PIL import Image

    im = [Image.open(f"{OUT}/{f}.png").convert("RGB") for f in names]
    w, h = im[0].size
    s = Image.new("RGB", (w * cols, h * math.ceil(len(im) / cols)))
    for i, k in enumerate(im):
        s.paste(k, ((i % cols) * w, (i // cols) * h))
    s.save(f"{OUT}/{out}.png")
