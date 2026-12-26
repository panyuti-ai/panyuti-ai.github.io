"""Everything that grows: twelve pots, what stands under the three glass domes, and salad."""
from desk import brushed, wood
from kit import *
from leaves import HEART, LANCE, OVAL, ROUND, SPOON, STRAP, Leaves, ss

V = lambda *a: np.array(a, float)
GOLD = 2.39996


def surfaces():
    look("soil", lambda t: (t.mix(t.mix("#2a1c13", "#5a4230", t.ramp(t.cells(300, out="Color"), 0.2, 0.8)), "#cfc6b8", t.math("MULTIPLY", t.math("GREATER_THAN", t.xyz(t.cells(230, out="Color"))[0], 0.93), t.ramp(t.cells(230), 0.40, 0.30))), t.ramp(t.cells(300), 0.6, 0.0, 0.15, 0.85)), 0.95)

    def clay(t):
        c = t.mix("#b5613a", "#cf8258", t.ramp(t.noise(16, 5), 0.35, 0.65))
        q = t.xyz()
        salt = t.math("MULTIPLY", t.ramp(t.noise(24, 6, 0.65, warp=0.6), 0.52, 0.72), 0.55)
        c = t.mix(c, "#e6d2bd", salt)
        c = t.light(c, t.ramp(t.noise((3, 3, 420), 2), 0.2, 0.8, 0.93, 1.06))
        return c, t.math("ADD", t.ramp(t.noise((3, 3, 420), 2), 0.2, 0.8, 0.44, 0.54), t.ramp(t.noise(1100, 2), 0.2, 0.8, -0.03, 0.03))

    look("clay", clay, 0.85)

    def glaze(name, top, low, speck, rough=0.22):
        def fn(t):
            q = t.xyz()
            wob = t.math("ADD", q[2], t.math("MULTIPLY", t.math("SUBTRACT", t.noise(26, 3), 0.5), 0.035))
            c = t.mix(low, top, t.ramp(wob, 0.018, 0.034))
            c = t.light(c, t.ramp(t.noise(20, 4), 0.2, 0.8, 0.90, 1.08))
            dot = t.math("MULTIPLY", t.math("GREATER_THAN", t.xyz(t.cells(330, out="Color"))[1], 0.72), t.ramp(t.cells(330), 0.24, 0.16))
            return t.mix(c, speck, t.math("MULTIPLY", dot, 0.8)), t.ramp(t.noise((8, 8, 160), 2), 0.2, 0.8, 0.46, 0.54)

        look(name, fn, rough)

    glaze("cream", "#ece4d6", "#c9a583", "#8a6a4c")
    glaze("blue", "#4f7d99", "#c9a583", "#23394a")
    glaze("ochre", "#d2913a", "#a8734a", "#6d3f1c")
    glaze("sage", "#8fa48c", "#c9a583", "#4c5a48")
    glaze("chalk", "#e9e8e4", "#e2dfd8", "#a9a49a", 0.4)
    glaze("burnt", "#c65a2c", "#9c4a28", "#5c2413", 0.3)
    look("moss", lambda t: (t.mix("#3f5a24", "#86a044", t.ramp(t.noise(330, 4), 0.3, 0.7)), t.ramp(t.noise(420, 4), 0.25, 0.75, 0.1, 0.9)), 0.95)

    def bark(t):
        n = t.noise((90, 90, 16), 5, 0.65, warp=1.0)
        return t.mix("#3a291d", "#9a7d62", t.ramp(n, 0.34, 0.66)), t.ramp(n, 0.3, 0.7, 0.05, 0.95)

    look("bark", bark, 0.9)
    look("pebble", lambda t: (t.light(t.mix("#8c8378", "#cfc7ba", t.ramp(t.noise(40, 3), 0.3, 0.7)), t.ramp(t.noise(300, 3), 0.2, 0.8, 0.9, 1.1)), 0.5), 0.6)
    look("rope", rope, 0.9)
    look("board", wood("#a87a4c", "#6b4526", "x"), 0.5)


def rope(t):
    q = t.xyz()
    s = t.math("SINE", t.math("ADD", t.math("MULTIPLY", q[2], 900.0), t.math("MULTIPLY", t.math("ADD", q[0], q[1]), 900.0)))
    k = t.ramp(s, -0.6, 0.6)
    return t.light(t.mix("#9c8a6c", "#dfd2b8", k), t.ramp(t.noise(900, 2), 0.2, 0.8, 0.85, 1.12)), t.math("ADD", t.math("MULTIPLY", k, 0.4), 0.3)


