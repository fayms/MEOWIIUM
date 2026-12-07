import math
import os
import bpy

OUT_DIR = "/Users/welcome/Downloads/IIUM cat map/public/models"
os.makedirs(OUT_DIR, exist_ok=True)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, rgba, roughness=0.74, metallic=0.0):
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
        "terracotta": make_mat("Terracotta", (0.74, 0.42, 0.28, 1.0), 0.68),
        "timber": make_mat("Timber", (0.52, 0.33, 0.19, 1.0), 0.72),
        "wicker": make_mat("Wicker", (0.78, 0.64, 0.40, 1.0), 0.85),
        "glass": make_mat("Glass", (0.45, 0.68, 0.78, 1.0), 0.18, 0.15),
        "gold": make_mat("Gold", (0.88, 0.70, 0.25, 1.0), 0.28, 0.85),
        "red": make_mat("CrescentRed", (0.84, 0.16, 0.18, 1.0), 0.42),
        "white": make_mat("CrispWhite", (0.98, 0.98, 0.97, 1.0), 0.55),
    }


def add_box(name, loc, size, mat, rot_z=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    obj.rotation_euler = (0.0, 0.0, rot_z)
    obj.data.materials.append(mat)
    return obj


def add_cyl(name, loc, radius, depth, mat, verts=18):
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


def add_dome(name, loc, radius, mat, scale_z=0.85):
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=20, ring_count=12, radius=radius, location=loc
    )
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (1.0, 1.0, scale_z)
    obj.data.materials.append(mat)
    return obj


def add_gable(name, loc, size, mat, rot_z=0.0):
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
        (-hw * 0.8, 0, h),
        (hw * 0.8, 0, h),
    ]
    faces = [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4), (0, 3, 2, 1)]
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj.location = loc
    obj.rotation_euler = (0.0, 0.0, rot_z)
    obj.data.materials.append(mat)
    return obj


def export_glb(filename):
    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=path, export_format="GLB", export_yup=True, export_apply=True
    )
    print(f"Exported {filename} ({os.path.getsize(path)} bytes)")


def build_iqra_monument():
    reset_scene()
    m = palette()
    add_cyl("PlazaBase", (0, 0, 0.5), 11.5, 1.0, m["sandstone"], 24)
    add_cyl("InnerStep", (0, 0, 1.2), 7.8, 0.6, m["ivory"], 24)
    # Iconic curved terracotta-brown Iqra' arch gateway
    add_box("PillarL", (-5.4, 0, 6.2), (1.8, 2.2, 9.6), m["terracotta"])
    add_box("PillarR", (5.4, 0, 6.2), (1.8, 2.2, 9.6), m["terracotta"])
    add_box("ArchBeam", (0, 0, 11.2), (13.6, 2.6, 1.8), m["terracotta"])
    add_gable("ArchCrest", (0, 0, 12.1), (11.2, 2.8, 2.4), m["teal"])
    add_box("IqraPlaque", (0, 0, 4.2), (4.6, 1.2, 5.2), m["ivory"])
    add_box("GoldInlay", (0, 0, 4.4), (3.2, 1.35, 3.4), m["gold"])
    export_glb("iqra-monument.glb")


def build_main_gate():
    reset_scene()
    m = palette()
    # Twin cream pillars + grand IIUM teal pitched entrance canopy + guardhouse
    add_box("PillarL", (-11.0, 0, 4.5), (3.2, 3.6, 9.0), m["ivory"])
    add_box("PillarR", (11.0, 0, 4.5), (3.2, 3.6, 9.0), m["ivory"])
    add_box("CenterPier", (0, 0, 3.2), (2.4, 4.2, 6.4), m["limestone"])
    add_box("GuardHouse", (0, 0, 2.4), (3.8, 6.2, 3.6), m["ivory"])
    add_box("GuardGlass", (0, 0, 2.8), (4.0, 4.2, 1.5), m["glass"])
    add_box("GateBeam", (0, 0, 8.6), (26.5, 4.8, 1.8), m["ivory"])
    add_gable("GateRoof", (0, 0, 9.5), (28.5, 6.8, 4.2), m["teal"])
    add_dome("GateFinial", (0, 0, 14.1), 0.7, m["gold"], 1.0)
    export_glb("main-gate.glb")


def build_tempua_nest():
    reset_scene()
    m = palette()
    # Timber Malay Rector's pavilion + iconic woven Tempua Bird Nest dome
    add_box("BaseDeck", (-7, 0, 0.8), (18, 13, 1.6), m["sandstone"])
    add_box("TimberHall", (-7, 0, 4.2), (14, 10, 5.4), m["timber"])
    add_gable("MalayRoof", (-7, 0, 6.9), (16.5, 12.2, 4.4), m["terracotta"])
    # Woven Tempua Bird Nest enclosure beside it
    add_cyl("NestBase", (10, 0, 0.8), 6.2, 1.4, m["limestone"], 20)
    add_dome("NestDome", (10, 0, 4.2), 5.6, m["wicker"], scale_z=1.35)
    add_cone("NestTop", (10, 0, 11.4), 2.4, 0.25, 3.2, m["wicker"], 16)
    export_glb("tempua-nest.glb")


