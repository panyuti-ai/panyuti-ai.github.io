"""Puts the suit together and takes pictures of it, into ../out/suit

    python suit.py <name of the picture> [front | back | side | head | hand | boot ...] [save]      save: also writes a .blend"""
import sys, time
import bpy, bmesh
from mathutils.bvhtree import BVHTree
from hard import *
import look

T = time.time()
say = lambda *a: print(f"{time.time() - T:6.1f} s ", *a, flush=True)


# ---------------------------------------------------------------- what things are made of
def material(name, col, rough=0.6, metal=0.0, bump=None, dust=1.0, coat=0.0, spec=0.5):
    """dust: how much of the grey Moon dust sticks to it. it gets thicker towards the feet"""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    N, L = t.nodes, t.links
    b = N["Principled BSDF"]
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Specular IOR Level"].default_value = spec
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.08
    pos = N.new("ShaderNodeAttribute")
    pos.attribute_name = "rest"
    if callable(col):
        c = col(N, L, pos)
    else:
        n = N.new("ShaderNodeRGB")
        n.outputs[0].default_value = (*col, 1)
        c = n.outputs[0]
    if dust:
        sep = N.new("ShaderNodeSeparateXYZ")
        L.new(pos.outputs["Vector"], sep.inputs[0])
        no = N.new("ShaderNodeTexNoise")
        no.inputs["Scale"].default_value = 9
        no.inputs["Detail"].default_value = 7
        no.inputs["Roughness"].default_value = 0.65
        L.new(pos.outputs["Vector"], no.inputs["Vector"])
        r = N.new("ShaderNodeMapRange")
        r.interpolation_type = "SMOOTHERSTEP"
        r.inputs["From Min"].default_value, r.inputs["From Max"].default_value = 0.86, 0.02
        r.inputs["To Min"].default_value, r.inputs["To Max"].default_value = 0.0, 1.0
        L.new(sep.outputs["Z"], r.inputs["Value"])
        a = N.new("ShaderNodeMath")
        a.operation = "MULTIPLY_ADD"
        L.new(no.outputs["Fac"], a.inputs[0])
        a.inputs[1].default_value = 1.7
        a.inputs[2].default_value = -0.98
        s = N.new("ShaderNodeMath")
        s.operation = "ADD"
        s.use_clamp = True
        L.new(a.outputs[0], s.inputs[0])
        k = N.new("ShaderNodeMath")
        k.operation = "MULTIPLY"
        L.new(r.outputs[0], k.inputs[0])
        k.inputs[1].default_value = 1.05 * dust
        L.new(k.outputs[0], s.inputs[1])
        q = N.new("ShaderNodeMath")
        q.operation = "MULTIPLY"
        L.new(s.outputs[0], q.inputs[0])
        q.inputs[1].default_value = 0.86 * min(1, dust)
        mix = N.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        L.new(q.outputs[0], mix.inputs[0])
        L.new(c, mix.inputs[6])
        mix.inputs[7].default_value = (0.105, 0.098, 0.090, 1)
        c = mix.outputs[2]
        ro = N.new("ShaderNodeMix")
        L.new(q.outputs[0], ro.inputs[0])
        ro.inputs[2].default_value, ro.inputs[3].default_value = rough, 0.97
        L.new(ro.outputs[0], b.inputs["Roughness"])
    L.new(c, b.inputs["Base Color"])
    if bump:
        scale, high, kind = bump
        if kind == "weave":
            w = N.new("ShaderNodeTexWave")
            w.inputs["Scale"].default_value = scale
            w.inputs["Distortion"].default_value = 0.4
            w2 = N.new("ShaderNodeTexWave")
            w2.bands_direction = "Z"
            w2.inputs["Scale"].default_value = scale
            w2.inputs["Distortion"].default_value = 0.4
            ad = N.new("ShaderNodeMath")
            ad.operation = "MULTIPLY"
            for i, x in enumerate((w, w2)):
                L.new(pos.outputs["Vector"], x.inputs["Vector"])
                L.new(x.outputs["Fac"], ad.inputs[i])
            h = ad.outputs[0]
        else:
            w = N.new("ShaderNodeTexNoise")
            w.inputs["Scale"].default_value = scale
            w.inputs["Detail"].default_value = 5
            L.new(pos.outputs["Vector"], w.inputs["Vector"])
            h = w.outputs["Fac"]
        u = N.new("ShaderNodeBump")
        u.inputs["Strength"].default_value = 1
        u.inputs["Distance"].default_value = high
        L.new(h, u.inputs["Height"])
        L.new(u.outputs[0], b.inputs["Normal"])
    return m


