"""The laptop on the desk, in its real size: 355.7 x 248.1 x 16.8 mm.

    node mac/legends.mjs       the letters on the keys, as a picture
    python mac/mac.py          writes data/mac.pet (shapes) and data/mac-top.webp (everything you see from above, painted by Blender)
    python mac/mac.py look     only a few quick pictures in out/things, to look at it

What lies on top of the lower half is painted from straight above, so one picture fits on all of it: the metal, the holes in front of
the loudspeakers, every key and what is written on it. Needs the same Blender module as things/make.py."""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "../things"))
import bpy  # noqa: before everything else
from kit import *
from PIL import Image

sys.path.insert(0, os.path.join(HERE, "../pets"))
import pack  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
DATA, OUT = os.path.join(HERE, "../data"), os.path.join(HERE, "../out/mac")
os.makedirs(OUT, exist_ok=True)
KEYS = json.load(open(os.path.join(HERE, "keys.json")))
mm = 0.001
W, D = 355.7 * mm, 248.1 * mm
FOOT, TOP = 1.6 * mm, 12.6 * mm  # the lower half, from the feet to where your hands lie
U, GAP = KEYS["unit"] * mm, KEYS["gap"] * mm
KW, KH = 14.5 * U, 6 * U
KY = D / 2 - 17 * mm  # the back edge of the keys
PAD = (160 * mm, 99.5 * mm, -D / 2 + 6 * mm + 49.75 * mm)  # wide, deep, where its middle is
WELL = 1.3 * mm
PIVOT = (D / 2 - 9.5 * mm, TOP + 0.6 * mm)
LEAN = 0.30  # how far the lid leans back
LW, LH, LT = W, 243 * mm, 4.4 * mm  # the lid
SW, SH = 345.6 * mm, 223.4 * mm  # what shines
SY = 12.6 * mm  # its lower edge, above the lower edge of the lid


def ringed(w, d, r, prof, n=6, cap=(True, True), smooth=32):
    """a round rectangle that grows along a profile: (how much smaller, height)"""
    rings = []
    for i, z in prof:
        rings.append(np.column_stack([rect(w - 2 * i, d - 2 * i, max(r - i, 0.05 * mm), n), np.full(4 * (n + 1), z)]))
    m = len(rings[0])
    v = np.vstack(rings)
    f = [(a * m + j, a * m + (j + 1) % m, (a + 1) * m + (j + 1) % m, (a + 1) * m + j) for a in range(len(rings) - 1) for j in range(m)]
    if cap[0]:
        f.append(list(range(m))[::-1])
    if cap[1]:
        f.append([(len(rings) - 1) * m + j for j in range(m)])
    o = new(v, f, None, 180)
    fix(o)
    return sharp(o, smooth)


def cut(o, tool, at=None):
    """takes a shape out of another one"""
    if at is not None:
        move(tool, at)
    do(o, "BOOLEAN", object=tool, operation="DIFFERENCE", solver="EXACT")
    bpy.data.objects.remove(tool)
    return o


def pill(w, h, d, r=None):
    """a hole in a side: round ends, d deep. its middle is in the middle"""
    return move(plate(rect(w, h, (min(w, h) / 2 if r is None else r) * 0.999, 5), d, 0), (0, 0, -d / 2))


PORTS = [  # which side, how far from the middle of the depth, wide, high, round
    (-1, 92, 17.4, 4.6, 1.2), (-1, 66, 9.0, 3.2, None), (-1, 48, 9.0, 3.2, None), (-1, 30, 3.7, 3.7, None),
    (1, 88, 15.0, 5.3, 1.0), (1, 64, 9.0, 3.2, None), (1, 38, 25.0, 2.7, 0.5)]


