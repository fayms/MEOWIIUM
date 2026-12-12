"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  ExternalLink,
  Heart,
  ImagePlus,
  MapPin,
  Megaphone,
  Move,
  Navigation,
  Scissors,
  Sparkles,
  Trash2,
  Utensils,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  formatDistanceMeters,
  INTERACTION_RADIUS_METERS,
} from "@/lib/geo";
import type { Announcement, Cat, Checkpoint, FoodStatus } from "@/types/database";
import { cn, formatTimeAgo } from "@/lib/utils";

const CATEGORY_LABELS: Record<
  Checkpoint["category"],
  { label: string; badge: "teal" | "terracotta" | "amber" | "indigo" }
> = {
  feeding_spot: { label: "Feeding Spot", badge: "teal" },
  shelter: { label: "Rain Shelter", badge: "terracotta" },
  nap_spot: { label: "Nap Spot", badge: "amber" },
  care_point: { label: "Care Point", badge: "indigo" },
};

const FOOD_STATUS_META: Record<
  FoodStatus,
  { label: string; badge: "emerald" | "amber" | "crimson" }
> = {
  stocked: { label: "Bowls Stocked", badge: "emerald" },
  low: { label: "Running Low", badge: "amber" },
  needs_refill: { label: "Needs Refill", badge: "crimson" },
};

interface CheckpointDrawerProps {
  checkpoint: Checkpoint | null;
  cats: Cat[];
  announcements: Announcement[];
  isAdmin?: boolean;
  explorerActive?: boolean;
  distanceMeters?: number | null;
  onClose: () => void;
  onSelectCat: (cat: Cat) => void;
  onAddCatHere: (checkpointId: string) => void;
  onAddAnnouncementHere: (checkpointId: string) => void;
  onLogFeeding: (
    checkpointId: string,
    fedBy: string,
    status: FoodStatus
  ) => Promise<void>;
  onStartMoveCheckpoint?: (checkpoint: Checkpoint) => void;
  onDeleteCheckpoint?: (checkpoint: Checkpoint) => Promise<void>;
}

