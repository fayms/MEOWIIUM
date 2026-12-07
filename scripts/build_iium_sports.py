import math
import os
import bpy

OUT_DIR = "/Users/welcome/Downloads/IIUM cat map/public/models"
os.makedirs(OUT_DIR, exist_ok=True)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, rgba, roughness=0.72, metallic=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = rgba
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
    return mat


def palette():
    return {
        "ivory": make_mat("Ivory", (0.94, 0.91, 0.85, 1.0), 0.78),
        "limestone": make_mat("Limestone", (0.87, 0.83, 0.76, 1.0), 0.80),
        "sandstone": make_mat("Sandstone", (0.80, 0.74, 0.65, 1.0), 0.82),
        "teal": make_mat("IIUMTeal", (0.09, 0.48, 0.44, 1.0), 0.40),
        "teal_dark": make_mat("IIUMTealDark", (0.06, 0.34, 0.32, 1.0), 0.45),
        "track": make_mat("TrackRed", (0.76, 0.35, 0.29, 1.0), 0.78),
        "grass1": make_mat("PitchGrass1", (0.36, 0.66, 0.36, 1.0), 0.85),
        "grass2": make_mat("PitchGrass2", (0.42, 0.72, 0.41, 1.0), 0.85),
        "white": make_mat("CrispWhite", (0.97, 0.97, 0.96, 1.0), 0.55),
        "pool": make_mat("PoolWater", (0.20, 0.74, 0.86, 1.0), 0.14),
        "glass": make_mat("Glass", (0.45, 0.68, 0.78, 1.0), 0.18, 0.15),
        "metal": make_mat("Steel", (0.72, 0.75, 0.78, 1.0), 0.35, 0.75),
        "seat": make_mat("SeatGreen", (0.16, 0.56, 0.48, 1.0), 0.65),
        "lane": make_mat("LaneYellow", (0.95, 0.78, 0.22, 1.0), 0.5),
    }


def add_box(name, loc, size, mat, rot_z=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    obj.rotation_euler = (0.0, 0.0, rot_z)
    obj.data.materials.append(mat)
    return obj


def add_cyl(name, loc, radius, depth, mat, verts=28):
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=verts, radius=radius, depth=depth, location=loc
    )
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    return obj


def add_stadium_oval(name, straight_len, radius, z, thickness, mat):
    # Creates a clean stadium capsule (rectangle + two end semicircles)
    add_box(f"{name}_Mid", (0, 0, z), (straight_len, radius * 2.0, thickness), mat)
    add_cyl(f"{name}_L", (-straight_len / 2.0, 0, z), radius, thickness, mat, 32)
    add_cyl(f"{name}_R", (straight_len / 2.0, 0, z), radius, thickness, mat, 32)


def add_gable_roof(name, loc, size, mat):
    w, d, h = size
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    hw, hd = w / 2.0, d / 2.0
    verts = [
        (-hw, -hd, 0),
        (hw, -hd, 0),
        (hw, hd, 0),
        (-hw, hd, 0),
        (-hw * 0.84, 0, h),
        (hw * 0.84, 0, h),
    ]
    faces = [
        (0, 1, 5, 4),
        (2, 3, 4, 5),
        (1, 2, 5),
        (3, 0, 4),
        (0, 3, 2, 1),
    ]
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj.location = loc
    obj.data.materials.append(mat)
    return obj


def export_glb(filename):
    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
    )
    print(f"Exported {path} ({os.path.getsize(path)} bytes)")


def build_saidina_hamzah_stadium():
    reset_scene()
    m = palette()

    # Outer limestone plinth apron
    add_stadium_oval("Apron", 86, 51, 0.35, 0.7, m["limestone"])
    # Iconic terracotta-red 400m athletics track
    add_stadium_oval("TrackOuter", 84, 46.5, 0.75, 0.4, m["track"])
    # White outer track lane ring highlight
    add_stadium_oval("InnerFieldBase", 84, 36.2, 0.98, 0.25, m["white"])
    # Lush green inner football pitch
    add_stadium_oval("InnerGrass", 83.2, 35.4, 1.12, 0.25, m["grass1"])

    # Mowed turf stripes across the pitch
    for i in range(-4, 5, 2):
        add_box(f"Stripe_{i}", (i * 9.5, 0, 1.26), (9.5, 58, 0.08), m["grass2"])

    # Crisp white pitch markings
    add_box("LineTop", (0, 29, 1.32), (96, 0.65, 0.08), m["white"])
    add_box("LineBot", (0, -29, 1.32), (96, 0.65, 0.08), m["white"])
    add_box("LineL", (-48, 0, 1.32), (0.65, 58.6, 0.08), m["white"])
    add_box("LineR", (48, 0, 1.32), (0.65, 58.6, 0.08), m["white"])
    add_box("HalfLine", (0, 0, 1.32), (0.65, 58, 0.08), m["white"])
    add_cyl("CenterCircleOut", (0, 0, 1.31), 8.2, 0.08, m["white"], 28)
    add_cyl("CenterCircleIn", (0, 0, 1.33), 7.55, 0.08, m["grass2"], 28)

    # Football goals
    for sx in (-48.2, 48.2):
        add_box(f"GoalTop_{sx}", (sx, 0, 3.8), (0.35, 7.6, 0.35), m["white"])
        add_box(f"GoalPost1_{sx}", (sx, -3.7, 2.5), (0.35, 0.35, 2.6), m["white"])
        add_box(f"GoalPost2_{sx}", (sx, 3.7, 2.5), (0.35, 0.35, 2.6), m["white"])

    # Main Covered Grandstand (North-West side)
    add_box("StandBase", (0, 56, 3.5), (86, 18, 6.4), m["ivory"])
    for tier in range(4):
        add_box(
            f"Tier_{tier}",
            (0, 50 + tier * 3.0, 2.2 + tier * 1.4),
            (80, 2.8, 1.2),
            m["seat"] if tier % 2 == 0 else m["limestone"],
        )
    # Grandstand back wall & VIP glass box
    add_box("StandBack", (0, 63.5, 8.2), (86, 2.4, 9.6), m["limestone"])
    add_box("VIPBox", (0, 61.5, 9.5), (26, 3.2, 3.4), m["glass"])
    # Cantilevered IIUM-teal stadium canopy roof
    add_box("CanopyRoof", (0, 54.5, 13.8), (90, 22, 1.2), m["teal"])
    add_box("CanopyTrim", (0, 44.0, 13.4), (90, 1.4, 1.0), m["white"])
    for x in range(-38, 39, 19):
        add_cyl(f"StandCol_{x}", (x, 62.5, 10.0), 0.7, 8.5, m["ivory"], 10)

    # 4 Corner Stadium Floodlight Towers
    for sx in (-60, 60):
        for sy in (-40, 40):
            add_cyl(f"Tower_{sx}_{sy}", (sx, sy, 13.0), 0.65, 26.0, m["metal"], 10)
            add_box(f"LightHead_{sx}_{sy}", (sx, sy, 26.2), (5.5, 1.4, 3.2), m["white"])

    export_glb("saidina-hamzah-stadium.glb")


