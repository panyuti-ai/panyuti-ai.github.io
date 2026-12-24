"""Builds one animal in Blender and writes it down for the web page.

    pip install bpy numpy scipy scikit-image pillow      Blender without its window, and four helpers
    python make.py mocha                                 writes ../data/mocha.pet. the other one is called dog
    python make.py mocha --blend                         also writes ../out/mocha.blend, to look at it in Blender

What happens: the clay becomes a surface, Blender lays an even net over it (QuadriFlow), gives every point a place on the
picture (UV), puts bones in and lets them pull the skin (automatic weights). Then every point learns how long its hair is and
which way it lies, and the picture gets its colours."""
import sys, time, importlib, io, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import bpy, bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from clay import *
import pack

T0 = time.time()
HERE = os.path.dirname(os.path.abspath(__file__))
DATA, OUT = os.path.join(HERE, "../data"), os.path.join(HERE, "../out")


def say(*a):
    print(f"{time.time() - T0:6.1f} s ", *a, flush=True)


def obj(name, v, f):
    me = bpy.data.meshes.new(name)
    me.from_pydata(v.tolist(), [], f.tolist() if hasattr(f, "tolist") else f)
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def pick(o):
    for q in bpy.context.selected_objects:
        q.select_set(False)
    o.select_set(True)
    bpy.context.view_layer.objects.active = o


def swell(p, how, back=False):
    """makes the head bigger for a moment, so that the even net is finer there"""
    if not how:
        return p
    c, r0, k = np.asarray(how[0], F), how[1], how[2]
    d = p - c
    r = np.linalg.norm(d, axis=1, keepdims=True) + 1e-9
    if back:
        q = np.where(r < k * r0, r / k, r - (k - 1) * r0)
    else:
        q = np.where(r < r0, r * k, r + (k - 1) * r0)
    return (c + d * q / r).astype(F)


def net(name, shape, box, step, faces, half=False, how=None):
    """an even net of about so many squares. half: the other half is the same in a mirror"""
    v, f = surface(shape, *box, step)
    o = obj(name, swell(v, how), f)
    pick(o)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    closed = all(e.is_manifold for e in bm.edges)
    bm.to_mesh(o.data)
    bm.free()
    # QuadriFlow takes edges under a tenth of a millimetre for mistakes, so it gets a bigger animal
    for p in o.data.vertices:
        p.co *= 50
    o.data.remesh_voxel_size = step * 50
    bpy.ops.object.voxel_remesh()
    r = bpy.ops.object.quadriflow_remesh(mode="FACES", target_faces=faces, seed=1)
    for p in o.data.vertices:
        p.co /= 50
    if r != {"FINISHED"}:
        raise SystemExit("no even net: " + name)
    me = o.data
    v = settle(shape, swell(np.array([p.co[:] for p in me.vertices], F), how, True), 3)
    f = [list(p.vertices) for p in me.polygons]
    if half:
        n = len(v)
        f = f + [[i + n for i in reversed(p)] for p in f]
        v = np.concatenate([v, v * np.array([-1, 1, 1], F)])
    say(name, "| closed:", closed, "|", len(v), "points", len(f), "squares")
    bpy.data.objects.remove(o)
    return v, f


