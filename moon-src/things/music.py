"""The music corner: sideboard, two speakers, a record player, records in a crate."""
from desk import brushed, picture, wood
from kit import *


def screw(at, r=0.0026, look_="steel", rot=(90, 0, 0)):
    o = lathe([(r * 0.42, 0.0002), (r * 0.42, 0.0011), (r * 0.85, 0.0011), (r, 0.0006), (r, -0.0005)][::-1], 12, smooth=30)
    add(move(o, at, rot), look_, "metal", 0.6)
    add(move(lathe([(r * 0.44, 0.0003), (0, 0.0003)], 8), at, rot), "black", "matt", 0.3)


def surfaces():
    look("walnut", wood("#7d4d2e", "#3c2112", "z"), 0.4)
    look("walnut x", wood("#7d4d2e", "#3c2112", "x"), 0.4)
    look("pine", wood("#d3a86f", "#a87642", "x", 0.8), 0.6)
    look("pine y", wood("#d3a86f", "#a87642", "y", 0.8), 0.6)
    brushed("steel", "#c9ced4", "#8d949c", 0.28)
    brushed("gold", "#d9a24e", "#b07c2e", 0.3)
    plain("black", "#141518", 0.06, rough=0.4)
    plain("baffle", "#1d1f23", 0.08, bumps=0.10, bf=1500, rough=0.6)
    plain("surround", "#121315", 0.06, rough=0.42)
    plain("deck", "#e6e0d3", 0.03, f=12, bumps=0.02, bf=2400, rough=0.4)
    plain("mat", "#1b1c1f", 0.10, bumps=0.12, bf=1800, rough=0.9)

    def weave(t):  # yellow woven cone
        q = t.xyz()
        a = t.math("SINE", t.math("MULTIPLY", t.math("ADD", q[0], q[2]), 2600.0))
        b = t.math("SINE", t.math("MULTIPLY", t.math("SUBTRACT", q[0], q[2]), 2600.0))
        k = t.ramp(t.math("MULTIPLY", a, b), -0.5, 0.5)
        return t.light(t.mix("#a87a1e", "#e3b64a", k), t.ramp(t.noise(30, 3), 0.2, 0.8, 0.9, 1.08)), t.math("ADD", 0.36, t.math("MULTIPLY", k, 0.26))

    look("cone", weave, 0.5)

    def vinyl(t):
        q = t.xyz()
        r = t.math("SQRT", t.math("ADD", t.math("MULTIPLY", q[0], q[0]), t.math("MULTIPLY", q[1], q[1])))
        n = t.node("ShaderNodeTexNoise", noise_dimensions="1D")
        t.put(n.inputs["W"], t.math("MULTIPLY", r, 1500.0))
        n.inputs["Detail"].default_value = 3
        n2 = t.node("ShaderNodeTexNoise", noise_dimensions="1D")
        t.put(n2.inputs["W"], t.math("MULTIPLY", r, 90.0))
        k = t.ramp(n.outputs[0], 0.3, 0.7)
        c = t.light("#1c1d22", t.math("ADD", t.math("MULTIPLY", k, 0.7), t.ramp(n2.outputs[0], 0.35, 0.65, 0.5, 1.1)))
        gap = None
        for g in (0.0585, 0.076, 0.0935, 0.112, 0.128):
            b = t.math("COMPARE", r, g, 0.0008)
            gap = b if gap is None else t.math("ADD", gap, b)
        return t.mix(c, "#07080a", gap), t.math("ADD", 0.42, t.math("MULTIPLY", k, 0.16))

    look("vinyl", vinyl, 0.25)


