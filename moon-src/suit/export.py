"""Writes the suit down for the web page: python export.py <file>

Every piece gets fewer points, but keeps the look of its folds (the directions of the fine surface). Then every point learns its
colour, how dusty it is, how much of the sky it sees, and which bones pull it. src/suit.js reads the file."""
import sys, json
from suit import *
import pack

BONES = [
    ("hips", None, A(0, 0.010, 0.950)),
    ("chest", "hips", A(0, 0.010, 1.120)),
    ("head", "chest", NECK),
]
for k, s in (("L", 1), ("R", -1)):
    m = A(s, 1, 1)
    BONES += [
        ("arm" + k, "chest", SHO * m),
        ("fore" + k, "arm" + k, ELB * m),
        ("hand" + k, "fore" + k, WRI * m),
        ("leg" + k, "hips", HIP * m),
        ("shin" + k, "leg" + k, KNEE * m),
        ("foot" + k, "shin" + k, ANK * m),
    ]
ID = {b[0]: i for i, b in enumerate(BONES)}

# how many triangles each piece may keep. pieces that are not in the list stay as they are
KEEP = dict(
    suit=7600, shell=1200, visor=520, blind=170, pivot=40, shade=130, stripe=130, ring=180, lock=60, collar=420, pack=760, tank=340,
    foot=40, antenna=44, control=80, panel=40, knob=24, glass=12, plate=12, holder=28, camera=70, film=44, lens=260, grip=44, port=56,
    elbow=36, strap=150, belt=130, buckle=20, glove=640, tips=150, cuff=280, wrist=90, notes=20, sole=300, boot=600, bootstrap=110,
    bootbuckle=20, pocketL=320, pocketR=320, bandArm=200, bandLeg=200, bandArmL=200, bandArmR=200, bandLegL=200, bandLegR=200,
)
# colour, roughness, metal, how much dust. the same numbers as the materials in suit.py
W = (0.80, 0.785, 0.745)
LOOK = dict(
    cloth=(W, 0.86, 0, 1.0), pack=(W, 0.84, 0, 0.75), shell=((0.80, 0.80, 0.78), 0.34, 0, 0.25), strap=((0.66, 0.65, 0.62), 0.8, 0, 0.6),
    cuff=((0.70, 0.69, 0.66), 0.86, 0, 1.0), glove=((0.50, 0.50, 0.49), 0.50, 0.35, 0.8), rubber=((0.055, 0.12, 0.22), 0.55, 0, 0.7),
    boot=((0.46, 0.46, 0.45), 0.55, 0.25, 1.0), sole=((0.20, 0.26, 0.33), 0.75, 0, 1.2), gold=((1.0, 0.60, 0.13), 0.035, 1.0, 0),
    metal=((0.62, 0.62, 0.61), 0.32, 1.0, 0.2), silver=((0.58, 0.58, 0.57), 0.38, 0.8, 0.2), grey=((0.24, 0.25, 0.26), 0.5, 0, 0.3),
    dark=((0.035, 0.035, 0.04), 0.35, 0, 0.2), black=((0.02, 0.02, 0.022), 0.4, 0, 0.15), red=((0.50, 0.018, 0.012), 0.32, 0.55, 0.1),
    blue=((0.012, 0.07, 0.42), 0.32, 0.55, 0.1), hose=((0.42, 0.50, 0.58), 0.6, 0, 0.4), badge=((1, 1, 1), 0.8, 0, 0), paper=((0.80, 0.77, 0.66), 0.7, 0, 0.5),
)
LOOK["red cloth"] = ((0.42, 0.020, 0.016), 0.82, 0, 0.9)
srgb = lambda c: np.where(c <= 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - 0.055)


def cloudy(p, seed=3):
    """soft spots, from 0 to 1"""
    r = np.random.default_rng(seed)
    t = r.random((17, 17, 17))
    out, k, sc = np.zeros(len(p)), 0.5, 9.0
    for _ in range(4):
        q = p * sc
        i = np.floor(q).astype(int)
        f = q - i
        f = f * f * (3 - 2 * f)
        s = 0
        for a in (0, 1):
            for b in (0, 1):
                for c in (0, 1):
                    w = (f[:, 0] if a else 1 - f[:, 0]) * (f[:, 1] if b else 1 - f[:, 1]) * (f[:, 2] if c else 1 - f[:, 2])
                    s = s + w * t[(i[:, 0] + a) % 17, (i[:, 1] + b) % 17, (i[:, 2] + c) % 17]
        out += s * k
        k, sc = k * 0.6, sc * 2.03
    return out / 1.088


