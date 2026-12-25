"""Everything on the suit that is not cloth: helmet, backpack, chest box, hoses, gloves, boots.
Every part belongs to one bone: head, chest, hips, armL, foreL, handL, legL, shinL, footL and the same with R."""
import bpy, bmesh
from mathutils import Matrix, Vector
from form import *

C = bpy.context
HEAD = A(0, -0.030, 1.708)  # middle of the helmet
PACK, TANK = A(0, 0.318, 1.240), A(0, 0.300, 1.628)  # backpack, and the emergency oxygen on top of it
PACK_S, TANK_S = A(0.460, 0.255, 0.650), A(0.456, 0.204, 0.140)
BOX, BOX_S = A(0, -0.232, 1.318), A(0.255, 0.085, 0.150)  # the control box on the chest


def link(o):
    bpy.context.scene.collection.objects.link(o)
    return o


def mesh(name, v, f, mat, bone, nor=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata(np.asarray(v).tolist(), [], [list(map(int, q)) for q in f])
    me.update()
    for p in me.polygons:
        p.use_smooth = True
    if nor is not None:
        me.normals_split_custom_set_from_vertices(np.asarray(nor).tolist())
    o = link(bpy.data.objects.new(name, me))
    me.materials.append(mat)
    o["bone"] = bone
    return o


def clay(name, fn, lo, hi, step, mat, bone):
    """a formula as a thing with smooth shading"""
    v, f = surface(fn, lo, hi, step)
    v = settle(fn, v, 1)
    return mesh(name, v, f[:, ::-1], mat, bone, slope(fn, v, 3e-4))


def both_sides(make, bone):
    out = []
    for s, k in ((1, "L"), (-1, "R")):
        out += make(s, bone + k if bone else k)
    return out


def flip(o, name, bone):
    """the same thing for the other side"""
    me = o.data.copy()
    q = o.copy()
    q.data = me
    q.name = name
    v = np.array([p.co[:] for p in me.vertices], F) * A(-1, 1, 1)
    me.vertices.foreach_set("co", v.ravel())
    n = np.array([p.normal[:] for p in me.vertices], F) * A(-1, 1, 1)
    me.flip_normals()
    link(q)
    q["bone"] = bone
    return q


def apply(o):
    d = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(d))
    o.modifiers.clear()
    o.data = me
    return o


def box(name, size, at, mat, bone, bevel=0.01, rot=(0, 0, 0), seg=3):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o = bpy.context.object
    o.name = name
    o.data.transform(Matrix.Diagonal((*map(float, size), 1)))
    m = o.modifiers.new("b", "BEVEL")
    m.width, m.segments, m.limit_method = bevel, seg, "NONE"
    m.harden_normals = False
    apply(o)
    o.data.transform(Matrix.Translation(Vector(map(float, at))) @ Euler(rot).to_matrix().to_4x4())
    for p in o.data.polygons:
        p.use_smooth = True
    w = o.modifiers.new("n", "WEIGHTED_NORMAL")
    w.keep_sharp = False
    o.data.materials.append(mat)
    o["bone"] = bone
    return o


def Euler(r):
    from mathutils import Euler as E

    return E([math.radians(a) for a in r])


def axis_to(d):
    return Vector(map(float, d)).to_track_quat("Z", "Y").to_matrix().to_4x4()


def lathe(name, prof, at, d, mat, bone, n=40, sharp=True):
    """turned on a lathe: prof is a list of (radius, height), d the direction of the axis"""
    v, f = [], []
    for r, h in prof:
        for i in range(n):
            a = 2 * math.pi * i / n
            v.append((r * math.cos(a), r * math.sin(a), h))
    for j in range(len(prof) - 1):
        for i in range(n):
            k = (i + 1) % n
            f.append((j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i))
    f.append(tuple(range(n))[::-1])
    f.append(tuple((len(prof) - 1) * n + i for i in range(n)))
    o = mesh(name, v, f, mat, bone)
    o.data.transform(Matrix.Translation(Vector(map(float, at))) @ axis_to(d))
    if sharp:
        o.data.set_sharp_from_angle(angle=math.radians(35))
    return o


def curve(pts, n):
    """a soft line through the points (Catmull-Rom)"""
    p = [A(*q) for q in pts]
    p = [2 * p[0] - p[1], *p, 2 * p[-1] - p[-2]]
    out = []
    for i in range(1, len(p) - 2):
        for t in np.linspace(0, 1, n, endpoint=i == len(p) - 3):
            a, b, c, d = p[i - 1 : i + 3]
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3))
    return np.array(out, F)


