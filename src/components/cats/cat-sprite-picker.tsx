"use client";

import React, { useMemo, useState } from "react";
import { Sparkles } from "lucide-react";
import {
  CAT_SPRITE_PRESETS,
  type CatSpriteCategory,
  type CatSpritePreset,
} from "@/lib/cat-sprites";
import { cn } from "@/lib/utils";

interface CatSpritePickerProps {
  selectedSrc: string;
  onSelect: (preset: CatSpritePreset) => void;
  compact?: boolean;
}

export function CatSpritePicker({
  selectedSrc,
  onSelect,
  compact = false,
}: CatSpritePickerProps) {
  const [filter, setFilter] = useState<"all" | CatSpriteCategory>("all");

  const filteredPresets = useMemo(() => {
    if (filter === "all") return CAT_SPRITE_PRESETS;
    return CAT_SPRITE_PRESETS.filter((preset) => preset.category === filter);
  }, [filter]);

  const iiumCount = useMemo(
    () => CAT_SPRITE_PRESETS.filter((p) => p.category === "iium").length,
    []
  );
  const classicCount = CAT_SPRITE_PRESETS.length - iiumCount;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            ["all", `All (${CAT_SPRITE_PRESETS.length})`],
            ["iium", `IIUM Specials (${iiumCount})`],
            ["classic", `Classic (${classicCount})`],
          ] as const
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => setFilter(val)}
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition cursor-pointer",
              filter === val
                ? "bg-primary text-primary-foreground shadow-xs"
                : "border border-border bg-card text-muted-foreground hover:text-foreground"
            )}
          >
            {val === "iium" && <Sparkles className="size-3" />}
            {label}
          </button>
        ))}
      </div>

      <div
        className={cn(
          "grid gap-1.5",
          compact
            ? "grid-cols-3 sm:grid-cols-4"
            : "grid-cols-3 sm:grid-cols-4 md:grid-cols-6"
        )}
      >
        {filteredPresets.map((preset) => {
          const active = preset.src === selectedSrc;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelect(preset)}
              className={cn(
                "group flex flex-col items-center gap-1 rounded-xl border p-2 text-center transition cursor-pointer",
                active
                  ? "border-primary bg-primary/10 ring-2 ring-primary/30 shadow-xs"
                  : "border-border bg-background hover:border-primary/50 hover:bg-accent/40"
              )}
            >
              <img
                src={preset.src}
                alt={preset.label}
                className="pixelated h-10 w-10 rounded-lg border border-border/60 bg-white transition group-hover:scale-105"
              />
              <span className="line-clamp-1 w-full text-[10.5px] font-extrabold text-foreground">
                {preset.label}
              </span>
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.25 text-[8.5px] font-bold",
                  preset.category === "iium"
                    ? "bg-[#e6f5f2] text-[#0f766e]"
                    : "bg-secondary text-muted-foreground"
                )}
              >
                {preset.badge}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
