import maplibregl from "maplibre-gl";
import * as THREE from "three";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { IIUM_CENTER } from "@/lib/seed-data";
import {
  OSM_CAMPUS_BUILDING_BLOCKS,
  OSM_LAKES,
  OSM_ONE_WAY_ROADS,
  OSM_RIVERS,
  OSM_TREE_POINTS,
} from "@/lib/iium-osm-geometries";
import type { AtmosphereMode } from "./iium-cat-map";
import {
  getTargetPixelRatio,
  type GraphicsQualityMode,
} from "@/lib/map-quality";
import {
  animateExplorerRig,
  createExplorerAvatarRig,
  createGroundRadarRing,
  type ExplorerAvatarRig,
} from "@/lib/user-avatar-3d";
import type { AvatarGender } from "@/types/database";

export type { GraphicsQualityMode };

export interface ExplorerRenderState {
  active: boolean;
  lng: number;
  lat: number;
  heading: number | null;
  speed: number | null;
  gender: AvatarGender;
}

interface LandmarkSpec {
  id: string;
  url: string;
  lng: number;
  lat: number;
  rotY: number;
  scale: number;
  priority: 1 | 2;
}

// Priority 1 (central core) loads first so primary landmarks appear right after map mount.
// Everything is anchored cleanly on the flat ground plane (y = 0).
const IIUM_LANDMARKS: LandmarkSpec[] = [
  {
    id: "shas-mosque",
    url: "/models/shas-mosque.glb",
    lng: 101.734875,
    lat: 3.251385,
    rotY: -0.32,
    scale: 1.0,
    priority: 1,
  },
  {
    id: "rectory-stairs",
    url: "/models/rectory-stairs.glb",
    lng: 101.73452,
    lat: 3.25042,
    rotY: -0.32,
    scale: 0.92,
    priority: 1,
  },
  {
    id: "iqra-monument",
    url: "/models/iqra-monument.glb",
    lng: 101.735863,
    lat: 3.250213,
    rotY: -0.25,
    scale: 0.95,
    priority: 1,
  },
  {
    id: "fountain",
    url: "/models/fountain.glb",
    lng: 101.734207,
    lat: 3.249517,
    rotY: -0.18,
    scale: 0.88,
    priority: 1,
  },
  {
    id: "kaed",
    url: "/models/kaed.glb",
    lng: 101.73114,
    lat: 3.25178,
    rotY: -0.29,
    scale: 1.0,
    priority: 1,
  },
  {
    id: "main-gate",
    url: "/models/main-gate.glb",
    lng: 101.733563,
    lat: 3.248825,
    rotY: -1.01,
    scale: 0.9,
    priority: 1,
  },
  {
    id: "saidina-hamzah-stadium",
    url: "/models/saidina-hamzah-stadium.glb",
    lng: 101.740026,
    lat: 3.25086,
    rotY: 1.2,
    scale: 0.96,
    priority: 2,
  },
  {
    id: "sport-complex-pool",
    url: "/models/sport-complex-pool.glb",
    lng: 101.74045,
    lat: 3.25026,
    rotY: -0.4,
    scale: 0.95,
    priority: 2,
  },
  {
    id: "rugby-field",
    url: "/models/rugby-field.glb",
    lng: 101.743175,
    lat: 3.253796,
    rotY: 1.35,
    scale: 1.0,
    priority: 2,
  },
  {
    id: "iium-educare",
    url: "/models/iium-educare.glb",
    lng: 101.74115,
    lat: 3.25335,
    rotY: -0.25,
    scale: 0.95,
    priority: 2,
  },
  {
    id: "tempua-nest",
    url: "/models/tempua-nest.glb",
    lng: 101.73025,
    lat: 3.2506,
    rotY: 0.2,
    scale: 0.9,
    priority: 2,
  },
];

// 17 Mahallah residential quad clusters (reusing one cached mahallah-quad.glb)
const MAHALLAH_QUADS: Array<{
  name: string;
  lng: number;
  lat: number;
  rotY: number;
  scale: number;
}> = [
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
  { name: "Ali", lng: 101.73806, lat: 3.24744, rotY: -0.28, scale: 0.92 },
  { name: "Faruq", lng: 101.74055, lat: 3.24815, rotY: -0.32, scale: 0.9 },
  { name: "Uthman", lng: 101.74025, lat: 3.24915, rotY: -0.32, scale: 0.88 },
  { name: "Siddiq", lng: 101.73675, lat: 3.24735, rotY: -0.22, scale: 0.88 },
  { name: "Bilal", lng: 101.73555, lat: 3.24755, rotY: -0.2, scale: 0.86 },
  { name: "Zubair", lng: 101.73985, lat: 3.25355, rotY: -0.35, scale: 0.86 },
];

const WALKWAY_PATHS: Array<Array<[number, number]>> = [
  [
    [101.7346, 3.25115],
    [101.7355, 3.25118],
    [101.73635, 3.25112],
    [101.7374, 3.25118],
  ],
  [
    [101.7324, 3.2512],
    [101.7313, 3.25165],
    [101.73035, 3.2528],
    [101.72965, 3.25375],
  ],
  [
    [101.73485, 3.25095],
    [101.73455, 3.25025],
    [101.73428, 3.24965],
  ],
];

interface VehicleTrack {
  index: number;
  kind: "car" | "bus";
  colorHex: number;
  curve: THREE.CatmullRomCurve3;
  isClosedLoop: boolean;
  lengthMeters: number;
  progress: number;
  speedMetersPerSec: number;
}

interface WalkerTrack {
  index: number;
  colorHex: number;
  curve: THREE.CatmullRomCurve3;
  lengthMeters: number;
  progress: number;
  speedMetersPerSec: number;
  bobPhase: number;
}

interface LandmarkEntry {
  root: THREE.Object3D;
  shadow?: THREE.Object3D;
  boundingSphere: THREE.Sphere;
}

type TreeArchetype = "canopy" | "park" | "palm";

export interface Iium3DWorldController {
  layer: maplibregl.CustomLayerInterface;
  setAtmosphere: (mode: AtmosphereMode) => void;
  setQuality: (mode: GraphicsQualityMode) => void;
  setVisible: (visible: boolean) => void;
  setExplorerState: (state: ExplorerRenderState | null) => void;
  handleContextLost: () => void;
}

