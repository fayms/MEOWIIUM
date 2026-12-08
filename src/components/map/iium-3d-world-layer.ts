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
import type { AtmosphereMode } from "./iium-cat-map";

export type LivingQualityMode = "full" | "lite";

interface LandmarkSpec {
  id: string;
  url: string;
  lng: number;
  lat: number;
  rotY: number;
  scale: number;
}

// Clean, non-clipping standalone 3D landmarks aligned to exact OSM positions.
// Surrounding academic buildings & Mahallahs use exact real-world OSM 3D footprints (zero z-fighting).
const IIUM_LANDMARKS: LandmarkSpec[] = [
  {
    id: "shas-mosque",
    url: "/models/shas-mosque.glb",
    lng: 101.734875,
    lat: 3.251385,
    rotY: -0.32,
    scale: 1.0,
  },
  {
    id: "rectory-stairs",
    url: "/models/rectory-stairs.glb",
    lng: 101.73452,
    lat: 3.25042,
    rotY: -0.32,
    scale: 0.92,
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
  },
  {
    id: "sport-complex-pool",
    url: "/models/sport-complex-pool.glb",
    lng: 101.74045,
    lat: 3.25026,
    rotY: -0.4,
    scale: 0.95,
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
  },
  {
    id: "iium-educare",
    url: "/models/iium-educare.glb",
    lng: 101.74115,
    lat: 3.25335,
    rotY: -0.25,
    scale: 0.95,
  },
  {
    id: "tempua-nest",
    url: "/models/tempua-nest.glb",
    lng: 101.73025,
    lat: 3.2506,
    rotY: 0.2,
    scale: 0.9,
  },
  {
    id: "kaed",
    url: "/models/kaed.glb",
    lng: 101.73114,
    lat: 3.25178,
    rotY: -0.29,
    scale: 1.0,
  },
];