def build_sport_complex_pool():
    reset_scene()
    m = palette()

    # Main Sports Development Centre / Male Sport Complex hall
    add_box("ComplexBase", (-14, 0, 0.7), (44, 32, 1.4), m["sandstone"])
    add_box("MainHall", (-14, 0, 6.2), (38, 26, 9.6), m["ivory"])
    add_box("HallGlass", (-14, -13.1, 5.4), (24, 0.7, 5.4), m["glass"])
    add_gable_roof("HallRoof", (-14, 0, 11.0), (41, 29, 4.6), m["teal"])

    # Adjacent Olympic Swimming Pool Deck
    add_box("PoolDeck", (24, 0, 0.7), (32, 46, 1.4), m["white"])
    add_box("PoolWater", (24, 0, 1.38), (23, 38, 0.4), m["pool"])
    # Crisp floating swim lane dividers
    for lx in (-9, -5.4, -1.8, 1.8, 5.4, 9):
        add_box(f"Lane_{lx}", (24 + lx, 0, 1.62), (0.28, 37.2, 0.14), m["lane"])
    # Poolside shaded spectator canopy
    add_box("PoolCanopy", (38.5, 0, 6.2), (6.5, 32, 0.8), m["teal_dark"])
    for y in range(-12, 13, 8):
        add_cyl(f"PoolCol_{y}", (38.5, y, 3.5), 0.35, 5.4, m["ivory"], 8)

    export_glb("sport-complex-pool.glb")


def build_rugby_field():
    reset_scene()
    m = palette()

    # Outer turf border
    add_box("FieldBorder", (0, 0, 0.35), (108, 70, 0.7), m["limestone"])
    add_box("FieldTurf", (0, 0, 0.72), (102, 64, 0.28), m["grass1"])

    # Alternating mowed rugby turf stripes
    for i in range(-4, 5, 2):
        add_box(f"RStripe_{i}", (i * 10.0, 0, 0.88), (10.0, 62, 0.08), m["grass2"])

    # Crisp white rugby pitch lines (touchlines, try lines, 22m, halfway)
    add_box("RTouchTop", (0, 30, 0.94), (96, 0.65, 0.08), m["white"])
    add_box("RTouchBot", (0, -30, 0.94), (96, 0.65, 0.08), m["white"])
    for x in (-48, -40, -22, 0, 22, 40, 48):
        add_box(f"RLine_{x}", (x, 0, 0.94), (0.65, 60.6, 0.08), m["white"])

    # Iconic white H-shaped rugby goalposts on both try lines
    for sx in (-40, 40):
        add_cyl(f"RPostL_{sx}", (sx, -3.2, 6.5), 0.22, 12.0, m["white"], 8)
        add_cyl(f"RPostR_{sx}", (sx, 3.2, 6.5), 0.22, 12.0, m["white"], 8)
        add_box(f"RCross_{sx}", (sx, 0, 4.0), (0.28, 6.6, 0.28), m["white"])

    # Sideline team dugouts
    for sx in (-12, 12):
        add_box(f"Dugout_{sx}", (sx, 35.5, 2.1), (9.0, 3.2, 2.8), m["ivory"])
        add_box(f"DugoutRoof_{sx}", (sx, 35.2, 3.7), (9.8, 4.0, 0.45), m["teal"])

    export_glb("rugby-field.glb")


if __name__ == "__main__":
    build_saidina_hamzah_stadium()
    build_sport_complex_pool()
    build_rugby_field()
    print("All 3 IIUM Sports Complex Blender models exported successfully!")
