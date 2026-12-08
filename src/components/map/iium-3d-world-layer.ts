import maplibregl from "maplibre-gl";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { IIUM_CENTER } from "@/lib/seed-data";
import {
  OSM_LAKES,
  OSM_ONE_WAY_ROADS,
  OSM_RIVERS,
  OSM_TREE_POINTS,
} from "@/lib/iium-osm-geometries";
import {
  PALETTE,
  hexToNumber,
  type AtmosphereMode,
  type ZoomTier,
} from "./iium-map-palette";

export type LivingQualityMode = "full" | "lite";

interface LandmarkSpec {
  id: string;
  url: string;
  lng: number;
  lat: number;
  rotY: number;
  scale: number;
  majorAtFar?: boolean;
  /** Approximate half-extents in meters (lng/lat) for excluding overlapping OSM footprints */
  osmExcludeHalfM?: [number, number];
}

// Standalone 3D landmarks aligned to exact OSM positions.
const IIUM_LANDMARKS: LandmarkSpec[] = [
  {
    id: "shas-mosque",
    url: "/models/shas-mosque.glb",
    lng: 101.734875,
    lat: 3.251385,
    rotY: -0.32,
    scale: 1.0,
    majorAtFar: true,
    osmExcludeHalfM: [38, 38],
  },
  {
    id: "rectory-stairs",
    url: "/models/rectory-stairs.glb",
    lng: 101.73452,
    lat: 3.25042,
    rotY: -0.32,
    scale: 0.92,
    majorAtFar: true,
    osmExcludeHalfM: [28, 22],
  },
  {
    id: "fountain",
    url: "/models/fountain.glb",
    lng: 101.734207,
    lat: 3.249517,
    rotY: -0.18,
    scale: 0.88,
  },
  {
    id: "iqra-monument",
    url: "/models/iqra-monument.glb",
    lng: 101.735863,
    lat: 3.250213,
    rotY: -0.25,
    scale: 0.95,
  },
  {
    id: "saidina-hamzah-stadium",
    url: "/models/saidina-hamzah-stadium.glb",
    lng: 101.740026,
    lat: 3.25086,
    rotY: 1.2,
    scale: 0.96,
    majorAtFar: true,
    osmExcludeHalfM: [52, 46],
  },
  {
    id: "sport-complex-pool",
    url: "/models/sport-complex-pool.glb",
    lng: 101.74045,
    lat: 3.25026,
    rotY: -0.4,
    scale: 0.95,
    osmExcludeHalfM: [26, 22],
  },
  {
    id: "rugby-field",
    url: "/models/rugby-field.glb",
    lng: 101.743175,
    lat: 3.253796,
    rotY: 1.35,
    scale: 1.0,
  },
  {
    id: "main-gate",
    url: "/models/main-gate.glb",
    lng: 101.733563,
    lat: 3.248825,
    rotY: -1.01,
    scale: 0.9,
    majorAtFar: true,
    osmExcludeHalfM: [20, 16],
  },
  {
    id: "iium-educare",
    url: "/models/iium-educare.glb",
    lng: 101.74115,
    lat: 3.25335,
    rotY: -0.25,
    scale: 0.95,
    osmExcludeHalfM: [24, 20],
  },
  {
    id: "tempua-nest",
    url: "/models/tempua-nest.glb",
    lng: 101.73025,
    lat: 3.2506,
    rotY: 0.2,
    scale: 0.9,
    osmExcludeHalfM: [16, 16],
  },
  {
    id: "kaed",
    url: "/models/kaed.glb",
    lng: 101.73114,
    lat: 3.25178,
    rotY: -0.29,
    scale: 1.0,
    osmExcludeHalfM: [52, 44],
  },
];

// GeoJSON MultiPolygon of standalone GLB footprints so MapLibre can exclude overlapping OSM extrusions
export function getLandmarkExclusionMultiPolygon(): GeoJSON.Feature<GeoJSON.MultiPolygon> {
  const polygons: GeoJSON.Position[][][] = [];
  for (const lm of IIUM_LANDMARKS) {
    if (!lm.osmExcludeHalfM) continue;
    const [hx, hy] = lm.osmExcludeHalfM;
    const dLng = hx / 110940;
    const dLat = hy / 111120;
    const ring: GeoJSON.Position[] = [
      [lm.lng - dLng, lm.lat - dLat],
      [lm.lng + dLng, lm.lat - dLat],
      [lm.lng + dLng, lm.lat + dLat],
      [lm.lng - dLng, lm.lat + dLat],
      [lm.lng - dLng, lm.lat - dLat],
    ];
    polygons.push([ring]);
  }
  return {
    type: "Feature",
    properties: {},
    geometry: {
      type: "MultiPolygon",
      coordinates: polygons,
    },
  };
}

// 17 Mahallah residential quad clusters (instanced from one merged mahallah-quad.glb)
const MAHALLAH_QUADS: Array<{
  name: string;
  lng: number;
  lat: number;
  rotY: number;
  scale: number;
}> = [
  // North & Lake Maryam Female Mahallah belt
  { name: "Maryam", lng: 101.73815, lat: 3.25545, rotY: -0.25, scale: 0.9 },
  { name: "Salahuddin", lng: 101.73885, lat: 3.25465, rotY: -0.35, scale: 0.92 },
  { name: "Nusaibah", lng: 101.73765, lat: 3.25355, rotY: -0.22, scale: 0.9 },
  { name: "Sumayyah", lng: 101.73665, lat: 3.25435, rotY: -0.18, scale: 0.88 },
  { name: "Hafsa", lng: 101.73575, lat: 3.25485, rotY: -0.15, scale: 0.88 },
  {
    name: "Halimatus Saadiyah",
    lng: 101.73475,
    lat: 3.25545,
    rotY: -0.12,
    scale: 0.88,
  },
  { name: "Aminah", lng: 101.73225, lat: 3.25615, rotY: 0.15, scale: 0.92 },
  { name: "Asiah", lng: 101.73355, lat: 3.25625, rotY: 0.08, scale: 0.86 },
  { name: "Asma", lng: 101.73465, lat: 3.25655, rotY: 0.0, scale: 0.86 },
  { name: "Ruqayyah", lng: 101.73585, lat: 3.25635, rotY: -0.1, scale: 0.86 },
  { name: "Safiyyah", lng: 101.73265, lat: 3.24815, rotY: 0.35, scale: 0.88 },
  // South & East Male Mahallah belt
  { name: "Ali", lng: 101.73806, lat: 3.24744, rotY: -0.28, scale: 0.92 },
  { name: "Faruq", lng: 101.74055, lat: 3.24815, rotY: -0.32, scale: 0.9 },
  { name: "Uthman", lng: 101.74025, lat: 3.24915, rotY: -0.32, scale: 0.88 },
  { name: "Siddiq", lng: 101.73675, lat: 3.24735, rotY: -0.22, scale: 0.88 },
  { name: "Bilal", lng: 101.73555, lat: 3.24755, rotY: -0.2, scale: 0.86 },
  { name: "Zubair", lng: 101.73985, lat: 3.25355, rotY: -0.35, scale: 0.86 },
];

// Pedestrian walkway paths aligned with real IIUM courtyards & covered corridors
const WALKWAY_PATHS: Array<Array<[number, number]>> = [
  // SHAS Mosque <-> Dar al-Hikmah Library <-> AIKOL
  [
    [101.7346, 3.25115],
    [101.7355, 3.25118],
    [101.73635, 3.25112],
    [101.7374, 3.25118],
  ],
  // ICC <-> KAED <-> KICT walkway
  [
    [101.7324, 3.2512],
    [101.7313, 3.25165],
    [101.73035, 3.2528],
    [101.72965, 3.25375],
  ],
  // SHAS Courtyard <-> IIUM Fountain
  [
    [101.73485, 3.25095],
    [101.73455, 3.25025],
    [101.73428, 3.24965],
  ],
];

interface MovingVehicle {
  mesh: THREE.Object3D;
  kind: "bus" | "car";
  curve: THREE.CatmullRomCurve3;
  lngLatPoints: Array<[number, number]>;
  isClosedLoop: boolean;
  lengthMeters: number;
  progress: number;
  speedMetersPerSec: number;
}

interface MovingWalker {
  mesh: THREE.Object3D;
  curve: THREE.CatmullRomCurve3;
  lngLatPoints: Array<[number, number]>;
  lengthMeters: number;
  progress: number;
  speedMetersPerSec: number;
  bobPhase: number;
}

type TreeArchetype = "canopy" | "park" | "palm";

interface TreeInstanceRecord {
  lng: number;
  lat: number;
  rotY: number;
  scaleX: number;
  scaleY: number;
  shadowRadius: number;
  kind: TreeArchetype;
  batchIndex: number;
  shadowIndex: number;
}

interface ContactShadowRecord {
  mesh?: THREE.Mesh;
  instMesh?: THREE.InstancedMesh;
  instanceIndex?: number;
  lng: number;
  lat: number;
  rotY: number;
  width: number;
  depth: number;
}

export interface Iium3DWorldController {
  layer: maplibregl.CustomLayerInterface;
  setAtmosphere: (mode: AtmosphereMode) => void;
  setQuality: (mode: LivingQualityMode) => void;
  setZoomTier: (tier: ZoomTier) => void;
  setVisible: (visible: boolean) => void;
  syncTerrain: () => void;
}

