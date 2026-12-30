"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  HeartHandshake,
  MapPin,
  Megaphone,
  Phone,
  Sparkles,
  Utensils,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PhotoLightbox } from "@/components/ui/photo-lightbox";
import type {
  Announcement,
  AnnouncementType,
  Cat,
  Checkpoint,
} from "@/types/database";
import { cn, formatTimeAgo } from "@/lib/utils";

const TYPE_META: Record<
  AnnouncementType,
  {
    label: string;
    variant: "crimson" | "teal" | "terracotta" | "indigo";
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  missing: { label: "Missing Cat", variant: "crimson", icon: AlertTriangle },
  new_cat: { label: "New Cat", variant: "teal", icon: Sparkles },
  adoption: { label: "Adoption", variant: "terracotta", icon: HeartHandshake },
  care_alert: { label: "Care Alert", variant: "indigo", icon: Utensils },
};

interface AnnouncementsPanelProps {
  announcements: Announcement[];
  checkpoints: Checkpoint[];
  cats: Cat[];
  isAdmin?: boolean;
  onCreateAnnouncement: () => void;
  onJumpToCheckpoint: (checkpoint: Checkpoint) => void;
  onSelectCat: (cat: Cat) => void;
  onToggleResolved: (
    announcementId: string,
    nextStatus: "active" | "resolved"
  ) => Promise<void>;
}

