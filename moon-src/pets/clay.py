"""Clay: shapes made of soft balls and cones. Everything is a distance, so parts melt into each other.
The animal looks to -y, z is up, its left side is +x. One unit is one metre."""
import numpy as np
from concurrent.futures import ThreadPoolExecutor

F = np.float32


def rot(rx=0, ry=0, rz=0):
    rx, ry, rz = np.radians([rx, ry, rz])
    cx, sx, cy, sy, cz, sz = np.cos(rx), np.sin(rx), np.cos(ry), np.sin(ry), np.cos(rz), np.sin(rz)
    X = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Y = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Z = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return (Z @ Y @ X).astype(F)


def ell(p, c, r, R=None):
    """an egg: centre, three half sizes, turned by R"""
    q = p - np.asarray(c, F)
    if R is not None:
        q = q @ R
    r = np.asarray(r, F)
    a = np.sqrt(((q / r) ** 2).sum(-1)) + 1e-9
    b = np.sqrt(((q / (r * r)) ** 2).sum(-1)) + 1e-9
    return a * (a - 1) / b


def ball(p, c, r):
    return np.sqrt(((p - np.asarray(c, F)) ** 2).sum(-1)) - r


def cone(p, a, b, ra, rb):
    """from ball a to ball b"""
    a, b = np.asarray(a, F), np.asarray(b, F)
    ba, pa = b - a, p - a
    l = float(np.sqrt((ba * ba).sum()))
    t = (pa @ ba) / (l * l)
    # the closest point slides a little, because the sides are not parallel
    s = (ra - rb) / l
    d = np.sqrt(np.maximum(((pa - t[..., None] * ba) ** 2).sum(-1), 0))
    t = np.clip(t - d * s / l / np.sqrt(max(1 - s * s, 1e-4)), 0, 1)
    return np.sqrt(((pa - t[..., None] * ba) ** 2).sum(-1)) - (ra + (rb - ra) * t)


def join(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def cut(a, b, k):
    """a without b"""
    h = np.clip(0.5 - 0.5 * (a + b) / k, 0, 1)
    return a * (1 - h) - b * h + k * h * (1 - h)


def both(a, b, k):
    return -join(-a, -b, k)


def mirror(p):
    """the right half is the left half in a mirror"""
    q = p.copy()
    q[..., 0] = np.abs(q[..., 0])
    return q


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def near(p, c, r, soft=0.5):
    """1 close to c, 0 far away. r: one or three sizes"""
    q = (p - np.asarray(c, F)) / np.asarray(r, F)
    d = np.sqrt((q * q).sum(-1))
    return 1 - smooth(1 - soft, 1 + soft, d)


def run(f, p, n=400_000):
    parts = [p[i : i + n] for i in range(0, len(p), n)]
    with ThreadPoolExecutor(4) as ex:
        return np.concatenate(list(ex.map(f, parts)))


def surface(f, lo, hi, step):
    """formula -> corners and triangles"""
    from skimage.measure import marching_cubes

    ax = [np.arange(a, b + step, step, dtype=F) for a, b in zip(lo, hi)]
    g = np.stack(np.meshgrid(*ax, indexing="ij"), -1).reshape(-1, 3)
    v = run(f, g).reshape([len(a) for a in ax])
    q, t, _, _ = marching_cubes(v, 0.0, spacing=(step,) * 3)
    return q + np.asarray(lo, F), t[:, ::-1]


def slope(f, p, e=1e-4):
    d = np.eye(3, dtype=F) * e
    g = np.stack([run(f, p + d[i]) - run(f, p - d[i]) for i in range(3)], -1)
    return g / (np.linalg.norm(g, axis=-1, keepdims=True) + 1e-12)


def settle(f, p, n=3):
    """push points onto the surface"""
    for _ in range(n):
        p = p - slope(f, p) * run(f, p)[:, None]
    return p.astype(F)
