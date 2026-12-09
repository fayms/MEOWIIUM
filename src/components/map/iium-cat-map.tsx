"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import {
  Building2,
  Check,
  Compass,
  Gauge,
  Layers,
  LocateFixed,
  MapPinPlus,
  Moon,
  Move,
  Sun,
  Sunset,
  X,
} from "lucide-react";
import type {
  Announcement,
  AvatarGender,
  Cat,
  Checkpoint,
  LiveLocation,
} from "@/types/database";
import { IIUM_CENTER } from "@/lib/seed-data";
import {
  formatDistanceMeters,
  haversineDistanceMeters,
  INTERACTION_RADIUS_METERS,
} from "@/lib/geo";
import {
  getDefaultGraphicsQuality,
  getTargetPixelRatio,
  type GraphicsQualityMode,
} from "@/lib/map-quality";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Iium3DWorldController } from "./iium-3d-world-layer";

export type MapStyleKey = "immersive" | "liberty" | "positron" | "satellite";
export type AtmosphereMode = "day" | "golden" | "night";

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

const ATMOSPHERE_PALETTES: Record<
  AtmosphereMode,
  {
    bg: string;
    park: string;
    water: string;
    road: string;
    roadCasing: string;
    buildingFlat: string;
    bldg0: string;
    bldg10: string;
    bldg20: string;
    bldg35: string;
    skyColor: string;
    horizonColor: string;
    fogColor: string;
    lightColor: string;
    lightIntensity: number;
  }
> = {
  day: {
    // Unified IIUM Gombak Palette: lush greenery, warm cream/ivory walls, terracotta accents & IIUM teal roofs
    bg: "#eef2e8",
    park: "#b8dfb6",
    water: "#7bc4e6",
    road: "#1f2329",
    roadCasing: "#0e1014",
    buildingFlat: "#e8d5bf",
    bldg0: "#f5ede0",
    bldg10: "#f1e6d4",
    bldg20: "#ebe0cd",
    bldg35: "#e5d7c1",
    skyColor: "#cbe3f8",
    horizonColor: "#f3f6f2",
    fogColor: "#eef2e8",
    lightColor: "#fffaf0",
    lightIntensity: 0.48,
  },
  golden: {
    bg: "#f4ebe0",
    park: "#d7dec0",
    water: "#9fc5dc",
    road: "#23262c",
    roadCasing: "#111317",
    buildingFlat: "#ead9c7",
    bldg0: "#f2e2d0",
    bldg10: "#e8d2bc",
    bldg20: "#dec2a8",
    bldg35: "#d2b8a8",
    skyColor: "#f6b27a",
    horizonColor: "#fde2c2",
    fogColor: "#f7e7d4",
    lightColor: "#ffd6a5",
    lightIntensity: 0.52,
  },
  night: {
    bg: "#0f172a",
    park: "#152b27",
    water: "#0c2238",
    road: "#090b0f",
    roadCasing: "#1e293b",
    buildingFlat: "#1b263b",
    bldg0: "#1e293b",
    bldg10: "#26354d",
    bldg20: "#2f415e",
    bldg35: "#3b5073",
    skyColor: "#090f24",
    horizonColor: "#1b2a44",
    fogColor: "#111b30",
    lightColor: "#93c5fd",
    lightIntensity: 0.36,
  },
};

