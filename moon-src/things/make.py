"""Makes all small things of the room: builds them, gives every surface its place in one picture, paints that picture, and packs everything.

    python make.py            writes ../data/things.pet, things.webp, things-high.webp and leaves.webp

It needs Blender as a Python module: pip install bpy scipy scikit-image pillow. What a glove or a boot is, is written in ../suit."""
import sys
import time

import bpy  # noqa: before everything else
import desk
import gear
import leaves
import music
import plants
import rest
from kit import *
from PIL import Image

sys.path.insert(0, os.path.join(HERE, "../pets"))
import pack  # noqa: E402

T0 = time.time()
SIZE = 3584
DATA = os.path.join(HERE, "../data")
say = lambda *a: print(f"{time.time() - T0:5.1f}s", *a, flush=True)
SORTS = ["matt", "satin", "gloss", "metal", "alu", "leaf", "wood", "glass", "wax", "shade"]
TWIN = {"gloveR", "bootR"}  # the page turns the left one around

start()
leaves.paint()
desk.build()
plants.build()
music.build()
gear.build()
rest.build()
for k in TWIN:
    for o in THINGS.pop(k):
        bpy.data.objects.remove(o)
say("built", len(THINGS), "things")


def unwrap():
    """one large object of everything that is painted. every piece knows which thing it belongs to"""
    all_, info = [], []
    for ti, (name, l) in enumerate(THINGS.items()):
        for o in l:
            o.location = (0, 0, 0)
            lk = o["look"]
            if lk == "leaf" or lk[0] == "@":
                if lk == "leaf":  # throws shade on what is painted
                    q = copy(o)
                    q.location.x = ti * 3
                    q.data.materials.append(bpy.data.materials.get("dark") or bpy.data.materials.new("dark"))
                o.hide_render = True  # it stays in the middle, where it would throw shade on the laptop
                continue
            o.data.materials.clear()
            o.data.materials.append(material(lk))
            own = "own" in o.data.uv_layers
            if not own:
                o.data.uv_layers.new(name="own")
            i = len(info)
            info.append((name, o["sort"], o["fine"], own))
            a = o.data.attributes.new("pid", "INT", "FACE")
            a.data.foreach_set("value", np.full(len(o.data.polygons), i, np.int32))
            o.location.x = ti * 3
            all_.append(o)
    bpy.ops.object.select_all(action="DESELECT")
    for o in all_:
        o.select_set(True)
    big = all_[0]
    bpy.context.view_layer.objects.active = big
    bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)
    bpy.ops.object.join()
    me = big.data
    pid = np.zeros(len(me.polygons), np.int32)
    me.attributes["pid"].data.foreach_get("value", pid)
    own = np.array([k[3] for k in info])[pid]
    me.uv_layers.active = me.uv_layers["own"]
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_mode(type="FACE")
    bpy.ops.mesh.select_all(action="DESELECT")
    bpy.ops.object.mode_set(mode="OBJECT")
    me.polygons.foreach_set("select", ~own)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=0, scale_to_bounds=False)
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.average_islands_scale()
    bpy.ops.object.mode_set(mode="OBJECT")
    say("unwrapped", len(info), "pieces,", len(me.vertices), "points")
    layer = me.uv_layers["own"].uv
    uv = np.zeros(len(me.loops) * 2, np.float32)
    layer.foreach_get("vector", uv)
    uv = uv.reshape(-1, 2)
    tot = np.zeros(len(me.polygons), np.int32)
    me.polygons.foreach_get("loop_total", tot)
    lp = np.repeat(pid, tot)
    uv *= np.sqrt(np.array([k[2] for k in info]))[lp][:, None]
    layer.foreach_set("vector", uv.ravel())
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method="FRACTION", margin=0.0011, shape_method="CONVEX")
    bpy.ops.object.mode_set(mode="OBJECT")
    layer = me.uv_layers["own"].uv
    layer.foreach_get("vector", (u := np.zeros(len(me.loops) * 2, np.float32)))
    u = u.reshape(-1, 2)
    say("packed. from", u.min(0), "to", u.max(0))
    return big, info, lp, u