def ground(r, z, look_="soil", seed=1, n=18, rings=5):
    """earth in a pot, never flat"""
    o = lathe([(r, 0)] + [(r * (1 - (i + 1) / rings), 0) for i in range(rings)], n, smooth=180)
    shape(o, lambda p: p + np.stack([p[:, 0] * 0, p[:, 0] * 0, z + cloud(p, seed, 45) * r * 0.05 + 0.03 * r * (1 - (np.hypot(p[:, 0], p[:, 1]) / r) ** 2)], 1))
    return add(o, look_, "matt", 0.8)


def crumbs(r, z, seed, n=7, size=0.0035):
    q = rng(seed)
    for i in range(n):
        a, d, s = q.random() * 6.3, math.sqrt(q.random()) * r * 0.85, size * (0.6 + q.random())
        add(move(shape(ball(s, 7, 5), lambda p: p * (1 + cloud(p, seed + i, 200)[:, None] * 0.25)), (math.cos(a) * d, math.sin(a) * d, z + s * 0.3), (0, 0, q.random() * 360), (1, 0.8, 0.6)), "pebble", "matt", 0.5)


def pot(kind, r, h, look_, sort="satin", seg=36, seed=1):
    """r: radius at the top. gives back where the earth is"""
    if kind == "clay":
        p = [(r * 0.62, 0), (r * 0.64, 0.002), (r * 0.86, h * 0.72), (r * 0.865, h * 0.74), (r * 0.98, h * 0.745), (r, h * 0.76), (r * 1.02, h * 0.985), (r * 1.005, h), (r * 0.91, h), (r * 0.895, h * 0.985), (r * 0.86, h * 0.80)]
        inner = r * 0.875
    elif kind == "round":
        p = [(r * 0.52, 0), *map(tuple, smoothline([(r * 0.56, 0.0015), (r * 0.80, h * 0.12), (r * 0.98, h * 0.32), (r * 1.06, h * 0.55), (r * 1.03, h * 0.80), (r * 0.94, h * 0.97)], 16)), (r * 0.915, h), (r * 0.865, h), (r * 0.855, h * 0.98), (r * 0.93, h * 0.82)]
        inner = r * 0.915
    elif kind == "straight":
        p = [(r * 0.90, 0), (r * 0.93, 0.0015), (r * 0.945, 0.004), (r, h * 0.985), (r * 0.99, h), (r * 0.925, h), (r * 0.91, h * 0.985), (r * 0.895, h * 0.80)]
        inner = r * 0.90
    else:  # on three legs of wood
        p = [(0, h * 0.20), (r * 0.70, h * 0.20), (r * 0.86, h * 0.235), (r * 0.96, h * 0.33), (r, h * 0.55), (r, h * 0.985), (r * 0.985, h), (r * 0.92, h), (r * 0.905, h * 0.985), (r * 0.90, h * 0.80)]
        inner = r * 0.905
        for i in range(3):
            a = i * 2 * PI / 3 + 0.5
            add(tube([(math.cos(a) * r * 0.86, math.sin(a) * r * 0.86, 0), (math.cos(a) * r * 0.62, math.sin(a) * r * 0.62, h * 0.30)], r * 0.075, 4, 8), "board", "satin", 0.6)
    add(lathe(p, seg, smooth=50), look_, sort, 1.0)
    z = h * 0.87
    ground(inner, z, seed=seed)
    crumbs(inner, z, seed)
    return z, inner


def dirs(a, e):
    return V(math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))


# ---- kinds of plants. each grows from (0, 0, z)
def peace(L, z, r, n=22, size=1.0, flowers=2, seed=1):
    """long thin stems, shiny pointed leaves"""
    q = L.r
    for i in range(n):
        a, k = i * GOLD + q.random() * 0.3, (i + 0.5) / n
        e = 1.42 - k * 0.85
        ls = (0.17 - 0.05 * k + q.random() * 0.03) * size
        b = V(math.cos(a) * r * 0.25 * k, math.sin(a) * r * 0.25 * k, z - 0.004)
        d = dirs(a, e)
        mid = b + d * ls * 0.55
        end = b + d * ls + V(math.cos(a), math.sin(a), -0.15) * ls * 0.16
        line = smoothline([b, mid, end], 7)
        L.stem(line, 0.0021 * size**0.5, 0.0013 * size**0.5, 0, 5)
        w = line[-1] - line[-2]
        w = w / np.linalg.norm(w) + V(math.cos(a), math.sin(a), 0) * 0.35
        ll = (0.150 + q.random() * 0.035) * size * (1 - 0.15 * k)
        L.leaf("lily", line[-1], w, ll, ll * 0.40, LANCE, 0.9 + q.random() * 0.5, fold=0.30, wave=0.018, waves=2.4, nv=9, nu=2, twist=(q.random() - 0.5) * 0.5, lift=0.25)
    for i in range(flowers):
        a = 0.7 + i * 2.6
        d = dirs(a, 1.36)
        line = smoothline([(0, 0, z), d * 0.15 * size + V(0, 0, z), d * 0.30 * size + V(0, 0, z)], 8)
        L.stem(line, 0.0018, 0.0013, 1, 5)
        L.leaf("air", line[-1] - V(0, 0, 0.004), d + V(math.cos(a), math.sin(a), 0) * 0.15, 0.085 * size, 0.046 * size, HEART, 0.35, fold=0.7, nv=8, nu=2)
        p = smoothline([line[-1], line[-1] + V(math.cos(a) * 0.006, math.sin(a) * 0.006, 0.045 * size)], 5)
        L.stem(p, 0.0034 * size, 0.0024 * size, 1, 6)


