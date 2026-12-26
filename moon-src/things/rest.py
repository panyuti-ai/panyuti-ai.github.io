"""Where you rest: the hanging chair with its cushions and the knitted throw, the lantern on the desk, the rug, and pillows, quilt, book and
lamp of the bed.

Cushions are really filled: two flat pieces of cloth, sewn together at the rim, get air inside until they are as thick as they should be."""
import bpy  # noqa: before everything else
from desk import brushed
from gear import cloth
from kit import *

V = lambda *a: np.array(a, float)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))


def surfaces():
    cloth("linen blue", "#3f769d", "#336489", 0.6, fold=0.10)
    cloth("linen gold", "#e0a040", "#c98a30", 0.6, fold=0.10)
    cloth("linen cream", "#ece4d3", "#dcd2bf", 0.6, fold=0.10)
    cloth("bed white", "#f3eee4", "#e6dfd2", 0.9, fold=0.12)
    plain("cord", "#c9bda4", 0.12, f=300, bumps=0.2, bf=1500, rough=0.9)
    plain("cord gold", "#b57a25", 0.12, f=300, bumps=0.2, bf=1500, rough=0.9)
    plain("cord blue", "#28506f", 0.12, f=300, bumps=0.2, bf=1500, rough=0.9)
    plain("cane", "#b98249", 0.16, f=60, bumps=0.10, bf=900, rough=0.55, second="#8d5a2c", sf=26)
    plain("cane dark", "#8a5529", 0.16, f=60, bumps=0.12, bf=900, rough=0.5, second="#65391a", sf=30)
    plain("yarn", "#cf5a34", 0.14, f=160, bumps=0.32, bf=1500, rough=0.95, second="#a93f20", sf=70)
    plain("rope", "#cdb78d", 0.14, f=200, bumps=0.3, bf=1200, rough=0.9)
    brushed("lamp iron", "#5b5f66", "#34373c", 0.42)
    brushed("lamp brass", "#cf9a48", "#99681f", 0.30)
    look("wax", wax, 0.5)
    plain("wick", "#2a211b", 0.1, rough=0.9)
    look("shade cloth", shade, 0.9)
    plain("lamp white", "#e6e4de", 0.05, bumps=0.03, bf=1600, rough=0.35)
    plain("book red", "#c24e2b", 0.08, f=60, bumps=0.10, bf=1500, rough=0.6)
    plain("paper", "#efe6d2", 0.05, f=900, rough=0.9)
    look("rug", rug, 0.95)
    look("quilt", quilt, 0.9)


def wax(t):
    """the flame shines into the candle: light at the top, honey further down"""
    z = t.xyz()[2]
    c = t.mix("#b9803c", "#fff0cc", t.ramp(z, 0.020, 0.105))
    return t.light(c, t.ramp(t.noise(60, 4), 0.2, 0.8, 0.93, 1.05)), t.ramp(t.noise(300, 2), 0.2, 0.8, 0.45, 0.55)


def shade(t):
    """the bulb is behind the lower half"""
    q = t.xyz()
    c = t.mix("#d9b07a", "#fff3d8", t.ramp(t.math("ABSOLUTE", t.math("SUBTRACT", q[2], 0.146)), 0.062, 0.0))
    w = t.math("SINE", t.math("MULTIPLY", q[2], 5200))
    return t.light(c, t.math("ADD", t.ramp(t.noise(700, 3), 0.2, 0.8, 0.94, 1.05), t.math("MULTIPLY", w, 0.02))), 0.5


# ---- cushions
def pillow(W, H, D, look_, cord=None, seed=1, n=22, sag=0.0, dent=0.0, fine=0.8, pose=None):
    """lies in x and z, thick in y. pose: takes all points to where it lies"""
    nu, nv = n, max(8, int(n * H / W))
    gx, gz = np.meshgrid(np.linspace(-1, 1, nu + 1), np.linspace(-1, 1, nv + 1), indexing="ij")
    # corners stand out, sides are pulled in: that is what air does to two sewn pieces
    px = gx * (W / 2) * (1 - 0.075 * (1 - gz**2))
    pz = gz * (H / 2) * (1 - 0.075 * (1 - gx**2))
    fill = np.clip((1 - np.abs(gx) ** 2.6) * (1 - np.abs(gz) ** 2.6), 0, 1) ** 0.46
    flat = np.stack([gx.ravel(), gz.ravel(), 0 * gx.ravel()], 1)
    out = []
    for s in (-1, 1):
        soft = cloud(flat, seed + s, 1.5).reshape(gx.shape)
        # short folds that start at the seam and die out towards the middle
        rim = np.exp(-(((1 - np.maximum(np.abs(gx), np.abs(gz))) / 0.20) ** 2)) * np.minimum(1, (1 - np.maximum(np.abs(gx), np.abs(gz))) / 0.05)
        along = np.where(np.abs(gx) > np.abs(gz), gz * H, gx * W)
        fold = np.sin(along * 95 + seed * 2 + 2.6 * np.sin(along * 21 + seed))
        y = s * D / 2 * fill * (1 + 0.16 * soft) + s * 0.0050 * rim * fold * (0.55 + 0.45 * soft)
        if dent and s < 0:  # somebody sat here
            y += dent * np.exp(-((gx / 0.5) ** 2) - ((gz / 0.45) ** 2))
        out.append(np.stack([px, y, pz - sag * fill * (1 - gz) * 0.5], -1))
    v = np.vstack([out[0].reshape(-1, 3), out[1].reshape(-1, 3)])
    m = (nu + 1) * (nv + 1)
    f, uv = [], []
    for s in (0, 1):
        for i in range(nu):
            for j in range(nv):
                q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
                f.append([s * m + a * (nv + 1) + b for a, b in (q if s == 0 else q[::-1])])
                uv += [((a / nu - 0.5) * W * 1.12 + s * (W * 1.3), (b / nv - 0.5) * H * 1.12) for a, b in (q if s == 0 else q[::-1])]
    o = new(v, f, uv, 180)
    loc = points(o)
    rimline = np.vstack([out[0][:, 0], out[0][-1, 1:], out[0][::-1, -1][1:], out[0][0, ::-1][1:-1]])
    if pose:
        shape(o, pose)
    add(o, look_, "matt", fine, loc=loc)
    if cord:
        c = pose(rimline) if pose else rimline
        add(sweep(smoothline(c, 84, closed=True)[:-1], circle(0.0042, 6), closed=True, smooth=180), cord, "matt", 0.35)