def paint(p, look, pic=None):
    col, rough, metal, dust = look
    c = np.tile(np.array(col), (len(p), 1)) if pic is None else pic
    d = np.clip(cloudy(p) * 1.7 - 0.98 + smooth(0.86, 0.02, p[:, 2]) * 1.05 * dust, 0, 1) * 0.86 * min(1, dust)
    return c + (np.array([0.105, 0.098, 0.090]) - c) * d[:, None], rough + (0.97 - rough) * d, metal * (1 - d)


# ---- which bones pull a point
def pull(p, kind):
    """garment: every bone near by has a share. the shares of a hard piece all belong to its own bone"""
    n = len(p)
    w = np.zeros((n, len(BONES)))
    if kind != "skin":
        w[:, ID[kind]] = 1
        if kind.startswith("foot"):  # the shaft of a boot goes with the leg
            k = smooth(0.105, 0.215, p[:, 2])
            w[:, ID[kind]] = 1 - k
            w[:, ID["shin" + kind[-1]]] = k
        return w
    q = mirror(p)
    left = p[:, 0] >= 0
    # trunk
    up = smooth(1.00, 1.22, p[:, 2])
    trunk = np.zeros_like(w)
    trunk[:, 0], trunk[:, 1] = 1 - up, up
    # arms. al: how far along the arm
    _, al, _ = along(q, [(SHO, ELB), (ELB, WRI)])
    a = smooth(-0.045, 0.045, torso(q) - arm(q)) * smooth(-0.02, 0.10, al) * (p[:, 2] > 0.9)
    bend = smooth(EL - 0.075, EL + 0.075, al)
    # legs
    _, ll, _ = along(q, [(HIP, KNEE), (KNEE, ANK)])
    l = smooth(0.985, 0.785, p[:, 2]) * (arm(q) > leg(q))
    knee = smooth(KN - 0.09, KN + 0.09, ll)
    side = smooth(-0.045, 0.045, p[:, 0])
    w += trunk * (1 - np.maximum(a, l))[:, None]
    for k, me, share in (("L", left, side), ("R", ~left, 1 - side)):
        w[:, ID["arm" + k]] += np.where(me, a * (1 - bend), 0)
        w[:, ID["fore" + k]] += np.where(me, a * bend, 0)
        w[:, ID["leg" + k]] += l * share * (1 - knee)
        w[:, ID["shin" + k]] += l * share * knee
    return w / w.sum(1, keepdims=True)


def fine(o, dg):
    m = o.evaluated_get(dg).to_mesh()
    m.calc_loop_triangles()
    v = np.array([p.co[:] for p in m.vertices], np.float64)
    t = np.zeros(len(m.loop_triangles) * 3, np.int32)
    m.loop_triangles.foreach_get("vertices", t)
    l = np.zeros(len(m.loop_triangles) * 3, np.int32)
    m.loop_triangles.foreach_get("loops", l)
    n = np.zeros(len(m.loops) * 3, np.float32)
    m.corner_normals.foreach_get("vector", n)
    return v, t.reshape(-1, 3), n.reshape(-1, 3)[l].reshape(-1, 3, 3)


def bary(p, a, b, c):
    u, v, w = b - a, c - a, p - a
    d00, d01, d11, d20, d21 = (u * u).sum(-1), (u * v).sum(-1), (v * v).sum(-1), (w * u).sum(-1), (w * v).sum(-1)
    q = d00 * d11 - d01 * d01
    q = np.where(np.abs(q) < 1e-18, 1, q)
    y, z = (d11 * d20 - d01 * d21) / q, (d00 * d21 - d01 * d20) / q
    r = np.clip(np.stack([1 - y - z, y, z], -1), 0, 1)
    return r / r.sum(-1, keepdims=True)


