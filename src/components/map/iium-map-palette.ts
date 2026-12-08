export type AtmosphereMode = "morning" | "day" | "golden" | "night";
export type ZoomTier = "near" | "mid" | "far";

export interface AtmospherePalette {
  label: string;
  bg: string;
  grass: string;
  wood: string;
  landuse: string;
  road: string;
  roadCasing: string;
  footpath: string;
  water: string;
  waterCrest: string;
  wall0: string;
  wall10: string;
  wall20: string;
  wall35: string;
  roofTeal: string;
  roofTerracotta: string;
  sky: string;
  horizon: string;
  fog: string;
  sunColor: string;
  sunIntensity: number;
  sunPosition: [number, number, number];
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  fillColor: string;
  fillIntensity: number;
  rimColor: string | null;
  rimIntensity: number;
  mapLightPosition: [number, number, number];
  mapLightIntensity: number;
  uLift: number;
  windowEmissiveIntensity: number;
  shadowAlpha: number;
  shadowStretch: number;
  hillshade: {
    exaggeration: number;
    shadowColor: string;
    highlightColor: string;
    accentColor: string;
    illuminationDirection: number;
  };
}

export const PALETTE = {
  atmospheres: {
    morning: {
      label: "Morning",
      bg: "#e6ead9",
      grass: "#bcdcb4",
      wood: "#98c4a2",
      landuse: "#ecebdc",
      road: "#faf4e8",
      roadCasing: "#ddd3c0",
      footpath: "#f1e7d2",
      water: "#82cbdc",
      waterCrest: "#effaf8",
      wall0: "#fbf4e9",
      wall10: "#f4ead9",
      wall20: "#ebe1d1",
      wall35: "#e0d6c6",
      roofTeal: "#62bdb5",
      roofTerracotta: "#e6bca2",
      sky: "#c4e0f5",
      horizon: "#fbecdd",
      fog: "#fbecdd",
      sunColor: "#ffe3bd",
      sunIntensity: 1.7,
      sunPosition: [348, 188, 61],
      hemiSky: "#e4f1ff",
      hemiGround: "#c9c3ac",
      hemiIntensity: 1.35,
      fillColor: "#a9c8f5",
      fillIntensity: 0.4,
      rimColor: null,
      rimIntensity: 0,
      mapLightPosition: [1.3, 100, 62],
      mapLightIntensity: 0.35,
      uLift: 1.0,
      windowEmissiveIntensity: 0,
      shadowAlpha: 0.2,
      shadowStretch: 1.0,
      hillshade: {
        exaggeration: 0.48,
        shadowColor: "#657463",
        highlightColor: "#fff8eb",
        accentColor: "#7b8f77",
        illuminationDirection: 100,
      },
    },
    day: {
      label: "Midday",
      bg: "#e4ead6",
      grass: "#b5dcae",
      wood: "#8fc29a",
      landuse: "#eae8d8",
      road: "#f7f1e3",
      roadCasing: "#d9ceb8",
      footpath: "#efe4cc",
      water: "#6fc3df",
      waterCrest: "#e6f9ff",
      wall0: "#f8f3e8",
      wall10: "#f1e8d8",
      wall20: "#e7dfd3",
      wall35: "#ddd2c0",
      roofTeal: "#55b8b1",
      roofTerracotta: "#dfad90",
      sky: "#a9d5f5",
      horizon: "#e8f1e6",
      fog: "#e8f1e6",
      sunColor: "#fff4e0",
      sunIntensity: 1.7,
      sunPosition: [136, 339, 162],
      hemiSky: "#eef6ff",
      hemiGround: "#cfcab2",
      hemiIntensity: 1.35,
      fillColor: "#b4d0f5",
      fillIntensity: 0.35,
      rimColor: null,
      rimIntensity: 0,
      mapLightPosition: [1.3, 140, 32],
      mapLightIntensity: 0.35,
      uLift: 1.0,
      windowEmissiveIntensity: 0,
      shadowAlpha: 0.24,
      shadowStretch: 1.0,
      hillshade: {
        exaggeration: 0.52,
        shadowColor: "#5e6e5c",
        highlightColor: "#ffffff",
        accentColor: "#7b8f77",
        illuminationDirection: 140,
      },
    },
    golden: {
      label: "Sunset",
      bg: "#eadfca",
      grass: "#c3cf9c",
      wood: "#93ac7c",
      landuse: "#eedfc8",
      road: "#f8e6cc",
      roadCasing: "#d6bb98",
      footpath: "#efd9b6",
      water: "#7fb3c4",
      waterCrest: "#ffe3bd",
      wall0: "#f9e3c8",
      wall10: "#f1d3b4",
      wall20: "#e6c1a6",
      wall35: "#d6b0a0",
      roofTeal: "#4fa39a",
      roofTerracotta: "#d9946f",
      sky: "#f2a877",
      horizon: "#fbd9b0",
      fog: "#fbd9b0",
      sunColor: "#ffb866",
      sunIntensity: 1.9,
      sunPosition: [-380, 124, 0],
      hemiSky: "#d9c8f0",
      hemiGround: "#c79a78",
      hemiIntensity: 1.15,
      fillColor: "#8f8fd6",
      fillIntensity: 0.55,
      rimColor: "#ffd9a8",
      rimIntensity: 0.3,
      mapLightPosition: [1.3, 270, 56],
      mapLightIntensity: 0.38,
      uLift: 0.6,
      windowEmissiveIntensity: 0.25,
      shadowAlpha: 0.28,
      shadowStretch: 1.6,
      hillshade: {
        exaggeration: 0.55,
        shadowColor: "#6e5f58",
        highlightColor: "#ffe5c4",
        accentColor: "#8c7a6b",
        illuminationDirection: 270,
      },
    },
    night: {
      label: "Night",
      bg: "#17233a",
      grass: "#1d3a38",
      wood: "#163031",
      landuse: "#1b2840",
      road: "#34425e",
      roadCasing: "#222e47",
      footpath: "#2c3954",
      water: "#1b4766",
      waterCrest: "#5cb8e6",
      wall0: "#2a3752",
      wall10: "#313f5c",
      wall20: "#394866",
      wall35: "#425271",
      roofTeal: "#26615f",
      roofTerracotta: "#5a4048",
      sky: "#0b1330",
      horizon: "#1f2d4d",
      fog: "#1f2d4d",
      sunColor: "#a9c4ff",
      sunIntensity: 0.8,
      sunPosition: [-182, 283, 217],
      hemiSky: "#4a5f94",
      hemiGround: "#141c30",
      hemiIntensity: 0.9,
      fillColor: "#3b4f8a",
      fillIntensity: 0.3,
      rimColor: null,
      rimIntensity: 0,
      mapLightPosition: [1.3, 220, 45],
      mapLightIntensity: 0.25,
      uLift: 0.15,
      windowEmissiveIntensity: 0.9,
      shadowAlpha: 0.14,
      shadowStretch: 1.0,
      hillshade: {
        exaggeration: 0.34,
        shadowColor: "#0b1326",
        highlightColor: "#33476b",
        accentColor: "#1d2c4a",
        illuminationDirection: 220,
      },
    },
  } satisfies Record<AtmosphereMode, AtmospherePalette>,

  skyBlends: {
    skyHorizon: 0.6,
    horizonFog: 0.6,
    fogGround: 0.7,
    atmosphere: 0.5,
  },

  fallbackSky: {
    sky: "#dbeafe",
    horizon: "#f8fafc",
    fog: "#f8fafc",
    buildingFallback: "#e6dfd3",
  },

  fog: {
    startMeters: 500,
    endMeters: 1400,
    maxFactor: 0.75,
  },

  lod: {
    nearZoom: 16.2,
    farZoom: 15.0,
    hysteresis: 0.15,
  },

  windowEmissive: "#ffcf7a",
  contactShadow: "#26384a",

  trees: {
    broadleaf: ["#5aa56c", "#73b878", "#458a60"] as const,
    palm: "#4f9c5c",
    trunk: "#7a6250",
    palmTrunk: "#9b8c7a",
  },

  vehicles: {
    cars: ["#f4f1ea", "#c9d3d6", "#8fb7b3", "#e2b59b"] as const,
    busWhite: "#ffffff",
    busTeal: "#0f766e",
    busGold: "#f59e0b",
    wheel: "#1e293b",
    glass: "#334155",
  },

  walkers: {
    shirts: ["#5b8c85", "#c98b6c", "#6b84a8", "#8f7ba6", "#b87a82", "#5c6878"] as const,
    head: "#f3d8a8",
  },

  markers: {
    missing: "#ef4444",
    needsRefill: "#f97316",
    low: "#f59e0b",
    fed: "#10b981",
    selected: "#0f766e",
    selectedDot: "#5eead4",
  },
} as const;