def white_red(N, L, pos):
    """white cloth. the commander has a red band on each arm and each leg"""
    a = N.new("ShaderNodeAttribute")
    a.attribute_name = "band"
    r = N.new("ShaderNodeMapRange")
    r.inputs["From Min"].default_value, r.inputs["From Max"].default_value = 0.46, 0.54
    L.new(a.outputs["Fac"], r.inputs["Value"])
    m = N.new("ShaderNodeMix")
    m.data_type = "RGBA"
    L.new(r.outputs[0], m.inputs[0])
    m.inputs[6].default_value = (0.80, 0.785, 0.745, 1)
    m.inputs[7].default_value = (0.42, 0.020, 0.016, 1)
    return m.outputs[2]


ICON = os.path.join(HERE, "../../icon-180.png")


def picture_material(name, file):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links
    b = N["Principled BSDF"]
    b.inputs["Roughness"].default_value = 0.8
    i = N.new("ShaderNodeTexImage")
    i.image = bpy.data.images.load(file)
    L.new(i.outputs[0], b.inputs["Base Color"])
    return m


def stuff():
    W = (0.80, 0.785, 0.745)
    return dict(
        cloth=material("cloth", W, 0.86, 0, (190, 0.00030, "noise"), 1.0, spec=0.25),
        **{"red cloth": material("red cloth", (0.42, 0.020, 0.016), 0.82, 0, (190, 0.0003, "noise"), 0.9, spec=0.25)},
        pack=material("pack", W, 0.84, 0, (190, 0.0003, "noise"), 0.75, spec=0.25),
        shell=material("shell", (0.80, 0.80, 0.78), 0.34, 0, None, 0.25, 0.25),
        strap=material("strap", (0.66, 0.65, 0.62), 0.8, 0, (400, 0.0003, "noise"), 0.6),
        cuff=material("cuff", (0.70, 0.69, 0.66), 0.86, 0, (190, 0.0003, "noise"), 1.0),
        glove=material("glove", (0.50, 0.50, 0.49), 0.50, 0.55, (500, 0.0004, "noise"), 0.8),
        rubber=material("rubber", (0.055, 0.12, 0.22), 0.55, 0, None, 0.7),
        boot=material("boot", (0.46, 0.46, 0.45), 0.55, 0.45, (500, 0.0005, "noise"), 1.0),
        sole=material("sole", (0.20, 0.26, 0.33), 0.75, 0, None, 1.2),
        gold=material("gold", (1.0, 0.60, 0.13), 0.035, 1.0, None, 0),
        metal=material("metal", (0.62, 0.62, 0.61), 0.32, 1.0, None, 0.2),
        silver=material("silver", (0.58, 0.58, 0.57), 0.38, 0.8, None, 0.2),
        grey=material("grey", (0.24, 0.25, 0.26), 0.5, 0, None, 0.3),
        dark=material("dark", (0.035, 0.035, 0.04), 0.35, 0, None, 0.2, 0.3),
        black=material("black", (0.02, 0.02, 0.022), 0.4, 0, None, 0.15),
        red=material("red", (0.50, 0.018, 0.012), 0.32, 0.55, None, 0.1),
        blue=material("blue", (0.012, 0.07, 0.42), 0.32, 0.55, None, 0.1),
        hose=material("hose", (0.42, 0.50, 0.58), 0.6, 0, None, 0.4),
        badge=picture_material("badge", ICON),
        paper=material("paper", (0.80, 0.77, 0.66), 0.7, 0, None, 0.5),
    )


# ---------------------------------------------------------------- all of it
def bands(p):
    """1 where the red stripes are: around the upper arms and above the knees"""
    out = np.zeros(len(p), F)
    q = mirror(p)
    for bones, at, fn in (([(SHO, ELB), (ELB, WRI)], 0.150, arm), ([(HIP, KNEE), (KNEE, ANK)], 0.300, leg)):
        _, l, _ = along(q, bones)
        k = (fn(q) < 0.045) & ((q[:, 0] > 0.25) if fn is arm else (q[:, 2] < 0.76))
        out = np.maximum(out, np.where(k, np.clip(0.5 + (0.021 - np.abs(l - at)) / 0.022, 0, 1), 0))
    return out


def attributes(o):
    me = o.data
    v = np.array([p.co[:] for p in me.vertices], F)
    a = me.attributes.new("rest", "FLOAT_VECTOR", "POINT")
    a.data.foreach_set("vector", v.ravel())
    if me.materials and me.materials[0].name.startswith("cloth"):
        b = me.attributes.new("band", "FLOAT", "POINT")
        b.data.foreach_set("value", (bands(v) if o.name.startswith("suit") else np.zeros(len(v), F)).ravel())


def cover(name, mat, bone):
    """a cloth cover from cover.py"""
    z = np.load(f"{OUT}/{name}.npz", allow_pickle=True)
    o = mesh(name, z["v"].astype(F), [list(map(int, q)) for q in z["f"]], mat, bone)
    o.modifiers.new("fine", "SUBSURF").render_levels = 1
    return o