def build(M):
    """the body, and small parts with a finer net (ears). their seams are hidden in the fur"""
    names = list(M.BONES)
    v, f = net("body", M.shape, M.BOX, M.STEP, M.FACES, how=getattr(M, "SWELL", None))
    o = obj("skin", v, f)
    w = bones(M, o)
    if hasattr(M, "pull"):
        w = M.pull(v, w, names)
    bpy.data.objects.remove(o)
    V, N, P, W, K = [v], [slope(M.shape, v, 6e-4)], list(f), [w], [np.zeros(len(v), int)]
    n = len(v)
    for i, q in enumerate(getattr(M, "PARTS", [])):
        v, f = net(q["name"], q["shape"], q["box"], q["step"], q["faces"], q.get("half", False))
        V.append(v)
        if q.get("half"):  # the formula only knows the left one
            m = slope(q["shape"], v[: len(v) // 2], 3e-4)
            N.append(np.concatenate([m, m * np.array([-1, 1, 1], F)]))
        else:
            N.append(slope(q["shape"], v, 3e-4))
        W.append(q["pull"](v, names))
        K.append(np.full(len(v), i + 1))
        P += [[k + n for k in p] for p in f]
        n += len(v)
    return obj("skin", np.concatenate(V), P), np.concatenate(N).astype(F), np.concatenate(W).astype(F), np.concatenate(K), names


def unwrap(o):
    pick(o)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=np.radians(72), island_margin=0.006, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.average_islands_scale()
    bpy.ops.uv.pack_islands(rotate=True, margin=0.008)
    bpy.ops.object.mode_set(mode="OBJECT")
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.triangulate(bm, faces=bm.faces, quad_method="SHORT_EDGE")
    bm.to_mesh(o.data)
    bm.free()


def bones(M, o):
    """the skeleton, and how much each bone pulls each point"""
    ar = bpy.data.armatures.new("bones")
    a = bpy.data.objects.new("bones", ar)
    bpy.context.scene.collection.objects.link(a)
    pick(a)
    bpy.ops.object.mode_set(mode="EDIT")
    for n, (parent, h, t) in M.BONES.items():
        b = ar.edit_bones.new(n)
        b.head, b.tail = h, t
        if parent:
            b.parent = ar.edit_bones[parent]
    bpy.ops.object.mode_set(mode="OBJECT")
    for q in bpy.context.selected_objects:
        q.select_set(False)
    o.select_set(True)
    a.select_set(True)
    bpy.context.view_layer.objects.active = a
    bpy.ops.object.parent_set(type="ARMATURE_AUTO")
    names = list(M.BONES)
    n = len(o.data.vertices)
    w = np.zeros((n, len(names)), F)
    g = {k.index: names.index(k.name) for k in o.vertex_groups}
    for i, v in enumerate(o.data.vertices):
        for e in v.groups:
            w[i, g[e.group]] = e.weight
    none = (w.sum(1) < 1e-4).sum()
    say("bones", len(names), "| points without a bone:", none)
    return w


def corners(o):
    """one entry per point and place on the picture"""
    me = o.data
    uv = me.uv_layers.active.data
    seen, vi, tri = {}, [], []
    uvs = []
    for p in me.polygons:
        t = []
        for li in p.loop_indices:
            v = me.loops[li].vertex_index
            u = uv[li].uv
            k = (v, round(u[0], 5), round(u[1], 5))
            if k not in seen:
                seen[k] = len(vi)
                vi.append(v)
                uvs.append((u[0], u[1]))
            t.append(seen[k])
        tri.append(t)
    return np.array(vi), np.array(uvs, F), np.array(tri)


def shade(o, v, n, rays=96, far=0.16):
    """how much of the sky each point can see: dark under the chin and between the legs"""
    me = o.data
    t = BVHTree.FromPolygons([q.co[:] for q in me.vertices], [p.vertices[:] for p in me.polygons])
    rng = np.random.default_rng(3)
    d = rng.normal(size=(rays, 3))
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    out = np.zeros(len(v), F)
    for i, (p, m) in enumerate(zip(v, n)):
        s = w = 0
        q = Vector((p + m * 0.002).tolist())
        for e in d:
            c = float(e @ m)
            if c <= 0.05:
                continue
            w += c
            h = t.ray_cast(q, Vector(e.tolist()), far)
            s += c * (1 if h[0] is None else min(1, (h[3] / far) ** 0.7))
        out[i] = s / w
    return out


def picture(M, pos, nor, part, uv, tri, size):
    """colour for every dot of the picture, from its place on the body"""
    N = size
    img = np.zeros((N, N, 3), F)
    have = np.zeros((N, N), bool)
    P = np.zeros((N, N, 3), F)
    Q = np.zeros((N, N, 3), F)
    K = np.zeros((N, N), int)
    q = uv * N - 0.5
    for t in tri:
        a, b, c = q[t]
        x0, y0 = np.floor(np.minimum(np.minimum(a, b), c)).astype(int) - 1
        x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int) + 1
        x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, N - 1), min(y1, N - 1)
        X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
        d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(d) < 1e-9:
            continue
        u = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / d
        w = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / d
        z = 1 - u - w
        e = -0.35
        m = (u > e) & (w > e) & (z > e)
        inside = (u >= -0.02) & (w >= -0.02) & (z >= -0.02)
        m &= inside | ~have[Y, X]
        if not m.any():
            continue
        k = np.stack([u[m], w[m], z[m]], -1)
        P[Y[m], X[m]] = k @ pos[t]
        Q[Y[m], X[m]] = k @ nor[t]
        K[Y[m], X[m]] = part[t[0]]
        have[Y[m], X[m]] = True
    img[have] = np.clip(run2(M.paint, P[have], Q[have], K[have]), 0, 1)
    # let the colours run over the edges, so that small versions of the picture have no dark lines
    for _ in range(10):
        s = np.zeros_like(img)
        c = np.zeros((N, N), F)
        for dx, dy in [(1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1)]:
            h = np.roll(have, (dy, dx), (0, 1))
            s += np.roll(img, (dy, dx), (0, 1)) * h[..., None]
            c += h
        new = ~have & (c > 0)
        img[new] = s[new] / c[new][:, None]
        have |= new
    img[~have] = img[have].mean(0)
    return img


def run2(f, p, n, q, k=200_000):
    return np.concatenate([f(p[i : i + k], n[i : i + k], q[i : i + k]) for i in range(0, len(p), k)])


def webp(img, q):
    from PIL import Image

    b = io.BytesIO()
    Image.fromarray((np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8)[::-1]).save(b, "WEBP", quality=q, method=6)
    return b.getvalue()