const WALL_MATERIAL_NAMES = new Set([
  "Sandstone",
  "Sand",
  "Limestone",
  "Lime",
  "Ivory",
  "White",
  "TrimWhite",
  "StepWhite",
  "CrispWhite",
  "ArchDark",
]);

const ROOF_MATERIAL_NAMES = new Set([
  "IIUMTeal",
  "IIUMTealDark",
  "Teal",
  "TealD",
  "KAEDBrownRoof",
  "Terracotta",
  "Terra",
]);

const GLASS_MATERIAL_NAMES = new Set(["Glass", "StudioGlass"]);
const METAL_MATERIAL_NAMES = new Set(["Gold", "Steel"]);
const WATER_MATERIAL_NAMES = new Set(["FountainWater", "PoolWater"]);

const FOG_FRAGMENT_INJECT = `
  #include <colorspace_fragment>
  float iiumFogDist = distance(vFogWorldPos, uFocus);
  float iiumFogFactor = smoothstep(${PALETTE.fog.startMeters.toFixed(1)}, ${PALETTE.fog.endMeters.toFixed(1)}, iiumFogDist) * ${PALETTE.fog.maxFactor.toFixed(2)};
  gl_FragColor.rgb = mix(gl_FragColor.rgb, uFogColor, iiumFogFactor);
`;