def spider(L, z, r, n=34, size=1.0, babies=2):
    q = L.r
    for i in range(n):
        a, k = i * GOLD, (i + 0.5) / n
        ll = (0.13 + 0.12 * math.sin(k * PI) + q.random() * 0.03) * size
        L.leaf("spider", V(math.cos(a), math.sin(a), 0) * r * 0.22 * k + V(0, 0, z - 0.004), dirs(a, 1.40 - 0.75 * k), ll, 0.0125 * size, STRAP, 1.5 + k * 1.1 + q.random() * 0.4, fold=0.55, nv=10, nu=1, twist=(q.random() - 0.5) * 0.9, curl=1.4)
    for i in range(babies):  # small ones hang on a long stem
        a = 0.6 + i * 2.7
        o = V(math.cos(a), math.sin(a), 0)
        line = smoothline([V(0, 0, z), o * r * 0.9 + V(0, 0, z + 0.07 * size), o * r * 2.0 + V(0, 0, z + 0.02), o * r * 2.35 + V(0, 0, z - 0.10 * size)], 14)
        L.stem(line, 0.0012, 0.0009, 1, 4)
        for j in range(9):
            b = j * GOLD
            L.leaf("spider", line[-1], dirs(b, 0.7 - 0.05 * j), 0.055 * size, 0.008 * size, STRAP, 1.5, fold=0.5, nv=5, nu=1)


def vines(L, z, r, lines, size=1.0, kind="pothos", form=HEART, dense=0.030, crown=12):
    """leaves on long lines. lines: (angle, length, how far it goes out before it falls)"""
    q = L.r
    for i in range(crown):
        a, k = i * GOLD, (i + 0.5) / crown
        d = dirs(a, 1.25 - 0.8 * k)
        ls = (0.05 + q.random() * 0.03) * size
        line = smoothline([V(math.cos(a), math.sin(a), 0) * r * 0.4 * k + V(0, 0, z - 0.004), V(0, 0, z) + d * ls * 0.6 + V(math.cos(a), math.sin(a), 0) * r * 0.4 * k, V(0, 0, z) + d * ls + V(math.cos(a), math.sin(a), -0.1) * r * 0.5 * k], 5)
        L.stem(line, 0.0014, 0.0011, 0, 4)
        ll = (0.060 + q.random() * 0.02) * size
        L.leaf(kind, line[-1], V(math.cos(a), math.sin(a), 0.25), ll, ll * 0.78, form, 0.8 + q.random() * 0.5, fold=0.22, nv=6, nu=2, lift=0.2)
    for a, long, out in lines:
        o, s = V(math.cos(a), math.sin(a), 0), V(-math.sin(a), math.cos(a), 0)
        n = int(long / 0.02) + 6
        p = [V(0, 0, z) + o * r * 0.5, V(0, 0, z + 0.028 * size) + o * r * 0.98, V(0, 0, z + 0.005) + o * (r + out * 0.7)]
        m = max(3, int(long / 0.07))
        for j in range(1, m + 1):
            p.append(V(0, 0, z - long * j / m) + o * (r + out * (1 + 0.12 * math.sin(j * 1.3 + a))) + s * 0.016 * math.sin(j * 1.9 + a * 3))
        line = smoothline(p, n)
        L.stem(line, 0.0017, 0.0010, 0, 4)
        ln = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
        x, side = 0.03, 1
        while x < ln[-1]:
            at = V(*[np.interp(x, ln, line[:, c]) for c in range(3)])
            k = x / ln[-1]
            d = o * 0.75 + s * side * (0.7 + q.random() * 0.4) + V(0, 0, 0.35)
            d /= np.linalg.norm(d)
            pt = at + d * 0.017 * size
            L.stem(np.array([at, (at + pt) / 2 + V(0, 0, 0.002), pt]), 0.0010, 0.0008, 0, 4)
            ll = (0.066 - 0.026 * k + q.random() * 0.012) * size
            L.leaf(kind, pt, d * 0.7 + V(0, 0, -0.55) + o * 0.3, ll, ll * 0.80, form, 0.5 + q.random() * 0.4, up=o + V(0, 0, 0.5), fold=0.22, nv=6, nu=2, twist=(q.random() - 0.5) * 0.6)
            x += dense * size * (0.8 + q.random() * 0.5) * (1 - 0.25 * k)
            side = -side


