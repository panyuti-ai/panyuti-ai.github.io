"""The space suit: where everything is. After the suits of Apollo 15 to 17, in real size. It looks to -y, z is up, its left is +x."""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "../out/suit")  # what one step leaves for the next one
os.makedirs(OUT, exist_ok=True)
sys.path.insert(0, os.path.join(HERE, "../pets"))
from clay import *

A = lambda *v: np.array(v, F)
HIP, KNEE, ANK = A(0.108, 0.006, 0.935), A(0.136, -0.030, 0.520), A(0.152, 0.014, 0.150)
SHO, ELB, WRI = A(0.214, 0.012, 1.425), A(0.352, 0.058, 1.180), A(0.386, -0.112, 0.985)
NECK = A(0, -0.022, 1.545)


def torso(q):
    d = join(ell(q, (0, -0.004, 1.315), (0.214, 0.160, 0.215)), ell(q, (0, -0.014, 1.130), (0.194, 0.160, 0.170)), 0.06)
    d = join(d, ell(q, (0, 0.010, 0.965), (0.208, 0.170, 0.150)), 0.06)
    d = join(d, cone(q, (0, 0.0, 1.43), NECK, 0.150, 0.128), 0.05)
    return join(d, cone(q, (0.08, 0.008, 1.452), SHO, 0.098, 0.102), 0.05)


def arm(q):
    return join(cone(q, SHO, ELB, 0.103, 0.084), cone(q, ELB, WRI, 0.086, 0.064), 0.035)


def leg(q):
    return join(cone(q, HIP, KNEE, 0.132, 0.106), cone(q, KNEE, ANK, 0.104, 0.092), 0.05)


def bare(p):
    """arms, legs and trunk, tight"""
    q = mirror(p)
    return join(join(torso(q), leg(q), 0.045), arm(q), 0.035)


LO, HI = (-0.60, -0.36, 0.02), (0.60, 0.36, 1.71)


# ---- folds that are there from the beginning, as arcs around the arms, legs and waist. the simulation does the rest
def along(p, bones):
    """how far along the limb, and the angle around it"""
    best, L, An, at = np.full(len(p), 9.0), np.zeros(len(p)), np.zeros(len(p)), 0.0
    for a, b in bones:
        u = b - a
        n = float(np.linalg.norm(u))
        u = u / n
        t = np.clip((p - a) @ u, 0, n)
        c = p - a - t[:, None] * u
        x = np.cross(u, A(0, 1, 0))
        x /= np.linalg.norm(x)
        y = np.cross(u, x)
        d = np.linalg.norm(c, axis=1)
        k = d < best
        best, L, An = np.where(k, d, best), np.where(k, at + t, L), np.where(k, np.arctan2(c @ y, c @ x), An)
        at += n
    return best, L, An


def arcs(seed, n, spots, length):
    r = np.random.default_rng(seed)
    out = []
    for _ in range(n):
        k, z = r.random(), None
        for share, at, w in spots:
            if k < share:
                z = at + r.normal() * w
                break
            k -= share
        if z is None:
            z = r.uniform(0.04, length)
        out.append((z, r.uniform(-math.pi, math.pi), r.uniform(0.5, 1.5), r.uniform(-0.045, 0.045), r.uniform(0.011, 0.019), r.uniform(0.45, 1)))
    return out


ARM_L, LEG_L = float(np.linalg.norm(ELB - SHO) + np.linalg.norm(WRI - ELB)), float(np.linalg.norm(KNEE - HIP) + np.linalg.norm(ANK - KNEE))
KN, EL = float(np.linalg.norm(KNEE - HIP)), float(np.linalg.norm(ELB - SHO))
ARCS = {s: (arcs(10 + s, 30, [(0.5, EL, 0.06), (0.15, 0.06, 0.03)], ARM_L), arcs(20 + s, 36, [(0.4, KN, 0.07), (0.2, LEG_L - 0.05, 0.04), (0.12, 0.10, 0.04)], LEG_L)) for s in (1, -1)}
WAIST = arcs(5, 16, [(1.0, 0.0, 0.06)], 0.1)


def ripple(l, a, list_):
    h = np.zeros(len(l), F)
    for z, c, w, tilt, r, k in list_:
        d = np.angle(np.exp(1j * (a - c)))
        x = (l - z - tilt * d) / r
        h = np.maximum(h, k * np.exp(-((d / w) ** 2) - x * x))
    return h


def folds(p):
    out = np.zeros(len(p), F)
    for s in (1, -1):
        q = p * A(s, 1, 1)
        side = q[:, 0] > 0
        for bones, li, f in (([(SHO, ELB), (ELB, WRI)], ARCS[s][0], arm), ([(HIP, KNEE), (KNEE, ANK)], ARCS[s][1], leg)):
            k = side & (f(q) < 0.03)
            if k.any():
                _, l, a = along(q[k], bones)
                out[k] = np.maximum(out[k], ripple(l, a, li) * smooth(0.0, 0.05, l))
    k = np.abs(p[:, 2] - 1.08) < 0.2
    out[k] = np.maximum(out[k], ripple(p[k, 2] - 1.08, np.arctan2(p[k, 1], p[k, 0]), WAIST) * 0.8)
    return out


def cloth(p):
    return bare(p) - 0.009 * folds(p) - 0.002


# ---- the same suit, but a little too long: the cloth is cut like this, and folds because the person inside is shorter
def longer(p, k=0.13):
    q = mirror(p)
    s = np.where(p[:, 0] < 0, -1, 1)[:, None]
    out = np.zeros_like(q)
    # legs
    z = q[:, 2]
    out[:, 2] -= np.maximum(0.90 - z, 0) * k
    # waist
    out[:, 2] += (np.clip(z, 0.98, 1.16) - 0.98) * k * 1.1
    # arms
    w = smooth(-0.01, 0.05, torso(q) - arm(q))[:, None]
    for a, b in ((SHO, ELB), (ELB, WRI)):
        u = b - a
        n = float(np.linalg.norm(u))
        t = np.clip((q - a) @ (u / n), 0, n * 1.4)
        out += w * (t * k)[:, None] * (u / n)
    out[:, 0:1] *= s
    return (p + out).astype(F)