export function createIium3DWorldLayer(
  initialAtmosphere: AtmosphereMode = "day",
  initialQuality: LivingQualityMode = "full",
  initialZoomTier: ZoomTier = "near"
): Iium3DWorldController {
  const origin = maplibregl.MercatorCoordinate.fromLngLat(IIUM_CENTER, 0);
  const meterScale = origin.meterInMercatorCoordinateUnits();

  let atmosphere: AtmosphereMode = initialAtmosphere;
  let quality: LivingQualityMode = initialQuality;
  let zoomTier: ZoomTier = initialZoomTier;
  let visible = true;
  let mapInstance: maplibregl.Map | null = null;
  let repaintTimer: ReturnType<typeof setTimeout> | null = null;

  const getTerrainElev = (lng: number, lat: number): number => {
    if (!mapInstance) return 0;
    try {
      const e = mapInstance.queryTerrainElevation([lng, lat]);
      return typeof e === "number" && Number.isFinite(e) ? e : 0;
    } catch {
      return 0;
    }
  };

  const toLocal = (lng: number, lat: number, yOffset = 0): THREE.Vector3 => {
    const mc = maplibregl.MercatorCoordinate.fromLngLat([lng, lat], 0);
    return new THREE.Vector3(
      (mc.x - origin.x) / meterScale,
      getTerrainElev(lng, lat) + yOffset,
      (mc.y - origin.y) / meterScale
    );
  };

  const toLocalXZ = (lng: number, lat: number, out: THREE.Vector2): THREE.Vector2 => {
    const mc = maplibregl.MercatorCoordinate.fromLngLat([lng, lat], 0);
    return out.set((mc.x - origin.x) / meterScale, (mc.y - origin.y) / meterScale);
  };

  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  let renderer: THREE.WebGLRenderer | null = null;

  // Four lights all controlled per atmosphere preset
  const hemiLight = new THREE.HemisphereLight(0xeef6ff, 0xcfcab2, 1.35);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff4e0, 1.7);
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight(0xb4d0f5, 0.35);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xffd9a8, 0);
  rimLight.visible = false;
  scene.add(rimLight);

  // Scene hierarchy partitioned for 3-tier LOD and Lite mode
  const majorLandmarksGroup = new THREE.Group();
  const minorLandmarksGroup = new THREE.Group();
  const landmarkShadowsGroup = new THREE.Group();
  const mahallahGroup = new THREE.Group();
  const waterGroup = new THREE.Group();
  const busesGroup = new THREE.Group();
  const carsGroup = new THREE.Group();
  const walkersGroup = new THREE.Group();
  const treesGroup = new THREE.Group();
  const treeTrunksGroup = new THREE.Group();
  const nearCanopyGroup = new THREE.Group();
  const midCanopyGroup = new THREE.Group();

  treesGroup.add(treeTrunksGroup, nearCanopyGroup, midCanopyGroup);
  scene.add(
    majorLandmarksGroup,
    minorLandmarksGroup,
    landmarkShadowsGroup,
    mahallahGroup,
    waterGroup,
    busesGroup,
    carsGroup,
    walkersGroup,
    treesGroup
  );

  // Shared uniforms
  const initialPreset = PALETTE.atmospheres[initialAtmosphere];
  const worldUniforms = {
    uLift: { value: initialPreset.uLift },
    uFocus: { value: new THREE.Vector2(0, 0) },
    uFogColor: {
      value: new THREE.Color().setHex(
        hexToNumber(initialPreset.fog),
        THREE.LinearSRGBColorSpace
      ),
    },
    uShadowAlpha: { value: initialPreset.shadowAlpha },
    uShadowColor: { value: new THREE.Color(PALETTE.contactShadow) },
  };

  const treeUniforms = {
    uTime: { value: 0 },
    uSwayScale: { value: initialQuality === "full" && initialZoomTier === "near" ? 1.0 : 0.0 },
  };

  const waterUniforms = {
    uTime: { value: 0 },
    uBaseColor: { value: new THREE.Color(initialPreset.water) },
    uCrestColor: { value: new THREE.Color(initialPreset.waterCrest) },
    uGlintStrength: { value: initialZoomTier === "near" ? 1.0 : 0.0 },
    uLift: worldUniforms.uLift,
    uFocus: worldUniforms.uFocus,
    uFogColor: worldUniforms.uFogColor,
  };

  const windowMaterials: THREE.MeshStandardMaterial[] = [];
  const terrainBoundItems: Array<{
    obj: THREE.Object3D;
    lng: number;
    lat: number;
    yOffset: number;
  }> = [];
  const contactShadows: ContactShadowRecord[] = [];
  const mahallahInstancedMeshes: THREE.InstancedMesh[] = [];
  let mahallahShadowInstMesh: THREE.InstancedMesh | null = null;

  const vehicles: MovingVehicle[] = [];
  const walkers: MovingWalker[] = [];
  const treeRecords: TreeInstanceRecord[] = [];
  const treeBatches: Record<
    TreeArchetype,
    {
      trunk: THREE.InstancedMesh | null;
      canopyNear: THREE.InstancedMesh | null;
      canopyMid: THREE.InstancedMesh | null;
    }
  > = {
    canopy: { trunk: null, canopyNear: null, canopyMid: null },
    park: { trunk: null, canopyNear: null, canopyMid: null },
    palm: { trunk: null, canopyNear: null, canopyMid: null },
  };
  let treeShadowMesh: THREE.InstancedMesh | null = null;

  const riverMeshes: Array<{
    mesh: THREE.Mesh;
    sampleLngLats: Array<[number, number]>;
  }> = [];
  const lakeMeshes: Array<{ mesh: THREE.Mesh; lng: number; lat: number }> = [];

  const _dummy = new THREE.Object3D();
  const _mTrans = new THREE.Matrix4();
  const _mAlign = new THREE.Matrix4();
  const _mUnalign = new THREE.Matrix4();
  const _mStretch = new THREE.Matrix4();
  const _mRotY = new THREE.Matrix4();
  const _mScale = new THREE.Matrix4();
  const _mShadow = new THREE.Matrix4();

  const registerTerrainObject = (
    obj: THREE.Object3D,
    lng: number,
    lat: number,
    yOffset = 0
  ) => {
    obj.position.y = getTerrainElev(lng, lat) + yOffset;
    terrainBoundItems.push({ obj, lng, lat, yOffset });
  };

  // Compute rotated, sun-offset, sunset-stretched matrix for a contact shadow
  const computeShadowMatrix = (
    rec: ContactShadowRecord,
    out: THREE.Matrix4
  ) => {
    const preset = PALETTE.atmospheres[atmosphere];
    const [sx, , sz] = preset.sunPosition;
    const len = Math.hypot(sx, sz) || 1;
    // Away from sun in XZ
    const offDirX = -sx / len;
    const offDirZ = -sz / len;
    const stretch = preset.shadowStretch;
    const offsetDist = 1.5 * (stretch > 1 ? 1.35 : 1.0);
    const offAngle = Math.atan2(offDirX, offDirZ);

    const pos = toLocal(rec.lng, rec.lat, 0.16);
    _mTrans.makeTranslation(
      pos.x + offDirX * offsetDist,
      pos.y,
      pos.z + offDirZ * offsetDist
    );
    _mRotY.makeRotationY(rec.rotY);
    _mScale.makeScale(rec.width, 1, rec.depth);

    if (stretch !== 1.0) {
      _mAlign.makeRotationY(offAngle);
      _mStretch.makeScale(1, 1, stretch);
      _mUnalign.makeRotationY(-offAngle);
      out
        .copy(_mTrans)
        .multiply(_mAlign)
        .multiply(_mStretch)
        .multiply(_mUnalign)
        .multiply(_mRotY)
        .multiply(_mScale);
    } else {
      out.copy(_mTrans).multiply(_mRotY).multiply(_mScale);
    }
  };

  const updateAllContactShadows = () => {
    let touchedInst = false;
    for (const rec of contactShadows) {
      computeShadowMatrix(rec, _mShadow);
      if (rec.instMesh && rec.instanceIndex !== undefined) {
        rec.instMesh.setMatrixAt(rec.instanceIndex, _mShadow);
        touchedInst = true;
      } else if (rec.mesh) {
        rec.mesh.matrixAutoUpdate = false;
        rec.mesh.matrix.copy(_mShadow);
        rec.mesh.matrixWorldNeedsUpdate = true;
      }
    }
    if (touchedInst && mahallahShadowInstMesh) {
      mahallahShadowInstMesh.instanceMatrix.needsUpdate = true;
    }
  };

  const updateMahallahInstanceMatrices = () => {
    if (mahallahInstancedMeshes.length === 0) return;
    MAHALLAH_QUADS.forEach((mq, idx) => {
      const pos = toLocal(mq.lng, mq.lat, 0.2);
      _dummy.position.set(pos.x, pos.y, pos.z);
      _dummy.rotation.set(0, mq.rotY, 0);
      _dummy.scale.setScalar(mq.scale);
      _dummy.updateMatrix();
      for (const inst of mahallahInstancedMeshes) {
        inst.setMatrixAt(idx, _dummy.matrix);
      }
    });
    for (const inst of mahallahInstancedMeshes) {
      inst.instanceMatrix.needsUpdate = true;
    }
  };

  const applyLodAndQuality = () => {
    const isFull = quality === "full";
    const isNear = zoomTier === "near";
    const isMid = zoomTier === "mid";
    const isFar = zoomTier === "far";

    // Landmarks & Mahallahs
    majorLandmarksGroup.visible = true;
    minorLandmarksGroup.visible = !isFar;
    landmarkShadowsGroup.visible = !isFar;
    mahallahGroup.visible = !isFar;

    // Trees
    treesGroup.visible = !isFar;
    nearCanopyGroup.visible = isNear;
    midCanopyGroup.visible = isMid;
    treeTrunksGroup.visible = !isFar;
    if (treeShadowMesh) treeShadowMesh.visible = !isFar;
    treeUniforms.uSwayScale.value = isFull && isNear ? 1.0 : 0.0;

    // Water: visible in Lite (still), hidden in Far (MapLibre fill only)
    waterGroup.visible = !isFar;
    waterUniforms.uGlintStrength.value = isNear ? 1.0 : 0.0;

    // Traffic & Walkers
    busesGroup.visible = isFull && !isFar;
    carsGroup.visible = isFull && isNear;
    walkersGroup.visible = isFull && isNear;
  };

  const rebuildTerrainBoundGeometries = () => {
    for (const item of terrainBoundItems) {
      item.obj.position.y = getTerrainElev(item.lng, item.lat) + item.yOffset;
    }
    updateMahallahInstanceMatrices();
    updateAllContactShadows();

    // Re-sample dynamic road & walkway curves on the live terrain
    for (const v of vehicles) {
      const pts = v.lngLatPoints.map(([lng, lat]) => toLocal(lng, lat, 0.35));
      v.curve = new THREE.CatmullRomCurve3(pts, v.isClosedLoop, "centripetal");
    }
    for (const w of walkers) {
      const pts = w.lngLatPoints.map(([lng, lat]) => toLocal(lng, lat, 0.3));
      w.curve = new THREE.CatmullRomCurve3(pts);
    }

    // Snap river & lake meshes to live terrain elevation
    for (const rMesh of riverMeshes) {
      const posAttr = rMesh.mesh.geometry.getAttribute(
        "position"
      ) as THREE.BufferAttribute;
      for (let i = 0; i < rMesh.sampleLngLats.length; i++) {
        const [lng, lat] = rMesh.sampleLngLats[i];
        const y = getTerrainElev(lng, lat) + 1.05;
        posAttr.setY(i * 2, y);
        posAttr.setY(i * 2 + 1, y);
      }
      posAttr.needsUpdate = true;
    }
    for (const lMesh of lakeMeshes) {
      lMesh.mesh.position.y = getTerrainElev(lMesh.lng, lMesh.lat) + 1.05;
    }

    // Snap all instanced trees & contact shadows to live terrain
    if (treeRecords.length > 0) {
      for (const rec of treeRecords) {
        const pos = toLocal(rec.lng, rec.lat, 0);
        _dummy.position.set(pos.x, pos.y, pos.z);
        _dummy.rotation.set(0, rec.rotY, 0);
        _dummy.scale.set(rec.scaleX, rec.scaleY, rec.scaleX);
        _dummy.updateMatrix();
        const batch = treeBatches[rec.kind];
        batch.trunk?.setMatrixAt(rec.batchIndex, _dummy.matrix);
        batch.canopyNear?.setMatrixAt(rec.batchIndex, _dummy.matrix);
        batch.canopyMid?.setMatrixAt(rec.batchIndex, _dummy.matrix);

        if (treeShadowMesh) {
          _dummy.position.set(pos.x, pos.y + 0.14, pos.z);
          _dummy.rotation.set(0, 0, 0);
          _dummy.scale.set(rec.shadowRadius, 1, rec.shadowRadius);
          _dummy.updateMatrix();
          treeShadowMesh.setMatrixAt(rec.shadowIndex, _dummy.matrix);
        }
      }
      for (const k of ["canopy", "park", "palm"] as TreeArchetype[]) {
        if (treeBatches[k].trunk)
          treeBatches[k].trunk!.instanceMatrix.needsUpdate = true;
        if (treeBatches[k].canopyNear)
          treeBatches[k].canopyNear!.instanceMatrix.needsUpdate = true;
        if (treeBatches[k].canopyMid)
          treeBatches[k].canopyMid!.instanceMatrix.needsUpdate = true;
      }
      if (treeShadowMesh) treeShadowMesh.instanceMatrix.needsUpdate = true;
    }
    mapInstance?.triggerRepaint();
  };

  const applyLighting = (mode: AtmosphereMode) => {
    atmosphere = mode;
    const p = PALETTE.atmospheres[mode];

    // Sun light
    sunLight.color.set(p.sunColor);
    sunLight.intensity = p.sunIntensity;
    sunLight.position.set(p.sunPosition[0], p.sunPosition[1], p.sunPosition[2]);

    // Hemisphere light
    hemiLight.color.set(p.hemiSky);
    hemiLight.groundColor.set(p.hemiGround);
    hemiLight.intensity = p.hemiIntensity;

    // Cool fill opposite sun, y = 160
    fillLight.color.set(p.fillColor);
    fillLight.intensity = p.fillIntensity;
    fillLight.position.set(-p.sunPosition[0], 160, -p.sunPosition[2]);

    // Rim light
    if (p.rimColor && p.rimIntensity > 0) {
      rimLight.visible = true;
      rimLight.color.set(p.rimColor);
      rimLight.intensity = p.rimIntensity;
      rimLight.position.set(-p.sunPosition[0] * 0.5, 95, 220);
    } else {
      rimLight.visible = false;
      rimLight.intensity = 0;
    }

    // Shared uniforms (uLift, fog color in raw sRGB, shadow alpha, water)
    worldUniforms.uLift.value = p.uLift;
    worldUniforms.uFogColor.value.setHex(
      hexToNumber(p.fog),
      THREE.LinearSRGBColorSpace
    );
    worldUniforms.uShadowAlpha.value = p.shadowAlpha;
    waterUniforms.uBaseColor.value.set(p.water);
    waterUniforms.uCrestColor.value.set(p.waterCrest);

    // Emissive warm windows at night & sunset
    for (const mat of windowMaterials) {
      mat.emissive.set(PALETTE.windowEmissive);
      mat.emissiveIntensity = p.windowEmissiveIntensity;
    }

    // Recompute shadow offsets & sunset stretch
    updateAllContactShadows();

    mapInstance?.triggerRepaint();
  };

  // Stylized animated river & lake shaders with proper sRGB colorspace + distance fog
  const buildMovingWater = () => {
    const waterMat = new THREE.ShaderMaterial({
      uniforms: waterUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: `
        varying vec2 vUv;
        varying vec2 vFogWorldPos;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vFogWorldPos = wp.xz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uBaseColor;
        uniform vec3 uCrestColor;
        uniform float uGlintStrength;
        uniform float uLift;
        uniform vec2 uFocus;
        uniform vec3 uFogColor;
        varying vec2 vUv;
        varying vec2 vFogWorldPos;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        void main() {
          float centerDist = 1.0 - abs(vUv.y - 0.5) * 2.0;

          vec2 flow1 = vec2(vUv.x * 2.2 - uTime * 0.65, vUv.y * 3.8 + sin(vUv.x * 1.4 - uTime * 0.9) * 0.25);
          vec2 flow2 = vec2(vUv.x * 3.6 - uTime * 0.95, vUv.y * 5.2 - cos(vUv.x * 1.8 - uTime * 0.7) * 0.22);
          float n1 = noise(flow1);
          float n2 = noise(flow2);
          float caustic = smoothstep(0.62, 0.88, (n1 + n2) * 0.5);

          float streak = smoothstep(0.76, 0.96, sin(vUv.x * 9.0 - uTime * 2.6 + n1 * 4.0) * 0.5 + 0.5);

          float bankWave = sin(vUv.x * 6.5 - uTime * 1.8) * 0.045 + (n1 - 0.5) * 0.05;
          float foamEdge = smoothstep(0.32 + bankWave, 0.14 + bankWave, centerDist) * smoothstep(0.0, 0.08, centerDist);

          float glint = smoothstep(0.84, 0.98, noise(vec2(vUv.x * 7.0 - uTime * 1.4, vUv.y * 10.0 + uTime * 0.5))) * uGlintStrength;

          vec3 deepCol = uBaseColor * 0.82;
          vec3 shallowCol = mix(uBaseColor, uCrestColor, 0.36);
          vec3 waterCol = mix(shallowCol, deepCol, smoothstep(0.15, 0.85, centerDist));

          vec3 foamHighlight = mix(uCrestColor, vec3(0.97, 0.99, 1.0), clamp(uLift, 0.0, 1.0));
          float nightScale = mix(0.42, 1.0, clamp(uLift, 0.0, 1.0));
          waterCol = mix(waterCol, uCrestColor, (caustic * 0.38 + streak * 0.20) * nightScale);
          waterCol = mix(waterCol, foamHighlight, (foamEdge * 0.50 + glint * 0.35) * nightScale);

          float alpha = smoothstep(0.0, 0.12, centerDist) * 0.92;
          gl_FragColor = vec4(waterCol, alpha);
          ${FOG_FRAGMENT_INJECT}
        }
      `,
    });

    for (const river of OSM_RIVERS) {
      if (river.points.length < 4) continue;
      const riverVecs = river.points.map(([lng, lat]) => toLocal(lng, lat));
      const riverCurve = new THREE.CatmullRomCurve3(riverVecs);
      const totalLen = Math.max(60, riverCurve.getLength());
      const segments = Math.min(180, Math.max(64, river.points.length * 2));
      const width = river.name === "Sungai Batang Pusu" ? 11.5 : 8.5;
      const positions: number[] = [];
      const uvs: number[] = [];
      const indices: number[] = [];
      const sampleLngLats: Array<[number, number]> = [];

      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const pt = riverCurve.getPoint(t);
        const tan = riverCurve.getTangent(t).normalize();
        const perp = new THREE.Vector3(-tan.z, 0, tan.x).multiplyScalar(
          width / 2
        );

        const left = pt.clone().add(perp);
        const right = pt.clone().sub(perp);

        const rawIdx = Math.min(
          river.points.length - 1,
          Math.round(t * (river.points.length - 1))
        );
        const [sLng, sLat] = river.points[rawIdx];
        sampleLngLats.push([sLng, sLat]);
        const yElev = getTerrainElev(sLng, sLat) + 1.05;

        positions.push(left.x, yElev, left.z);
        positions.push(right.x, yElev, right.z);
        const uMeter = (t * totalLen) / 24.0;
        uvs.push(uMeter, 0, uMeter, 1);

        if (i < segments) {
          const idx = i * 2;
          indices.push(idx, idx + 1, idx + 2);
          indices.push(idx + 1, idx + 3, idx + 2);
        }
      }

      const riverGeo = new THREE.BufferGeometry();
      riverGeo.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(positions, 3)
      );
      riverGeo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      riverGeo.setIndex(indices);
      const rMesh = new THREE.Mesh(riverGeo, waterMat);
      waterGroup.add(rMesh);
      riverMeshes.push({ mesh: rMesh, sampleLngLats });
    }

    const lakeMat = new THREE.ShaderMaterial({
      uniforms: waterUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: `
        varying vec2 vFogWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vFogWorldPos = wp.xz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uBaseColor;
        uniform vec3 uCrestColor;
        uniform float uGlintStrength;
        uniform float uLift;
        uniform vec2 uFocus;
        uniform vec3 uFogColor;
        varying vec2 vFogWorldPos;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        void main() {
          vec2 uv = vFogWorldPos / 26.0;
          float n1 = noise(vec2(uv.x * 2.2 - uTime * 0.35, uv.y * 2.2 + uTime * 0.25));
          float n2 = noise(vec2(uv.x * 3.8 + uTime * 0.28, uv.y * 3.4 - uTime * 0.32));
          float caustic = smoothstep(0.60, 0.88, (n1 + n2) * 0.5);
          float ripple = sin(uv.x * 8.0 - uTime * 1.4 + n1 * 3.5) * 0.5 + 0.5;
          float glint = smoothstep(0.84, 0.98, noise(vec2(uv.x * 6.0 - uTime * 0.9, uv.y * 6.0 + uTime * 0.6))) * uGlintStrength;
          vec3 lakeHighlight = mix(uCrestColor, vec3(0.97, 0.99, 1.0), clamp(uLift, 0.0, 1.0));
          float lakeNightScale = mix(0.45, 1.0, clamp(uLift, 0.0, 1.0));
          vec3 col = mix(uBaseColor * 0.88, uCrestColor, (caustic * 0.40 + ripple * 0.14) * lakeNightScale);
          col = mix(col, lakeHighlight, glint * 0.35 * lakeNightScale);
          gl_FragColor = vec4(col, 0.88);
          ${FOG_FRAGMENT_INJECT}
        }
      `,
    });

    for (const lake of OSM_LAKES) {
      if (lake.points.length < 4) continue;
      const shape = new THREE.Shape();
      lake.points.forEach(([lng, lat], idx) => {
        const pt = toLocal(lng, lat);
        if (idx === 0) shape.moveTo(pt.x, -pt.z);
        else shape.lineTo(pt.x, -pt.z);
      });
      const geo = new THREE.ShapeGeometry(shape);
      geo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(geo, lakeMat);
      const cx = lake.points.reduce((a, p) => a + p[0], 0) / lake.points.length;
      const cy = lake.points.reduce((a, p) => a + p[1], 0) / lake.points.length;
      mesh.position.y = getTerrainElev(cx, cy) + 1.05;
      waterGroup.add(mesh);
      lakeMeshes.push({ mesh, lng: cx, lat: cy });
    }
  };

  // Real OSM one-way roads with desaturated cars & teal/gold IIUM shuttle buses
  const buildTraffic = () => {
    const carColors = PALETTE.vehicles.cars.map(hexToNumber);
    const wheelMat = new THREE.MeshStandardMaterial({
      color: PALETTE.vehicles.wheel,
      roughness: 0.9,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: PALETTE.vehicles.glass,
      roughness: 0.25,
    });

    const createCar = (colorHex: number) => {
      const g = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness: 0.55,
      });
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.95, 4.3), bodyMat);
      body.position.y = 0.8;
      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 0.8, 2.2),
        glassMat
      );
      cabin.position.set(0, 1.55, -0.2);
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(1.7, 0.18, 2.0),
        bodyMat
      );
      roof.position.set(0, 2.0, -0.2);
      g.add(body, cabin, roof);
      return g;
    };

    const createIiumBus = () => {
      const g = new THREE.Group();
      const whiteMat = new THREE.MeshStandardMaterial({
        color: PALETTE.vehicles.busWhite,
        roughness: 0.45,
      });
      const tealMat = new THREE.MeshStandardMaterial({
        color: PALETTE.vehicles.busTeal,
        roughness: 0.42,
      });
      const goldMat = new THREE.MeshStandardMaterial({
        color: PALETTE.vehicles.busGold,
        roughness: 0.4,
      });

      const lower = new THREE.Mesh(
        new THREE.BoxGeometry(2.7, 1.25, 10.2),
        tealMat
      );
      lower.position.y = 1.05;
      const upper = new THREE.Mesh(
        new THREE.BoxGeometry(2.65, 1.4, 10.0),
        whiteMat
      );
      upper.position.y = 2.35;
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(2.76, 0.26, 10.1),
        goldMat
      );
      stripe.position.y = 1.7;
      const windows = new THREE.Mesh(
        new THREE.BoxGeometry(2.72, 0.82, 8.8),
        glassMat
      );
      windows.position.y = 2.45;
      const wheels = new THREE.Mesh(
        new THREE.BoxGeometry(2.8, 0.5, 7.8),
        wheelMat
      );
      wheels.position.y = 0.32;
      g.add(lower, upper, stripe, windows, wheels);
      return g;
    };

    OSM_ONE_WAY_ROADS.forEach((road, rIdx) => {
      if (road.points.length < 4) return;
      const pts = road.points.map(([lng, lat]) => toLocal(lng, lat));
      const isClosedLoop = pts[0].distanceTo(pts[pts.length - 1]) < 25;
      const curve = new THREE.CatmullRomCurve3(pts, isClosedLoop, "centripetal");
      const lengthMeters = Math.max(80, curve.getLength());

      const isMainLoop = road.name === "Al-Jamiah Road" && lengthMeters > 1200;
      const busCount = isMainLoop
        ? 3
        : road.name === "Jalan Sungai Pusu"
          ? 1
          : 0;
      const carCount = isMainLoop
        ? 9
        : Math.max(1, Math.min(3, Math.floor(lengthMeters / 220)));

      for (let b = 0; b < busCount; b++) {
        const bus = createIiumBus();
        busesGroup.add(bus);
        vehicles.push({
          mesh: bus,
          kind: "bus",
          curve,
          lngLatPoints: road.points,
          isClosedLoop,
          lengthMeters,
          progress: (b / Math.max(1, busCount) + 0.05) % 1,
          speedMetersPerSec: 5.8 + (b % 2) * 0.6,
        });
      }

      for (let i = 0; i < carCount; i++) {
        const car = createCar(carColors[(i + rIdx * 2) % carColors.length]);
        carsGroup.add(car);
        vehicles.push({
          mesh: car,
          kind: "car",
          curve,
          lngLatPoints: road.points,
          isClosedLoop,
          lengthMeters,
          progress: (i / carCount + 0.14) % 1,
          speedMetersPerSec: 7.5 + ((i + rIdx) % 4) * 0.45,
        });
      }
    });
  };

  // Walking campus students (shown only at Near zoom)
  const buildWalkers = () => {
    const shirtColors = PALETTE.walkers.shirts.map(hexToNumber);
    const headMat = new THREE.MeshStandardMaterial({
      color: PALETTE.walkers.head,
      roughness: 0.75,
    });

    WALKWAY_PATHS.forEach((path, pIdx) => {
      const curve = new THREE.CatmullRomCurve3(
        path.map(([lng, lat]) => toLocal(lng, lat))
      );
      const lengthMeters = Math.max(40, curve.getLength());
      for (let i = 0; i < 6; i++) {
        const g = new THREE.Group();
        const torsoMat = new THREE.MeshStandardMaterial({
          color: shirtColors[(i + pIdx) % shirtColors.length],
          roughness: 0.8,
        });
        const torso = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42, 0.56, 1.75, 8),
          torsoMat
        );
        torso.position.y = 1.05;
        const head = new THREE.Mesh(
          new THREE.SphereGeometry(0.42, 10, 10),
          headMat
        );
        head.position.y = 2.3;
        g.add(torso, head);
        walkersGroup.add(g);

        walkers.push({
          mesh: g,
          curve,
          lngLatPoints: path,
          lengthMeters,
          progress: (i / 6 + pIdx * 0.17) % 1,
          speedMetersPerSec: 1.45 + (i % 3) * 0.25,
          bobPhase: i * 1.4,
        });
      }
    });
  };

  // Soft-volume stylized 3D trees (3-lobe Near + 1-lobe Mid, volume normals, matte roughness 1)
  const buildArchitecturalTrees = () => {
    const makeOrganicLobe = (
      radius: number,
      detail: number,
      sx: number,
      sy: number,
      sz: number,
      ox: number,
      oy: number,
      oz: number,
      jitterSeed: number
    ): THREE.BufferGeometry => {
      const raw = new THREE.IcosahedronGeometry(radius, detail);
      const g = raw.index ? raw.toNonIndexed() : raw;
      const pos = g.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const vz = pos.getZ(i);
        const h =
          Math.sin(vx * 1.9 + jitterSeed) *
          Math.cos(vy * 2.1 + jitterSeed * 0.7) *
          Math.sin(vz * 1.7 - jitterSeed * 0.4);
        const factor = 1 + h * 0.12;
        pos.setXYZ(
          i,
          vx * sx * factor + ox,
          vy * sy * factor + oy,
          vz * sz * factor + oz
        );
      }
      g.computeVertexNormals();
      return g;
    };

    const prepGeo = (geo: THREE.BufferGeometry): THREE.BufferGeometry => {
      const nonIdx = geo.index ? geo.toNonIndexed() : geo;
      if (nonIdx.getAttribute("uv")) nonIdx.deleteAttribute("uv");
      return nonIdx;
    };

    // Soft spherical-volume normals: normalize(vertex - canopyCentre)
    const applyVolumeNormals = (geo: THREE.BufferGeometry): THREE.BufferGeometry => {
      geo.computeBoundingBox();
      const center = new THREE.Vector3();
      geo.boundingBox!.getCenter(center);
      const pos = geo.getAttribute("position") as THREE.BufferAttribute;
      const normals = new Float32Array(pos.count * 3);
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).sub(center).normalize();
        normals[i * 3] = v.x;
        normals[i * 3 + 1] = v.y;
        normals[i * 3 + 2] = v.z;
      }
      geo.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
      return geo;
    };

    // --- Archetype 1: Broad Tropical Rain Tree ("canopy") — 3 larger lobes ---
    const canopyTrunkParts: THREE.BufferGeometry[] = [];
    const mainT = new THREE.CylinderGeometry(0.32, 0.56, 3.6, 6);
    mainT.translate(0, 1.8, 0);
    canopyTrunkParts.push(prepGeo(mainT));
    const br1 = new THREE.CylinderGeometry(0.16, 0.26, 2.2, 5);
    br1.rotateZ(0.46);
    br1.translate(-0.75, 3.7, 0.2);
    canopyTrunkParts.push(prepGeo(br1));
    const br2 = new THREE.CylinderGeometry(0.15, 0.24, 2.0, 5);
    br2.rotateZ(-0.42);
    br2.rotateY(0.9);
    br2.translate(0.7, 3.6, -0.35);
    canopyTrunkParts.push(prepGeo(br2));
    const canopyTrunkGeo = mergeGeometries(canopyTrunkParts, false)!;

    const canopyFoliageNearGeo = applyVolumeNormals(
      mergeGeometries(
        [
          makeOrganicLobe(3.55, 1, 1.24, 0.8, 1.2, 0.0, 5.8, 0.0, 1.1),
          makeOrganicLobe(2.75, 1, 1.14, 0.76, 1.1, -2.05, 5.0, 0.95, 2.3),
          makeOrganicLobe(2.65, 1, 1.12, 0.76, 1.12, 1.95, 5.1, -0.85, 3.7),
        ].map(prepGeo),
        false
      )!
    );
    const canopyFoliageMidGeo = applyVolumeNormals(
      prepGeo(makeOrganicLobe(3.85, 1, 1.28, 0.78, 1.24, 0.0, 5.4, 0.0, 1.1))
    );

    // --- Archetype 2: Sculptural Cluster Tree ("park") — 3 lobes ---
    const parkTrunkGeo = prepGeo(
      new THREE.CylinderGeometry(0.24, 0.42, 3.2, 6).translate(0, 1.6, 0)
    );
    const parkFoliageNearGeo = applyVolumeNormals(
      mergeGeometries(
        [
          makeOrganicLobe(2.55, 1, 1.02, 1.08, 1.0, 0.0, 5.4, 0.0, 7.2),
          makeOrganicLobe(1.95, 1, 1.04, 0.92, 0.98, -1.35, 4.45, 0.6, 8.6),
          makeOrganicLobe(1.85, 1, 0.98, 0.95, 1.04, 1.25, 4.6, -0.55, 9.9),
        ].map(prepGeo),
        false
      )!
    );
    const parkFoliageMidGeo = applyVolumeNormals(
      prepGeo(makeOrganicLobe(2.85, 1, 1.06, 1.02, 1.06, 0.0, 5.1, 0.0, 7.2))
    );

    // --- Archetype 3: IIUM Royal Palm ("palm") ---
    const palmTrunkParts: THREE.BufferGeometry[] = [];
    const pLow = new THREE.CylinderGeometry(0.28, 0.42, 3.8, 7).translate(
      0,
      1.9,
      0
    );
    const pHigh = new THREE.CylinderGeometry(0.18, 0.28, 4.4, 7).translate(
      0.12,
      5.9,
      0
    );
    const pCrownShaft = new THREE.CylinderGeometry(0.22, 0.2, 1.15, 7).translate(
      0.18,
      8.45,
      0
    );
    palmTrunkParts.push(prepGeo(pLow), prepGeo(pHigh), prepGeo(pCrownShaft));
    const palmTrunkGeo = mergeGeometries(palmTrunkParts, false)!;

    const palmFrondParts: THREE.BufferGeometry[] = [];
    const frondCount = 7;
    for (let f = 0; f < frondCount; f++) {
      const ang = (f / frondCount) * Math.PI * 2;
      const inner = new THREE.ConeGeometry(0.68, 2.4, 4);
      inner.scale(0.65, 1.0, 0.22);
      inner.rotateZ(-Math.PI * 0.34);
      inner.translate(1.15, 9.25, 0);
      inner.rotateY(ang);
      palmFrondParts.push(prepGeo(inner));

      const outer = new THREE.ConeGeometry(0.56, 2.3, 4);
      outer.scale(0.62, 1.0, 0.18);
      outer.rotateZ(-Math.PI * 0.62);
      outer.translate(2.85, 8.65, 0);
      outer.rotateY(ang);
      palmFrondParts.push(prepGeo(outer));
    }
    const palmCrownCap = makeOrganicLobe(
      0.68,
      0,
      1.0,
      0.85,
      1.0,
      0.18,
      9.2,
      0,
      11.3
    );
    palmFrondParts.push(prepGeo(palmCrownCap));
    const palmFoliageNearGeo = applyVolumeNormals(
      mergeGeometries(palmFrondParts, false)!
    );
    const palmFoliageMidGeo = applyVolumeNormals(
      prepGeo(makeOrganicLobe(2.35, 1, 1.18, 0.48, 1.18, 0.18, 9.0, 0.0, 11.3))
    );

    const attachFogOnly = (mat: THREE.MeshStandardMaterial) => {
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uFocus = worldUniforms.uFocus;
        shader.uniforms.uFogColor = worldUniforms.uFogColor;
        shader.vertexShader = shader.vertexShader
          .replace(
            "#include <common>",
            `#include <common>
            varying vec2 vFogWorldPos;`
          )
          .replace(
            "#include <worldpos_vertex>",
            `#include <worldpos_vertex>
            vec4 fogWp = vec4(transformed, 1.0);
            #ifdef USE_INSTANCING
              fogWp = instanceMatrix * fogWp;
            #endif
            fogWp = modelMatrix * fogWp;
            vFogWorldPos = fogWp.xz;`
          );
        shader.fragmentShader = shader.fragmentShader
          .replace(
            "#include <common>",
            `#include <common>
            uniform vec2 uFocus;
            uniform vec3 uFogColor;
            varying vec2 vFogWorldPos;`
          )
          .replace("#include <colorspace_fragment>", FOG_FRAGMENT_INJECT);
      };
      return mat;
    };

    const trunkMat = attachFogOnly(
      new THREE.MeshStandardMaterial({
        color: PALETTE.trees.trunk,
        roughness: 0.92,
        metalness: 0.0,
      })
    );
    const palmTrunkMat = attachFogOnly(
      new THREE.MeshStandardMaterial({
        color: PALETTE.trees.palmTrunk,
        roughness: 0.88,
        metalness: 0.0,
      })
    );

    const createArchitecturalFoliageMat = (swayStrength: number) => {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 1.0,
        metalness: 0.0,
      });
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = treeUniforms.uTime;
        shader.uniforms.uSway = { value: swayStrength };
        shader.uniforms.uSwayScale = treeUniforms.uSwayScale;
        shader.uniforms.uLift = worldUniforms.uLift;
        shader.uniforms.uFocus = worldUniforms.uFocus;
        shader.uniforms.uFogColor = worldUniforms.uFogColor;
        shader.vertexShader = shader.vertexShader
          .replace(
            "#include <common>",
            `#include <common>
            uniform float uTime;
            uniform float uSway;
            uniform float uSwayScale;
            varying float vCanopyH;
            varying vec3 vWorldNorm;
            varying vec2 vFogWorldPos;`
          )
          .replace(
            "#include <begin_vertex>",
            `#include <begin_vertex>
            vCanopyH = position.y;
            vec3 instOrigin = vec3(0.0);
            #ifdef USE_INSTANCING
              instOrigin = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
            #endif
            float phase = instOrigin.x * 0.08 + instOrigin.z * 0.07;
            float heightMask = smoothstep(2.2, 8.5, position.y);
            float effSway = uSway * uSwayScale;
            transformed.x += sin(uTime * 1.45 + phase) * effSway * heightMask;
            transformed.z += cos(uTime * 1.15 + phase * 1.3) * (effSway * 0.7) * heightMask;`
          )
          .replace(
            "#include <worldpos_vertex>",
            `#include <worldpos_vertex>
            mat3 nMat = mat3(modelMatrix);
            vec4 fogWp = vec4(transformed, 1.0);
            #ifdef USE_INSTANCING
              nMat = nMat * mat3(instanceMatrix);
              fogWp = instanceMatrix * fogWp;
            #endif
            fogWp = modelMatrix * fogWp;
            vWorldNorm = normalize(nMat * normal);
            vFogWorldPos = fogWp.xz;`
          );
        shader.fragmentShader = shader.fragmentShader
          .replace(
            "#include <common>",
            `#include <common>
            uniform float uLift;
            uniform vec2 uFocus;
            uniform vec3 uFogColor;
            varying float vCanopyH;
            varying vec3 vWorldNorm;
            varying vec2 vFogWorldPos;`
          )
          .replace(
            "#include <colorspace_fragment>",
            `// Height tint mix(0.78, 1.08, h) + uLift-scaled crown highlight
            float h = smoothstep(2.4, 7.6, vCanopyH);
            float heightTint = mix(0.78, 1.08, h);
            float sunCrown = clamp(vWorldNorm.y, 0.0, 1.0) * 0.08 * uLift;
            gl_FragColor.rgb = gl_FragColor.rgb * heightTint + vec3(sunCrown * 0.90, sunCrown * 1.02, sunCrown * 0.78);
            ${FOG_FRAGMENT_INJECT}`
          );
      };
      return mat;
    };

    const canopyFoliageMat = createArchitecturalFoliageMat(0.18);
    const palmFoliageMat = createArchitecturalFoliageMat(0.28);

    // Deterministic RNG for organic clustering
    let seed = 42197;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    type Candidate = {
      lng: number;
      lat: number;
      kind: TreeArchetype;
      scaleX: number;
      scaleY: number;
      rotY: number;
      colorHex: number;
    };

    const broadleafPalette = PALETTE.trees.broadleaf.map(hexToNumber);
    const palmColorHex = hexToNumber(PALETTE.trees.palm);

    const candidates: Candidate[] = [];

    for (const [lng, lat] of OSM_TREE_POINTS) {
      const primaryKind: TreeArchetype = rand() < 0.56 ? "canopy" : "park";
      const baseScale = 0.85 + rand() * 0.62;
      candidates.push({
        lng,
        lat,
        kind: primaryKind,
        scaleX: baseScale * (0.94 + rand() * 0.16),
        scaleY: baseScale * (0.9 + rand() * 0.24),
        rotY: rand() * Math.PI * 2,
        colorHex: broadleafPalette[Math.floor(rand() * broadleafPalette.length)],
      });

      const clusterCount = rand() < 0.72 ? 2 : 1;
      for (let c = 0; c < clusterCount; c++) {
        const ang = rand() * Math.PI * 2;
        const distM = 6.2 + rand() * 7.8;
        const dLat = (Math.sin(ang) * distM) / 111120;
        const dLng = (Math.cos(ang) * distM) / 110940;
        const compKind: TreeArchetype = rand() < 0.5 ? "canopy" : "park";
        const compScale = 0.68 + rand() * 0.54;
        candidates.push({
          lng: lng + dLng,
          lat: lat + dLat,
          kind: compKind,
          scaleX: compScale * (0.92 + rand() * 0.18),
          scaleY: compScale * (0.86 + rand() * 0.28),
          rotY: rand() * Math.PI * 2,
          colorHex:
            broadleafPalette[Math.floor(rand() * broadleafPalette.length)],
        });
      }
    }

    const royalPalmCoords: Array<[number, number]> = [
      [101.73475, 3.25008],
      [101.73495, 3.25002],
      [101.73515, 3.25005],
      [101.73538, 3.25012],
      [101.73562, 3.25018],
      [101.73608, 3.25028],
      [101.73412, 3.25042],
      [101.73422, 3.25062],
      [101.7349, 3.25065],
      [101.73332, 3.24865],
      [101.73348, 3.24852],
      [101.73375, 3.24898],
      [101.73392, 3.24912],
      [101.73322, 3.24892],
      [101.73368, 3.24868],
      [101.73712, 3.25845],
      [101.73715, 3.25892],
      [101.7372, 3.2593],
      [101.73885, 3.25905],
      [101.73895, 3.25945],
      [101.73862, 3.25865],
      [101.73168, 3.25188],
      [101.73188, 3.25172],
      [101.73275, 3.25122],
      [101.73302, 3.25115],
      [101.73645, 3.25152],
      [101.73668, 3.2514],
    ];
    for (const [lng, lat] of royalPalmCoords) {
      const s = 0.88 + rand() * 0.34;
      candidates.push({
        lng,
        lat,
        kind: "palm",
        scaleX: s,
        scaleY: s * (0.95 + rand() * 0.2),
        rotY: rand() * Math.PI * 2,
        colorHex: palmColorHex,
      });
    }

    const byKind: Record<TreeArchetype, Candidate[]> = {
      canopy: [],
      park: [],
      palm: [],
    };
    for (const c of candidates) byKind[c.kind].push(c);

    const geoMap: Record<
      TreeArchetype,
      {
        trunkGeo: THREE.BufferGeometry;
        foliageNearGeo: THREE.BufferGeometry;
        foliageMidGeo: THREE.BufferGeometry;
        tMat: THREE.Material;
        fMat: THREE.Material;
        baseShadowR: number;
      }
    > = {
      canopy: {
        trunkGeo: canopyTrunkGeo,
        foliageNearGeo: canopyFoliageNearGeo,
        foliageMidGeo: canopyFoliageMidGeo,
        tMat: trunkMat,
        fMat: canopyFoliageMat,
        baseShadowR: 7.4,
      },
      park: {
        trunkGeo: parkTrunkGeo,
        foliageNearGeo: parkFoliageNearGeo,
        foliageMidGeo: parkFoliageMidGeo,
        tMat: trunkMat,
        fMat: canopyFoliageMat,
        baseShadowR: 5.4,
      },
      palm: {
        trunkGeo: palmTrunkGeo,
        foliageNearGeo: palmFoliageNearGeo,
        foliageMidGeo: palmFoliageMidGeo,
        tMat: palmTrunkMat,
        fMat: palmFoliageMat,
        baseShadowR: 4.2,
      },
    };

    const shadowUnitGeo = new THREE.PlaneGeometry(1, 1);
    shadowUnitGeo.rotateX(-Math.PI / 2);
    const treeShadowMat = new THREE.ShaderMaterial({
      uniforms: {
        uShadowAlpha: worldUniforms.uShadowAlpha,
        uShadowColor: worldUniforms.uShadowColor,
      },
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec4 mvPos = vec4(position, 1.0);
          #ifdef USE_INSTANCING
            mvPos = instanceMatrix * mvPos;
          #endif
          gl_Position = projectionMatrix * modelViewMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform float uShadowAlpha;
        uniform vec3 uShadowColor;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float d = length(p);
          float a = smoothstep(1.0, 0.14, d) * uShadowAlpha * 0.9;
          gl_FragColor = vec4(uShadowColor, a);
          #include <colorspace_fragment>
        }
      `,
    });
    treeShadowMesh = new THREE.InstancedMesh(
      shadowUnitGeo,
      treeShadowMat,
      candidates.length
    );
    treeShadowMesh.frustumCulled = false;
    treesGroup.add(treeShadowMesh);

    const tmpColor = new THREE.Color();
    let shadowCursor = 0;

    for (const kind of ["canopy", "park", "palm"] as TreeArchetype[]) {
      const list = byKind[kind];
      if (list.length === 0) continue;
      const spec = geoMap[kind];

      const trunkInst = new THREE.InstancedMesh(
        spec.trunkGeo,
        spec.tMat,
        list.length
      );
      const canopyNearInst = new THREE.InstancedMesh(
        spec.foliageNearGeo,
        spec.fMat,
        list.length
      );
      const canopyMidInst = new THREE.InstancedMesh(
        spec.foliageMidGeo,
        spec.fMat,
        list.length
      );
      trunkInst.frustumCulled = false;
      canopyNearInst.frustumCulled = false;
      canopyMidInst.frustumCulled = false;

      list.forEach((item, idx) => {
        const pos = toLocal(item.lng, item.lat, 0);
        _dummy.position.set(pos.x, pos.y, pos.z);
        _dummy.rotation.set(0, item.rotY, 0);
        _dummy.scale.set(item.scaleX, item.scaleY, item.scaleX);
        _dummy.updateMatrix();

        trunkInst.setMatrixAt(idx, _dummy.matrix);
        canopyNearInst.setMatrixAt(idx, _dummy.matrix);
        canopyMidInst.setMatrixAt(idx, _dummy.matrix);
        tmpColor.setHex(item.colorHex);
        canopyNearInst.setColorAt(idx, tmpColor);
        canopyMidInst.setColorAt(idx, tmpColor);

        const sRadius = spec.baseShadowR * item.scaleX;
        _dummy.position.set(pos.x, pos.y + 0.14, pos.z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(sRadius, 1, sRadius);
        _dummy.updateMatrix();
        treeShadowMesh!.setMatrixAt(shadowCursor, _dummy.matrix);

        treeRecords.push({
          lng: item.lng,
          lat: item.lat,
          rotY: item.rotY,
          scaleX: item.scaleX,
          scaleY: item.scaleY,
          shadowRadius: sRadius,
          kind,
          batchIndex: idx,
          shadowIndex: shadowCursor,
        });
        shadowCursor++;
      });

      trunkInst.instanceMatrix.needsUpdate = true;
      canopyNearInst.instanceMatrix.needsUpdate = true;
      canopyMidInst.instanceMatrix.needsUpdate = true;
      if (canopyNearInst.instanceColor)
        canopyNearInst.instanceColor.needsUpdate = true;
      if (canopyMidInst.instanceColor)
        canopyMidInst.instanceColor.needsUpdate = true;

      treeTrunksGroup.add(trunkInst);
      nearCanopyGroup.add(canopyNearInst);
      midCanopyGroup.add(canopyMidInst);
      treeBatches[kind] = {
        trunk: trunkInst,
        canopyNear: canopyNearInst,
        canopyMid: canopyMidInst,
      };
    }
    treeShadowMesh.instanceMatrix.needsUpdate = true;
  };

  // Rounded-rectangle SDF contact shadow shader (supports both single and instanced meshes)
  const contactShadowUnitGeo = new THREE.PlaneGeometry(1, 1);
  contactShadowUnitGeo.rotateX(-Math.PI / 2);

  const contactShadowMat = new THREE.ShaderMaterial({
    uniforms: {
      uShadowAlpha: worldUniforms.uShadowAlpha,
      uShadowColor: worldUniforms.uShadowColor,
    },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 mvPos = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          mvPos = instanceMatrix * mvPos;
        #endif
        gl_Position = projectionMatrix * modelViewMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uShadowAlpha;
      uniform vec3 uShadowColor;
      varying vec2 vUv;
      void main() {
        vec2 p = abs(vUv - 0.5) * 2.0;
        vec2 halfBox = vec2(0.72, 0.72);
        float radius = 0.22;
        vec2 q = p - halfBox;
        float sdf = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
        float a = smoothstep(0.06, -0.22, sdf) * uShadowAlpha;
        gl_FragColor = vec4(uShadowColor, a);
        #include <colorspace_fragment>
      }
    `,
  });

  // Tune landmark PBR material & inject true-height ground AO, uLift sky lift, and distance fog
  const enhanceLandmarkMaterial = (m: THREE.MeshStandardMaterial) => {
    const name = m.name || "";
    if (METAL_MATERIAL_NAMES.has(name)) {
      m.metalness = 0.2;
      m.roughness = 0.4;
    } else if (GLASS_MATERIAL_NAMES.has(name)) {
      m.metalness = 0.0;
      m.roughness = 0.25;
      m.emissive.set(PALETTE.windowEmissive);
      m.emissiveIntensity =
        PALETTE.atmospheres[atmosphere].windowEmissiveIntensity;
      windowMaterials.push(m);
    } else if (WATER_MATERIAL_NAMES.has(name)) {
      m.metalness = 0.0;
      m.roughness = 0.12;
    } else if (ROOF_MATERIAL_NAMES.has(name)) {
      m.roughness = 0.6;
      m.metalness = 0.0;
    } else if (WALL_MATERIAL_NAMES.has(name)) {
      m.roughness = 0.85;
      m.metalness = 0.0;
    }

    m.onBeforeCompile = (shader) => {
      shader.uniforms.uLift = worldUniforms.uLift;
      shader.uniforms.uFocus = worldUniforms.uFocus;
      shader.uniforms.uFogColor = worldUniforms.uFogColor;

      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
          varying float vElevY;
          varying vec3 vWorldNorm;
          varying vec2 vFogWorldPos;`
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
          vElevY = position.y;`
        )
        .replace(
          "#include <worldpos_vertex>",
          `#include <worldpos_vertex>
          mat3 nMat = mat3(modelMatrix);
          vec4 fogWp = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            nMat = nMat * mat3(instanceMatrix);
            fogWp = instanceMatrix * fogWp;
          #endif
          fogWp = modelMatrix * fogWp;
          vWorldNorm = normalize(nMat * normal);
          vFogWorldPos = fogWp.xz;`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
          uniform float uLift;
          uniform vec2 uFocus;
          uniform vec3 uFogColor;
          varying float vElevY;
          varying vec3 vWorldNorm;
          varying vec2 vFogWorldPos;`
        )
        .replace(
          "#include <colorspace_fragment>",
          `// Ground AO using merged true height above ground + uLift sky lift
          float groundAo = mix(0.80, 1.0, smoothstep(0.0, 6.0, vElevY));
          float skyLift = clamp(vWorldNorm.y, 0.0, 1.0) * 0.05 * uLift;
          gl_FragColor.rgb = gl_FragColor.rgb * groundAo + vec3(skyLift * 0.90, skyLift * 0.96, skyLift);
          ${FOG_FRAGMENT_INJECT}`
        );
    };
    m.needsUpdate = true;
  };

  // Merge all meshes in a GLTF scene by material so each landmark is 1 draw call per material
  // and vertex position.y represents true height above the landmark's base.
  const mergeGltfByMaterial = (
    root: THREE.Object3D
  ): {
    parts: Array<{ geometry: THREE.BufferGeometry; material: THREE.Material }>;
    unrotatedSize: THREE.Vector3;
  } => {
    root.updateMatrixWorld(true);
    const buckets = new Map<
      string,
      { material: THREE.Material; geos: THREE.BufferGeometry[] }
    >();

    root.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return;
      const mesh = obj as THREE.Mesh;
      const mat = Array.isArray(mesh.material)
        ? mesh.material[0]
        : mesh.material;
      if (!mat || !mesh.geometry) return;

      const cloned = mesh.geometry.clone();
      cloned.applyMatrix4(mesh.matrixWorld);
      const nonIdx = cloned.index ? cloned.toNonIndexed() : cloned;
      if (nonIdx !== cloned) cloned.dispose();

      if (!nonIdx.getAttribute("normal")) {
        nonIdx.computeVertexNormals();
      }
      // Keep consistent attributes across merged parts (all GLBs here are flat PBR)
      const hasMap =
        mat instanceof THREE.MeshStandardMaterial && Boolean(mat.map);
      for (const attrName of Object.keys(nonIdx.attributes)) {
        if (attrName === "position" || attrName === "normal") continue;
        if (attrName === "uv" && hasMap) continue;
        nonIdx.deleteAttribute(attrName);
      }

      const key = mat.name || mat.uuid;
      let bucket = buckets.get(key);
      if (!bucket) {
        bucket = { material: mat, geos: [] };
        buckets.set(key, bucket);
      }
      bucket.geos.push(nonIdx);
    });

    const parts: Array<{
      geometry: THREE.BufferGeometry;
      material: THREE.Material;
    }> = [];
    const bbox = new THREE.Box3();

    for (const { material, geos } of buckets.values()) {
      const merged =
        geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
      if (geos.length > 1) {
        for (const g of geos) g.dispose();
      }
      if (!merged) continue;
      merged.computeBoundingBox();
      if (merged.boundingBox) bbox.union(merged.boundingBox);

      if (material instanceof THREE.MeshStandardMaterial) {
        enhanceLandmarkMaterial(material);
      }
      parts.push({ geometry: merged, material });
    }

    const unrotatedSize = new THREE.Vector3();
    bbox.getSize(unrotatedSize);
    return { parts, unrotatedSize };
  };

  // Load merged Blender .glb landmarks + instanced Mahallah residential quads
  const loadBlenderLandmarks = () => {
    const loader = new GLTFLoader();

    for (const spec of IIUM_LANDMARKS) {
      loader.load(
        spec.url,
        (gltf) => {
          const { parts, unrotatedSize } = mergeGltfByMaterial(gltf.scene);
          const group = new THREE.Group();
          for (const part of parts) {
            group.add(new THREE.Mesh(part.geometry, part.material));
          }

          const pos = toLocal(spec.lng, spec.lat, 0.2);
          group.position.set(pos.x, pos.y, pos.z);
          group.rotation.y = spec.rotY;
          group.scale.setScalar(spec.scale);

          if (spec.majorAtFar) {
            majorLandmarksGroup.add(group);
          } else {
            minorLandmarksGroup.add(group);
          }
          registerTerrainObject(group, spec.lng, spec.lat, 0.2);

          // Rotated rounded-rect contact shadow sized from unrotated bbox + 3m soft edge each side
          const shadowWidth = Math.max(12, unrotatedSize.x * spec.scale + 6);
          const shadowDepth = Math.max(12, unrotatedSize.z * spec.scale + 6);
          const shadowMesh = new THREE.Mesh(
            contactShadowUnitGeo,
            contactShadowMat
          );
          shadowMesh.frustumCulled = false;
          landmarkShadowsGroup.add(shadowMesh);

          const rec: ContactShadowRecord = {
            mesh: shadowMesh,
            lng: spec.lng,
            lat: spec.lat,
            rotY: spec.rotY,
            width: shadowWidth,
            depth: shadowDepth,
          };
          contactShadows.push(rec);
          computeShadowMatrix(rec, _mShadow);
          shadowMesh.matrixAutoUpdate = false;
          shadowMesh.matrix.copy(_mShadow);
          shadowMesh.matrixWorldNeedsUpdate = true;

          mapInstance?.triggerRepaint();
        },
        undefined,
        (err) => {
          console.warn(`Failed to load Blender landmark ${spec.id}:`, err);
        }
      );
    }

    // Load mahallah-quad.glb once, merge by material (6 parts), and instance across all 17 Mahallahs
    loader.load(
      "/models/mahallah-quad.glb",
      (gltf) => {
        const { parts, unrotatedSize } = mergeGltfByMaterial(gltf.scene);
        for (const part of parts) {
          const inst = new THREE.InstancedMesh(
            part.geometry,
            part.material,
            MAHALLAH_QUADS.length
          );
          inst.frustumCulled = false;
          mahallahGroup.add(inst);
          mahallahInstancedMeshes.push(inst);
        }
        updateMahallahInstanceMatrices();

        // Instanced rounded-rect contact shadows for all 17 Mahallah quads
        mahallahShadowInstMesh = new THREE.InstancedMesh(
          contactShadowUnitGeo,
          contactShadowMat,
          MAHALLAH_QUADS.length
        );
        mahallahShadowInstMesh.frustumCulled = false;
        mahallahGroup.add(mahallahShadowInstMesh);

        MAHALLAH_QUADS.forEach((mq, idx) => {
          contactShadows.push({
            instMesh: mahallahShadowInstMesh!,
            instanceIndex: idx,
            lng: mq.lng,
            lat: mq.lat,
            rotY: mq.rotY,
            width: Math.max(14, unrotatedSize.x * mq.scale + 6),
            depth: Math.max(14, unrotatedSize.z * mq.scale + 6),
          });
        });
        updateAllContactShadows();

        mapInstance?.triggerRepaint();
      },
      undefined,
      (err) => {
        console.warn("Failed to load mahallah-quad.glb:", err);
      }
    );
  };

  let lastFrameTs = 0;
  let elapsed = 0;

  const isAmbientAnimating = () =>
    visible &&
    quality === "full" &&
    zoomTier !== "far" &&
    (typeof document === "undefined" || !document.hidden);

  const scheduleAmbientRepaint = (frameStartMs: number) => {
    if (!isAmbientAnimating() || !mapInstance || repaintTimer !== null) return;
    const delay = Math.max(0, 33 - (performance.now() - frameStartMs));
    repaintTimer = setTimeout(() => {
      repaintTimer = null;
      if (isAmbientAnimating()) {
        mapInstance?.triggerRepaint();
      }
    }, delay);
  };

  const handleVisibilityChange = () => {
    if (typeof document === "undefined") return;
    if (document.hidden) {
      if (repaintTimer !== null) {
        clearTimeout(repaintTimer);
        repaintTimer = null;
      }
      lastFrameTs = 0;
    } else if (isAmbientAnimating()) {
      mapInstance?.triggerRepaint();
    }
  };

  const rotationX = new THREE.Matrix4().makeRotationAxis(
    new THREE.Vector3(1, 0, 0),
    Math.PI / 2
  );
  const modelTransform = new THREE.Matrix4()
    .makeTranslation(origin.x, origin.y, origin.z ?? 0)
    .scale(new THREE.Vector3(meterScale, -meterScale, meterScale))
    .multiply(rotationX);

  const customLayer: maplibregl.CustomLayerInterface = {
    id: "iium-3d-living-world",
    type: "custom",
    renderingMode: "3d",

    onAdd(map, gl) {
      mapInstance = map;
      renderer = new THREE.WebGLRenderer({
        canvas: map.getCanvas(),
        context: gl,
        antialias: true,
      });
      renderer.autoClear = false;
      renderer.toneMapping = THREE.NeutralToneMapping;
      renderer.toneMappingExposure = 1.0;

      buildMovingWater();
      buildTraffic();
      buildWalkers();
      buildArchitecturalTrees();
      loadBlenderLandmarks();
      applyLighting(atmosphere);
      applyLodAndQuality();

      if (typeof document !== "undefined") {
        document.addEventListener("visibilitychange", handleVisibilityChange);
      }
    },

    render(_gl, options) {
      if (!renderer || !visible) return;

      const now = performance.now();
      const dt = lastFrameTs ? Math.min((now - lastFrameTs) / 1000, 0.1) : 0.016;
      lastFrameTs = now;

      // Update distance fog focus to current map center in local metres
      if (mapInstance) {
        const center = mapInstance.getCenter();
        toLocalXZ(center.lng, center.lat, worldUniforms.uFocus.value);
      }

      const animateNow = isAmbientAnimating();
      if (animateNow) {
        elapsed += dt;
        waterUniforms.uTime.value = elapsed;

        const moveCars = zoomTier === "near";
        for (const v of vehicles) {
          if (v.kind === "car" && !moveCars) continue;
          v.progress =
            (v.progress + (v.speedMetersPerSec / v.lengthMeters) * dt) % 1;
          const pos = v.curve.getPointAt(v.progress);
          const tan = v.curve.getTangentAt(v.progress);
          v.mesh.position.set(pos.x, pos.y, pos.z);
          v.mesh.rotation.y = Math.atan2(tan.x, tan.z);
        }

        if (zoomTier === "near") {
          for (const w of walkers) {
            w.progress =
              (w.progress + (w.speedMetersPerSec / w.lengthMeters) * dt) % 2;
            const t = w.progress <= 1 ? w.progress : 2 - w.progress;
            const pos = w.curve.getPointAt(t);
            const bob = Math.abs(Math.sin(elapsed * 5.8 + w.bobPhase)) * 0.32;
            w.mesh.position.set(pos.x, pos.y + bob, pos.z);
          }
          treeUniforms.uTime.value = elapsed;
        }
      }

      const m = new THREE.Matrix4().fromArray(
        options.defaultProjectionData.mainMatrix as number[]
      );
      camera.projectionMatrix = m.multiply(modelTransform);

      renderer.resetState();
      renderer.render(scene, camera);

      if (animateNow) {
        scheduleAmbientRepaint(now);
      }
    },

    onRemove() {
      if (repaintTimer !== null) {
        clearTimeout(repaintTimer);
        repaintTimer = null;
      }
      if (typeof document !== "undefined") {
        document.removeEventListener(
          "visibilitychange",
          handleVisibilityChange
        );
      }
      renderer?.dispose();
      renderer = null;
      mapInstance = null;
    },
  };

  return {
    layer: customLayer,
    setAtmosphere: applyLighting,
    setQuality: (mode) => {
      quality = mode;
      applyLodAndQuality();
      mapInstance?.triggerRepaint();
    },
    setZoomTier: (tier) => {
      if (zoomTier === tier) return;
      zoomTier = tier;
      applyLodAndQuality();
      mapInstance?.triggerRepaint();
    },
    setVisible: (v) => {
      visible = v;
      mapInstance?.triggerRepaint();
    },
    syncTerrain: rebuildTerrainBoundGeometries,
  };
}