def frames(p):
    t = np.gradient(p, axis=0)
    t /= np.linalg.norm(t, axis=1, keepdims=True)
    u = np.cross(t[0], A(0, 0, 1) if abs(t[0][2]) < 0.9 else A(1, 0, 0))
    out = []
    for q in t:
        u = u - q * (u @ q)
        u /= np.linalg.norm(u)
        out.append((u.copy(), np.cross(q, u)))
    return t, out


def hose(name, pts, r, mat, bone, n=14, seg=14, rib=0.0, pitch=0.008):
    p = curve(pts, n)
    if rib:  # a hose with a spiral inside
        l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
        m = int(l[-1] / pitch * 4)
        p = np.stack([np.interp(np.linspace(0, l[-1], m), l, p[:, i]) for i in range(3)], 1)
    _, fr = frames(p)
    v, f = [], []
    for i, (c, (a, b)) in enumerate(zip(p, fr)):
        k = r + (rib * math.cos(i * math.pi / 2) if rib else 0)
        for j in range(seg):
            w = 2 * math.pi * j / seg
            v.append(c + (a * math.cos(w) + b * math.sin(w)) * k)
    for i in range(len(p) - 1):
        for j in range(seg):
            k = (j + 1) % seg
            f.append((i * seg + j, i * seg + k, (i + 1) * seg + k, (i + 1) * seg + j))
    f.append(tuple(range(seg))[::-1])
    f.append(tuple((len(p) - 1) * seg + j for j in range(seg)))
    return mesh(name, v, f, mat, bone)


def strap(name, pts, wide, thick, mat, bone, up, n=12):
    """flat belt along points. up(p) is the direction away from the body"""
    p = curve(pts, n)
    t, _ = frames(p)
    v, f = [], []
    for c, d in zip(p, t):
        u = up(c)
        s = np.cross(d, u)
        s /= np.linalg.norm(s) + 1e-9
        u = np.cross(s, d)
        for a, b in ((-1, 0), (1, 0), (1, 1), (-1, 1)):
            v.append(c + s * a * wide / 2 + u * b * thick)
    for i in range(len(p) - 1):
        for j in range(4):
            k = (j + 1) % 4
            f.append((i * 4 + j, i * 4 + k, (i + 1) * 4 + k, (i + 1) * 4 + j))
    o = mesh(name, v, f, mat, bone)
    b = o.modifiers.new("b", "BEVEL")
    b.width, b.segments = thick * 0.4, 2
    return o


# ---------------------------------------------------------------- the helmet
R_SHELL = A(0.168, 0.182, 0.174)


def opening(p):
    """what is cut out of the shell for the visor"""
    q = p - HEAD
    x, y, z = np.abs(q[:, 0]), q[:, 1], q[:, 2] + 0.008
    hx, hz, r = 0.143, 0.098 , 0.062
    a, b = x - hx + r, np.abs(z) - hz + r
    d = np.sqrt(np.maximum(a, 0) ** 2 + np.maximum(b, 0) ** 2) + np.minimum(np.maximum(a, b), 0) - r
    return np.maximum(d, y + 0.030)


def shell(p):
    out, inn = ell(p, HEAD, R_SHELL), ell(p, HEAD, R_SHELL - 0.009)
    d = cut(cut(out, inn, 0.003), opening(p), 0.004)
    # a rim around the opening
    e = np.sqrt(opening(p) ** 2 + (out + 0.001) ** 2) - 0.0055
    return join(d, e, 0.004)