def paint(big):
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.world = bpy.data.worlds.new("w")
    bpy.ops.object.select_all(action="DESELECT")
    big.select_set(True)
    bpy.context.view_layer.objects.active = big
    mats = [m for m in big.data.materials]

    def go(what, size, n, colour):
        im = bpy.data.images.new(what, size, size, float_buffer=False)
        im.colorspace_settings.name = "sRGB" if colour else "Non-Color"
        s.cycles.samples = n
        for m in set(mats):
            t = m.node_tree
            q = t.nodes.new("ShaderNodeTexImage")
            q.image = im
            t.nodes.active = q
            out = next(k for k in t.nodes if k.type == "OUTPUT_MATERIAL")
            if what == "shade" and "shade" not in t.nodes:
                a = t.nodes.new("ShaderNodeAmbientOcclusion")
                a.samples = 6
                a.inputs["Distance"].default_value = 0.022
                e = t.nodes.new("ShaderNodeEmission")
                e.name = "shade"
                t.links.new(a.outputs["AO"], e.inputs[0])
            t.links.new(t.nodes[what].outputs[0], out.inputs[0])
        bpy.ops.object.bake(type="EMIT", margin=5, margin_type="EXTEND", use_clear=True)
        px = np.zeros(size * size * 4, np.float32)
        im.pixels.foreach_get(px)
        say("painted", what)
        return px.reshape(size, size, 4)[::-1, :, :3]

    c = go("colour", SIZE, 2, True)
    h = go("height", SIZE // 2, 3, False)[..., 0]
    a = go("shade", SIZE // 2, 10, False)[..., 0]
    a = np.asarray(Image.fromarray((a * 255).clip(0, 255).astype(np.uint8)).resize((SIZE, SIZE), Image.BICUBIC), np.float32) / 255
    c = c * (0.42 + 0.58 * a[..., None] ** 0.9) ** (1 / 2.2)  # the picture is not linear
    Image.fromarray((c * 255).clip(0, 255).astype(np.uint8)).save(f"{OUT}/things.png")
    Image.fromarray((h * 255).clip(0, 255).astype(np.uint8)).save(f"{OUT}/things-high.png")


def write_pictures():
    Image.open(f"{OUT}/things.png").save(f"{DATA}/things.webp", quality=80, method=6)
    h = Image.open(f"{OUT}/things-high.png")
    h.save(f"{DATA}/things-high.webp", quality=72, method=6)
    Image.open(f"{OUT}/leaves.png").save(f"{DATA}/leaves.webp", quality=82, method=6)
    for n in ("things", "things-high", "leaves"):
        say(n, os.path.getsize(f"{DATA}/{n}.webp") // 1024, "KB")


def corners(me):
    """triangles, and for every corner: place, direction"""
    me.calc_loop_triangles()
    n = len(me.loop_triangles)
    lt, v, no, li = np.zeros(n * 3, np.int32), points_of(me), np.zeros(len(me.loops) * 3, np.float32), np.zeros(len(me.loops), np.int32)
    me.loop_triangles.foreach_get("loops", lt)
    me.corner_normals.foreach_get("vector", no)
    me.loops.foreach_get("vertex_index", li)
    tp = np.zeros(n, np.int32)
    me.loop_triangles.foreach_get("polygon_index", tp)
    return lt, v[li], no.reshape(-1, 3), tp


def points_of(me):
    v = np.zeros(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get("co", v)
    return v.reshape(-1, 3)


def boxmap(o):
    """wood of the room: how far along the fibres, how far across. in metres"""
    lt, p, no, _ = corners(o.data)
    e = p.max(0) - p.min(0)
    a = int(np.argmax(e))
    f = np.argmax(np.abs(no), 1)
    out = np.zeros((len(p), 2), np.float32)
    for k in range(3):
        m = f == k
        u, w = (a, 3 - a - k) if k != a else ((a + 1) % 3, (a + 2) % 3)
        out[m] = np.stack([p[m][:, u], p[m][:, w]], 1)
    return out + (o.location.length + e.sum() * 3.7) % 1


def export(big, info, lp, u):
    parts, head = {}, {}
    get = {}
    lt, p, no, _ = corners(big.data)
    for i, (name, sort, *_x) in enumerate(info):
        get.setdefault((name, sort), []).append(i)
    order = list(THINGS)
    where = np.array([order.index(k[0]) for k in info])
    p = p - np.stack([where[lp] * 3.0, 0 * lp, 0 * lp], 1)
    tri_piece = lp[lt[::3]]
    lists = {}
    for (name, sort), ids in get.items():
        t = lt.reshape(-1, 3)[np.isin(tri_piece, ids)].ravel()
        lists[(name, sort)] = [p[t], no[t], u[t]]
    for name, l in THINGS.items():  # leaves, and wood and glass of the room
        for o in l if name in ROOM else []:
            sort = dict(leaf="leaf").get(o["look"], o["look"][1:])
            t, q, n, _ = corners(o.data)
            if sort == "leaf":
                w = np.zeros(len(o.data.loops) * 2, np.float32)
                o.data.uv_layers[0].uv.foreach_get("vector", w)
                w = w.reshape(-1, 2)
                n = n * np.where(n[:, 2:] < -0.15, -1, 1)  # leaves drink light from above, whichever way they look
                n = n * 0.72 + np.array([0, 0, 0.42])
                n /= np.linalg.norm(n, axis=1)[:, None]
            elif "own" in o.data.uv_layers:
                w = np.zeros(len(o.data.loops) * 2, np.float32)
                o.data.uv_layers["own"].uv.foreach_get("vector", w)
                w = w.reshape(-1, 2)
            else:
                w = boxmap(o)
            k = lists.setdefault((name, sort), [np.zeros((0, 3)), np.zeros((0, 3)), np.zeros((0, 2))])
            for i, x in enumerate((q[t], n[t], w[t])):
                k[i] = np.vstack([k[i], x])
    total = 0
    P, N, UV, TR, rows = [], [], [], [], []
    base = 0
    for (name, sort), (q, n, w) in sorted(lists.items(), key=lambda k: (order.index(k[0][0]), SORTS.index(k[0][1]))):
        q = np.stack([q[:, 0], q[:, 2], -q[:, 1]], 1)  # the page has y up
        n = np.stack([n[:, 0], n[:, 2], -n[:, 1]], 1)
        n = n / (np.abs(n).sum(1)[:, None] + 1e-9)  # a direction as two numbers
        x, y = n[:, 0].copy(), n[:, 1].copy()
        low = n[:, 2] < 0
        x[low], y[low] = ((1 - np.abs(n[:, 1])) * np.where(n[:, 0] >= 0, 1, -1))[low], ((1 - np.abs(n[:, 0])) * np.where(n[:, 1] >= 0, 1, -1))[low]
        lo = q.min(0)
        a = np.hstack([np.round((q - lo) / 1e-4), np.round((np.stack([x, y], 1) * 0.5 + 0.5) * 254), np.round(w * (3072 if sort in ("wood", "glass") else 16383))]).astype(np.int64)
        un, inv = np.unique(a, axis=0, return_inverse=True)
        tri = inv.reshape(-1, 3)
        tri = tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])]
        tri, old = pack.stroll(tri, len(un))
        un = un[old]
        rows.append([name, sort, len(un), len(tri), *[round(float(k), 6) for k in lo]])
        P.append(un[:, :3])
        N.append(un[:, 3:5])
        UV.append(un[:, 5:])
        TR.append(tri + base)
        base += len(un)
    uv = np.vstack(UV)
    lo = uv.min(0)
    pack.save(f"{DATA}/things.pet", dict(rows=rows, step=1e-4, uv0=lo.tolist()), dict(
        pos=pack.steps(np.vstack(P)), nor=pack.steps(np.vstack(N)), uv=pack.steps(uv - lo), tri=pack.net(np.vstack(TR))))
    each = {}
    for r in rows:
        each[r[0]] = each.get(r[0], 0) + r[2]
    say(base, "points", each)


ROOM = set()
big, info, lp, u = unwrap()
paint(big)
write_pictures()
# what is left in THINGS is not painted here
for name in list(THINGS):
    keep = []
    for o in THINGS[name]:
        try:
            if o["look"] == "leaf" or o["look"][0] == "@":
                keep.append(o)
        except ReferenceError:
            pass
    THINGS[name] = [o for o in keep if o.name != big.name]
    if THINGS[name]:
        ROOM.add(name)
export(big, info, lp, u)
say("done")