def sideboard():
    """1.62 wide, its top is at 0.628. '@wood' is the wood of the room"""
    thing("sideboard")
    L, D = 1.62, 0.50
    add(move(box(L + 0.02, D + 0.02, 0.022, 0.005, 2, 0.045, open_=("z-",)), (0, 0, 0.606)), "@wood")
    for s in (-1, 1):
        add(move(box(0.022, D, 0.456, 0.003, 1, 0.05, open_=("z+",)), (s * (L / 2 - 0.011), 0, 0.150)), "@wood")
    add(move(box(L - 0.044, D, 0.022, 0.003, 1, 0.05), (0, 0, 0.150)), "@wood")
    add(move(box(L - 0.044, 0.02, 0.43, 0, 1, 0.08, open_=("y-",)), (0, D / 2 - 0.02, 0.172)), "@wood")
    add(move(box(L - 0.044, D - 0.05, 0.43, 0, 1, 0.10, open_=("y+", "z+", "z-", "x+", "x-")), (0, 0.012, 0.172)), "@wood")
    w = (L - 0.044 - 4 * 0.004) / 3
    for i in range(3):
        x = -L / 2 + 0.022 + 0.004 + w / 2 + i * (w + 0.004)
        for s in (-1, 1):  # frame of the door
            add(move(box(0.026, 0.020, 0.424, 0.002, 1, 0.07, open_=("y+",)), (x + s * (w / 2 - 0.013), -D / 2 + 0.012, 0.175)), "@wood")
            add(move(box(w - 0.052, 0.020, 0.026, 0.002, 1, 0.07, open_=("y+", "x+", "x-")), (x, -D / 2 + 0.012, 0.175 if s < 0 else 0.573)), "@wood")
        n = 22
        g = (w - 0.052) / n
        for j in range(n):  # round slats
            a = np.linspace(0, PI, 6)
            prof = [(math.cos(k) * g * 0.47, -math.sin(k) * 0.0085) for k in a]
            v = [(px, py, z) for z in np.linspace(0, 0.372, 6) for px, py in prof]
            f = [(r * 6 + c, r * 6 + c + 1, r * 6 + c + 7, r * 6 + c + 6) for r in range(5) for c in range(5)]
            uv = [(v[k][2] + (j * 0.37) % 1, v[k][0] + j * 0.013) for q in f for k in q]
            o = fix(new(v, f, uv, 180))
            if o.data.polygons[2].normal.y > 0:
                o.data.flip_normals()
            add(move(o, (x - w / 2 + 0.026 + (j + 0.5) * g, -D / 2 + 0.014, 0.201)), "@wood")
        add(move(lathe([(0.0045, 0), (0.0045, 0.010), (0.0095, 0.0135), (0.0112, 0.018), (0.0098, 0.0225), (0, 0.024)], 18), (x + (w / 2 - 0.013) * (1 if i < 2 else -1), -D / 2 + 0.002, 0.40), (90, 0, 0)), "gold", "metal", 0.6)
    for s in (-1, 1):
        for y in (-0.185, 0.185):
            top, low = np.array([s * (L / 2 - 0.12), y, 0.155]), np.array([s * (L / 2 - 0.075), y * 1.13, 0.0])
            at = lambda k: top + (low - top) * k
            add(sweep([at(0), at(0.45), at(0.86)], circle(0.018, 14), scale=[1, 0.86, 0.68]), "@wood")
            add(sweep([at(0.855), at(1)], circle(0.0126, 14)), "gold", "metal", 0.4)


