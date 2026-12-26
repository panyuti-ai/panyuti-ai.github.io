"""On the desk and on the book shelf: laptop, headphones, eight books, a globe of the Moon."""
from PIL import Image, ImageDraw, ImageFont

from kit import *


def font(px, bold=False):
    for d, _, fs in os.walk(os.path.dirname(bpy.__file__)):
        for f in fs:
            if f == "Inter.woff2" or f == "DejaVuSans.ttf":
                return ImageFont.truetype(os.path.join(d, f), px)
    return ImageFont.load_default(px)


def picture(name, w, h, bg, fn):
    im = Image.new("RGB", (w, h), bg)
    fn(ImageDraw.Draw(im), w, h)
    p = f"{OUT}/{name}.png"
    im.save(p)
    return p


# ---- laptop
U = 0.0200  # one key
ROWS = [
    (0.0, 0.58, [(1.0357, s) for s in ["esc"] + [f"F{i}" for i in range(1, 13)] + ["o"]]),
    (0.62, 0.92, [(1, s) for s in "` 1 2 3 4 5 6 7 8 9 0 - =".split()] + [(1.5, "delete")]),
    (1.56, 0.92, [(1.5, "tab")] + [(1, s) for s in "Q W E R T Y U I O P [ ] \\".split()]),
    (2.50, 0.92, [(1.75, "caps")] + [(1, s) for s in "A S D F G H J K L ; '".split()] + [(1.75, "return")]),
    (3.44, 0.92, [(2.25, "shift")] + [(1, s) for s in "Z X C V B N M , . /".split()] + [(2.25, "shift")]),
    (4.38, 0.92, [(1, "fn"), (1, "ctrl"), (1, "opt"), (1.25, "cmd"), (5, ""), (1.25, "cmd"), (1, "opt")]),
]
X0, Y0 = -7.25 * U, 0.0905  # left and back edge of the keys


