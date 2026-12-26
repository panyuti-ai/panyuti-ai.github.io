"""What hangs and stands by the door (backpack, gloves, boots, extinguisher), and what stands on the kitchen shelf and in the pencil cup.
Gloves and boots are the ones of the space suit (../suit/hard.py)."""
import sys

import bpy  # noqa: before everything else
from desk import brushed, wood
from kit import *

sys.path.insert(1, os.path.join(HERE, "../suit"))
import form  # noqa: E402
import hard  # noqa: E402

V = lambda *a: np.array(a, float)


def clay(fn, lo, hi, step, keep=None):
    """a formula as a thing. keep: about how many points stay"""
    v, f = form.surface(fn, form.A(*lo), form.A(*hi), step)
    v = form.settle(fn, v, 1)
    o = new(v, f[:, ::-1], smooth=180)
    if keep and len(v) > keep:
        do(o, "DECIMATE", ratio=keep / len(v))
    o.data.shade_smooth()
    return o


def cloth(name, col, dark, f=1.0, metal=0.0, fold=0.10, rough=0.85):
    """woven cloth, a little dirty in the folds"""

    def fn(t):
        q = t.xyz()
        a, b = (t.math("SINE", t.math("MULTIPLY", t.math("ADD", q[i], t.math("MULTIPLY", q[1], 0.5)), 3400.0 * f)) for i in (0, 2))
        w = t.ramp(t.math("MULTIPLY", a, b), -0.7, 0.7)
        n = t.noise(34, 6, 0.6, warp=0.5)
        c = t.mix(dark, col, t.ramp(n, 0.22, 0.60, 0.35, 1.0))
        c = t.light(c, t.math("ADD", 0.93, t.math("MULTIPLY", w, 0.12)))
        return c, t.math("ADD", t.math("ADD", 0.38, t.math("MULTIPLY", w, 0.16)), t.ramp(n, 0.3, 0.7, -fold, fold))

    return look(name, fn, rough, metal)


def surfaces():
    cloth("canvas", "#e6e3da", "#cbc5b7")
    cloth("web", "#c9622c", "#8f3f18", 0.7)
    cloth("web grey", "#6a6f76", "#44484e", 0.7)
    cloth("glove cloth", "#dad9d3", "#b3b0a9", 0.8, fold=0.16)
    cloth("cuff cloth", "#e4e1d8", "#c9c3b6")
    cloth("boot cloth", "#d4d3cd", "#aaa7a0", 0.7, fold=0.16)
    cloth("lining", "#2c2f35", "#17191d", 0.6)
    plain("rubber blue", "#33597c", 0.10, bumps=0.08, bf=1400, rough=0.6)
    plain("sole", "#5a6c80", 0.14, bumps=0.10, bf=900, rough=0.8, second="#8f8a80", sf=30)
    plain("red paint", "#b3180f", 0.05, f=20, bumps=0.02, bf=2000, rough=0.25)
    plain("shell white", "#e3e2dd", 0.04, bumps=0.03, bf=1600, rough=0.4)
    plain("black", "#141518", 0.06, rough=0.4)
    plain("rubber", "#1d1f22", 0.12, bumps=0.06, rough=0.7)
    plain("orange", "#d8642a", 0.05, rough=0.35)
    brushed("steel", "#c9ced4", "#8d949c", 0.28)
    brushed("brass", "#d9a24e", "#b07c2e")
    look("rail", wood("#8a5530", "#4a2815", "x"), 0.45)


def strap(line, wide, thick, look_="web", n=20, up=(0, -1, 0), **k):
    o = sweep(smoothline(line, n), rect(wide, thick, thick * 0.3, 1), up=up, smooth=40, **k)
    return add(o, look_, "matt", 0.8)


def buckle(at, rot=(0, 0, 0), w=0.030):
    r = np.vstack([rect(w, 0.022, 0.004, 3)])
    m = [(x, 0, z) for x, z in r]
    add(move(sweep(m, circle(0.0021, 8), closed=True, smooth=180), at, rot), "steel", "metal", 0.6)
    add(move(tube([(-w / 2, 0, 0), (w / 2, 0, 0)], 0.0016, 2, 8), at, rot), "steel", "metal", 0.4)