def helmet(M):
    lo, hi = HEAD - 0.20, HEAD + 0.20
    out = [clay("shell", shell, lo, hi, 0.0036, M["shell"], "head")]
    vis = lambda p: np.maximum(ell(p, HEAD + A(0, -0.003, 0), R_SHELL - 0.0105), p[:, 1] - HEAD[1] + 0.012)
    out.append(clay("visor", vis, lo, hi, 0.0045, M["gold"], "head"))
    # shades at the sides, pushed back, and the one in the middle, pushed up
    for s in (1, -1):
        blind = lambda p, s=s: both(
            np.abs(ell(p, HEAD, R_SHELL + 0.0065)) - 0.0022,
            ell(p, HEAD + A(s * 0.150, 0.012, 0.012), (0.075, 0.074, 0.088)),
            0.003,
        )
        out.append(clay("blind", blind, lo, hi, 0.0036, M["shell"], "head"))
        q = A(s * (R_SHELL[0] + 0.004), 0.022, -0.012)
        out.append(lathe("pivot", [(0.021, 0), (0.021, 0.008), (0.017, 0.011), (0.0, 0.0112)], HEAD + q, (s, 0, 0), M["metal"], "head", 28))
    e = math.radians(56)
    fwd, up = A(0, -math.cos(e), math.sin(e)), A(0, math.sin(e), math.cos(e))

    def patch(p):
        q = p - HEAD
        a, b = np.abs(q[:, 0]) - 0.108 + 0.030, np.abs(q @ up + 0.004) - 0.040 + 0.030
        d = np.sqrt(np.maximum(a, 0) ** 2 + np.maximum(b, 0) ** 2) + np.minimum(np.maximum(a, b), 0) - 0.030
        return np.maximum(d, -(q @ fwd))

    mid = lambda p: both(np.abs(ell(p, HEAD, R_SHELL + 0.0072)) - 0.0024, patch(p), 0.003)
    out.append(clay("shade", mid, lo, hi, 0.0036, M["shell"], "head"))
    # the commander has a red stripe over the helmet
    pts = []
    for a in np.linspace(90, 176, 9):
        d = A(0, -math.cos(math.radians(a)), math.sin(math.radians(a)))
        pts.append(HEAD + d / np.linalg.norm(d / (R_SHELL + 0.0008)))
    out.append(strap("stripe", pts, 0.036, 0.0022, M["red cloth"], "head", lambda p: (p - HEAD) / np.linalg.norm(p - HEAD), 4))
    # the ring at the neck, and the cloth collar that hangs from the helmet over the shoulders
    up = A(0, -0.22, 1.0)
    out.append(lathe("ring", [(0.128, -0.012), (0.139, -0.012), (0.143, -0.006), (0.143, 0.012), (0.137, 0.018), (0.128, 0.018)], NECK + A(0, 0, 0.004), up, M["metal"], "chest", 72))
    out.append(lathe("lock", [(0.146, -0.004), (0.151, -0.002), (0.151, 0.007), (0.146, 0.009)], NECK + A(0, 0, 0.004), up, M["red"], "chest", 72))
    col = lambda p: collar(p)
    out.append(clay("collar", col, HEAD - A(0.26, 0.27, 0.24), HEAD + A(0.26, 0.25, 0.0), 0.0045, M["cloth"], "head"))
    # a tenth larger than life. most of the time you only see the shadow, and there the helmet has to stand out over the backpack
    for o in out:
        if o["bone"] == "head":
            v = np.array([p.co[:] for p in o.data.vertices], F)
            o.data.vertices.foreach_set("co", ((v - HEAD) * 1.10 + HEAD).ravel())
    return out


def collar(p):
    q = p - HEAD
    a = np.arctan2(q[:, 1], q[:, 0])
    z = q[:, 2]
    # from the shell down and out over the shoulders, a little wavy
    t = np.clip((-0.095 - z) / 0.085, 0, 1)
    wave = 0.0045 * t * (np.sin(a * 7 + 1.3) + 0.6 * np.sin(a * 13 + 0.4) + 0.5 * np.sin(a * 4 - 1))
    rx, ry = 0.150 + 0.036 * t**1.3 + wave, 0.156 + 0.020 * t**1.3 + wave
    r = np.sqrt((q[:, 0] / rx) ** 2 + ((q[:, 1] + 0.010 * t) / ry) ** 2) + 1e-6
    d = (r - 1) * np.minimum(rx, ry)
    low = -0.178 + 0.016 * np.cos(a * 2) + 0.006 * np.sin(a * 5 + 2)  # shorter in front and at the back
    return both(np.abs(d) - 0.0035, np.maximum(z + 0.090, low - z), 0.004)


# ---------------------------------------------------------------- chest and back
def block(size, r):
    h = np.asarray(size) / 2 - r

    def f(p, at):
        q = np.abs(p - at) - h
        return np.sqrt((np.maximum(q, 0) ** 2).sum(-1)) + np.minimum(q.max(-1), 0) - r

    return f


def pack_shape(p):
    """the backpack is a soft box that is narrower at the top"""
    q = p - PACK
    k = 1 - 0.05 * smooth(0.0, 0.35, q[:, 2]) - 0.03 * smooth(0.1, 0.35, -q[:, 2])
    q = q / np.stack([k, np.ones_like(k), np.ones_like(k)], -1)
    d = block(PACK_S, 0.055)(q, A(0, 0, 0))
    return d - 0.007 * np.exp(-((q[:, 0] / 0.17) ** 2) - (q[:, 2] / 0.25) ** 2)