function applyImmersiveStyle(
  map: maplibregl.Map,
  isImmersive: boolean,
  atmosphere: AtmosphereMode,
  show3D: boolean,
  quality: GraphicsQualityMode
) {
  const style = map.getStyle();
  if (!style?.layers) return;

  const p = ATMOSPHERE_PALETTES[atmosphere];
  const isPerformance = quality === "performance";
  const isUltra = quality === "ultra";

  // Atmospheric horizon fog & crisp directional sunlight
  try {
    if (isImmersive) {
      map.setSky({
        "sky-color": p.skyColor,
        "horizon-color": p.horizonColor,
        "fog-color": p.fogColor,
        "sky-horizon-blend": 0.65,
        "horizon-fog-blend": 0.72,
        "fog-ground-blend": 0.52,
        "atmosphere-blend": isPerformance ? 0.35 : 0.65,
      });
      map.setLight({
        anchor: "viewport",
        color: p.lightColor,
        intensity: isUltra
          ? Math.min(0.68, p.lightIntensity + 0.08)
          : p.lightIntensity,
        position: [1.35, 210, 38],
      });
    } else {
      map.setSky({
        "sky-color": "#dbeafe",
        "horizon-color": "#f8fafc",
        "fog-color": "#f8fafc",
        "sky-horizon-blend": 0.5,
      });
    }
  } catch {
    // Gracefully ignore if a style or browser context doesn't support sky/light
  }

  // Recolor vector layers for architectural Immersive 3D look
  if (isImmersive) {
    for (const layer of style.layers) {
      const id = layer.id.toLowerCase();
      try {
        if (layer.type === "background") {
          map.setPaintProperty(layer.id, "background-color", p.bg);
        } else if (layer.type === "fill") {
          if (
            id.includes("park") ||
            id.includes("grass") ||
            id.includes("wood") ||
            id.includes("forest") ||
            id.includes("green") ||
            id.includes("garden") ||
            id.includes("pitch") ||
            id.includes("landcover")
          ) {
            map.setPaintProperty(layer.id, "fill-color", p.park);
          } else if (id.includes("water")) {
            map.setPaintProperty(layer.id, "fill-color", p.water);
          } else if (id.includes("building")) {
            map.setPaintProperty(layer.id, "fill-color", p.buildingFlat);
          }
        } else if (layer.type === "line") {
          if (
            id.includes("road") ||
            id.includes("street") ||
            id.includes("highway") ||
            id.includes("motorway") ||
            id.includes("trunk") ||
            id.includes("primary") ||
            id.includes("secondary") ||
            id.includes("tertiary") ||
            id.includes("residential") ||
            id.includes("service") ||
            id.includes("path") ||
            id.includes("bridge") ||
            id.includes("tunnel") ||
            id.includes("track") ||
            id.includes("link")
          ) {
            if (id.includes("casing") || id.includes("outline")) {
              map.setPaintProperty(layer.id, "line-color", p.roadCasing);
            } else {
              map.setPaintProperty(layer.id, "line-color", p.road);
            }
            if (id.includes("path") || id.includes("footway") || id.includes("pedestrian")) {
              map.setPaintProperty(layer.id, "line-width", [
                "interpolate",
                ["linear"],
                ["zoom"],
                15,
                1.4,
                17.5,
                3.2,
                20.5,
                6.2,
              ]);
            }
          }
        }
      } catch {
        // Skip layers whose paint properties are expression-locked or incompatible
      }
    }
  }

  // Sync & sculpt 3D buildings with refined architectural height scaling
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
    2.2,
  ];

  const roofCapColor =
    atmosphere === "night"
      ? "#1b5e59"
      : atmosphere === "golden"
        ? "#2a7f76"
        : "#2f8f85";

  const ensureTealRoofCaps = (sourceName: string, sourceLayer: string) => {
    // Skip extra roof-cap pass in Performance mode to halve extrusion overdraw
    if (!isImmersive || !show3D || isPerformance) {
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
          paint: {
            "fill-extrusion-color": roofCapColor,
            "fill-extrusion-base": sculptedHeight as never,
            "fill-extrusion-height": roofCapHeight as never,
            "fill-extrusion-opacity": 0.96,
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
    p.bldg0,
    10,
    p.bldg10,
    20,
    p.bldg20,
    35,
    p.bldg35,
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
          map.setPaintProperty(
            layer.id,
            "fill-extrusion-opacity",
            isUltra ? 0.98 : 0.94
          );
          map.setPaintProperty(
            layer.id,
            "fill-extrusion-vertical-gradient",
            !isPerformance
          );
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
        paint: {
          "fill-extrusion-color": isImmersive ? (sculptedColor as never) : "#e6dfd3",
          "fill-extrusion-height": isImmersive
            ? (sculptedHeight as never)
            : ["coalesce", ["get", "render_height"], 12],
          "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
          "fill-extrusion-opacity": isImmersive ? 0.94 : 0.78,
          "fill-extrusion-vertical-gradient": !isPerformance,
        },
      },
      firstSymbolLayer
    );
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
  movingCheckpoint?: Checkpoint | null;
  moveDraftCoords?: { lat: number; lng: number } | null;
  isSavingMove?: boolean;
  onUpdateMoveCoords?: (coords: { lat: number; lng: number }) => void;
  onConfirmMoveCheckpoint?: () => void;
  onCancelMoveCheckpoint?: () => void;
  explorerActive?: boolean;
  explorerLocation?: LiveLocation | null;
  explorerGender?: AvatarGender;
  isFollowingUser?: boolean;
  onToggleFollowUser?: (next: boolean) => void;
  flyToTarget: { lng: number; lat: number; ts: number } | null;
  discoveredCatIds?: Set<string>;
}