def posed(at, rx=0, ry=0, rz=0, bend=None):
    """the angles are the ones of the page: x to the side, y up, z to the front"""
    M = np.array(Matrix.Rotation(rz, 3, "Y") if False else Matrix.Identity(3))
    cx, sx, cy, sy, cz, sz = math.cos(rx), math.sin(rx), math.cos(ry), math.sin(ry), math.cos(rz), math.sin(rz)
    X = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Y = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Z = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    M = X @ Y @ Z

    def go(p):
        q = np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1) @ M.T + V(*at)
        if bend:
            q = bend(q)
        return np.stack([q[:, 0], -q[:, 2], q[:, 1]], 1)

    return go


# ---- the chair. it hangs, its middle is 0, 0, 0, and you look into it from the front
def shell(u, v):
    """u: from one side of the opening around the back to the other. v: from the top to the bottom"""
    o = 0.34 + 0.86 * np.sin(v * PI) ** 0.8
    t = o + (2 * PI - 2 * o) * u
    h = v * PI
    return np.stack([np.sin(t) * np.sin(h) * 0.58, -np.cos(t) * np.sin(h) * 0.52, 0.1 + np.cos(h) * 0.8], -1)


def out_of(u, v, e=1e-3):
    a = shell(np.clip(u + e, 0, 1), v) - shell(np.clip(u - e, 0, 1), v)
    b = shell(u, np.clip(v + e, 0.004, 0.996)) - shell(u, np.clip(v - e, 0.004, 0.996))
    n = np.cross(b, a)
    n /= np.linalg.norm(n, axis=-1)[..., None] + 1e-12
    p = shell(u, v) - V(0, 0, 0.1)
    return n * np.sign((n * p).sum(-1))[..., None]


