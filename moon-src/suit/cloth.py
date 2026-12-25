"""The cloth of the suit: an even net of squares over the whole body, made too long, and then the body inside gets shorter.

    python cloth.py <size of a square, mm> <name> <how stiff> <how much too long>"""
import sys, time
import bpy, bmesh
import numpy as np
from mathutils import Vector
from form import *
import look

mm, name = float(sys.argv[1]) / 1000, sys.argv[2]
bend = float(sys.argv[3]) if len(sys.argv) > 3 else 3
long = float(sys.argv[4]) if len(sys.argv) > 4 else .13
T = time.time()
say = lambda *a: print(f'{time.time() - T:6.1f} s ', *a, flush=True)
s = look.scene(900, 1100, 20)


def add(name, v, f):
    me = bpy.data.meshes.new(name)
    me.from_pydata(v.tolist(), [], f.tolist())
    o = bpy.data.objects.new(name, me)
    s.collection.objects.link(o)
    for q in bpy.context.selected_objects: q.select_set(False)
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    return o


v, f = surface(lambda p: bare(p) + .008, LO, HI, .015)
inner = add('inner', v, f)
v, f = surface(cloth, LO, HI, .009)
o = add('cloth', v, f)
for p in o.data.vertices: p.co *= 50
o.data.remesh_voxel_size = .009 * 50
bpy.ops.object.voxel_remesh()
area = sum(p.area for p in o.data.polygons) / 2500
if bpy.ops.object.quadriflow_remesh(mode='FACES', target_faces=int(area / mm ** 2), seed=1) != {'FINISHED'}: raise SystemExit('no net')
for p in o.data.vertices: p.co /= 50
# open at the neck, the wrists and the boots
bm = bmesh.new(); bm.from_mesh(o.data)
fw = (WRI - ELB) / np.linalg.norm(WRI - ELB)
def end(c):
    q = np.array([abs(c[0]), c[1], c[2]], F)
    if c[2] > NECK[2] - .004: return 1
    if c[2] < ANK[2] - .008: return 2
    if q[0] > .29 and (q - WRI) @ fw > -.002: return 3
    return 0
bmesh.ops.delete(bm, geom=[q for q in bm.verts if end(q.co)], context='VERTS')
bm.to_mesh(o.data)
rim = {q.index for q in bm.verts if q.is_boundary}
near = set(rim)
for q in bm.verts:
    if q.index in rim: near |= {e.other_vert(q).index for e in q.link_edges}
bm.free()
P = np.array([q.co[:] for q in o.data.vertices], F)
say('points', len(P), 'squares', len(o.data.polygons), 'area', round(area, 2), 'open ends', len(rim))


def shrink(ob, only=None):
    p = np.array([q.co[:] for q in ob.data.vertices], F)
    l = longer(p, long)
    ob.data.vertices.foreach_set('co', l.ravel())
    ob.shape_key_add(name='Basis')
    k = ob.shape_key_add(name='real')
    t = l.copy()
    i = np.array(sorted(only)) if only is not None else np.arange(len(p))
    t[i] = p[i]
    k.data.foreach_set('co', t.ravel())
    k.value = 0; k.keyframe_insert('value', frame=2)
    k.value = 1; k.keyframe_insert('value', frame=28)


shrink(inner)
shrink(o, near)
g = o.vertex_groups.new(name='pin')
g.add(list(near), 1.0, 'REPLACE')
inner.modifiers.new('hit', 'COLLISION')
inner.collision.thickness_outer = .003
inner.collision.cloth_friction = 40
m = o.modifiers.new('cloth', 'CLOTH')
c = m.settings
c.quality = 6
c.mass = .4
c.tension_stiffness = 40
c.compression_stiffness = 10
c.shear_stiffness = 10
c.bending_stiffness = bend
c.air_damping = 3
c.vertex_group_mass = 'pin'
c.effector_weights.gravity = .165
c.use_pressure = True
c.uniform_pressure_force = .3
m.collision_settings.collision_quality = 2
m.collision_settings.use_self_collision = True
m.collision_settings.self_distance_min = .004
m.collision_settings.distance_min = .004
m.point_cache.frame_end = 60
for i in range(1, 41):
    s.frame_set(i)
    if i % 10 == 0: say('picture', i)
d = bpy.context.evaluated_depsgraph_get()
e = o.evaluated_get(d).to_mesh()
P = np.array([q.co[:] for q in e.vertices], F)
Q = [list(q.vertices) for q in e.polygons]
np.savez(f'{OUT}/{name}.npz', v=P, f=np.array(Q, dtype=object), rim=np.array(sorted(rim)))
say('written')