def less(o, keep, dg0):
    """the piece with fewer triangles, and for each corner the direction of the fine surface at that place"""
    v0, t0, n0 = fine(o, dg0)
    if keep and keep < len(t0):
        m = o.modifiers.new("less", "DECIMATE")
        m.ratio = keep / len(t0)
        m.use_collapse_triangulate = True
        v, t, _ = fine(o, bpy.context.evaluated_depsgraph_get())
        o.modifiers.remove(m)
        tree = BVHTree.FromPolygons(v0.tolist(), t0.tolist())
        c = v[t]
        q = c * 0.94 + c.mean(1, keepdims=True) * 0.06
        q = q.reshape(-1, 3)
        hit = [tree.find_nearest(Vector(p)) for p in q.tolist()]
        k = np.array([h[2] for h in hit])
        at = np.array([h[0][:] for h in hit])
        b = bary(at, *(v0[t0[k, i]] for i in range(3)))
        n = (n0[k] * b[:, :, None]).sum(1)
        f = np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0]).repeat(3, 0)
        n = np.where((n * f).sum(1, keepdims=True) < 0, f / np.maximum(np.linalg.norm(f, axis=1, keepdims=True), 1e-12), n)
    else:
        v, t, n = v0, t0, n0.reshape(-1, 3)
    n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    # corners at the same point that look about the same way are one point
    at, idx, P, N = {}, [], [], []
    for a, d in zip(t.ravel().tolist(), n):
        for k in at.setdefault(a, []):
            if N[k] @ d > 0.72 * np.linalg.norm(N[k]):
                N[k] = N[k] + d
                break
        else:
            k = len(P)
            at[a].append(k)
            P.append(v[a])
            N.append(d)
        idx.append(k)
    P, N = np.array(P), np.array(N)
    return P, N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9), np.array(idx).reshape(-1, 3)


def outward(p, n, t):
    """every piece shows its outside. some were built inside out, which nobody sees in Blender"""
    up = np.arange(len(p))
    # points of one piece hold together, also over the sharp edges
    _, same = np.unique(np.round(p * 1e5).astype(int), axis=0, return_inverse=True)
    same = same.ravel()
    first = np.full(same.max() + 1, -1)

    def top(a):
        while up[a] != a:
            up[a] = up[up[a]]
            a = up[a]
        return a

    for i, s in enumerate(same):
        if first[s] < 0:
            first[s] = i
        else:
            up[top(i)] = top(first[s])
    for a, b, c in t.tolist():
        up[top(a)] = top(b)
        up[top(b)] = top(c)
    who = np.array([top(a) for a in t[:, 0]])
    n, t = n.copy(), t.copy()
    for w in np.unique(who):
        k = who == w
        q = p[t[k]] - p[t[k]].reshape(-1, 3).mean(0)
        if np.einsum("ij,ij->i", q[:, 0], np.cross(q[:, 1], q[:, 2])).sum() < 0:
            t[k] = t[k][:, ::-1]
            f = np.cross(p[t[k][:, 1]] - p[t[k][:, 0]], p[t[k][:, 2]] - p[t[k][:, 0]])
            m = np.zeros_like(n)
            np.add.at(m, t[k].ravel(), f.repeat(3, 0))
            i = np.unique(t[k])
            n[i] = np.where((n[i] * m[i]).sum(1, keepdims=True) < 0, -n[i], n[i])
    return n, t


def patch(o):
    """the patch on the chest, the same as the little picture in the browser tab: flat shapes, one over the other"""
    q = np.array([p.co[:] for p in o.data.vertices], np.float64)
    d = np.array([0.03, -1, 0.12])
    d /= np.linalg.norm(d)
    c = q.mean(0)
    c = c + d * (((q - c) @ d).max() - 0.001)
    x = np.cross((0, 0, 1), d) * -1  # to the right for somebody who looks at it
    x = -x / np.linalg.norm(x)
    y = np.cross(d, x)
    lin = lambda *v: tuple(((np.array(v) / 255 + 0.055) / 1.055) ** 2.4)
    P, C, T = [], [], []

    def shape(pts, col, up, lean=0.0):
        s, k = math.sin(lean), math.cos(lean)
        pts = [(a * k - b * s, a * s + b * k) for a, b in pts]
        n = len(P)
        for a, b in [np.mean(pts, 0), *pts]:
            P.append(c + (x * a + y * b) * 0.001 + d * up * 0.001)
            C.append(lin(*col))
        for i in range(len(pts)):
            T.append((n, n + 1 + i, n + 1 + (i + 1) % len(pts)))

    ring = lambda a, b, r, u, v, n=6: [(a + r * math.cos(w), b + r * math.sin(w)) for w in np.linspace(u, v, n)]
    h, tilt = math.pi / 2, math.radians(9)
    shape(ring(0, 0, 38, 0, 4 * h, 33)[:-1], (38, 78, 165), 0)
    shape(ring(17, 17, 6, 0, h) + ring(-17, 17, 6, h, 2 * h) + ring(-17, -17, 6, 2 * h, 3 * h) + ring(17, -17, 6, 3 * h, 4 * h), (255, 200, 69), 0.8, tilt)
    for a in (-12, 0, 12):
        for k in range(4):
            shape([(a - 4, 18), (a + 4, 18), (a + 4, 20), (a - 4, 20)], (255, 248, 228), 1.4, tilt + k * h)
    for a, l in ((90 + 48, 17), (90 - 48, 17), (270, 14)):
        w = math.radians(a)
        e = (math.cos(w) * l, math.sin(w) * l + 1)
        shape(ring(0, 1, 4.4, w + h, w + 3 * h) + ring(*e, 4.4, w - h, w + h), (22, 49, 111), 1.6 + 0.1 * (a == 270), tilt)
    return np.array(P), np.tile(d, (len(P), 1)), np.array(T), np.array(C)