def tank_shape(p):
    d = block(TANK_S, 0.052)(p, TANK)
    q = p - TANK
    return d - 0.005 * np.exp(-((q[:, 0] / 0.15) ** 2))


def chest(M):
    out = [box("control", BOX_S, BOX, M["shell"], "chest", 0.012, (-12, 0, 0))]
    R = Euler((-12, 0, 0)).to_matrix()
    at = lambda x, y, z: A(*(R @ Vector((x, y, z)))) + BOX
    out.append(box("panel", (0.235, 0.010, 0.050), at(0, -0.036, 0.062), M["grey"], "chest", 0.004, (-40, 0, 0)))
    for i, x in enumerate((-0.085, -0.045, 0.0, 0.05, 0.09)):
        out.append(lathe("knob", [(0.010, 0), (0.010, 0.010), (0.007, 0.013), (0, 0.0132)], at(x, -0.030, 0.076), (0, -0.4, 1), M["black" if i != 2 else "red"], "chest", 18))
    out.append(box("glass", (0.060, 0.004, 0.026), at(0.052, -0.0435, 0.004), M["black"], "chest", 0.002, (-12, 0, 0)))
    out.append(box("plate", (0.090, 0.004, 0.030), at(-0.058, -0.0435, -0.004), M["grey"], "chest", 0.002, (-12, 0, 0)))
    # the camera on its holder: every photo of Apollo was taken like this, from the chest
    out.append(box("holder", (0.050, 0.050, 0.030), at(0, -0.066, -0.052), M["metal"], "chest", 0.004, (-12, 0, 0)))
    cam = A(0, -0.352, 1.292)
    out.append(box("camera", (0.092, 0.110, 0.096), cam, M["silver"], "chest", 0.007, (-6, 0, 0)))
    out.append(box("film", (0.088, 0.046, 0.100), cam + A(0, 0.074, 0.010), M["silver"], "chest", 0.010, (-6, 0, 0)))
    out.append(lathe("lens", [(0.039, 0), (0.039, 0.020), (0.043, 0.022), (0.043, 0.048), (0.039, 0.050), (0.039, 0.068), (0.034, 0.070), (0.031, 0.058), (0.0, 0.054)], cam + A(0, -0.052, 0.004), (0, -1, -0.1), M["dark"], "chest", 40))
    out.append(lathe("grip", [(0.014, 0), (0.017, 0.02), (0.016, 0.075), (0.012, 0.085), (0, 0.086)], cam + A(0, 0.010, -0.046), (0, 0.15, -1), M["dark"], "chest", 22))
    return out


PORTS = [(0.070, 1.205, "blue"), (0.076, 1.128, "red"), (0.150, 1.168, "metal")]


def hoses(M, skin, web=False):
    """round locks on the belly, and from each one a hose under the arm to the backpack"""
    out = []
    for s in (1, -1):
        for i, (x, z, col) in enumerate(PORTS):
            c, n = skin(A(s * x, -0.6, z), A(0, 1, 0))
            if s < 0 and i < 2:
                col = ("red", "blue")[i]
            d = (n * 0.7 + A(0, -1, 0) * 0.3)
            d /= np.linalg.norm(d)
            b = c - d * 0.010
            out.append(lathe("port", [(0.036, 0), (0.036, 0.014), (0.031, 0.017), (0.031, 0.024)], b, d, M["metal"], "chest", 36))
            out.append(lathe("lock", [(0.0335, 0.016), (0.0345, 0.018), (0.0345, 0.028), (0.0315, 0.031), (0.024, 0.031)], b, d, M[col], "chest", 36))
            out.append(lathe("elbow", [(0.023, 0.028), (0.023, 0.046), (0.019, 0.052)], b, d, M["black"], "chest", 28))
            e = b + d * 0.040
            r = (0.0165, 0.0165, 0.012)[i]
            y0 = (0.0, -0.012, 0.012)[i]
            p = [
                e,
                e + d * 0.026 + A(s * 0.020, 0, -0.006 + y0 * 0.5),
                A(s * (0.190 + 0.012 * i), -0.232 + 0.020 * i, z - 0.030 + y0),
                A(s * (0.256 + 0.006 * (i == 1)), -0.128, 1.082 - 0.040 * (i == 1) + 0.05 * (i == 2)),
                A(s * (0.272 + 0.004 * (i == 1)), 0.030, 1.040 - 0.044 * (i == 1) + 0.056 * (i == 2)),
                A(s * 0.252, 0.160, 1.034 - 0.040 * (i == 1) + 0.060 * (i == 2)),
                A(s * 0.215, 0.262, 1.044 - 0.036 * (i == 1) + 0.060 * (i == 2)),
            ]
            out.append(hose("hose", p, r, M["hose" if i < 2 else "black"], "chest", *((5, 8, 0) if web else (12, 18, 0.0011 if i < 2 else 0))))
    return out