export function CheckpointDrawer({
  checkpoint,
  cats,
  announcements,
  isAdmin = false,
  explorerActive = false,
  distanceMeters = null,
  onClose,
  onSelectCat,
  onAddCatHere,
  onAddAnnouncementHere,
  onLogFeeding,
  onStartMoveCheckpoint,
  onDeleteCheckpoint,
}: CheckpointDrawerProps) {
  const [feederName, setFeederName] = useState("");
  const [isUpdatingFeed, setIsUpdatingFeed] = useState(false);
  const [justUpdated, setJustUpdated] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    setConfirmingDelete(false);
  }, [checkpoint?.id]);

  if (!checkpoint) return null;

  const catMeta = CATEGORY_LABELS[checkpoint.category];
  const foodMeta = FOOD_STATUS_META[checkpoint.food_status];
  const activeAnns = announcements.filter((a) => a.status === "active");
  const isWithinInteractionRange =
    explorerActive &&
    distanceMeters !== null &&
    distanceMeters <= INTERACTION_RADIUS_METERS;

  const handleQuickFeed = async (status: FoodStatus) => {
    setIsUpdatingFeed(true);
    try {
      await onLogFeeding(checkpoint.id, feederName, status);
      setJustUpdated(true);
      setTimeout(() => setJustUpdated(false), 2000);
    } finally {
      setIsUpdatingFeed(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!onDeleteCheckpoint) return;
    setIsDeleting(true);
    try {
      await onDeleteCheckpoint(checkpoint);
      setConfirmingDelete(false);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <aside
      onTouchStart={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      className="fixed inset-x-0 bottom-0 top-auto z-30 flex max-h-[82dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-b-0 border-border bg-background/97 shadow-2xl backdrop-blur-md md:absolute md:inset-x-auto md:right-3 md:top-3 md:bottom-3 md:max-h-none md:w-[390px] md:rounded-2xl md:border-b"
    >
      {/* Mobile Bottom-Sheet Grab Handle */}
      <div className="flex shrink-0 justify-center bg-card pt-2 pb-0.5 md:hidden">
        <span className="h-1 w-10 rounded-full bg-border" />
      </div>

      {/* Header */}
      <div className="relative shrink-0 border-b border-border bg-card p-3.5 sm:p-4">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close checkpoint panel"
          className="min-h-11 min-w-11 touch-manipulation absolute right-2 top-2 flex items-center justify-center rounded-xl text-muted-foreground transition hover:bg-secondary hover:text-foreground cursor-pointer"
        >
          <X className="size-4" />
        </button>

        <div className="flex flex-wrap items-center gap-1.5 pr-8">
          <Badge variant={catMeta.badge}>{catMeta.label}</Badge>
          <Badge variant={foodMeta.badge}>{foodMeta.label}</Badge>
          <span className="text-[11px] font-semibold text-muted-foreground">
            {checkpoint.zone}
          </span>
        </div>

        <h2 className="mt-2 pr-6 text-lg font-extrabold leading-snug text-foreground">
          {checkpoint.name}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          {checkpoint.description}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] font-semibold text-foreground/80">
          <span className="inline-flex items-center gap-1">
            <Clock className="size-3.5 text-primary" />
            {checkpoint.feeding_schedule}
          </span>
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <MapPin className="size-3 text-[#c86d44]" />
            {checkpoint.lat.toFixed(4)}, {checkpoint.lng.toFixed(4)}
          </span>
          <a
            href={`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${checkpoint.lat},${checkpoint.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-secondary/70 px-2 py-0.5 text-[11px] font-bold text-primary transition hover:bg-primary hover:text-primary-foreground"
          >
            <ExternalLink className="size-3" />
            Street View
          </a>
        </div>
      </div>

      {/* Scrollable Body */}
      <div
        data-testid="checkpoint-scroll-body"
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y"
        style={{ WebkitOverflowScrolling: "touch" }}
      >
        <div className="space-y-4 p-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
          {/* 40m Live Explorer Proximity Banner */}
          {explorerActive && distanceMeters !== null && (
            <div
              className={cn(
                "rounded-2xl border p-3 space-y-2.5",
                isWithinInteractionRange
                  ? "border-[#86efac] bg-gradient-to-r from-[#ecfdf5] to-[#e6f5f2]"
                  : "border-border bg-[#faf7f2]"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 text-xs font-extrabold",
                    isWithinInteractionRange
                      ? "text-[#059669]"
                      : "text-foreground"
                  )}
                >
                  {isWithinInteractionRange ? (
                    <Sparkles className="size-3.5" />
                  ) : (
                    <Navigation className="size-3.5 text-primary" />
                  )}
                  {isWithinInteractionRange
                    ? `In Range · ${formatDistanceMeters(distanceMeters)}`
                    : `${formatDistanceMeters(distanceMeters)} away`}
                </span>
                <Badge
                  variant={isWithinInteractionRange ? "emerald" : "secondary"}
                  className="text-[10px]"
                >
                  {isWithinInteractionRange
                    ? "40m Check-In Unlocked"
                    : "Walk closer (<= 40m)"}
                </Badge>
              </div>

              {isWithinInteractionRange ? (
                <div className="flex flex-wrap gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    disabled={isUpdatingFeed}
                    onClick={() => handleQuickFeed("stocked")}
                    className="min-h-11 touch-manipulation flex-1 text-xs"
                  >
                    <Utensils className="size-3.5" />
                    Quick Log Feeding
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="terracotta"
                    onClick={() => onAddCatHere(checkpoint.id)}
                    className="min-h-11 touch-manipulation text-xs"
                  >
                    <Camera className="size-3.5" />
                    Spot Cat Here
                  </Button>
                  {cats[0] && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => onSelectCat(cats[0])}
                      className="min-h-11 touch-manipulation text-xs"
                    >
                      <ImagePlus className="size-3.5 text-primary" />
                      Add Photo
                    </Button>
                  )}
                </div>
              ) : (
                <p className="text-[11px] text-muted-foreground">
                  {formatDistanceMeters(distanceMeters)} away — walk within 40m
                  for one-tap live feeding &amp; sighting check-in.
                </p>
              )}
            </div>
          )}

          {/* Quick Bowl & Feeding Log Box */}
          <div className="rounded-xl border border-border bg-card p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-extrabold text-foreground">
                <Utensils className="size-3.5 text-primary" />
                Feeding Station Check-In
              </span>
              <span className="text-[11px] text-muted-foreground">
                Fed {formatTimeAgo(checkpoint.last_fed_at)} ·{" "}
                {checkpoint.last_fed_by}
              </span>
            </div>

            <div className="flex gap-2">
              <Input
                value={feederName}
                onChange={(e) => setFeederName(e.target.value)}
                placeholder="Your name (optional, e.g. Bro Amir)"
                className="h-8 text-xs"
              />
            </div>

            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="default"
                disabled={isUpdatingFeed}
                onClick={() => handleQuickFeed("stocked")}
                className="flex-1 h-8 text-xs"
              >
                <CheckCircle2 className="size-3.5" />
                {justUpdated ? "Updated!" : "Mark Fed & Stocked"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isUpdatingFeed}
                onClick={() => handleQuickFeed("needs_refill")}
                className="h-8 text-xs border-[#efd8a8] text-[#94620a] hover:bg-[#fef7e6]"
              >
                <AlertTriangle className="size-3.5" />
                Needs Refill
              </Button>
            </div>
          </div>

          {/* Active Alerts at this checkpoint */}
          {activeAnns.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
                Active Checkpoint Notices ({activeAnns.length})
              </h3>
              {activeAnns.map((ann) => (
                <div
                  key={ann.id}
                  className={cn(
                    "rounded-xl border p-3 text-xs",
                    ann.type === "missing"
                      ? "border-[#f3c3c1] bg-[#fdeceb]/70"
                      : ann.type === "adoption"
                        ? "border-[#ecc9b7] bg-[#fdf0e8]/80"
                        : "border-border bg-card"
                  )}
                >
                  <p className="font-bold text-foreground">{ann.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">
                    {ann.description}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Cats at this Checkpoint */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
                Resident & Spotted Cats ({cats.length})
              </h3>
              <Button
                type="button"
                size="sm"
                variant="terracotta"
                onClick={() => onAddCatHere(checkpoint.id)}
                className="h-7 px-2.5 text-[11px]"
              >
                <Camera className="size-3" />
                Add Cat Photo
              </Button>
            </div>

            {cats.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-card/70 p-6 text-center">
                <p className="text-sm font-bold text-foreground">
                  No cats logged at this spot yet
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Pick an IIUM pixel sprite and start its campus profile &amp;
                  photo gallery.
                </p>
                <Button
                  type="button"
                  size="sm"
                  className="mt-3"
                  onClick={() => onAddCatHere(checkpoint.id)}
                >
                  <Camera className="size-3.5" />
                  Register First Cat Here
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                {cats.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onSelectCat(cat)}
                    className="group flex w-full items-center gap-3 rounded-xl border border-border bg-card p-2.5 text-left transition hover:border-primary/50 hover:shadow-sm cursor-pointer"
                  >
                    <img
                      src={cat.pixel_avatar_url}
                      alt={cat.name}
                      className="pixelated h-14 w-14 shrink-0 rounded-xl border border-border bg-[#faf7f2] object-cover transition group-hover:scale-105"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <p className="truncate text-sm font-extrabold text-foreground">
                          {cat.name}
                        </p>
                        {cat.status === "missing" && (
                          <Badge variant="crimson" className="text-[10px] px-1.5 py-0">
                            Missing
                          </Badge>
                        )}
                        {cat.status === "for_adoption" && (
                          <Badge variant="terracotta" className="text-[10px] px-1.5 py-0">
                            Adopt
                          </Badge>
                        )}
                      </div>
                      <p className="truncate text-[11px] font-medium text-muted-foreground">
                        {cat.coat_color}
                      </p>
                      <div className="mt-1.5 flex items-center gap-2 text-[10px] font-semibold text-muted-foreground">
                        <span className="inline-flex items-center gap-0.5 text-[#c86d44]">
                          <Heart className="size-3 fill-current" />
                          {cat.friendliness}/5
                        </span>
                        {cat.neutered_status === "ear_tipped" && (
                          <span className="inline-flex items-center gap-0.5 text-primary">
                            <Scissors className="size-3" />
                            TNR
                          </span>
                        )}
                        <span className="ml-auto">
                          Seen {formatTimeAgo(cat.last_seen_at)}
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer Quick Actions */}
      <Separator className="shrink-0" />
      <div className="shrink-0 space-y-2 bg-card p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:pb-3">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={() => onAddCatHere(checkpoint.id)}
            className="flex-1"
          >
            <Camera className="size-3.5" />
            Register Cat
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onAddAnnouncementHere(checkpoint.id)}
          >
            <Megaphone className="size-3.5 text-[#c86d44]" />
            Announce
          </Button>
        </div>

        {isAdmin && (onStartMoveCheckpoint || onDeleteCheckpoint) && (
          confirmingDelete && onDeleteCheckpoint ? (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#f3c3c1] bg-[#fdeceb] px-2.5 py-2 text-[11px]">
              <span className="font-semibold text-[#b42923]">
                Delete spot{cats.length > 0 ? ` & ${cats.length} linked cat${cats.length === 1 ? "" : "s"}` : ""}?
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isDeleting}
                  onClick={() => setConfirmingDelete(false)}
                  className="h-6 px-2 text-[11px]"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  disabled={isDeleting}
                  onClick={handleConfirmDelete}
                  className="h-6 px-2 text-[11px]"
                >
                  {isDeleting ? "Deleting..." : "Confirm"}
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              {onStartMoveCheckpoint && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onStartMoveCheckpoint(checkpoint)}
                  className="flex-1 h-7 border-primary/35 text-[11px] text-primary hover:bg-primary/10"
                >
                  <Move className="size-3" />
                  Move Checkpoint
                </Button>
              )}
              {onDeleteCheckpoint && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setConfirmingDelete(true)}
                  className="flex-1 h-7 border-[#f3c3c1] text-[11px] text-[#b42923] hover:bg-[#fdeceb] hover:text-[#b42923]"
                >
                  <Trash2 className="size-3" />
                  Delete
                </Button>
              )}
            </div>
          )
        )}
      </div>
    </aside>
  );
}