# the page has y up and the animal looks to +z
def turn(a):
    return np.stack([a[..., 0], a[..., 2], -a[..., 1]], -1)


def main(who):
    M = importlib.import_module(who)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    o, n, w, part, names = build(M)
    unwrap(o)
    vi, uv, tri = corners(o)
    tri, old = pack.stroll(tri, len(vi))
    vi, uv = vi[old], uv[old]
    v = np.array([p.co[:] for p in o.data.vertices], F)
    ao = shade(o, v, n)
    say("sky", round(float(ao.min()), 2), "to", round(float(ao.max()), 2))
    # hair: how long, and which way it lies along the skin
    L, C = M.hair(v, n, part)
    C = C - n * (C * n).sum(1, keepdims=True)
    k = np.linalg.norm(C, axis=1, keepdims=True)
    C = np.where(k > 1, C / np.maximum(k, 1e-6), C)
    # four bones for every point
    i4 = np.argsort(-w, 1)[:, :4]
    w4 = np.take_along_axis(w, i4, 1)
    w4 = w4 / np.maximum(w4.sum(1, keepdims=True), 1e-6)
    b4 = np.floor(w4 * 15 + 0.5).astype(int)
    b4[:, 0] += 15 - b4.sum(1)
    i4 = np.where(b4 > 0, i4, 0)
    # how many metres the whole picture is wide: then hair is equally dense everywhere
    a, b, c = v[vi][tri].transpose(1, 0, 2)
    A = np.linalg.norm(np.cross(b - a, c - a), axis=1).sum() / 2
    a, b, c = uv[tri].transpose(1, 0, 2)
    B = np.abs((b - a)[:, 0] * (c - a)[:, 1] - (b - a)[:, 1] * (c - a)[:, 0]).sum() / 2
    wide = float(np.sqrt(A / B))
    say("skin", round(A, 4), "m2, picture", round(wide, 3), "m wide,", len(vi), "corners", len(tri), "triangles")
    img = picture(M, v[vi], n[vi], part[vi], uv, tri, M.PIC)
    say("painted")
    lo, hi = v.min(0), v.max(0)
    R = float(np.abs(turn(v)).max())
    lmax = float(L.max())
    q = lambda x, k: np.round(np.clip(x, -1, 1) * k).astype(int)
    one = lambda x: np.concatenate([x, np.zeros((len(x), 1), int)], 1)
    bones = lambda i, w: (pack.steps(i), pack.steps(w, 17))
    head = dict(
        name=who,
        size=R,
        long=lmax,
        wide=wide,
        points=len(vi),
        bones=[[k, names.index(p) if p else -1, [round(float(x), 5) for x in turn(np.array(h, F))]] for k, (p, h, t) in M.BONES.items()],
        **M.more(turn),
    )
    vv = turn(v[vi]) / R
    parts = dict(
        pos=pack.steps(one(q(vv, 4095)), 8),
        nor=pack.steps(np.concatenate([q(turn(n[vi]), 31), q(ao[vi][:, None], 31)], 1), 4),
        uv=pack.steps(np.clip(np.round(uv * 4095), 0, 4095).astype(int), 16),
        comb=pack.steps(np.concatenate([q(turn(C[vi]), 31), np.clip(q(L[vi][:, None] / lmax, 63), 1, 63)], 1) * [2, 2, 2, 1], 2),
        tri=pack.net(tri),
        skin=pack.raw(webp(img, 86)),
    )
    parts["bone"], parts["pull"] = bones(i4[vi], b4[vi])
    from scipy.spatial import cKDTree

    for k, s in M.solids().items():
        f, old = pack.stroll(s["f"], len(s["v"]))
        s = {a: (b if isinstance(b, str) else b[old]) for a, b in s.items() if a != "f"}
        m = len(s["v"])
        parts[k + ".pos"] = pack.steps(one(q(turn(s["v"]) / R, 4095)), 8)
        parts[k + ".nor"] = pack.steps(one(q(turn(s["n"]), 63)), 2)
        parts[k + ".col"] = pack.steps(one(q(np.clip(s["col"], 0, 1), 127)), 2)
        if "uv" in s:
            parts[k + ".uv"] = pack.steps(np.clip(np.round(s["uv"] * 4095), 0, 4095).astype(int), 16)
        if "bone" in s:
            bi, bw = np.zeros((m, 4), int), np.zeros((m, 4), int)
            bi[:, 0], bw[:, 0] = names.index(s["bone"]), 15
        else:  # cloth goes where the skin below it goes
            at = cKDTree(v).query(s["v"])[1]
            bi, bw = i4[at], b4[at]
        parts[k + ".bone"], parts[k + ".pull"] = bones(bi, bw)
        parts[k + ".tri"] = pack.net(f)
    pack.save(os.path.join(DATA, who + ".pet"), head, parts)
    if "--blend" in sys.argv:
        os.makedirs(OUT, exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, who + ".blend"))
    say("done")


if __name__ == "__main__":
    main(sys.argv[1])