def laptop():
    thing("laptop")
    px = 6000
    kw, kh = 14.5 * U, 5.36 * U

    def draw(g, w, h):
        for y, hh, keys in ROWS:
            x = 0
            for kwid, s in keys:
                if s:
                    a, b = (x + kwid / 2) * U * px, (y + hh / 2) * U * px
                    size = 62 if len(s) == 1 else 30
                    g.text((a, b), s, font=font(size), fill=(255, 255, 255), anchor="mm")
                x += kwid
        for i, s in enumerate("\u25c2\u25b8"):
            pass

    legends = picture("legends", int(kw * px), int(kh * px), (0, 0, 0), draw)

    def keylook(t):
        k = t.picture(legends, X0, Y0 - kh, X0 + kw, Y0, "xy")["Color"]
        up = t.math("GREATER_THAN", t.xyz(t.normal)[2], 0.9)
        c = t.light("#23262b", t.ramp(t.noise(60, 4), 0.2, 0.8, 0.8, 1.2))
        return t.mix(c, "#d9dde2", t.math("MULTIPLY", k, up)), 0.5

    look("keys", keylook, 0.5)

    def alu(t):
        q = t.xyz()
        c = t.light("#c4c9cf", t.ramp(t.noise(26, 4), 0.2, 0.8, 0.95, 1.05))
        # small holes left and right of the keys, for the sound
        side = t.math("COMPARE", t.math("ABSOLUTE", q[0]), 0.1565, 0.0052)
        deep = t.math("COMPARE", q[1], 0.037, 0.053)
        top = t.math("MULTIPLY", t.math("GREATER_THAN", q[2], 0.0128), t.math("LESS_THAN", q[2], 0.0145))
        dots = t.math("LESS_THAN", t.cells(560, rand=0.0), 0.36)
        k = t.math("MULTIPLY", t.math("MULTIPLY", side, deep), t.math("MULTIPLY", top, dots))
        h = t.math("ADD", t.ramp(t.noise(2600, 1), 0.2, 0.8, 0.47, 0.53), t.math("MULTIPLY", k, -0.35))
        return t.mix(c, "#33363b", k), h

    look("alu", alu, 0.34, 0.8)
    plain("black", "#141518", 0.06, rough=0.4)
    plain("black glass", "#08090b", 0.02, rough=0.08)
    plain("rubber", "#1b1c1f", 0.1, bumps=0.06, rough=0.85)
    body = plate(rect(0.34, 0.235, 0.012, 5), 0.0118, 0.0022, 3, step=0.028)
    add(move(body, (0, 0, 0.0018)), "alu", "alu", 1.5)
    add(move(plate(rect(kw + 0.004, kh + 0.004, 0.004, 3), 0.0003, 0), (0, Y0 - kh / 2, 0.0135)), "black", "matt", 0.6)
    for y, hh, keys in ROWS:
        x = 0
        for kwid, s in keys:
            k = box(kwid * U - 0.0026, hh * U - 0.0022, 0.0014, 0.0007, 1, open_=("z-",))
            add(move(k, (X0 + (x + kwid / 2) * U, Y0 - (y + hh / 2) * U, 0.0137)), "keys", "satin", 2.4)
            x += kwid
    for dx, dy, h in ((0, 0.23, 0.44), (1, 0.23, 0.44), (2, 0.23, 0.44), (1, -0.25, 0.44)):  # the arrows
        k = box(U - 0.0026, h * U - 0.0010, 0.0014, 0.0007, 1, open_=("z-",))
        add(move(k, (X0 + (11.5 + dx + 0.5) * U, Y0 - (4.38 + 0.46 + dy) * U, 0.0137)), "keys", "satin", 2.0)
    pad = plate(rect(0.118, 0.072, 0.005, 4), 0.0004, 0.0002, 1, step=0.03)
    look("pad", lambda t: (t.light("#aeb3b9", t.ramp(t.noise(30, 3), 0.2, 0.8, 0.97, 1.03)), 0.5), 0.3, 0.5)
    add(move(plate(rect(0.1192, 0.0732, 0.0056, 4), 0.0003, 0), (0, -0.0665, 0.01345)), "black", "matt", 0.4)
    add(move(pad, (0, -0.0665, 0.0136)), "pad", "alu", 0.8)
    # openings on both sides, and the notch for a finger at the front
    for s in (-1, 1):
        for y, w in ((0.085, 0.009), (0.068, 0.009), (0.05, 0.0045 if s < 0 else 0.013)):
            add(move(plate(rect(w, 0.0032, 0.0016, 3), 0.0004, 0), (s * 0.17005, y, 0.0078), (90, 0, s * 90)), "black", "matt", 0.5)
    add(move(plate(rect(0.05, 0.003, 0.0012, 3), 0.0004, 0), (0, -0.1177, 0.0125), (90, 0, 0)), "black", "matt", 0.5)
    for x in (-0.14, 0.14):
        for y in (-0.095, 0.095):
            add(move(lathe([(0.008, 0.002), (0.0078, 0), (0, 0)], 12), (x, y, 0)), "rubber", "matt", 0.2)
    # the lid stands on the hinge and leans back
    lid = []
    outer = move(plate(rect(0.34, 0.225, 0.011, 5), 0.0052, 0.0016, 3, step=0.03), (0, 0.0074, 0.1125), (90, 0, 0))
    lid.append((outer, "alu", "alu", 0.8))
    lid.append((move(plate(rect(0.335, 0.220, 0.009, 5), 0.0012, 0.0003, 1, step=0.05), (0, 0.0010, 0.1125), (90, 0, 0)), "black glass", "gloss", 0.4))
    lid.append((move(lathe([(0, 0.0004), (0.0016, 0.0004), (0.0018, 0)], 14), (0, -0.0003, 0.2188), (90, 0, 0)), "black", "gloss", 1))
    moon = [(math.cos(a) * 0.017, math.sin(a) * 0.017) for a in np.linspace(-2.2, 2.2, 26)]
    moon += [(math.cos(a) * 0.0146 - 0.0068 + 0.0136, math.sin(a) * 0.0146) for a in np.linspace(2.0, -2.0, 0)]
    moon += [(-0.010 + 0.0136 * (1 - (2 * k - 1) ** 2) + 0.0002, -0.0137 * -(1 - 2 * k)) for k in np.linspace(0.03, 0.97, 16)]
    lid.append((move(plate(moon, 0.0003, 0), (0, 0.0074, 0.125), (90, 0, 180)), "black glass", "gloss", 0.6))
    lid.append((move(tube([(-0.12, 0, 0), (0.12, 0, 0)], 0.0052, 2, 14), (0, 0.004, 0.0032)), "black", "satin", 0.4))
    for o, *k in lid:
        o.data.transform(Matrix.Translation((0, 0.115, 0.012)) @ Matrix.Rotation(-0.24, 4, "X"))
        add(o, *k)