def low():
    P = []
    z = lambda k: FOOT + k * mm
    # a soft belly, straight sides, and a fine edge on top
    prof = [(9.0, 0), (5.5, 0.12), (3.2, 0.55), (1.6, 1.4), (0.55, 2.7), (0.08, 4.3), (0, 5.6), (0, 10.55), (0.10, 10.85), (0.38, 11.0)]
    body = ringed(W, D, 11 * mm, [(a * mm, z(b)) for a, b in prof], 8)
    top = z(11.0)
    assert abs(top - TOP) < 1e-9
    cut(body, move(ringed(KW + 1.2 * mm, KH + 1.2 * mm, 1.9 * mm, [(0, 0), (0, 5 * mm)], 4), (0, KY - KH / 2, TOP - WELL)))
    # from here on there are two: one to paint, with every small gap, and one for the page. there the gap around the pad is only
    # in the picture, because a line as thin as this would flicker
    page = copy(body)
    # the groove around the pad
    ring_ = ringed(PAD[0] + 0.7 * mm, PAD[1] + 0.7 * mm, 3.6 * mm, [(0, 0), (0, 3 * mm)], 5)
    cut(body, move(ring_, (0, PAD[2], TOP - 0.8 * mm)))
    # where a finger lifts the lid
    for o in (body, page):
        cut(o, move(ringed(53 * mm, 9 * mm, 4.4 * mm, [(0.9 * mm, 0), (0, 1.2 * mm), (0, 6 * mm)], 8), (0, -D / 2 - 1.0 * mm, TOP - 2.3 * mm)))
        # the lid turns in here
        cut(o, move(ringed(292 * mm, 14 * mm, 2 * mm, [(0, 0), (0, 9 * mm)], 4), (0, D / 2 + 0.2 * mm, TOP - 4.2 * mm)))
    for s, y, w, h, r in PORTS:
        for o in (body, page):
            cut(o, move(pill(w * mm, h * mm, 7 * mm, r and r * mm), (s * W / 2, y * mm, z(6.6)), (90, 0, 90)))
        P.append((move(pill(w * mm * 1.1, h * mm * 1.15, 0.4 * mm, r and r * mm), (s * (W / 2 - 3.2 * mm), y * mm, z(6.6)), (90, 0, 90)), "hole", "mac dark"))
        if w == 9:  # the tongue in a USB-C port
            P.append((move(box(6.6 * mm, 0.75 * mm, 2.6 * mm, 0.1 * mm, 1), (s * (W / 2 - 3.2 * mm), y * mm, z(6.6)), (0, s * 90, 0)), "hole", "mac dark"))
        if y == 88:
            P.append((move(box(1.4 * mm, 10.5 * mm, 2.4 * mm, 0.1 * mm, 1), (W / 2 - 3.2 * mm, y * mm, z(6.9)), (0, 90, 0)), "hole", "mac dark"))
    P.append((body, "alu", "paint"))
    P.append((page, "alu", "page"))
    P.append((move(plate(rect(290 * mm, 12 * mm, 1 * mm, 3), 0.3 * mm, 0), (0, D / 2 - 6 * mm, TOP - 4.3 * mm)), "hole", "mac dark"))
    P.append((move(ringed(KW + 1.1 * mm, KH + 1.1 * mm, 1.8 * mm, [(0, 0), (0, 0.02 * mm)], 4), (0, KY - KH / 2, TOP - WELL - 0.02 * mm)), "well", "paint"))
    pad = ringed(PAD[0], PAD[1], 3.3 * mm, [(0, 0), (0, 0.55 * mm), (0.08 * mm, 0.68 * mm), (0.25 * mm, 0.74 * mm)], 6)
    P.append((move(pad, (0, PAD[2], TOP - 0.79 * mm)), "pad", "paint"))
    # the keys
    def key(x, y, w, h):
        a = 0.42 * mm
        c = ringed(w, h, 1.55 * mm, [(-0.05 * mm, 0), (0, 1.05 * mm), (0.12 * mm, 1.05 * mm + a * 0.72), (a * 0.9, 1.05 * mm + a)], 4, (False, True))
        P.append((move(c, (-KW / 2 + x + w / 2, KY - y - h / 2, TOP - WELL + 0.05 * mm)), "key", "mac top"))
    H = U - GAP
    for r, row in enumerate(KEYS["rows"]):
        x = 0
        for k in row:
            X, Y = x * U + GAP / 2, r * U + GAP / 2
            x += k[1]
            if k[0] == "arrows":
                h = H / 2 - 0.3 * mm
                for c, l in ((0, 1), (1, 0), (1, 1), (2, 1)):
                    key(X + c * U, Y + l * (h + 0.6 * mm), U - GAP, h)
            else:
                key(X, Y, k[1] * U - GAP, H)
    # the round glass that knows your finger
    x = -KW / 2 + 14 * U
    P.append((move(lathe([(6.15 * mm, 0), (6.05 * mm, 0.10 * mm), (5.7 * mm, 0.03 * mm), (0, -0.02 * mm)], 40), (x, KY - U / 2, TOP - WELL + 0.05 * mm + 1.47 * mm)), "finger", "mac top"))
    for x in (-1, 1):
        for y in (-1, 1):
            P.append((move(lathe([(0, 0), (9 * mm, 0), (9.6 * mm, 0.3 * mm), (9.8 * mm, 2.2 * mm)][::-1], 28), (x * 146 * mm, y * 96 * mm, 0)), "hole", "mac dark"))
    return P


