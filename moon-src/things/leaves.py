"""Leaves: one picture with sixteen kinds, painted by formulas, and a way to lay each kind on a bent leaf."""
from PIL import Image

from kit import *

W, H = 256, 512  # one kind
KINDS = ["spider", "lily", "pothos", "calathea", "fern", "aloe", "salad", "redsalad", "gum", "sprout", "rosette", "agave", "tree", "monstera", "stem", "air"]
CELL = {k: (i % 8, i // 8) for i, k in enumerate(KINDS)}


def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def soft(shape, cells, seed):
    """noise that is soft, 0 to 1"""
    r = rng(seed)
    out, k = np.zeros(shape), 0.5
    for o in range(4):
        n, m = int(cells[0] * 2**o) + 2, int(cells[1] * 2**o) + 2
        g = r.random((n, m))
        y, x = np.linspace(0, n - 1.001, shape[0]), np.linspace(0, m - 1.001, shape[1])
        i, j = y.astype(int), x.astype(int)
        fy, fx = (y - i)[:, None], (x - j)[None]
        fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx)
        a = g[i][:, j] * (1 - fx) + g[i][:, j + 1] * fx
        b = g[i + 1][:, j] * (1 - fx) + g[i + 1][:, j + 1] * fx
        out += k * (a * (1 - fy) + b * fy)
        k /= 2
    return out / 0.9375


def paint():
    big = np.zeros((H * 2, W * 8, 3))
    v, u = np.meshgrid((np.arange(H) + 0.5) / H, ((np.arange(W) + 0.5) / W) * 2 - 1, indexing="ij")
    a = np.abs(u)
    C = lambda h: np.array([int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)])
    mix = lambda p, q, k: p + (q - p) * k[..., None]
    solid = lambda h: np.broadcast_to(C(h), (H, W, 3)).copy()
    mid = lambda w: np.exp(-((a / (w * (1.15 - v))) ** 2))

    def side(n, slope, w=0.10, p=1.0):
        x = (v * n - a**p * slope) % 1.0
        return np.exp(-((np.minimum(x, 1 - x) / w) ** 2)) * ss(0.02, 0.10, a) * ss(1.0, 0.75, a)

    for i, k in enumerate(KINDS):
        n = soft((H, W), (7, 4), 10 + i)
        fine = soft((H, W), (70, 40), 40 + i)
        lines = soft((H, W), (3, 60), 70 + i)
        if k == "spider":
            c = mix(solid("#4f8a3a"), C("#2f6426"), ss(0.3, 0.8, lines))
            c = mix(c, C("#e8ecc0"), ss(0.52, 0.66, a + (lines - 0.5) * 0.25))
            c = mix(c, C("#7fae58"), mid(0.10) * 0.5)
        elif k == "lily":
            c = mix(solid("#1f5a2c"), C("#33773a"), n)
            c = mix(c, C("#6fa85a"), np.maximum(side(15, 3.2, 0.07, 0.8) * 0.42, mid(0.07) * 0.8))
        elif k == "pothos":
            c = mix(solid("#3c8438"), C("#5ba046"), n)
            c = mix(c, C("#d9dd7e"), ss(0.54, 0.66, soft((H, W), (10, 7), 5) + (0.5 - a) * 0.06) * 0.85)
            c = mix(c, C("#8fc06a"), np.maximum(side(8, 1.6, 0.05) * 0.45, mid(0.06) * 0.7))
        elif k == "calathea":
            feather = ss(0.25, 0.5, side(9, 1.5, 0.30))
            c = mix(solid("#1f4f33"), C("#9cc78a"), (1 - feather) * ss(0.86, 0.70, a) * 0.85)
            c = mix(c, C("#173d2a"), ss(0.80, 0.92, a))
            c = mix(c, C("#d6e6b4"), mid(0.05))
        elif k == "fern":
            c = mix(solid("#3f7f34"), C("#69a548"), n * 0.6 + v * 0.4)
            c = mix(c, C("#9cc56c"), mid(0.12) * 0.6)
        elif k == "aloe":
            c = mix(solid("#5d8a5f"), C("#86a878"), n)
            c = mix(c, C("#a9713f"), ss(0.90, 1.0, v) * 0.8)
            c = mix(c, C("#dfe8d2"), ss(0.70, 0.78, soft((H, W), (60, 14), 3)))
            c = mix(c, C("#c7d2a4"), ss(0.90, 0.97, a))
        elif k in ("salad", "redsalad"):
            g, l = ("#6fa53a", "#a9cf5e") if k == "salad" else ("#6b8f3c", "#93b257")
            c = mix(solid(g), C(l), ss(0.2, 0.8, n))
            if k == "redsalad":
                c = mix(c, C("#6a1f2c"), ss(0.25, 0.72, v * 0.55 + a * 0.45 + (n - 0.5) * 0.5))
            net = np.maximum(side(7, 2.2, 0.09, 0.8), 0.6 * side(23, 5.0, 0.14, 0.7))
            c = mix(c, C("#dcebb4" if k == "salad" else "#c98f86"), net * 0.38)
            c = mix(c, C("#f0f4dc"), np.clip(np.exp(-((a / (0.24 * (1.02 - v) ** 1.3 + 0.01)) ** 2)) * 1.1, 0, 1) * 0.92)
        elif k == "gum":
            c = mix(solid("#6f9088"), C("#94ada0"), n)
            c = mix(c, C("#b98a7c"), ss(0.86, 1.0, a) * 0.4)
            c = mix(c, C("#c4d2bc"), np.maximum(side(9, 2.4, 0.06) * 0.35, mid(0.07) * 0.7))
        elif k == "sprout":
            c = mix(solid("#77b43c"), C("#a6d158"), n * 0.5 + v * 0.5)
            c = mix(c, C("#d3ea94"), np.maximum(side(8, 2.0, 0.07) * 0.5, mid(0.08) * 0.8))
        elif k == "rosette":  # five colours next to each other
            c = np.zeros((H, W, 3))
            for q, (g, t) in enumerate([("#7fa79a", "#d9808c"), ("#8f7fa3", "#e2a5c0"), ("#a6b85c", "#e08a4a"), ("#6c8f6a", "#b04a44"), ("#b7c9c0", "#e7b0a0")]):
                j = slice(q * W // 5, (q + 1) * W // 5)
                x = np.abs(np.linspace(-1, 1, (q + 1) * W // 5 - q * W // 5))[None]
                b = mix(solid(g)[:, j], C(g) * 1.12, n[:, j])
                c[:, j] = mix(b, C(t), np.clip(ss(0.62, 1.0, v[:, j]) + ss(0.72, 1.0, x) * 0.55 * ss(0.2, 0.7, v[:, j]), 0, 1) * 0.9)
        elif k == "agave":
            c = mix(solid("#aebfb8"), C("#dfe7e2"), ss(0.35, 0.65, soft((H, W), (26, 1), 9)))
            c = mix(c, C("#7c5a45"), ss(0.95, 0.99, v))
            c = mix(c, C("#f2f4ec"), ss(0.80, 0.92, a) * 0.7)
        elif k == "tree":
            c = mix(solid("#2f6428"), C("#5f9440"), n)
            c = mix(c, C("#8fbb5c"), mid(0.12) * 0.5 + ss(0.6, 1.0, v) * 0.25)
        elif k == "monstera":
            c = mix(solid("#1f5b2b"), C("#34783a"), n)
            c = mix(c, C("#86b765"), np.maximum(side(7, 1.25, 0.035, 1.25) * 0.6, mid(0.045) * 0.9))
        elif k == "stem":  # green, light green, brown, old wood
            c = np.zeros((H, W, 3))
            for q, (g, t) in enumerate([("#4c7f36", "#6d9c4a"), ("#8fb765", "#b7d08a"), ("#7a5a36", "#9a7a4c"), ("#5c4432", "#8a6b50")]):
                j = slice(q * W // 4, (q + 1) * W // 4)
                c[:, j] = mix(solid(g)[:, j], C(t), lines[:, j])
        else:
            c = mix(solid("#8fa08a"), C("#b9c2ac"), ss(0.3, 0.7, lines))
        c = c * (0.90 + 0.20 * fine[..., None]) * (0.94 + 0.12 * n[..., None])
        x, y = CELL[k]
        big[(1 - y) * H : (2 - y) * H, x * W : (x + 1) * W] = np.clip(c, 0, 1)[::-1]  # the foot of a leaf is at the bottom
    Image.fromarray((big * 255).astype(np.uint8)).save(f"{OUT}/leaves.png")


OVAL = lambda v: np.sin(np.clip(v * 0.97 + 0.03, 0, 1) ** 0.85 * PI) ** 0.75
LANCE = lambda v: np.sin(np.clip(v * 0.98 + 0.02, 0, 1) ** 0.72 * PI) ** 0.85
STRAP = lambda v: np.minimum(1, (0.35 + v * 4)) * ss(1.02, 0.45, v) ** 0.8 + 0.01
HEART = lambda v: np.sin(np.clip(v * 0.93 + 0.07, 0, 1) ** 0.56 * PI) ** 0.75
SPOON = lambda v: 0.34 + 0.66 * ss(0.0, 0.68, v) - 0.72 * ss(0.74, 1.0, v) ** 2.2 - 0.27 * ss(0.92, 1.0, v)
ROUND = lambda v: np.sqrt(np.clip(1 - (2 * v - 1) ** 2, 0, 1)) + 0.02


class Leaves:
    """collects leaves, and makes one piece of them"""

    def __init__(s, seed=1):
        s.v, s.f, s.uv, s.r = [], [], [], rng(seed)
        s.shade = []

    def grid(s, P, U):
        """P: rows, columns, 3. U: the same with 2, inside the big picture"""
        n, m = P.shape[:2]
        b = len(s.v)
        s.v += P.reshape(-1, 3).tolist()
        for i in range(n - 1):
            for j in range(m - 1):
                q = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]
                s.f.append([b + x * m + y for x, y in q])
                s.uv += [tuple(U[x, y]) for x, y in q]

    def tile(s, kind, u, v, strip=None, of=5):
        x, y = CELL[kind]
        u = u * 0.485 + 0.5
        if strip is not None:
            u = (strip + 0.08 + u * 0.84) / of
        return np.stack([(x + u) / 8, (y + np.clip(v, 0.008, 0.992)) / 2], -1)

    def leaf(s, kind, at, way, L, wide, form=OVAL, bend=0.6, up=(0, 0, 1), fold=0.25, wave=0.0, waves=3, twist=0.0, nv=7, nu=2, thick=0.0, strip=None, lift=0.0, curl=1.6):
        """a leaf that starts at a point and goes some way. bend: how far it hangs down at its end (in radians)"""
        w = np.array(way, float)
        w /= np.linalg.norm(w)
        up = np.array(up, float)
        sd = np.cross(w, up)
        if np.linalg.norm(sd) < 1e-3:
            sd = np.cross(w, (1, 0, 0.1))
        sd /= np.linalg.norm(sd)
        nr = np.cross(sd, w)
        t = np.linspace(0, 1, nv + 1)
        ang = lift * (1 - t) ** 2 - bend * t**curl
        d = np.cos(ang)[:, None] * w + np.sin(ang)[:, None] * nr
        step = (d[1:] + d[:-1]) / 2 * (L / nv)
        p = np.array(at, float) + np.vstack([[0, 0, 0], np.cumsum(step, 0)])
        nn = -np.sin(ang)[:, None] * w + np.cos(ang)[:, None] * nr
        tw = twist * t
        S = sd * np.cos(tw)[:, None] + nn * np.sin(tw)[:, None]
        N = nn * np.cos(tw)[:, None] - sd * np.sin(tw)[:, None]
        u = np.linspace(-1, 1, 2 * nu + 1)
        hw = form(t) * wide / 2
        ph = s.r.random() * 6
        x = hw[:, None] * u[None]
        z = np.abs(u)[None] ** 1.4 * hw[:, None] * fold + wave * L * np.sin(t[:, None] * waves * 2 * PI + ph + (u[None] > 0) * 2.1) * np.abs(u)[None] ** 1.5 * np.minimum(1, form(t) * 1.3)[:, None]
        P = p[:, None] + S[:, None] * x[..., None] + N[:, None] * z[..., None]
        U = s.tile(kind, np.broadcast_to(u, x.shape), np.broadcast_to(t[:, None], x.shape), strip)
        s.grid(P, U)
        if thick:  # a fat leaf has a round under side
            b = np.sqrt(np.clip(1 - u**2, 0, 1))
            P2 = p[:, None] + S[:, None] * x[..., None] + N[:, None] * (z - thick * b[None] * np.minimum(1, form(t) * 1.4)[:, None])[..., None]
            s.grid(P2[:, ::-1], U[:, ::-1])
        return p, d

    def small(s, kind, at, way, L, wide, up):
        """a tiny leaf: two sides, folded in the middle"""
        w = np.array(way, float)
        w /= np.linalg.norm(w)
        sd = np.cross(w, up)
        sd /= np.linalg.norm(sd) + 1e-9
        nr = np.cross(sd, w)
        at = np.array(at, float)
        b = len(s.v)
        m = at + w * L * 0.48 + nr * wide * 0.14
        s.v += [at.tolist(), (m + sd * wide / 2).tolist(), (at + w * L - nr * L * 0.08).tolist(), (m - sd * wide / 2).tolist()]
        U = s.tile(kind, np.array([0.0, 0.9, 0.0, -0.9]), np.array([0.05, 0.5, 0.97, 0.5]))
        for q in ((0, 1, 2), (0, 2, 3)):
            s.f.append([b + k for k in q])
            s.uv += [tuple(U[k]) for k in q]

    def stem(s, line, r0, r1, kind=0, seg=5):
        p = np.array(line, float)
        _, S, U = frames(p)
        a = np.arange(seg + 1) / seg * 2 * PI
        r = np.linspace(r0, r1, len(p))
        P = p[:, None] + (S[:, None] * np.cos(a)[None, :, None] + U[:, None] * np.sin(a)[None, :, None]) * r[:, None, None]
        P = P[:, ::-1]
        t, q = np.linspace(0, 1, len(p)), np.linspace(-0.9, 0.9, seg + 1)
        s.grid(P, s.tile("stem", np.broadcast_to(q, P.shape[:2]), np.broadcast_to(t[:, None], P.shape[:2]), kind, 4))

    def done(s, sort="leaf"):
        o = new(s.v, s.f, s.uv, smooth=180)
        o.data.uv_layers[0].name = "leaf"
        return add(o, "leaf", sort, 0)


if __name__ == "__main__":
    paint()