def calathea(L, z, r, n=15, size=1.0):
    q = L.r
    for i in range(n):
        a, k = i * GOLD, (i + 0.5) / n
        ls = (0.105 - 0.045 * k) * size
        d = dirs(a, 1.45 - 0.75 * k)
        line = smoothline([V(0, 0, z - 0.004), V(0, 0, z) + d * ls * 0.6, V(0, 0, z) + d * ls + V(math.cos(a), math.sin(a), 0) * 0.012], 6)
        L.stem(line, 0.0017, 0.0013, 2, 5)
        ll = (0.105 + q.random() * 0.02) * size
        L.leaf("calathea", line[-1], d + V(math.cos(a), math.sin(a), 0) * 0.45, ll, ll * 0.52, OVAL, 0.75 + q.random() * 0.4, fold=0.16, wave=0.020, waves=3, nv=8, nu=2, lift=0.2)


def fern(L, z, r, n=17, size=1.0):
    q = L.r
    for i in range(n):
        a, k = i * GOLD, (i + 0.5) / n
        ll = (0.20 + q.random() * 0.05) * size
        t = np.linspace(0, 1, 15)
        e = 1.35 - 0.55 * k - (1.2 + 0.5 * k) * t**1.35
        d = np.stack([np.cos(a) * np.cos(e), np.sin(a) * np.cos(e), np.sin(e)], 1)
        line = V(0, 0, z - 0.004) + np.vstack([[0, 0, 0], np.cumsum((d[1:] + d[:-1]) / 2 * ll / 14, 0)])
        L.stem(line, 0.0012, 0.0004, 0, 3)
        s = V(-math.sin(a), math.cos(a), 0)
        m = 19
        for j in range(m):
            x = 0.13 + 0.87 * (j + 0.5) / m
            at = V(*[np.interp(x, t, line[:, c]) for c in range(3)])
            w = V(*[np.interp(x, t, d[:, c]) for c in range(3)])
            nr = np.cross(s, w) * -1
            wl = 0.040 * size * math.sin(min(1, x * 1.02) ** 0.8 * PI) ** 0.75 + 0.004
            for sd in (-1, 1):
                L.leaf("fern", at, s * sd + w * 0.42, wl, wl * 0.30, LANCE, 0.55, up=nr * (1 if nr[2] > 0 else -1), fold=0.12, nv=2, nu=1)


def aloe(L, z, r, n=17, size=1.0):
    q = L.r
    for i in range(n):
        a, k = i * GOLD, (i + 0.5) / n
        ll = (0.115 + 0.045 * k + q.random() * 0.012) * size
        L.leaf("aloe", V(math.cos(a), math.sin(a), 0) * 0.010 * size * k + V(0, 0, z - 0.006), dirs(a, 1.45 - 0.80 * k), ll, 0.026 * size, lambda v: (1 - v) ** 0.72 * (0.8 + 0.4 * v) + 0.02, -0.35, fold=0.55, nv=6, nu=2, thick=0.008 * size, curl=1.2)


def rosette(L, at, size, strip, n=26, tight=1.0, tilt=0.0, seed=1):
    """a succulent that looks like a flower"""
    for i in range(n):
        a, k = i * GOLD + seed, (i + 0.5) / n  # from the middle outwards
        ll = size * (0.32 + 0.68 * k**0.7)
        L.leaf("rosette", V(*at) + V(math.cos(a), math.sin(a), 0) * size * 0.10 * k + V(0, 0, size * 0.20 * (1 - k)), dirs(a, (1.42 - 1.22 * k**0.8) * tight), ll, ll * 0.62, SPOON, -0.45, fold=0.34, nv=5, nu=2, thick=size * 0.075, strip=strip, curl=1.3)


def salad(L, red, size, seed):
    q = L.r
    n = 15
    for i in range(n):
        a, k = i * GOLD + seed, (i + 0.5) / n
        ll = size * (0.42 + 0.58 * k**0.6) * (0.9 + q.random() * 0.2)
        L.leaf("redsalad" if red else "salad", V(math.cos(a), math.sin(a), 0) * size * 0.05 * k, dirs(a, 1.40 - 1.0 * k**0.9), ll, ll * (0.72 + 0.12 * q.random()), lambda v: 0.16 + 0.95 * ss(0.05, 0.62, v) * np.sqrt(np.clip(1 - np.clip((v - 0.62) / 0.40, 0, 1) ** 2, 0, 1)), 0.55 + 0.65 * k + q.random() * 0.4 - (0.9 if k < 0.35 else 0), fold=0.30, wave=0.070, waves=3.4 + q.random(), nv=9, nu=3, curl=2.2)