def speaker():
    thing("speaker")
    W, D, H = 0.2, 0.2, 0.31
    q = [(-W / 2, -D / 2), (W / 2, -D / 2), (W / 2, D / 2), (-W / 2, D / 2)]
    shell = move(box(W, D, H, 0.004, 3, 0.05), (0, 0, 0))
    bm = bmesh.new()
    bm.from_mesh(shell.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.y < -0.99], context="FACES")
    bm.to_mesh(shell.data)
    bm.free()
    add(shell, "walnut", "satin", 1.0)
    # the walnut edge goes a little way in
    rim = [(-W / 2 + 0.004, 0.004), (W / 2 - 0.004, 0.004), (W / 2 - 0.004, H - 0.004), (-W / 2 + 0.004, H - 0.004)]
    v = [(x, -D / 2, z) for x, z in rim] + [(x * 0.90, -D / 2, 0.012 + (z - 0.004) * (H - 0.024) / (H - 0.008)) for x, z in rim] + [(x * 0.90, -D / 2 + 0.010, 0.012 + (z - 0.004) * (H - 0.024) / (H - 0.008)) for x, z in rim]
    f = [(i + k * 4, (i + 1) % 4 + k * 4, (i + 1) % 4 + 4 + k * 4, i + 4 + k * 4) for k in range(2) for i in range(4)]
    add(new(v, f, smooth=20), "walnut", "satin", 0.8)
    n, m = 18, 28
    v = [(-0.0866 + 0.1732 * i / n, -D / 2 + 0.009, 0.011 + (H - 0.022) * j / m) for j in range(m + 1) for i in range(n + 1)]
    f = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(m) for i in range(n)]
    inside = lambda q: all(math.hypot(v[k][0], v[k][2] - 0.110) < 0.066 for k in q) or all(math.hypot(v[k][0], v[k][2] - 0.238) < 0.042 for k in q)
    f = [q for q in f if not inside(q)]  # holes for the cones
    add(new(v, f), "baffle", "matt", 1.0)
    y0 = -D / 2 + 0.009
    z = 0.110  # the large one
    put = lambda prof, zc, lk, so, fine=1.0, seg=44, sm=35: add(move(lathe(prof, seg, smooth=sm), (0, y0, zc), (90, 0, 0)), lk, so, fine)
    put([(0.0800, 0), (0.0800, 0.0035), (0.0785, 0.0048), (0.0705, 0.0048), (0.0690, 0.0035)], z, "black", "satin", 0.8)
    a = np.linspace(0, PI, 9)
    put([(0.0628 + math.cos(k) * 0.0064, 0.0030 + math.sin(k) * 0.0066) for k in a], z, "surround", "satin", 0.7, sm=180)
    put([(0.0566, 0.0034), (0.050, -0.0010), (0.040, -0.0070), (0.030, -0.0120), (0.0215, -0.0155)], z, "cone", "satin", 1.4, sm=180)
    put([(0.0222, -0.0152), (0.0205, -0.0100), (0.0160, -0.0052), (0.0095, -0.0022), (0, -0.0012)], z, "surround", "gloss", 0.7, sm=180)
    for i in range(4):
        k = PI / 4 + i * PI / 2
        screw((math.cos(k) * 0.0747, y0 - 0.0045, z + math.sin(k) * 0.0747))
    z = 0.238  # the small one
    put([(0.0500, 0), (0.0500, 0.0028), (0.0488, 0.0040), (0.0450, 0.0040), (0.034, 0.0012), (0.0245, -0.0028), (0.0190, -0.0035)], z, "black", "satin", 0.9, sm=60)
    put([(0.0192, -0.0035), (0.0186, 0.0004), (0.0165, 0.0014), (0.0142, 0.0002)], z, "surround", "satin", 0.4, sm=180)
    put([(0.0146, 0.0000), (0.0122, 0.0050), (0.0068, 0.0084), (0, 0.0095)], z, "gold", "metal", 0.8, sm=180)
    for i in range(4):
        k = PI / 4 + i * PI / 2
        screw((math.cos(k) * 0.0452, y0 - 0.0038, z + math.sin(k) * 0.0452), 0.0022)
    add(move(plate(rect(0.022, 0.0045, 0.002, 3), 0.0008, 0.0002, 1), (0.066, y0, 0.021), (90, 0, 0)), "gold", "metal", 0.6)