def backpack():
    """hangs on the rail. its middle is 0, 0 and the back touches y = 0.085. the front looks to -y"""
    thing("backpack")

    def body(p):
        x, y, z = p[:, 0], p[:, 1], p[:, 2]
        k = 1 - 0.05 * form.smooth(0.0, 0.30, z)
        h = np.array([0.200, 0.080, 0.290]) - 0.050
        q = np.abs(np.stack([x / k, y, z], -1)) - h
        d = np.sqrt((np.maximum(q, 0) ** 2).sum(-1)) + np.minimum(q.max(-1), 0) - 0.050
        d -= 0.010 * np.exp(-((x / 0.15) ** 2) - ((z + 0.02) / 0.22) ** 2) * (y < 0)
        # straps pull it in, and cloth makes folds there
        for zz in (0.115, -0.150):
            d += 0.0065 * np.exp(-(((z - zz) / 0.022) ** 2))
            d += 0.0016 * np.sin(x * 95 + z * 40) * np.exp(-(((z - zz) / 0.055) ** 2))
        d += 0.0020 * np.sin(z * 60 + 3 * np.sin(x * 17 + 1)) * np.exp(-(((np.abs(x) - 0.17) / 0.045) ** 2))
        return d.astype(np.float32)

    add(clay(body, (-0.23, -0.12, -0.32), (0.23, 0.11, 0.32), 0.0085, 3000), "canvas", "matt", 1.0)

    def lid(p):  # a flap over the top
        d = np.abs(body(p) - 0.0045) - 0.0030
        z = p[:, 2]
        edge = 0.150 + 0.016 * np.cos(p[:, 0] * 14) + 0.002 * np.sin(p[:, 0] * 50)
        return np.maximum(np.maximum(d, edge - z), p[:, 1] - 0.072).astype(np.float32)

    add(clay(lid, (-0.23, -0.12, 0.12), (0.23, 0.11, 0.32), 0.0065, 1800), "canvas", "matt", 1.0)
    front = lambda x, z: float(next(y for y in np.arange(-0.12, 0, 0.0005) if body(np.array([[x, y, z]]))[0] < 0.002))
    # two orange bands go all the way around
    for zz in (0.115, -0.150):
        pts = []
        for a in np.linspace(-100, 100, 27):
            d = V(math.sin(math.radians(a)), -math.cos(math.radians(a)), 0)
            r = 0.03
            while body(np.array([[d[0] * r, d[1] * r, zz]]))[0] < 0.0022:
                r += 0.0008
            pts.append((d[0] * r, d[1] * r, zz))
        strap(pts, 0.027, 0.0026, "web", 46)
        buckle((0.105, front(0.105, zz) - 0.004, zz), (0, 0, 4))
    for s in (-1, 1):  # straps from the flap down to the band
        x = s * 0.105
        strap([(x, front(x, 0.225) - 0.0085, 0.225), (x, front(x, 0.180) - 0.0100, 0.180), (x, front(x, 0.150) - 0.0085, 0.150), (x, front(x, 0.115) - 0.006, 0.112), (x, front(x, 0.08) - 0.004, 0.075)], 0.020, 0.0024, "web grey", 14)
        buckle((x, front(x, 0.15) - 0.0125, 0.150), (6, 0, 0), 0.024)
    # the box with the switches
    y = front(0, -0.02) - 0.004
    add(move(box(0.230, 0.034, 0.150, 0.010, 3, 0.04), (0, y, -0.105)), "shell white", "satin", 1.0)
    yf = y - 0.017
    add(move(plate(rect(0.206, 0.126, 0.006, 3), 0.0016, 0.0005, 1), (0, yf, -0.030), (90, 0, 0)), "shell white", "satin", 0.8)
    for x in (-0.094, 0.094):
        for z in (-0.084, 0.024):
            add(move(lathe([(0.0030, 0), (0.0028, 0.0012), (0.0010, 0.0012), (0.0009, 0.0006), (0, 0.0006)], 10, smooth=30), (x, yf - 0.0016, z), (90, 0, 0)), "steel", "metal", 0.4)
    look("gauge", gauge, 0.4)
    add(move(lathe([(0.0270, 0), (0.0270, 0.0055), (0.0255, 0.0070), (0.0232, 0.0070), (0.0228, 0.0050)], 40, smooth=30), (0.055, yf - 0.001, -0.040), (90, 0, 0)), "steel", "metal", 0.8)
    o = lathe([(0.0230, 0.0050), (0, 0.0050)], 40)
    q = points(o)
    add(move(o, (0.055, yf - 0.001, -0.040), (90, 0, 0)), "gauge", "gloss", 2.2, loc=q)
    for i, x in enumerate((-0.075, -0.037)):
        add(move(lathe([(0.0150, 0), (0.0150, 0.0015), (0.0112, 0.0020), (0.0105, 0.0125), (0.0090, 0.0140), (0, 0.0140)], 26, smooth=30), (x, yf - 0.001, -0.058), (90, 0, 0)), "black", "satin", 0.6)
        add(move(box(0.0016, 0.0020, 0.0095, 0), (x, yf - 0.0152, -0.0565)), "shell white", "matt", 0.3)
    for i in range(4):
        x = -0.084 + i * 0.022
        add(move(lathe([(0.0068, 0), (0.0068, 0.0022), (0.0052, 0.0030)], 18, smooth=30), (x, yf - 0.0012, -0.012), (90, 0, 0)), "steel", "metal", 0.5)
    # a loop to hang it on the hook, and a hose with rings
    strap([(-0.030, -0.005, 0.283), (-0.024, 0.005, 0.318), (0, 0.012, 0.335), (0.024, 0.005, 0.318), (0.030, -0.005, 0.283)], 0.020, 0.0030, "web grey", 16)
    line = smoothline([(-0.150, -0.050, 0.235), (-0.172, -0.062, 0.300), (-0.235, -0.030, 0.292), (-0.262, -0.005, 0.180), (-0.252, 0.004, 0.040), (-0.226, 0.000, -0.060), (-0.200, -0.010, -0.110)], 150)
    rib = [1 + 0.16 * (1 if k % 2 else 0) for k in range(150)]
    add(sweep(line, circle(0.0112, 10), scale=rib, smooth=180), "rubber", "satin", 0.6)
    for a, b in ((0, 3), (-1, -4)):
        d = line[a] - line[b]
        e = Vector(d).to_track_quat("Z", "Y").to_euler()
        add(move(lathe([(0.0135, -0.018), (0.0155, -0.016), (0.0155, 0.002), (0.0180, 0.004), (0.0180, 0.012), (0.0150, 0.014)], 24, smooth=30), line[a], [math.degrees(k) for k in e]), "steel", "metal", 0.6)