def straps(M, skin):
    out = []
    mid = lambda p: (p - A(0, 0.0, p[2])) / (np.linalg.norm(p - A(0, 0.0, p[2])) + 1e-6)
    for s in (1, -1):
        # over the shoulder, from the backpack to the control box
        pts = [A(s * 0.150, 0.215, 1.535)]
        for y in (0.13, 0.05, -0.04):
            pts.append(skin(A(s * 0.162, y, 2.0), A(0, 0, -1))[0] + A(0, 0, 0.007))
        for z in (1.46, 1.41):
            pts.append(skin(A(s * 0.136, -0.6, z), A(0, 1, 0))[0] + A(0, -0.007, 0))
        pts.append(BOX + A(s * 0.100, 0.012, 0.066))
        up = lambda p: (A(0, -0.02, 1.30) - p) * -1 / np.linalg.norm(p - A(0, -0.02, 1.30))
        out.append(strap("strap", pts, 0.046, 0.005, M["strap"], "chest", up))
        # below, from the backpack around the hip to a ring on the belly
        pts = [A(s * 0.205, 0.235, 0.965)]
        for a in (62, 30, 0, -28, -50):
            d = A(-s * math.cos(math.radians(a)), -math.sin(math.radians(a)), 0)
            pts.append(skin(A(0, 0, 1.005 - 0.0002 * a) - d * 0.27, d)[0] - d * 0.007)
        out.append(strap("belt", pts, 0.040, 0.005, M["strap"], "hips", mid))
        out.append(box("buckle", (0.050, 0.012, 0.050), pts[-1] + A(0, -0.006, 0), M["metal"], "hips", 0.005, (0, 0, s * 38)))
    return out


# ---------------------------------------------------------------- hands
def hand_frame():
    f = (WRI - ELB) / np.linalg.norm(WRI - ELB)
    f = f + A(0, -0.10, -0.25)
    f /= np.linalg.norm(f)
    n = A(-1, 0.12, 0.10)  # out of the palm, towards the leg
    n = n - f * (n @ f)
    n /= np.linalg.norm(n)
    return f, n, np.cross(n, f)  # along, palm, and across towards the thumb


def bend(f, n, deg):
    a = math.radians(deg)
    return f * math.cos(a) + n * math.sin(a)


def glove_parts():
    f, n, t = hand_frame()
    o = WRI + f * 0.012
    at = lambda a, b, c: o + f * a + t * b + n * c
    fingers = []
    for i, (b, l, r, c1, c2) in enumerate([(0.036, 0.076, 0.0150, 16, 40), (0.012, 0.084, 0.0152, 20, 46), (-0.012, 0.079, 0.0148, 24, 50), (-0.034, 0.064, 0.0138, 28, 54)]):
        a = at(0.108 - 0.004 * abs(i - 1), b, 0.000)
        d1 = bend(f, n, c1) + t * b * 1.4
        d1 /= np.linalg.norm(d1)
        k = a + d1 * l * 0.54
        d2 = bend(f, n, c1 + c2) + t * b * 1.0
        d2 /= np.linalg.norm(d2)
        fingers.append((a, k, k + d2 * l * 0.52, r))
    a = at(0.040, 0.036, 0.012)
    d1 = f * 0.62 + t * 0.66 + n * 0.42
    d1 /= np.linalg.norm(d1)
    k = a + d1 * 0.050
    d2 = f * 0.86 + t * 0.20 + n * 0.46
    d2 /= np.linalg.norm(d2)
    thumb = (a, k, k + d2 * 0.040, 0.0168)
    return f, n, t, at, fingers, thumb


