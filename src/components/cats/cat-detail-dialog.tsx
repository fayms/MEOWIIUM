"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Heart,
  Home,
  ImagePlus,
  Images,
  MapPin,
  Pencil,
  Scissors,
  Sparkles,
  Trash2,
  Upload,
  Utensils,
  X,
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { CatSpritePicker } from "@/components/cats/cat-sprite-picker";
import {
  CAT_SPRITE_PRESETS,
  getCatSpriteBySrc,
  type CatSpritePreset,
} from "@/lib/cat-sprites";
import {
  compressOriginalImage,
  readFileAsDataUrl,
  validatePhotoFile,
} from "@/lib/image-utils";
import {
  deleteCatPhotoRecord,
  fetchCatPhotos,
  uploadCatPhotoRecord,
} from "@/lib/repository";
import type {
  AnnouncementType,
  Cat,
  CatPhoto,
  CatStatus,
  Checkpoint,
  UpdateCatInput,
} from "@/types/database";
import { cn, formatTimeAgo } from "@/lib/utils";

interface CatDetailDialogProps {
  cat: Cat | null;
  checkpoint: Checkpoint | null;
  checkpoints: Checkpoint[];
  isAdmin?: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onLogSighting: (catId: string) => Promise<void>;
  onJumpToCheckpoint: (checkpoint: Checkpoint) => void;
  onQuickAnnouncement: (type: AnnouncementType, cat: Cat) => void;
  onUpdateCat: (catId: string, updates: UpdateCatInput) => Promise<Cat>;
  onDeleteCat: (cat: Cat) => Promise<void>;
  onCatOriginalUrlCleared?: (catId: string) => void;
  onFeedback?: (message: string) => void;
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
  checkpoints,
  isAdmin = false,
  open,
  onOpenChange,
  onLogSighting,
  onJumpToCheckpoint,
  onQuickAnnouncement,
  onUpdateCat,
  onDeleteCat,
  onCatOriginalUrlCleared,
  onFeedback,
}: CatDetailDialogProps) {
  const galleryFileRef = useRef<HTMLInputElement | null>(null);

  const [showOriginal, setShowOriginal] = useState(false);
  const [sightingLogged, setSightingLogged] = useState(false);

  // Public Gallery state
  const [photos, setPhotos] = useState<CatPhoto[]>([]);
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [addPhotoOpen, setAddPhotoOpen] = useState(false);
  const [photoDraftUrl, setPhotoDraftUrl] = useState<string | null>(null);
  const [photoCaption, setPhotoCaption] = useState("");
  const [photoUploader, setPhotoUploader] = useState("");
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [confirmDeletePhotoId, setConfirmDeletePhotoId] = useState<
    string | null
  >(null);
  const [deletingPhotoId, setDeletingPhotoId] = useState<string | null>(null);

  // Admin Edit & Delete state
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editCheckpointId, setEditCheckpointId] = useState("");
  const [editStatus, setEditStatus] = useState<CatStatus>("campus_resident");
  const [editSprite, setEditSprite] = useState<CatSpritePreset>(
    CAT_SPRITE_PRESETS[0]
  );
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const [confirmingDeleteCat, setConfirmingDeleteCat] = useState(false);
  const [isDeletingCat, setIsDeletingCat] = useState(false);

  // Reset modal sub-states cleanly when opening a new cat or closing
  useEffect(() => {
    if (!open || !cat) {
      setShowOriginal(false);
      setAddPhotoOpen(false);
      setPhotoDraftUrl(null);
      setPhotoCaption("");
      setPhotoError(null);
      setLightboxIndex(null);
      setConfirmDeletePhotoId(null);
      setIsEditing(false);
      setEditError(null);
      setConfirmingDeleteCat(false);
      return;
    }

    setEditName(cat.name);
    setEditCheckpointId(cat.checkpoint_id);
    setEditStatus(cat.status);
    setEditSprite(
      getCatSpriteBySrc(cat.pixel_avatar_url) ?? {
        id: "custom",
        label: cat.pixel_style || "Preset",
        badge: "Current",
        src: cat.pixel_avatar_url,
        category: "classic",
        suggestedCoat: cat.coat_color,
      }
    );
    setIsEditing(false);
    setConfirmingDeleteCat(false);
    setAddPhotoOpen(false);
    setPhotoDraftUrl(null);
    setPhotoCaption("");
    setPhotoError(null);
    setLightboxIndex(null);
    setConfirmDeletePhotoId(null);

    let cancelled = false;
    setLoadingPhotos(true);
    fetchCatPhotos(cat.id)
      .then((rows) => {
        if (!cancelled) {
          setPhotos(rows);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingPhotos(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, cat]);

  const galleryPhotos = useMemo(() => {
    if (!cat) return [];
    const list = [...photos];
    if (
      cat.original_image_url &&
      !list.some((item) => item.image_url === cat.original_image_url)
    ) {
      list.push({
        id: "legacy-original",
        cat_id: cat.id,
        image_url: cat.original_image_url,
        caption: "Original sighting photo",
        uploaded_by: cat.spotter_name,
        created_at: cat.created_at,
      });
    }
    return list;
  }, [cat, photos]);

  if (!cat) return null;

  const statusMeta = STATUS_BADGE[cat.status];
  const primaryPhotoUrl =
    cat.original_image_url || galleryPhotos[0]?.image_url || null;
  const activeLightboxPhoto =
    lightboxIndex !== null ? galleryPhotos[lightboxIndex] ?? null : null;

  const handleLogSighting = async () => {
    await onLogSighting(cat.id);
    setSightingLogged(true);
    setTimeout(() => setSightingLogged(false), 2200);
  };

  const handleSelectGalleryFile = async (file: File | undefined) => {
    if (!file) return;
    const validationError = validatePhotoFile(file);
    if (validationError) {
      setPhotoError(validationError);
      return;
    }
    setPhotoError(null);
    try {
      const raw = await readFileAsDataUrl(file);
      setPhotoDraftUrl(raw);
    } catch {
      setPhotoError("Could not read that image file. Please try another.");
    }
  };

  const handleUploadGalleryPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoDraftUrl) {
      setPhotoError("Please select a photo to upload.");
      return;
    }

    setPhotoError(null);
    setUploadingPhoto(true);
    try {
      const compressed = await compressOriginalImage(photoDraftUrl, 1080);
      const created = await uploadCatPhotoRecord({
        cat_id: cat.id,
        image_data_url: compressed,
        caption: photoCaption.trim(),
        uploaded_by: photoUploader.trim() || "IIUM Student",
      });
      setPhotos((prev) => [created, ...prev]);
      setPhotoDraftUrl(null);
      setPhotoCaption("");
      setAddPhotoOpen(false);
      onFeedback?.(`Added photo to ${cat.name}'s gallery!`);
    } catch (err) {
      setPhotoError(
        err instanceof Error
          ? err.message
          : "Could not upload photo. Please try again."
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleDeletePhoto = async (photo: CatPhoto) => {
    if (!isAdmin) return;
    setDeletingPhotoId(photo.id);
    try {
      const res = await deleteCatPhotoRecord(photo, cat);
      setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
      if (res.clearedOriginalUrl) {
        onCatOriginalUrlCleared?.(cat.id);
      }
      setConfirmDeletePhotoId(null);
      setLightboxIndex(null);
      onFeedback?.("Deleted gallery photo.");
    } catch (err) {
      onFeedback?.(
        err instanceof Error ? err.message : "Failed to delete gallery photo."
      );
    } finally {
      setDeletingPhotoId(null);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    if (!editName.trim()) {
      setEditError("Cat name cannot be empty.");
      return;
    }
    setEditError(null);
    setIsSavingEdit(true);
    try {
      await onUpdateCat(cat.id, {
        name: editName.trim(),
        pixel_avatar_url: editSprite.src,
        pixel_style: editSprite.label,
        checkpoint_id: editCheckpointId || cat.checkpoint_id,
        status: editStatus,
      });
      setIsEditing(false);
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : "Could not update cat profile."
      );
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleConfirmDeleteCat = async () => {
    if (!isAdmin) return;
    setIsDeletingCat(true);
    try {
      await onDeleteCat(cat);
      setConfirmingDeleteCat(false);
      onOpenChange(false);
    } catch (err) {
      onFeedback?.(
        err instanceof Error ? err.message : "Failed to delete cat profile."
      );
    } finally {
      setIsDeletingCat(false);
    }
  };

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(val) => {
          if (!val) {
            setShowOriginal(false);
            setLightboxIndex(null);
          }
          onOpenChange(val);
        }}
      >
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <div className="flex flex-wrap items-center gap-1.5 pr-6">
              <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
              <Badge
                variant="secondary"
                className="font-[family-name:var(--font-pixel)] text-[10px]"
              >
                {cat.pixel_style}
              </Badge>
              {isAdmin && (
                <div className="ml-auto flex items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant={isEditing ? "default" : "outline"}
                    onClick={() => {
                      setIsEditing((v) => !v);
                      setConfirmingDeleteCat(false);
                    }}
                    className="h-7 px-2.5 text-[11px]"
                  >
                    <Pencil className="size-3" />
                    {isEditing ? "Close Edit" : "Edit Cat"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setConfirmingDeleteCat((v) => !v);
                      setIsEditing(false);
                    }}
                    className="h-7 border-[#f3c3c1] px-2.5 text-[11px] text-[#b42923] hover:bg-[#fdeceb] hover:text-[#b42923]"
                  >
                    <Trash2 className="size-3" />
                    Delete Cat
                  </Button>
                </div>
              )}
            </div>
            <DialogTitle className="text-2xl">{cat.name}</DialogTitle>
            <DialogDescription>
              {cat.coat_color} · {cat.age_group} ·{" "}
              {cat.gender === "unknown" ? "Gender unknown" : cat.gender}
            </DialogDescription>
          </DialogHeader>

          {/* Admin Delete Cat Confirmation Prompt */}
          {isAdmin && confirmingDeleteCat && (
            <div className="rounded-xl border border-[#f3c3c1] bg-[#fdeceb] p-3.5 text-xs">
              <p className="font-bold text-[#b42923]">
                Delete {cat.name}? This will permanently remove their profile
                and gallery photos.
              </p>
              <div className="mt-2.5 flex justify-end gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isDeletingCat}
                  onClick={() => setConfirmingDeleteCat(false)}
                  className="h-7 px-2.5 text-[11px]"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  disabled={isDeletingCat}
                  onClick={handleConfirmDeleteCat}
                  className="h-7 px-3 text-[11px]"
                >
                  {isDeletingCat ? "Deleting..." : "Confirm Delete"}
                </Button>
              </div>
            </div>
          )}

          {/* Admin Edit Mode Panel */}
          {isAdmin && isEditing && (
            <form
              onSubmit={handleSaveEdit}
              className="space-y-3 rounded-2xl border border-primary/30 bg-[#f0fdf9] p-3.5"
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-extrabold text-[#0c5c55]">
                  <Pencil className="size-3.5" />
                  Admin Cat Editor
                </span>
                <Badge variant="teal" className="text-[10px]">
                  Admin
                </Badge>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="edit-cat-name" className="text-xs">
                    Cat Name *
                  </Label>
                  <Input
                    id="edit-cat-name"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    maxLength={80}
                    required
                    className="h-8 bg-white text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs">Status</Label>
                  <Select
                    value={editStatus}
                    onValueChange={(v) => setEditStatus(v as CatStatus)}
                  >
                    <SelectTrigger className="h-8 bg-white text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="campus_resident">
                        Campus Resident
                      </SelectItem>
                      <SelectItem value="for_adoption">
                        Up for Adoption
                      </SelectItem>
                      <SelectItem value="missing">Missing</SelectItem>
                      <SelectItem value="adopted">Adopted</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <Label className="text-xs">Assigned Checkpoint</Label>
                  <Select
                    value={editCheckpointId}
                    onValueChange={setEditCheckpointId}
                  >
                    <SelectTrigger className="h-8 bg-white text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {checkpoints.map((cp) => (
                        <SelectItem key={cp.id} value={cp.id}>
                          {cp.name} ({cp.zone})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs">Choose Pixel Sprite Avatar</Label>
                  <span className="text-[11px] font-bold text-primary">
                    {editSprite.label}
                  </span>
                </div>
                <CatSpritePicker
                  selectedSrc={editSprite.src}
                  onSelect={setEditSprite}
                  compact
                />
              </div>

              {editError && (
                <p className="text-xs font-bold text-destructive">
                  {editError}
                </p>
              )}

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isSavingEdit}
                  onClick={() => setIsEditing(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={isSavingEdit}>
                  <Check className="size-3.5" />
                  {isSavingEdit ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </form>
          )}

          {/* Portrait Showcase */}
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-[#faf7f2] p-4 sm:flex-row">
            <div className="relative shrink-0">
              <img
                src={
                  showOriginal && primaryPhotoUrl
                    ? primaryPhotoUrl
                    : cat.pixel_avatar_url
                }
                alt={cat.name}
                className={cn(
                  "h-36 w-36 rounded-2xl border-2 border-primary/25 bg-white object-cover shadow-md",
                  !(showOriginal && primaryPhotoUrl) && "pixelated"
                )}
              />
              {primaryPhotoUrl && (
                <button
                  type="button"
                  onClick={() => setShowOriginal((v) => !v)}
                  className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-border bg-card px-2.5 py-0.5 text-[10px] font-bold text-foreground shadow-sm hover:bg-secondary cursor-pointer"
                >
                  {showOriginal ? "Show Pixel Sprite" : "View Real Photo"}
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
                <span className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-0.5 text-xs font-semibold">
                  <Scissors className="size-3 text-primary" />
                  {NEUTER_LABELS[cat.neutered_status]}
                </span>
                <span className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-0.5 text-xs font-semibold">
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

            <div className="space-y-2 rounded-xl border border-border bg-card p-3">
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
                  Health &amp; Identification Notes
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-foreground/90">
                  {cat.health_notes || "No additional notes logged yet."}
                </p>
              </div>

              <p className="pt-1 text-[11px] text-muted-foreground">
                Registered by{" "}
                <span className="font-semibold">{cat.spotter_name}</span>
              </p>
            </div>
          </div>

          {/* Public Cat Photo Gallery & Upload Form */}
          <div className="space-y-3 rounded-2xl border border-border bg-card p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Images className="size-4 text-primary" />
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-foreground">
                  Cat Photo Gallery ({galleryPhotos.length})
                </h3>
              </div>
              <Button
                type="button"
                size="sm"
                variant={addPhotoOpen ? "secondary" : "outline"}
                onClick={() => {
                  setAddPhotoOpen((v) => !v);
                  setPhotoError(null);
                }}
                className="h-7 px-2.5 text-[11px]"
              >
                <ImagePlus className="size-3.5 text-primary" />
                {addPhotoOpen ? "Close" : "Add Photo"}
              </Button>
            </div>

            {addPhotoOpen && (
              <form
                onSubmit={handleUploadGalleryPhoto}
                className="space-y-2.5 rounded-xl border border-dashed border-primary/40 bg-[#faf7f2] p-3"
              >
                <input
                  ref={galleryFileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) =>
                    handleSelectGalleryFile(e.target.files?.[0])
                  }
                />

                <div className="flex items-center gap-3">
                  {photoDraftUrl ? (
                    <img
                      src={photoDraftUrl}
                      alt="Upload preview"
                      className="h-16 w-16 shrink-0 rounded-xl border border-border object-cover"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => galleryFileRef.current?.click()}
                      className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-dashed border-primary/40 bg-white text-primary hover:bg-primary/5 cursor-pointer"
                    >
                      <Camera className="size-5" />
                    </button>
                  )}

                  <div className="flex-1 min-w-0 space-y-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => galleryFileRef.current?.click()}
                      className="h-7 text-[11px]"
                    >
                      <Upload className="size-3" />
                      {photoDraftUrl ? "Choose Another Photo" : "Select Photo"}
                    </Button>
                    <p className="text-[10.5px] text-muted-foreground">
                      JPG, PNG, or WebP up to 5 MB. Publicly visible on{" "}
                      {cat.name}&apos;s gallery.
                    </p>
                  </div>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  <Input
                    value={photoCaption}
                    onChange={(e) => setPhotoCaption(e.target.value)}
                    placeholder="Caption (optional, e.g. Nap outside LT1)"
                    maxLength={300}
                    className="h-8 bg-white text-xs"
                  />
                  <Input
                    value={photoUploader}
                    onChange={(e) => setPhotoUploader(e.target.value)}
                    placeholder="Your name (optional, e.g. Sis Lina)"
                    maxLength={80}
                    className="h-8 bg-white text-xs"
                  />
                </div>

                {photoError && (
                  <p className="text-[11px] font-bold text-destructive">
                    {photoError}
                  </p>
                )}

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] text-muted-foreground">
                    Confirm you have permission to share this photo publicly.
                  </span>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={uploadingPhoto || !photoDraftUrl}
                    className="h-7 px-3 text-[11px]"
                  >
                    {uploadingPhoto ? "Uploading..." : "Post Photo"}
                  </Button>
                </div>
              </form>
            )}

            {loadingPhotos ? (
              <p className="py-4 text-center text-xs text-muted-foreground">
                Loading gallery photos...
              </p>
            ) : galleryPhotos.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border bg-[#faf7f2] py-4 text-center text-xs text-muted-foreground">
                No gallery photos yet. Be the first to snap {cat.name}!
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {galleryPhotos.map((photo, index) => {
                  const isConfirming = confirmDeletePhotoId === photo.id;
                  const isDeletingThis = deletingPhotoId === photo.id;
                  return (
                    <div
                      key={photo.id}
                      className="group relative overflow-hidden rounded-xl border border-border bg-[#faf7f2]"
                    >
                      <button
                        type="button"
                        onClick={() => setLightboxIndex(index)}
                        className="block w-full text-left cursor-pointer"
                      >
                        <img
                          src={photo.image_url}
                          alt={photo.caption || `${cat.name} photo`}
                          className="aspect-square w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                        <div className="p-1.5">
                          {photo.caption && (
                            <p className="line-clamp-1 text-[10.5px] font-bold text-foreground">
                              {photo.caption}
                            </p>
                          )}
                          <p className="truncate text-[9.5px] text-muted-foreground">
                            {photo.uploaded_by} ·{" "}
                            {formatTimeAgo(photo.created_at)}
                          </p>
                        </div>
                      </button>

                      {isAdmin && (
                        <div className="absolute right-1.5 top-1.5 z-10 flex items-center gap-1">
                          {isConfirming ? (
                            <div className="flex items-center gap-1 rounded-full bg-white/95 p-0.5 shadow-md">
                              <button
                                type="button"
                                disabled={isDeletingThis}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setConfirmDeletePhotoId(null);
                                }}
                                className="rounded-full px-1.5 py-0.5 text-[9.5px] font-bold text-foreground hover:bg-secondary cursor-pointer"
                              >
                                No
                              </button>
                              <button
                                type="button"
                                disabled={isDeletingThis}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void handleDeletePhoto(photo);
                                }}
                                className="rounded-full bg-[#dc2626] px-1.5 py-0.5 text-[9.5px] font-bold text-white hover:bg-[#b91c1c] cursor-pointer"
                              >
                                {isDeletingThis ? "..." : "Del"}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              aria-label="Delete gallery photo"
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmDeletePhotoId(photo.id);
                              }}
                              className="flex size-6 items-center justify-center rounded-full bg-[#182320]/80 text-white shadow-sm transition hover:bg-[#dc2626] cursor-pointer"
                            >
                              <Trash2 className="size-3" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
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

      {/* Lightbox Modal Overlay */}
      {activeLightboxPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Cat photo lightbox"
          onClick={() => setLightboxIndex(null)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#121917] text-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold">
                  {activeLightboxPhoto.caption || cat.name}
                </p>
                <p className="text-[11px] text-white/70">
                  Uploaded by {activeLightboxPhoto.uploaded_by} ·{" "}
                  {formatTimeAgo(activeLightboxPhoto.created_at)}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {isAdmin && (
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    disabled={deletingPhotoId === activeLightboxPhoto.id}
                    onClick={() => handleDeletePhoto(activeLightboxPhoto)}
                    className="h-7 px-2.5 text-[11px]"
                  >
                    <Trash2 className="size-3" />
                    Delete
                  </Button>
                )}
                <button
                  type="button"
                  aria-label="Close lightbox"
                  onClick={() => setLightboxIndex(null)}
                  className="flex size-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            <div className="relative flex flex-1 items-center justify-center bg-black/50 p-3">
              <img
                src={activeLightboxPhoto.image_url}
                alt={activeLightboxPhoto.caption || cat.name}
                className="max-h-[68dvh] w-auto max-w-full rounded-lg object-contain"
              />
              {galleryPhotos.length > 1 && lightboxIndex !== null && (
                <>
                  <button
                    type="button"
                    aria-label="Previous photo"
                    onClick={() =>
                      setLightboxIndex(
                        (lightboxIndex - 1 + galleryPhotos.length) %
                          galleryPhotos.length
                      )
                    }
                    className="absolute left-3 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 cursor-pointer"
                  >
                    <ChevronLeft className="size-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next photo"
                    onClick={() =>
                      setLightboxIndex(
                        (lightboxIndex + 1) % galleryPhotos.length
                      )
                    }
                    className="absolute right-3 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 cursor-pointer"
                  >
                    <ChevronRight className="size-5" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