# ---- headphones
def leather(name, col, dark, f=1.0):
    def fn(t):
        n = t.cells(1300 * f, "DISTANCE_TO_EDGE")
        fold = t.noise(70, 6, 0.65, warp=0.6)
        c = t.mix(dark, col, t.ramp(fold, 0.32, 0.60))
        return c, t.math("ADD", t.ramp(n, 0.0, 0.18, 0.40, 0.52), t.ramp(fold, 0.3, 0.7, -0.10, 0.10))

    return look(name, fn, 0.55)


def headphones():
    thing("headphones")
    leather("pads", "#3a332f", "#221d1b")
    leather("tan", "#b9793f", "#8d5526")
    plain("shell dark", "#24272d", 0.07, bumps=0.05, bf=2000, rough=0.45)
    look("mesh", lambda t: (t.mix("#0c0d0f", "#3a3d42", t.ramp(t.cells(700, rand=0.0), 0.3, 0.5)), 0.5), 0.9)
    brushed("brass", "#d9a24e", "#b07c2e")
    P = []
    e, zc = lambda n: [(math.cos(a) * 0.0365, math.sin(a) * 0.044) for a in np.arange(n) / n * 2 * PI], 0.046
    for s in (-1, 1):
        ln = np.array([(s * 0.0585, y * 0.72, z * 0.74) for y, z in e(56)])
        cross = [(math.cos(a) * 0.0130 * (1 + 0.10 * math.cos(2 * a)), math.sin(a) * 0.0112) for a in np.arange(16) / 16 * 2 * PI]
        pad = sweep(ln, cross, closed=True, up=(1, 0, 0), smooth=180)
        p = points(pad)
        nz = cloud(p, 3, 170)[:, None] * 0.0007 + cloud(p, 5, 60)[:, None] * 0.0008
        shape(pad, lambda q: q + (q - q.mean(0)) / np.linalg.norm(q - q.mean(0), axis=1)[:, None] * nz)
        P.append((pad, "pads", "satin", 1.4))
        P.append((move(plate([(a * 0.62, b * 0.66) for a, b in e(28)], 0.001, 0), (s * 0.058, 0, 0), (90, 0, 90)), "mesh", "matt", 0.6))
        prof = [(1.0, 0.0), (1.02, 0.002), (1.02, 0.013), (0.99, 0.018), (0.86, 0.0245), (0.79, 0.0262), (0.785, 0.0252)]
        q = lathe([(r * 0.0405, z) for r, z in prof], 48, smooth=35)
        P.append((move(q, (s * 0.0695, 0, 0), (0, s * 90, 0), (1.12, 0.90, 1)), "shell dark", "satin", 1.0))
        q = lathe([(r * 0.0405, z) for r, z in [(0.785, 0.0254), (0.77, 0.0268), (0.74, 0.0268), (0.725, 0.0255)]], 48, smooth=30)
        P.append((move(q, (s * 0.0695, 0, 0), (0, s * 90, 0), (1.12, 0.90, 1)), "brass", "metal", 1.0))
        q = lathe([(r * 0.0405, z) for r, z in [(0.725, 0.0255), (0.5, 0.0262), (0.2, 0.0266), (0, 0.0266)]], 48)
        P.append((move(q, (s * 0.0695, 0, 0), (0, s * 90, 0), (1.12, 0.90, 1)), "tan", "satin", 1.0))
        # the fork that holds the cup
        for k in (-1, 1):
            f = [(s * 0.081, k * 0.0395, 0.002), (s * 0.083, k * 0.040, 0.020), (s * 0.0855, k * 0.029, 0.0445), (s * 0.0865, k * 0.010, 0.0535), (s * 0.0865, 0, 0.0545)]
            P.append((tube(f, 0.0024, 18, 8), "brass", "metal", 0.8))
            P.append((move(lathe([(0, 0.004), (0.0042, 0.004), (0.0046, 0.003), (0.0046, 0)], 14), (s * 0.081, k * 0.0376, 0.002), (-k * 90, 0, 0)), "brass", "metal", 0.6))
        P.append((tube([(s * 0.0865, 0, 0.052), (s * 0.0868, 0, 0.066), (s * 0.0862, 0, 0.082)], 0.0031, 6, 10), "brass", "metal", 0.8))
    arch = lambda a, b, a0, n: np.array([(math.sin(t) * a, 0, 0.074 + math.cos(t) * b) for t in np.linspace(-a0, a0, n)])
    band = sweep(arch(0.0865, 0.078, 1.62, 46), rect(0.030, 0.0052, 0.0024, 3), scale=[(0.62 + 0.38 * min(1, (1 - abs(2 * i / 45 - 1)) * 5), 1) for i in range(46)], smooth=50, up=(0, 1, 0), turn=[PI / 2] * 46)
    P.append((band, "tan", "satin", 1.0))
    n = 60
    puff = [1 - 0.42 * abs(math.cos(PI * 5 * i / (n - 1))) ** 7 if 0 < i < n - 1 else 0.3 for i in range(n)]
    cush = sweep(arch(0.0800, 0.0715, 1.05, n), [(math.cos(a) * 0.0165, math.sin(a) * 0.0070) for a in np.arange(14) / 14 * 2 * PI], scale=[(0.92 + 0.08 * p, p) for p in puff], smooth=180, up=(0, 1, 0), turn=[PI / 2] * n)
    P.append((cush, "pads", "satin", 1.2))
    # it lies on the desk: both cups and the band touch the wood
    lo, hi = 0.5, 1.57
    cups = np.vstack([points(o) for o, *_ in P if points(o)[:, 2].max() < 0.07])
    top = points(band)
    down = lambda q, a: (q[:, 2] * math.cos(a) - q[:, 1] * math.sin(a)).min()
    for _ in range(30):
        a = (lo + hi) / 2
        lo, hi = (a, hi) if down(top, a) > down(cups, a) else (lo, a)
    for o, *k in P:
        add(move(o, rot=(-math.degrees(a), 0, 0)), *k)
    z = min(points(o)[:, 2].min() for o in THINGS["headphones"])
    for o in THINGS["headphones"]:
        move(o, (0, 0, -z))


