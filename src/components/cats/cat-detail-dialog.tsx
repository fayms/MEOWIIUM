"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Heart,
  Home,
  MapPin,
  Scissors,
  Sparkles,
  Utensils,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import type { AnnouncementType, Cat, Checkpoint } from "@/types/database";
import { cn, formatTimeAgo } from "@/lib/utils";

interface CatDetailDialogProps {
  cat: Cat | null;
  checkpoint: Checkpoint | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onLogSighting: (catId: string) => Promise<void>;
  onJumpToCheckpoint: (checkpoint: Checkpoint) => void;
  onQuickAnnouncement: (type: AnnouncementType, cat: Cat) => void;
}

const NEUTER_LABELS: Record<Cat["neutered_status"], string> = {
  ear_tipped: "Ear-Tipped (TNR)",
  neutered: "Neutered / Spayed",
  not_neutered: "Not Neutered",
  unknown: "TNR Unknown",
};

const STATUS_BADGE: Record<
  Cat["status"],
  { label: string; variant: "teal" | "crimson" | "terracotta" | "emerald" }
> = {
  campus_resident: { label: "Campus Resident", variant: "teal" },
  missing: { label: "Missing Cat", variant: "crimson" },
  for_adoption: { label: "Up for Adoption", variant: "terracotta" },
  adopted: { label: "Adopted", variant: "emerald" },
};

export function CatDetailDialog({
  cat,
  checkpoint,
  open,
  onOpenChange,
  onLogSighting,
  onJumpToCheckpoint,
  onQuickAnnouncement,
}: CatDetailDialogProps) {
  const [showOriginal, setShowOriginal] = useState(false);
  const [sightingLogged, setSightingLogged] = useState(false);

  if (!cat) return null;

  const statusMeta = STATUS_BADGE[cat.status];

  const handleLogSighting = async () => {
    await onLogSighting(cat.id);
    setSightingLogged(true);
    setTimeout(() => setSightingLogged(false), 2200);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(val) => {
        if (!val) setShowOriginal(false);
        onOpenChange(val);
      }}
    >
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
            <Badge
              variant="secondary"
              className="font-[family-name:var(--font-pixel)] text-[10px]"
            >
              {cat.pixel_style}
            </Badge>
          </div>
          <DialogTitle className="text-2xl">{cat.name}</DialogTitle>
          <DialogDescription>
            {cat.coat_color} · {cat.age_group} ·{" "}
            {cat.gender === "unknown" ? "Gender unknown" : cat.gender}
          </DialogDescription>
        </DialogHeader>

        {/* Portrait Showcase */}
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-[#faf7f2] p-4 sm:flex-row">
          <div className="relative shrink-0">
            <img
              src={
                showOriginal && cat.original_image_url
                  ? cat.original_image_url
                  : cat.pixel_avatar_url
              }
              alt={cat.name}
              className={cn(
                "h-36 w-36 rounded-2xl border-2 border-primary/25 bg-white object-cover shadow-md",
                !(showOriginal && cat.original_image_url) && "pixelated"
              )}
            />
            {cat.original_image_url && (
              <button
                type="button"
                onClick={() => setShowOriginal((v) => !v)}
                className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-border bg-card px-2.5 py-0.5 text-[10px] font-bold text-foreground shadow-sm hover:bg-secondary cursor-pointer"
              >
                {showOriginal ? "Show Pixel Avatar" : "View Original Photo"}
              </button>
            )}
          </div>

          <div className="flex-1 space-y-2.5 text-center sm:text-left">
            {checkpoint && (
              <button
                type="button"
                onClick={() => {
                  onJumpToCheckpoint(checkpoint);
                  onOpenChange(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-2.5 py-1 text-xs font-bold text-accent-foreground hover:bg-[#d5ece7] cursor-pointer"
              >
                <MapPin className="size-3.5" />
                {checkpoint.name}
              </button>
            )}

            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <span className="inline-flex items-center gap-1 rounded-md bg-card border border-border px-2 py-0.5 text-xs font-semibold">
                <Scissors className="size-3 text-primary" />
                {NEUTER_LABELS[cat.neutered_status]}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-card border border-border px-2 py-0.5 text-xs font-semibold">
                <Eye className="size-3 text-muted-foreground" />
                Seen {formatTimeAgo(cat.last_seen_at)}
              </span>
            </div>

            <div className="flex items-center justify-center gap-1 sm:justify-start">
              <span className="mr-1 text-xs font-semibold text-muted-foreground">
                Friendliness:
              </span>
              {[1, 2, 3, 4, 5].map((n) => (
                <Heart
                  key={n}
                  className={cn(
                    "size-3.5",
                    n <= cat.friendliness
                      ? "fill-[#c86d44] text-[#c86d44]"
                      : "text-border"
                  )}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Details Grid */}
        <div className="space-y-3 text-sm">
          {cat.personality_tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {cat.personality_tags.map((tag) => (
                <Badge key={tag} variant="outline" className="bg-card">
                  <Sparkles className="size-3 text-[#c86d44]" />
                  {tag}
                </Badge>
              ))}
            </div>
          )}

          <div className="rounded-xl border border-border bg-card p-3 space-y-2">
            <div className="flex items-start gap-2">
              <Utensils className="mt-0.5 size-4 shrink-0 text-primary" />
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Favorite Food
                </p>
                <p className="text-xs font-medium text-foreground">
                  {cat.favorite_food || "Kibble & wet food"}
                </p>
              </div>
            </div>

            <Separator />

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Health & Identification Notes
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-foreground/90">
                {cat.health_notes || "No additional notes logged yet."}
              </p>
            </div>

            <p className="pt-1 text-[11px] text-muted-foreground">
              Registered by <span className="font-semibold">{cat.spotter_name}</span>
            </p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={handleLogSighting}
          >
            <CheckCircle2 className="size-3.5" />
            {sightingLogged ? "Sighting Logged!" : "I Spotted This Cat Now"}
          </Button>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                onOpenChange(false);
                onQuickAnnouncement("missing", cat);
              }}
              className="border-[#f3c3c1] text-[#b42923] hover:bg-[#fdeceb]"
            >
              <AlertTriangle className="size-3.5" />
              Report Missing
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                onOpenChange(false);
                onQuickAnnouncement("adoption", cat);
              }}
              className="border-[#ecc9b7] text-[#9b4924] hover:bg-[#fdf0e8]"
            >
              <Home className="size-3.5" />
              Post Adoption
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