export function getDefaultMalaysiaAtmosphere(now: Date = new Date()): AtmosphereMode {
  try {
    const hourStr = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Kuala_Lumpur",
      hour: "numeric",
      hour12: false,
    }).format(now);
    const hour = Number.parseInt(hourStr, 10) % 24;
    if (hour >= 6 && hour < 10) return "morning";
    if (hour >= 10 && hour < 17) return "day";
    if (hour >= 17 && hour < 20) return "golden";
    return "night";
  } catch {
    return "day";
  }
}

export function resolveZoomTier(zoom: number, current: ZoomTier): ZoomTier {
  const { nearZoom, farZoom, hysteresis } = PALETTE.lod;
  if (current === "near") {
    if (zoom < farZoom - hysteresis) return "far";
    if (zoom < nearZoom - hysteresis) return "mid";
    return "near";
  }
  if (current === "mid") {
    if (zoom >= nearZoom + hysteresis) return "near";
    if (zoom < farZoom - hysteresis) return "far";
    return "mid";
  }
  // current === "far"
  if (zoom >= nearZoom + hysteresis) return "near";
  if (zoom >= farZoom + hysteresis) return "mid";
  return "far";
}

export function hexToNumber(hex: string): number {
  return Number.parseInt(hex.replace("#", ""), 16);
}
