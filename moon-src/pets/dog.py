"""The Alaskan puppy: a fluffy cream cloud with a short snout, a happy open mouth and a blue scarf."""
import numpy as np
from clay import *

NAME = "dog"
BOX = ([-0.22, -0.38, -0.008], [0.22, 0.40, 0.62])
STEP = 0.0040
FACES = 6200
PIC = 640
H = np.array([0, -0.165, 0.385], F)  # middle of the head
HS = 1.13  # a puppy has a big head
SWELL = (H, 0.165, 1.55)
EYE = dict(at=[0.0430, -0.0700, 0.0205], r=0.0212)
JAW = np.array([0, -0.030, -0.036], F)  # where the lower jaw turns


def H_(p):
    """seen from the middle of the head, right half folded onto the left"""
    return (mirror(p) - H) / HS


def skull(q):
    d = ell(q, [0, 0.004, 0.018], [0.098, 0.094, 0.088])
    d = join(d, ell(q, [0.052, -0.022, -0.018], [0.052, 0.054, 0.048]), 0.04)  # cheeks
    d = join(d, ell(q, [0.030, -0.058, 0.046], [0.030, 0.026, 0.022]), 0.03)  # brows
    # snout: short and broad
    d = join(d, cone(q, [0, -0.070, 0.000], [0, -0.128, -0.008], 0.0400, 0.0275), 0.022)
    d = join(d, ell(q, [0.0165, -0.1210, -0.0170], [0.0225, 0.0250, 0.0190]), 0.012)
    d = cut(d, ell(q, [0.0430, -0.1010, 0.0250], [0.0216, 0.0186, 0.0182]), 0.014)
    # room for the nose
    return cut(d, ell(q, [0, -0.1530, 0.0030], [0.0190, 0.0130, 0.0100]), 0.004)


def mouth(q):
    """the hollow behind the tongue: a wide open smile"""
    d = cone(q * np.array([0.80, 1, 1], F), [0, -0.150, -0.0560], [0, -0.062, -0.0500], 0.0235, 0.0190)
    d = join(d, ell(q, [0.0290, -0.0880, -0.0385], [0.0170, 0.0340, 0.0120], rot(rx=14)), 0.014)
    return d * 0.9


def jaw(q):
    d = cone(q, [0, -0.046, -0.0740], [0, -0.104, -0.0965], 0.0290, 0.0190)
    return join(d, ell(q, [0.0125, -0.0980, -0.0915], [0.0180, 0.0270, 0.0130]), 0.012)


def head(q):
    d = cut(skull(q), mouth(q), 0.005)
    return join(d, cut(jaw(q), mouth(q), 0.005), 0.007)


def paw(q, x, y, r=1.0):
    d = ell(q, [x, y, 0.0270], [0.0400 * r, 0.0500 * r, 0.0280])
    for dx, dy in [(-0.0255, -0.0290), (-0.0092, -0.0420), (0.0092, -0.0420), (0.0255, -0.0290)]:
        d = join(d, ball(q, [x + dx * r, y + dy * r, 0.0185], 0.0168), 0.007)
    return d


def body(q):
    d = cone(q, [0, -0.115, 0.330], [0, -0.070, 0.235], 0.072, 0.092)  # neck
    d = join(d, ell(q, [0, -0.070, 0.205], [0.096, 0.102, 0.104]), 0.05)
    d = join(d, ell(q, [0, 0.050, 0.200], [0.094, 0.130, 0.088]), 0.05)
    d = join(d, ell(q, [0, 0.140, 0.200], [0.096, 0.088, 0.092]), 0.05)
    d = join(d, cone(q, [0.062, -0.085, 0.180], [0.0660, -0.090, 0.045], 0.0500, 0.0350), 0.03)
    d = join(d, paw(q, 0.0670, -0.1050), 0.018)
    d = join(d, ell(q, [0.074, 0.135, 0.150], [0.042, 0.072, 0.072]), 0.03)
    d = join(d, cone(q, [0.076, 0.172, 0.100], [0.0740, 0.160, 0.040], 0.0400, 0.0320), 0.022)
    d = join(d, paw(q, 0.0740, 0.1320, 1.03), 0.020)
    return d


