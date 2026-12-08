"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import {
  Building2,
  Compass,
  Layers,
  MapPinPlus,
  Moon,
  Mountain,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  X,
} from "lucide-react";
import type { Announcement, Cat, Checkpoint } from "@/types/database";
import { IIUM_CENTER } from "@/lib/seed-data";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  createIium3DWorldLayer,
  getLandmarkExclusionMultiPolygon,
  type Iium3DWorldController,
  type LivingQualityMode,
} from "./iium-3d-world-layer";
import {
  PALETTE,
  getDefaultMalaysiaAtmosphere,
  resolveZoomTier,
  type AtmosphereMode,
  type ZoomTier,
} from "./iium-map-palette";

export type MapStyleKey = "immersive" | "liberty" | "positron" | "satellite";
export type { AtmosphereMode };

const SATELLITE_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    "esri-satellite": {
      type: "raster",
      tiles: [
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      ],
      tileSize: 256,
      maxzoom: 19,
      attribution: "Imagery © Esri, Maxar, Earthstar Geographics",
    },
  },
  layers: [
    {
      id: "esri-satellite-layer",
      type: "raster",
      source: "esri-satellite",
      minzoom: 0,
      maxzoom: 22,
    },
  ],
};

const MAP_STYLES: Record<
  MapStyleKey,
  { label: string; style: string | maplibregl.StyleSpecification }
> = {
  immersive: {
    label: "Immersive 3D",
    style: "https://tiles.openfreemap.org/styles/liberty",
  },
  liberty: {
    label: "Liberty 3D",
    style: "https://tiles.openfreemap.org/styles/liberty",
  },
  positron: {
    label: "Minimal",
    style: "https://tiles.openfreemap.org/styles/positron",
  },
  satellite: {
    label: "Satellite",
    style: SATELLITE_STYLE,
  },
};

const LANDMARK_EXCLUSION_GEOJSON = getLandmarkExclusionMultiPolygon();
const LANDMARK_EXCLUSION_EXPR: maplibregl.FilterSpecification = [
  "!",
  ["within", LANDMARK_EXCLUSION_GEOJSON],
];

// Track original base filters per map instance & layer so we never double-wrap filters
const baseLayerFilters = new WeakMap<
  maplibregl.Map,
  Map<string, maplibregl.FilterSpecification | undefined>
>();

function applyLandmarkExclusionFilter(map: maplibregl.Map, layerId: string) {
  try {
    let mapCache = baseLayerFilters.get(map);
    if (!mapCache) {
      mapCache = new Map();
      baseLayerFilters.set(map, mapCache);
    }
    if (!mapCache.has(layerId)) {
      const existing = map.getFilter(layerId) as
        | maplibregl.FilterSpecification
        | undefined;
      mapCache.set(layerId, existing);
    }
    const base = mapCache.get(layerId);
    const combined: maplibregl.FilterSpecification = base
      ? (["all", base, LANDMARK_EXCLUSION_EXPR] as maplibregl.FilterSpecification)
      : LANDMARK_EXCLUSION_EXPR;
    map.setFilter(layerId, combined);
  } catch {
    // Ignore if layer filter cannot be updated
  }
}