def chair():
    thing("chair")
    # canes that stand: bent from the top ring to the bottom ring
    N = 26
    vs = np.linspace(0.045, 0.955, 34)
    for i in range(N + 1):
        u = np.full(len(vs), 0.004 + 0.992 * i / N)
        add(sweep(shell(u, vs), circle(0.0046, 5), smooth=180), "cane dark", "satin", 0.35)
    # strands that lie: over one cane, under the next one, and the next row the other way around. always in pairs
    rows = 58
    for r in range(rows):
        v = 0.055 + 0.895 * r / (rows - 1)
        if 0.40 < v < 0.445:  # an open band, as weavers make it
            continue
        n = N * 2 + 1  # one point on every cane, one between
        u = np.linspace(0.004, 0.996, n)
        k = np.cos(u * N * PI + (r % 2) * PI)
        w = np.full(n, v)
        p = shell(u, w) + out_of(u, w) * (0.0062 * k)[:, None]
        p[:, 2] += 0.0012 * np.sin(u * 37 + r * 1.7)
        add(sweep(p, circle(0.0044, 4, 0.0062), smooth=180, up=(0, 0, 1)), "cane", "satin", 0.24)
    # crosses in the open band
    for i in range(N):
        for a, b in ((0, 1), (1, 0)):
            u = np.linspace(0.004 + 0.992 * (i + a) / N, 0.004 + 0.992 * (i + b) / N, 5)
            v = np.linspace(0.397, 0.447, 5)
            add(sweep(shell(u, v) + out_of(u, v) * 0.003 * (1 if a else -1), circle(0.0034, 4), smooth=180), "cane", "satin", 0.25)
    # the rim: three thick canes, wrapped with a flat strand
    s = np.linspace(0.03, 0.97, 60)
    rim = np.vstack([shell(0 * s, s), shell(0 * s + 1, s[::-1])])
    line = smoothline(rim, 190, closed=True)[:-1]
    add(sweep(line, circle(0.0165, 10), closed=True, smooth=180), "cane dark", "satin", 0.7)
    n = len(line)
    _, S, U = frames(np.vstack([line, line[:1]]))
    turns, m = 104, 104 * 7
    q = np.linspace(0, n, m, endpoint=False)
    i = q.astype(int)
    t = (q - i)[:, None]
    L2 = np.vstack([line, line[:1]])
    c, sd, up = (A[i] * (1 - t) + A[i + 1] * t for A in (L2, S, U))
    a = np.linspace(0, turns * 2 * PI, m, endpoint=False)[:, None]
    add(sweep(c + (sd * np.cos(a) + up * np.sin(a)) * 0.0182, circle(0.0058, 4, 0.0022), closed=False, smooth=180, ends=False), "cane", "satin", 0.22)
    # top and bottom ring close the weave
    for v, r in ((0.05, 0.010), (0.95, 0.010)):
        u = np.linspace(0, 1, 60)
        add(sweep(shell(u, 0 * u + v), circle(r, 8), smooth=180), "cane dark", "satin", 0.5)
    # the ring it hangs on, and the rope
    add(move(ring(0.036, 0.0062, 36, 10), (0, 0, 0.935), (90, 0, 0)), "lamp brass", "metal", 0.6)
    for d in (-1, 1):
        z = np.linspace(0, 1, 9)
        add(sweep(np.stack([d * 0.055 * (1 - z) ** 1.5 + d * 0.004, 0 * z - 0.01, 0.885 + 0.030 * z], 1), circle(0.0085, 8), smooth=180), "rope", "matt", 0.5)
    z = np.linspace(0.965, 2.235, 96)
    for d in range(3):  # three strands, twisted
        w = z * 40 + d * 2 * PI / 3
        add(sweep(np.stack([np.cos(w) * 0.0068, np.sin(w) * 0.0068, z], 1), circle(0.0068, 5), smooth=180), "rope", "matt", 0.3)
    for d in range(7):
        add(move(ring(0.0155, 0.0036, 18, 6), (0, 0, 0.975 + d * 0.0066)), "rope", "matt", 0.3)
    # cushions. the seat fills the round bottom, and somebody sat on it
    def seat(q):
        r = np.hypot(q[:, 0] / 0.50, (q[:, 2] - 0.02) / 0.43)
        k = np.minimum(1, 1 / np.maximum(r, 1e-6)) if False else 1 - 0.22 * sm(0.75, 1.25, r)
        q = q.copy()
        q[:, 0] *= k
        q[:, 2] = 0.02 + (q[:, 2] - 0.02) * k
        q[:, 1] += 0.055 * np.clip(r, 0, 1.2) ** 2
        return q

    pillow(0.86, 0.72, 0.19, "linen blue", "cord blue", 3, 30, dent=0.0, fine=0.75, pose=posed((0, -0.455, 0.02), PI / 2, 0, 0, seat))
    pillow(0.62, 0.52, 0.19, "linen gold", "cord gold", 5, 26, sag=0.02, fine=0.8, pose=posed((0.03, -0.085, -0.255), -0.27, 0, 0.03))
    pillow(0.37, 0.35, 0.145, "linen cream", "cord", 8, 22, sag=0.012, fine=1.0, pose=posed((-0.215, -0.195, -0.055), -0.42, 0.62, 0.24))
    throw()


def throw():
    """knitted: every stitch is a small V. it lies over the seat, falls over the rim, and ends in fringes"""
    W, Lg = 0.27, 0.98
    nu, nv = 30, 90
    u, v = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1), indexing="ij")

    def at(u, v):
        s = v * Lg
        # the way down: up the cushion at the back, along the seat, round the front rim, straight down
        way = smoothline([(-0.235, -0.205), (-0.10, -0.330), (0.08, -0.345), (0.24, -0.312), (0.365, -0.318), (0.432, -0.385), (0.437, -0.50), (0.428, -0.62), (0.424, -0.74)], 200)
        l = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(way, axis=0).T))])
        z, y = np.interp(s, l, way[:, 0]), np.interp(s, l, way[:, 1])
        hang = sm(0.52, 0.72, s)
        narrow = 1 - 0.30 * hang - 0.10 * sm(0, 0.25, 0.25 - s)
        x = 0.205 + (u - 0.5) * W * narrow + 0.012 * np.sin(s * 6)
        wave = np.sin(u * 2 * PI * 2.4 + 0.8 + s * 2.2)
        y = y + (1 - hang) * (0.009 * wave + 0.006 * np.sin(u * 13 + s * 19))
        z = z + hang * (0.026 * wave + 0.008 * np.sin(u * 23 + 2))
        # the cushion is round: the sides lie lower
        y = y - (1 - hang) * 0.05 * np.clip((x - 0.20) / 0.2, 0, 1) ** 2
        return np.stack([x, -z, y], -1)

    P = at(u, v)
    e = 1e-3
    N = np.cross(at(u + e, v) - at(u - e, v), at(u, v + e) - at(u, v - e))
    N /= np.linalg.norm(N, axis=-1)[..., None]
    if N[..., 2].mean() < 0:
        N = -N
    v3, f, uv = [], [], []
    m = (nu + 1) * (nv + 1)
    for s in (0, 1):
        v3.append((P + N * (0.0042 if s == 0 else -0.0042)).reshape(-1, 3))
        for i in range(nu):
            for j in range(nv):
                q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
                q = q if s == 0 else q[::-1]
                f.append([s * m + a * (nv + 1) + b for a, b in q])
                uv += [(a / nu * W + s * 0.4, b / nv * Lg) for a, b in q]
    edge = [(i, 0) for i in range(nu)] + [(nu, j) for j in range(nv)] + [(i, nv) for i in range(nu, 0, -1)] + [(0, j) for j in range(nv, 0, -1)]
    for k, (a, b) in enumerate(edge):
        c, d = edge[(k + 1) % len(edge)]
        q = [a * (nv + 1) + b, c * (nv + 1) + d]
        f.append([q[1], q[0], m + q[0], m + q[1]])
        uv += [(1 + (k + 1) * 0.01, 0), (1 + k * 0.01, 0), (1 + k * 0.01, 0.008), (1 + (k + 1) * 0.01, 0.008)]
    o = new(np.vstack(v3), f, uv, 180)
    fix(o)
    flat = np.stack([(u * W).ravel(), (v * Lg).ravel(), 0 * u.ravel()], 1)
    add(o, "knitted", "matt", 1.5, loc=np.vstack([flat, flat]))
    for i in range(17):
        a = at(np.array(0.03 + 0.94 * i / 16), np.array(1.0))
        w = 0.004 * math.sin(i * 2.3)
        add(tube([a, a + V(w, 0.002, -0.020), a + V(w * 1.8, -0.003 * math.cos(i), -0.055), a + V(w * 2.6, 0.004 * math.sin(i * 1.7), -0.082)], 0.0040, 7, 5, scale=[0.8, 1.35, 0.9, 1.0, 1.05, 1.1, 1.2], smooth=180), "yarn", "matt", 0.35)