def lid():
    """made standing, x to the right, z up, its glass looks towards -y. then it leans back"""
    P = []
    up = lambda o, y=0.0: move(o, (0, y, LH / 2), (90, 0, 0))
    shell = ringed(LW, LH, 11 * mm, [(0.75 * mm, LT - 0.55 * mm), (0.75 * mm, LT), (0.12 * mm, LT), (0, LT - 0.15 * mm), (0, 1.9 * mm), (0.25 * mm, 0.95 * mm), (0.9 * mm, 0.32 * mm), (2.2 * mm, 0.05 * mm), (4 * mm, 0)], 9, (True, False))
    P.append((up(shell, LT), "alu", "mac alu"))
    seal = ringed(LW - 1.5 * mm, LH - 1.5 * mm, 10.2 * mm, [(0, 0), (0, 0.5 * mm), (0.45 * mm, 0.62 * mm), (0.75 * mm, 0.35 * mm)], 9, (False, False))
    P.append((up(seal, LT - (LT - 0.55 * mm)), "rubber", "mac dark"))
    glass = plate(rect(LW - 2.9 * mm, LH - 2.9 * mm, 9.6 * mm, 9), 0.4 * mm, 0)
    P.append((up(glass, 0.45 * mm), "glass", "mac glass"))
    # a moon that is not quite full, polished into the back
    a = np.linspace(-2.25, 2.25, 40)
    R = 17 * mm
    q = [(math.cos(k) * R, math.sin(k) * R) for k in a]
    x0, y0 = q[-1]
    cx = -8.6 * mm
    rr = math.hypot(x0 - cx, y0)
    b0 = math.atan2(y0, x0 - cx)
    q += [(cx + math.cos(k) * rr, math.sin(k) * rr) for k in np.linspace(b0, -b0, 34)[1:-1]]
    P.append((move(plate(q, 0.05 * mm, 0), (0, LT, LH * 0.56), (90, 0, 180)), "mirror", "mac mirror"))
    # the hinge: a black roll in a slit
    P.append((move(tube([(-145 * mm, 0, 0), (145 * mm, 0, 0)], 4.1 * mm, 2, 18, smooth=50), (0, 3.6 * mm, -0.6 * mm)), "rubber", "mac dark"))
    M = Matrix.Translation((0, PIVOT[0], PIVOT[1])) @ Matrix.Rotation(-LEAN, 4, "X")
    for o, *_ in P:
        o.data.transform(M)
        o.data.update()
    return P, M


def looks():
    leg = Image.open(f"{OUT}/legends.png").convert("L")
    leg.save(f"{OUT}/legends-l.png")
    # the holes of the loudspeakers: rows that are shifted by half a step
    px = 24000
    gw, gh = int(26 * mm * px), int(KH * px)
    g = Image.new("L", (gw * 2, gh * 2), 0)
    from PIL import ImageDraw

    d = ImageDraw.Draw(g)
    s, r = 1.05 * mm * px * 2, 0.31 * mm * px * 2
    for j in range(int(gh * 2 / (s * 0.866)) + 1):
        for i in range(int(gw * 2 / s) + 2):
            x, y = (i + (j % 2) * 0.5 + 0.25) * s, (j + 0.5) * s * 0.866
            if x + r < gw * 2 and y + r < gh * 2:
                d.ellipse((x - r, y - r, x + r, y + r), fill=255)
    g.resize((gw, gh), Image.BOX).save(f"{OUT}/holes.png")

    def alu(t):
        c = t.light("#c9ccd0", t.ramp(t.noise(1400, 3, 0.7), 0.25, 0.75, 0.965, 1.035))
        up = t.math("GREATER_THAN", t.xyz()[2], TOP - 0.02 * mm)
        q = t.xyz()
        k = 0
        for x in (-1, 1):
            m = x * (KW / 2 + 5.5 * mm + 13 * mm)
            here = t.math("MULTIPLY", t.math("COMPARE", q[0], m, 12.95 * mm), t.math("COMPARE", q[1], KY - KH / 2, KH / 2 - 0.05 * mm))
            dots = t.picture(f"{OUT}/holes.png", m - 13 * mm, KY - KH, m + 13 * mm, KY, "xy")["Color"]
            k = t.math("ADD", k, t.math("MULTIPLY", here, dots))
        return t.mix(c, "#0b0b0c", t.math("MULTIPLY", k, up)), 0.5

    look("alu", alu, 0.35, 0.0)
    look("pad", lambda t: (t.light("#c3c6cb", t.ramp(t.noise(1400, 3, 0.7), 0.25, 0.75, 0.985, 1.015)), 0.5), 0.3)

    def key(t):
        up = t.math("GREATER_THAN", t.xyz()[2], TOP - WELL + 1.45 * mm)  # only on top of a key, not on its sides
        k = t.math("MULTIPLY", t.picture(f"{OUT}/legends-l.png", -KW / 2, KY - KH, KW / 2, KY, "xy")["Color"], up)
        return t.mix(t.light("#17181a", t.ramp(t.noise(2400, 3, 0.7), 0.25, 0.75, 0.86, 1.14)), "#ffffff", k), 0.5

    look("key", key, 0.5)
    plain("well", "#0a0a0b", 0.0)
    plain("finger", "#101113", 0.0, rough=0.2)
    plain("hole", "#060607", 0.0, rough=0.7)
    plain("rubber", "#0b0b0c", 0.0, rough=0.6)
    plain("glass", "#030304", 0.0, rough=0.05)
    look("mirror", lambda t: ("#8f949b", 0.5), 0.08, 1.0)


