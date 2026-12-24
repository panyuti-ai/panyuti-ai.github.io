"""Mocha, a golden kitten: a big round head on a small round body."""
import numpy as np
from clay import *

NAME = "mocha"
BOX = ([-0.135, -0.20, -0.006], [0.135, 0.245, 0.31])
STEP = 0.0024
FACES = 5400
PIC = 512
H = np.array([0, -0.082, 0.196], F)  # middle of the head
SWELL = (H, 0.105, 1.35)
EYE = dict(at=[0.0368, -0.0462, -0.003], r=0.0215)


def head(q):
    """q: seen from the middle of the head, right half folded onto the left"""
    d = ell(q, [0, 0.004, 0.012], [0.083, 0.074, 0.070])
    d = join(d, ell(q, [0.041, -0.018, -0.022], [0.046, 0.043, 0.036]), 0.03)
    d = join(d, ell(q, [0, -0.022, 0.028], [0.060, 0.046, 0.044]), 0.02)
    d = join(d, cone(q, [0, -0.057, 0.005], [0, -0.0715, -0.0175], 0.0135, 0.0095), 0.014)
    d = cut(d, ell(q, [0.0375, -0.0790, -0.002], [0.0230, 0.0185, 0.0215]), 0.012)
    d = join(d, ell(q, [0.0125, -0.0640, -0.0325], [0.0180, 0.0155, 0.0135]), 0.009)
    d = join(d, ell(q, [0, -0.0570, -0.0465], [0.0160, 0.0150, 0.0100]), 0.007)
    return d


EAR_AT = np.array([0.0565, 0.006, 0.0555], F)
EAR = rot(ry=31) @ rot(rx=-4) @ rot(rz=20)
LEAF = ([0, -0.006], [-0.0010, 0.0225], 0.0250, 0.0105)  # its outline: a big ball below, a small one on top


def ear(p):
    """a rounded triangle of felt, bent like a small cup"""
    e = (p - H - EAR_AT) @ EAR
    x, y, z = e.T
    d = cone(e[:, [0, 2]], *LEAF)
    t = 0.0021 - 0.0007 * smooth(0.0, 0.040, z)
    c = y + 6.0 * x * x + 2.0 * np.maximum(z, 0) ** 2 - 0.0030
    return np.sqrt(np.maximum(d + t, 0) ** 2 + c * c) - t


def paw(q, x, y, r=1.0):
    d = ell(q, [x, y, 0.0145], [0.0205 * r, 0.0255 * r, 0.0150])
    for dx, dy in [(-0.0135, -0.0150), (-0.0048, -0.0215), (0.0048, -0.0215), (0.0135, -0.0150)]:
        d = join(d, ball(q, [x + dx * r, y + dy * r, 0.0098], 0.0088), 0.0035)
    return d


def body(q):
    d = cone(q, [0, -0.062, 0.152], [0, -0.030, 0.110], 0.046, 0.051)
    d = join(d, ell(q, [0, -0.026, 0.098], [0.054, 0.054, 0.052]), 0.03)
    d = join(d, ell(q, [0, 0.030, 0.092], [0.059, 0.072, 0.051]), 0.03)
    d = join(d, ell(q, [0, 0.078, 0.094], [0.057, 0.050, 0.053]), 0.03)
    # legs
    d = join(d, cone(q, [0.035, -0.040, 0.078], [0.0370, -0.044, 0.022], 0.0250, 0.0180), 0.016)
    d = join(d, paw(q, 0.0375, -0.0520), 0.010)
    d = join(d, ell(q, [0.044, 0.074, 0.068], [0.0235, 0.040, 0.037]), 0.016)
    d = join(d, cone(q, [0.045, 0.092, 0.045], [0.0430, 0.088, 0.019], 0.0205, 0.0165), 0.012)
    d = join(d, paw(q, 0.0430, 0.0720, 1.04), 0.011)
    return d


TAIL = [([0, 0.112, 0.112], 0.0170), ([0, 0.140, 0.126], 0.0150), ([0, 0.160, 0.150], 0.0132), ([0, 0.168, 0.178], 0.0112), ([0, 0.166, 0.202], 0.0080)]


def tail(q):
    d = None
    for (a, ra), (b, rb) in zip(TAIL, TAIL[1:]):
        c = cone(q, a, b, ra, rb)
        d = c if d is None else join(d, c, 0.012)
    return d