def dark(p, n, tri, rays=72):
    """how much of the light from all sides arrives, from 0 to 1"""
    tree = BVHTree.FromPolygons(p.tolist(), tri.tolist())
    r = np.random.default_rng(1)
    i = np.arange(rays) + 0.5
    z = 1 - i / rays
    a = math.pi * (1 + 5**0.5) * i
    s = np.sqrt(1 - z)  # more rays in the middle, as light counts more there
    d = np.stack([np.cos(a) * s, np.sin(a) * s, np.sqrt(z)], 1)
    out = np.zeros(len(p))
    for k in range(len(p)):
        nn = n[k]
        x = np.cross(nn, (1, 0, 0) if abs(nn[0]) < 0.8 else (0, 1, 0))
        x /= np.linalg.norm(x)
        y = np.cross(nn, x)
        o = Vector(p[k] + nn * 0.004)
        c = 0
        for q in (d[:, :1] * x + d[:, 1:2] * y + d[:, 2:] * nn).tolist():
            h = tree.ray_cast(o, Vector(q), 0.6)
            c += 1 if h[0] is None else 0.35 * min(1, h[3] / 0.5)
        out[k] = c / rays
    return out


if __name__ == "__main__":
    stage(64, 64, 1)
    out = build(web=True)
    dg = bpy.context.evaluated_depsgraph_get()
    P, N, C, R, M, B, T = [], [], [], [], [], [], []
    at = 0
    for o in out:
        name = o.name.split(".")[0]
        kind = o["bone"]
        pic = None
        if name == "badge":
            p, n, t, pic = patch(o)
        else:
            p, n, t = less(o, KEEP.get(name), dg)
            if not name.startswith("band"):
                n, t = outward(p, n, t)
        mat = o.data.materials[0].name.split(".")[0]
        c, r, m = paint(p, LOOK[mat], pic)
        if name in ("strap", "belt", "buckle", "bandArm", "bandLeg", "pocketL", "pocketR") or name.startswith("band"):
            kind = "skin"
        if "-v" in sys.argv:
            print(f"{o.name:14s} {len(p):6d} {len(t):6d}")
        P.append(p); N.append(n); C.append(c); R.append(r); M.append(m); B.append(pull(p, kind)); T.append(t + at)
        at += len(p)
    P, N, C, R, M, B, T = map(np.concatenate, (P, N, C, R, M, B, T))
    say("points", len(P), "triangles", len(T))
    D = dark(P, N, T)
    say("light", D.min(), D.mean())
    # three bones at most
    i = np.argsort(-B, 1)[:, :3]
    w = np.take_along_axis(B, i, 1)
    w /= w.sum(1, keepdims=True)
    w = np.round(w * 255).astype(int)
    w[:, 0] = 255 - w[:, 1] - w[:, 2]
    i = np.where(w > 0, i, 0)
    # Blender: x to its left, -y forward, z up. here: x to its right, y up, -z forward
    web = lambda v: np.stack([-v[..., 0], v[..., 2], v[..., 1]], -1)
    p, n = web(P), web(N)
    # to fine steps
    step = 0.0002
    t, old = pack.stroll(T, len(p))
    g = lambda a: a[old]
    head = dict(
        bones=[[b, (ID[q] if q else -1), [round(float(x), 4) for x in web(np.asarray(v, float))]] for b, q, v in BONES],
        n=len(old),
    )
    pack.save(
        sys.argv[1],
        head,
        dict(
            pos=pack.steps(np.round(g(p) / step), step),
            nor=pack.steps(np.round(g(n) * 100)),
            col=pack.steps(np.round(srgb(np.clip(g(C), 0, 1)) * 255)),
            how=pack.steps(np.stack([np.round(g(D) * 255), np.round(g(R) * 15) * 16, np.round(g(M) * 15) * 16], 1)),
            bi=pack.steps(g(i)),
            bw=pack.steps(g(w)),
            tri=pack.net(t),
        ),
    )
    say("done")