def brushed(name, col, dark, rough=0.3, along=(6, 6, 900)):
    def fn(t):
        n = t.noise(along, 3)
        c = t.mix(dark, col, t.ramp(t.noise(22, 5), 0.25, 0.6, 0.55, 1.0))
        return t.light(c, t.ramp(n, 0.2, 0.8, 0.90, 1.08)), t.ramp(n, 0.2, 0.8, 0.46, 0.54)

    return look(name, fn, rough, 1.0)


# ---- books
BOOKS = [  # thick, high, deep, colour, ink, word, sign
    (0.034, 0.222, 0.150, "#7a2f25", "#e3bd74", "MOON", "moon"),
    (0.026, 0.205, 0.142, "#1f3a56", "#d9c08a", "STARS", "star"),
    (0.041, 0.236, 0.160, "#d9cdb4", "#3b3a38", "MAPS", "map"),
    (0.021, 0.190, 0.132, "#3f5d4b", "#e8dcc0", "TEA", "leaf"),
    (0.030, 0.214, 0.150, "#c98a35", "#2b2420", "WAVES", "wave"),
    (0.037, 0.228, 0.156, "#2b2b33", "#c9ccd2", "KERNEL", "grid"),
    (0.024, 0.198, 0.138, "#5c7f8f", "#f1ead8", "CLOUDS", "cloud"),
    (0.029, 0.209, 0.146, "#8c4a3a", "#f0dfc0", "ROBOTS", "bot"),
    (0.032, 0.218, 0.150, "#c9b7a0", "#5a2f22", "RIVERS", "wave"),
    (0.027, 0.201, 0.140, "#31343c", "#d8a24a", "NIGHT", "moon"),
    (0.036, 0.225, 0.155, "#2f6a6a", "#f0e2c0", "ORBITS", "map"),
    (0.023, 0.193, 0.134, "#a8553a", "#f3e6cc", "LINUX", "grid"),
]