function applyImmersiveStyle(
  map: maplibregl.Map,
  isImmersive: boolean,
  atmosphere: AtmosphereMode,
  show3D: boolean,
  showTerrain: boolean
) {
  const style = map.getStyle();
  if (!style?.layers) return;

  const p = PALETTE.atmospheres[atmosphere];

  // Atmospheric horizon fog & directional sunlight aligned with Three.js sun (anchor: "map")
  try {
    if (isImmersive) {
      map.setSky({
        "sky-color": p.sky,
        "horizon-color": p.horizon,
        "fog-color": p.fog,
        "sky-horizon-blend": PALETTE.skyBlends.skyHorizon,
        "horizon-fog-blend": PALETTE.skyBlends.horizonFog,
        "fog-ground-blend": PALETTE.skyBlends.fogGround,
        "atmosphere-blend": PALETTE.skyBlends.atmosphere,
      });
      map.setLight({
        anchor: "map",
        color: p.sunColor,
        intensity: p.mapLightIntensity,
        position: [...p.mapLightPosition],
      });
    } else {
      map.setSky({
        "sky-color": PALETTE.fallbackSky.sky,
        "horizon-color": PALETTE.fallbackSky.horizon,
        "fog-color": PALETTE.fallbackSky.fog,
        "sky-horizon-blend": 0.5,
      });
    }
  } catch {
    // Gracefully ignore if a style or browser context doesn't support sky/light
  }

  // Recolor vector layers using source-layer rules (Liberty)
  if (isImmersive) {
    for (const layer of style.layers) {
      const id = layer.id.toLowerCase();
      const sourceLayer = (
        (layer as { "source-layer"?: string })["source-layer"] ?? ""
      ).toLowerCase();

      try {
        if (layer.type === "background") {
          map.setPaintProperty(layer.id, "background-color", p.bg);
        } else if (layer.type === "line") {
          if (sourceLayer === "transportation") {
            if (id.includes("rail")) continue;
            if (id.includes("casing")) {
              map.setPaintProperty(layer.id, "line-color", p.roadCasing);
            } else if (id.includes("path_pedestrian")) {
              map.setPaintProperty(layer.id, "line-color", p.footpath);
            } else {
              map.setPaintProperty(layer.id, "line-color", p.road);
            }
          } else if (sourceLayer === "waterway") {
            map.setPaintProperty(layer.id, "line-color", p.water);
          }
        } else if (layer.type === "fill") {
          if (id === "landcover_ice" || id === "landcover_sand") {
            continue;
          }
          if (sourceLayer === "water") {
            map.setPaintProperty(layer.id, "fill-color", p.water);
          } else if (sourceLayer === "building") {
            map.setPaintProperty(layer.id, "fill-color", p.wall0);
          } else if (
            id === "park" ||
            id === "landcover_grass" ||
            id === "landuse_pitch" ||
            sourceLayer === "park"
          ) {
            map.setPaintProperty(layer.id, "fill-color", p.grass);
          } else if (id === "landcover_wood") {
            map.setPaintProperty(layer.id, "fill-color", p.wood);
          } else if (
            id === "landuse_school" ||
            id === "landuse_residential"
          ) {
            map.setPaintProperty(layer.id, "fill-color", p.landuse);
          }
        }
      } catch {
        // Skip layers whose paint properties are expression-locked or incompatible
      }
    }
  }

  // True 3D Gombak valley topography (DEM terrain mesh + full hillshade updates)
  try {
    if (!map.getSource("iium-dem")) {
      map.addSource("iium-dem", {
        type: "raster-dem",
        tiles: [
          "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png",
        ],
        encoding: "terrarium",
        tileSize: 256,
        maxzoom: 15,
      });
    }
    if (showTerrain) {
      map.setTerrain({ source: "iium-dem", exaggeration: 1.35 });
    } else {
      map.setTerrain(null);
    }

    if (isImmersive) {
      const hs = p.hillshade;
      if (!map.getLayer("iium-hillshade")) {
        const firstBuildingOrSymbol = style.layers.find(
          (l) => l.type === "fill-extrusion" || l.type === "symbol"
        )?.id;
        map.addLayer(
          {
            id: "iium-hillshade",
            type: "hillshade",
            source: "iium-dem",
            layout: {
              visibility: showTerrain ? "visible" : "none",
            },
            paint: {
              "hillshade-exaggeration": hs.exaggeration,
              "hillshade-shadow-color": hs.shadowColor,
              "hillshade-highlight-color": hs.highlightColor,
              "hillshade-accent-color": hs.accentColor,
              "hillshade-illumination-direction": hs.illuminationDirection,
            },
          },
          firstBuildingOrSymbol
        );
      } else {
        map.setLayoutProperty(
          "iium-hillshade",
          "visibility",
          showTerrain ? "visible" : "none"
        );
        map.setPaintProperty(
          "iium-hillshade",
          "hillshade-exaggeration",
          hs.exaggeration
        );
        map.setPaintProperty(
          "iium-hillshade",
          "hillshade-shadow-color",
          hs.shadowColor
        );
        map.setPaintProperty(
          "iium-hillshade",
          "hillshade-highlight-color",
          hs.highlightColor
        );
        map.setPaintProperty(
          "iium-hillshade",
          "hillshade-accent-color",
          hs.accentColor
        );
        map.setPaintProperty(
          "iium-hillshade",
          "hillshade-illumination-direction",
          hs.illuminationDirection
        );
      }
    }
  } catch {
    // Ignore if DEM tiles are blocked or style is mid-transition
  }

  // Sync & sculpt 3D buildings (opaque extrusions + 1.2m GLB-matched roof caps)
  const extrusionLayers = style.layers.filter(
    (layer) => layer.type === "fill-extrusion"
  );

  const sculptedHeight = [
    "max",
    5,
    ["*", ["coalesce", ["get", "render_height"], 11], 1.15],
  ];

  const roofCapHeight = [
    "+",
    ["max", 5, ["*", ["coalesce", ["get", "render_height"], 11], 1.15]],
    1.2,
  ];

  const roofCapColor = [
    "step",
    ["coalesce", ["get", "render_height"], 11],
    p.roofTerracotta,
    8,
    p.roofTeal,
  ];

  const ensureTealRoofCaps = (sourceName: string, sourceLayer: string) => {
    if (!isImmersive || !show3D) {
      if (map.getLayer("iium-teal-roof-caps")) {
        map.setLayoutProperty("iium-teal-roof-caps", "visibility", "none");
      }
      return;
    }
    if (map.getLayer("iium-teal-roof-caps")) {
      map.setLayoutProperty("iium-teal-roof-caps", "visibility", "visible");
      map.setPaintProperty(
        "iium-teal-roof-caps",
        "fill-extrusion-color",
        roofCapColor
      );
      map.setPaintProperty(
        "iium-teal-roof-caps",
        "fill-extrusion-height",
        roofCapHeight
      );
      map.setPaintProperty(
        "iium-teal-roof-caps",
        "fill-extrusion-opacity",
        1.0
      );
      applyLandmarkExclusionFilter(map, "iium-teal-roof-caps");
      return;
    }
    const firstSymbol = style.layers.find((l) => l.type === "symbol")?.id;
    try {
      map.addLayer(
        {
          id: "iium-teal-roof-caps",
          source: sourceName,
          "source-layer": sourceLayer,
          type: "fill-extrusion",
          minzoom: 13.5,
          filter: LANDMARK_EXCLUSION_EXPR,
          paint: {
            "fill-extrusion-color": roofCapColor as never,
            "fill-extrusion-base": sculptedHeight as never,
            "fill-extrusion-height": roofCapHeight as never,
            "fill-extrusion-opacity": 1.0,
            "fill-extrusion-vertical-gradient": true,
          },
        },
        firstSymbol
      );
    } catch {
      // Ignore if source is unavailable
    }
  };

  const sculptedColor = [
    "interpolate",
    ["linear"],
    ["coalesce", ["get", "render_height"], 10],
    0,
    p.wall0,
    10,
    p.wall10,
    20,
    p.wall20,
    35,
    p.wall35,
  ];

  if (extrusionLayers.length > 0) {
    let capSource: { source: string; sourceLayer: string } | null = null;
    for (const layer of extrusionLayers) {
      if (layer.id === "iium-teal-roof-caps") continue;
      map.setLayoutProperty(
        layer.id,
        "visibility",
        show3D ? "visible" : "none"
      );
      const src = layer as { source?: string; "source-layer"?: string };
      if (!capSource && src.source && src["source-layer"]) {
        capSource = { source: src.source, sourceLayer: src["source-layer"] };
      }
      if (isImmersive && show3D) {
        try {
          map.setPaintProperty(layer.id, "fill-extrusion-color", sculptedColor);
          map.setPaintProperty(layer.id, "fill-extrusion-height", sculptedHeight);
          map.setPaintProperty(layer.id, "fill-extrusion-opacity", 1.0);
          map.setPaintProperty(
            layer.id,
            "fill-extrusion-vertical-gradient",
            true
          );
          applyLandmarkExclusionFilter(map, layer.id);
        } catch {
          // Ignore if paint property cannot be overridden
        }
      }
    }
    if (capSource) {
      ensureTealRoofCaps(capSource.source, capSource.sourceLayer);
    }
    return;
  }

  if (show3D && map.getSource("openmaptiles")) {
    const firstSymbolLayer = style.layers.find(
      (layer) => layer.type === "symbol"
    )?.id;
    map.addLayer(
      {
        id: "iium-3d-buildings",
        source: "openmaptiles",
        "source-layer": "building",
        type: "fill-extrusion",
        minzoom: 13.5,
        filter: LANDMARK_EXCLUSION_EXPR,
        paint: {
          "fill-extrusion-color": isImmersive
            ? (sculptedColor as never)
            : PALETTE.fallbackSky.buildingFallback,
          "fill-extrusion-height": isImmersive
            ? (sculptedHeight as never)
            : ["coalesce", ["get", "render_height"], 12],
          "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
          "fill-extrusion-opacity": isImmersive ? 1.0 : 0.78,
          "fill-extrusion-vertical-gradient": true,
        },
      },
      firstSymbolLayer
    );
    if (isImmersive) {
      ensureTealRoofCaps("openmaptiles", "building");
    }
  }
}