def shape(p):
    q = mirror(p)
    h = q - H
    d = join(head(h), body(q), 0.022)
    return join(d, tail(q), 0.012)


# name: (parent, where it turns, where it points)
def _bones():
    h = lambda x, y, z: tuple(float(k) for k in (H + np.array([x, y, z], F)))
    b = dict(
        hip=(None, (0, 0.085, 0.092), (0, 0.040, 0.094)),
        chest=("hip", (0, 0.030, 0.095), (0, -0.030, 0.102)),
        neck=("chest", (0, -0.034, 0.112), (0, -0.056, 0.140)),
        head=("neck", (0, -0.060, 0.148), h(0, 0.004, 0.066)),
    )
    for s, x in (("L", 1), ("R", -1)):
        b["ear" + s] = ("head", h(x * 0.056, 0.004, 0.054), h(x * 0.082, 0.010, 0.092))
    for i in range(4):
        b[f"tail{i + 1}"] = (f"tail{i}" if i else "hip", tuple(TAIL[i][0]), tuple(TAIL[i + 1][0]))
    for s, x in (("L", 1), ("R", -1)):
        b["fa" + s] = ("chest", (x * 0.034, -0.038, 0.086), (x * 0.0360, -0.043, 0.048))
        b["fb" + s] = ("fa" + s, (x * 0.0360, -0.043, 0.048), (x * 0.0370, -0.044, 0.019))
        b["fc" + s] = ("fb" + s, (x * 0.0370, -0.044, 0.019), (x * 0.0375, -0.070, 0.010))
        b["ha" + s] = ("hip", (x * 0.040, 0.076, 0.084), (x * 0.0445, 0.090, 0.048))
        b["hb" + s] = ("ha" + s, (x * 0.0445, 0.090, 0.048), (x * 0.0430, 0.086, 0.019))
        b["hc" + s] = ("hb" + s, (x * 0.0430, 0.086, 0.019), (x * 0.0430, 0.050, 0.010))
    return b


BONES = _bones()


def _ears(v, names):
    e = (mirror(v) - H - EAR_AT) @ EAR
    k = smooth(0.000, 0.018, e[:, 2])
    w = np.zeros((len(v), len(names)), F)
    w[:, names.index("head")] = 1 - k
    w[v[:, 0] > 0, names.index("earL")] = k[v[:, 0] > 0]
    w[v[:, 0] < 0, names.index("earR")] = k[v[:, 0] < 0]
    return w


PARTS = [dict(name="ears", shape=ear, half=True, box=(H + np.array([0.010, -0.040, 0.008], F), H + np.array([0.130, 0.050, 0.122], F)), step=0.0012, faces=460, pull=_ears)]