def sign(g, kind, x, y, r, w):
    c = 255
    if kind == "moon":
        g.ellipse((x - r, y - r, x + r, y + r), fill=c)
        g.ellipse((x - r * 0.35, y - r * 1.05, x + r * 1.5, y + r * 0.85), fill=0)
    elif kind == "star":
        for k, q in ((0, 1), (0.785, 0.55)):
            for i in range(4):
                a = k + i * PI / 2
                b = 0.16
                g.polygon([(x + math.cos(a) * r * q, y + math.sin(a) * r * q), (x + math.cos(a + 0.785) * r * b * 1.4, y + math.sin(a + 0.785) * r * b * 1.4), (x, y), (x + math.cos(a - 0.785) * r * b * 1.4, y + math.sin(a - 0.785) * r * b * 1.4)], fill=c)
    elif kind == "map":
        g.ellipse((x - r, y - r, x + r, y + r), outline=c, width=w)
        g.ellipse((x - r * 0.45, y - r, x + r * 0.45, y + r), outline=c, width=w)
        g.line((x - r, y, x + r, y), fill=c, width=w)
    elif kind == "leaf":
        g.chord((x - r, y - r, x + r, y + r), 200, 340, fill=c)
        g.ellipse((x - r * 0.45, y - r, x + r * 0.45, y + r), fill=c)
        g.line((x, y - r, x, y + r), fill=0, width=w)
    elif kind == "wave":
        for k in range(3):
            pts = [(x - r + 2 * r * i / 24, y + (k - 1) * r * 0.6 + math.sin(i / 24 * 4 * PI) * r * 0.2) for i in range(25)]
            g.line(pts, fill=c, width=w, joint="curve")
    elif kind == "grid":
        for i in range(3):
            for j in range(3):
                q = r * 0.24
                a, b = x + (i - 1) * r * 0.68, y + (j - 1) * r * 0.68
                g.rectangle((a - q, b - q, a + q, b + q), fill=c)
    elif kind == "cloud":
        for a, b, q in ((-0.45, 0.1, 0.42), (0.1, -0.15, 0.55), (0.55, 0.15, 0.38)):
            g.ellipse((x + a * r - q * r, y + b * r - q * r, x + a * r + q * r, y + b * r + q * r), fill=c)
        g.rectangle((x - r * 0.45, y + r * 0.1, x + r * 0.55, y + r * 0.52), fill=c)
    else:
        g.rounded_rectangle((x - r * 0.8, y - r * 0.6, x + r * 0.8, y + r * 0.7), r * 0.3, outline=c, width=w)
        for s in (-1, 1):
            g.ellipse((x + s * r * 0.35 - r * 0.15, y - r * 0.12, x + s * r * 0.35 + r * 0.15, y + r * 0.18), fill=c)
        g.line((x, y - r * 0.6, x, y - r), fill=c, width=w)