def knitted(t):
    """rows of small V: 9 mm wide, 7 mm high. every sixth column is a plait"""
    q = t.xyz()
    X, Y = q[0], q[1]
    k = t.math("PINGPONG", X, 0.0045)
    y = t.math("ADD", Y, t.math("MULTIPLY", k, -1.25))
    row = t.math("SINE", t.math("MULTIPLY", y, 2 * PI / 0.0070))
    col = t.ramp(k, 0.0, 0.0011, 0.0, 1.0)
    col2 = t.ramp(k, 0.0045, 0.0036, 0.0, 1.0)
    h = t.math("MULTIPLY", t.math("MULTIPLY", t.ramp(row, -0.9, 0.7), col), col2)
    n = t.noise(26, 5)
    fuzz = t.noise(1500, 3)
    c = t.mix("#8f2f16", "#d9623a", t.ramp(h, 0.0, 0.75, 0.12, 1.0))
    c = t.light(c, t.math("ADD", t.ramp(n, 0.25, 0.75, 0.80, 1.05), t.math("MULTIPLY", fuzz, 0.14)))
    band = t.ramp(t.math("SINE", t.math("MULTIPLY", Y, 2 * PI / 0.20)), 0.86, 0.90)
    c = t.mix(c, t.light("#efdcc0", t.ramp(h, 0.0, 0.8, 0.55, 1.0)), band)
    return c, t.math("ADD", 0.05, t.math("MULTIPLY", h, 0.90))