export function AnnouncementsPanel({
  announcements,
  checkpoints,
  cats,
  isAdmin = false,
  onCreateAnnouncement,
  onJumpToCheckpoint,
  onSelectCat,
  onToggleResolved,
}: AnnouncementsPanelProps) {
  const [filterType, setFilterType] = useState<"all" | AnnouncementType>("all");
  const [showResolved, setShowResolved] = useState(false);
  const [lightboxAnnouncement, setLightboxAnnouncement] =
    useState<Announcement | null>(null);

  const cpMap = useMemo(
    () => new Map(checkpoints.map((c) => [c.id, c])),
    [checkpoints]
  );
  const catMap = useMemo(() => new Map(cats.map((c) => [c.id, c])), [cats]);

  const filtered = useMemo(() => {
    return announcements.filter((a) => {
      if (!showResolved && a.status === "resolved") return false;
      if (filterType !== "all" && a.type !== filterType) return false;
      return true;
    });
  }, [announcements, filterType, showResolved]);

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      {/* Filter Bar */}
      <div className="shrink-0 space-y-2.5 border-b border-border px-3.5 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Megaphone className="size-4 text-[#c86d44]" />
            <span className="text-xs font-extrabold text-foreground">
              Campus Noticeboard
            </span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="terracotta"
            onClick={onCreateAnnouncement}
            className="h-7 px-2.5 text-[11px] touch-manipulation"
          >
            + Post Notice
          </Button>
        </div>

        <div className="flex flex-wrap gap-1">
          {(
            [
              ["all", "All"],
              ["missing", "Missing"],
              ["adoption", "Adoption"],
              ["new_cat", "New Cat"],
              ["care_alert", "Care"],
            ] as const
          ).map(([val, lbl]) => (
            <button
              key={val}
              type="button"
              onClick={() => setFilterType(val)}
              className={cn(
                "rounded-full px-2.5 py-1.5 text-[11px] font-bold transition touch-manipulation cursor-pointer",
                filterType === val
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-muted-foreground hover:text-foreground"
              )}
            >
              {lbl}
            </button>
          ))}
        </div>

        <label className="flex cursor-pointer items-center gap-1.5 py-1 text-[11px] font-medium text-muted-foreground touch-manipulation">
          <input
            type="checkbox"
            checked={showResolved}
            onChange={(e) => setShowResolved(e.target.checked)}
            className="size-3.5 accent-[#0f766e]"
          />
          Show resolved notices
        </label>
      </div>

      {/* Feed */}
      <div
        data-testid="announcements-scroll-body"
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y"
        style={{ WebkitOverflowScrolling: "touch" }}
      >
        <div className="space-y-2.5 p-3.5 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-card p-6 text-center">
              <p className="text-sm font-bold text-foreground">
                No notices in this category
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Post a missing cat alert, new campus sighting, or adoption
                listing to help IIUM cats!
              </p>
            </div>
          ) : (
            filtered.map((ann) => {
              const meta = TYPE_META[ann.type];
              const Icon = meta.icon;
              const cp = ann.checkpoint_id
                ? cpMap.get(ann.checkpoint_id)
                : null;
              const linkedCat = ann.cat_id ? catMap.get(ann.cat_id) : null;
              const avatar =
                ann.pixel_avatar_url || linkedCat?.pixel_avatar_url || null;

              return (
                <article
                  key={ann.id}
                  className={cn(
                    "rounded-xl border bg-card p-3 shadow-xs transition",
                    ann.status === "resolved"
                      ? "opacity-65 border-border"
                      : ann.type === "missing"
                        ? "border-[#f3c3c1]"
                        : "border-border"
                  )}
                >
                  <div className="flex items-start gap-2.5">
                    {avatar &&
                      (linkedCat ? (
                        <button
                          type="button"
                          onClick={() => onSelectCat(linkedCat)}
                          className="shrink-0 touch-manipulation cursor-pointer"
                          title={`Inspect ${linkedCat.name}`}
                        >
                          <img
                            src={avatar}
                            alt={ann.title}
                            className="pixelated h-12 w-12 rounded-xl border border-border bg-[#faf7f2] object-cover"
                          />
                        </button>
                      ) : ann.image_url ? (
                        <button
                          type="button"
                          onClick={() => setLightboxAnnouncement(ann)}
                          aria-label={`View photo for ${ann.title}`}
                          className="shrink-0 touch-manipulation cursor-pointer"
                          title="View photo"
                        >
                          <img
                            src={avatar}
                            alt={ann.title}
                            className="pixelated h-12 w-12 rounded-xl border border-border bg-[#faf7f2] object-cover"
                          />
                        </button>
                      ) : (
                        <div className="shrink-0">
                          <img
                            src={avatar}
                            alt={ann.title}
                            className="pixelated h-12 w-12 rounded-xl border border-border bg-[#faf7f2] object-cover"
                          />
                        </div>
                      ))}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge
                          variant={meta.variant}
                          className="text-[10px] px-2 py-0"
                        >
                          <Icon className="size-2.5" />
                          {meta.label}
                        </Badge>
                        {ann.status === "resolved" && (
                          <Badge
                            variant="emerald"
                            className="text-[10px] px-2 py-0"
                          >
                            Resolved
                          </Badge>
                        )}
                        <span className="ml-auto text-[10px] font-medium text-muted-foreground">
                          {formatTimeAgo(ann.created_at)}
                        </span>
                      </div>

                      <h4 className="mt-1.5 text-xs font-extrabold leading-snug text-foreground">
                        {ann.title}
                      </h4>
                      <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                        {ann.description}
                      </p>

                      {ann.image_url && (
                        <button
                          type="button"
                          onClick={() => setLightboxAnnouncement(ann)}
                          aria-label={`View full photo for ${ann.title}`}
                          className="mt-2 block w-full overflow-hidden rounded-lg border border-border text-left touch-manipulation cursor-pointer focus:outline-none focus:ring-2 focus:ring-ring"
                        >
                          <img
                            src={ann.image_url}
                            alt={ann.title}
                            className="max-h-36 w-full object-cover transition duration-200 hover:scale-[1.01] active:scale-[0.99]"
                          />
                        </button>
                      )}

                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        {cp && (
                          <button
                            type="button"
                            onClick={() => onJumpToCheckpoint(cp)}
                            className="inline-flex items-center gap-1 rounded-md bg-accent px-2 py-1 text-[10px] font-bold text-accent-foreground hover:bg-[#d5ece7] touch-manipulation cursor-pointer"
                          >
                            <MapPin className="size-2.5" />
                            {cp.name}
                          </button>
                        )}
                        {ann.contact_info && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-0.5 text-[10px] font-semibold text-foreground/80">
                            <Phone className="size-2.5 text-primary" />
                            {ann.contact_info}
                          </span>
                        )}
                      </div>

                      <div className="mt-2 flex items-center justify-between border-t border-border/70 pt-2">
                        <span className="text-[10px] font-medium text-muted-foreground">
                          By {ann.author_name}
                        </span>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() =>
                              onToggleResolved(
                                ann.id,
                                ann.status === "active" ? "resolved" : "active"
                              )
                            }
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-primary hover:underline cursor-pointer"
                          >
                            <CheckCircle2 className="size-3" />
                            {ann.status === "active"
                              ? ann.type === "missing"
                                ? "Mark Found"
                                : ann.type === "adoption"
                                  ? "Mark Adopted"
                                  : "Mark Resolved"
                              : "Reopen"}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>

      <PhotoLightbox
        photos={
          lightboxAnnouncement?.image_url
            ? [
                {
                  id: lightboxAnnouncement.id,
                  imageUrl: lightboxAnnouncement.image_url,
                  title: lightboxAnnouncement.title,
                  subtitle: `Posted by ${lightboxAnnouncement.author_name} · ${formatTimeAgo(lightboxAnnouncement.created_at)}`,
                  alt: lightboxAnnouncement.title,
                },
              ]
            : []
        }
        activeIndex={lightboxAnnouncement?.image_url ? 0 : null}
        onClose={() => setLightboxAnnouncement(null)}
      />
    </div>
  );
}