def hair(v, n, part):
    """how long (metres) and which way"""
    p = mirror(v)
    q = p - H
    x, y, z = q.T
    L = np.full(len(p), 0.0150, F)
    isHead = 1 - smooth(0.085, 0.112, np.linalg.norm(q / np.array([1, 1, 0.95], F), axis=1))
    face = smooth(-0.010, -0.052, y) * isHead
    # the face is short, the cheeks and the forehead are fluffy
    L = L + (0.0115 - L) * isHead
    L = L + (0.0185 - L) * near(q, [0.072, 0.004, -0.030], [0.040, 0.050, 0.040]) * isHead
    L = L + (0.0052 - L) * near(q, [0, -0.062, 0.010], [0.030, 0.030, 0.045]) * isHead
    L = L * (1 - 0.80 * near(q, EYE["at"] + np.array([0, -0.012, 0], F), [0.0300, 0.030, 0.0290], 0.32))
    L = L * (1 - 0.66 * near(q, [0.010, -0.066, -0.034], [0.026, 0.026, 0.020], 0.4))
    L = L * (1 - 0.94 * near(q, [0, -0.079, -0.0205], [0.0090, 0.014, 0.0075], 0.35))
    L = L + (0.0055 - L) * near(q, [0, -0.056, -0.052], [0.020, 0.024, 0.010])
    L = L * (1 - 0.55 * near(q, [0.006, -0.071, -0.036], [0.018, 0.020, 0.0075], 0.5))
    # body
    X, Y, Z = p.T
    L = L + (0.0200 - L) * near(p, [0, -0.080, 0.105], [0.050, 0.050, 0.050]) * (1 - isHead)
    L = L + (0.0190 - L) * near(p, [0, 0.030, 0.045], [0.055, 0.080, 0.030]) * (1 - isHead)
    L = L + (0.0115 - L) * smooth(0.056, 0.034, Z)
    L = L + (0.0050 - L) * smooth(0.026, 0.012, Z)
    L = L + (0.0180 - L) * smooth(0.112, 0.140, Y)
    L = L + (0.0110 - L) * smooth(0.112, 0.140, Y) * smooth(0.170, 0.205, Z)
    # which way: from the nose to the back, down on the sides, up on the tail
    C = np.zeros_like(v)
    C[:, 1] = 0.75
    C[:, 2] = -0.35
    # on the face hair runs away from the nose
    o = q - np.array([0, -0.085, -0.014], F)
    o = o / (np.linalg.norm(o, axis=1, keepdims=True) + 1e-6)
    o[:, 0] *= np.where(v[:, 0] < 0, -1, 1)
    C = C + (o * 0.95 - C) * isHead[:, None]
    # tail hair lies along the tail
    t = smooth(0.118, 0.140, Y)[:, None]
    C = C + (np.array([0, 0.35, 0.8], F) - C) * t
    # legs: down
    g = (smooth(0.070, 0.045, Z) * (1 - isHead))[:, None]
    C = C + (np.array([0, 0.10, -0.80], F) - C) * g
    # ears: velvet outside, and at the bottom inside long soft hair that comes forward
    k = part == 1
    if k.any():
        e = (q[k] - EAR_AT) @ EAR
        sx = np.where(v[k, 0] < 0, -1, 1)
        nn = n[k] * np.stack([sx, sx * 0 + 1, sx * 0 + 1], 1)
        front = smooth(-0.1, 0.5, -(nn @ EAR)[:, 1])
        tuft = front * near(e, [-0.014, 0, 0.006], [0.016, 0.02, 0.018], 0.6)
        L[k] = 0.0060 - 0.0034 * front + 0.0135 * tuft
        up = EAR.T[2] * 0.8 * (1 - tuft)[:, None] + (EAR.T[0] * 0.55 + EAR.T[2] * 0.35 - EAR.T[1] * 0.3) * tuft[:, None]
        C[k] = up * np.stack([sx, sx * 0 + 1, sx * 0 + 1], 1)
    return L, C


