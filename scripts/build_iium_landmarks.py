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
        "teal_dark": make_mat("IIUMTealDark", (0.06, 0.34, 0.32, 1.0), 0.44),
        "slate": make_mat("SlateRoof", (0.56, 0.64, 0.70, 1.0), 0.55),
        "glass": make_mat("Glass", (0.45, 0.68, 0.78, 1.0), 0.18, 0.15),
        "gold": make_mat("Gold", (0.88, 0.70, 0.25, 1.0), 0.28, 0.85),
        "water": make_mat("FountainWater", (0.35, 0.78, 0.88, 1.0), 0.12),
        "terracotta": make_mat("Terracotta", (0.76, 0.47, 0.34, 1.0), 0.68),
    }


def add_box(name, loc, size, mat, rot_z=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    obj.rotation_euler = (0.0, 0.0, rot_z)
    obj.data.materials.append(mat)
    return obj


def add_cyl(name, loc, radius, depth, mat, verts=20):
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=verts, radius=radius, depth=depth, location=loc
    )
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    return obj


def add_cone(name, loc, r1, r2, depth, mat, verts=16):
    bpy.ops.mesh.primitive_cone_add(
        vertices=verts, radius1=r1, radius2=r2, depth=depth, location=loc
    )
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    return obj


def add_dome(name, loc, radius, mat, scale_z=0.82):
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=24, ring_count=14, radius=radius, location=loc
    )
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (1.0, 1.0, scale_z)
    obj.data.materials.append(mat)
    return obj


def add_gable_roof(name, loc, size, mat):
    # Simple pitched roof using a 4-sided pyramid/prism approximation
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
        (-hw * 0.78, 0, h),
        (hw * 0.78, 0, h),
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


def build_shas_mosque():
    reset_scene()
    m = palette()
    # Stepped base plinth
    add_box("Plinth1", (0, 0, 1.2), (56, 52, 2.4), m["sandstone"])
    add_box("Plinth2", (0, 0, 2.8), (48, 44, 1.2), m["limestone"])
    # Main prayer hall
    add_box("HallMain", (0, 0, 9.5), (38, 36, 12.2), m["ivory"])
    # Upper clerestory drum
    add_box("UpperHall", (0, 0, 17.5), (26, 26, 4.2), m["limestone"])
    add_cyl("DomeDrum", (0, 0, 21.0), 10.6, 3.4, m["ivory"], 24)
    # Grand IIUM Teal Dome + Gold Finial
    add_dome("MainDome", (0, 0, 22.8), 10.2, m["teal"], scale_z=0.88)
    add_cyl("FinialStem", (0, 0, 33.2), 0.35, 3.8, m["gold"], 10)
    add_dome("FinialOrb", (0, 0, 34.8), 0.75, m["gold"], scale_z=1.0)
    # 4 corner accent domes
    for sx in (-13.5, 13.5):
        for sy in (-13.0, 13.0):
            add_dome("SideDome", (sx, sy, 16.0), 3.6, m["teal_dark"], scale_z=0.75)
    # 4 iconic slender minarets
    for sx in (-21.5, 21.5):
        for sy in (-19.5, 19.5):
            add_box("MinaretBase", (sx, sy, 6.0), (4.2, 4.2, 12.0), m["limestone"])
            add_cyl("MinaretShaft", (sx, sy, 21.0), 1.55, 20.0, m["ivory"], 14)
            add_cyl("MinaretBalcony1", (sx, sy, 23.0), 2.35, 0.9, m["sandstone"], 14)
            add_cyl("MinaretBalcony2", (sx, sy, 29.5), 2.15, 0.8, m["sandstone"], 14)
            add_cone("MinaretCap", (sx, sy, 33.8), 1.85, 0.12, 6.4, m["teal"], 14)
            add_cyl("MinaretTip", (sx, sy, 37.6), 0.16, 1.8, m["gold"], 8)
    # Entrance colonnade arches (front & back)
    for x in range(-12, 13, 6):
        add_box(f"ColF_{x}", (x, -20.5, 6.2), (1.4, 1.4, 7.6), m["limestone"])
        add_box(f"ColB_{x}", (x, 20.5, 6.2), (1.4, 1.4, 7.6), m["limestone"])
    add_box("PorticoRoofF", (0, -20.5, 10.4), (28, 4.2, 1.2), m["teal_dark"])
    add_box("PorticoRoofB", (0, 20.5, 10.4), (28, 4.2, 1.2), m["teal_dark"])
    export_glb("shas-mosque.glb")


def build_library():
    reset_scene()
    m = palette()
    # Dar al-Hikmah Library — grand stepped academic landmark
    add_box("Base", (0, 0, 1.0), (54, 34, 2.0), m["sandstone"])
    add_box("LowerFloor", (0, 0, 5.5), (48, 28, 7.2), m["ivory"])
    add_box("GlassBand1", (0, 0, 5.6), (48.4, 24, 2.4), m["glass"])
    add_box("UpperFloor", (0, 0, 12.2), (40, 22, 6.4), m["limestone"])
    add_box("GlassBand2", (0, 0, 12.4), (40.4, 18, 2.2), m["glass"])
    # Stepped Islamic-modernist pitched teal roofs
    add_gable_roof("MainRoof", (0, 0, 15.4), (42, 24, 5.2), m["teal"])
    add_gable_roof("WingRoofL", (-19, 0, 9.1), (14, 30, 3.2), m["teal_dark"])
    add_gable_roof("WingRoofR", (19, 0, 9.1), (14, 30, 3.2), m["teal_dark"])
    # Entrance portico
    add_box("Portico", (0, -16.2, 4.8), (14, 5.5, 7.6), m["ivory"])
    add_gable_roof("PorticoRoof", (0, -16.2, 8.6), (16, 7.2, 2.6), m["teal"])
    export_glb("library.glb")