# the tail rolls up over the back
TAIL = [([0, 0.205, 0.245], 0.032), ([0, 0.250, 0.300], 0.034), ([0, 0.252, 0.362], 0.036), ([0.010, 0.205, 0.402], 0.034), ([0.024, 0.150, 0.396], 0.026)]


def tail(p):
    d = None
    for (a, ra), (b, rb) in zip(TAIL, TAIL[1:]):
        c = cone(p, a, b, ra, rb)
        d = c if d is None else join(d, c, 0.02)
    return d


def shape(p):
    q = mirror(p)
    d = join(head((q - H) / HS) * HS, body(q), 0.035)
    return join(d, tail(p), 0.02)


# ears: soft flaps that hang to the side. what one sees is their furry back
def _axes(z, y):
    z = np.array(z, F) / np.linalg.norm(z)
    y = np.array(y, F) - z * (z @ np.array(y, F))
    y = y / np.linalg.norm(y)
    return np.stack([np.cross(y, z), y, z], 1).astype(F)


EAR_AT = np.array([0.0600, 0.004, 0.0800], F)
EAR = _axes([0.90, -0.16, -0.10], [0.15, -0.62, 0.78])
LEAF = ([0, 0.0], [-0.004, 0.0480], 0.0400, 0.0170)


def ear(p):
    e = ((p - H) / HS - EAR_AT) @ EAR
    x, y, z = e.T
    d = cone(np.stack([x, z], 1), *LEAF)
    t = 0.0042
    c = y + 4.0 * x * x + 6.5 * np.maximum(z - 0.018, 0) ** 2
    return (np.sqrt(np.maximum(d + t, 0) ** 2 + c * c) - t) * HS * 0.8


def _bones():
    h = lambda x, y, z: tuple(float(k) for k in (H + HS * np.array([x, y, z], F)))
    b = dict(
        hip=(None, (0, 0.150, 0.200), (0, 0.070, 0.202)),
        chest=("hip", (0, 0.045, 0.205), (0, -0.060, 0.215)),
        neck=("chest", (0, -0.070, 0.245), (0, -0.112, 0.320)),
        head=("neck", (0, -0.120, 0.335), h(0, 0.004, 0.080)),
        jaw=("head", h(*JAW), h(0, -0.110, -0.092)),
        tongue=("jaw", h(0, -0.070, -0.074), h(0, -0.130, -0.084)),
    )
    for s, x in (("L", 1), ("R", -1)):
        b["ear" + s] = ("head", h(x * 0.064, 0.003, 0.080), h(x * 0.112, -0.005, 0.070))
    for i in range(4):
        b[f"tail{i + 1}"] = (f"tail{i}" if i else "hip", tuple(TAIL[i][0]), tuple(TAIL[i + 1][0]))
    for s, x in (("L", 1), ("R", -1)):
        b["fa" + s] = ("chest", (x * 0.062, -0.080, 0.190), (x * 0.0650, -0.088, 0.108))
        b["fb" + s] = ("fa" + s, (x * 0.0650, -0.088, 0.108), (x * 0.0665, -0.090, 0.040))
        b["fc" + s] = ("fb" + s, (x * 0.0665, -0.090, 0.040), (x * 0.0670, -0.142, 0.020))
        b["ha" + s] = ("hip", (x * 0.070, 0.135, 0.180), (x * 0.0760, 0.168, 0.105))
        b["hb" + s] = ("ha" + s, (x * 0.0760, 0.168, 0.105), (x * 0.0740, 0.158, 0.040))
        b["hc" + s] = ("hb" + s, (x * 0.0740, 0.158, 0.040), (x * 0.0740, 0.090, 0.020))
    return b


BONES = _bones()


def _ears(v, names):
    e = (H_(v) - EAR_AT) @ EAR
    k = smooth(0.004, 0.026, e[:, 2])
    w = np.zeros((len(v), len(names)), F)
    w[:, names.index("head")] = 1 - k
    w[v[:, 0] > 0, names.index("earL")] = k[v[:, 0] > 0]
    w[v[:, 0] < 0, names.index("earR")] = k[v[:, 0] < 0]
    return w


PARTS = [dict(name="ears", shape=ear, half=True, box=(H + np.array([0.004, -0.095, -0.020], F), H + np.array([0.200, 0.090, 0.175], F)), step=0.0020, faces=420, pull=_ears)]


