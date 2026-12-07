"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import {
  Building2,
  Compass,
  Layers,
  MapPinPlus,
  X,
} from "lucide-react";
import type { Announcement, Cat, Checkpoint } from "@/types/database";
import { IIUM_CENTER } from "@/lib/seed-data";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type MapStyleKey = "liberty" | "bright" | "positron" | "satellite";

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
  liberty: {
    label: "Liberty 3D",
    style: "https://tiles.openfreemap.org/styles/liberty",
  },
  bright: {
    label: "Bright",
    style: "https://tiles.openfreemap.org/styles/bright",
  },
  positron: {
    label: "Minimal",
    style: "https://tiles.openfreemap.org/styles/positron",
  },
  satellite: {
    label: "Satellite / Drone",
    style: SATELLITE_STYLE,
  },
};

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
  const markersRef = useRef<Map<string, maplibregl.Marker>>(new Map());
  const isPlacingRef = useRef(isPlacingCheckpoint);
  const onMapClickRef = useRef(onMapClickForNewCheckpoint);
  const onSelectRef = useRef(onSelectCheckpoint);

  const [mapStyle, setMapStyle] = useState<MapStyleKey>("liberty");
  const [show3DBuildings, setShow3DBuildings] = useState(true);
  const [mapReady, setMapReady] = useState(false);
  const show3DBuildingsRef = useRef(show3DBuildings);

  const sync3DBuildings = (map: maplibregl.Map, visible: boolean) => {
    const style = map.getStyle();
    if (!style?.layers) return;

    const extrusionLayers = style.layers.filter(
      (layer) => layer.type === "fill-extrusion"
    );

    if (extrusionLayers.length > 0) {
      for (const layer of extrusionLayers) {
        map.setLayoutProperty(
          layer.id,
          "visibility",
          visible ? "visible" : "none"
        );
      }
      return;
    }

    if (visible && map.getSource("openmaptiles")) {
      const firstSymbolLayer = style.layers.find(
        (layer) => layer.type === "symbol"
      )?.id;
      map.addLayer(
        {
          id: "iium-3d-buildings",
          source: "openmaptiles",
          "source-layer": "building",
          type: "fill-extrusion",
          minzoom: 14,
          paint: {
            "fill-extrusion-color": "#e6dfd3",
            "fill-extrusion-height": ["coalesce", ["get", "render_height"], 12],
            "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
            "fill-extrusion-opacity": 0.72,
          },
        },
        firstSymbolLayer
      );
    }
  };

  useEffect(() => {
    show3DBuildingsRef.current = show3DBuildings;
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    sync3DBuildings(map, show3DBuildings);
  }, [show3DBuildings]);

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
      style: MAP_STYLES.liberty.style,
      center: IIUM_CENTER,
      zoom: 15.85,
      pitch: 34,
      bearing: -12,
      minZoom: 13.5,
      maxZoom: 19,
      maxBounds: [
        [101.716, 3.236],
        [101.754, 3.269],
      ],
    });

    map.addControl(
      new maplibregl.NavigationControl({ visualizePitch: true }),
      "bottom-right"
    );

    map.on("load", () => {
      sync3DBuildings(map, show3DBuildingsRef.current);
      setMapReady(true);
    });

    map.on("style.load", () => {
      sync3DBuildings(map, show3DBuildingsRef.current);
    });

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
    const map = mapRef.current;
    if (map) {
      map.setStyle(MAP_STYLES[next].style);
    }
  };

  // Fly to checkpoint when requested (padded for right-hand drawer when open)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !flyToTarget) return;
    const isWide = typeof window !== "undefined" && window.innerWidth >= 900;
    map.flyTo({
      center: [flyToTarget.lng, flyToTarget.lat],
      zoom: Math.max(map.getZoom(), 16.6),
      pitch: 36,
      padding: {
        top: 48,
        bottom: 96,
        left: 32,
        right: selectedCheckpointId && isWide ? 405 : 32,
      },
      duration: 850,
      essential: true,
    });
  }, [flyToTarget, selectedCheckpointId]);

  // Sync checkpoint HTML markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Remove stale markers
    const validIds = new Set(checkpoints.map((c) => c.id));
    markersRef.current.forEach((marker, id) => {
      if (!validIds.has(id)) {
        marker.remove();
        markersRef.current.delete(id);
      }
    });

    // Rebuild markers cleanly so avatars/counts/selected rings stay in sync
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current.clear();

    for (const cp of checkpoints) {
      const stat = checkpointStats.get(cp.id);
      const cpCats = stat?.cats ?? [];
      const leadCat = cpCats[0];
      const isSelected = cp.id === selectedCheckpointId;
      const isAlert = stat?.hasMissing || cp.food_status === "needs_refill";

      const el = document.createElement("button");
      el.type = "button";
      el.className = "iium-marker-btn group relative flex flex-col items-center focus:outline-none cursor-pointer";
      el.setAttribute("aria-label", `${cp.name} — ${cpCats.length} cats`);

      const borderColor = isSelected
        ? "#0f766e"
        : stat?.hasMissing
          ? "#cf3d35"
          : cp.food_status === "needs_refill"
            ? "#d97706"
            : "#0f766e";

      const badgeBg = stat?.hasMissing
        ? "#cf3d35"
        : cp.category === "care_point"
          ? "#4f46e5"
          : cp.category === "shelter"
            ? "#c86d44"
            : "#0f766e";

      el.innerHTML = `
        <div class="relative flex items-center justify-center">
          ${
            isAlert || isSelected
              ? `<span class="animate-pulse-ring absolute inset-0 rounded-2xl" style="background:${borderColor}; opacity:0.35;"></span>`
              : ""
          }
          <div class="relative flex items-center justify-center rounded-2xl bg-white p-1 shadow-lg transition-all ${
            isSelected ? "scale-110 ring-4 ring-[#0f766e]/25" : ""
          }" style="border: 2.5px solid ${borderColor};">
            ${
              leadCat
                ? `<img src="${leadCat.pixel_avatar_url}" alt="${leadCat.name}" class="pixelated h-10 w-10 rounded-xl object-cover bg-[#faf7f2]" />`
                : `<div class="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e6f4f1] text-[#0f766e] font-bold text-xs">🐾</div>`
            }
            <span class="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-extrabold text-white shadow-sm" style="background:${badgeBg};">
              ${cpCats.length}
            </span>
            ${
              stat?.hasMissing
                ? `<span title="Missing cat nearby" class="absolute -left-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#cf3d35] text-[10px] font-black text-white shadow-sm">!</span>`
                : ""
            }
          </div>
        </div>
        <div class="mt-1 max-w-[140px] truncate rounded-full border px-2.5 py-0.5 text-[11px] font-bold shadow-md backdrop-blur-xs transition-all ${
          isSelected
            ? "border-[#0f766e] bg-[#0f766e] text-white"
            : "border-[#e5ddd0] bg-white/95 text-[#182320] group-hover:bg-[#182320] group-hover:text-white"
        }">
          ${cp.name.replace(" & Feeding Spot", "").replace(" Courtyard", "")}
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
        pitch: next ? Math.max(map.getPitch(), 34) : 0,
        duration: 450,
      });
    }
  };

  const handleRecenter = () => {
    mapRef.current?.flyTo({
      center: IIUM_CENTER,
      zoom: 15.85,
      pitch: 34,
      bearing: -12,
      padding: { top: 24, bottom: 24, left: 24, right: 24 },
      duration: 850,
    });
  };

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="h-full w-full" />

      {/* Subtle loading veil before first tile paint */}
      {!mapReady && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[#faf7f2]/70 backdrop-blur-[2px]">
          <div className="flex items-center gap-3 rounded-2xl border border-border bg-card px-5 py-3 shadow-lg">
            <span className="size-3 animate-ping rounded-full bg-primary" />
            <span className="text-sm font-bold text-foreground">
              Loading IIUM Gombak OpenFreeMap...
            </span>
          </div>
        </div>
      )}

      {/* Drop Checkpoint Banner */}
      {isPlacingCheckpoint && (
        <div className="absolute left-1/2 top-4 z-20 flex -translate-x-1/2 items-center gap-3 rounded-2xl border-2 border-primary bg-card/95 px-4 py-2.5 shadow-xl backdrop-blur-md">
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

      {/* Floating Map Controls (Recenter + 3D Buildings + Style Switcher stacked cleanly on bottom-left) */}
      <div className="absolute bottom-5 left-3.5 z-10 flex flex-col items-start gap-2">
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleRecenter}
            className="h-8 rounded-xl bg-card/95 px-3 text-xs shadow-lg backdrop-blur-md"
          >
            <Compass className="size-3.5 text-primary" />
            Recenter IIUM
          </Button>
          <Button
            type="button"
            size="sm"
            variant={show3DBuildings ? "default" : "outline"}
            aria-pressed={show3DBuildings}
            onClick={handleToggle3DBuildings}
            className={cn(
              "h-8 rounded-xl px-3 text-xs shadow-lg backdrop-blur-md",
              !show3DBuildings && "bg-card/95"
            )}
          >
            <Building2 className="size-3.5" />
            3D Buildings
          </Button>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-border bg-card/95 p-1 shadow-lg backdrop-blur-md">
          <span className="flex items-center gap-1 px-1.5 text-[11px] font-bold text-muted-foreground">
            <Layers className="size-3.5 text-primary" />
          </span>
          {(Object.keys(MAP_STYLES) as MapStyleKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => handleChangeStyle(key)}
              className={cn(
                "rounded-lg px-2 py-1 text-[11px] font-bold transition-all cursor-pointer",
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