# ---- the things
def build():
    surfaces()
    # on the desk
    thing("peace")
    z, r = pot("legs", 0.088, 0.150, "chalk", seed=3)
    L = Leaves(3)
    peace(L, z, r, 24, 1.0, 2)
    L.done()
    # on the book shelf
    thing("pothos")
    z, r = pot("round", 0.054, 0.092, "burnt", seed=5)
    L = Leaves(5)
    vines(L, z, r, [(-1.9, 0.075, 0.026), (-0.9, 0.06, 0.024), (-2.8, 0.15, 0.034), (0.1, 0.09, 0.03)], 0.95, crown=15)
    L.done()
    # six on the rack
    thing("rack0")
    z, r = pot("clay", 0.060, 0.092, "clay", "matt", seed=6)
    L = Leaves(6)
    spider(L, z, r, 36, 0.92, 2)
    L.done()
    thing("rack1")
    z, r = pot("round", 0.054, 0.084, "cream", seed=7)
    L = Leaves(7)
    fern(L, z, r, 17, 0.88)
    L.done()
    thing("rack2")
    z, r = pot("straight", 0.053, 0.086, "ochre", seed=8)
    L = Leaves(8)
    calathea(L, z, r, 17, 1.05)
    L.done()
    thing("rack3")
    z, r = pot("round", 0.056, 0.080, "blue", seed=9)
    L = Leaves(9)
    vines(L, z, r, [(-1.2, 0.20, 0.030), (-2.2, 0.27, 0.032), (-0.3, 0.09, 0.03), (-2.9, 0.12, 0.03)], 0.9, crown=13)
    L.done()
    thing("rack4")
    z, r = pot("straight", 0.054, 0.078, "sage", seed=10)
    L = Leaves(10)
    aloe(L, z, r, 19, 1.05)
    L.done()
    thing("rack5")
    z, r = pot("clay", 0.058, 0.090, "clay", "matt", seed=11)
    L = Leaves(11)
    peace(L, z, r, 17, 0.62, 1)
    L.done()
    # salad: two green ones and a red one, used many times
    for i, red in enumerate((0, 1, 0)):
        thing(f"salad{i}")
        L = Leaves(20 + i)
        salad(L, red, (0.098, 0.092, 0.085)[i], i * 1.7)
        L.done()
    tray()
    domes()
    hanging()
    vase()


def tray():
    """the long white box the salad grows in"""
    thing("tray")
    L, D, H = 1.66, 0.31, 0.098
    plain("tray", "#e6e5df", 0.03, bumps=0.03, bf=1500, rough=0.5)
    n = 34
    out = []
    for k, z in ((0.0, 0.0), (0.0, H), (-0.012, H), (-0.013, H - 0.014)):  # up outside, over the edge, down inside
        out.append([(x, y, z) for x, y in _around(L + 2 * k, D + 2 * k, n)])
    m = len(out[0])
    v = [p for r in out for p in r]
    f = [(j * m + i, j * m + (i + 1) % m, (j + 1) * m + (i + 1) % m, (j + 1) * m + i) for j in range(3) for i in range(m)]
    add(new(v, f, smooth=30), "tray", "satin", 0.5)
    a, b = 40, 7
    v = [(-L / 2 + 0.012 + (L - 0.024) * i / a, -D / 2 + 0.012 + (D - 0.024) * j / b, H - 0.009) for j in range(b + 1) for i in range(a + 1)]
    f = [(j * (a + 1) + i, j * (a + 1) + i + 1, (j + 1) * (a + 1) + i + 1, (j + 1) * (a + 1) + i) for j in range(b) for i in range(a)]
    o = new(v, f, smooth=180)
    shape(o, lambda p: p + np.stack([p[:, 0] * 0, p[:, 0] * 0, cloud(p, 8, 14) * 0.005], 1))
    add(o, "soil", "matt", 0.5)


def _around(L, D, n):
    p = [(-L / 2 + L * i / n, -D / 2) for i in range(n)] + [(L / 2, -D / 2 + D * i / 6) for i in range(6)]
    return p + [(-x, -y) for x, y in p]