def pull(v, w, names):
    """the chin belongs to the jaw, the lips to the head, and nothing pulls at the tongue"""
    q = H_(v)
    j, h, t = names.index("jaw"), names.index("head"), names.index("tongue")
    s = w[:, j] + w[:, h] + w[:, t]
    k = smooth(0.006, -0.006, jaw(q) - skull(q)) * smooth(-0.036, -0.060, q[:, 1]) * smooth(-0.046, -0.062, q[:, 2])
    k = k * smooth(0.150, 0.118, np.linalg.norm(q, axis=1))
    w[:, t] = 0
    w[:, j] = s * k
    w[:, h] = s * (1 - k)
    return w


# the scarf lies round the neck, with a corner in front. t: how far down, a: which way (0 is the front)
TOP = np.array([0, -0.118, 0.318], F)
DOWN = np.array([0, 0.30, -0.954], F)


def around(p):
    d = p - TOP
    t = d @ DOWN
    r = d - t[:, None] * DOWN
    u = np.array([0, -0.954, -0.30], F)
    return t, np.arctan2(r[:, 0], r @ u)


def fall(a):
    """how long the cloth is on each side"""
    a = np.abs(a)
    return 0.030 + 0.082 * np.clip(1 - a / 1.15, 0, 1) ** 1.15


def covered(p):
    t, a = around(p)
    return smooth(-0.004, 0.006, t) * smooth(0.003, -0.009, t - fall(a))


def hair(v, n, part):
    p = mirror(v)
    q = H_(v)
    x, y, z = q.T
    X, Y, Z = p.T
    L = np.full(len(p), 0.048, F)
    isHead = 1 - smooth(0.105, 0.150, np.linalg.norm(q / np.array([1.05, 1, 1], F), axis=1))
    L = L + (0.026 - L) * isHead
    # a lion's mane round the face
    L = L + (0.060 - L) * near(q, [0.095, 0.006, -0.036], [0.055, 0.060, 0.065], 0.7) * isHead
    # snout and the skin round the eyes are short
    L = L + (0.0062 - L) * near(q, [0, -0.118, -0.010], [0.050, 0.050, 0.048], 0.35)
    L = L + (0.0075 - L) * near(q, [0.036, -0.078, 0.026], [0.032, 0.036, 0.030], 0.4)
    L = L + (0.0100 - L) * near(q, [0, -0.085, 0.048], [0.034, 0.040, 0.036], 0.5)
    L = L * (1 - 0.80 * near(q, np.array(EYE["at"]) + [0, -0.010, 0], [0.0255, 0.028, 0.0245], 0.3))
    L = L + (0.0085 - L) * near(q, [0, -0.095, -0.092], [0.034, 0.044, 0.024], 0.45)
    # nothing grows inside the mouth or on the nose
    L = np.where(mouth(q) < 0.0016, 0.0004, L)
    L = L * (1 - 0.97 * near(q, [0, -0.146, 0.004], [0.0215, 0.022, 0.0135], 0.25))
    L = L * (1 - 0.90 * near(q, [0, -0.116, -0.080], [0.0190, 0.026, 0.0130], 0.35))
    B = 1 - isHead
    L = L + (0.070 - L) * near(p, [0, -0.170, 0.225], [0.095, 0.080, 0.095], 0.6) * B  # chest
    L = L + (0.060 - L) * near(p, [0, 0.050, 0.110], [0.090, 0.150, 0.045], 0.6) * B  # belly
    L = L + (0.034 - L) * smooth(0.130, 0.075, Z)
    L = L + (0.012 - L) * smooth(0.056, 0.024, Z)
    t = 1 - smooth(0.0, 0.03, tail(v))
    t = t * smooth(0.195, 0.235, np.maximum(Y, (Z - 0.10)))
    L = L + (0.078 - L) * t
    L = L + (0.010 - L) * covered(v) * (1 - near(q, [0, 0, 0], [0.128, 0.128, 0.110], 0.08))
    # which way
    C = np.zeros_like(v)
    C[:, 1] = 0.55
    C[:, 2] = -0.55
    o = q - np.array([0, -0.150, -0.004], F)
    o = o / (np.linalg.norm(o, axis=1, keepdims=True) + 1e-6)
    o[:, 0] *= np.where(v[:, 0] < 0, -1, 1)
    o[:, 2] -= 0.35 * smooth(0.02, -0.06, z)
    C = C + (o * 0.9 - C) * isHead[:, None]
    g = (smooth(0.150, 0.090, Z) * B)[:, None]
    C = C + (np.array([0, 0.12, -0.80], F) - C) * g
    # tail: along the roll, and away from it
    a = np.array([k[0] for k in TAIL], F)
    d = np.stack([np.linalg.norm(v - k, axis=1) for k in a], 1)
    way = np.stack([a[min(i + 1, 4)] - a[max(i - 1, 0)] for i in range(5)])
    way /= np.linalg.norm(way, axis=1, keepdims=True)
    u = np.exp(-((d / 0.05) ** 2))
    way = (u @ way) / (u.sum(1, keepdims=True) + 1e-6)
    C = C + (way * 0.75 - C) * t[:, None]
    k = part == 1
    if k.any():
        e = (q[k] - EAR_AT) @ EAR
        sx = np.where(v[k, 0] < 0, -1, 1)
        m = np.stack([sx, sx * 0 + 1, sx * 0 + 1], 1)
        front = smooth(-0.1, 0.5, -((n[k] * m) @ EAR)[:, 1])
        L[k] = 0.0260 - 0.0140 * front
        C[k] = (EAR.T[2] * 0.62 + EAR.T[0] * np.clip(e[:, 0] / 0.03, -1, 1)[:, None] * 0.5) * m
    return L, C


