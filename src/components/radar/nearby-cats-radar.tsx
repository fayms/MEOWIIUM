"use client";

import React, { useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  MapPin,
  Navigation,
  Radio,
  Sparkles,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  formatDistanceMeters,
  haversineDistanceMeters,
  INTERACTION_RADIUS_METERS,
  RADAR_SWEEP_RADIUS_METERS,
} from "@/lib/geo";
import type { Cat, Checkpoint, LiveLocation } from "@/types/database";
import { cn } from "@/lib/utils";

interface DetectedRadarCat {
  cat: Cat;
  checkpoint: Checkpoint;
  distanceMeters: number;
  inImmediateRange: boolean;
}

interface NearbyCatsRadarProps {
  location: LiveLocation;
  checkpoints: Checkpoint[];
  cats: Cat[];
  onLocateCat: (cat: Cat, checkpoint: Checkpoint) => void;
}

export function NearbyCatsRadar({
  location,
  checkpoints,
  cats,
  onLocateCat,
}: NearbyCatsRadarProps) {
  const [expanded, setExpanded] = useState(false);

  const detectedCats = useMemo<DetectedRadarCat[]>(() => {
    const checkpointById = new Map(checkpoints.map((cp) => [cp.id, cp]));
    const matches: DetectedRadarCat[] = [];

    for (const cat of cats) {
      const cp = checkpointById.get(cat.checkpoint_id);
      if (!cp) continue;
      const dist = haversineDistanceMeters(
        location.lat,
        location.lng,
        cp.lat,
        cp.lng
      );
      if (dist <= RADAR_SWEEP_RADIUS_METERS) {
        matches.push({
          cat,
          checkpoint: cp,
          distanceMeters: dist,
          inImmediateRange: dist <= INTERACTION_RADIUS_METERS,
        });
      }
    }

    matches.sort((a, b) => a.distanceMeters - b.distanceMeters);
    return matches;
  }, [location.lat, location.lng, checkpoints, cats]);

  const immediateCount = useMemo(
    () => detectedCats.filter((d) => d.inImmediateRange).length,
    [detectedCats]
  );
  const nearest = detectedCats[0] ?? null;

  return (
    <>
      {/* Compact Live Radar Pill */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        aria-label="Toggle live nearby cats radar"
        className={cn(
          "pointer-events-auto min-h-11 touch-manipulation inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-extrabold shadow-xl backdrop-blur-md transition cursor-pointer",
          immediateCount > 0
            ? "border-[#10b981] bg-[#0f766e] text-white"
            : "border-white/85 bg-white/94 text-[#182320] hover:bg-white"
        )}
      >
        <span className="relative flex size-3 items-center justify-center">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
          <Radio className="relative size-3.5" />
        </span>
        <span>
          Radar: {detectedCats.length}{" "}
          {detectedCats.length === 1 ? "cat" : "cats"}
        </span>
        {nearest && (
          <span
            className={cn(
              "rounded-full px-1.5 py-0.5 text-[10px] font-black",
              immediateCount > 0
                ? "bg-white/20 text-white"
                : "bg-[#e6f5f2] text-[#0f766e]"
            )}
          >
            {formatDistanceMeters(nearest.distanceMeters)}
          </span>
        )}
        {expanded ? (
          <ChevronDown className="size-3.5 opacity-80" />
        ) : (
          <ChevronUp className="size-3.5 opacity-80" />
        )}
      </button>

      {/* Expandable Proximity Radar Sheet / Card */}
      {expanded && (
        <aside
          onTouchStart={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
          onWheel={(e) => e.stopPropagation()}
          className="fixed inset-x-0 bottom-0 z-30 flex max-h-[82dvh] flex-col overflow-hidden rounded-t-2xl border border-b-0 border-border bg-white/97 shadow-2xl backdrop-blur-xl md:absolute md:inset-x-auto md:bottom-20 md:right-3.5 md:max-h-[420px] md:w-[345px] md:rounded-2xl md:border-b"
        >
          {/* Mobile Drag Handle */}
          <div className="flex shrink-0 justify-center pt-2 pb-1 md:hidden">
            <span className="h-1 w-10 rounded-full bg-border" />
          </div>

          <div className="flex shrink-0 items-center justify-between border-b border-border/70 px-3.5 py-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#e6f5f2] text-[#0f766e]">
                <Radio className="size-4" />
              </span>
              <div className="min-w-0">
                <h3 className="truncate text-xs font-extrabold text-foreground">
                  Live Proximity Radar (150m Sweep)
                </h3>
                <p className="text-[10.5px] font-semibold text-muted-foreground">
                  {immediateCount} in 40m immediate range ·{" "}
                  {detectedCats.length} total nearby
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              aria-label="Close radar panel"
              className="min-h-11 min-w-11 touch-manipulation flex items-center justify-center rounded-full text-muted-foreground hover:bg-secondary cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </div>

          <div
            data-testid="radar-scroll-body"
            className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] space-y-2 md:pb-3"
            style={{ WebkitOverflowScrolling: "touch" }}
          >
            {detectedCats.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-[#faf7f2] p-5 text-center">
                <Navigation className="mx-auto mb-1.5 size-5 text-primary" />
                <p className="text-xs font-extrabold text-foreground">
                  No logged campus cats within 150m
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Walk toward SHAS Mosque, KICT Wakaf, or Mahallah checkpoints
                  to pick up cats on your live radar.
                </p>
              </div>
            ) : (
              detectedCats.map(({ cat, checkpoint, distanceMeters, inImmediateRange }) => (
                <div
                  key={cat.id}
                  className={cn(
                    "flex items-center gap-2.5 rounded-2xl border p-2.5 transition",
                    inImmediateRange
                      ? "border-[#86efac] bg-[#f0fdf4]"
                      : "border-border bg-card"
                  )}
                >
                  <img
                    src={cat.pixel_avatar_url}
                    alt={cat.name}
                    className="pixelated h-12 w-12 shrink-0 rounded-xl border border-border bg-[#faf7f2] object-contain"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-xs font-extrabold text-foreground">
                        {cat.name}
                      </p>
                      <Badge
                        variant={inImmediateRange ? "emerald" : "secondary"}
                        className="text-[9.5px] px-1.5 py-0"
                      >
                        {inImmediateRange ? (
                          <span className="inline-flex items-center gap-0.5">
                            <Sparkles className="size-2.5" />
                            In Range · {formatDistanceMeters(distanceMeters)}
                          </span>
                        ) : (
                          `Nearby · ${formatDistanceMeters(distanceMeters)}`
                        )}
                      </Badge>
                    </div>
                    <p className="mt-0.5 truncate text-[10.5px] font-semibold text-muted-foreground">
                      <MapPin className="mr-0.5 inline size-3 text-primary" />
                      {checkpoint.name}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant={inImmediateRange ? "default" : "outline"}
                    onClick={() => {
                      onLocateCat(cat, checkpoint);
                      setExpanded(false);
                    }}
                    className="min-h-11 touch-manipulation shrink-0 rounded-xl px-2.5 text-[11px] font-bold"
                  >
                    Locate
                  </Button>
                </div>
              ))
            )}
          </div>
        </aside>
      )}
    </>
  );
}