def gauge(t):
    q = t.xyz()
    r = t.math("SQRT", t.math("ADD", t.math("MULTIPLY", q[0], q[0]), t.math("MULTIPLY", q[1], q[1])))
    a = t.math("ARCTAN2", q[0], q[1])  # 0 is on top, to the right is more
    inside = t.math("LESS_THAN", t.math("ABSOLUTE", a), 2.3)
    band = t.math("MULTIPLY", t.math("COMPARE", r, 0.0185, 0.0014), inside)
    c = t.mix("#f1eee4", t.mix(t.mix("#3f8f4a", "#d8a02e", t.math("GREATER_THAN", a, 0.7)), "#b3180f", t.math("GREATER_THAN", a, 1.5)), band)
    tick = t.math("LESS_THAN", t.math("PINGPONG", a, 0.19), 0.028)
    c = t.mix(c, "#1b1c20", t.math("MULTIPLY", t.math("MULTIPLY", tick, inside), t.math("COMPARE", r, 0.0150, 0.0016)))
    need = t.math("MULTIPLY", t.math("LESS_THAN", t.math("ABSOLUTE", t.math("SUBTRACT", t.math("MULTIPLY", q[0], 0.8), t.math("MULTIPLY", q[1], -0.6))), 0.0008), t.math("LESS_THAN", r, 0.0165))
    need = t.math("MULTIPLY", need, t.math("GREATER_THAN", t.math("SUBTRACT", t.math("MULTIPLY", q[1], 0.8), t.math("MULTIPLY", q[0], 0.6)), -0.004))
    c = t.mix(c, "#b3180f", need)
    return t.mix(c, "#1b1c20", t.math("LESS_THAN", r, 0.0024)), 0.5


def gloves():
    """a pair, hung up by a loop. 0, 0 is where the hook is; fingers look down"""
    f, n, t, at, fingers, thumb = hard.glove_parts()
    was = hard.glove_parts
    long = []
    for i, (b, l, r, c1, c2) in enumerate([(0.036, 0.076, 0.0150, 10, 22), (0.012, 0.084, 0.0152, 7, 17), (-0.012, 0.079, 0.0148, 10, 21), (-0.034, 0.064, 0.0138, 13, 25)]):
        a = at(0.108 - 0.004 * abs(i - 1), b, 0.000)  # an empty glove: the fingers hang down, almost straight
        k = a + (hard.bend(f, n, c1) + t * b * 3.4) * l * 0.54
        long.append((a, k, k + (hard.bend(f, n, c1 + c2) + t * b * 2.6) * l * 0.52, r))
    hard.glove_parts = lambda: (f, n, t, at, long, thumb)
    B = np.stack([-t, n, -f], 0)  # out of the suit's place: the back of the hand looks at us
    W = form.WRI
    turn = lambda o: shape(o, lambda p: (p - W) @ B.T.astype(float))
    c = at(0.08, 0, 0.02)
    P = []
    P.append((clay(hard.glove, c - 0.14, c + 0.14, 0.0042, 2200), "glove cloth", "matt", 1.6))
    P.append((clay(hard.tips, c - 0.14, c + 0.14, 0.0034, 900), "rubber blue", "satin", 0.8))
    P.append((clay(hard.cuff, W - 0.13, W + form.A(0.13, 0.19, 0.19), 0.0050, 1100), "cuff cloth", "matt", 1.2))
    hard.glove_parts = was
    for o, *_ in P:
        turn(o)
    u = (form.WRI - form.ELB) / np.linalg.norm(form.WRI - form.ELB)
    d = B @ u
    e = [math.degrees(k) for k in Vector(d).to_track_quat("Z", "Y").to_euler()]
    prof = lambda r, a, b: [(r - 0.004, a), (r, a + 0.002), (r, b - 0.002), (r - 0.004, b)]
    P.append((move(lathe(prof(0.0475, -0.008, 0.008), 36, smooth=30), d * 0.030, e), "orange", "satin", 0.6))
    P.append((move(lathe([(0.0815, -0.004), (0.0835, 0), (0.0815, 0.004)], 40, smooth=180), -d * 0.098, e), "orange", "matt", 0.5))
    top = -d * 0.100
    P.append((sweep(smoothline([top + V(-0.012, 0.074, 0), top + V(-0.006, 0.070, 0.030), top + V(0, 0.066, 0.040), top + V(0.006, 0.070, 0.030), top + V(0.012, 0.074, 0)], 14), rect(0.010, 0.0022), up=(0, 1, 0), smooth=40), "orange", "matt", 0.4))
    hook = top + V(0, 0.066, 0.038)
    for name, s in (("gloveL", 1), ("gloveR", -1)):
        thing(name)
        for o, *k in P:
            add(copy(o, at=-hook * V(s, 1, 1), size=(s, 1, 1)), *k)
    for o, *_ in P:
        bpy.data.objects.remove(o)