def glove(p):
    f, n, t, at, fingers, thumb = glove_parts()
    B = np.stack([f, t, n], -1).astype(F)
    d = ell(p, at(0.066, 0.001, 0.0), (0.064, 0.054, 0.0300), B)
    d = join(d, cone(p, at(0.0, 0, 0), at(0.05, 0, 0), 0.036, 0.036), 0.022)
    for a, b, c, r in fingers:
        q = join(cone(p, a, b, r * 1.04, r), cone(p, b, c, r, r * 0.92), 0.004)
        # seams at the joints
        q = q - 0.0012 * np.cos(np.clip(((p - a) @ ((b - a) / np.linalg.norm(b - a))) * 520, -99, 99)) * near(p, b, 0.020)
        d = join(d, q, 0.0085)
    a, b, c, r = thumb
    d = join(d, join(cone(p, a, b, r * 1.12, r), cone(p, b, c, r, r * 0.92), 0.004), 0.014)
    # three folds in the palm and on the back of the hand
    x = (p - at(0, 0, 0)) @ f
    return d - 0.0013 * np.sin(x * 330) * smooth(0.02, 0.05, x) * (1 - smooth(0.085, 0.11, x))


def tips(p):
    """the blue rubber at the end of every finger"""
    _, _, _, _, fingers, thumb = glove_parts()
    d = None
    for a, b, c, r in [*fingers, thumb]:
        u = (c - b) / np.linalg.norm(c - b)
        q = cone(p, b, c, r + 0.0010, r * 0.92 + 0.0010)
        q = both(q, -((p - c) @ u) - 0.013, 0.002)
        d = q if d is None else np.minimum(d, q)
    return d


def cuff(p):
    """the long cloth end of the glove, over the sleeve"""
    u = (WRI - ELB) / np.linalg.norm(WRI - ELB)
    x = (p - WRI) @ u
    c = p - WRI - x[:, None] * u
    e1 = np.cross(u, A(0, 0, 1))
    e1 /= np.linalg.norm(e1)
    a = np.arctan2(c @ np.cross(u, e1), c @ e1)
    t = np.clip((0.030 - x) / 0.135, 0, 1)
    r = 0.0415 + 0.038 * smooth(0.0, 0.55, t) + 0.004 * t + 0.0022 * np.sin(a * 3 + x * 60) * t + 0.0015 * np.sin(a * 5 - x * 90 + 1) + 0.0022 * np.exp(-(((x - 0.004) / 0.010) ** 2))
    d = np.sqrt((c * c).sum(-1)) - r
    return both(np.abs(d + 0.002) - 0.003, np.maximum(x - 0.034, -0.102 - x), 0.004)


def hands(M):
    out = []
    f, n, t, at, fingers, _ = glove_parts()
    c = at(0.08, 0, 0.02)
    out.append(clay("glove", glove, c - 0.14, c + 0.14, 0.0030, M["glove"], "handL"))
    out.append(clay("tips", tips, c - 0.14, c + 0.14, 0.0028, M["rubber"], "handL"))
    out.append(clay("cuff", cuff, WRI - A(0.13, 0.13, 0.13), WRI + A(0.13, 0.19, 0.19), 0.0036, M["cuff"], "foreL"))
    u = (WRI - ELB) / np.linalg.norm(WRI - ELB)
    out.append(lathe("wrist", [(0.043, -0.008), (0.047, -0.006), (0.047, 0.006), (0.043, 0.008)], WRI + u * 0.030, u, M["red"], "foreL", 40))
    # a watch strap and a small book with notes on the left arm
    r = [flip(o, o.name, o["bone"][:-1] + "R") for o in out]
    top = -n * 0.6 + A(0, -0.35, 0.75)
    top -= u * (top @ u)
    top /= np.linalg.norm(top)
    s = np.cross(top, u)
    m = Matrix([[*s, 0], [*u, 0], [*top, 0], [0, 0, 0, 1]]).transposed()
    b = box("notes", (0.082, 0.078, 0.013), (0, 0, 0), M["paper"], "foreL", 0.002)
    b.data.transform(Matrix.Translation(Vector(map(float, WRI - u * 0.052 + top * 0.092))) @ Matrix([[float(v) for v in row] for row in np.array(m)]))
    return [*out, *r, b]


# ---------------------------------------------------------------- feet
TURN = math.radians(9)  # the toes point a little outwards


def foot_local(p):
    q = p - A(ANK[0], ANK[1], 0)
    c, s = math.cos(TURN), math.sin(TURN)
    return np.stack([q[:, 0] * c + q[:, 1] * s, -q[:, 0] * s + q[:, 1] * c, q[:, 2]], -1).astype(F)