def build_kict():
    reset_scene()
    m = palette()
    # KICT courtyard wings + Wakaf pavilion
    add_box("Base", (0, 0, 0.8), (48, 38, 1.6), m["sandstone"])
    add_box("MainBlock", (0, 9, 7.2), (42, 14, 11.4), m["ivory"])
    add_box("WestWing", (-15, -6, 6.2), (12, 20, 9.4), m["limestone"])
    add_box("EastWing", (15, -6, 6.2), (12, 20, 9.4), m["limestone"])
    add_box("AtriumGlass", (0, -2, 6.8), (16, 12, 1.8), m["glass"])
    add_gable_roof("MainRoof", (0, 9, 12.9), (44, 16, 4.2), m["teal"])
    add_gable_roof("WestRoof", (-15, -6, 10.9), (14, 22, 3.4), m["slate"])
    add_gable_roof("EastRoof", (15, -6, 10.9), (14, 22, 3.4), m["slate"])
    # Iconic KICT Wakaf pavilion in front courtyard
    add_box("WakafFloor", (0, -15, 1.2), (7.5, 7.5, 0.8), m["terracotta"])
    for sx in (-3.0, 3.0):
        for sy in (-18.0, -12.0):
            add_box("WakafPost", (sx, sy, 3.2), (0.5, 0.5, 3.6), m["sandstone"])
    add_cone("WakafRoof", (0, -15, 6.2), 5.6, 0.3, 2.8, m["teal"], 4)
    export_glb("kict.glb")


def build_kaed():
    reset_scene()
    m = palette()
    # KAED studio pavilions & breezeway
    add_box("Base", (0, 0, 0.8), (44, 34, 1.6), m["sandstone"])
    add_box("StudioA", (-10, 6, 6.5), (18, 16, 10.0), m["ivory"])
    add_box("StudioB", (11, -4, 5.8), (16, 20, 8.6), m["limestone"])
    add_box("StudioGlass", (-10, 6, 7.0), (18.4, 11, 2.8), m["glass"])
    add_gable_roof("RoofA", (-10, 6, 11.5), (20, 18, 4.4), m["terracotta"])
    add_gable_roof("RoofB", (11, -4, 10.1), (18, 22, 3.8), m["teal"])
    # Breezeway pergola bridge
    add_box("Bridge", (0, 2, 5.2), (10, 5, 1.2), m["sandstone"])
    export_glb("kaed.glb")


def build_icc():
    reset_scene()
    m = palette()
    # IIUM Cultural Centre — grand ceremonial hall
    add_box("Plaza", (0, 0, 0.9), (50, 42, 1.8), m["sandstone"])
    add_box("HallBody", (0, 2, 8.2), (38, 28, 13.0), m["ivory"])
    add_box("FrontGlass", (0, -12.1, 7.5), (26, 0.8, 9.0), m["glass"])
    # Vaulted hall roof
    add_gable_roof("VaultRoof", (0, 2, 14.7), (42, 31, 6.2), m["teal"])
    add_box("ColonnadeRoof", (0, -15.5, 9.2), (34, 6.0, 1.4), m["limestone"])
    for x in range(-14, 15, 7):
        add_cyl(f"ICCCol_{x}", (x, -17.5, 5.2), 0.75, 7.4, m["ivory"], 12)
    export_glb("icc.glb")


def build_fountain():
    reset_scene()
    m = palette()
    # IIUM Fountain & Iqra' Monument
    add_cyl("OuterRing", (0, 0, 0.7), 12.5, 1.4, m["limestone"], 32)
    add_cyl("WaterPool", (0, 0, 1.15), 11.2, 0.6, m["water"], 32)
    add_cyl("InnerTier", (0, 0, 2.0), 5.4, 1.6, m["ivory"], 24)
    add_cyl("InnerWater", (0, 0, 2.65), 4.6, 0.4, m["water"], 24)
    add_cone("FountainSpire", (0, 0, 5.5), 1.6, 0.35, 5.6, m["teal"], 16)
    add_dome("SpireTop", (0, 0, 8.6), 0.95, m["gold"], 1.0)
    # Flanking Iqra' plinth pillars
    add_box("PillarL", (-8.2, 7.2, 3.6), (2.0, 2.0, 6.4), m["ivory"])
    add_box("PillarR", (8.2, 7.2, 3.6), (2.0, 2.0, 6.4), m["ivory"])
    add_box("ArchTop", (0, 7.2, 7.2), (18.8, 2.4, 1.6), m["teal"])
    export_glb("fountain.glb")


if __name__ == "__main__":
    build_shas_mosque()
    build_library()
    build_kict()
    build_kaed()
    build_icc()
    build_fountain()
    print("All 6 IIUM Gombak Blender landmarks exported successfully!")