def boots():
    A = form.ANK
    T = lambda o: shape(o, lambda p: hard.foot_local(p.astype(np.float32)).astype(float))
    lo, hi = V(A[0] - 0.13, -0.28, -0.01), V(A[0] + 0.14, 0.17, 0.31)

    def boot(p):
        q = hard.foot_local(p)
        z = q[:, 2]
        d = hard.boot(p)
        hole = form.cone(q, (0, 0.010, 0.11), (-0.006, 0.002, 0.262), 0.066, 0.088)
        return np.maximum(d, -hole).astype(np.float32)

    P = [(T(clay(boot, lo, hi, 0.0056, 2400)), "boot cloth", "matt", 1.6)]
    P.append((T(clay(hard.sole, lo, hi - V(0, 0, 0.22), 0.0050, 1800)), "sole", "matt", 1.0))
    # inside it is dark
    P.append((move(lathe([(0.0885, 0.240), (0.083, 0.232), (0.074, 0.18), (0.060, 0.115), (0, 0.105)], 26, smooth=60), (-0.004, 0.004, 0)), "lining", "matt", 0.6))
    pts = []
    for a in np.linspace(-100, 100, 21):
        r = math.radians(a)
        d, k = V(math.sin(r), 0, math.cos(r)), 0.02
        w = lambda k: V(d[0] * k, -0.128 + 0.050 * abs(d[0]), 0.052 + d[2] * k)
        c, s = math.cos(hard.TURN), math.sin(hard.TURN)
        glob = lambda q: np.array([[A[0] + q[0] * c - q[1] * s, A[1] + q[0] * s + q[1] * c, q[2]]], np.float32)
        while hard.boot(glob(w(k)))[0] < 0.003 and k < 0.2:
            k += 0.0015
        pts.append(w(k))
    P.append((sweep(smoothline(pts, 30), rect(0.027, 0.0034, 0.001, 1), up=(0, 0, 1), smooth=40), "web", "matt", 0.8))
    ring_ = np.stack([np.cos(np.arange(40) / 40 * 2 * PI), np.sin(np.arange(40) / 40 * 2 * PI), 0 * np.arange(40)], 1)

    def edge(k, z):
        out = []
        for d in ring_:
            r = 0.03
            q = lambda r: V(d[0] * r - 0.004, d[1] * r + 0.004, z)
            c, s = math.cos(hard.TURN), math.sin(hard.TURN)
            glob = lambda q: np.array([[A[0] + q[0] * c - q[1] * s, A[1] + q[0] * s + q[1] * c, q[2]]], np.float32)
            while hard.boot(glob(q(r)))[0] < k and r < 0.2:
                r += 0.001
            out.append(q(r))
        return np.array(out)

    P.append((sweep(edge(0.001, 0.212), rect(0.0032, 0.022, 0.001, 1), closed=True, up=(0, 0, 1), smooth=40, turn=None), "web", "matt", 0.7))
    back = edge(0.001, 0.225)[10]  # the loop at the back
    P.append((sweep(smoothline([back + V(-0.010, 0, -0.02), back + V(-0.009, 0.010, 0.024), back + V(0, 0.012, 0.034), back + V(0.009, 0.010, 0.024), back + V(0.010, 0, -0.02)], 14), rect(0.012, 0.0026), up=(0, 1, 0), smooth=40), "web grey", "matt", 0.5))
    for name, s in (("bootL", 1), ("bootR", -1)):
        thing(name)
        for o, *k in P:
            add(copy(o, size=(s, 1, 1)), *k)
    for o, *_ in P:
        bpy.data.objects.remove(o)
    thing("mat")
    cloth("doormat", "#4a5560", "#333b45", 0.5, fold=0.2, rough=0.95)
    m = box(0.62, 0.40, 0.009, 0.003, 1, 0.045, open_=("z-",))
    shape(m, lambda p: p + np.stack([0 * p[:, 0], 0 * p[:, 0], (p[:, 2] > 0.004) * cloud(p, 2, 9) * 0.0016], 1))
    add(m, "doormat", "matt", 0.8)
    for s in (-1, 1):
        add(move(box(0.032, 0.404, 0.0112, 0.002, 1, 0.05, open_=("z-",)), (s * 0.300, 0, 0)), "rubber", "matt", 0.5)