const QUALITY_OPTIONS: Array<{
  value: GraphicsQualityMode;
  label: string;
  shortLabel: string;
  title: string;
}> = [
  {
    value: "performance",
    label: "Performance",
    shortLabel: "Perf",
    title: "DPR 1x, OSM 3D buildings only, lowest GPU load",
  },
  {
    value: "balanced",
    label: "Balanced",
    shortLabel: "Balanced",
    title: "DPR <= 1.5x, zoom-LOD landmarks & batched buildings",
  },
  {
    value: "ultra",
    label: "Ultra",
    shortLabel: "Ultra",
    title: "DPR <= 2x, all landmarks from zoom 14.5 + live campus motion",
  },
];

export const IiumCatMap = React.memo(function IiumCatMap({
  checkpoints,
  cats,
  announcements,
  selectedCheckpointId,
  onSelectCheckpoint,
  isPlacingCheckpoint,
  onCancelPlacing,
  onMapClickForNewCheckpoint,
  movingCheckpoint = null,
  moveDraftCoords = null,
  isSavingMove = false,
  onUpdateMoveCoords,
  onConfirmMoveCheckpoint,
  onCancelMoveCheckpoint,
  explorerActive = false,
  explorerLocation = null,
  explorerGender = "male",
  isFollowingUser = false,
  onToggleFollowUser,
  flyToTarget,
}: IiumCatMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const world3DRef = useRef<Iium3DWorldController | null>(null);
  const markersRef = useRef<Map<string, maplibregl.Marker>>(new Map());
  const moveMarkerRef = useRef<maplibregl.Marker | null>(null);
  const isPlacingRef = useRef(isPlacingCheckpoint);
  const isMovingRef = useRef(Boolean(movingCheckpoint));
  const onMapClickRef = useRef(onMapClickForNewCheckpoint);
  const onUpdateMoveCoordsRef = useRef(onUpdateMoveCoords);
  const onSelectRef = useRef(onSelectCheckpoint);
  const onToggleFollowRef = useRef(onToggleFollowUser);
  const wasFollowingRef = useRef(false);

  const [mapStyle, setMapStyle] = useState<MapStyleKey>("immersive");
  const [atmosphere, setAtmosphere] = useState<AtmosphereMode>("day");
  const [quality, setQuality] = useState<GraphicsQualityMode>(
    getDefaultGraphicsQuality
  );
  const [show3DBuildings, setShow3DBuildings] = useState(true);
  const [mapReady, setMapReady] = useState(false);
  const [mobileControlsOpen, setMobileControlsOpen] = useState(false);

  const mapStyleRef = useRef(mapStyle);
  const atmosphereRef = useRef(atmosphere);
  const qualityRef = useRef(quality);
  const show3DBuildingsRef = useRef(show3DBuildings);
  const explorerPropsRef = useRef({
    explorerActive,
    explorerLocation,
    explorerGender,
  });
  explorerPropsRef.current = {
    explorerActive,
    explorerLocation,
    explorerGender,
  };
  const unmountedRef = useRef(false);
  const attachEpochRef = useRef(0);

  const syncExplorerToLayer = () => {
    const {
      explorerActive: active,
      explorerLocation: loc,
      explorerGender: gender,
    } = explorerPropsRef.current;
    if (!world3DRef.current) return;
    if (!active || !loc) {
      world3DRef.current.setExplorerState(null);
      return;
    }
    world3DRef.current.setExplorerState({
      active: true,
      lng: loc.lng,
      lat: loc.lat,
      heading: loc.heading,
      speed: loc.speed,
      gender,
    });
  };

  const attach3DWorld = async (map: maplibregl.Map) => {
    if (mapStyleRef.current === "satellite" || unmountedRef.current) return;
    if (map.getLayer("iium-3d-living-world")) {
      world3DRef.current?.setAtmosphere(atmosphereRef.current);
      world3DRef.current?.setQuality(qualityRef.current);
      world3DRef.current?.setVisible(show3DBuildingsRef.current);
      syncExplorerToLayer();
      return;
    }

    const epoch = ++attachEpochRef.current;
    try {
      const { createIium3DWorldLayer } = await import("./iium-3d-world-layer");
      if (
        unmountedRef.current ||
        attachEpochRef.current !== epoch ||
        mapRef.current !== map ||
        (mapStyleRef.current as MapStyleKey) === "satellite" ||
        map.getLayer("iium-3d-living-world")
      ) {
        return;
      }

      const controller = createIium3DWorldLayer(
        atmosphereRef.current,
        qualityRef.current
      );
      controller.setVisible(show3DBuildingsRef.current);
      world3DRef.current = controller;
      map.addLayer(controller.layer);
      syncExplorerToLayer();
    } catch (err) {
      if (!unmountedRef.current) {
        console.warn("Failed to dynamically load 3D world layer:", err);
      }
    }
  };

  useEffect(() => {
    mapStyleRef.current = mapStyle;
  }, [mapStyle]);

  useEffect(() => {
    qualityRef.current = quality;
    world3DRef.current?.setQuality(quality);
    const map = mapRef.current;
    if (!map) return;
    map.setPixelRatio(getTargetPixelRatio(quality));
    if (map.isStyleLoaded()) {
      applyImmersiveStyle(
        map,
        mapStyleRef.current === "immersive",
        atmosphereRef.current,
        show3DBuildingsRef.current,
        quality
      );
    }
  }, [quality]);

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
      qualityRef.current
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
      qualityRef.current
    );
  }, [show3DBuildings]);

  useEffect(() => {
    isPlacingRef.current = isPlacingCheckpoint;
  }, [isPlacingCheckpoint]);

  useEffect(() => {
    isMovingRef.current = Boolean(movingCheckpoint);
  }, [movingCheckpoint]);

  useEffect(() => {
    onMapClickRef.current = onMapClickForNewCheckpoint;
  }, [onMapClickForNewCheckpoint]);

  useEffect(() => {
    onUpdateMoveCoordsRef.current = onUpdateMoveCoords;
  }, [onUpdateMoveCoords]);

  useEffect(() => {
    onSelectRef.current = onSelectCheckpoint;
  }, [onSelectCheckpoint]);

  useEffect(() => {
    onToggleFollowRef.current = onToggleFollowUser;
  }, [onToggleFollowUser]);

  // Sync live Explorer 3D avatar & 40m radar pulse
  useEffect(() => {
    if (!world3DRef.current) return;
    if (!explorerActive || !explorerLocation) {
      world3DRef.current.setExplorerState(null);
      return;
    }
    world3DRef.current.setExplorerState({
      active: true,
      lng: explorerLocation.lng,
      lat: explorerLocation.lat,
      heading: explorerLocation.heading,
      speed: explorerLocation.speed,
      gender: explorerGender,
    });
  }, [explorerActive, explorerLocation, explorerGender, mapReady]);

  // Smooth chase-camera follow when Explorer Mode + Follow Me is enabled
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !explorerActive || !explorerLocation || !isFollowingUser) {
      wasFollowingRef.current = false;
      return;
    }

    if (!wasFollowingRef.current) {
      wasFollowingRef.current = true;
      map.flyTo({
        center: [explorerLocation.lng, explorerLocation.lat],
        zoom: Math.max(map.getZoom(), 18.8),
        pitch: show3DBuildingsRef.current ? 60 : 0,
        padding: { top: 80, bottom: 120, left: 20, right: 20 },
        duration: 850,
        essential: true,
      });
    } else {
      map.easeTo({
        center: [explorerLocation.lng, explorerLocation.lat],
        duration: 700,
        essential: true,
      });
    }
  }, [explorerActive, explorerLocation, isFollowingUser]);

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

    unmountedRef.current = false;
    const markers = markersRef.current;
    const initialQuality = qualityRef.current;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: MAP_STYLES.immersive.style,
      center: IIUM_CENTER,
      zoom: 16.3,
      pitch: 58,
      bearing: -18,
      minZoom: 13.5,
      maxZoom: 20.5,
      maxPitch: 68,
      attributionControl: false,
      pixelRatio: getTargetPixelRatio(initialQuality),
      canvasContextAttributes: {
        antialias: initialQuality !== "performance",
      },
      maxBounds: [
        [101.716, 3.236],
        [101.754, 3.269],
      ],
    });

    map.addControl(
      new maplibregl.NavigationControl({ visualizePitch: true }),
      "bottom-right"
    );

    const handleLoad = () => {
      applyImmersiveStyle(
        map,
        mapStyleRef.current === "immersive",
        atmosphereRef.current,
        show3DBuildingsRef.current,
        qualityRef.current
      );
      void attach3DWorld(map);
      setMapReady(true);
    };

    const handleStyleLoad = () => {
      applyImmersiveStyle(
        map,
        mapStyleRef.current === "immersive",
        atmosphereRef.current,
        show3DBuildingsRef.current,
        qualityRef.current
      );
      void attach3DWorld(map);
    };

    const handleClick = (e: maplibregl.MapMouseEvent) => {
      const coords = {
        lat: Number(e.lngLat.lat.toFixed(6)),
        lng: Number(e.lngLat.lng.toFixed(6)),
      };
      if (isMovingRef.current) {
        onUpdateMoveCoordsRef.current?.(coords);
        return;
      }
      if (isPlacingRef.current) {
        onMapClickRef.current(coords);
      }
    };

    const handleDragStart = () => {
      onToggleFollowRef.current?.(false);
    };

    map.on("load", handleLoad);
    map.on("style.load", handleStyleLoad);
    map.on("click", handleClick);
    map.on("dragstart", handleDragStart);

    mapRef.current = map;

    return () => {
      unmountedRef.current = true;
      attachEpochRef.current += 1;
      map.off("load", handleLoad);
      map.off("style.load", handleStyleLoad);
      map.off("click", handleClick);
      map.off("dragstart", handleDragStart);
      try {
        if (map.getLayer("iium-3d-living-world")) {
          map.removeLayer("iium-3d-living-world");
        }
      } catch {
        // Ignore if style was already torn down
      }
      world3DRef.current = null;
      moveMarkerRef.current?.remove();
      moveMarkerRef.current = null;
      markers.forEach((m) => m.remove());
      markers.clear();
      map.remove();
      mapRef.current = null;
    };
    // Mount MapLibre GL instance once; live updates flow through refs and dedicated effects.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update cursor when placing or relocating a checkpoint
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.getCanvas().style.cursor =
      isPlacingCheckpoint || movingCheckpoint ? "crosshair" : "";
  }, [isPlacingCheckpoint, movingCheckpoint]);

  // Draggable preview pin during Admin Checkpoint Relocation
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !movingCheckpoint || !moveDraftCoords) {
      moveMarkerRef.current?.remove();
      moveMarkerRef.current = null;
      return;
    }

    if (moveMarkerRef.current) {
      moveMarkerRef.current.setLngLat([
        moveDraftCoords.lng,
        moveDraftCoords.lat,
      ]);
      return;
    }

    const previewEl = document.createElement("div");
    previewEl.className = "flex flex-col items-center cursor-grab active:cursor-grabbing";
    previewEl.innerHTML = `
      <span class="mb-1 rounded-full bg-[#0f766e] px-2.5 py-0.5 text-[10px] font-black text-white shadow-lg">
        Drag or Click Map
      </span>
      <div class="flex h-10 w-10 items-center justify-center rounded-full border-[3px] border-white bg-[#10b981] text-white shadow-[0_8px_20px_rgba(15,118,110,0.5)] animate-bounce">
        📍
      </div>
      <span class="mt-0.5 h-3 w-3 rounded-full bg-[#0f766e]/40 ring-4 ring-[#10b981]/30"></span>
    `;

    const marker = new maplibregl.Marker({
      element: previewEl,
      anchor: "bottom",
      draggable: true,
    })
      .setLngLat([moveDraftCoords.lng, moveDraftCoords.lat])
      .addTo(map);

    marker.on("dragend", () => {
      const pos = marker.getLngLat();
      onUpdateMoveCoordsRef.current?.({
        lat: Number(pos.lat.toFixed(6)),
        lng: Number(pos.lng.toFixed(6)),
      });
    });

    moveMarkerRef.current = marker;
  }, [movingCheckpoint, moveDraftCoords]);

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
    const isMobile = typeof window !== "undefined" && window.innerWidth < 640;
    const mobileBottomPad =
      isMobile && selectedCheckpointId
        ? Math.round(window.innerHeight * 0.54)
        : 120;
    map.flyTo({
      center: [flyToTarget.lng, flyToTarget.lat],
      zoom: Math.max(map.getZoom(), isMobile ? 16.8 : 17.2),
      pitch: show3DBuildingsRef.current ? 60 : 0,
      padding: {
        top: isMobile ? 84 : 72,
        bottom: mobileBottomPad,
        left: isMobile ? 16 : 32,
        right: selectedCheckpointId && isWide ? 405 : isMobile ? 16 : 32,
      },
      duration: 900,
      essential: true,
    });
  }, [flyToTarget, selectedCheckpointId]);

  // Sync PokéStop-style Beacons & Living Bobbing Pixel Cat Markers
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
      const isRelocatingThis = movingCheckpoint?.id === cp.id;
      const isMissing = Boolean(stat?.hasMissing);
      const needsRefill = cp.food_status === "needs_refill";
      const isLow = cp.food_status === "low";

      const distMeters =
        explorerActive && explorerLocation
          ? haversineDistanceMeters(
              explorerLocation.lat,
              explorerLocation.lng,
              cp.lat,
              cp.lng
            )
          : null;
      const isInRange =
        distMeters !== null && distMeters <= INTERACTION_RADIUS_METERS;

      const ringColor = isMissing
        ? "#ef4444"
        : isInRange
          ? "#059669"
          : needsRefill
            ? "#f97316"
            : isLow
              ? "#f59e0b"
              : "#10b981";

      const moodBadge = isInRange
        ? `<span class="mb-0.5 rounded-full bg-[#059669] px-2 py-0.5 text-[9px] font-black tracking-wide text-white shadow-md ring-2 ring-white">✨ In Range · ${Math.max(1, Math.round(distMeters!))}m</span>`
        : isMissing
          ? `<span class="mb-0.5 rounded-full bg-[#ef4444] px-1.5 py-0.5 text-[9px] font-black tracking-wide text-white shadow-md">🚨 MISSING</span>`
          : needsRefill
            ? `<span class="mb-0.5 rounded-full bg-[#f97316] px-1.5 py-0.5 text-[9px] font-extrabold text-white shadow-md">🍖 Refill</span>`
            : stat?.hasAdoption
              ? `<span class="mb-0.5 rounded-full bg-[#ec4899] px-1.5 py-0.5 text-[9px] font-extrabold text-white shadow-md">💛 Adopt</span>`
              : distMeters !== null
                ? `<span class="mb-0.5 rounded-full bg-[#182320]/85 px-1.5 py-0.5 text-[9px] font-bold text-white shadow-sm">${formatDistanceMeters(distMeters)}</span>`
                : cpCats.length > 0
                  ? `<span class="mb-0.5 rounded-full bg-white/95 px-1.5 py-0.5 text-[9px] font-extrabold text-[#0f766e] shadow-sm border border-[#d1fae5]">💚 Fed</span>`
                  : "";

      const el = document.createElement("button");
      el.type = "button";
      el.className = cn(
        "iium-marker-btn group relative flex flex-col items-center focus:outline-none cursor-pointer transition-opacity",
        isRelocatingThis && "opacity-40 pointer-events-none"
      );
      el.setAttribute("aria-label", `${cp.name} — ${cpCats.length} cats`);

      const shortName = cp.name
        .replace(" & Feeding Spot", "")
        .replace(" Courtyard", "")
        .replace(" Walkway", "");

      el.innerHTML = `
        <div class="relative flex flex-col items-center" style="perspective: 220px;">
          ${moodBadge}
          <div class="relative z-10 flex items-center justify-center ${
            leadCat ? "animate-float-bob" : ""
          }">
            <div class="relative flex items-center justify-center rounded-2xl bg-white/95 p-1 shadow-[0_10px_22px_rgba(15,23,42,0.22)] transition-all ${
              isSelected ? "scale-115 ring-4 ring-[#0f766e]/30" : ""
            }" style="border: 2.5px solid ${ringColor};">
              ${
                leadCat
                  ? `<img src="${leadCat.pixel_avatar_url}" alt="${leadCat.name}" class="pixelated h-10 w-10 rounded-xl object-cover bg-[#faf7f2]" />`
                  : `<div class="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ecfdf5] text-[#0f766e] font-bold text-xs">🐾</div>`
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
        <div class="-mt-0.5 flex max-w-[148px] items-center gap-1 truncate rounded-full border px-2.5 py-0.5 text-[10.5px] font-extrabold shadow-md backdrop-blur-md transition-all ${
          isSelected
            ? "border-[#0f766e] bg-[#0f766e] text-white"
            : "border-white/80 bg-white/92 text-[#182320] group-hover:bg-[#182320] group-hover:text-white"
        }">
          <span class="size-1.5 shrink-0 rounded-full" style="background:${
            isSelected ? "#5eead4" : ringColor
          };"></span>
          <span class="truncate">${shortName}</span>
        </div>
      `;

      el.addEventListener("click", (evt) => {
        if (isPlacingRef.current || isMovingRef.current) return;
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
  }, [
    checkpoints,
    checkpointStats,
    selectedCheckpointId,
    movingCheckpoint?.id,
    explorerActive,
    explorerLocation,
    mapReady,
  ]);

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
    if (explorerActive && explorerLocation) {
      onToggleFollowUser?.(true);
      mapRef.current?.flyTo({
        center: [explorerLocation.lng, explorerLocation.lat],
        zoom: 18.8,
        pitch: show3DBuildings ? 60 : 0,
        padding: { top: 80, bottom: 120, left: 20, right: 20 },
        duration: 850,
        essential: true,
      });
      return;
    }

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
    <div className="relative h-full w-full">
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
      {isPlacingCheckpoint && !movingCheckpoint && (
        <div className="absolute left-1/2 top-24 z-30 flex w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 items-center gap-3 rounded-2xl border-2 border-primary bg-card/95 px-4 py-2.5 shadow-xl backdrop-blur-md sm:top-20">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <MapPinPlus className="size-4" />
          </div>
          <div className="min-w-0 flex-1">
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
            className="h-7 shrink-0 px-2.5 text-xs"
          >
            <X className="size-3.5" />
            Cancel
          </Button>
        </div>
      )}

      {/* Admin Move Checkpoint Relocation Bar */}
      {movingCheckpoint && moveDraftCoords && (
        <div className="absolute left-1/2 top-24 z-30 flex w-[calc(100%-1.5rem)] max-w-lg -translate-x-1/2 flex-col gap-2.5 rounded-2xl border-2 border-[#0f766e] bg-card/97 p-3 shadow-2xl backdrop-blur-md sm:top-20">
          <div className="flex items-start gap-2.5">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#e6f5f2] text-[#0f766e]">
              <Move className="size-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-extrabold text-foreground">
                Click on the campus map to set new position for{" "}
                <span className="text-[#0f766e]">{movingCheckpoint.name}</span>
              </p>
              <p className="mt-0.5 font-mono text-[11px] font-semibold text-muted-foreground">
                Preview: {moveDraftCoords.lat.toFixed(6)},{" "}
                {moveDraftCoords.lng.toFixed(6)} (or drag the green pin)
              </p>
            </div>
          </div>
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isSavingMove}
              onClick={onCancelMoveCheckpoint}
              className="h-8 px-3 text-xs"
            >
              <X className="size-3.5" />
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isSavingMove}
              onClick={onConfirmMoveCheckpoint}
              className="h-8 px-3 text-xs"
            >
              <Check className="size-3.5" />
              {isSavingMove ? "Saving..." : "Save New Coordinates"}
            </Button>
          </div>
        </div>
      )}

      {/* Mobile Compact Map Controls (Bottom-Left above dock) */}
      <div className="absolute bottom-[calc(7.1rem+env(safe-area-inset-bottom))] left-3 z-10 flex flex-col items-start gap-2 md:hidden">
        {mobileControlsOpen && (
          <div
            onTouchMove={(e) => e.stopPropagation()}
            onWheel={(e) => e.stopPropagation()}
            className="flex w-[calc(100vw-1.5rem)] max-w-[320px] flex-col gap-2 rounded-2xl border border-white/85 bg-white/95 p-2.5 shadow-xl backdrop-blur-md"
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant={show3DBuildings ? "default" : "outline"}
                aria-pressed={show3DBuildings}
                onClick={handleToggle3DBuildings}
                className="min-h-11 touch-manipulation rounded-full px-3 text-[11px] font-bold"
              >
                <Building2 className="size-3.5" />
                3D
              </Button>
              <div
                role="group"
                aria-label="Graphics quality preset"
                className="flex items-center gap-0.5 rounded-full border border-border bg-secondary/70 p-0.5"
              >
                {QUALITY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    title={opt.title}
                    aria-pressed={quality === opt.value}
                    onClick={() => setQuality(opt.value)}
                    className={cn(
                      "min-h-10 touch-manipulation rounded-full px-2.5 py-1 text-[10.5px] font-bold transition cursor-pointer",
                      quality === opt.value
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {opt.shortLabel}
                  </button>
                ))}
              </div>
              {mapStyle === "immersive" && (
                <div className="flex items-center gap-0.5 rounded-full border border-border bg-secondary/70 p-0.5">
                  {(
                    [
                      ["day", Sun, "Daylight"],
                      ["golden", Sunset, "Golden Hour"],
                      ["night", Moon, "Night"],
                    ] as const
                  ).map(([mode, Icon, label]) => (
                    <button
                      key={mode}
                      type="button"
                      title={label}
                      onClick={() => setAtmosphere(mode)}
                      className={cn(
                        "flex min-h-10 min-w-10 touch-manipulation items-center justify-center rounded-full transition cursor-pointer",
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

            <div className="flex flex-wrap items-center gap-1 rounded-xl bg-secondary/70 p-1">
              {(Object.keys(MAP_STYLES) as MapStyleKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleChangeStyle(key)}
                  className={cn(
                    "min-h-10 touch-manipulation flex-1 rounded-lg px-2 py-1 text-[10.5px] font-bold whitespace-nowrap transition-all cursor-pointer",
                    mapStyle === key
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {MAP_STYLES[key].label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center gap-1.5">
          {explorerActive && (
            <Button
              type="button"
              size="sm"
              variant={isFollowingUser ? "default" : "outline"}
              onClick={() => onToggleFollowUser?.(!isFollowingUser)}
              aria-label="Toggle GPS follow camera"
              aria-pressed={isFollowingUser}
              className={cn(
                "min-h-11 min-w-11 touch-manipulation rounded-full px-3 text-xs font-bold shadow-lg backdrop-blur-md",
                !isFollowingUser && "border-white/80 bg-white/92"
              )}
            >
              <LocateFixed className="size-4" />
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleRecenter}
            aria-label="Recenter map to IIUM"
            className="min-h-11 min-w-11 touch-manipulation rounded-full border-white/80 bg-white/92 px-3 text-xs font-bold shadow-lg backdrop-blur-md hover:bg-white"
          >
            <Compass className="size-4 text-primary" />
          </Button>
          <Button
            type="button"
            size="sm"
            variant={mobileControlsOpen ? "default" : "outline"}
            aria-label="Map layers and 3D controls"
            aria-expanded={mobileControlsOpen}
            onClick={() => setMobileControlsOpen((v) => !v)}
            className={cn(
              "min-h-11 min-w-11 touch-manipulation rounded-full px-3 text-xs font-bold shadow-lg backdrop-blur-md",
              !mobileControlsOpen && "border-white/80 bg-white/92"
            )}
          >
            <Layers className="size-4" />
            <span>3D</span>
          </Button>
        </div>
      </div>

      {/* Floating Map Controls (Bottom-Left Desktop) */}
      <div className="absolute bottom-5 left-3.5 z-10 hidden flex-col items-start gap-2 md:flex">
        <div className="flex items-center gap-1.5">
          {explorerActive && (
            <Button
              type="button"
              size="sm"
              variant={isFollowingUser ? "default" : "outline"}
              aria-pressed={isFollowingUser}
              onClick={() => onToggleFollowUser?.(!isFollowingUser)}
              className={cn(
                "min-h-11 touch-manipulation rounded-full px-3.5 text-xs font-bold shadow-lg backdrop-blur-md",
                !isFollowingUser && "border-white/80 bg-white/90"
              )}
            >
              <LocateFixed className="size-3.5" />
              {isFollowingUser ? "Following GPS" : "Follow Me"}
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleRecenter}
            className="min-h-11 touch-manipulation rounded-full border-white/80 bg-white/90 px-3.5 text-xs font-bold shadow-lg backdrop-blur-md hover:bg-white"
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

          {/* 3-Mode Graphics Quality Preset Toggle */}
          <div
            role="group"
            aria-label="Graphics quality preset"
            className="flex items-center gap-0.5 rounded-full border border-white/80 bg-white/90 p-0.5 shadow-lg backdrop-blur-md"
          >
            <span className="flex items-center pl-2 pr-1 text-[10.5px] font-bold text-muted-foreground">
              <Gauge className="size-3.5 text-primary" />
            </span>
            {QUALITY_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                title={opt.title}
                aria-pressed={quality === opt.value}
                onClick={() => setQuality(opt.value)}
                className={cn(
                  "h-7 rounded-full px-2.5 text-[11px] font-bold transition cursor-pointer",
                  quality === opt.value
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Day / Golden Hour / Night Atmosphere Toggle */}
          {mapStyle === "immersive" && (
            <div className="flex items-center gap-0.5 rounded-full border border-white/80 bg-white/90 p-0.5 shadow-lg backdrop-blur-md">
              {(
                [
                  ["day", Sun, "Daylight"],
                  ["golden", Sunset, "Golden Hour"],
                  ["night", Moon, "Night"],
                ] as const
              ).map(([mode, Icon, label]) => (
                <button
                  key={mode}
                  type="button"
                  title={label}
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

      {/* Visible, Non-Obscured OpenStreetMap ODbL & Tile Attribution Badge */}
      <div
        role="contentinfo"
        aria-label="Map data attribution"
        className="pointer-events-auto absolute bottom-[max(0.25rem,env(safe-area-inset-bottom))] right-2 z-10 flex items-center gap-1.5 rounded-full border border-border/80 bg-white/92 px-2.5 py-0.5 text-[9.5px] font-medium text-[#334155] shadow-xs backdrop-blur-md sm:text-[10px]"
      >
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-[#0f766e] hover:underline"
        >
          © OpenStreetMap contributors
        </a>
        <span aria-hidden="true" className="text-muted-foreground/60">·</span>
        <a
          href="https://openfreemap.org"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:underline"
        >
          OpenFreeMap
        </a>
        {mapStyle === "satellite" && (
          <>
            <span aria-hidden="true" className="text-muted-foreground/60">·</span>
            <span>Imagery © Esri</span>
          </>
        )}
      </div>
    </div>
  );
});