# ---- the lantern on the desk
def lantern():
    thing("lantern")
    I, B = "lamp iron", "lamp brass"
    add(lathe([(0, 0), (0.080, 0), (0.0835, 0.0015), (0.0845, 0.0050), (0.0835, 0.0085), (0.0790, 0.0105), (0.0770, 0.0125), (0.0765, 0.0170), (0.0745, 0.0195), (0.0700, 0.0205), (0.0660, 0.0205), (0.0650, 0.0190), (0.0400, 0.0185), (0.0385, 0.0205), (0.0370, 0.0205), (0.0365, 0.0180), (0, 0.0180)], 56), I, "metal", 0.8)
    add(move(ring(0.0775, 0.0014, 56, 6), (0, 0, 0.0112)), B, "metal", 0.4)
    for i in range(3):
        a = i * 2 * PI / 3 + 0.5
        add(move(ball(0.007, 10, 6), (math.sin(a) * 0.070, math.cos(a) * 0.070, 0.0015)), I, "metal", 0.2)
    # the glass, a little wider in the middle, in a brass ring
    g = [(0.0555 + 0.0045 * math.sin(PI * k / 10), 0.021 + 0.146 * k / 10) for k in range(11)]
    add(lathe(g, 40, smooth=180), "@glass", "glass")
    for z in (0.0215, 0.1660):
        add(move(ring(0.0572, 0.0022, 48, 8), (0, 0, z)), B, "metal", 0.4)
    # four thin posts, and between them two rings of wire that keep hands away from the glass
    for i in range(4):
        a = i * PI / 2 + PI / 4
        x, y = math.sin(a), math.cos(a)
        add(tube([(x * 0.0685, y * 0.0685, 0.018), (x * 0.0700, y * 0.0700, 0.09), (x * 0.0685, y * 0.0685, 0.172)], 0.0024, 9, 8), I, "metal", 0.4)
        for z in (0.0205, 0.1700):
            add(move(ball(0.0042, 10, 6, 0.8), (x * 0.0685, y * 0.0685, z)), B, "metal", 0.2)
    for z in (0.066, 0.122):
        add(move(ring(0.0706, 0.0012, 56, 6), (0, 0, z)), I, "metal", 0.3)
    # the roof: a brim, a dome with a step, air holes, a small chimney
    add(lathe([(0.0550, 0.1690), (0.0780, 0.1690), (0.0812, 0.1700), (0.0818, 0.1718), (0.0805, 0.1735), (0.0740, 0.1765), (0.0690, 0.1800), (0.0600, 0.1880), (0.0520, 0.1935), (0.0470, 0.1955), (0.0445, 0.1960), (0.0440, 0.1975), (0.0440, 0.2085), (0.0450, 0.2100), (0.0480, 0.2105), (0.0485, 0.2120), (0.0460, 0.2140), (0.0330, 0.2200), (0.0180, 0.2235), (0, 0.2245)], 56), I, "metal", 1.0)
    for i in range(14):
        a = i * 2 * PI / 14
        add(move(lathe([(0.0030, 0), (0, 0.0001)], 8), (math.sin(a) * 0.0442, -math.cos(a) * 0.0442, 0.2030), (90, 0, math.degrees(a))), "wick", "matt", 0.2)
    add(lathe([(0, 0.2235), (0.0062, 0.2240), (0.0062, 0.2262), (0.0040, 0.2280), (0.0050, 0.2302), (0.0030, 0.2325), (0, 0.2330)], 16), B, "metal", 0.3)
    # the handle: bent wire with a wooden grip, held by two ears
    p = [(-0.0465, 0, 0.196), (-0.0560, 0, 0.206), (-0.0590, 0, 0.226), (-0.0500, 0, 0.258), (-0.0280, 0, 0.281), (0, 0, 0.287), (0.0280, 0, 0.281), (0.0500, 0, 0.258), (0.0590, 0, 0.226), (0.0560, 0, 0.206), (0.0465, 0, 0.196)]
    add(tube(p, 0.0020, 48, 8), B, "metal", 0.4)
    add(tube(p[4:7], 0.0052, 14, 12, scale=[0.62, 0.9, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0.9, 0.62]), "cane dark", "satin", 0.6)
    for s in (-1, 1):
        add(move(ring(0.0050, 0.0016, 14, 6), (s * 0.0480, 0, 0.196), (90, 0, 0)), B, "metal", 0.2)
    # the candle: melted at the rim, some wax ran down
    n, a = 40, np.arange(40) / 40 * 2 * PI
    prof = [(0.0300, 0.018), (0.0302, 0.030), (0.0300, 0.060), (0.0299, 0.085), (0.0298, 0.0985), (0.0288, 0.1035), (0.0268, 0.1040), (0.0240, 0.1000), (0.0170, 0.0965), (0.0080, 0.0955), (0, 0.0955)]
    o = lathe(prof, n, smooth=180)

    def melt(p):
        r, w = np.hypot(p[:, 0], p[:, 1]), np.arctan2(p[:, 0], p[:, 1])
        k = sm(0.022, 0.029, r) * sm(0.05, 0.10, p[:, 2])
        d = p.copy()
        d[:, 2] += k * (0.0035 * np.sin(w * 2 + 1) + 0.0018 * np.sin(w * 5))
        return d

    shape(o, melt)
    add(o, "wax", "wax", 0.9)
    for w, l in ((0.5, 0.040), (2.2, 0.022), (3.7, 0.052), (5.2, 0.030)):
        x, y = math.sin(w), math.cos(w)
        add(tube([(x * 0.0285, y * 0.0285, 0.1030), (x * 0.0305, y * 0.0305, 0.096), (x * 0.0304, y * 0.0304, 0.103 - l * 0.6), (x * 0.0302, y * 0.0302, 0.103 - l)], 0.0026, 9, 8, scale=[0.5, 0.9, 1, 0.9, 0.9, 0.95, 1.1, 1.3, 0.6], smooth=180), "wax", "wax", 0.4)
    add(tube([(0, 0, 0.095), (0.0004, 0, 0.101), (0.0016, 0.0004, 0.1065)], 0.0009, 5, 6), "wick", "matt", 0.2)


# ---- the rug
R = 1.22