def rail():
    thing("rail")
    add(move(box(0.86, 0.022, 0.095, 0.005, 3, 0.05), (0, 0, 0)), "rail", "satin", 1.0)
    for x in (-0.36, -0.02, 0.32):
        y = -0.011
        add(move(lathe([(0.0165, 0), (0.0165, 0.002), (0.0145, 0.0035), (0.008, 0.0040)], 24, smooth=40), (x, y, 0.052), (90, 0, 0)), "brass", "metal", 0.8)
        add(tube([(x, y, 0.052), (x, y - 0.030, 0.050), (x, y - 0.052, 0.046), (x, y - 0.066, 0.058), (x, y - 0.068, 0.074)], 0.0052, 16, 12), "brass", "metal", 0.8)
        add(move(ball(0.0085, 14, 10), (x, y - 0.068, 0.076)), "brass", "metal", 0.6)
    for x in (-0.40, 0.40):
        add(move(lathe([(0.0055, 0), (0.0052, 0.0012), (0.0028, 0.0022), (0, 0.0024)], 14), (x, -0.011, 0.048), (90, 0, 0)), "brass", "metal", 0.5)


def extinguisher():
    thing("extinguisher")
    r = 0.066
    p = [(0.0575, 0.004), (0.0600, 0), (0.0640, 0), (0.0660, 0.004), (r, 0.020), (r - 0.0006, 0.0215), (r - 0.0006, 0.0235), (r, 0.025), (r, 0.345), *[(0.0225 + (r - 0.0225) * math.cos(a), 0.345 + 0.052 * math.sin(a)) for a in np.linspace(0.25, 1.45, 9)], (0.0225, 0.402), (0.0225, 0.412)]
    add(lathe([(0, 0.010), (0.045, 0.004), *p], 44, smooth=45), "red paint", "gloss", 1.0)

    def label(t):
        q = t.xyz()
        c = t.mix("#efece2", "#b3180f", t.math("COMPARE", q[2], 0.262, 0.0165))
        a = t.math("MULTIPLY", t.math("ARCTAN2", q[0], t.math("MULTIPLY", q[1], -1.0)), r)
        line = lambda z, h, w: t.math("MULTIPLY", t.math("COMPARE", q[2], z, h), t.math("LESS_THAN", t.math("ABSOLUTE", a), w))
        # three flames in squares, and lines that look like small print
        for x in (-0.030, 0.0, 0.030):
            dx = t.math("SUBTRACT", a, x)
            sq = t.math("MULTIPLY", t.math("COMPARE", dx, 0.0, 0.0125), t.math("COMPARE", q[2], 0.222, 0.0125))
            c = t.mix(c, "#22252b", sq)
            h = t.math("SUBTRACT", q[2], 0.213)
            wide = t.math("MULTIPLY", t.math("SINE", t.math("MULTIPLY", t.math("POWER", t.math("MAXIMUM", t.math("DIVIDE", h, 0.0185), 0.0), 0.65), PI)), 0.0066)
            wob = t.math("ADD", dx, t.math("MULTIPLY", t.math("SINE", t.math("MULTIPLY", h, 330.0)), 0.0012))
            fl = t.math("MULTIPLY", t.math("LESS_THAN", t.math("ABSOLUTE", wob), wide), t.math("COMPARE", h, 0.0092, 0.0092))
            c = t.mix(c, "#f0a02c", fl)
        for i in range(9):
            c = t.mix(c, "#8f8d86", line(0.196 - i * 0.0065, 0.0011, 0.042 - 0.012 * ((i * 7) % 3)))
        return t.light(c, t.ramp(t.noise(50, 4), 0.2, 0.8, 0.94, 1.03)), 0.5

    look("label", label, 0.4)
    a = np.linspace(-1.05, 1.05, 25)
    v = [((r + 0.0004) * math.sin(k), -(r + 0.0004) * math.cos(k), z) for z in np.linspace(0.128, 0.282, 5) for k in a]
    f = [(j * 25 + i, j * 25 + i + 1, (j + 1) * 25 + i + 1, (j + 1) * 25 + i) for j in range(4) for i in range(24)]
    add(new(v, f, smooth=180), "label", "satin", 1.6)
    add(move(lathe([(0.0235, 0), (0.0235, 0.012), (0.0205, 0.014), (0.0165, 0.016), (0.0165, 0.034), (0.0145, 0.036), (0, 0.036)], 26, smooth=30), (0, 0, 0.410)), "brass", "metal", 0.8)
    add(move(lathe([(0.0135, 0), (0.0135, 0.010), (0.0122, 0.0115), (0.0112, 0.0115), (0.0110, 0.0105), (0, 0.0105)], 24, smooth=30), (0, -0.015, 0.434), (90, 0, 0)), "steel", "metal", 0.6)
    o = lathe([(0.0108, 0.0108), (0, 0.0108)], 24)
    q = points(o) * V(2.12, 2.12, 1)
    add(move(o, (0, -0.0152, 0.434), (90, 0, 0)), "gauge", "gloss", 1.6, loc=q)
    # two levers and the pin
    for z0, z1, w in ((0.446, 0.438, 0.018), (0.462, 0.482, 0.020)):
        add(sweep(smoothline([(0.020, 0, z0), (-0.010, 0, z0 + 0.004), (-0.060, 0, (z0 + z1) / 2 + 0.004), (-0.112, 0, z1)], 14), rect(w, 0.0040, 0.0012, 1), up=(0, 0, 1), smooth=40), "black", "satin", 0.8)
    add(move(box(0.026, 0.024, 0.026, 0.002, 1), (0.006, 0, 0.442)), "black", "satin", 0.6)
    add(tube([(0.004, -0.018, 0.458), (0.004, 0.018, 0.458)], 0.0016, 2, 8), "steel", "metal", 0.4)
    add(move(ring(0.0105, 0.0013, 22, 6, axis="y"), (0.004, -0.021, 0.449), (0, 0, 25)), "steel", "metal", 0.6)
    # the hose, held by a strap
    line = [(0.016, 0, 0.434), (0.052, 0, 0.436), (0.086, 0.004, 0.395), (0.090, 0.006, 0.31), (0.0805, 0.004, 0.22), (0.0795, 0.002, 0.13)]
    add(tube(line, 0.0088, 34, 12), "rubber", "satin", 0.8)
    add(move(lathe([(0.0088, 0), (0.0115, 0.002), (0.0115, 0.012), (0.0095, 0.016), (0.0135, 0.070), (0.0145, 0.074), (0.0125, 0.074), (0.0085, 0.050), (0, 0.050)], 20, smooth=30), (0.0795, 0.002, 0.134), (180, 0, 0)), "black", "satin", 0.8)
    add(move(lathe([(r + 0.0002, 0), (r + 0.0014, 0.001), (r + 0.0014, 0.015), (r + 0.0002, 0.016)], 44, smooth=30), (0, 0, 0.150)), "rubber", "satin", 0.5)
    add(move(ring(0.0105, 0.0016, 18, 6), (0.0795, 0.002, 0.158)), "rubber", "satin", 0.4)