def paint(v, n, part):
    p = mirror(v)
    q = H_(v)
    x, y, z = q.T
    X, Y, Z = p.T
    c = lambda h: np.array([int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)], F)
    cream, white, tan, pale, brown = c("eee1cd"), c("fdf8f0"), c("ad9177"), c("d6c0a4"), c("7d6250")
    col = np.repeat(cream[None], len(p), 0)

    def on(k, a):
        nonlocal col
        col = col + (k - col) * np.clip(a, 0, 1)[:, None]

    isHead = 1 - smooth(0.115, 0.155, np.linalg.norm(q, axis=1))
    B = 1 - isHead
    up = np.clip(n[:, 2] * 0.5 + 0.5, 0, 1)
    on(pale, B * smooth(0.50, 0.85, up) * 0.85)
    on(tan, B * smooth(0.70, 1.0, up) * smooth(-0.10, 0.0, Y) * 0.62)
    on(white, B * smooth(0.45, 0.15, up) * 0.8)
    on(white, B * near(p, [0, -0.170, 0.220], [0.090, 0.090, 0.110], 0.6) * 0.75)
    on(white, smooth(0.110, 0.050, Z) * 0.8)
    t = 1 - smooth(0.0, 0.03, tail(v))
    t = t * smooth(0.195, 0.235, np.maximum(Y, (Z - 0.10)))
    on(tan, t * smooth(0.2, 0.9, n[:, 1]) * 0.55)
    on(white, t * smooth(0.215, 0.15, Y) * 0.8)
    # the mask of a malamute: a warm cap with a point between the eyes, white brows, white face
    on(white, isHead * 0.75)
    cap = smooth(0.022, 0.050, z + 0.010 * smooth(0.02, 0.0, x) - 0.20 * np.maximum(x - 0.055, 0) + 0.10 * np.maximum(y + 0.02, 0))
    on(tan, isHead * cap * 0.80)
    on(tan, isHead * near(q, [0, -0.080, 0.050], [0.0095, 0.040, 0.026], 0.7) * 0.55)
    on(white, isHead * near(q, [0.0285, -0.074, 0.0480], [0.0170, 0.030, 0.0130], 0.75) * 0.80)
    on(white, isHead * near(q, [0.0215, -0.082, 0.0300], [0.0110, 0.030, 0.0200], 0.75) * 0.75)
    on(tan, isHead * near(q, [0.078, -0.045, 0.030], [0.026, 0.040, 0.026], 0.6) * 0.45)
    r = np.linalg.norm((q - EYE["at"])[:, [0, 2]], axis=1)
    f = isHead * smooth(-0.050, -0.068, y)
    on(c("5a3d2c"), f * smooth(0.0186, 0.0164, r) * 0.90)
    on(brown, f * near(q, [0.0290, -0.080, 0.0170], [0.0075, 0.02, 0.0045], 0.6) * 0.55)
    # lips and the inside of the mouth
    m = mouth(q)
    on(c("4a2f2b"), isHead * smooth(0.0036, 0.0018, m) * smooth(-0.030, -0.050, y))
    on(c("7d3a3c"), isHead * smooth(0.0010, -0.0004, m) * smooth(-0.030, -0.050, y))
    # whisker dots
    for zz, xs in ((-0.0120, (0.0215, 0.0285, 0.0350)), (-0.0190, (0.0240, 0.0315))):
        for xx in xs:
            on(brown, f * smooth(-0.085, -0.10, y) * np.exp(-(((x - xx) ** 2 + (z - zz) ** 2) / 0.0012**2)) * 0.5)
    k = part == 1
    if k.any():
        e = (q[k] - EAR_AT) @ EAR
        sx = np.where(v[k, 0] < 0, -1, 1)
        front = smooth(-0.15, 0.35, -((n[k] * np.stack([sx, sx * 0 + 1, sx * 0 + 1], 1)) @ EAR)[:, 1])[:, None]
        d = cone(e[:, [0, 2]], *LEAF)
        rim = smooth(-0.014, 0.001, d)[:, None]
        back = tan + (c("8f6f55") - tan) * smooth(0.0, 0.06, e[:, 2])[:, None] * 0.6
        back = back + (pale - back) * rim * 0.35
        inn = c("e3bfa8") + (white - c("e3bfa8")) * np.clip(near(e, [-0.012, 0, 0.004], [0.026, 0.03, 0.028], 0.7)[:, None] + rim * 0.4, 0, 1)
        col[k] = back + (inn - back) * front
    w = np.sin(v[:, 0] * 47 + v[:, 2] * 31) * np.sin(v[:, 1] * 39 - v[:, 2] * 23) + 0.6 * np.sin(v[:, 0] * 97 - v[:, 1] * 73 + 2) * np.sin(v[:, 2] * 88)
    return np.clip(col * (1 + 0.035 * w[:, None]), 0, 1)