def paint(v, n, part):
    """the colour of the hair, as the eye sees it (sRGB)"""
    p = mirror(v)
    q = p - H
    x, y, z = q.T
    c = lambda h: np.array([int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)], F)
    gold, light, cream, grey, brown, dark = c("cba680"), c("e3ccac"), c("f6eee4"), c("8c7f75"), c("8f7257"), c("574942")
    col = np.repeat(gold[None], len(p), 0)

    def on(k, a):
        nonlocal col
        col = col + (k - col) * np.clip(a, 0, 1)[:, None]

    X, Y, Z = p.T
    isHead = 1 - smooth(0.088, 0.112, np.linalg.norm(q / np.array([1, 1, 0.95], F), axis=1))
    B = 1 - isHead
    # back: grey and brown on top, golden sides, cream below
    up = np.clip(n[:, 2] * 0.5 + 0.5, 0, 1)
    on(light, B * 0.55)
    on(gold, B * smooth(0.45, 0.75, up) * 0.75)
    on(grey, B * smooth(0.62, 0.98, up) * 0.78)
    on(cream, B * smooth(0.42, 0.10, up) * 0.95)
    on(cream, B * near(p, [0, -0.085, 0.095], [0.044, 0.045, 0.060]) * 0.92)
    # soft rings on the legs, light paws
    on(light, smooth(0.075, 0.045, Z) * B * 0.7)
    on(brown, B * np.exp(-(((Z - 0.047) / 0.0045) ** 2)) * smooth(-0.2, 0.5, n[:, 0] * np.where(v[:, 0] < 0, -1, 1) - n[:, 1] * 0.4) * 0.42)
    on(cream, smooth(0.030, 0.018, Z) * 0.80)
    for dx in (-0.0092, 0.0, 0.0092):
        for x0, y0 in ((0.0375, -0.0760), (0.0430, 0.0470)):
            on(dark, np.exp(-(((X - x0 - dx) / 0.0011) ** 2)) * near(p, [x0 + dx, y0, 0.0085], [0.006, 0.010, 0.0065], 0.5) * 0.55)
    # grey patches on the shoulders and the flanks, like smoke
    fog = 0.5 + 0.5 * np.sin(Y * 46 + 0.6 + 1.3 * np.sin(Z * 38 + X * 30)) * np.cos(Z * 31 - Y * 17)
    on(grey, B * smooth(0.30, 0.70, up) * smooth(0.055, 0.085, Z) * smooth(0.35, 0.95, fog) * 0.62)
    # tail: golden, dark tip
    t = smooth(0.112, 0.135, Y)
    on(gold, t * 0.8)
    on(grey, t * smooth(0.0, 0.8, n[:, 1] + n[:, 2] * 0.3) * 0.45)
    on(dark, t * smooth(0.176, 0.204, Z) * 0.70)
    # head: warm forehead, cream cheeks
    on(gold, isHead)
    warm = c("dba062")
    on(warm, isHead * near(q, [0.012, -0.062, 0.022], [0.022, 0.03, 0.030], 0.6) * 0.75)
    on(warm, isHead * near(q, [0.060, -0.032, 0.006], [0.026, 0.036, 0.026], 0.6) * 0.62)
    on(cream, isHead * smooth(-0.012, -0.040, z) * smooth(0.012, -0.030, y) * 0.93)
    on(cream, isHead * near(q, [0.020, -0.066, -0.032], [0.036, 0.034, 0.026]) * 0.95)
    on(light, isHead * near(q, [0.070, -0.022, -0.020], [0.034, 0.045, 0.026]) * 0.55)
    # light glasses round the eyes, and a light line up from the inner corner
    r = np.linalg.norm((q - EYE["at"])[:, [0, 2]] / np.array([1.0, 0.96], F), axis=1)
    f = isHead * smooth(-0.030, -0.045, y)
    on(c("f0dfc6"), f * smooth(0.0320, 0.0215, r) * 0.62)
    on(cream, f * near(q, [0.0245, -0.062, 0.0235], [0.0085, 0.02, 0.0125]) * 0.60)
    on(c("6b5245"), f * smooth(0.0188, 0.0170, r) * 0.80)
    # grey crown and the soft M on the forehead
    on(grey, isHead * smooth(0.030, 0.074, z) * smooth(-0.080, 0.000, y) * 0.66)
    on(grey, isHead * smooth(0.000, 0.055, y) * smooth(-0.05, 0.02, z) * 0.6)
    top = isHead * smooth(0.022, 0.040, z) * smooth(0.095, 0.060, z) * smooth(0.0, -0.030, y)
    for k, (x0, s, wd) in enumerate([(0.0, 0.0, 0.0036), (0.0135, 0.18, 0.0034), (0.0300, 0.34, 0.0036)]):
        on(brown, top * np.exp(-(((x - x0 - s * (z - 0.045) - 0.0012 * np.sin(z * 310 + k)) / wd) ** 2)) * (0.46 if k else 0.34))
    on(brown, isHead * near(q, [0.060, -0.030, -0.004], [0.022, 0.030, 0.0050]) * 0.26)
    on(brown, isHead * near(q, [0.062, -0.026, -0.022], [0.018, 0.030, 0.0045]) * 0.16)
    # nose and mouth
    on(c("6b4338"), isHead * near(q, [0, -0.0800, -0.0200], [0.0095, 0.012, 0.0072], 0.25) * 0.85)
    u = np.clip(x / 0.0128, 0, 1)
    m = np.abs(z + 0.0362 + 0.0031 * np.sin(u * np.pi * 0.92) - 0.0006 * u) / 0.00105
    on(c("86594e"), f * np.exp(-(m**2)) * smooth(0.0146, 0.0118, x) * smooth(-0.056, -0.064, y) * 0.85)
    on(c("86594e"), f * np.exp(-((x / 0.0009) ** 2)) * smooth(-0.0375, -0.0360, z) * smooth(-0.0225, -0.0255, z) * 0.7)
    # whisker dots
    for zz, xs in ((-0.0290, (0.0125, 0.0175, 0.0225)), (-0.0335, (0.0140, 0.0195, 0.0245))):
        for xx in xs:
            on(brown, f * np.exp(-(((x - xx) ** 2 + (z - zz) ** 2) / 0.0008**2)) * 0.55)
    # nothing in nature is one flat colour
    w = np.sin(v[:, 0] * 91 + v[:, 2] * 57) * np.sin(v[:, 1] * 73 - v[:, 2] * 41) + 0.6 * np.sin(v[:, 0] * 183 - v[:, 1] * 139 + 2) * np.sin(v[:, 2] * 171)
    # ears: brown outside with a darker edge, cream and a little pink inside
    k = part == 1
    if k.any():
        e = (q[k] - EAR_AT) @ EAR
        sx = np.where(v[k, 0] < 0, -1, 1)
        front = smooth(-0.15, 0.35, -((n[k] * np.stack([sx, sx * 0 + 1, sx * 0 + 1], 1)) @ EAR)[:, 1])[:, None]
        d = cone(e[:, [0, 2]], *LEAF)
        rim = smooth(-0.0090, 0.0010, d)[:, None]
        back = c("b0906f") + (dark - c("b0906f")) * (rim * 0.55 + 0.25 * smooth(0.0, 0.03, e[:, 2])[:, None])
        pink = c("e2b9a6")
        inn = pink + (cream - pink) * np.clip(near(e, [-0.012, 0, 0.002], [0.017, 0.02, 0.020], 0.7)[:, None] * 0.95 + rim * 0.35, 0, 1)
        inn = inn + (c("a98a6e") - inn) * smooth(-0.0040, 0.0010, d)[:, None] * 0.8
        col[k] = back + (inn - back) * front
    return np.clip(col * (1 + 0.035 * w[:, None]), 0, 1)