def build(cloth=f"{OUT}/cloth.npz", web=False):
    M = stuff()
    z = np.load(cloth, allow_pickle=True)
    v, f = z["v"].astype(F), [list(map(int, q)) for q in z["f"]]
    say("cloth", len(v))
    # the trousers end inside the boots
    c = np.stack([np.sign(v[:, 0]) * np.interp(v[:, 2], [ANK[2], KNEE[2]], [ANK[0], KNEE[0]]), np.interp(v[:, 2], [ANK[2], KNEE[2]], [ANK[1], KNEE[1]])], 1)
    d = v[:, :2] - c
    n = np.linalg.norm(d, axis=1)
    k = (1 - smooth(0.200, 0.290, v[:, 2])) * (v[:, 2] < 0.33)
    v[:, :2] = c + d * ((1 - k) + k * np.minimum(1, 0.080 / np.maximum(n, 1e-4)))[:, None]
    s = mesh("suit", v, f, M["cloth"], "skin")
    t = BVHTree.FromPolygons(v.tolist(), f)

    def skin(a, d):
        """where a straight line from a in the direction d first meets the cloth"""
        h = t.ray_cast(Vector(map(float, a)), Vector(map(float, d)))
        if h[0] is None:
            raise SystemExit(f"nothing there: {a} {d}")
        n = A(*h[1])
        return A(*h[0]), -n if n @ d > 0 else n

    out = [s]
    out += helmet(M); say("helmet")
    out += [cover("pack", M["pack"], "chest"), cover("tank", M["pack"], "chest")]
    out += antenna(M) + chest(M); say("backpack, chest")
    out += hoses(M, skin, web) + straps(M, skin); say("hoses, straps")
    out += hands(M); say("hands")
    out += feet(M); say("feet")
    out += [cover("pocketL", M["pack"], "legL"), cover("pocketR", M["pack"], "legR")]
    for a, b in (("L", 1), ("R", -1)):
        m = A(b, 1, 1)
        out.append(band("bandArm" + a, [(SHO * m, ELB * m), (ELB * m, WRI * m)], 0.178, 0.046, t, M["red cloth"], "arm" + a))
        out.append(band("bandLeg" + a, [(HIP * m, KNEE * m), (KNEE * m, ANK * m)], 0.322, 0.050, t, M["red cloth"], "leg" + a))
    out.append(badge("badge", A(0.0, -0.17, 1.452), A(0, 1, -0.10), 0.076, skin, M["badge"], "chest"))
    say("bands and badge")
    for o in out:
        attributes(o)
    s.modifiers.new("fine", "SUBSURF").render_levels = 1
    return out


VIEWS = dict(
    front=((-1.3, -4.6, 1.25), (0, -0.02, 0.95), 74, (1, 0.62, -0.42)),
    back=((-1.7, 4.4, 1.45), (0, 0.05, 0.95), 74, (0.95, -0.55, -0.42)),
    side=((4.7, -0.9, 1.2), (0, 0.02, 0.95), 74, (-0.45, 1, -0.42)),
    head=((-0.55, -1.65, 1.70), (0, -0.05, 1.50), 78, (1, 0.62, -0.42)),
    hand=((0.95, -1.15, 1.05), (0.38, -0.15, 0.93), 90, (-0.6, 1, -0.5)),
    boot=((-0.9, -1.35, 0.55), (0.0, -0.08, 0.17), 74, (1, 0.62, -0.42)),
)


def stage(w=620, h=1000, n=24):
    s = look.scene(w, h, n)
    for l in [q for q in bpy.data.objects if q.type == "LIGHT"]:
        bpy.data.objects.remove(l)
    d = bpy.data.lights.new("sun", "SUN")
    d.energy, d.angle, d.color = 5.0, 0.0095, (1, 0.97, 0.92)
    l = link(bpy.data.objects.new("sun", d))
    b = s.world.node_tree.nodes["Background"]
    b.inputs[0].default_value = (0.012, 0.016, 0.024, 1)
    b.inputs[1].default_value = 1
    # the ground throws light back
    bpy.ops.mesh.primitive_plane_add(size=60)
    g = bpy.context.object
    g.data.materials.append(look.mat("ground", (0.13, 0.125, 0.12), 0.95))
    s.view_settings.exposure = 0.2
    return s, l


def shoot(name, view, l):
    at, to, lens, sun = VIEWS[view]
    l.rotation_euler = Vector(sun).to_track_quat("-Z", "Y").to_euler()
    look.shoot(f"{OUT}/{name}-{view}.png", at, to, lens)


if __name__ == "__main__":
    name = sys.argv[1]
    s, l = stage(*map(int, (sys.argv[2] if len(sys.argv) > 2 and sys.argv[2][0].isdigit() else "620x1000x24").split("x")))
    build()
    say("built")
    if "save" in sys.argv:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(f"{OUT}/{name}.blend"))
    fs = []
    for v in [a for a in sys.argv[2:] if a in VIEWS] or ["front", "back"]:
        shoot(name, v, l)
        fs.append(f"{OUT}/{name}-{v}.png")
        say("picture", v)
    look.sheet(fs, f"{OUT}/{name}.png", len(fs))