def outline(q, grow=0.0):
    """the shape of a sole, seen from above"""
    x, y = q[:, 0], q[:, 1]
    p2 = np.stack([x, y, np.zeros_like(x)], -1)
    toe = np.sqrt(((x + 0.004) / 1.0) ** 2 + ((y + 0.168) * 0.92) ** 2) - 0.079
    ball = np.sqrt((x - 0.004) ** 2 + ((y + 0.115) * 0.9) ** 2) - 0.080
    heel = np.sqrt(x**2 + (y - 0.070) ** 2) - 0.063
    mid = np.maximum(np.abs(x) - 0.058, np.maximum(-0.12 - y, y - 0.07))
    return join(join(join(toe, ball, 0.05), mid, 0.04), heel, 0.05) - grow


def sole(p):
    q = foot_local(p)
    z, o = q[:, 2], outline(q)
    up = 0.014 * smooth(0.14, 0.26, -q[:, 1])  # the toes are lifted a little
    d = both(o, np.maximum(z - 0.040 - up, up - z), 0.007)
    # the famous ribs
    g = np.maximum(np.abs(np.mod(q[:, 1] + 0.008, 0.026) - 0.013) - 0.0052, z - up - 0.0145)
    return cut(d, g, 0.002)


def boot(p):
    q = foot_local(p)
    d = join(ell(q, (-0.002, -0.150, 0.060), (0.073, 0.090, 0.062)), ell(q, (0, -0.060, 0.080), (0.068, 0.105, 0.078)), 0.05)
    d = join(d, ell(q, (0, 0.058, 0.082), (0.060, 0.072, 0.082)), 0.05)
    d = join(d, cone(q, (0, 0.012, 0.10), (-0.006, 0.002, 0.236), 0.076, 0.099), 0.05)
    d = both(d, np.maximum(q[:, 2] - 0.242, 0.030 - q[:, 2]), 0.006)
    # folds at the ankle, and a hem on top
    a = np.arctan2(q[:, 1], q[:, 0])
    k = 0.0032 * np.sin(q[:, 2] * 210 + 1.2 * np.sin(a * 2 + 0.7)) * np.exp(-(((q[:, 2] - 0.165) / 0.045) ** 2))
    return d - k - 0.004 * np.exp(-(((q[:, 2] - 0.232) / 0.007) ** 2)) - 0.0035 * np.exp(-((outline(q, 0.002) / 0.02) ** 2) - ((q[:, 2] - 0.050) / 0.012) ** 2)


def feet(M):
    lo, hi = A(ANK[0] - 0.13, -0.28, -0.01), A(ANK[0] + 0.14, 0.17, 0.31)
    out = [clay("sole", sole, lo, hi - A(0, 0, 0.22), 0.0032, M["sole"], "footL"), clay("boot", boot, lo, hi, 0.0040, M["boot"], "footL")]
    # a strap over the foot, with its buckle
    c, s = math.cos(TURN), math.sin(TURN)
    w = lambda x, y, z: A(ANK[0] + x * c - y * s, ANK[1] + x * s + y * c, z)
    pts = []
    for a in np.linspace(-84, 84, 13):
        r = math.radians(a)
        d = A(math.sin(r), 0, math.cos(r))
        k = 0.02
        for _ in range(60):  # out until the boot ends
            x = w(d[0] * k, -0.088 + 0.030 * abs(d[0]), 0.050 + d[2] * k)
            if boot(x[None])[0] > 0.0035:
                break
            k += 0.0022
        pts.append(x)
    out.append(strap("bootstrap", pts, 0.030, 0.004, M["strap"], "footL", lambda p: (p - w(0, -0.08, 0.05)) / np.linalg.norm(p - w(0, -0.08, 0.05)), 4))
    out.append(box("bootbuckle", (0.012, 0.036, 0.030), pts[-2] + A(0.006, 0, 0.002), M["metal"], "footL", 0.003, (0, -28, 9)))
    return [*out, *[flip(apply(o) if o.modifiers else o, o.name, "footR") for o in out]]


# ---------------------------------------------------------------- pockets on the legs
def pocket(p, at, size, thick):
    q = np.abs(p - at) - np.asarray(size) / 2 + 0.022
    b = np.sqrt((np.maximum(q, 0) ** 2).sum(-1)) + np.minimum(q.max(-1), 0) - 0.022
    return both(bare(p) - thick, b, 0.016)