def paint():
    """a camera right above it, and light from everywhere"""
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.cycles.samples = 14
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 3
    s.view_settings.view_transform = "Standard"
    s.render.resolution_x, s.render.resolution_y = 3072, round(3072 * D / W)
    s.world = bpy.data.worlds.new("day")
    s.world.use_nodes = True
    s.world.node_tree.nodes["Background"].inputs[0].default_value = (1, 1, 1, 1)
    s.world.node_tree.nodes["Background"].inputs[1].default_value = 1.0
    c = bpy.data.objects.new("above", bpy.data.cameras.new("above"))
    c.data.type, c.data.ortho_scale, c.location = "ORTHO", W, (0, 0, 1)
    c.data.sensor_fit = "HORIZONTAL"
    s.collection.objects.link(c)
    s.camera = c
    for o in THINGS["mac"]:
        o.hide_render = o["lid"] or o["sort"] == "page"
        m = material(o["look"])
        p = m.node_tree.nodes["Principled BSDF"]
        p.inputs["Specular IOR Level"].default_value = 0
        p.inputs["Metallic"].default_value = 0
        p.inputs["Roughness"].default_value = 1
        if o["look"] == "key":  # what is written shines by itself, so it is as white in a dark corner as in the middle
            t = m.node_tree
            src = p.inputs["Base Color"].links[0].from_socket
            hot = t.nodes.new("ShaderNodeMath")
            hot.operation = "GREATER_THAN"
            hot.inputs[1].default_value = 0.35
            t.links.new(src, hot.inputs[0])
            t.links.new(src, p.inputs["Emission Color"])
            t.links.new(hot.outputs[0], p.inputs["Emission Strength"])
        o.data.materials.clear()
        o.data.materials.append(m)
    s.render.filepath = f"{OUT}/top.png"
    bpy.ops.render.render(write_still=True)
    im = Image.open(f"{OUT}/top.png").convert("RGB")
    im.save(f"{DATA}/mac-top.webp", quality=84, method=6)
    print("mac-top", im.size, os.path.getsize(f"{DATA}/mac-top.webp") // 1024, "KB", flush=True)


def corners(o):
    me = o.data
    me.calc_loop_triangles()
    n = len(me.loop_triangles)
    lt, no, li = np.zeros(n * 3, np.int32), np.zeros(len(me.loops) * 3, np.float32), np.zeros(len(me.loops), np.int32)
    me.loop_triangles.foreach_get("loops", lt)
    me.corner_normals.foreach_get("vector", no)
    me.loops.foreach_get("vertex_index", li)
    return points(o)[li][lt], no.reshape(-1, 3)[lt]


def export():
    STEP, lists = 2e-5, {}
    def put(sort, p, n):
        q = lists.setdefault(sort, [[], []])
        q[0].append(p)
        q[1].append(n)

    for o in THINGS["mac"]:
        if o["sort"] == "paint":
            continue
        p, n = corners(o)
        if o["sort"] == "page":  # the faces that look up wear the painted picture, the others are plain metal
            t, up = p.reshape(-1, 3, 3), n.reshape(-1, 3, 3)[:, :, 2].min(1) > 0.9
            on = up & (t[:, :, 2].min(1) > TOP - WELL - 0.05 * mm)
            for sort, k in (("mac top", on), ("mac alu", ~on)):
                k = np.repeat(k, 3)
                put(sort, p[k], n[k])
        else:
            put(o["sort"], p, n)
    P, N, UV, TR, rows, base = [], [], [], [], [], 0
    for sort, (p, n) in lists.items():
        p, n = np.vstack(p), np.vstack(n)
        uv = np.stack([p[:, 0] / W + 0.5, p[:, 1] / D + 0.5], 1).clip(0, 1)
        q = np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1)
        n = np.stack([n[:, 0], n[:, 2], -n[:, 1]], 1)
        n = n / (np.abs(n).sum(1)[:, None] + 1e-9)
        x, y = n[:, 0].copy(), n[:, 1].copy()
        k = n[:, 2] < 0
        x[k], y[k] = ((1 - np.abs(n[:, 1])) * np.where(n[:, 0] >= 0, 1, -1))[k], ((1 - np.abs(n[:, 0])) * np.where(n[:, 1] >= 0, 1, -1))[k]
        lo = q.min(0)
        a = np.hstack([np.round((q - lo) / STEP), np.round((np.stack([x, y], 1) * 0.5 + 0.5) * 254), np.round(uv * 16383)]).astype(np.int64)
        un, inv = np.unique(a, axis=0, return_inverse=True)
        tri = inv.reshape(-1, 3)
        tri = tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])]
        tri, old = pack.stroll(tri, len(un))
        un = un[old]
        rows.append(["laptop", sort, len(un), len(tri), *[round(float(k), 7) for k in lo]])
        P.append(un[:, :3])
        N.append(un[:, 3:5])
        UV.append(un[:, 5:])
        TR.append(tri + base)
        base += len(un)
    pack.save(f"{DATA}/mac.pet", dict(rows=rows, step=STEP, uv0=[0, 0]), dict(pos=pack.steps(np.vstack(P)), nor=pack.steps(np.vstack(N)), uv=pack.steps(np.vstack(UV)), tri=pack.net(np.vstack(TR))))
    print(base, "points", [r[1:4] for r in rows], flush=True)