// 17 Mahallah residential quad clusters (reusing one cached mahallah-quad.glb)
const MAHALLAH_QUADS: Array<{ name: string; lng: number; lat: number; rotY: number; scale: number }> = [
  // North & Lake Maryam Female Mahallah belt
  { name: "Maryam", lng: 101.73815, lat: 3.25545, rotY: -0.25, scale: 0.9 },
  { name: "Salahuddin", lng: 101.73885, lat: 3.25465, rotY: -0.35, scale: 0.92 },
  { name: "Nusaibah", lng: 101.73765, lat: 3.25355, rotY: -0.22, scale: 0.9 },
  { name: "Sumayyah", lng: 101.73665, lat: 3.25435, rotY: -0.18, scale: 0.88 },
  { name: "Hafsa", lng: 101.73575, lat: 3.25485, rotY: -0.15, scale: 0.88 },
  { name: "Halimatus Saadiyah", lng: 101.73475, lat: 3.25545, rotY: -0.12, scale: 0.88 },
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

export interface Iium3DWorldController {
  layer: maplibregl.CustomLayerInterface;
  setAtmosphere: (mode: AtmosphereMode) => void;
  setQuality: (mode: LivingQualityMode) => void;
  setVisible: (visible: boolean) => void;
  syncTerrain: () => void;
}

export function createIium3DWorldLayer(
  initialAtmosphere: AtmosphereMode = "day",
  initialQuality: LivingQualityMode = "full"
): Iium3DWorldController {
  const origin = maplibregl.MercatorCoordinate.fromLngLat(IIUM_CENTER, 0);
  const meterScale = origin.meterInMercatorCoordinateUnits();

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

  const terrainBoundItems: Array<{
    obj: THREE.Object3D;
    lng: number;
    lat: number;
    yOffset: number;
  }> = [];

  const registerTerrainObject = (
    obj: THREE.Object3D,
    lng: number,
    lat: number,
    yOffset = 0
  ) => {
    obj.position.y = getTerrainElev(lng, lat) + yOffset;
    terrainBoundItems.push({ obj, lng, lat, yOffset });
  };

  const rebuildTerrainBoundGeometries = () => {
    for (const item of terrainBoundItems) {
      item.obj.position.y = getTerrainElev(item.lng, item.lat) + item.yOffset;
    }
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
    // Snap all TopoExport-style instanced trees & contact shadows to live terrain
    if (treeRecords.length > 0) {
      for (const rec of treeRecords) {
        const pos = toLocal(rec.lng, rec.lat, 0);
        _dummy.position.set(pos.x, pos.y, pos.z);
        _dummy.rotation.set(0, rec.rotY, 0);
        _dummy.scale.set(rec.scaleX, rec.scaleY, rec.scaleX);
        _dummy.updateMatrix();
        const batch = treeBatches[rec.kind];
        batch.trunk?.setMatrixAt(rec.batchIndex, _dummy.matrix);
        batch.canopy?.setMatrixAt(rec.batchIndex, _dummy.matrix);

        if (treeShadowMesh) {
          _dummy.position.set(pos.x, pos.y + 0.14, pos.z);
          _dummy.rotation.set(0, 0, 0);
          _dummy.scale.set(rec.shadowRadius, 1, rec.shadowRadius);
          _dummy.updateMatrix();
          treeShadowMesh.setMatrixAt(rec.shadowIndex, _dummy.matrix);
        }
      }
      for (const k of ["canopy", "park", "palm"] as TreeArchetype[]) {
        if (treeBatches[k].trunk) treeBatches[k].trunk!.instanceMatrix.needsUpdate = true;
        if (treeBatches[k].canopy) treeBatches[k].canopy!.instanceMatrix.needsUpdate = true;
      }
      if (treeShadowMesh) treeShadowMesh.instanceMatrix.needsUpdate = true;
    }
    mapInstance?.triggerRepaint();
  };

  let atmosphere: AtmosphereMode = initialAtmosphere;
  let quality: LivingQualityMode = initialQuality;
  let visible = true;
  let mapInstance: maplibregl.Map | null = null;

  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  let renderer: THREE.WebGLRenderer | null = null;

  // Crisp architectural sunlight + sky/bounce lighting + warm rim light
  const hemiLight = new THREE.HemisphereLight(0xf0f8ff, 0x9e9585, 0.95);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff4df, 1.45);
  sunLight.position.set(220, 310, 140);
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.55);
  fillLight.position.set(-190, 160, -150);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xfef3c7, 0.42);
  rimLight.position.set(-120, 90, 220);
  scene.add(rimLight);

  const landmarksGroup = new THREE.Group();
  const livingGroup = new THREE.Group();
  const treesGroup = new THREE.Group();
  scene.add(landmarksGroup);
  scene.add(livingGroup);
  scene.add(treesGroup);

  const vehicles: MovingVehicle[] = [];
  const walkers: MovingWalker[] = [];
  const treeUniforms = { uTime: { value: 0 } };
  const treeRecords: TreeInstanceRecord[] = [];
  const treeBatches: Record<
    TreeArchetype,
    { trunk: THREE.InstancedMesh | null; canopy: THREE.InstancedMesh | null }
  > = {
    canopy: { trunk: null, canopy: null },
    park: { trunk: null, canopy: null },
    palm: { trunk: null, canopy: null },
  };
  let treeShadowMesh: THREE.InstancedMesh | null = null;
  const _dummy = new THREE.Object3D();
  const riverMeshes: Array<{
    mesh: THREE.Mesh;
    sampleLngLats: Array<[number, number]>;
  }> = [];
  const lakeMeshes: Array<{ mesh: THREE.Mesh; lng: number; lat: number }> = [];
  const waterUniforms = {
    uTime: { value: 0 },
    uBaseColor: { value: new THREE.Color("#7bc6e4") },
    uCrestColor: { value: new THREE.Color("#e6f9ff") },
  };

  const applyLighting = (mode: AtmosphereMode) => {
    atmosphere = mode;
    if (mode === "day") {
      hemiLight.color.setHex(0xfffdf8);
      hemiLight.groundColor.setHex(0xd6cfc2);
      hemiLight.intensity = 1.05;
      sunLight.color.setHex(0xfff7e6);
      sunLight.intensity = 1.22;
      waterUniforms.uBaseColor.value.set("#7bc6e4");
      waterUniforms.uCrestColor.value.set("#e6f9ff");
    } else if (mode === "golden") {
      hemiLight.color.setHex(0xffe0b2);
      hemiLight.groundColor.setHex(0xc4a484);
      hemiLight.intensity = 0.92;
      sunLight.color.setHex(0xffb74d);
      sunLight.intensity = 1.35;
      waterUniforms.uBaseColor.value.set("#6faac9");
      waterUniforms.uCrestColor.value.set("#ffecd1");
    } else {
      hemiLight.color.setHex(0x64748b);
      hemiLight.groundColor.setHex(0x0f172a);
      hemiLight.intensity = 0.65;
      sunLight.color.setHex(0x93c5fd);
      sunLight.intensity = 0.72;
      waterUniforms.uBaseColor.value.set("#143b59");
      waterUniforms.uCrestColor.value.set("#38bdf8");
    }
    mapInstance?.triggerRepaint();
  };

  // Stylized Ghibli / Wind Waker–inspired animated river shader along real OSM Sungai Batang Pusu & Sungai Pusu
  const buildMovingWater = () => {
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

        // Compact 2D hash & smooth value noise for organic stylized caustics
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
          // Cross-river bank distance (0 at banks, 1 at center)
          float centerDist = 1.0 - abs(vUv.y - 0.5) * 2.0;

          // Two counter-drifting downstream caustic layers (Ghibli / Wind Waker style)
          vec2 flow1 = vec2(vUv.x * 2.2 - uTime * 0.65, vUv.y * 3.8 + sin(vUv.x * 1.4 - uTime * 0.9) * 0.25);
          vec2 flow2 = vec2(vUv.x * 3.6 - uTime * 0.95, vUv.y * 5.2 - cos(vUv.x * 1.8 - uTime * 0.7) * 0.22);
          float n1 = noise(flow1);
          float n2 = noise(flow2);
          float caustic = smoothstep(0.62, 0.88, (n1 + n2) * 0.5);

          // Flowing current streaks along the center channel
          float streak = smoothstep(0.76, 0.96, sin(vUv.x * 9.0 - uTime * 2.6 + n1 * 4.0) * 0.5 + 0.5);

          // Organic wavy shoreline foam hugging both riverbanks
          float bankWave = sin(vUv.x * 6.5 - uTime * 1.8) * 0.045 + (n1 - 0.5) * 0.05;
          float foamEdge = smoothstep(0.32 + bankWave, 0.14 + bankWave, centerDist) * smoothstep(0.0, 0.08, centerDist);

          // Sunlight sparkle glints dancing on the moving current
          float glint = smoothstep(0.84, 0.98, noise(vec2(vUv.x * 7.0 - uTime * 1.4, vUv.y * 10.0 + uTime * 0.5)));

          // Shallow aqua near banks -> rich deep cerulean-teal in center
          vec3 deepCol = uBaseColor * 0.74;
          vec3 shallowCol = mix(uBaseColor, uCrestColor, 0.42);
          vec3 waterCol = mix(shallowCol, deepCol, smoothstep(0.15, 0.85, centerDist));

          // Composite caustics, current streaks, shoreline foam & sparkles
          waterCol = mix(waterCol, uCrestColor, caustic * 0.42 + streak * 0.22);
          waterCol = mix(waterCol, vec3(0.97, 0.99, 1.0), foamEdge * 0.72 + glint * 0.65);

          float alpha = smoothstep(0.0, 0.12, centerDist) * 0.92;
          gl_FragColor = vec4(waterCol, alpha);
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
        // Physical meter-based UV along river length (1 UV unit = 24m)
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
      livingGroup.add(rMesh);
      riverMeshes.push({ mesh: rMesh, sampleLngLats });
    }

    // Live animated campus lakes rendered from EXACT real OSM lake polygons (zero overflow onto land)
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
          float glint = smoothstep(0.84, 0.98, noise(vec2(uv.x * 6.0 - uTime * 0.9, uv.y * 6.0 + uTime * 0.6)));
          vec3 col = mix(uBaseColor * 0.82, uCrestColor, caustic * 0.44 + ripple * 0.14);
          col = mix(col, vec3(0.97, 0.99, 1.0), glint * 0.62);
          gl_FragColor = vec4(col, 0.88);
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
      livingGroup.add(mesh);
      lakeMeshes.push({ mesh, lng: cx, lat: cy });
    }
  };

  // Real OSM one-way roads with moderate-speed cars & IIUM shuttle buses
  const buildTraffic = () => {
    const carColors = [
      0xf8fafc,
      0xe2e8f0,
      0x64748b,
      0xd97706,
      0x0f766e,
      0xe11d48,
    ];
    const wheelMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.9,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.25,
    });

    const createCar = (colorHex: number) => {
      const g = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness: 0.45,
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
        color: 0xffffff,
        roughness: 0.4,
      });
      const tealMat = new THREE.MeshStandardMaterial({
        color: 0x0f766e,
        roughness: 0.38,
      });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        roughness: 0.35,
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
      const isClosedLoop =
        pts[0].distanceTo(pts[pts.length - 1]) < 25;
      const curve = new THREE.CatmullRomCurve3(pts, isClosedLoop, "centripetal");
      const lengthMeters = Math.max(80, curve.getLength());

      // Main Al-Jamiah Road one-way loop gets 3 IIUM buses + 9 cars
      // Secondary campus roads get 1-3 cars (strictly one-way flow)
      const isMainLoop = road.name === "Al-Jamiah Road" && lengthMeters > 1200;
      const busCount = isMainLoop ? 3 : road.name === "Jalan Sungai Pusu" ? 1 : 0;
      const carCount = isMainLoop
        ? 9
        : Math.max(1, Math.min(3, Math.floor(lengthMeters / 220)));

      for (let b = 0; b < busCount; b++) {
        const bus = createIiumBus();
        livingGroup.add(bus);
        vehicles.push({
          mesh: bus,
          curve,
          lngLatPoints: road.points,
          isClosedLoop,
          lengthMeters,
          progress: (b / Math.max(1, busCount) + 0.05) % 1,
          // Moderate campus bus speed: ~6.0 m/s (~22 km/h)
          speedMetersPerSec: 5.8 + (b % 2) * 0.6,
        });
      }

      for (let i = 0; i < carCount; i++) {
        const car = createCar(carColors[(i + rIdx * 2) % carColors.length]);
        livingGroup.add(car);
        vehicles.push({
          mesh: car,
          curve,
          lngLatPoints: road.points,
          isClosedLoop,
          lengthMeters,
          progress: (i / carCount + 0.14) % 1,
          // Moderate campus car speed: ~7.5 - 9.2 m/s (~27 - 33 km/h)
          speedMetersPerSec: 7.5 + ((i + rIdx) % 4) * 0.45,
        });
      }
    });
  };

  // Walking campus students at natural walking pace (~1.5 m/s)
  const buildWalkers = () => {
    const shirtColors = [
      0x0f766e,
      0xea580c,
      0x2563eb,
      0x9333ea,
      0xe11d48,
      0x334155,
    ];
    const headMat = new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      roughness: 0.7,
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
          roughness: 0.75,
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
        livingGroup.add(g);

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

  // TopoExport-inspired architectural 3D trees (instanced multi-lobe faceted canopies + Royal Palms + GPU wind/AO shader)
  const buildArchitecturalTrees = () => {
    // Helper: create an organically faceted low-poly foliage lobe (architectural maquette look)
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
        // Subtle deterministic organic irregularity so silhouettes feel natural, never spherical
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
      // Strip UVs if inconsistent before merging
      if (nonIdx.getAttribute("uv")) nonIdx.deleteAttribute("uv");
      return nonIdx;
    };

    // --- Archetype 1: Broad Tropical Rain Tree / Angsana ("canopy") ---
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

    const canopyFoliageGeo = mergeGeometries(
      [
        makeOrganicLobe(3.15, 1, 1.22, 0.76, 1.18, 0.0, 5.7, 0.0, 1.1),
        makeOrganicLobe(2.35, 1, 1.12, 0.74, 1.05, -2.0, 4.9, 0.75, 2.3),
        makeOrganicLobe(2.25, 1, 1.08, 0.72, 1.12, 1.95, 5.05, -0.65, 3.7),
        makeOrganicLobe(2.05, 1, 1.05, 0.75, 1.05, 0.35, 4.85, 1.85, 5.1),
        makeOrganicLobe(1.95, 1, 1.08, 0.74, 1.02, -0.55, 5.0, -1.75, 6.4),
      ].map(prepGeo),
      false
    )!;

    // --- Archetype 2: TopoExport Sculptural Cluster Tree ("park") ---
    const parkTrunkGeo = prepGeo(
      new THREE.CylinderGeometry(0.24, 0.42, 3.2, 6).translate(0, 1.6, 0)
    );
    const parkFoliageGeo = mergeGeometries(
      [
        makeOrganicLobe(2.45, 1, 1.02, 1.08, 1.0, 0.0, 5.4, 0.0, 7.2),
        makeOrganicLobe(1.85, 1, 1.04, 0.92, 0.98, -1.35, 4.45, 0.6, 8.6),
        makeOrganicLobe(1.75, 1, 0.98, 0.95, 1.04, 1.25, 4.6, -0.55, 9.9),
      ].map(prepGeo),
      false
    )!;

    // --- Archetype 3: IIUM Royal Palm ("palm") ---
    const palmTrunkParts: THREE.BufferGeometry[] = [];
    const pLow = new THREE.CylinderGeometry(0.28, 0.42, 3.8, 7).translate(0, 1.9, 0);
    const pHigh = new THREE.CylinderGeometry(0.18, 0.28, 4.4, 7).translate(0.12, 5.9, 0);
    const pCrownShaft = new THREE.CylinderGeometry(0.22, 0.2, 1.15, 7).translate(0.18, 8.45, 0);
    palmTrunkParts.push(prepGeo(pLow), prepGeo(pHigh), prepGeo(pCrownShaft));
    const palmTrunkGeo = mergeGeometries(palmTrunkParts, false)!;

    const palmFrondParts: THREE.BufferGeometry[] = [];
    const frondCount = 7;
    for (let f = 0; f < frondCount; f++) {
      const ang = (f / frondCount) * Math.PI * 2;
      // Arching diamond frond blade (inner rise + outer droop)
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
    const palmCrownCap = makeOrganicLobe(0.68, 0, 1.0, 0.85, 1.0, 0.18, 9.2, 0, 11.3);
    palmFrondParts.push(prepGeo(palmCrownCap));
    const palmFoliageGeo = mergeGeometries(palmFrondParts, false)!;

    // Architectural materials with custom GPU wind sway + vertical AO + sunlit crown sheen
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
            `// TopoExport-style vertical canopy AO + soft warm sunlit crown highlight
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

    // Deterministic RNG for organic TopoExport-style clustering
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
      0x2f684a, // Deep Gombak Forest Emerald
      0x437c5b, // Architectural Sage
      0x568f66, // Sunlit Olive-Mint
      0x3a7251, // Tropical Moss
      0x2a5b44, // Rich Canopy Teal-Green
      0x62966a, // Soft Maquette Pistachio
    ];
    const palmPalette = [0x3d7f4b, 0x4c8e56, 0x346f43];

    const candidates: Candidate[] = [];

    // 1. Real OSM greenery anchors + tight organic companion clusters (staying inside real park/forest zones)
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

      // Add 2 organic companion trees clustered closely around each real OSM greenery anchor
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

    // 2. Curated IIUM Royal Palms along the river promenade, SHAS Mosque courtyard, Main Gate & Lake Maryam
    const royalPalmCoords: Array<[number, number]> = [
      // SHAS Mosque & IIUM Fountain Promenade
      [101.73475, 3.25008],
      [101.73495, 3.25002],
      [101.73515, 3.25005],
      [101.73538, 3.25012],
      [101.73562, 3.25018],
      [101.73608, 3.25028],
      [101.73412, 3.25042],
      [101.73422, 3.25062],
      [101.7349, 3.25065],
      // IIUM Main Gate entrance avenue
      [101.73332, 3.24865],
      [101.73348, 3.24852],
      [101.73375, 3.24898],
      [101.73392, 3.24912],
      [101.73322, 3.24892],
      [101.73368, 3.24868],
      // Lake Maryam scenic waterfront
      [101.73712, 3.25845],
      [101.73715, 3.25892],
      [101.7372, 3.2593],
      [101.73885, 3.25905],
      [101.73895, 3.25945],
      [101.73862, 3.25865],
      // KAED & Dar Al-Hikmah Library courtyards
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

    // Partition candidates by archetype for InstancedMesh creation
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

    // Single InstancedMesh for soft ground contact shadows beneath every tree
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
          float a = smoothstep(1.0, 0.12, d) * 0.24;
          gl_FragColor = vec4(0.05, 0.11, 0.08, a);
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
      canopyInst.instanceMatrix.needsUpdate = true;
      if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;

      treesGroup.add(trunkInst, canopyInst);
      treeBatches[kind] = { trunk: trunkInst, canopy: canopyInst };
    }
    treeShadowMesh.instanceMatrix.needsUpdate = true;
  };

  // Soft ground contact-shadow shader for grounding 3D landmarks cleanly onto the map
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
        float a = smoothstep(1.0, 0.18, d) * 0.28;
        gl_FragColor = vec4(0.06, 0.10, 0.12, a);
      }
    `,
  });

  // Enhance loaded Blender .glb materials with subtle architectural height-AO & warm rim sheen
  const enhanceLandmarkShaders = (model: THREE.Object3D) => {
    model.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const mats = Array.isArray(mesh.material)
          ? mesh.material
          : [mesh.material];
        for (const m of mats) {
          if (m instanceof THREE.MeshStandardMaterial) {
            m.envMapIntensity = 1.15;
            m.onBeforeCompile = (shader) => {
              shader.vertexShader = shader.vertexShader
                .replace(
                  "#include <common>",
                  "#include <common>\nvarying float vElevY;\nvarying vec3 vWorldNorm;"
                )
                .replace(
                  "#include <begin_vertex>",
                  "#include <begin_vertex>\nvElevY = position.y;\nvWorldNorm = normalize(mat3(modelMatrix) * normal);"
                );
              shader.fragmentShader = shader.fragmentShader
                .replace(
                  "#include <common>",
                  "#include <common>\nvarying float vElevY;\nvarying vec3 vWorldNorm;"
                )
                .replace(
                  "#include <dithering_fragment>",
                  `
                  // Subtle vertical ambient occlusion + sky-facing architectural sheen
                  float groundAo = smoothstep(-0.5, 4.5, vElevY) * 0.16 + 0.84;
                  float skyLift = clamp(vWorldNorm.y, 0.0, 1.0) * 0.08;
                  gl_FragColor.rgb = gl_FragColor.rgb * groundAo + vec3(skyLift * 0.9, skyLift * 0.96, skyLift);
                  #include <dithering_fragment>
                  `
                );
            };
            m.needsUpdate = true;
          }
        }
      }
    });
  };

  let disposed = false;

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
        if (renderable.geometry && !disposedGeometries.has(renderable.geometry)) {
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

  // Load sculpted Blender .glb landmarks + cloned Mahallah residential quads
  const loadBlenderLandmarks = () => {
    const loader = new GLTFLoader();
    for (const spec of IIUM_LANDMARKS) {
      loader.load(
        spec.url,
        (gltf) => {
          if (disposed) {
            disposeObject3D(gltf.scene);
            return;
          }
          const model = gltf.scene;
          enhanceLandmarkShaders(model);
          const pos = toLocal(spec.lng, spec.lat, 0.2);
          model.position.set(pos.x, pos.y, pos.z);
          model.rotation.y = spec.rotY;
          model.scale.setScalar(spec.scale);
          landmarksGroup.add(model);
          registerTerrainObject(model, spec.lng, spec.lat, 0.2);

          // Ground contact shadow beneath landmark
          const bbox = new THREE.Box3().setFromObject(model);
          const size = new THREE.Vector3();
          bbox.getSize(size);
          const shadowGeo = new THREE.PlaneGeometry(
            Math.max(18, size.x * 1.18),
            Math.max(18, size.z * 1.18)
          );
          shadowGeo.rotateX(-Math.PI / 2);
          const shadowMesh = new THREE.Mesh(shadowGeo, contactShadowMat);
          shadowMesh.position.set(pos.x, pos.y - 0.02, pos.z);
          landmarksGroup.add(shadowMesh);
          registerTerrainObject(shadowMesh, spec.lng, spec.lat, 0.18);

          mapInstance?.triggerRepaint();
        },
        undefined,
        (err) => {
          if (!disposed) {
            console.warn(`Failed to load Blender landmark ${spec.id}:`, err);
          }
        }
      );
    }

    // Load mahallah-quad.glb once and clone cleanly across all 17 Mahallah clusters
    loader.load(
      "/models/mahallah-quad.glb",
      (gltf) => {
        if (disposed) {
          disposeObject3D(gltf.scene);
          return;
        }
        enhanceLandmarkShaders(gltf.scene);
        for (const mq of MAHALLAH_QUADS) {
          const clone = gltf.scene.clone(true);
          const pos = toLocal(mq.lng, mq.lat, 0.2);
          clone.position.set(pos.x, pos.y, pos.z);
          clone.rotation.y = mq.rotY;
          clone.scale.setScalar(mq.scale);
          landmarksGroup.add(clone);
          registerTerrainObject(clone, mq.lng, mq.lat, 0.2);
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
  };

  let lastFrameTs = 0;
  let elapsed = 0;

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
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;

      buildMovingWater();
      buildTraffic();
      buildWalkers();
      buildArchitecturalTrees();
      loadBlenderLandmarks();
      applyLighting(atmosphere);
    },

    render(_gl, options) {
      if (!renderer || !visible) return;

      const now = performance.now();
      const dt = lastFrameTs ? Math.min((now - lastFrameTs) / 1000, 0.1) : 0.016;
      lastFrameTs = now;

      const isFull = quality === "full";
      livingGroup.visible = isFull;

      if (isFull) {
        elapsed += dt;
        waterUniforms.uTime.value = elapsed;

        // One-way moderate-speed vehicles strictly following real OSM road curves on 3D terrain
        for (const v of vehicles) {
          v.progress = (v.progress + (v.speedMetersPerSec / v.lengthMeters) * dt) % 1;
          const pos = v.curve.getPointAt(v.progress);
          const tan = v.curve.getTangentAt(v.progress);
          v.mesh.position.set(pos.x, pos.y, pos.z);
          v.mesh.rotation.y = Math.atan2(tan.x, tan.z);
        }

        // Walking students (natural walking pace on 3D terrain)
        for (const w of walkers) {
          w.progress = (w.progress + (w.speedMetersPerSec / w.lengthMeters) * dt) % 2;
          const t = w.progress <= 1 ? w.progress : 2 - w.progress;
          const pos = w.curve.getPointAt(t);
          const bob = Math.abs(Math.sin(elapsed * 5.8 + w.bobPhase)) * 0.32;
          w.mesh.position.set(pos.x, pos.y + bob, pos.z);
        }

        // Gentle GPU wind wave across all instanced architectural trees
        treeUniforms.uTime.value = elapsed;
      }

      const m = new THREE.Matrix4().fromArray(
        options.defaultProjectionData.mainMatrix as number[]
      );
      camera.projectionMatrix = m.multiply(modelTransform);

      renderer.resetState();
      renderer.render(scene, camera);

      if (isFull) {
        mapInstance?.triggerRepaint();
      }
    },

    onRemove() {
      disposed = true;
      disposeObject3D(scene);
      contactShadowMat.dispose();
      scene.clear();
      vehicles.length = 0;
      walkers.length = 0;
      terrainBoundItems.length = 0;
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
      mapInstance?.triggerRepaint();
    },
    setVisible: (v) => {
      visible = v;
      mapInstance?.triggerRepaint();
    },
    syncTerrain: rebuildTerrainBoundGeometries,
  };
}