def domes():
    # the seedling
    thing("eli3")
    ground(0.146, 0.034, "soil", 31, 30, 7)
    crumbs(0.130, 0.036, 31, 18, 0.0045)
    L = Leaves(31)
    line = smoothline([(0, 0, 0.032), (0.004, 0.002, 0.075), (-0.006, 0, 0.125), (0.010, -0.004, 0.182)], 14)
    L.stem(line, 0.0036, 0.0021, 1, 8)
    for k, (h, a, ll) in enumerate([(6, 0.3, 0.068), (6, 3.5, 0.064), (10, 1.7, 0.060), (10, 4.9, 0.056)]):
        at = line[h]
        d = dirs(a, 0.62)
        s = smoothline([at, at + d * 0.013, at + d * 0.024], 4)
        L.stem(s, 0.0014, 0.0010, 1, 5)
        L.leaf("sprout", s[-1], d, ll, ll * 0.62, HEART, 1.0, fold=0.24, wave=0.012, waves=2, nv=8, nu=2, lift=0.2)
    for a in (0.0, 1.57, 3.14, 4.71):  # four small ones hold the light
        L.leaf("sprout", line[-1], dirs(a + 0.4, 0.95), 0.030, 0.014, LANCE, -0.7, fold=0.4, nv=5, nu=1)
    for a, d in ((2.2, 0.065), (4.1, 0.075), (5.6, 0.060)):  # the next ones come up
        b = V(math.cos(a) * d, math.sin(a) * d, 0.034)
        L.stem(smoothline([b, b + V(0.002, 0, 0.012), b + V(0.001, 0.002, 0.021)], 5), 0.0014, 0.0011, 1, 5)
        for s in (0, PI):
            L.leaf("sprout", b + V(0.001, 0.002, 0.021), dirs(a + s, 0.35), 0.016, 0.011, ROUND, 0.4, fold=0.2, nv=4, nu=1)
    L.done()
    # one leader and five helpers, every one different
    thing("crew")
    ground(0.165, 0.034, "soil", 32, 34, 7)
    q = rng(32)
    for i in range(26):  # small stones around them
        a, d, s = q.random() * 6.3, 0.05 + q.random() * 0.088, 0.004 + q.random() * 0.006
        add(move(shape(ball(s, 8, 6), lambda p: p * (1 + cloud(p, i, 120)[:, None] * 0.2)), (math.cos(a) * d, math.sin(a) * d, 0.0355), (0, 0, q.random() * 360), (1, 0.75, 0.55)), "pebble", "matt", 0.5)
    L = Leaves(32)
    for i in range(22):
        a, k = i * GOLD, (i + 0.5) / 22
        L.leaf("agave", V(math.cos(a), math.sin(a), 0) * 0.012 * k + V(0, 0, 0.032), dirs(a, 1.50 - 0.80 * k), 0.150 + 0.03 * (1 - k), 0.021, lambda v: (0.72 + 0.6 * v * (1 - v) * 2) * (1 - v**3) ** 0.8 + 0.01, 0.10 + 0.5 * k, fold=0.55, nv=7, nu=2, thick=0.0045)
    for i in range(5):
        a = i * 1.2566 + 0.3
        rosette(L, (math.cos(a) * 0.098, math.sin(a) * 0.098, 0.036), (0.046, 0.040, 0.050, 0.043, 0.041)[i], i, (28, 24, 30, 24, 28)[i], (1.0, 0.92, 1.0, 1.06, 0.95)[i], seed=i)
    L.done()
    # a very old, very small tree
    thing("bonsai")
    g = lathe([(0.156, 0.030)] + [(0.156 * (1 - (i + 1) / 9), 0.030) for i in range(9)], 34, smooth=180)
    shape(g, lambda p: p + np.stack([p[:, 0] * 0, p[:, 0] * 0, cloud(p, 33, 26) * 0.006 + 0.016 * np.exp(-((p[:, 0] ** 2 + p[:, 1] ** 2) / 0.055**2))], 1))
    add(g, "moss", "matt", 1.0)
    trunk = smoothline([(-0.004, 0, 0.026), (0.004, 0.002, 0.062), (0.034, 0.004, 0.100), (0.030, -0.004, 0.138), (-0.012, -0.004, 0.172), (-0.016, 0.004, 0.206), (0.016, 0.002, 0.240), (0.022, 0, 0.268)], 46)
    m = 16
    rr = 0.0185 * (1 - np.linspace(0, 1, 46) * 0.80) + 0.017 * np.exp(-np.linspace(0, 1, 46) * 11)
    t = sweep(trunk, circle(1.0, m), scale=rr, smooth=180)
    an = np.tile(np.arange(m) / m * 2 * PI, 46)
    ce = np.repeat(trunk, m, 0)
    shape(t, lambda p: ce + (p - ce) * (1 + 0.16 * np.sin(an * 5 + np.repeat(np.arange(46) * 0.10, m)) + 0.10 * np.sin(an * 9 - np.repeat(np.arange(46) * 0.16, m)) + 0.10 * cloud(p, 7, 90))[:, None])
    add(t, "bark", "matt", 1.6)
    for i in range(7):  # roots hold the ground
        a = i * 0.9 + 0.2
        o = V(math.cos(a), math.sin(a), 0)
        add(tube([o * 0.012 + V(0, 0, 0.052), o * 0.030 + V(0, 0, 0.041), o * (0.050 + 0.014 * (i % 3)) + V(math.sin(i) * 0.01, 0, 0.029)], 0.0058, 9, 7, scale=np.linspace(1, 0.35, 9)), "bark", "matt", 0.7)
    L = Leaves(33)
    pads = [((0.024, 0.000, 0.284), (0.072, 0.058, 0.026), 15), ((0.088, 0.010, 0.192), (0.046, 0.038, 0.017), 24), ((-0.078, -0.006, 0.222), (0.050, 0.040, 0.018), 28), ((0.066, -0.028, 0.246), (0.038, 0.034, 0.015), 33), ((-0.040, 0.034, 0.258), (0.040, 0.034, 0.016), 36), ((0.092, 0.004, 0.136), (0.036, 0.030, 0.013), 17)]
    for (c, e, j) in pads:
        c, e = V(*c), V(*e)
        s = trunk[min(j, 45)] if j != 15 else trunk[-1]
        low = c - V(0, 0, e[2] * 0.4)
        add(tube([s, (s + low) / 2 + V(0, 0, 0.010), low], 0.0048, 10, 7, scale=np.linspace(1, 0.4, 10)), "bark", "matt", 0.7)
        for b in range(4):
            a = b * 1.57 + 0.5
            add(tube([low, low + V(math.cos(a) * e[0] * 0.4, math.sin(a) * e[1] * 0.4, 0.004), low + V(math.cos(a) * e[0] * 0.75, math.sin(a) * e[1] * 0.75, 0.007)], 0.0016, 5, 4), "bark", "matt", 0.4)
        n = int(3000 * e[0] * 2.0)
        for i in range(n):  # hundreds of leaves, thick on top
            k = (i + 0.5) / n
            zc = 1 - 1.35 * k
            a = i * GOLD
            rad = math.sqrt(max(0, 1 - zc * zc))
            u = V(math.cos(a) * rad, math.sin(a) * rad, zc) * (0.80 + 0.30 * L.r.random())
            out = u / e
            out /= np.linalg.norm(out)
            tl = V(*(L.r.random(3) - 0.5)) * 1.5
            ll = 0.0125 + L.r.random() * 0.006
            L.small("tree", c + u * e, out * 0.7 + tl + V(0, 0, 0.35), ll, ll * 0.62, out + V(0.01, 0, 0.3))
    L.done()