def rug(t):
    """wool, woven in rings. the picture is the solar system"""
    q = t.xyz()
    X, Y = q[0], q[1]
    r0 = t.math("SQRT", t.math("ADD", t.math("MULTIPLY", X, X), t.math("MULTIPLY", Y, Y)))
    n = t.math("SUBTRACT", t.noise(55, 3), 0.5)
    r = t.math("ADD", r0, t.math("MULTIPLY", n, 0.010))  # hands wove it: no line is quite even
    a = t.math("ARCTAN2", X, Y)
    big, fine = t.noise(5, 4), t.noise(900, 3)
    navy = t.mix("#1f3b5b", "#26476a", t.ramp(big, 0.3, 0.7))
    c = navy
    sand, coral = t.mix("#cdbb98", "#efe1c6", t.ramp(t.noise(40, 4), 0.3, 0.7)), t.mix("#a8401f", "#d8643c", t.ramp(t.noise(40, 4), 0.25, 0.7))

    def ringat(d, w):
        return t.ramp(t.math("ABSOLUTE", t.math("SUBTRACT", r, d)), w + 0.0015, w - 0.0015)

    for d, k in ((0.977, 78), (0.786, 62), (0.596, 46), (0.393, 32)):
        dash = t.ramp(t.math("SINE", t.math("MULTIPLY", a, k)), -0.22, -0.05)
        c = t.mix(c, sand, t.math("MULTIPLY", ringat(d, 0.0075), dash))

    def dot(d, w, s, col, wob=0.010):
        dx, dy = t.math("SUBTRACT", X, math.sin(w) * d), t.math("SUBTRACT", Y, math.cos(w) * d)
        l = t.math("ADD", t.math("SQRT", t.math("ADD", t.math("MULTIPLY", dx, dx), t.math("MULTIPLY", dy, dy))), t.math("MULTIPLY", n, wob))
        return col, t.ramp(l, s + 0.0018, s - 0.0018), l

    W = lambda x: PI - x  # the page counts from the other side
    for args in ((0, 0, 0.176, "#d98f2c"), (0, 0, 0.128, "#edb653"), (0, 0, 0.070, "#f6d58d"), (0.393, W(0.8), 0.048, "#cf5a34"), (0.596, W(3.6), 0.071, "#6fa6c6"),
                 (0.596, W(3.78), 0.021, "#efe2c8"), (0.786, W(5.2), 0.057, "#b9552f"), (0.977, W(2.2), 0.114, "#e9d9b8"), (0.977, W(2.2), 0.080, "#d3a873"), (0.977, W(2.2), 0.036, "#b98650")):
        col, k, _ = dot(*args)
        c = t.mix(c, col, k)
    stars = t.math("MULTIPLY", t.ramp(t.cells(11), 0.085, 0.060), t.ramp(r, 1.09, 1.08))
    c = t.mix(c, sand, t.math("MULTIPLY", stars, t.ramp(r, 0.20, 0.21)))
    c = t.mix(c, coral, ringat(1.119, 0.0105))
    c = t.mix(c, sand, t.ramp(r, 1.150, 1.153))
    # the yarn itself: rows around the middle, and every row a chain of small loops
    row = t.math("MULTIPLY", r0, 2 * PI / 0.0115)
    turn = t.math("MULTIPLY", t.math("FLOOR", t.math("DIVIDE", r0, 0.0115)), 1.7)
    loop = t.math("SINE", t.math("ADD", t.math("MULTIPLY", t.math("MULTIPLY", a, r0), 2 * PI / 0.016), turn))
    h = t.math("MULTIPLY", t.ramp(t.math("COSINE", row), 0.9, -0.5), t.ramp(loop, -1.0, 0.4, 0.45, 1.0))
    c = t.light(c, t.math("ADD", t.ramp(h, 0, 1, 0.70, 1.02), t.math("MULTIPLY", t.math("SUBTRACT", fine, 0.5), 0.30)))
    return c, t.math("ADD", 0.12, t.math("ADD", t.math("MULTIPLY", h, 0.62), t.math("MULTIPLY", fine, 0.2)))


def carpet():
    thing("rug")
    prof = [(0, 0.0150), (0.15, 0.0150), (0.3, 0.0150), (0.45, 0.0150), (0.6, 0.0150), (0.75, 0.0150), (0.9, 0.0150), (1.05, 0.0150), (1.135, 0.0150), (1.150, 0.0162), (1.185, 0.0162), (1.207, 0.0150), (1.219, 0.0110), (1.221, 0.0050), (1.216, 0.0005)][::-1]
    o = lathe(prof, 112, smooth=180)

    def lie(p):
        r, w = np.hypot(p[:, 0], p[:, 1]), np.arctan2(p[:, 0], p[:, 1])
        d = p.copy()
        d[:, 2] += 0.0016 * cloud(np.stack([p[:, 0], p[:, 1], 0 * r], 1), 4, 3.0) * (r < 1.2)
        d[:, 2] = np.maximum(d[:, 2], 0.0004)
        k = 1 + 0.0022 * np.sin(w * 7) + 0.0014 * np.sin(w * 19 + 1)
        d[:, 0] *= k
        d[:, 1] *= k
        return d

    flat = points(o)
    shape(o, lie)
    # seen from above in one piece
    add(o, "rug", "matt", 0.30, loc=flat)
    # a stitched edge
    n = 230
    for i in range(n):
        w = i / n * 2 * PI
        x, y = math.sin(w), math.cos(w)
        s = 0.013
        add(tube([(x * 1.190 - y * s * 0.3, y * 1.190 + x * s * 0.3, 0.0160), (x * 1.212, y * 1.212, 0.0160), (x * 1.226 + y * s * 0.3, y * 1.226 - x * s * 0.3, 0.0060)], 0.0040, 4, 4, smooth=180, ends=False), "cord", "matt", 0.12)


# ---- the bed: from its corner at the pillow. x to the side, -y along the bed
def quilt(t):
    """squares, sewn. between the seams it is soft"""
    q = t.xyz()
    a, b = (t.math("MULTIPLY", t.math("ADD", q[0], t.math("MULTIPLY", q[1], s)), 0.7071) for s in (1, -1))
    d = [t.math("ABSOLUTE", t.math("SUBTRACT", t.math("FRACT", t.math("DIVIDE", k, 0.105)), 0.5)) for k in (a, b)]
    seam = t.math("MINIMUM", *[t.math("SUBTRACT", 0.5, k) for k in d])
    along = [t.math("SINE", t.math("MULTIPLY", k, 1500)) for k in (a, b)]
    puff = t.ramp(seam, 0.0, 0.20)
    weave = t.math("MULTIPLY", t.math("SINE", t.math("MULTIPLY", q[0], 2600)), t.math("SINE", t.math("MULTIPLY", q[1], 2600)))
    n = t.noise(24, 5, 0.6, warp=0.6)
    c = t.mix("#2b5579", "#4e88b8", t.math("MULTIPLY", t.ramp(n, 0.2, 0.62, 0.78, 1.0), t.ramp(seam, 0.0, 0.10, 0.55, 1.0)))
    line = t.math("MULTIPLY", t.ramp(seam, 0.022, 0.012), t.ramp(t.math("MAXIMUM", *along), -0.1, 0.3))
    c = t.mix(c, "#c4d3dc", t.math("MULTIPLY", line, 0.6))
    c = t.light(c, t.math("ADD", 0.96, t.math("MULTIPLY", weave, 0.08)))
    return c, t.math("ADD", t.math("ADD", 0.15, t.math("MULTIPLY", puff, 0.60)), t.math("ADD", t.math("MULTIPLY", weave, 0.05), t.ramp(n, 0.3, 0.7, -0.08, 0.08)))