def turntable():
    thing("turntable")  # what stands still. its middle is at 0, 0
    add(move(box(0.46, 0.36, 0.054, 0.006, 3, 0.04), (0, 0, 0.014)), "walnut x", "satin", 1.0)
    add(move(box(0.452, 0.352, 0.0085, 0.003, 2, 0.035, open_=("z-",)), (0, 0, 0.0685)), "deck", "satin", 1.0)
    for x in (-0.19, 0.19):
        for y in (-0.14, 0.14):
            add(move(lathe([(0.017, 0), (0.021, 0.001), (0.022, 0.006), (0.019, 0.010), (0.0215, 0.0145)], 22), (x, y, 0)), "black", "satin", 0.4)
    top = 0.077
    add(move(lathe([(0.156, 0.0002), (0.158, 0.0008), (0.154, 0.0012), (0.150, 0.0003)][::-1], 60), (-0.055, 0, top)), "steel", "metal", 0.4)
    # where the arm turns
    A = (0.165, 0.10, top)
    prof = [(0.034, 0), (0.034, 0.0035), (0.0325, 0.0048), (0.024, 0.0048), (0.0235, 0.012), (0.0215, 0.0135), (0.0120, 0.0135), (0.0115, 0.020), (0, 0.020)]
    add(move(lathe(prof, 36, smooth=30), A), "steel", "metal", 1.0)
    for i in range(24):
        k = i / 24 * 2 * PI
        add(move(box(0.0012, 0.0022, 0.0006, 0), (A[0] + math.cos(k) * 0.0285, A[1] + math.sin(k) * 0.0285, top + 0.0048), (0, 0, math.degrees(k) + 90)), "black", "matt", 0.2)
    # it rests here
    R = (A[0] - math.sin(0.18) * 0.105, A[1] - math.cos(0.18) * 0.105)
    add(move(lathe([(0.0055, 0), (0.0045, 0.002), (0.0032, 0.004), (0.0030, 0.0225)], 14), (*R, top)), "steel", "metal", 0.4)
    add(tube([(R[0] - 0.007, R[1], top + 0.0335), (R[0] - 0.0062, R[1], top + 0.026), (R[0], R[1], top + 0.0225), (R[0] + 0.0062, R[1], top + 0.026), (R[0] + 0.007, R[1], top + 0.0335)], 0.0021, 14, 8), "black", "satin", 0.4)
    # start, speed
    add(move(lathe([(0.0215, 0), (0.0215, 0.0008), (0.0200, 0.0012), (0.0195, 0.0004), (0.0175, 0.0004), (0.0172, 0.0040), (0.0160, 0.0052), (0, 0.0054)], 34, smooth=30), (-0.198, -0.143, top)), "steel", "metal", 0.8)
    add(move(plate(rect(0.040, 0.0072, 0.0036, 4), 0.0006, 0.0002, 1), (0.192, -0.142, top)), "black", "satin", 0.5)
    add(move(plate(rect(0.013, 0.0060, 0.003, 4), 0.0034, 0.0008, 2), (0.183, -0.142, top)), "steel", "metal", 0.6)
    add(move(lathe([(0.0085, 0), (0.0085, 0.004), (0.0060, 0.0058), (0.0035, 0.0045), (0, 0.0045)], 20), (0.200, 0.045, top)), "steel", "metal", 0.4)
    thing("platter")  # turns around 0, 0
    rim = [(0.1500, 0.0005), (0.1520, 0.0015), (0.1520, 0.0088), (0.1505, 0.0100), (0.1475, 0.0100)]
    o = lathe(rim, 72, smooth=30)
    look("dots", dots, 0.3, 1.0)
    add(o, "dots", "metal", 1.2)
    add(lathe([(0.1475, 0.0100), (0.1465, 0.0112), (0.060, 0.0112)], 60), "mat", "matt", 0.5)
    p = [(0.1462, 0.0112), (0.1466, 0.0122), (0.1455, 0.0131), (0.1430, 0.0130), (0.120, 0.0130), (0.095, 0.0130), (0.070, 0.0130), (0.0515, 0.0130), (0.0500, 0.0126), (0.0480, 0.0132), (0.0, 0.0133)]
    add(lathe(p, 72, smooth=25), "vinyl", "gloss", 1.4)
    add(lathe([(0.0036, 0.013), (0.0036, 0.0185), (0.0025, 0.0205), (0, 0.0212)], 12), "steel", "metal", 0.5)
    thing("tonearm")  # turns around 0, 0. height 0 is the pivot
    a = 0.18
    out = []
    line = smoothline([(0, 0.030, 0), (0, 0, 0), (0.0, -0.050, 0), (0.010, -0.095, 0.0), (0.006, -0.140, -0.001), (-0.012, -0.178, -0.002)], 34)
    out.append((sweep(line, circle(0.0040, 12), smooth=180), "steel", "metal", 1.0))
    out.append((move(lathe([(0.0088, -0.011), (0.0095, -0.009), (0.0095, 0.007), (0.0080, 0.010), (0.003, 0.0105), (0, 0.0105)], 24, smooth=30)), "steel", "metal", 0.8))
    out.append((move(lathe([(0, -0.0145), (0.0045, -0.0145), (0.005, -0.0135), (0.005, 0.0135), (0.0045, 0.0145), (0, 0.0145)], 16, smooth=30), (0, 0, 0), (0, 90, 0)), "black", "satin", 0.5))
    w = [(0, 0), (0.0120, 0), (0.0150, 0.0015), (0.0155, 0.0030), (0.0155, 0.0170), (0.0150, 0.0185), (0.0120, 0.0200), (0.0070, 0.0200), (0.0065, 0.0225), (0, 0.0225)]
    out.append((move(lathe(w, 30, smooth=30), (0, 0.028, 0), (-90, 0, 0)), "steel", "metal", 1.0))
    out.append((move(lathe([(0.0156, 0.0050), (0.0161, 0.0055), (0.0161, 0.0072), (0.0156, 0.0077)], 30), (0, 0.028, 0), (-90, 0, 0)), "black", "matt", 0.3))
    # the head with its needle
    h = []
    h.append((move(lathe([(0.0056, 0), (0.0060, 0.001), (0.0060, 0.009), (0.0045, 0.010)], 16, smooth=30), (0, 0.005, 0), (90, 0, 0)), "steel", "metal", 0.6))
    h.append((plate([(-0.0068, -0.043), (0.0068, -0.043), (0.0088, -0.034), (0.0088, -0.010), (0.0060, -0.004), (-0.0060, -0.004), (-0.0088, -0.010), (-0.0088, -0.034)], 0.0020, 0.0005, 1), "black", "satin", 0.8))
    h.append((move(box(0.0150, 0.0230, 0.0095, 0.0015, 2), (0, -0.026, -0.0100)), "orange", "satin", 0.8))
    h.append((move(box(0.0110, 0.0080, 0.0050, 0.001, 1), (0, -0.036, -0.0135)), "black", "satin", 0.4))
    h.append((tube([(0, -0.036, -0.0125), (0, -0.0405, -0.0155), (0, -0.041, -0.0172)], 0.0006, 5, 6), "steel", "metal", 0.4))
    h.append((tube([(0.0085, -0.033, 0.001), (0.014, -0.036, 0.0025), (0.017, -0.042, 0.0055)], 0.0011, 7, 6), "steel", "metal", 0.4))
    plain("orange", "#d8642a", 0.04, rough=0.35)
    for o, *k in h:
        out.append((move(o, (-0.0125, -0.179, -0.002), (0, 0, -23)), *k))
    for o, *k in out:
        add(move(o, rot=(0, 0, -math.degrees(a))), *k)


