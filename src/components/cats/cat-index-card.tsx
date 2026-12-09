"use client";

import React from "react";
import { Heart, Scissors } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Cat, Checkpoint } from "@/types/database";
import { cn, formatTimeAgo } from "@/lib/utils";

interface CatIndexCardProps {
  cat: Cat;
  checkpointName?: string;
  isDiscovered: boolean;
  onInspect: (cat: Cat) => void;
}

export const CatIndexCard = React.memo(function CatIndexCard({
  cat,
  checkpointName,
  isDiscovered,
  onInspect,
}: CatIndexCardProps) {
  const shortCp = checkpointName
    ?.replace(" & Feeding Spot", "")
    .replace(" Courtyard", "");

  return (
    <button
      type="button"
      onClick={() => onInspect(cat)}
      className={cn(
        "group flex flex-col items-center rounded-2xl border p-2.5 text-center transition cursor-pointer",
        isDiscovered
          ? "border-emerald-200 bg-gradient-to-b from-white to-[#f0fdf9] hover:border-primary hover:shadow-md"
          : "border-border/80 bg-secondary/40 hover:border-primary/40 hover:bg-white"
      )}
    >
      <div className="relative mb-1.5 flex h-14 w-14 items-center justify-center rounded-2xl border border-border/60 bg-[#faf7f2]">
        <img
          src={cat.pixel_avatar_url}
          alt={isDiscovered ? cat.name : "Undiscovered cat"}
          className={cn(
            "pixelated h-12 w-12 object-contain transition",
            !isDiscovered && "cat-silhouette"
          )}
        />
        {cat.status === "missing" && (
          <span className="absolute -right-1 -top-1 rounded-full bg-[#ef4444] px-1.5 py-0.5 text-[8px] font-black text-white">
            !
          </span>
        )}
      </div>
      <p className="w-full truncate text-xs font-extrabold text-foreground">
        {isDiscovered ? cat.name : "???"}
      </p>
      <p className="w-full truncate text-[10px] font-semibold text-primary">
        {shortCp ?? "IIUM"}
      </p>
      <div className="mt-1 flex items-center justify-center gap-1.5 text-[9.5px] font-bold text-muted-foreground">
        {isDiscovered ? (
          <>
            <span className="inline-flex items-center gap-0.5 text-[#c86d44]">
              <Heart className="size-2.5 fill-current" />
              {cat.friendliness}
            </span>
            {cat.neutered_status === "ear_tipped" && (
              <Scissors className="size-2.5 text-primary" />
            )}
          </>
        ) : (
          <span className="text-[9px] italic">Tap to spot!</span>
        )}
      </div>
    </button>
  );
});

interface CheckpointListCardProps {
  checkpoint: Checkpoint;
  cats: Cat[];
  isSelected: boolean;
  onJump: (checkpoint: Checkpoint) => void;
}

export const CheckpointListCard = React.memo(function CheckpointListCard({
  checkpoint,
  cats,
  isSelected,
  onJump,
}: CheckpointListCardProps) {
  return (
    <button
      type="button"
      onClick={() => onJump(checkpoint)}
      className={cn(
        "flex w-full flex-col gap-2 rounded-2xl border p-3 text-left transition cursor-pointer",
        isSelected
          ? "border-primary bg-accent/60 shadow-xs"
          : "border-border/80 bg-white hover:border-primary/40"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-xs font-extrabold text-foreground">
            {checkpoint.name}
          </p>
          <p className="text-[11px] font-medium text-muted-foreground">
            {checkpoint.zone} · Fed {formatTimeAgo(checkpoint.last_fed_at)}
          </p>
        </div>
        <span
          className={cn(
            "mt-1 size-2.5 shrink-0 rounded-full",
            checkpoint.food_status === "stocked"
              ? "bg-emerald-500"
              : checkpoint.food_status === "low"
                ? "bg-amber-500"
                : "bg-red-500"
          )}
        />
      </div>
      <div className="flex items-center justify-between">
        <div className="flex items-center -space-x-1.5">
          {cats.slice(0, 4).map((c) => (
            <img
              key={c.id}
              src={c.pixel_avatar_url}
              alt={c.name}
              className="pixelated h-7 w-7 rounded-lg border-2 border-white bg-[#faf7f2]"
            />
          ))}
          {cats.length === 0 && (
            <span className="text-[11px] italic text-muted-foreground">
              No cats logged yet
            </span>
          )}
        </div>
        <Badge variant="secondary" className="text-[10px]">
          {cats.length} {cats.length === 1 ? "cat" : "cats"}
        </Badge>
      </div>
    </button>
  );
});