def bedding():
    thing("bedding")
    # 0, 0, 0 is the floor under the middle of the pillow side
    pillow(0.76, 0.47, 0.17, "bed white", None, 11, 30, fine=0.8, pose=posed((0.05, 0.665, 0.27), -PI / 2 + 0.27, 0, 0.02))
    pillow(0.43, 0.38, 0.145, "linen gold", "cord gold", 12, 24, sag=0.01, fine=0.9, pose=posed((0.21, 0.700, 0.50), -PI / 2 + 0.72, 0, 0.2))
    # the quilt lies on the bed and hangs over its free side
    nu, nv = 46, 52
    u, v = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1), indexing="ij")
    W, Lg, b = 1.27, 1.42, 0.955

    def at(u, v):
        s, z = u * W, 0.74 + v * Lg
        fold = 0.014 * np.sin(z * 14 + 1) + 0.012 * np.sin(z * 6.1 + 0.4) + 0.006 * np.sin(z * 31)
        # over the edge in a soft bow
        k = np.clip((s - (b - 0.075)) / 0.15, 0, 1)
        ang = k * PI / 2
        x = np.where(s < b - 0.075, s, b - 0.075 + np.sin(ang) * 0.095 + np.maximum(0, s - b - 0.075) * 0.05)
        y = np.where(s < b - 0.075, 0, -(1 - np.cos(ang)) * 0.095 - np.maximum(0, s - b - 0.075))
        x = x + fold * sm(0.3, 1.0, k) * (1 + 1.2 * np.maximum(0, s - b))
        flat = 1 - k
        p = np.stack([s.ravel(), z.ravel(), 0 * s.ravel()], 1)
        soft = cloud(p, 3, 3.2).reshape(s.shape)
        crease = np.abs(cloud(p, 9, 2.1).reshape(s.shape))
        y = y + flat * (0.010 * soft - 0.012 * np.exp(-((crease / 0.07) ** 2)))
        # folded back once at the top
        y = y + 0.026 * sm(0.0, 0.03, v) * (1 - sm(0.115, 0.15, v)) * (0.3 + 0.7 * flat) + 0.006
        y = np.where(s < b, np.maximum(y, -0.095), y)
        return np.stack([-0.45 + x, -z, 0.590 + y], -1)

    P = at(u, v)
    e = 2e-3
    N = np.cross(at(u + e, v) - at(u - e, v), at(u, v + e) - at(u, v - e))
    N /= np.linalg.norm(N, axis=-1)[..., None]
    if N[:10, :, 2].mean() < 0:
        N = -N
    m = (nu + 1) * (nv + 1)
    vs = [(P + N * 0.010).reshape(-1, 3), (P - N * 0.004).reshape(-1, 3)]
    f, uv = [], []
    for s in (0,):  # nobody sees what is below
        for i in range(nu):
            for j in range(nv):
                q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
                f.append([a * (nv + 1) + c for a, c in q])
                uv += [(a / nu * W, c / nv * Lg) for a, c in q]
    edge = [(i, 0) for i in range(nu)] + [(nu, j) for j in range(nv)] + [(i, nv) for i in range(nu, 0, -1)] + [(0, j) for j in range(nv, 0, -1)]
    rimline = []
    for k, (a, c) in enumerate(edge):
        d, g = edge[(k + 1) % len(edge)]
        q = [a * (nv + 1) + c, d * (nv + 1) + g]
        f.append([q[1], q[0], m + q[0], m + q[1]])
        uv += [(2 + (k + 1) * 0.02, 0), (2 + k * 0.02, 0), (2 + k * 0.02, 0.016), (2 + (k + 1) * 0.02, 0.016)]
        rimline.append(P[a, c] + N[a, c] * 0.004)
    o = new(np.vstack(vs), f, uv, 180)
    flat = np.stack([(u * W).ravel(), (v * Lg).ravel(), 0 * u.ravel()], 1)
    # does it look up?
    me = o.data
    if np.mean([p.normal[2] for p in list(me.polygons)[: nv * 10]]) < 0:
        me.flip_normals()
    add(o, "quilt", "matt", 0.85, loc=np.vstack([flat, flat]))
    add(sweep(np.array(rimline), circle(0.0075, 7), closed=True, smooth=180), "cord blue", "matt", 0.3)
    # the book somebody fell asleep with
    top = 0.624
    cover = lambda z: move(box(0.152, 0.212, 0.0030, 0.0012, 2), (0, 0, z))
    B = lambda o: move(o, (0.14, -1.08, top), (0, -1.0, 28))
    add(B(cover(0)), "book red", "satin", 0.9)
    add(B(move(cover(0.0190), (0, 0, 0), (0, -1.6, 0))), "book red", "satin", 1.0)
    add(B(move(sweep(np.array([(-0.0755, -0.106, 0.0110), (-0.0755, 0.106, 0.0110)]), np.stack([np.sin(np.linspace(-PI / 2, PI / 2, 9)) * 0.0110 * 0 - 0.004 * np.cos(np.linspace(-PI / 2, PI / 2, 9)) + 0, np.sin(np.linspace(-PI / 2, PI / 2, 9)) * 0.0110], 1).tolist() + [(0.003, 0.0110), (0.003, -0.0110)], smooth=50), (0, 0, 0))), "book red", "satin", 0.6)
    for i in range(7):  # paper is never quite straight
        add(B(move(box(0.144 - 0.0012 * (i % 3), 0.204 - 0.001 * (i % 2), 0.00225, 0.0003, 1), (0.0016, 0, 0.0031 + i * 0.00232))), "paper", "matt", 0.4)
    add(B(tube([(0.03, -0.098, 0.0120), (0.031, -0.112, 0.0110), (0.035, -0.125, 0.0040), (0.034, -0.140, 0.0020)], 0.0022, 9, 4)), "linen gold", "matt", 0.3)