def hanging():
    """hangs under the ceiling: rope with knots, and long vines"""
    thing("hanging")
    zp = -0.545  # the pot's foot
    m0 = len(THINGS["hanging"])
    z, r = pot("round", 0.100, 0.155, "burnt", seed=12)
    for o in THINGS["hanging"][m0:]:
        move(o, (0, 0, zp))
    z += zp
    R = 0.108
    knots = []
    for i in range(4):
        a = i * PI / 2 + 0.4
        o = V(math.cos(a), math.sin(a), 0)
        for s in (-1, 1):  # every string comes from two knots below
            b = a + s * PI / 4
            p = V(math.cos(b), math.sin(b), 0)
            add(tube([V(0, 0, zp - 0.020), p * 0.062 + V(0, 0, zp + 0.004), p * 0.105 + V(0, 0, zp + 0.048), o * R + V(0, 0, zp + 0.100)], 0.0026, 12, 6), "rope", "matt", 0.8)
        add(tube([o * R + V(0, 0, zp + 0.100), o * (R + 0.001) + V(0, 0, zp + 0.150), o * 0.066 + V(0, 0, zp + 0.36), o * 0.006 + V(0, 0, -0.03)], 0.0034, 16, 6), "rope", "matt", 0.8)
        knots.append(o * (R + 0.001) + V(0, 0, zp + 0.100))
    for k in knots:
        add(move(shape(ball(0.0085, 10, 8), lambda p: p * (1 + 0.16 * np.sin(p[:, 2] * 900 + p[:, 0] * 700))[:, None]), k), "rope", "matt", 1)
    add(move(ball(0.012, 10, 8), (0, 0, zp - 0.022)), "rope", "matt", 1)
    q = rng(4)
    for i in range(14):  # a tassel
        a = i * 0.449
        add(tube([(math.cos(a) * 0.005, math.sin(a) * 0.005, zp - 0.026), (math.cos(a) * 0.012, math.sin(a) * 0.012, zp - 0.07), (math.cos(a) * 0.013, math.sin(a) * 0.013, zp - 0.115 - q.random() * 0.02)], 0.0021, 4, 4), "rope", "matt", 0.6)
    add(tube([(0, 0, -0.035), (0, 0, 0.10)], 0.0062, 3, 8), "rope", "matt", 1)
    add(move(ball(0.0125, 10, 8), (0, 0, -0.030)), "rope", "matt", 1)
    add(move(ring(0.016, 0.0028, 22, 8, axis="y"), (0, 0, 0.112)), "brass", "metal", 1)
    L = Leaves(12)
    vines(L, z, r, [(-2.6, 0.46, 0.050), (-1.9, 0.28, 0.046), (-1.2, 0.56, 0.052), (-0.4, 0.34, 0.05), (0.5, 0.44, 0.05), (1.5, 0.26, 0.048), (2.5, 0.38, 0.05)], 1.25, dense=0.034, crown=24)
    L.done()