def build_sejahtera_clinic():
    reset_scene()
    m = palette()
    add_box("Base", (0, 0, 0.7), (32, 22, 1.4), m["sandstone"])
    add_box("ClinicBody", (0, 0, 4.8), (28, 18, 7.0), m["white"])
    add_box("GlassBand", (0, 0, 4.8), (28.4, 14, 2.2), m["glass"])
    add_gable("ClinicRoof", (0, 0, 8.3), (30, 20, 3.2), m["teal"])
    # Unmistakable Red Crescent roof sign
    add_cyl("SignDisc", (0, 0, 11.7), 3.4, 0.4, m["white"], 24)
    add_cyl("RedOuter", (0, 0, 12.0), 2.4, 0.42, m["red"], 24)
    add_cyl("RedCut", (0.95, 0, 12.05), 1.95, 0.46, m["white"], 24)
    export_glb("sejahtera-clinic.glb")


def build_courtyard_kulliyyah(filename, w=48, d=38, h=11.0):
    reset_scene()
    m = palette()
    add_box("Base", (0, 0, 0.8), (w + 4, d + 4, 1.6), m["sandstone"])
    # 4 connected ivory courtyard wings with IIUM teal pitched roofs
    add_box("NorthWing", (0, d * 0.34, h / 2 + 1), (w, d * 0.28, h), m["ivory"])
    add_box("SouthWing", (0, -d * 0.34, h / 2 + 1), (w, d * 0.28, h), m["ivory"])
    add_box("WestWing", (-w * 0.36, 0, h / 2 + 1), (w * 0.26, d * 0.7, h * 0.92), m["limestone"])
    add_box("EastWing", (w * 0.36, 0, h / 2 + 1), (w * 0.26, d * 0.7, h * 0.92), m["limestone"])
    add_gable("NorthRoof", (0, d * 0.34, h + 1), (w + 2, d * 0.32, 3.6), m["teal"])
    add_gable("SouthRoof", (0, -d * 0.34, h + 1), (w + 2, d * 0.32, 3.6), m["teal"])
    add_gable("WestRoof", (-w * 0.36, 0, h * 0.92 + 1), (d * 0.72, w * 0.3, 3.2), m["teal_dark"], rot_z=math.pi / 2)
    add_gable("EastRoof", (w * 0.36, 0, h * 0.92 + 1), (d * 0.72, w * 0.3, 3.2), m["teal_dark"], rot_z=math.pi / 2)
    # Central courtyard dome accent
    add_dome("CourtDome", (0, 0, 2.2), 3.6, m["teal"], 0.75)
    export_glb(filename)


def build_kict_crescent():
    reset_scene()
    m = palette()
    # Curved crescent KICT perched on stepped hillside terrace (matching Genially map!)
    add_cyl("Terrace1", (0, 0, 0.8), 32, 1.6, m["sandstone"], 28)
    add_cyl("Terrace2", (0, 2, 2.0), 27, 1.2, m["limestone"], 28)
    # 5 angled segments forming the signature curved crescent
    for i, ang_deg in enumerate((-62, -31, 0, 31, 62)):
        rad = math.radians(ang_deg)
        r = 18.5
        x, y = math.sin(rad) * r, math.cos(rad) * r - 4
        add_box(f"CrescentSeg_{i}", (x, y, 7.6), (13.5, 11.5, 10.6), m["ivory"], rot_z=-rad)
        add_gable(f"CrescentRoof_{i}", (x, y, 12.9), (14.5, 12.8, 3.6), m["teal"], rot_z=-rad)
    # Iconic KICT Wakaf pavilion in front courtyard
    add_box("WakafBase", (0, -10, 2.8), (7.2, 7.2, 0.8), m["terracotta"])
    add_cone("WakafRoof", (0, -10, 6.8), 5.4, 0.3, 2.8, m["teal"], 4)
    export_glb("kict.glb")


if __name__ == "__main__":
    build_iqra_monument()
    build_main_gate()
    build_tempua_nest()
    build_sejahtera_clinic()
    build_courtyard_kulliyyah("kenms.glb", 52, 40, 11.5)
    build_courtyard_kulliyyah("aikol.glb", 46, 36, 10.8)
    build_courtyard_kulliyyah("kirkhs.glb", 50, 38, 11.5)
    build_kict_crescent()
    print("Batch 2 (8 IIUM landmarks) exported successfully!")