def dots(t):
    """a ring of small mirrors: they stand still in the lamp when the speed is right"""
    q = t.xyz()
    a = t.math("MULTIPLY", t.math("ARCTAN2", q[1], q[0]), 180 / PI)
    row = t.math("GREATER_THAN", q[2], 0.0052)
    f = t.math("PINGPONG", t.math("ADD", a, t.math("MULTIPLY", row, 1.0)), 1.0)
    z = t.math("ABSOLUTE", t.math("SUBTRACT", t.math("PINGPONG", t.math("SUBTRACT", q[2], 0.0016), 0.0036), 0.0018))
    k = t.math("MULTIPLY", t.math("GREATER_THAN", f, 0.42), t.math("LESS_THAN", z, 0.0011))
    side = t.math("GREATER_THAN", t.math("SQRT", t.math("ADD", t.math("MULTIPLY", q[0], q[0]), t.math("MULTIPLY", q[1], q[1]))), 0.1513)
    k = t.math("MULTIPLY", k, side)
    return t.mix("#777d85", "#eef1f4", k), t.math("ADD", 0.5, t.math("MULTIPLY", k, 0.15))


def cover(i, w=600):
    """a drawn record cover, without words"""
    from PIL import ImageFilter

    C = [("#d8643c", "#f3dcb8", "#2a2430"), ("#1f3b57", "#e8b45a", "#f2ead8"), ("#e6dcc6", "#c9502e", "#23304a"), ("#e0a23a", "#7c2f22", "#f5e8cc"), ("#2f6f6a", "#f0d9a8", "#d8643c"), ("#45406e", "#e9a6a0", "#f3e3c4"), ("#22242c", "#e8e4da", "#d8643c"), ("#a9c0b4", "#33524c", "#f3efe2")][i % 8]

    def draw(g, w, h):
        q = rng(i)
        if i % 4 == 0:
            for k in range(7):
                r = w * (0.44 - k * 0.055)
                g.ellipse((w / 2 - r, w * 0.56 - r, w / 2 + r, w * 0.56 + r), fill=C[1] if k % 2 == 0 else C[0])
            g.rectangle((0, w * 0.70, w, w), fill=C[2])
        elif i % 4 == 1:
            for k in range(60):
                x, y, r = q.random() * w, q.random() * w * 0.7, 1 + q.random() * 3
                g.ellipse((x - r, y - r, x + r, y + r), fill=C[2])
            g.ellipse((w * 0.56, w * 0.12, w * 0.84, w * 0.40), fill=C[1])
            for k in range(4):
                p = [(0, w)] + [(x * w / 20, w * (0.62 + k * 0.10) + math.sin(x * 0.55 + k * 1.7) * w * 0.05) for x in range(21)] + [(w, w)]
                g.polygon(p, fill=tuple(int(a * (1 - k * 0.22)) for a in (58, 98, 130)))
        elif i % 4 == 2:
            for k in range(9):
                g.rectangle((w * 0.10 + k * w * 0.09, w * (0.15 + 0.06 * abs(k - 4)), w * 0.155 + k * w * 0.09, w * 0.86), fill=C[1] if k % 2 else C[2])
        else:
            for k in range(6):
                g.arc((w * (0.05 + k * 0.07), w * (0.10 + k * 0.07), w * (0.95 - k * 0.07), w * (1.0 - k * 0.07)), 180, 360, fill=C[1] if k % 2 else C[2], width=int(w * 0.045))
            g.rectangle((w * 0.05, w * 0.56, w * 0.95, w * 0.60), fill=C[2])

    return picture(f"cover{i}", w, w, C[0], draw), C