def nose(p):
    q = mirror(p) - H
    d = ell(q, [0, -0.0785, -0.0185], [0.0074, 0.0052, 0.0040])
    d = join(d, ell(q, [0, -0.0795, -0.0215], [0.0042, 0.0042, 0.0042]), 0.003)
    return cut(d, ell(q, [0.0042, -0.0845, -0.0212], [0.0018, 0.0026, 0.0011], rot(ry=-24)), 0.0010)


def solids():
    lo, hi = H + np.array([-0.011, -0.088, -0.029], F), H + np.array([0.011, -0.070, -0.011], F)
    v, f = surface(nose, lo, hi, 0.0009)
    n = slope(nose, v, 3e-4)
    q = v - H
    a = np.array([0.835, 0.585, 0.535], F)
    b = np.array([0.400, 0.260, 0.235], F)
    e = np.clip(smooth(0.0046, 0.0074, np.abs(q[:, 0])) * 0.55 + smooth(-0.0165, -0.0145, q[:, 2]) * 0.55, 0, 1)
    h = np.exp(-((np.abs(q[:, 0]) - 0.0042) ** 2 + (q[:, 2] + 0.0212) ** 2) / 0.0016**2)
    c = a + (b - a) * np.clip(e + h, 0, 1)[:, None]
    return {"nose": dict(v=v, n=n, f=f, bone="head", col=c)}


def more(turn):
    h = lambda x: [round(float(k), 5) for k in turn(np.array(x, F) + H)]
    d = lambda x: [round(float(k), 3) for k in turn(np.array(x, F))]
    W = []
    # from, way, length, bend
    for x, z, dx, dz, l, b in [
        (0.0150, -0.0275, 0.86, 0.26, 0.078, -0.30),
        (0.0195, -0.0285, 0.93, 0.12, 0.088, -0.34),
        (0.0165, -0.0320, 0.93, 0.00, 0.092, -0.34),
        (0.0215, -0.0330, 0.96, -0.10, 0.084, -0.34),
        (0.0170, -0.0360, 0.90, -0.24, 0.074, -0.30),
        (0.0215, -0.0370, 0.90, -0.34, 0.062, -0.26),
    ]:
        W.append([h([x, -0.0755 + (x - 0.015) * 0.5, z]), d([dx, -0.30, dz]), l, d([0.0, 0.40, b])])
    for x, dx, l in [(0.026, 0.25, 0.046), (0.031, 0.45, 0.040)]:
        W.append([h([x, -0.0600, 0.0215]), d([dx, -0.55, 0.75]), l, d([0.25, 0.35, -0.10])])
    return dict(eye=[h(EYE["at"]), EYE["r"]], head=h([0, 0, 0]), whisker=W)