def book(i):
    t, h, d, col, ink, word, kind = BOOKS[i]
    thing(f"book{i}")
    px = 6000
    im = Image.new("L", (int(t * px), int(h * px)), 0)
    g = ImageDraw.Draw(im)
    W, H = im.size
    for y in (0.05, 0.065, 0.20, 0.80, 0.935, 0.95):
        g.rectangle((0, H * y, W, H * y + H * (0.006 if y in (0.05, 0.95) else 0.003)), fill=235)
    q = Image.new("L", (int(H * 0.5), W), 0)
    size = int(W * (0.52 if t < 0.03 else 0.46))
    while font(size).getlength(word) * 1.12 > H * 0.46:
        size -= 4
    ImageDraw.Draw(q).text((H * 0.25, W * 0.5), " ".join(word) if len(word) < 6 else word, font=font(int(size * 0.92)), fill=255, anchor="mm", stroke_width=3, stroke_fill=255)
    im.paste(q.rotate(-90, expand=True), (0, int(H * 0.25)))
    sign(g, kind, W / 2, H * 0.133, min(W * 0.30, H * 0.05), 10)
    sign(g, "star" if i % 2 else "moon", W / 2, H * 0.868, W * 0.17, 8)
    f = f"{OUT}/book{i}.png"
    im.save(f)

    def cloth(t_):
        q = t_.xyz()
        k = t_.picture(f, 0, 0, t, h, "xz")["Color"]
        front = t_.math("LESS_THAN", q[1], -d / 2 + 0.012)
        k = t_.math("MULTIPLY", t_.math("MULTIPLY", k, front), t_.ramp(t_.noise(240, 4), 0.30, 0.42, 0.55, 1.0))
        edge = t_.math("MAXIMUM", t_.ramp(q[2], 0.006, 0.0), t_.ramp(q[2], h - 0.006, h))
        worn = t_.math("MULTIPLY", edge, t_.ramp(t_.noise(180, 5), 0.45, 0.62))
        c = t_.light(col, t_.ramp(t_.noise(18, 5), 0.2, 0.8, 0.82, 1.16))
        c = t_.light(c, t_.ramp(t_.noise((3000, 3000, 700), 2), 0.25, 0.75, 0.90, 1.10))
        c = t_.mix(c, "#cbbfa8", t_.math("MULTIPLY", worn, 0.55))
        return t_.mix(c, ink, k), t_.math("ADD", t_.ramp(t_.noise(1500, 2), 0.2, 0.8, 0.40, 0.56), t_.math("MULTIPLY", k, -0.12))

    look(f"cloth{i}", cloth, 0.75)
    if "pages" not in LOOKS:
        look("pages", lambda t_: (t_.light("#e6dcc4", t_.ramp(t_.noise((5200, 3, 3), 2), 0.25, 0.75, 0.70, 1.10)), t_.ramp(t_.noise((5200, 3, 3), 2), 0.2, 0.8, 0.40, 0.60)), 0.9)
    b, y0, y1 = 0.0024, -d / 2, d / 2
    n = 9
    a = np.linspace(0, PI, n)
    bulge = t * 0.16 + 0.002
    outer = [(0, y1), (0, y0 + 0.010), (0.0012, y0 + 0.0075), (0, y0 + 0.005)] + [(t / 2 - math.cos(k) * t / 2, y0 + 0.004 - math.sin(k) * bulge) for k in a] + [(t, y0 + 0.005), (t - 0.0012, y0 + 0.0075), (t, y0 + 0.010), (t, y1)]
    ib = b * 0.8
    inner = [(t - b, y1), (t - b, y0 + 0.006)] + [(t / 2 + math.cos(k) * (t / 2 - b), y0 + 0.006 - math.sin(k) * (bulge - ib)) for k in a] + [(b, y0 + 0.006), (b, y1)]
    add(plate(outer + inner, h, 0.0006, 1, step=0.05), f"cloth{i}", "matt", 1.0)
    pg = box(t - 2 * b, d - 0.012, h - 0.007, 0, step=0.05, open_=("z-", "x-", "x+", "y-"))
    shape(pg, lambda p: p + np.stack([p[:, 0] * 0, (p[:, 1] > 0) * -0.10 * t * (1 - (p[:, 0] / (t / 2)) ** 2), p[:, 2] * 0], 1))
    add(move(pg, (t / 2, 0.002, 0.0035)), "pages", "matt", 0.8)