# ---- kitchen
def grains(name, f, a, b, gap, deep=0.4, slit=None):
    def fn(t):
        q = t.xyz()
        v = t.scale(f)
        d = t.cells(f, v=v)
        c = t.mix(a, b, t.xyz(t.cells(f, v=v, out="Color"))[0])
        c = t.mix(c, gap, t.ramp(d, 0.42, 0.66))
        if slit:
            n = t.noise([k * 0.5 for k in f], 2, v=None)
            c = t.mix(c, slit, t.math("MULTIPLY", t.math("LESS_THAN", d, 0.20), t.ramp(n, 0.44, 0.52)))
        return c, t.ramp(d, 0.62, 0.05, 0.5 - deep, 0.5 + deep)

    return look(name, fn, 0.6)


def jars():
    grains("coffee", (150, 150, 200), "#3a2012", "#6b4023", "#120a06", slit="#1c0f08")
    grains("peas", (170, 170, 170), "#7f9a3e", "#b4c56a", "#39471a")
    grains("oats", (150, 150, 330), "#d9bd8a", "#f1dfba", "#8a6b40")
    grains("lentils", (230, 230, 330), "#b8492a", "#e07a48", "#5c1f10")
    look("lid", wood("#c89a62", "#94653a", "x", 0.8), 0.55)
    plain("seal", "#e8e4d8", 0.03, rough=0.5)
    size = dict(coffee=(0.0068, 0.0046, 0.0040), peas=(0.0040, 0.0040, 0.0040), oats=(0.0052, 0.0034, 0.0014), lentils=(0.0032, 0.0032, 0.0014))
    for i, (k, h, full) in enumerate((("coffee", 0.13, 0.80), ("peas", 0.11, 0.74), ("oats", 0.15, 0.70), ("lentils", 0.10, 0.78))):
        thing(f"jar{i}")
        r = 0.042
        g = [(0.0395, 0), (r, 0.003), (r, h * 0.84), (r * 0.96, h * 0.91), (r * 0.84, h * 0.955), (r * 0.84, h), (r * 0.80, h)]
        add(lathe(g, 32, smooth=50), "@glass")
        top = 0.0055 + (h - 0.006) * full
        q = 0.0392
        mound = [(0.0375, 0.0052), (q, 0.0075), (q, top - 0.004), (q - 0.0025, top)] + [(q * x, top + 0.0042 * (1 - x * x)) for x in (0.7, 0.45, 0.2, 0)]
        o = lathe([(0, 0.0050), *mound], 40, smooth=180)
        shape(o, lambda p: p + np.stack([0 * p[:, 0], 0 * p[:, 0], (p[:, 2] > top - 0.001) * cloud(p, i, 70) * 0.0022], 1))
        add(o, k, "matt", 1.6)
        rr = rng(50 + i)
        for j in range(26):  # some lie on top, one by one
            a, d = j * 2.4, math.sqrt((j + 0.5) / 26) * q * 0.86
            s = V(*size[k])
            z = top + 0.0042 * (1 - (d / q) ** 2) + s[2] * 0.45
            add(move(ball(1, 7, 5), (math.cos(a) * d, math.sin(a) * d, z), ((rr.random() - 0.5) * 50, (rr.random() - 0.5) * 50, rr.random() * 360), s), k, "satin", 0.5)
        add(move(lathe([(r * 0.86, 0), (r * 0.885, 0.0012), (r * 0.885, 0.0028), (r * 0.86, 0.004)], 32, smooth=180), (0, 0, h - 0.0005)), "seal", "satin", 0.3)
        add(move(lathe([(r * 0.88, 0), (r * 0.905, 0.001), (r * 0.905, 0.0125), (r * 0.885, 0.0145), (0, 0.0148)], 36, smooth=30), (0, 0, h + 0.003)), "lid", "satin", 1.0)
        add(move(lathe([(0.0052, 0), (0.0045, 0.004), (0.0060, 0.0085), (0.0072, 0.0125), (0.0055, 0.0160), (0, 0.0168)], 18), (0, 0, h + 0.0172)), "lid", "satin", 0.8)
    thing("bowls")

    def glaze(name, a, b):
        def fn(t):
            z = t.math("ADD", t.xyz()[2], t.math("MULTIPLY", t.math("SUBTRACT", t.noise(40, 3), 0.5), 0.014))
            c = t.mix("#b98a62", t.mix(b, a, t.ramp(z, 0.008, 0.030)), t.ramp(z, 0.0035, 0.0055))
            dot = t.math("MULTIPLY", t.math("GREATER_THAN", t.xyz(t.cells(380, out="Color"))[1], 0.70), t.ramp(t.cells(380), 0.24, 0.16))
            return t.mix(t.light(c, t.ramp(t.noise((6, 6, 200), 3), 0.2, 0.8, 0.92, 1.07)), "#4a3a2c", t.math("MULTIPLY", dot, 0.7)), t.ramp(t.noise((6, 6, 200), 2), 0.2, 0.8, 0.45, 0.55)

        look(name, fn, 0.2)

    glaze("bowl0", "#4f7487", "#2f4c5e")
    glaze("bowl1", "#e8e0d0", "#d3c3a8")
    glaze("bowl2", "#7f9a86", "#5a7462")
    for i in range(3):
        k = (1.04, 1.0, 0.95)[i]
        p = [(0.0205, 0), (0.0235, 0), (0.0240, 0.0045), (0.0330, 0.0080), (0.0440, 0.0170), (0.0505, 0.0290), (0.0540, 0.0420), (0.0537, 0.0432), (0.0526, 0.0430), (0.0488, 0.0300), (0.0420, 0.0190), (0.0300, 0.0110), (0.0150, 0.0085), (0, 0.0080)]
        o = lathe([(a * k, z) for a, z in p], 44, smooth=60)
        q = points(o)
        add(move(o, ((-0.0015, 0.001, 0)[i], 0, i * 0.0165), (0, (0, 1.2, -0.8)[i], 0)), f"bowl{i}", "gloss", 1.0, loc=q)