interface IiumCatMapProps {
  checkpoints: Checkpoint[];
  cats: Cat[];
  announcements: Announcement[];
  selectedCheckpointId: string | null;
  onSelectCheckpoint: (checkpointId: string) => void;
  isPlacingCheckpoint: boolean;
  onCancelPlacing: () => void;
  onMapClickForNewCheckpoint: (coords: { lat: number; lng: number }) => void;
  flyToTarget: { lng: number; lat: number; ts: number } | null;
  discoveredCatIds?: Set<string>;
}

export function IiumCatMap({
  checkpoints,
  cats,
  announcements,
  selectedCheckpointId,
  onSelectCheckpoint,
  isPlacingCheckpoint,
  onCancelPlacing,
  onMapClickForNewCheckpoint,
  flyToTarget,
}: IiumCatMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const world3DRef = useRef<Iium3DWorldController | null>(null);
  const markersRef = useRef<Map<string, maplibregl.Marker>>(new Map());
  const isPlacingRef = useRef(isPlacingCheckpoint);
  const onMapClickRef = useRef(onMapClickForNewCheckpoint);
  const onSelectRef = useRef(onSelectCheckpoint);

  const [mapStyle, setMapStyle] = useState<MapStyleKey>("immersive");
  const [atmosphere, setAtmosphere] = useState<AtmosphereMode>(() =>
    getDefaultMalaysiaAtmosphere()
  );
  const [livingQuality, setLivingQuality] = useState<LivingQualityMode>(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return "lite";
    }
    return "full";
  });
  const [zoomTier, setZoomTier] = useState<ZoomTier>("near");
  const [show3DBuildings, setShow3DBuildings] = useState(true);
  const [showTerrain, setShowTerrain] = useState(true);
  const [mapReady, setMapReady] = useState(false);

  const mapStyleRef = useRef(mapStyle);
  const atmosphereRef = useRef(atmosphere);
  const livingQualityRef = useRef(livingQuality);
  const zoomTierRef = useRef(zoomTier);
  const show3DBuildingsRef = useRef(show3DBuildings);
  const showTerrainRef = useRef(showTerrain);

  const attach3DWorld = (map: maplibregl.Map) => {
    if (mapStyleRef.current === "satellite") return;
    if (!map.getLayer("iium-3d-living-world")) {
      const controller = createIium3DWorldLayer(
        atmosphereRef.current,
        livingQualityRef.current,
        zoomTierRef.current
      );
      controller.setVisible(show3DBuildingsRef.current);
      world3DRef.current = controller;
      map.addLayer(controller.layer);
    } else {
      world3DRef.current?.setAtmosphere(atmosphereRef.current);
      world3DRef.current?.setQuality(livingQualityRef.current);
      world3DRef.current?.setZoomTier(zoomTierRef.current);
      world3DRef.current?.setVisible(show3DBuildingsRef.current);
    }
  };

  useEffect(() => {
    mapStyleRef.current = mapStyle;
  }, [mapStyle]);

  useEffect(() => {
    livingQualityRef.current = livingQuality;
    world3DRef.current?.setQuality(livingQuality);
  }, [livingQuality]);

  useEffect(() => {
    atmosphereRef.current = atmosphere;
    world3DRef.current?.setAtmosphere(atmosphere);
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    applyImmersiveStyle(
      map,
      mapStyleRef.current === "immersive",
      atmosphere,
      show3DBuildingsRef.current,
      showTerrainRef.current
    );
  }, [atmosphere]);

  useEffect(() => {
    show3DBuildingsRef.current = show3DBuildings;
    world3DRef.current?.setVisible(show3DBuildings);
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    applyImmersiveStyle(
      map,
      mapStyleRef.current === "immersive",
      atmosphereRef.current,
      show3DBuildings,
      showTerrainRef.current
    );
  }, [show3DBuildings]);

  useEffect(() => {
    showTerrainRef.current = showTerrain;
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    applyImmersiveStyle(
      map,
      mapStyleRef.current === "immersive",
      atmosphereRef.current,
      show3DBuildingsRef.current,
      showTerrain
    );
    world3DRef.current?.syncTerrain();
  }, [showTerrain]);

  useEffect(() => {
    isPlacingRef.current = isPlacingCheckpoint;
  }, [isPlacingCheckpoint]);

  useEffect(() => {
    onMapClickRef.current = onMapClickForNewCheckpoint;
  }, [onMapClickForNewCheckpoint]);

  useEffect(() => {
    onSelectRef.current = onSelectCheckpoint;
  }, [onSelectCheckpoint]);

  // Group cats & alerts by checkpoint
  const checkpointStats = useMemo(() => {
    const map = new Map<
      string,
      {
        cats: Cat[];
        hasMissing: boolean;
        hasAdoption: boolean;
      }
    >();

    for (const cp of checkpoints) {
      map.set(cp.id, { cats: [], hasMissing: false, hasAdoption: false });
    }
    for (const cat of cats) {
      const entry = map.get(cat.checkpoint_id);
      if (entry) {
        entry.cats.push(cat);
        if (cat.status === "missing") entry.hasMissing = true;
        if (cat.status === "for_adoption") entry.hasAdoption = true;
      }
    }
    for (const ann of announcements) {
      if (ann.status !== "active" || !ann.checkpoint_id) continue;
      const entry = map.get(ann.checkpoint_id);
      if (entry) {
        if (ann.type === "missing") entry.hasMissing = true;
        if (ann.type === "adoption") entry.hasAdoption = true;
      }
    }
    return map;
  }, [checkpoints, cats, announcements]);

  // Initialize MapLibre GL JS + OpenFreeMap
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: MAP_STYLES.immersive.style,
      center: IIUM_CENTER,
      zoom: 16.3,
      pitch: 58,
      bearing: -18,
      minZoom: 13.5,
      maxZoom: 19.2,
      maxPitch: 68,
      pixelRatio:
        typeof window !== "undefined"
          ? Math.min(window.devicePixelRatio || 1, 2)
          : 1,
      maxBounds: [
        [101.716, 3.236],
        [101.754, 3.269],
      ],
    });

    map.addControl(
      new maplibregl.NavigationControl({ visualizePitch: true }),
      "bottom-right"
    );

    let terrainSyncTimer: ReturnType<typeof setTimeout> | null = null;
    const scheduleTerrainSync = () => {
      if (terrainSyncTimer !== null) clearTimeout(terrainSyncTimer);
      terrainSyncTimer = setTimeout(() => {
        terrainSyncTimer = null;
        world3DRef.current?.syncTerrain();
      }, 250);
    };

    const syncZoomTier = () => {
      const next = resolveZoomTier(map.getZoom(), zoomTierRef.current);
      if (next !== zoomTierRef.current) {
        zoomTierRef.current = next;
        setZoomTier(next);
        world3DRef.current?.setZoomTier(next);
      }
    };

    map.on("load", () => {
      applyImmersiveStyle(
        map,
        mapStyleRef.current === "immersive",
        atmosphereRef.current,
        show3DBuildingsRef.current,
        showTerrainRef.current
      );
      attach3DWorld(map);
      syncZoomTier();
      scheduleTerrainSync();
      setMapReady(true);
    });

    map.on("style.load", () => {
      baseLayerFilters.delete(map);
      applyImmersiveStyle(
        map,
        mapStyleRef.current === "immersive",
        atmosphereRef.current,
        show3DBuildingsRef.current,
        showTerrainRef.current
      );
      attach3DWorld(map);
    });

    // Debounced terrain sync on DEM sourcedata instead of idle->triggerRepaint loop
    map.on("sourcedata", (e) => {
      if (e.sourceId === "iium-dem" && e.isSourceLoaded) {
        scheduleTerrainSync();
      }
    });

    map.on("zoom", syncZoomTier);

    map.on("click", (e) => {
      if (isPlacingRef.current) {
        onMapClickRef.current({
          lat: Number(e.lngLat.lat.toFixed(6)),
          lng: Number(e.lngLat.lng.toFixed(6)),
        });
      }
    });

    mapRef.current = map;

    return () => {
      if (terrainSyncTimer !== null) clearTimeout(terrainSyncTimer);
      markersRef.current.forEach((m) => m.remove());
      markersRef.current.clear();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Update cursor when placing a new checkpoint
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.getCanvas().style.cursor = isPlacingCheckpoint ? "crosshair" : "";
  }, [isPlacingCheckpoint]);

  // Switch map style cleanly
  const handleChangeStyle = (next: MapStyleKey) => {
    setMapStyle(next);
    mapStyleRef.current = next;
    const map = mapRef.current;
    if (!map) return;
    if (next === "immersive") {
      map.setStyle(MAP_STYLES.immersive.style);
      map.easeTo({ pitch: 58, duration: 500 });
    } else {
      map.setStyle(MAP_STYLES[next].style);
    }
  };

  // Cinematic flyTo when selecting a checkpoint
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !flyToTarget) return;
    const isWide = typeof window !== "undefined" && window.innerWidth >= 900;
    map.flyTo({
      center: [flyToTarget.lng, flyToTarget.lat],
      zoom: Math.max(map.getZoom(), 17.2),
      pitch: show3DBuildingsRef.current ? 60 : 0,
      padding: {
        top: 72,
        bottom: 120,
        left: 32,
        right: selectedCheckpointId && isWide ? 405 : 32,
      },
      duration: 900,
      essential: true,
    });
  }, [flyToTarget, selectedCheckpointId]);

  // Sync PokéStop-style Beacons & Living Bobbing Pixel Cat Markers
  // Zoom tiers are toggled via container CSS classes (.map-tier-near/mid/far) without rebuilding markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current.clear();

    for (const cp of checkpoints) {
      const stat = checkpointStats.get(cp.id);
      const cpCats = stat?.cats ?? [];
      const leadCat = cpCats[0];
      const isSelected = cp.id === selectedCheckpointId;
      const isMissing = Boolean(stat?.hasMissing);
      const needsRefill = cp.food_status === "needs_refill";
      const isLow = cp.food_status === "low";

      const ringColor = isMissing
        ? PALETTE.markers.missing
        : needsRefill
          ? PALETTE.markers.needsRefill
          : isLow
            ? PALETTE.markers.low
            : PALETTE.markers.fed;

      const moodBadge = isMissing
        ? `<span class="iium-marker-badge mb-0.5 rounded-full bg-[#ef4444] px-1.5 py-0.5 text-[9px] font-black tracking-wide text-white shadow-md">🚨 MISSING</span>`
        : needsRefill
          ? `<span class="iium-marker-badge mb-0.5 rounded-full bg-[#f97316] px-1.5 py-0.5 text-[9px] font-extrabold text-white shadow-md">🍖 Refill</span>`
          : stat?.hasAdoption
            ? `<span class="iium-marker-badge mb-0.5 rounded-full bg-[#ec4899] px-1.5 py-0.5 text-[9px] font-extrabold text-white shadow-md">💛 Adopt</span>`
            : cpCats.length > 0
              ? `<span class="iium-marker-badge mb-0.5 rounded-full bg-white/95 px-1.5 py-0.5 text-[9px] font-extrabold text-[#0f766e] shadow-sm border border-[#d1fae5]">💚 Fed</span>`
              : "";

      const el = document.createElement("button");
      el.type = "button";
      el.className = cn(
        "iium-marker-btn group relative flex flex-col items-center focus:outline-none cursor-pointer",
        isMissing && "iium-marker-missing",
        isSelected && "iium-marker-selected"
      );
      el.setAttribute("aria-label", `${cp.name} — ${cpCats.length} cats`);

      const shortName = cp.name
        .replace(" & Feeding Spot", "")
        .replace(" Courtyard", "")
        .replace(" Walkway", "");

      el.innerHTML = `
        <!-- Far-tier compact ring dot + count (hidden in Near/Mid, and hidden when missing/selected) -->
        <div class="iium-marker-far-dot relative items-center justify-center">
          <span class="flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-white px-1.5 text-[10px] font-black text-white shadow-[0_2px_10px_rgba(15,23,42,0.45)]" style="background:${ringColor}; box-shadow: 0 0 0 2px ${ringColor}55, 0 2px 8px rgba(0,0,0,0.35);">
            ${cpCats.length}
          </span>
        </div>

        <!-- Near/Mid full marker (always shown for missing/selected at all zooms) -->
        <div class="iium-marker-full flex flex-col items-center">
          <div class="relative flex flex-col items-center" style="perspective: 220px;">
            ${moodBadge}
            <div class="relative z-10 flex items-center justify-center ${
              leadCat ? "animate-float-bob" : ""
            }">
              <div class="iium-marker-card relative flex items-center justify-center rounded-2xl bg-white/95 p-1 shadow-[0_10px_22px_rgba(15,23,42,0.22)] transition-all ${
                isSelected ? "scale-115 ring-4 ring-[#0f766e]/30" : ""
              }" style="border: 2.5px solid ${ringColor};">
                ${
                  leadCat
                    ? `<img src="${leadCat.pixel_avatar_url}" alt="${leadCat.name}" class="iium-marker-sprite pixelated h-11 w-11 rounded-xl object-cover bg-[#faf7f2]" />`
                    : `<div class="iium-marker-sprite flex h-11 w-11 items-center justify-center rounded-xl bg-[#ecfdf5] text-[#0f766e] font-bold text-xs">🐾</div>`
                }
                <span class="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-black text-white shadow-sm" style="background:${ringColor};">
                  ${cpCats.length}
                </span>
              </div>
            </div>

            <!-- 3D Ground-Projected PokéStop Beacon Ring -->
            <div class="relative -mt-2 flex h-6 w-14 items-center justify-center pointer-events-none">
              ${
                isMissing
                  ? `<span class="animate-missing-radar absolute h-11 w-11 rounded-full border-[3px]" style="border-color:${ringColor}; background:${ringColor}33;"></span>`
                  : isSelected || needsRefill
                    ? `<span class="animate-beacon-ripple absolute h-10 w-10 rounded-full border-2" style="border-color:${ringColor}; background:${ringColor}22;"></span>`
                    : ""
              }
              <span class="beacon-ring-3d h-9 w-9 rounded-full border-[3px]" style="border-color:${ringColor}; background:${ringColor}28; box-shadow: 0 0 12px ${ringColor}88;"></span>
            </div>
          </div>

          <!-- Compact Apple Maps–style Pill Label -->
          <div class="iium-marker-label -mt-0.5 flex max-w-[148px] items-center gap-1 truncate rounded-full border px-2.5 py-0.5 text-[10.5px] font-extrabold shadow-md backdrop-blur-md transition-all ${
            isSelected
              ? "border-[#0f766e] bg-[#0f766e] text-white"
              : "border-white/80 bg-white/92 text-[#182320] group-hover:bg-[#182320] group-hover:text-white"
          }">
            <span class="size-1.5 shrink-0 rounded-full" style="background:${
              isSelected ? PALETTE.markers.selectedDot : ringColor
            };"></span>
            <span class="truncate">${shortName}</span>
          </div>
        </div>
      `;

      el.addEventListener("click", (evt) => {
        if (isPlacingRef.current) return;
        evt.stopPropagation();
        onSelectRef.current(cp.id);
      });

      const marker = new maplibregl.Marker({
        element: el,
        anchor: "bottom",
      })
        .setLngLat([cp.lng, cp.lat])
        .addTo(map);

      markersRef.current.set(cp.id, marker);
    }
  }, [checkpoints, checkpointStats, selectedCheckpointId, mapReady]);

  const handleToggle3DBuildings = () => {
    const next = !show3DBuildings;
    setShow3DBuildings(next);
    const map = mapRef.current;
    if (map) {
      map.easeTo({
        pitch: next ? 58 : 0,
        duration: 500,
      });
    }
  };

  const handleRecenter = () => {
    mapRef.current?.flyTo({
      center: IIUM_CENTER,
      zoom: 16.3,
      pitch: show3DBuildings ? 58 : 0,
      bearing: -18,
      padding: { top: 64, bottom: 100, left: 24, right: 24 },
      duration: 850,
    });
  };

  return (
    <div
      className={cn(
        "relative h-full w-full",
        `map-tier-${zoomTier}`,
        atmosphere === "night" &&
          mapStyle === "immersive" &&
          "map-atmosphere-night"
      )}
    >
      <div ref={containerRef} className="h-full w-full" />

      {/* Subtle loading veil before first tile paint */}
      {!mapReady && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[#f3f1ec]/80 backdrop-blur-[2px]">
          <div className="flex items-center gap-3 rounded-2xl border border-border bg-card px-5 py-3 shadow-lg">
            <span className="size-3 animate-ping rounded-full bg-primary" />
            <span className="text-sm font-bold text-foreground">
              Loading IIUM Gombak 3D Atlas...
            </span>
          </div>
        </div>
      )}

      {/* Drop Checkpoint Banner */}
      {isPlacingCheckpoint && (
        <div className="absolute left-1/2 top-20 z-20 flex -translate-x-1/2 items-center gap-3 rounded-2xl border-2 border-primary bg-card/95 px-4 py-2.5 shadow-xl backdrop-blur-md">
          <div className="flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <MapPinPlus className="size-4" />
          </div>
          <div>
            <p className="text-xs font-extrabold text-foreground">
              Pin a New IIUM Feeding Checkpoint
            </p>
            <p className="text-[11px] text-muted-foreground">
              Click anywhere on the campus map to place your checkpoint marker
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={onCancelPlacing}
            className="ml-2 h-7 px-2.5 text-xs"
          >
            <X className="size-3.5" />
            Cancel
          </Button>
        </div>
      )}

      {/* Floating Map Controls (Bottom-Left) */}
      <div className="absolute bottom-5 left-3.5 z-10 hidden flex-col items-start gap-2 sm:flex">
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleRecenter}
            className="h-8 rounded-full border-white/80 bg-white/90 px-3 text-xs font-bold shadow-lg backdrop-blur-md hover:bg-white"
          >
            <Compass className="size-3.5 text-primary" />
            Recenter
          </Button>
          <Button
            type="button"
            size="sm"
            variant={show3DBuildings ? "default" : "outline"}
            aria-pressed={show3DBuildings}
            onClick={handleToggle3DBuildings}
            className={cn(
              "h-8 rounded-full px-3 text-xs font-bold shadow-lg backdrop-blur-md",
              !show3DBuildings && "border-white/80 bg-white/90"
            )}
          >
            <Building2 className="size-3.5" />
            3D
          </Button>

          <Button
            type="button"
            size="sm"
            variant={showTerrain ? "default" : "outline"}
            aria-pressed={showTerrain}
            onClick={() => setShowTerrain((t) => !t)}
            title="Toggle 3D Gombak terrain topography and elevation"
            className={cn(
              "h-8 rounded-full px-3 text-xs font-bold shadow-lg backdrop-blur-md",
              !showTerrain && "border-white/80 bg-white/90"
            )}
          >
            <Mountain className="size-3.5" />
            Terrain
          </Button>

          <Button
            type="button"
            size="sm"
            variant={livingQuality === "full" ? "default" : "outline"}
            onClick={() =>
              setLivingQuality((q) => (q === "full" ? "lite" : "full"))
            }
            title="Toggle animated water, traffic, walkers, and swaying trees"
            className={cn(
              "h-8 rounded-full px-3 text-xs font-bold shadow-lg backdrop-blur-md",
              livingQuality !== "full" && "border-white/80 bg-white/90"
            )}
          >
            <Sparkles className="size-3.5" />
            {livingQuality === "full" ? "Live 3D" : "Lite 3D"}
          </Button>

          {/* Morning / Midday / Sunset / Night Atmosphere Toggle */}
          {mapStyle === "immersive" && (
            <div className="flex items-center gap-0.5 rounded-full border border-white/80 bg-white/90 p-0.5 shadow-lg backdrop-blur-md">
              {(
                [
                  ["morning", Sunrise, PALETTE.atmospheres.morning.label],
                  ["day", Sun, PALETTE.atmospheres.day.label],
                  ["golden", Sunset, PALETTE.atmospheres.golden.label],
                  ["night", Moon, PALETTE.atmospheres.night.label],
                ] as const
              ).map(([mode, Icon, label]) => (
                <button
                  key={mode}
                  type="button"
                  title={label}
                  aria-label={label}
                  aria-pressed={atmosphere === mode}
                  onClick={() => setAtmosphere(mode)}
                  className={cn(
                    "flex size-7 items-center justify-center rounded-full transition cursor-pointer",
                    atmosphere === mode
                      ? "bg-[#182320] text-[#fef3c7] shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="size-3.5" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 rounded-full border border-white/80 bg-white/90 p-1 shadow-lg backdrop-blur-md">
          <span className="flex items-center gap-1 px-1.5 text-[11px] font-bold text-muted-foreground">
            <Layers className="size-3.5 text-primary" />
          </span>
          {(Object.keys(MAP_STYLES) as MapStyleKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => handleChangeStyle(key)}
              className={cn(
                "rounded-full px-2.5 py-1 text-[11px] font-bold transition-all cursor-pointer",
                mapStyle === key
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
            >
              {MAP_STYLES[key].label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