def nose(p):
    q = H_(p)
    d = ell(q, [0, -0.1425, 0.0070], [0.0215, 0.0150, 0.0118])
    d = join(d, ell(q, [0, -0.1470, -0.0035], [0.0125, 0.0100, 0.0105]), 0.010)
    d = join(d, ell(q, [0.0115, -0.1470, 0.0020], [0.0095, 0.0100, 0.0085]), 0.006)
    d = cut(d, ell(q, [0.0128, -0.1585, -0.0005], [0.0046, 0.0070, 0.0026], rot(ry=-32)), 0.0022)
    return d * HS


def tongue(p):
    q = H_(p)
    x, y, z = q.T
    # wide and flat: along the lower jaw, over the lip, and a little down
    s = np.array([0.40, 1, 1], F)
    c = cone(q * s, [0, -0.058, -0.0660], [0, -0.108, -0.0715], 0.0085, 0.0090)
    c = join(c, cone(q * s, [0, -0.108, -0.0715], [0, -0.1255, -0.0800], 0.0090, 0.0084), 0.010)
    c = join(c, cone(q * s, [0, -0.1255, -0.0800], [0, -0.1325, -0.0930], 0.0084, 0.0074), 0.010)
    c = c + 0.0020 * np.exp(-((x / 0.0024) ** 2)) * smooth(-0.095, -0.080, z)
    return c * 0.7 * HS


def fangs(p):
    return cone(H_(p), [0.0225, -0.1280, -0.0300], [0.0222, -0.1300, -0.0405], 0.0032, 0.0009) * HS