def bedlamp():
    """on the small shelf: a turned foot, a pleated shade"""
    thing("bedlamp")
    add(lathe([(0, 0), (0.040, 0), (0.0420, 0.0015), (0.0420, 0.0050), (0.0390, 0.0080), (0.0250, 0.0115), (0.0110, 0.0160), (0.0068, 0.0210), (0.0062, 0.0260), (0.0090, 0.0300), (0.0092, 0.0325), (0.0062, 0.0365), (0.0054, 0.0500), (0.0050, 0.0800), (0.0052, 0.0960), (0.0072, 0.0985), (0.0072, 0.1010), (0.0052, 0.1035), (0, 0.1080)], 36, smooth=180), "lamp white", "gloss", 1.2)
    add(lathe([(0.0075, 0.106), (0.0095, 0.107), (0.0095, 0.124), (0.0080, 0.126), (0, 0.126)], 20), "lamp brass", "metal", 0.4)
    add(tube([(0.0420, 0.004, 0.0040), (0.052, 0.01, 0.0025), (0.066, 0.004, 0.0022), (0.080, 0.012, 0.0022)], 0.0021, 14, 6), "wick", "satin", 0.2)
    # the shade: 40 folds
    n, k = 160, 7
    a = np.arange(n) / n * 2 * PI
    for side in (0, 1):
        v, f, uv = [], [], []
        for i in range(k):
            t = i / (k - 1)
            r = 0.0680 + (0.0385 - 0.0680) * t - 0.0028 * math.sin(PI * t)
            rr = r + 0.0016 * (np.abs(((np.arange(n) / 4) % 1) * 2 - 1) - 0.5) - side * 0.0012
            v.append(np.stack([np.sin(a) * rr, -np.cos(a) * rr, np.full(n, 0.112 + 0.092 * t)], 1))
        for i in range(k - 1):
            for j in range(n):
                q = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]
                q = q[::-1] if side else q
                f.append([x * n + y % n for x, y in q])
                uv += [(y / n * 0.40, x / k * 0.1) for x, y in q]
        add(new(np.vstack(v), f, uv, 24), "shade cloth", "shade", 0.7 if not side else 0.3)
    for r, z in ((0.0682, 0.1120), (0.0386, 0.2040)):
        add(move(ring(r, 0.0016, 60, 6), (0, 0, z)), "cord", "shade", 0.3)


def build():
    surfaces()
    look("knitted", knitted, 0.95)
    chair()
    lantern()
    carpet()
    bedding()
    bedlamp()


if __name__ == "__main__":
    import sys

    start()
    build()
    for k, l in THINGS.items():
        print(k, sum(len(o.data.vertices) for o in l), "points", sum(len(o.data.loop_triangles) or sum(len(p.vertices) - 2 for p in o.data.polygons) for o in l), "triangles")
    look("@glass", lambda t: ("#9fb4c4", 0.5), 0.1) if False else None
    for l in THINGS.values():
        for o in list(l):
            if o["look"][0] == "@":
                l.remove(o)
                bpy.data.objects.remove(o)
    shots = dict(
        chair=((0.05, -1.75, 0.35), (0, 0, 0.05), 38, "chair", -0.8), weave=((-0.35, -0.75, 0.45), (0.0, 0.3, 0.2), 45, "chair", -0.8),
        throw=((0.55, -1.0, -0.05), (0.15, -0.25, -0.4), 45, "chair", -0.9), lantern=((0.12, -0.42, 0.22), (0, 0, 0.13), 50, "lantern", 0),
        rug=((0.0, -1.9, 1.7), (0, -0.1, 0), 34, "rug", 0), wool=((0.2, -1.5, 0.35), (0.25, -0.95, 0), 45, "rug", 0),
        bed=((1.5, -1.6, 1.6), (0.0, -0.95, 0.55), 34, "bedding", 0), book=((0.75, -1.35, 1.05), (0.12, -0.9, 0.62), 45, "bedding", 0), bedlamp=((0.14, -0.38, 0.2), (0, 0, 0.1), 55, "bedlamp", 0))
    want = sys.argv[1].split(",") if len(sys.argv) > 1 else list(shots)
    for n in want:
        at, to, lens, only, floor = shots[n]
        shoot("rest-" + n, at, to, lens, 620, 460, 16, floor, [only])
    sheet(["rest-" + n for n in want], "rest", 3)