def pencils():
    thing("pencils")

    def cup(t):
        z = t.math("ADD", t.xyz()[2], t.math("MULTIPLY", t.math("SUBTRACT", t.noise(40, 3), 0.5), 0.02))
        c = t.mix("#b98a62", "#2f4f68", t.ramp(z, 0.020, 0.026))
        return t.light(c, t.ramp(t.noise((8, 8, 160), 3), 0.2, 0.8, 0.88, 1.10)), t.ramp(t.noise((8, 8, 160), 2), 0.2, 0.8, 0.42, 0.58)

    look("cup", cup, 0.3)
    r, h = 0.041, 0.100
    add(lathe([(r * 0.90, 0), (r * 0.94, 0.0015), (r, 0.006), (r, h - 0.002), (r * 0.985, h), (r * 0.93, h), (r * 0.915, h - 0.003), (r * 0.90, 0.010), (0, 0.008)], 38, smooth=50), "cup", "satin", 1.2)
    plain("graphite", "#2a2b2e", 0.1, rough=0.4)
    look("cut wood", wood("#e0bd8c", "#c39a66", "z", 1.4), 0.7)
    for i, (a, tilt, L, c) in enumerate(((0.4, 13, 0.165, "#e0a02e"), (1.7, 15, 0.150, "#b8402a"), (2.9, 12, 0.172, "#2f6f8a"), (4.0, 14, 0.140, "#e0a02e"), (5.2, 11, 0.160, "#3f6b4a"))):
        lk = plain(f"pencil{i}", c, 0.05, rough=0.3)
        P = []
        R = 0.0038
        # six sides, sharpened: paint, wood, lead
        n = 24
        v, f = [], []
        hexa = lambda a: math.cos(PI / 6) / math.cos((a % (PI / 3)) - PI / 6)
        rows = [(0, 1), (L * 0.5, 1), (L - 0.020, 1)]
        for z, k in rows:
            v += [(math.cos(j / n * 2 * PI) * R * hexa(j / n * 2 * PI), math.sin(j / n * 2 * PI) * R * hexa(j / n * 2 * PI), z - (0.0022 * (1 - hexa(j / n * 2 * PI)) / 0.14 if z > L - 0.021 else 0)) for j in range(n)]
        f = [(q * n + j, q * n + (j + 1) % n, (q + 1) * n + (j + 1) % n, (q + 1) * n + j) for q in range(2) for j in range(n)]
        P.append((new(v, f, smooth=25), lk, "satin", 0.6))
        P.append((lathe([(R * 0.96, L - 0.0215), (0.0012, L - 0.004)], 16), "cut wood", "matt", 0.8))
        P.append((lathe([(0.0012, L - 0.004), (0.0002, L), (0, L)], 10), "graphite", "satin", 0.4))
        for o, *k in P:
            q = points(o)
            move(o, rot=(0, tilt, 0))
            add(move(o, (math.cos(a) * -0.012, math.sin(a) * -0.012, 0.012), (0, 0, math.degrees(a))), *k, loc=q)