def vase():
    """round leaves on thin red twigs"""
    thing("vase")
    p = [(0, 0), (0.034, 0), *map(tuple, smoothline([(0.036, 0.0015), (0.049, 0.020), (0.057, 0.050), (0.054, 0.082), (0.037, 0.112), (0.0225, 0.132), (0.0215, 0.146), (0.0265, 0.158)], 26)), (0.0275, 0.160), (0.026, 0.1615), (0.021, 0.156), (0.017, 0.142), (0.017, 0.12)][1:]
    add(lathe(p, 40, smooth=60), "chalk", "satin", 1.2)
    L = Leaves(13)
    for i, (a, e, ll) in enumerate([(-1.0, 1.30, 0.25), (0.4, 1.12, 0.21), (2.4, 1.16, 0.23), (3.6, 1.22, 0.27), (-2.0, 1.02, 0.20)]):
        d, o = dirs(a, e), V(math.cos(a), math.sin(a), 0)
        b = V(0, 0, 0.13) - o * 0.005
        line = smoothline([b, b + d * ll * 0.45, b + d * ll * 0.8 + o * 0.016, b + d * ll + o * 0.050 - V(0, 0, 0.012)], 16)
        L.stem(line, 0.0017, 0.0007, 2, 5)
        s = V(-math.sin(a), math.cos(a), 0)
        for j in range(3, 16):
            w = line[min(j + 1, 15)] - line[j - 1]
            w /= np.linalg.norm(w)
            sd = s * math.cos(j * 1.57) + np.cross(w, s) * math.sin(j * 1.57)
            size = 0.031 * (1.05 - 0.55 * j / 16)
            for k in (-1, 1):
                L.leaf("gum", line[j] + sd * k * 0.003, sd * k + w * 0.55, size, size * 0.92, ROUND, 0.35, up=w + V(0, 0, 0.2), fold=0.15, nv=5, nu=2)
    L.done()


if __name__ == "__main__":
    import sys

    start()
    brushed("brass", "#d9a24e", "#b07c2e")
    build()
    off = lambda k, x, y=0: [setattr(o, "location", (x, y, 0)) for o in THINGS[k]]
    A = sys.argv[1]
    keep = {"1": ["rack0", "rack1", "rack2", "rack3", "rack4", "rack5"], "2": ["peace", "pothos", "vase", "hanging"], "3": ["bonsai", "crew", "eli3", "salad0", "salad1", "salad2"]}[A]
    for k in list(THINGS):
        if k not in keep:
            for o in THINGS.pop(k):
                bpy.data.objects.remove(o)
    if A == "1":
        for i in range(6):
            off(f"rack{i}", i * 0.30)
        shoot("rackA", (0.3, -0.75, 0.24), (0.3, 0, 0.12), 42, 800, 420, only=["rack0", "rack1", "rack2"])
        shoot("rackB", (1.2, -0.75, 0.24), (1.2, 0, 0.12), 42, 800, 420, only=["rack3", "rack4", "rack5"], floor=-0.0)
        sheet(["rackA", "rackB"], "plants1", 1)
    if A == "2":
        off("pothos", 1.0)
        off("vase", 2.0)
        off("hanging", 3.0)
        shoot("peace", (0.1, -0.85, 0.40), (0, 0, 0.20), 50)
        shoot("pothos", (1.0, -0.50, 0.26), (1, 0, 0.04), 50, floor=-0.3)
        shoot("vase", (2.0, -0.65, 0.3), (2, 0, 0.18), 50)
        shoot("hanging", (3.0, -1.7, -0.75), (3, 0, -0.55), 50, floor=-2)
        sheet(["peace", "pothos", "vase", "hanging"], "plants2", 2)
    if A == "3":
        off("crew", 0.5)
        off("eli3", 1.0)
        for i in range(3):
            off(f"salad{i}", 1.6 + i * 0.16)
        shoot("bonsai", (0.0, -0.75, 0.30), (0, 0, 0.17), 55)
        shoot("crew", (0.5, -0.55, 0.32), (0.5, 0, 0.07), 55)
        shoot("eli3", (1.0, -0.55, 0.26), (1, 0, 0.11), 55)
        shoot("salad", (1.76, -0.45, 0.34), (1.76, 0, 0.03), 50)
        sheet(["bonsai", "crew", "eli3", "salad"], "plants3", 2)
    if A == "1":
        for k in THINGS:
            print(k, sum(len(o.data.vertices) for o in THINGS[k]))