# ---- a globe of the Moon
def moon():
    thing("moon")
    R = 0.088

    def fn(t):
        sea = t.ramp(t.noise(13, 5, 0.6, warp=0.5), 0.50, 0.60)
        c = t.mix("#b9b4ab", "#77746f", sea)
        c = t.light(c, t.ramp(t.noise(60, 6, 0.65), 0.2, 0.8, 0.80, 1.20))
        h = t.ramp(t.noise(110, 6), 0.2, 0.8, -0.10, 0.10)
        for f, deep in ((28, 0.34), (62, 0.24), (140, 0.16)):
            d = t.cells(f)
            rim = t.math("MULTIPLY", t.ramp(d, 0.20, 0.30), t.ramp(d, 0.46, 0.31))
            bowl = t.ramp(d, 0.29, 0.10)
            own = t.math("GREATER_THAN", t.xyz(t.cells(f, out="Color"))[0], 0.45)
            k = t.math("MULTIPLY", own, deep)
            h = t.math("ADD", h, t.math("MULTIPLY", k, t.math("SUBTRACT", t.math("MULTIPLY", rim, 0.45), bowl)))
            c = t.light(c, t.math("ADD", 1.0, t.math("MULTIPLY", k, t.math("SUBTRACT", t.math("MULTIPLY", rim, 0.5), t.math("MULTIPLY", bowl, 0.7)))))
        return c, t.math("ADD", 0.5, h)

    look("lunar", fn, 0.9)
    brushed("brass", "#d9a24e", "#b07c2e")
    look("turned", wood("#5b3520", "#2f180d", "z"), 0.35)
    zc = 0.158
    add(move(ball(R, 52, 34), (0, 0, zc), (0, -23, 0)), "lunar", "matt", 1.7)
    # a half ring of brass holds it at both ends
    a = np.linspace(-PI / 2, PI / 2, 34)
    arc = np.stack([np.cos(a) * -(R + 0.010), a * 0, np.sin(a) * (R + 0.010)], 1)
    ringo = sweep(arc, rect(0.011, 0.0034, 0.001, 2), smooth=40, up=(0, 1, 0), turn=[PI / 2] * 34)
    add(move(ringo, (0, 0, zc), (0, -23, 0)), "brass", "metal", 1.2)
    for s in (-1, 1):
        pin = lathe([(0.0028, 0), (0.0028, 0.013), (0.0052, 0.0135), (0.0056, 0.0165), (0.0035, 0.020), (0, 0.0205)], 16)
        q = move(pin, (0, 0, R - 0.002), size=(1, 1, 1))
        if s < 0:
            move(q, rot=(180, 0, 0))
        add(move(q, (0, 0, zc), (0, -23, 0)), "brass", "metal", 0.8)
    low = zc - R - 0.013
    foot = [(0, 0.0), (0.056, 0.0), (0.058, 0.003), (0.0575, 0.008), (0.050, 0.0125), (0.040, 0.0145), (0.030, 0.019), (0.017, 0.024), (0.012, 0.031), (0.0115, low - 0.010), (0.0145, low - 0.006), (0.010, low + 0.001)]
    x = 0
    add(move(lathe(foot[1:], 40), (x, 0, 0)), "turned", "satin", 1.2)
    add(move(lathe([(0.0585, 0.0032), (0.0592, 0.0045), (0.0588, 0.0058)], 40), (x, 0, 0)), "brass", "metal", 0.4)
    add(move(lathe([(0.0088, 0), (0.0088, 0.004), (0.006, 0.0075), (0, 0.008)], 16), (x, 0, low - 0.003)), "brass", "metal", 0.5)


def wood(a, b, along="x", f=1.0):
    """long fibres, dark pores, and rings of the tree that wander a little"""
    k = dict(x=(5 * f, 90 * f, 90 * f), y=(90 * f, 5 * f, 90 * f), z=(90 * f, 90 * f, 5 * f))[along]
    p = dict(x=(40 * f, 1500 * f, 1500 * f), y=(1500 * f, 40 * f, 1500 * f), z=(1500 * f, 1500 * f, 40 * f))[along]

    def fn(t):
        ringy = t.noise(k, 5, 0.6, warp=0.8)
        pore = t.noise(p, 2)
        c = t.mix(b, a, t.ramp(ringy, 0.36, 0.62))
        c = t.light(c, t.ramp(t.noise(7, 3), 0.2, 0.8, 0.86, 1.14))
        c = t.mix(c, b, t.math("MULTIPLY", t.ramp(pore, 0.44, 0.30), 0.75))
        return c, t.math("ADD", t.ramp(pore, 0.30, 0.46, 0.36, 0.52), t.ramp(ringy, 0.3, 0.7, -0.03, 0.03))

    return fn


def build():
    laptop()
    headphones()
    for i in range(len(BOOKS)):
        book(i)
    moon()


if __name__ == "__main__":
    start()
    build()
    x = 0.8
    for i in range(len(BOOKS)):  # stand in a row for the picture
        for o in THINGS[f"book{i}"]:
            o.location.x = x
        x += BOOKS[i][0] + 0.001
    for o in THINGS["headphones"]:
        o.location.x = 0.4
    for o in THINGS["moon"]:
        o.location.x = 1.35
    shoot("laptop", (0.22, -0.42, 0.36), (0, 0.0, 0.07), 60)
    shoot("phones", (0.55, -0.32, 0.22), (0.4, 0.04, 0.03), 75)
    shoot("books", (0.85, -0.6, 0.28), (0.93, 0, 0.11), 70)
    shoot("moon", (1.35, -0.6, 0.24), (1.35, 0, 0.12), 80)
    for k in THINGS:
        print(k, sum(len(o.data.vertices) for o in THINGS[k]), sum(len(o.data.polygons) for o in THINGS[k]))
    sheet(["laptop", "phones", "books", "moon"], "desk", 2)