def scarf():
    """a cloth laid over the fur: rows go down, columns go round"""
    nu, nv = 97, 13
    a = np.linspace(-np.pi, np.pi, nu)
    A, K = np.meshgrid(a, np.linspace(0, 1, nv), indexing="ij")
    A, K = A.ravel(), K.ravel()
    T = K * fall(A)
    u, w = np.array([0, -0.954, -0.30], F), np.array([1, 0, 0], F)
    way = np.sin(A)[:, None] * w + np.cos(A)[:, None] * u
    c = TOP + T[:, None] * DOWN
    lift = 0.021 + 0.0035 * np.sin(A * 11 + 0.8) * (1 - 0.6 * K) + 0.004 * np.sin(A * 3 + 2) + 0.004 * (1 - K) ** 2
    lo, hi = np.full(len(A), 0.02), np.full(len(A), 0.26)
    for _ in range(26):
        m = (lo + hi) / 2
        out = run(lambda k: body(mirror(k)), (c + way * m[:, None]).astype(F)) > lift
        hi, lo = np.where(out, m, hi), np.where(out, lo, m)
    v = (c + way * hi[:, None]).reshape(nu, nv, 3)
    v = (v + 0.5 * (np.roll(v[:-1], 1, 0)[np.r_[0 : nu - 1, 0]] + np.roll(v[:-1], -1, 0)[np.r_[0 : nu - 1, 0]])) / 2
    du = np.gradient(v, axis=0)
    dv = np.gradient(v, axis=1)
    n = np.cross(dv, du)
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    n *= np.sign((n.reshape(-1, 3) * way).sum(1).mean())
    f = []
    for i in range(nu - 1):
        for j in range(nv - 1):
            p = i * nv + j
            f += [[p, p + 1, p + nv], [p + nv, p + 1, p + nv + 1]]
    # place on the cloth, in a square of 60 cm. the second number also tells how close the lower edge is
    uv = np.stack([0.5 + A * 0.125 / 0.6, np.clip(K, 0, 1)], 1)
    return dict(v=v.reshape(-1, 3).astype(F), n=n.reshape(-1, 3).astype(F), f=np.array(f), col=np.repeat(np.array([[0.62, 0.72, 0.80]], F), nu * nv, 0), uv=uv)


def solids():
    out = {}
    at = lambda *a: H + HS * np.array(a, F)
    v, f = surface(nose, at(-0.028, -0.166, -0.022), at(0.028, -0.120, 0.024), 0.0021)
    q = (v - H) / HS
    a, b = np.array([0.42, 0.290, 0.255], F), np.array([0.16, 0.095, 0.085], F)
    h = np.exp(-((np.abs(q[:, 0]) - 0.0128) ** 2 + (q[:, 2] + 0.0005) ** 2) / 0.0042**2) * smooth(-0.146, -0.150, q[:, 1])
    k = np.clip(h + 0.5 * smooth(-0.004, -0.012, q[:, 2]) + 0.35 * np.exp(-((q[:, 0] / 0.0011) ** 2)) * smooth(0.002, -0.004, q[:, 2]), 0, 1)
    out["nose"] = dict(v=v, n=slope(nose, v, 3e-4), f=f, bone="head", col=a + (b - a) * k[:, None])
    v, f = surface(tongue, at(-0.036, -0.154, -0.112), at(0.036, -0.040, -0.046), 0.0036)
    q = (v - H) / HS
    a, b = np.array([0.95, 0.56, 0.58], F), np.array([0.83, 0.40, 0.44], F)
    k = np.clip(np.exp(-((q[:, 0] / 0.0030) ** 2)) * 0.7 + smooth(-0.100, -0.070, q[:, 1]) * 0.9, 0, 1)
    out["tongue"] = dict(v=v, n=slope(tongue, v, 4e-4), f=f, bone="tongue", col=a + (b - a) * k[:, None])
    v, f = surface(fangs, at(-0.032, -0.140, -0.046), at(0.032, -0.100, -0.024), 0.0014)
    out["fangs"] = dict(v=v, n=slope(fangs, v, 2e-4), f=f, bone="head", col=np.repeat(np.array([[0.97, 0.95, 0.90]], F), len(v), 0))
    out["scarf"] = scarf()
    return out


def more(turn):
    h = lambda x: [round(float(k), 5) for k in turn(np.array(x, F) * HS + H)]
    d = lambda x: [round(float(k), 3) for k in turn(np.array(x, F))]
    W = []
    for x, z, dx, dz, l, b in [
        (0.0260, -0.0110, 0.90, 0.12, 0.070, -0.30),
        (0.0310, -0.0140, 0.95, 0.00, 0.080, -0.34),
        (0.0280, -0.0190, 0.94, -0.14, 0.074, -0.30),
        (0.0330, -0.0210, 0.92, -0.26, 0.060, -0.26),
    ]:
        W.append([h([x, -0.1160, z]), d([dx, -0.34, dz]), l, d([0.0, 0.42, b])])
    return dict(eye=[h(EYE["at"]), EYE["r"] * HS], head=h([0, 0, 0]), whisker=W)