def build():
    surfaces()
    rail()
    backpack()
    gloves()
    boots()
    extinguisher()
    jars()
    pencils()


if __name__ == "__main__":
    start()
    build()
    look("@glass", lambda t: ("#ffffff", 0.5), 0.05)
    material("@glass").node_tree.nodes["Principled BSDF"].inputs["Transmission Weight"].default_value = 1
    material("@glass").node_tree.nodes["Principled BSDF"].inputs["IOR"].default_value = 1.02
    off = lambda k, x, y=0, z=0: [setattr(o, "location", (x, y, z)) for o in THINGS[k]]
    off("rail", 0, 0.25, 1.0)
    off("backpack", -0.02, 0.15, 0.72)
    off("gloveL", 0.32, 0.18, 1.045)
    off("gloveR", -0.36, 0.18, 1.045)
    off("bootL", 1.13, 0, 0.009)
    off("bootR", 0.87, 0, 0.009)
    off("mat", 1.0, 0, 0)
    off("extinguisher", 1.5, 0, 0)
    for i in range(4):
        off(f"jar{i}", 2.0 + i * 0.11)
    off("bowls", 2.50)
    off("pencils", 2.70)
    shoot("gear1", (0, -1.1, 0.95), (0, 0.2, 0.86), 45, floor=0)
    shoot("gear2", (1.1, -1.0, 0.75), (1.18, 0, 0.17), 48)
    shoot("gear3", (0.42, -0.35, 1.0), (0.32, 0.18, 0.93), 45)
    shoot("gear4", (2.32, -0.75, 0.30), (2.34, 0, 0.07), 45)
    for k in THINGS:
        print(k, sum(len(o.data.vertices) for o in THINGS[k]))
    sheet(["gear1", "gear2", "gear3", "gear4"], "gear", 2)