def crate():
    thing("crate")
    W, D, H = 0.36, 0.30, 0.20
    for s in (-1, 1):
        for k in range(3):  # boards in front and behind
            add(move(box(W, 0.009, 0.060, 0.0015, 1, 0.06), (0, s * (D / 2 - 0.0045), 0.004 + k * 0.067)), "pine", "matt", 0.9)
        # the two ends have a hole for the hand
        n = 18
        hole = [(math.cos(a) * 0.042 if abs(math.cos(a)) < 0.7 else math.copysign(0.046, math.cos(a)) * (0.75 + 0.25 * abs(math.cos(a))), 0.150 + math.sin(a) * 0.0145) for a in np.arange(n) / n * 2 * PI]
        out = [((D / 2 - 0.009) * max(-1, min(1, math.cos(a) * 1.5)), 0.103 + 0.099 * max(-1, min(1, math.sin(a) * 1.5))) for a in np.arange(n) / n * 2 * PI]
        for x, d in ((W / 2 - 0.0005, 1), (W / 2 - 0.0115, -1)):
            v = [(s * x, a, z) for a, z in hole] + [(s * x, a, z) for a, z in out]
            f = [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]
            o = new(v, f)
            if o.data.polygons[0].normal.x * s * d < 0:
                o.data.flip_normals()
            add(o, "pine y", "matt", 0.8)
        v = [(s * x, a, z) for x in (W / 2 - 0.0005, W / 2 - 0.0115) for a, z in hole]
        o = new(v, [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], smooth=180)
        if (o.data.polygons[0].normal @ (Vector((0, 0, 0.15)) - o.data.polygons[0].center)) < 0:
            o.data.flip_normals()
        add(o, "pine y", "matt", 0.5)
        add(move(box(0.011, D - 0.018, 0.001, 0), (s * (W / 2 - 0.006), 0, 0.2015)), "pine y", "matt", 0.5)
        for y in (-1, 1):
            add(move(box(0.022, 0.022, 0.190, 0.001, 1, 0.08), (s * (W / 2 - 0.024), y * (D / 2 - 0.021), 0.004)), "pine", "matt", 0.4)
    add(move(box(W - 0.02, D - 0.018, 0.008, 0), (0, 0, 0.004)), "pine", "matt", 0.4)
    q = rng(9)
    y = -D / 2 + 0.030
    for i in range(17):
        f, C = cover(i % 8)
        tk = 0.0036 + q.random() * 0.002
        lk = f"sleeve{i % 8}"
        if lk not in LOOKS:

            def fn(t, f=f, C=C):
                p = t.xyz()
                c = t.picture(f, -0.150, 0, 0.150, 0.300)["Color"]
                worn = t.math("MULTIPLY", t.ramp(t.math("MAXIMUM", t.math("ABSOLUTE", p[0]), t.math("SUBTRACT", p[2], 0.15)), 0.1455, 0.150), t.ramp(t.noise(160, 5), 0.42, 0.60))
                ring_ = t.math("SQRT", t.math("ADD", t.math("MULTIPLY", p[0], p[0]), t.math("POWER", t.math("SUBTRACT", p[2], 0.15), 2.0)))
                rub = t.math("MULTIPLY", t.math("COMPARE", ring_, 0.139, 0.0035), t.ramp(t.noise(60, 5), 0.45, 0.65))
                c = t.mix(c, "#efe6d6", t.math("MAXIMUM", t.math("MULTIPLY", worn, 0.5), t.math("MULTIPLY", rub, 0.35)))
                return t.light(c, t.ramp(t.noise(30, 5), 0.2, 0.8, 0.92, 1.06)), t.math("ADD", 0.46, t.math("MULTIPLY", rub, 0.12))

            look(lk, fn, 0.55)
        # only the first one is seen as a whole
        low = 0.0 if i == 0 else 0.16
        o = move(box(0.300, tk, 0.300 - low, 0.0006, 1, 0.05, open_=() if i == 0 else ("z-",)), (0, 0, low))
        p = points(o)
        lean = -7 - i * 0.35 + q.random() * 1.2
        add(move(o, ((q.random() - 0.5) * 0.010, y, 0.012 + q.random() * 0.004), (lean, 0, (q.random() - 0.5) * 1.6)), lk, "satin", 1.2 if i == 0 else 0.35, loc=p)
        y += tk + 0.0088 + q.random() * 0.002


def build():
    surfaces()
    sideboard()
    speaker()
    turntable()
    crate()


if __name__ == "__main__":
    start()
    build()
    look("@wood", wood("#8a5530", "#4a2815", "x"), 0.4)
    off = lambda k, x, y=0, z=0: [setattr(o, "location", (x, y, z)) for o in THINGS[k]]
    Z = 0.628
    off("speaker", -0.45, -0.04, Z)
    off("turntable", 0.40, 0, Z)
    off("platter", 0.345, 0, Z + 0.08)
    off("tonearm", 0.565, 0.10, Z + 0.112)
    off("crate", 1.10, 0, 0)
    shoot("sound1", (0.1, -2.4, 1.25), (0.15, 0, 0.45), 45)
    shoot("sound2", (-0.25, -0.75, 0.95), (-0.45, 0, 0.78), 55)
    shoot("sound3", (0.40, -0.60, 1.08), (0.40, 0, 0.68), 50)
    shoot("sound4", (1.05, -0.95, 0.75), (1.10, 0, 0.17), 60)
    for k in THINGS:
        print(k, sum(len(o.data.vertices) for o in THINGS[k]))
    sheet(["sound1", "sound2", "sound3", "sound4"], "music", 2)