export function createIium3DWorldLayer(
  initialAtmosphere: AtmosphereMode = "day",
  initialQuality: GraphicsQualityMode = "balanced"
): Iium3DWorldController {
  const origin = maplibregl.MercatorCoordinate.fromLngLat(IIUM_CENTER, 0);
  const meterScale = origin.meterInMercatorCoordinateUnits();

  // Flat ground plane transformation (yOffset = altitude above campus plane)
  const toLocal = (lng: number, lat: number, yOffset = 0): THREE.Vector3 => {
    const mc = maplibregl.MercatorCoordinate.fromLngLat([lng, lat], 0);
    return new THREE.Vector3(
      (mc.x - origin.x) / meterScale,
      yOffset,
      (mc.y - origin.y) / meterScale
    );
  };

  let atmosphere: AtmosphereMode = initialAtmosphere;
  let quality: GraphicsQualityMode = initialQuality;
  let visible = true;
  let disposed = false;
  let contextLost = false;
  let landmarksLoadStarted = false;
  let mapInstance: maplibregl.Map | null = null;
  let renderer: THREE.WebGLRenderer | null = null;
  let animationTimer: number | null = null;
  const deferredTimers: number[] = [];

  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const _frustum = new THREE.Frustum();
  const _projMatrix = new THREE.Matrix4();
  const _dummy = new THREE.Object3D();

  // Lean 2-light rig (HemisphereLight + crisp DirectionalLight, shadowMap disabled)
  const hemiLight = new THREE.HemisphereLight(0xfffdf8, 0xd6cfc2, 1.05);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff7e6, 1.35);
  sunLight.position.set(220, 310, 140);
  scene.add(sunLight);

  const landmarksGroup = new THREE.Group();
  const batchedBuildingsGroup = new THREE.Group();
  const waterGroup = new THREE.Group();
  const livingGroup = new THREE.Group();
  const treesGroup = new THREE.Group();
  const explorerGroup = new THREE.Group();
  explorerGroup.visible = false;
  scene.add(
    batchedBuildingsGroup,
    waterGroup,
    treesGroup,
    landmarksGroup,
    livingGroup,
    explorerGroup
  );

  // Explorer avatar + 40m ground radar pulse state
  let explorerState: ExplorerRenderState | null = null;
  let explorerRig: ExplorerAvatarRig | null = null;
  let radarRing: { mesh: THREE.Mesh; uniforms: { uTime: { value: number } } } | null =
    null;
  let explorerPosCurrent: THREE.Vector3 | null = null;
  let explorerPosTarget: THREE.Vector3 | null = null;
  let explorerHeadingCurrent = 0;
  let explorerHeadingTarget = 0;
  let explorerElapsed = 0;

  const ensureExplorerAvatarMesh = (gender: AvatarGender) => {
    if (!radarRing) {
      radarRing = createGroundRadarRing(40);
      explorerGroup.add(radarRing.mesh);
    }
    if (explorerRig && explorerRig.gender === gender) return;
    if (explorerRig) {
      explorerGroup.remove(explorerRig.group);
      disposeObject3D(explorerRig.group);
      explorerRig = null;
    }
    explorerRig = createExplorerAvatarRig(gender);
    explorerRig.group.rotation.y = explorerHeadingCurrent;
    explorerGroup.add(explorerRig.group);
  };

  const landmarkEntries: LandmarkEntry[] = [];
  let buildingEdgesMesh: THREE.LineSegments | null = null;
  let batchedPlinthMat: THREE.MeshStandardMaterial | null = null;

  const carTracks: VehicleTrack[] = [];
  const busTracks: VehicleTrack[] = [];
  const walkerTracks: WalkerTrack[] = [];
  let carBodyInst: THREE.InstancedMesh | null = null;
  let carCabinInst: THREE.InstancedMesh | null = null;
  let busInst: THREE.InstancedMesh | null = null;
  let walkerTorsoInst: THREE.InstancedMesh | null = null;
  let walkerHeadInst: THREE.InstancedMesh | null = null;

  const treeUniforms = { uTime: { value: 0 } };
  const waterUniforms = {
    uTime: { value: 0 },
    uBaseColor: { value: new THREE.Color("#7bc6e4") },
    uCrestColor: { value: new THREE.Color("#e6f9ff") },
  };

  // Draco-enabled GLTFLoader using self-hosted decoder assets in /draco/
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath("/draco/");
  const gltfLoader = new GLTFLoader();
  gltfLoader.setDRACOLoader(dracoLoader);

  // Shared 1x1 shadow unit geometry + shader across all landmark contact shadows
  const contactShadowUnitGeo = new THREE.PlaneGeometry(1, 1);
  contactShadowUnitGeo.rotateX(-Math.PI / 2);
  const contactShadowMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float d = length(p);
        float a = smoothstep(1.0, 0.18, d) * 0.24;
        gl_FragColor = vec4(0.06, 0.10, 0.12, a);
      }
    `,
  });

  const applyLighting = (mode: AtmosphereMode) => {
    atmosphere = mode;
    const ultraContrast = quality === "ultra" ? 1.1 : 1.0;
    if (mode === "day") {
      hemiLight.color.setHex(0xfffdf8);
      hemiLight.groundColor.setHex(0xd6cfc2);
      hemiLight.intensity = 1.05;
      sunLight.color.setHex(0xfff7e6);
      sunLight.intensity = 1.35 * ultraContrast;
      batchedPlinthMat?.color.setHex(0xf1e6d4);
      waterUniforms.uBaseColor.value.set("#7bc6e4");
      waterUniforms.uCrestColor.value.set("#e6f9ff");
    } else if (mode === "golden") {
      hemiLight.color.setHex(0xffe0b2);
      hemiLight.groundColor.setHex(0xc4a484);
      hemiLight.intensity = 0.92;
      sunLight.color.setHex(0xffb74d);
      sunLight.intensity = 1.42 * ultraContrast;
      batchedPlinthMat?.color.setHex(0xe8d2bc);
      waterUniforms.uBaseColor.value.set("#6faac9");
      waterUniforms.uCrestColor.value.set("#ffecd1");
    } else {
      hemiLight.color.setHex(0x64748b);
      hemiLight.groundColor.setHex(0x0f172a);
      hemiLight.intensity = 0.65;
      sunLight.color.setHex(0x93c5fd);
      sunLight.intensity = 0.78 * ultraContrast;
      batchedPlinthMat?.color.setHex(0x26354d);
      waterUniforms.uBaseColor.value.set("#143b59");
      waterUniforms.uCrestColor.value.set("#38bdf8");
    }
    mapInstance?.triggerRepaint();
  };

  // Batch static campus courtyard plinths & shaded wakaf blocks into 1 merged BufferGeometry + 1 edge LineSegments
  const buildBatchedCampusBlocks = () => {
    const geos: THREE.BufferGeometry[] = [];
    for (const block of OSM_CAMPUS_BUILDING_BLOCKS) {
      const box = new THREE.BoxGeometry(block.widthM, block.heightM, block.depthM);
      box.translate(0, block.heightM / 2, 0);
      box.rotateY(block.rotY);
      const pos = toLocal(block.lng, block.lat, 0);
      box.translate(pos.x, pos.y, pos.z);
      const nonIndexed = box.index ? box.toNonIndexed() : box;
      if (nonIndexed.getAttribute("uv")) nonIndexed.deleteAttribute("uv");
      if (nonIndexed !== box) box.dispose();
      geos.push(nonIndexed);
    }

    const merged = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    if (!merged) return;

    batchedPlinthMat = new THREE.MeshStandardMaterial({
      color: 0xf1e6d4,
      roughness: 0.82,
      metalness: 0.04,
    });
    const plinthMesh = new THREE.Mesh(merged, batchedPlinthMat);
    batchedBuildingsGroup.add(plinthMesh);

    const edgesGeo = new THREE.EdgesGeometry(merged, 28);
    const edgesMat = new THREE.LineBasicMaterial({
      color: 0x0f766e,
      transparent: true,
      opacity: 0.45,
    });
    buildingEdgesMesh = new THREE.LineSegments(edgesGeo, edgesMat);
    buildingEdgesMesh.visible = quality === "ultra";
    batchedBuildingsGroup.add(buildingEdgesMesh);
  };

  // Batch all rivers into 1 merged Mesh & all lakes into 1 merged Mesh
  const buildBatchedWater = () => {
    const waterMat = new THREE.ShaderMaterial({
      uniforms: waterUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uBaseColor;
        uniform vec3 uCrestColor;
        varying vec2 vUv;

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

          vec3 deepCol = uBaseColor * 0.74;
          vec3 shallowCol = mix(uBaseColor, uCrestColor, 0.42);
          vec3 waterCol = mix(shallowCol, deepCol, smoothstep(0.15, 0.85, centerDist));
          waterCol = mix(waterCol, uCrestColor, caustic * 0.42 + streak * 0.22);
          waterCol = mix(waterCol, vec3(0.97, 0.99, 1.0), foamEdge * 0.72);

          float alpha = smoothstep(0.0, 0.12, centerDist) * 0.9;
          gl_FragColor = vec4(waterCol, alpha);
        }
      `,
    });

    const riverGeos: THREE.BufferGeometry[] = [];
    for (const river of OSM_RIVERS) {
      if (river.points.length < 4) continue;
      const riverVecs = river.points.map(([lng, lat]) => toLocal(lng, lat));
      const riverCurve = new THREE.CatmullRomCurve3(riverVecs);
      const totalLen = Math.max(60, riverCurve.getLength());
      const segments = Math.min(160, Math.max(48, river.points.length * 2));
      const width = river.name === "Sungai Batang Pusu" ? 11.5 : 8.5;
      const positions: number[] = [];
      const uvs: number[] = [];
      const indices: number[] = [];

      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const pt = riverCurve.getPoint(t);
        const tan = riverCurve.getTangent(t).normalize();
        const perp = new THREE.Vector3(-tan.z, 0, tan.x).multiplyScalar(
          width / 2
        );

        const left = pt.clone().add(perp);
        const right = pt.clone().sub(perp);

        positions.push(left.x, 0.25, left.z);
        positions.push(right.x, 0.25, right.z);
        const uMeter = (t * totalLen) / 24.0;
        uvs.push(uMeter, 0, uMeter, 1);

        if (i < segments) {
          const idx = i * 2;
          indices.push(idx, idx + 1, idx + 2);
          indices.push(idx + 1, idx + 3, idx + 2);
        }
      }

      const indexed = new THREE.BufferGeometry();
      indexed.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(positions, 3)
      );
      indexed.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      indexed.setIndex(indices);
      const nonIndexed = indexed.toNonIndexed();
      indexed.dispose();
      riverGeos.push(nonIndexed);
    }

    const mergedRivers =
      riverGeos.length > 0 ? mergeGeometries(riverGeos, false) : null;
    for (const g of riverGeos) g.dispose();
    if (mergedRivers) {
      waterGroup.add(new THREE.Mesh(mergedRivers, waterMat));
    }

    const lakeMat = new THREE.ShaderMaterial({
      uniforms: waterUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: `
        varying vec2 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uBaseColor;
        uniform vec3 uCrestColor;
        varying vec2 vWorldPos;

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
          vec2 uv = vWorldPos / 26.0;
          float n1 = noise(vec2(uv.x * 2.2 - uTime * 0.35, uv.y * 2.2 + uTime * 0.25));
          float n2 = noise(vec2(uv.x * 3.8 + uTime * 0.28, uv.y * 3.4 - uTime * 0.32));
          float caustic = smoothstep(0.60, 0.88, (n1 + n2) * 0.5);
          float ripple = sin(uv.x * 8.0 - uTime * 1.4 + n1 * 3.5) * 0.5 + 0.5;
          vec3 col = mix(uBaseColor * 0.82, uCrestColor, caustic * 0.44 + ripple * 0.14);
          gl_FragColor = vec4(col, 0.88);
        }
      `,
    });

    const lakeGeos: THREE.BufferGeometry[] = [];
    for (const lake of OSM_LAKES) {
      if (lake.points.length < 4) continue;
      const shape = new THREE.Shape();
      lake.points.forEach(([lng, lat], idx) => {
        const pt = toLocal(lng, lat);
        if (idx === 0) shape.moveTo(pt.x, -pt.z);
        else shape.lineTo(pt.x, -pt.z);
      });
      const shapeGeo = new THREE.ShapeGeometry(shape);
      shapeGeo.rotateX(-Math.PI / 2);
      shapeGeo.translate(0, 0.25, 0);
      const nonIndexed = shapeGeo.index ? shapeGeo.toNonIndexed() : shapeGeo;
      if (nonIndexed.getAttribute("uv")) nonIndexed.deleteAttribute("uv");
      if (nonIndexed.getAttribute("normal")) {
        nonIndexed.deleteAttribute("normal");
      }
      if (nonIndexed !== shapeGeo) shapeGeo.dispose();
      lakeGeos.push(nonIndexed);
    }

    const mergedLakes =
      lakeGeos.length > 0 ? mergeGeometries(lakeGeos, false) : null;
    for (const g of lakeGeos) g.dispose();
    if (mergedLakes) {
      waterGroup.add(new THREE.Mesh(mergedLakes, lakeMat));
    }
  };

  // Instanced vehicles & walkers (reduces ~110 draw calls to 5 instanced draw calls)
  const buildInstancedLivingProps = () => {
    const carColors = [
      0xf8fafc,
      0xe2e8f0,
      0x64748b,
      0xd97706,
      0x0f766e,
      0xe11d48,
    ];

    OSM_ONE_WAY_ROADS.forEach((road, rIdx) => {
      if (road.points.length < 4) return;
      const pts = road.points.map(([lng, lat]) => toLocal(lng, lat, 0));
      const isClosedLoop = pts[0].distanceTo(pts[pts.length - 1]) < 25;
      const curve = new THREE.CatmullRomCurve3(pts, isClosedLoop, "centripetal");
      const lengthMeters = Math.max(80, curve.getLength());

      const isMainLoop = road.name === "Al-Jamiah Road" && lengthMeters > 1200;
      const busCount = isMainLoop ? 3 : road.name === "Jalan Sungai Pusu" ? 1 : 0;
      const carCount = isMainLoop
        ? 9
        : Math.max(1, Math.min(3, Math.floor(lengthMeters / 220)));

      for (let b = 0; b < busCount; b++) {
        busTracks.push({
          index: busTracks.length,
          kind: "bus",
          colorHex: 0x0f766e,
          curve,
          isClosedLoop,
          lengthMeters,
          progress: (b / Math.max(1, busCount) + 0.05) % 1,
          speedMetersPerSec: 5.8 + (b % 2) * 0.6,
        });
      }

      for (let i = 0; i < carCount; i++) {
        carTracks.push({
          index: carTracks.length,
          kind: "car",
          colorHex: carColors[(i + rIdx * 2) % carColors.length],
          curve,
          isClosedLoop,
          lengthMeters,
          progress: (i / carCount + 0.14) % 1,
          speedMetersPerSec: 7.5 + ((i + rIdx) % 4) * 0.45,
        });
      }
    });

    if (carTracks.length > 0) {
      const carBodyGeo = new THREE.BoxGeometry(2.1, 0.95, 4.3).translate(
        0,
        0.55,
        0
      );
      const carBodyMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.45,
      });
      carBodyInst = new THREE.InstancedMesh(
        carBodyGeo,
        carBodyMat,
        carTracks.length
      );
      carBodyInst.frustumCulled = false;

      const carCabinGeo = new THREE.BoxGeometry(1.75, 0.82, 2.2).translate(
        0,
        1.32,
        -0.2
      );
      const carCabinMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.25,
      });
      carCabinInst = new THREE.InstancedMesh(
        carCabinGeo,
        carCabinMat,
        carTracks.length
      );
      carCabinInst.frustumCulled = false;

      const color = new THREE.Color();
      carTracks.forEach((v) => {
        color.setHex(v.colorHex);
        carBodyInst!.setColorAt(v.index, color);
      });
      if (carBodyInst.instanceColor) {
        carBodyInst.instanceColor.needsUpdate = true;
      }

      livingGroup.add(carBodyInst, carCabinInst);
    }

    if (busTracks.length > 0) {
      const prep = (g: THREE.BufferGeometry) => {
        const out = g.index ? g.toNonIndexed() : g;
        if (out.getAttribute("uv")) out.deleteAttribute("uv");
        if (out !== g) g.dispose();
        return out;
      };
      const busMergedGeo = mergeGeometries(
        [
          prep(new THREE.BoxGeometry(2.7, 1.25, 10.2).translate(0, 0.85, 0)),
          prep(new THREE.BoxGeometry(2.65, 1.4, 10.0).translate(0, 2.15, 0)),
        ],
        false
      );
      if (busMergedGeo) {
        const busMat = new THREE.MeshStandardMaterial({
          color: 0x0f766e,
          roughness: 0.4,
        });
        busInst = new THREE.InstancedMesh(
          busMergedGeo,
          busMat,
          busTracks.length
        );
        busInst.frustumCulled = false;
        livingGroup.add(busInst);
      }
    }

    const shirtColors = [
      0x0f766e,
      0xea580c,
      0x2563eb,
      0x9333ea,
      0xe11d48,
      0x334155,
    ];

    WALKWAY_PATHS.forEach((path, pIdx) => {
      const curve = new THREE.CatmullRomCurve3(
        path.map(([lng, lat]) => toLocal(lng, lat, 0))
      );
      const lengthMeters = Math.max(40, curve.getLength());
      for (let i = 0; i < 6; i++) {
        walkerTracks.push({
          index: walkerTracks.length,
          colorHex: shirtColors[(i + pIdx) % shirtColors.length],
          curve,
          lengthMeters,
          progress: (i / 6 + pIdx * 0.17) % 1,
          speedMetersPerSec: 1.45 + (i % 3) * 0.25,
          bobPhase: i * 1.4,
        });
      }
    });

    if (walkerTracks.length > 0) {
      const torsoGeo = new THREE.CylinderGeometry(0.42, 0.56, 1.75, 8).translate(
        0,
        0.9,
        0
      );
      const torsoMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.75,
      });
      walkerTorsoInst = new THREE.InstancedMesh(
        torsoGeo,
        torsoMat,
        walkerTracks.length
      );
      walkerTorsoInst.frustumCulled = false;

      const headGeo = new THREE.SphereGeometry(0.42, 8, 8).translate(0, 2.1, 0);
      const headMat = new THREE.MeshStandardMaterial({
        color: 0xfde68a,
        roughness: 0.7,
      });
      walkerHeadInst = new THREE.InstancedMesh(
        headGeo,
        headMat,
        walkerTracks.length
      );
      walkerHeadInst.frustumCulled = false;

      const color = new THREE.Color();
      walkerTracks.forEach((w) => {
        color.setHex(w.colorHex);
        walkerTorsoInst!.setColorAt(w.index, color);
      });
      if (walkerTorsoInst.instanceColor) {
        walkerTorsoInst.instanceColor.needsUpdate = true;
      }

      livingGroup.add(walkerTorsoInst, walkerHeadInst);
    }

    syncLivingInstances(0, 0);
  };

  const syncLivingInstances = (dt: number, elapsedTime: number) => {
    for (const v of carTracks) {
      if (dt > 0) {
        v.progress =
          (v.progress + (v.speedMetersPerSec / v.lengthMeters) * dt) % 1;
      }
      const pos = v.curve.getPointAt(v.progress);
      const tan = v.curve.getTangentAt(v.progress);
      _dummy.position.set(pos.x, pos.y, pos.z);
      _dummy.rotation.set(0, Math.atan2(tan.x, tan.z), 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      carBodyInst?.setMatrixAt(v.index, _dummy.matrix);
      carCabinInst?.setMatrixAt(v.index, _dummy.matrix);
    }
    if (carBodyInst) carBodyInst.instanceMatrix.needsUpdate = true;
    if (carCabinInst) carCabinInst.instanceMatrix.needsUpdate = true;

    for (const b of busTracks) {
      if (dt > 0) {
        b.progress =
          (b.progress + (b.speedMetersPerSec / b.lengthMeters) * dt) % 1;
      }
      const pos = b.curve.getPointAt(b.progress);
      const tan = b.curve.getTangentAt(b.progress);
      _dummy.position.set(pos.x, pos.y, pos.z);
      _dummy.rotation.set(0, Math.atan2(tan.x, tan.z), 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      busInst?.setMatrixAt(b.index, _dummy.matrix);
    }
    if (busInst) busInst.instanceMatrix.needsUpdate = true;

    for (const w of walkerTracks) {
      if (dt > 0) {
        w.progress =
          (w.progress + (w.speedMetersPerSec / w.lengthMeters) * dt) % 2;
      }
      const t = w.progress <= 1 ? w.progress : 2 - w.progress;
      const pos = w.curve.getPointAt(t);
      const bob =
        dt > 0 ? Math.abs(Math.sin(elapsedTime * 5.8 + w.bobPhase)) * 0.28 : 0;
      _dummy.position.set(pos.x, pos.y + bob, pos.z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      walkerTorsoInst?.setMatrixAt(w.index, _dummy.matrix);
      walkerHeadInst?.setMatrixAt(w.index, _dummy.matrix);
    }
    if (walkerTorsoInst) walkerTorsoInst.instanceMatrix.needsUpdate = true;
    if (walkerHeadInst) walkerHeadInst.instanceMatrix.needsUpdate = true;
  };

  // Architectural instanced trees anchored on the flat campus plane (y = 0)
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
      if (g !== raw) raw.dispose();
      const pos = g.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const vz = pos.getZ(i);
        const h =
          Math.sin(vx * 1.9 + jitterSeed) *
          Math.cos(vy * 2.1 + jitterSeed * 0.7) *
          Math.sin(vz * 1.7 - jitterSeed * 0.4);
        const factor = 1 + h * 0.14;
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
      if (nonIdx !== geo) geo.dispose();
      return nonIdx;
    };

    const mergeAndFree = (parts: THREE.BufferGeometry[]) => {
      const merged = mergeGeometries(parts, false)!;
      for (const p of parts) p.dispose();
      return merged;
    };

    const canopyTrunkGeo = mergeAndFree([
      prepGeo(new THREE.CylinderGeometry(0.32, 0.56, 3.6, 6).translate(0, 1.8, 0)),
      prepGeo(
        new THREE.CylinderGeometry(0.16, 0.26, 2.2, 5)
          .rotateZ(0.46)
          .translate(-0.75, 3.7, 0.2)
      ),
      prepGeo(
        new THREE.CylinderGeometry(0.15, 0.24, 2.0, 5)
          .rotateZ(-0.42)
          .rotateY(0.9)
          .translate(0.7, 3.6, -0.35)
      ),
    ]);

    const canopyFoliageGeo = mergeAndFree(
      [
        makeOrganicLobe(3.15, 1, 1.22, 0.76, 1.18, 0.0, 5.7, 0.0, 1.1),
        makeOrganicLobe(2.35, 1, 1.12, 0.74, 1.05, -2.0, 4.9, 0.75, 2.3),
        makeOrganicLobe(2.25, 1, 1.08, 0.72, 1.12, 1.95, 5.05, -0.65, 3.7),
        makeOrganicLobe(2.05, 1, 1.05, 0.75, 1.05, 0.35, 4.85, 1.85, 5.1),
        makeOrganicLobe(1.95, 1, 1.08, 0.74, 1.02, -0.55, 5.0, -1.75, 6.4),
      ].map(prepGeo)
    );

    const parkTrunkGeo = prepGeo(
      new THREE.CylinderGeometry(0.24, 0.42, 3.2, 6).translate(0, 1.6, 0)
    );
    const parkFoliageGeo = mergeAndFree(
      [
        makeOrganicLobe(2.45, 1, 1.02, 1.08, 1.0, 0.0, 5.4, 0.0, 7.2),
        makeOrganicLobe(1.85, 1, 1.04, 0.92, 0.98, -1.35, 4.45, 0.6, 8.6),
        makeOrganicLobe(1.75, 1, 0.98, 0.95, 1.04, 1.25, 4.6, -0.55, 9.9),
      ].map(prepGeo)
    );

    const palmTrunkGeo = mergeAndFree([
      prepGeo(new THREE.CylinderGeometry(0.28, 0.42, 3.8, 7).translate(0, 1.9, 0)),
      prepGeo(new THREE.CylinderGeometry(0.18, 0.28, 4.4, 7).translate(0.12, 5.9, 0)),
      prepGeo(new THREE.CylinderGeometry(0.22, 0.2, 1.15, 7).translate(0.18, 8.45, 0)),
    ]);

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
    palmFrondParts.push(
      prepGeo(makeOrganicLobe(0.68, 0, 1.0, 0.85, 1.0, 0.18, 9.2, 0, 11.3))
    );
    const palmFoliageGeo = mergeAndFree(palmFrondParts);

    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x7a6250,
      roughness: 0.92,
      metalness: 0.0,
    });
    const palmTrunkMat = new THREE.MeshStandardMaterial({
      color: 0x9b8c7a,
      roughness: 0.88,
      metalness: 0.0,
    });

    const createArchitecturalFoliageMat = (swayStrength: number) => {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.78,
        metalness: 0.02,
      });
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = treeUniforms.uTime;
        shader.uniforms.uSway = { value: swayStrength };
        shader.vertexShader = shader.vertexShader
          .replace(
            "#include <common>",
            `#include <common>
            uniform float uTime;
            uniform float uSway;
            varying float vCanopyH;
            varying vec3 vWorldNorm;`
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
            transformed.x += sin(uTime * 1.45 + phase) * uSway * heightMask;
            transformed.z += cos(uTime * 1.15 + phase * 1.3) * (uSway * 0.7) * heightMask;`
          )
          .replace(
            "#include <worldpos_vertex>",
            `#include <worldpos_vertex>
            mat3 nMat = mat3(modelMatrix);
            #ifdef USE_INSTANCING
              nMat = nMat * mat3(instanceMatrix);
            #endif
            vWorldNorm = normalize(nMat * normal);`
          );
        shader.fragmentShader = shader.fragmentShader
          .replace(
            "#include <common>",
            `#include <common>
            varying float vCanopyH;
            varying vec3 vWorldNorm;`
          )
          .replace(
            "#include <dithering_fragment>",
            `
            float canopyAo = smoothstep(2.4, 7.6, vCanopyH) * 0.28 + 0.74;
            float sunCrown = clamp(vWorldNorm.y, 0.0, 1.0) * 0.13;
            gl_FragColor.rgb = gl_FragColor.rgb * canopyAo + vec3(sunCrown * 0.88, sunCrown * 1.04, sunCrown * 0.72);
            #include <dithering_fragment>`
          );
      };
      return mat;
    };

    const canopyFoliageMat = createArchitecturalFoliageMat(0.22);
    const palmFoliageMat = createArchitecturalFoliageMat(0.32);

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

    const broadleafPalette = [
      0x2f684a, 0x437c5b, 0x568f66, 0x3a7251, 0x2a5b44, 0x62966a,
    ];
    const palmPalette = [0x3d7f4b, 0x4c8e56, 0x346f43];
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
        colorHex:
          broadleafPalette[Math.floor(rand() * broadleafPalette.length)],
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
        colorHex: palmPalette[Math.floor(rand() * palmPalette.length)],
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
        foliageGeo: THREE.BufferGeometry;
        tMat: THREE.Material;
        fMat: THREE.Material;
        baseShadowR: number;
      }
    > = {
      canopy: {
        trunkGeo: canopyTrunkGeo,
        foliageGeo: canopyFoliageGeo,
        tMat: trunkMat,
        fMat: canopyFoliageMat,
        baseShadowR: 7.4,
      },
      park: {
        trunkGeo: parkTrunkGeo,
        foliageGeo: parkFoliageGeo,
        tMat: trunkMat,
        fMat: canopyFoliageMat,
        baseShadowR: 5.4,
      },
      palm: {
        trunkGeo: palmTrunkGeo,
        foliageGeo: palmFoliageGeo,
        tMat: palmTrunkMat,
        fMat: palmFoliageMat,
        baseShadowR: 4.2,
      },
    };

    const shadowUnitGeo = new THREE.PlaneGeometry(1, 1);
    shadowUnitGeo.rotateX(-Math.PI / 2);
    const treeShadowMat = new THREE.ShaderMaterial({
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
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float d = length(p);
          float a = smoothstep(1.0, 0.12, d) * 0.22;
          gl_FragColor = vec4(0.05, 0.11, 0.08, a);
        }
      `,
    });
    const treeShadowMesh = new THREE.InstancedMesh(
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
      const canopyInst = new THREE.InstancedMesh(
        spec.foliageGeo,
        spec.fMat,
        list.length
      );
      trunkInst.frustumCulled = false;
      canopyInst.frustumCulled = false;

      list.forEach((item, idx) => {
        const pos = toLocal(item.lng, item.lat, 0);
        _dummy.position.set(pos.x, pos.y, pos.z);
        _dummy.rotation.set(0, item.rotY, 0);
        _dummy.scale.set(item.scaleX, item.scaleY, item.scaleX);
        _dummy.updateMatrix();

        trunkInst.setMatrixAt(idx, _dummy.matrix);
        canopyInst.setMatrixAt(idx, _dummy.matrix);
        tmpColor.setHex(item.colorHex);
        canopyInst.setColorAt(idx, tmpColor);

        const sRadius = spec.baseShadowR * item.scaleX;
        _dummy.position.set(pos.x, 0.08, pos.z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(sRadius, 1, sRadius);
        _dummy.updateMatrix();
        treeShadowMesh.setMatrixAt(shadowCursor, _dummy.matrix);
        shadowCursor++;
      });

      trunkInst.instanceMatrix.needsUpdate = true;
      canopyInst.instanceMatrix.needsUpdate = true;
      if (canopyInst.instanceColor) {
        canopyInst.instanceColor.needsUpdate = true;
      }

      treesGroup.add(trunkInst, canopyInst);
    }
    treeShadowMesh.instanceMatrix.needsUpdate = true;
  };

  const enhanceLandmarkShaders = (model: THREE.Object3D) => {
    model.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const mats = Array.isArray(mesh.material)
          ? mesh.material
          : [mesh.material];
        for (const m of mats) {
          if (m instanceof THREE.MeshStandardMaterial) {
            m.envMapIntensity = 1.08;
          }
        }
      }
    });
  };

  const disposeMaterial = (
    material: THREE.Material,
    disposedMaterials: Set<THREE.Material>,
    disposedTextures: Set<THREE.Texture>
  ) => {
    if (disposedMaterials.has(material)) return;
    disposedMaterials.add(material);

    for (const value of Object.values(material)) {
      if (value instanceof THREE.Texture && !disposedTextures.has(value)) {
        disposedTextures.add(value);
        value.dispose();
      }
    }
    material.dispose();
  };

  const disposeObject3D = (root: THREE.Object3D) => {
    const disposedGeometries = new Set<THREE.BufferGeometry>();
    const disposedMaterials = new Set<THREE.Material>();
    const disposedTextures = new Set<THREE.Texture>();

    root.traverse((obj) => {
      if (obj instanceof THREE.InstancedMesh) {
        obj.dispose();
      }
      if (
        (obj as THREE.Mesh).isMesh ||
        (obj as THREE.Line).isLine ||
        (obj as THREE.Points).isPoints
      ) {
        const renderable = obj as THREE.Mesh;
        if (
          renderable.geometry &&
          !disposedGeometries.has(renderable.geometry)
        ) {
          disposedGeometries.add(renderable.geometry);
          renderable.geometry.dispose();
        }
        if (renderable.material) {
          const mats = Array.isArray(renderable.material)
            ? renderable.material
            : [renderable.material];
          for (const mat of mats) {
            disposeMaterial(mat, disposedMaterials, disposedTextures);
          }
        }
      }
    });
  };

  const registerLandmarkEntry = (
    model: THREE.Object3D,
    lng: number,
    lat: number,
    rotY: number,
    scale: number,
    addShadow = true
  ) => {
    const pos = toLocal(lng, lat, 0);
    model.position.set(pos.x, pos.y, pos.z);
    model.rotation.y = rotY;
    model.scale.setScalar(scale);
    landmarksGroup.add(model);
    model.updateMatrixWorld(true);

    const bbox = new THREE.Box3().setFromObject(model);
    const boundingSphere = bbox.getBoundingSphere(new THREE.Sphere());
    boundingSphere.radius = Math.max(25, boundingSphere.radius * 1.15);

    let shadowMesh: THREE.Mesh | undefined;
    if (addShadow) {
      const size = new THREE.Vector3();
      bbox.getSize(size);
      shadowMesh = new THREE.Mesh(contactShadowUnitGeo, contactShadowMat);
      shadowMesh.position.set(pos.x, 0.06, pos.z);
      shadowMesh.scale.set(
        Math.max(18, size.x * 1.18),
        1,
        Math.max(18, size.z * 1.18)
      );
      landmarksGroup.add(shadowMesh);
    }

    landmarkEntries.push({
      root: model,
      shadow: shadowMesh,
      boundingSphere,
    });
  };

  const loadSingleLandmark = (spec: LandmarkSpec) => {
    gltfLoader.load(
      spec.url,
      (gltf) => {
        if (disposed) {
          disposeObject3D(gltf.scene);
          return;
        }
        const model = gltf.scene;
        enhanceLandmarkShaders(model);
        registerLandmarkEntry(
          model,
          spec.lng,
          spec.lat,
          spec.rotY,
          spec.scale,
          true
        );
        mapInstance?.triggerRepaint();
      },
      undefined,
      (err) => {
        if (!disposed) {
          console.warn(`Failed to load landmark ${spec.id}:`, err);
        }
      }
    );
  };

  const disposeLandmarks = () => {
    for (const timerId of deferredTimers) {
      window.clearTimeout(timerId);
    }
    deferredTimers.length = 0;
    if (landmarksGroup.children.length > 0) {
      disposeObject3D(landmarksGroup);
      landmarksGroup.clear();
    }
    landmarkEntries.length = 0;
    landmarksLoadStarted = false;
  };

  // Priority-ordered async .glb loader (only triggered when quality !== "performance")
  const ensureLandmarksLoaded = () => {
    if (landmarksLoadStarted || disposed || quality === "performance") return;
    landmarksLoadStarted = true;

    const tier1 = IIUM_LANDMARKS.filter((l) => l.priority === 1);
    const tier2 = IIUM_LANDMARKS.filter((l) => l.priority === 2);

    // Defer Tier 1 slightly so map checkpoint markers & controls mount with 0 contention
    const t1Timer = window.setTimeout(() => {
      if (disposed) return;
      for (const spec of tier1) loadSingleLandmark(spec);
    }, 60);
    deferredTimers.push(t1Timer);

    const t2Timer = window.setTimeout(() => {
      if (disposed) return;
      for (const spec of tier2) loadSingleLandmark(spec);

      gltfLoader.load(
        "/models/mahallah-quad.glb",
        (gltf) => {
          if (disposed) {
            disposeObject3D(gltf.scene);
            return;
          }
          enhanceLandmarkShaders(gltf.scene);
          for (const mq of MAHALLAH_QUADS) {
            const clone = gltf.scene.clone(true);
            registerLandmarkEntry(clone, mq.lng, mq.lat, mq.rotY, mq.scale, false);
          }
          mapInstance?.triggerRepaint();
        },
        undefined,
        (err) => {
          if (!disposed) {
            console.warn("Failed to load mahallah-quad.glb:", err);
          }
        }
      );
    }, 280);
    deferredTimers.push(t2Timer);
  };

  let lastFrameTs = 0;
  let elapsed = 0;

  // On-demand animation loop scheduler: runs ONLY in Ultra mode OR when Beta Explorer is active & tab visible
  const stopAnimationLoop = () => {
    if (animationTimer !== null) {
      window.clearInterval(animationTimer);
      animationTimer = null;
    }
  };

  const syncAnimationLoop = () => {
    stopAnimationLoop();
    const needsLoop =
      quality === "ultra" || Boolean(explorerState?.active);
    if (
      disposed ||
      !visible ||
      !needsLoop ||
      (typeof document !== "undefined" && document.visibilityState !== "visible")
    ) {
      return;
    }
    lastFrameTs = performance.now();
    animationTimer = window.setInterval(() => {
      const stillNeedsLoop =
        quality === "ultra" || Boolean(explorerState?.active);
      if (
        disposed ||
        !visible ||
        !stillNeedsLoop ||
        (typeof document !== "undefined" &&
          document.visibilityState !== "visible")
      ) {
        return;
      }
      if (explorerState?.active) {
        mapInstance?.triggerRepaint();
        return;
      }
      const zoom = mapInstance?.getZoom() ?? 16;
      if (zoom >= 14.2) {
        mapInstance?.triggerRepaint();
      }
    }, 33);
  };

  const handleVisibilityChange = () => {
    if (typeof document !== "undefined" && document.visibilityState === "visible") {
      lastFrameTs = performance.now();
    }
    syncAnimationLoop();
  };

  const rotationX = new THREE.Matrix4().makeRotationAxis(
    new THREE.Vector3(1, 0, 0),
    Math.PI / 2
  );
  const modelTransform = new THREE.Matrix4()
    .makeTranslation(origin.x, origin.y, 0)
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
        antialias: quality !== "performance",
      });
      renderer.autoClear = false;
      renderer.shadowMap.enabled = false;
      renderer.setPixelRatio(getTargetPixelRatio(quality));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;

      buildBatchedCampusBlocks();
      buildBatchedWater();
      buildInstancedLivingProps();
      buildArchitecturalTrees();
      applyLighting(atmosphere);

      if (quality !== "performance") {
        ensureLandmarksLoaded();
      }
      if (typeof document !== "undefined") {
        document.addEventListener("visibilitychange", handleVisibilityChange);
      }
      syncAnimationLoop();
    },

    render(_gl, options) {
      const explorerActive = Boolean(explorerState?.active && explorerPosTarget);
      if (!renderer || disposed || contextLost || (!visible && !explorerActive)) return;

      const currentZoom = mapInstance?.getZoom() ?? 16;
      const isUltra = quality === "ultra";
      const isPerformance = quality === "performance";

      // Tiered zoom LOD visibility (respecting 3D architecture toggle while keeping live avatar visible)
      const minLandmarkZoom = isUltra ? 14.5 : quality === "balanced" ? 15.5 : 99;
      const showLandmarks = visible && !isPerformance && currentZoom >= minLandmarkZoom;
      landmarksGroup.visible = showLandmarks;
      treesGroup.visible = visible && !isPerformance && currentZoom >= 14.2;
      waterGroup.visible = visible && !isPerformance;
      livingGroup.visible = visible && isUltra && currentZoom >= 14.8;
      batchedBuildingsGroup.visible = visible;
      if (buildingEdgesMesh) {
        buildingEdgesMesh.visible = visible && isUltra;
      }

      const needsTick = (visible && isUltra && livingGroup.visible) || explorerActive;
      let dt = 0.016;

      if (needsTick) {
        const now = performance.now();
        dt = lastFrameTs
          ? Math.min((now - lastFrameTs) / 1000, 0.1)
          : 0.016;
        lastFrameTs = now;
      } else {
        lastFrameTs = 0;
      }

      if (visible && isUltra && livingGroup.visible) {
        elapsed += dt;
        waterUniforms.uTime.value = elapsed;
        treeUniforms.uTime.value = elapsed;
        syncLivingInstances(dt, elapsed);
      }

      // Smooth GPS interpolation & 3D cat-eared stickman animation
      explorerGroup.visible = explorerActive;
      if (explorerActive && explorerPosTarget && explorerRig) {
        explorerElapsed += dt;
        if (!explorerPosCurrent) {
          explorerPosCurrent = explorerPosTarget.clone();
        } else {
          const lerpAlpha = Math.min(1, dt * 6.5);
          explorerPosCurrent.lerp(explorerPosTarget, lerpAlpha);
        }

        const distRemaining = explorerPosCurrent.distanceTo(explorerPosTarget);
        const reportedSpeed = explorerState?.speed ?? 0;
        const effectiveSpeed =
          distRemaining > 0.35 ? Math.max(reportedSpeed, 1.4) : reportedSpeed;

        // Shortest-angle heading interpolation
        const angleDiff =
          ((explorerHeadingTarget - explorerHeadingCurrent + Math.PI * 3) %
            (Math.PI * 2)) -
          Math.PI;
        explorerHeadingCurrent += angleDiff * Math.min(1, dt * 7);

        explorerGroup.position.set(
          explorerPosCurrent.x,
          0,
          explorerPosCurrent.z
        );
        explorerRig.group.rotation.y = explorerHeadingCurrent;
        animateExplorerRig(explorerRig, explorerElapsed, effectiveSpeed);
        if (radarRing) {
          radarRing.uniforms.uTime.value = explorerElapsed;
        }
      }

      const m = new THREE.Matrix4().fromArray(
        options.defaultProjectionData.mainMatrix as number[]
      );
      camera.projectionMatrix = _projMatrix.copy(m).multiply(modelTransform);

      // Per-landmark frustum culling against active camera projection
      if (showLandmarks && landmarkEntries.length > 0) {
        _frustum.setFromProjectionMatrix(camera.projectionMatrix);
        for (const entry of landmarkEntries) {
          const inFrustum = _frustum.intersectsSphere(entry.boundingSphere);
          entry.root.visible = inFrustum;
          if (entry.shadow) {
            entry.shadow.visible = inFrustum;
          }
        }
      }

      renderer.resetState();
      renderer.render(scene, camera);
      // No unconditional triggerRepaint() here — zero idle render loop when stationary
    },

    onRemove() {
      disposed = true;
      stopAnimationLoop();
      for (const timerId of deferredTimers) {
        window.clearTimeout(timerId);
      }
      deferredTimers.length = 0;
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", handleVisibilityChange);
      }

      disposeObject3D(scene);
      contactShadowUnitGeo.dispose();
      contactShadowMat.dispose();
      dracoLoader.dispose();
      THREE.Cache.clear();
      scene.clear();

      landmarkEntries.length = 0;
      carTracks.length = 0;
      busTracks.length = 0;
      walkerTracks.length = 0;
      explorerRig = null;
      radarRing = null;
      explorerPosCurrent = null;
      explorerPosTarget = null;
      renderer?.renderLists?.dispose();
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
      if (renderer) {
        renderer.setPixelRatio(getTargetPixelRatio(mode));
      }
      if (mode === "performance") {
        disposeLandmarks();
      } else {
        ensureLandmarksLoaded();
      }
      applyLighting(atmosphere);
      syncAnimationLoop();
      mapInstance?.triggerRepaint();
    },
    setVisible: (v) => {
      visible = v;
      syncAnimationLoop();
      mapInstance?.triggerRepaint();
    },
    handleContextLost: () => {
      contextLost = true;
      stopAnimationLoop();
    },
    setExplorerState: (nextState) => {
      explorerState = nextState;
      if (!nextState || !nextState.active) {
        explorerGroup.visible = false;
        explorerPosCurrent = null;
        explorerPosTarget = null;
        syncAnimationLoop();
        mapInstance?.triggerRepaint();
        return;
      }

      const nextTarget = toLocal(nextState.lng, nextState.lat, 0);
      if (
        nextState.heading !== null &&
        Number.isFinite(nextState.heading)
      ) {
        const rad = (nextState.heading * Math.PI) / 180;
        explorerHeadingTarget = Math.atan2(Math.sin(rad), -Math.cos(rad));
      } else if (explorerPosTarget) {
        const dx = nextTarget.x - explorerPosTarget.x;
        const dz = nextTarget.z - explorerPosTarget.z;
        if (dx * dx + dz * dz > 0.25) {
          explorerHeadingTarget = Math.atan2(dx, dz);
        }
      }

      explorerPosTarget = nextTarget;
      ensureExplorerAvatarMesh(nextState.gender);
      explorerGroup.visible = true;
      syncAnimationLoop();
      mapInstance?.triggerRepaint();
    },
  };
}