def pockets(M):
    a, b = A(0.170, -0.120, 0.735), A(-0.172, -0.112, 0.720)
    out = []
    for name, c, s, bone in (("pocketL", a, (0.190, 0.200, 0.215), "legL"), ("pocketR", b, (0.180, 0.190, 0.185), "legR")):
        out.append(clay(name, lambda p, c=c, s=s: pocket(p, c, s, 0.034), c - 0.16, c + 0.16, 0.0050, M["cloth"], bone))
        t = c + A(0, 0, s[2] / 2 - 0.022)
        out.append(clay(name + "flap", lambda p, t=t, s=s: pocket(p, t, (s[0] + 0.014, s[1] + 0.02, 0.070), 0.040), t - 0.14, t + 0.14, 0.0050, M["cloth"], bone))
    return out


def antenna(M):
    b = TANK + A(-0.150, 0.045, TANK_S[2] / 2 - 0.004)
    out = [lathe("foot", [(0.017, 0), (0.017, 0.012), (0.009, 0.026), (0.006, 0.040), (0, 0.0405)], b, (0, 0, 1), M["metal"], "chest", 24)]
    p = curve([b + A(0, 0, 0.03), b + A(0.000, 0.004, 0.13), b + A(-0.002, 0.012, 0.23), b + A(-0.004, 0.024, 0.32)], 8)
    v, f = [], []
    for i, c in enumerate(p):
        w = 0.0095 * (1 - 0.25 * i / len(p))
        for x, y in ((-w, -0.0012), (w, -0.0012), (w, 0.0012), (-w, 0.0012)):
            v.append(c + A(x, y, 0))
    n = len(p)
    f = [(i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j) for i in range(n - 1) for j in range(4)] + [(3, 2, 1, 0), tuple((n - 1) * 4 + j for j in range(4))]
    o = mesh("antenna", v, f, M["metal"], "chest")
    o.data.set_sharp_from_angle(angle=0.6)
    return out + [o]


# ---------------------------------------------------------------- sewn on
def band(name, bones, at, wide, tree, mat, bone, n=44):
    """a strip of cloth around an arm or a leg, lying on the folds"""
    l = 0
    for a, b in bones:
        k = float(np.linalg.norm(b - a))
        if at <= l + k:
            break
        l += k
    u = (b - a) / k
    c = a + u * (at - l)
    x = np.cross(u, A(0, 1, 0))
    x /= np.linalg.norm(x)
    y = np.cross(u, x)
    v, f = [], []
    rows = 5
    for j in range(rows):
        o = c + u * wide * (j / (rows - 1) - 0.5)
        for i in range(n):
            w = 2 * math.pi * i / n
            d = x * math.cos(w) + y * math.sin(w)
            h = tree.ray_cast(Vector(map(float, o + d * 0.145)), Vector(map(float, -d)))
            r = 0.145 - h[3] if h[0] is not None else 0.1
            v.append((o, d, r))
    r = np.array([q[2] for q in v]).reshape(rows, n)
    r = np.minimum(r, np.median(r) * 1.10)  # on the inside the other leg, or the chest, is in the way
    for _ in range(2):  # a strip is stiffer than the cloth below, so it bridges the small folds
        r = np.maximum(r, (np.roll(r, 1, 1) + np.roll(r, -1, 1)) / 2)
    pts = [q[0] + q[1] * (r.ravel()[i] + (0.0032 if 0 < i // n < rows - 1 else 0.0006)) for i, q in enumerate(v)]
    for j in range(rows - 1):
        for i in range(n):
            k = (i + 1) % n
            f.append((j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i))
    return mesh(name, pts, f, mat, bone)


def badge(name, at, d, size, skin, mat, bone, n=28, rings=5):
    """a round patch on the cloth. its picture is seen along the direction d"""
    d = d / np.linalg.norm(d)
    x = np.cross(d, A(0, 0, 1))
    x /= np.linalg.norm(x)
    y = np.cross(x, d)
    v, f, uv = [], [], []
    for j in range(rings + 1):
        for i in range(n):
            w, k = 2 * math.pi * i / n, j / rings
            q = at + (x * math.cos(w) + y * math.sin(w)) * size / 2 * k
            v.append(skin(q - d * 0.2, d)[0] - d * (0.004 if j < rings else 0.0006))
            uv.append((0.5 + 0.5 * k * math.cos(w), 0.5 + 0.5 * k * math.sin(w)))
    for j in range(rings):
        for i in range(n):
            k = (i + 1) % n
            f.append((j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i))
    o = mesh(name, v, f, mat, bone)
    l = o.data.uv_layers.new(name="uv")
    for p in o.data.loops:
        l.data[p.index].uv = uv[p.vertex_index]
    return o