start()
looks()
thing("mac")
down = low()
P, M = lid()
for o, l, s in down + P:
    if l in ("alu", "pad", "glass", "well"):  # large flat faces get more points, so that light can change along them
        cuts(o, 0.022)
        sharp(o, 32)
        do(o, "WEIGHTED_NORMAL", keep_sharp=True, weight=80)
    add(o, l, s)["lid"] = any(o == q[0] for q in P)
# what the page has to know: where the lid turns, where the glass shines, where the keys are in the picture
where = dict(w=W, d=D, top=TOP, lean=LEAN, pivot=[round(PIVOT[1], 6), round(-PIVOT[0], 6)], wide=SW, high=SH, low=SY, pad=[round(k, 6) for k in (-PAD[0] / 2 / W + 0.5, (PAD[2] - PAD[1] / 2) / D + 0.5, PAD[0] / 2 / W + 0.5, (PAD[2] + PAD[1] / 2) / D + 0.5)], keys=[round(k, 6) for k in (-KW / 2 / W + 0.5, (KY - KH) / D + 0.5, KW / 2 / W + 0.5, KY / D + 0.5)])
json.dump(where, open(f"{DATA}/mac.json", "w"))
print(where, flush=True)
for o in THINGS["mac"]:
    o.hide_render = o["sort"] == "page"
if "look" in sys.argv:
    import kit
    kit.OUT = OUT
    shoot("m1", (0.18, -0.62, 0.42), (0, 0.0, 0.07), 60, 900, 640, 24)
    shoot("m2", (-0.33, -0.36, 0.16), (-0.02, 0.02, 0.03), 60, 900, 640, 24)
    shoot("m3", (0.30, 0.55, 0.30), (0, 0.05, 0.09), 60, 900, 640, 24)
    shoot("m4", (0.02, -0.30, 0.20), (-0.02, -0.0, 0.01), 60, 900, 640, 24)
    sheet(["m1", "m2", "m3", "m4"], "m", 2)
    os._exit(0)
export()
if "shape" not in sys.argv:  # only the shapes, and the picture stays as it is
    paint()
os._exit(0)
