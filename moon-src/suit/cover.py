"""Cloth covers with seams: backpack, tank, pockets. The seams stay where they are, the cloth between them is a little too large and swells.

    python cover.py <pack | tank | pocketL | pocketR>"""
import sys, time
import bpy, bmesh
from hard import *

what = sys.argv[1]
T = time.time()
say = lambda *a: print(f"{time.time() - T:6.1f} s ", what, *a, flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
s = bpy.context.scene


def lines(*d):
    return np.min(np.abs(np.stack(d)), 0)


def p_pack(p):
    q = p - PACK
    h = PACK_S / 2
    front = np.where(q[:, 1] < -h[1] + 0.03, 0.0, 1.0)  # what lies against the back does not matter
    side = np.abs(q[:, 0]) > h[0] - 0.030
    return lines(q[:, 2] - 0.175, q[:, 2] + 0.215, np.where(side, 9, np.abs(q[:, 0]) - (h[0] - 0.052)), np.where(side, q[:, 1] - 0.045, 9), front)


def p_tank(p):
    q = p - TANK
    h = TANK_S / 2
    return lines(np.abs(q[:, 0]) - (h[0] - 0.050), q[:, 2] + 0.040, np.where(q[:, 1] < -h[1] + 0.03, 0.0, 1.0))


def pocket_all(c, s, p):
    t = c + A(0, 0, s[2] / 2 - 0.022)
    return np.minimum(pocket(p, c, s, 0.034), pocket(p, t, (s[0] + 0.014, s[1] + 0.02, 0.070), 0.041))


PL, PR = (A(0.170, -0.120, 0.735), (0.190, 0.200, 0.215)), (A(-0.172, -0.112, 0.720), (0.180, 0.190, 0.185))
WHAT = dict(
    pack=(pack_shape, PACK - PACK_S / 2 - 0.04, PACK + PACK_S / 2 + 0.04, 0.0125, p_pack, 0.022, 22),
    tank=(tank_shape, TANK - TANK_S / 2 - 0.04, TANK + TANK_S / 2 + 0.04, 0.0105, p_tank, 0.030, 24),
    pocketL=(lambda p: pocket_all(*PL, p), PL[0] - 0.17, PL[0] + 0.17, 0.0085, None, 0.050, 22),
    pocketR=(lambda p: pocket_all(*PR, p), PR[0] - 0.17, PR[0] + 0.17, 0.0085, None, 0.050, 22),
)
fn, lo, hi, mm, seam, more, frames_ = WHAT[what]


def add(name, v, f):
    me = bpy.data.meshes.new(name)
    me.from_pydata(v.tolist(), [], f.tolist())
    o = link(bpy.data.objects.new(name, me))
    for q in bpy.context.selected_objects:
        q.select_set(False)
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    return o


v, f = surface(lambda p: fn(p) + 0.006, lo, hi, mm)
inner = add("inner", v, f)
v, f = surface(fn, lo, hi, mm * 0.75)
o = add("cover", v, f)
for p in o.data.vertices:
    p.co *= 50
o.data.remesh_voxel_size = mm * 0.75 * 50
bpy.ops.object.voxel_remesh()
area = sum(p.area for p in o.data.polygons) / 2500
if bpy.ops.object.quadriflow_remesh(mode="FACES", target_faces=int(area / mm**2), seed=1) != {"FINISHED"}:
    raise SystemExit("no net")
for p in o.data.vertices:
    p.co /= 50
P = settle(fn, np.array([q.co[:] for q in o.data.vertices], F), 2)
o.data.vertices.foreach_set("co", P.ravel())
say("points", len(P))
g = o.vertex_groups.new(name="pin")
if seam:
    d = seam(P)
else:  # the pockets are sewn on around their edge
    d = np.minimum(np.abs(bare(P) + 0.0) - 0.004, 9)
    n = slope(fn, P, 6e-4)
pin = [int(i) for i in np.where(d < mm * 0.5)[0]]
g.add(pin, 1.0, "REPLACE")
inner.modifiers.new("hit", "COLLISION")
inner.collision.thickness_outer = 0.002
inner.collision.cloth_friction = 15
m = o.modifiers.new("cloth", "CLOTH")
c = m.settings
c.quality = 7
c.mass = 0.4
c.tension_stiffness = c.compression_stiffness = 30
c.shear_stiffness = 10
c.bending_stiffness = 6
c.air_damping = 3
c.vertex_group_mass = "pin"
c.shrink_min = -more
c.effector_weights.gravity = 0.165
c.use_pressure = True
c.uniform_pressure_force = 0.05
m.collision_settings.distance_min = 0.003
for i in range(1, frames_ + 1):
    s.frame_set(i)
e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
P2 = np.array([q.co[:] for q in e.vertices], F)
np.savez(f"{OUT}/{what}.npz", v=P2, f=np.array([list(q.vertices) for q in e.polygons], dtype=object), seam=np.array(sorted(pin)))
say("written, moved up to", round(float(np.linalg.norm(P2 - P, axis=1).max()) * 1000, 1), "mm, seams", len(pin))
