"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Camera,
  Check,
  Heart,
  ImagePlus,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  CAT_SPRITE_PRESETS,
  type CatSpritePreset,
} from "@/lib/cat-sprites";
import {
  compressOriginalImage,
  readFileAsDataUrl,
  validatePhotoFile,
} from "@/lib/image-utils";
import { CatSpritePicker } from "@/components/cats/cat-sprite-picker";
import type {
  CatAgeGroup,
  CatGender,
  CatStatus,
  Checkpoint,
  NeuteredStatus,
  NewCatInput,
} from "@/types/database";
import { cn } from "@/lib/utils";

const COAT_PRESETS = [
  "Ginger Tabby (Oyen)",
  "Brown Tabby",
  "Mackerel Tabby",
  "Tuxedo (Black & White)",
  "Cow Cat (Black & White)",
  "Calico",
  "Dilute Calico",
  "Black (Void)",
  "Silver Grey Tabby",
  "White Fluffy",
  "Tortoiseshell",
  "Siamese Point",
  "Siamese / Ragdoll Point",
  "Ginger & White Bicolor",
  "Cream / Sandy",
];

const PERSONALITY_OPTIONS = [
  "Friendly",
  "Food Motivated",
  "Calm",
  "Playful",
  "Vocal",
  "Shy",
  "Lap Cat",
  "Photogenic",
  "Study Buddy",
  "Indoor Ready",
  "Spicy",
];

const DEFAULT_PRESET: CatSpritePreset =
  CAT_SPRITE_PRESETS.find((p) => p.id === "oyen") ?? CAT_SPRITE_PRESETS[0];

interface AddCatDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  checkpoints: Checkpoint[];
  defaultCheckpointId?: string | null;
  onSubmitCat: (
    input: NewCatInput,
    alsoAnnounce: boolean
  ) => Promise<void>;
}

export function AddCatDialog({
  open,
  onOpenChange,
  checkpoints,
  defaultCheckpointId,
  onSubmitCat,
}: AddCatDialogProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedSprite, setSelectedSprite] =
    useState<CatSpritePreset>(DEFAULT_PRESET);
  const [rawPhotoUrl, setRawPhotoUrl] = useState<string | null>(null);

  // Cat inquiry form fields
  const [name, setName] = useState("");
  const [checkpointId, setCheckpointId] = useState<string>(
    defaultCheckpointId || checkpoints[0]?.id || ""
  );
  const [coatColor, setCoatColor] = useState(DEFAULT_PRESET.suggestedCoat);
  const [gender, setGender] = useState<CatGender>("unknown");
  const [ageGroup, setAgeGroup] = useState<CatAgeGroup>("adult");
  const [neuteredStatus, setNeuteredStatus] =
    useState<NeuteredStatus>("unknown");
  const [friendliness, setFriendliness] = useState(4);
  const [personalityTags, setPersonalityTags] = useState<string[]>([
    "Friendly",
    "Food Motivated",
  ]);
  const [favoriteFood, setFavoriteFood] = useState("Dry kibble & wet pouch");
  const [healthNotes, setHealthNotes] = useState("");
  const [status, setStatus] = useState<CatStatus>("campus_resident");
  const [spotterName, setSpotterName] = useState("");
  const [alsoAnnounce, setAlsoAnnounce] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open && defaultCheckpointId) {
      setCheckpointId(defaultCheckpointId);
    } else if (open && !checkpointId && checkpoints[0]) {
      setCheckpointId(checkpoints[0].id);
    }
  }, [open, defaultCheckpointId, checkpointId, checkpoints]);

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    const validationError = validatePhotoFile(file);
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }
    setErrorMsg(null);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setRawPhotoUrl(dataUrl);
    } catch {
      setErrorMsg("Could not read that image file. Please try another photo.");
    }
  };

  const handleSelectSprite = (preset: CatSpritePreset) => {
    setSelectedSprite(preset);
    setCoatColor(preset.suggestedCoat);
  };

  const toggleTag = (tag: string) => {
    setPersonalityTags((prev) =>
      prev.includes(tag)
        ? prev.filter((t) => t !== tag)
        : prev.length < 5
          ? [...prev, tag]
          : prev
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg("Please give this IIUM cat a name or nickname.");
      return;
    }
    if (!checkpointId) {
      setErrorMsg("Please select which IIUM checkpoint you spotted the cat at.");
      return;
    }

    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const compressedPhoto = rawPhotoUrl
        ? await compressOriginalImage(rawPhotoUrl, 1080)
        : null;

      await onSubmitCat(
        {
          checkpoint_id: checkpointId,
          name: name.trim(),
          coat_color: coatColor,
          gender,
          age_group: ageGroup,
          neutered_status: neuteredStatus,
          friendliness,
          personality_tags: personalityTags,
          favorite_food: favoriteFood.trim() || "Kibble & water",
          health_notes: healthNotes.trim(),
          original_image_data_url: compressedPhoto,
          pixel_avatar_data_url: selectedSprite.src,
          pixel_style: selectedSprite.label,
          status,
          spotter_name: spotterName.trim() || "IIUM Student",
        },
        alsoAnnounce
      );

      // Reset form cleanly
      setName("");
      setHealthNotes("");
      setRawPhotoUrl(null);
      setSelectedSprite(DEFAULT_PRESET);
      setCoatColor(DEFAULT_PRESET.suggestedCoat);
      onOpenChange(false);
    } catch (err) {
      console.error(err);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Could not save cat profile. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Badge
              variant="teal"
              className="font-[family-name:var(--font-pixel)] text-[10px]"
            >
              IIUM SPRITE STUDIO
            </Badge>
            <Badge variant="terracotta">IIUM Cat Registry</Badge>
          </div>
          <DialogTitle className="text-xl">
            Register a Campus Cat &amp; Choose Pixel Sprite
          </DialogTitle>
          <DialogDescription>
            Pick an IIUM pixel sprite avatar for the map pin and optionally
            attach a real photo to start the cat&apos;s public gallery.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* STEP 1: Expanded Pixel Sprite Presets + Optional Real Photo */}
          <div className="space-y-4 rounded-2xl border border-border bg-card p-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="size-4 text-primary" />
                <h3 className="text-sm font-extrabold text-foreground">
                  1. Pick a Quick IIUM Pixel Sprite ({CAT_SPRITE_PRESETS.length}{" "}
                  Presets)
                </h3>
              </div>
              <Badge variant="outline" className="text-[10.5px]">
                {selectedSprite.label} · {selectedSprite.badge}
              </Badge>
            </div>

            <div className="grid gap-4 md:grid-cols-[175px_1fr]">
              {/* Selected Sprite Preview Card */}
              <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-[#faf7f2] p-3">
                <div className="relative">
                  <img
                    src={selectedSprite.src}
                    alt={selectedSprite.label}
                    className="pixelated h-28 w-28 rounded-xl border-2 border-primary/30 bg-white shadow-md sm:h-32 sm:w-32"
                  />
                  <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#182320] px-2.5 py-0.5 font-[family-name:var(--font-pixel)] text-[9px] text-[#f6fffd] shadow-xs">
                    {selectedSprite.badge.toUpperCase()}
                  </span>
                </div>
                <p className="mt-3 text-center text-xs font-extrabold text-foreground">
                  {selectedSprite.label}
                </p>
                <p className="text-center text-[10.5px] text-muted-foreground">
                  {selectedSprite.suggestedCoat}
                </p>
              </div>

              {/* Sprite Library Grid with Category Filter Tabs */}
              <CatSpritePicker
                selectedSrc={selectedSprite.src}
                onSelect={handleSelectSprite}
              />
            </div>

            {/* Optional Real Photo Upload -> saved to cat-photos gallery */}
            <div className="rounded-xl border border-dashed border-border bg-[#faf7f2] p-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => handleFileChange(e.target.files?.[0])}
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {rawPhotoUrl ? (
                    <img
                      src={rawPhotoUrl}
                      alt="Initial cat photo preview"
                      className="h-14 w-14 shrink-0 rounded-xl border border-border bg-white object-cover shadow-xs"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Camera className="size-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-foreground">
                      Initial Cat Photo (Optional)
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {rawPhotoUrl
                        ? "Photo ready — saved directly to the cat's public photo gallery."
                        : "Upload a JPG, PNG, or WebP photo (max 5 MB) for the cat's gallery."}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {rawPhotoUrl ? (
                      <Upload className="size-3.5 text-primary" />
                    ) : (
                      <ImagePlus className="size-3.5 text-primary" />
                    )}
                    {rawPhotoUrl ? "Change Photo" : "Add Photo"}
                  </Button>
                  {rawPhotoUrl && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setRawPhotoUrl(null)}
                      aria-label="Remove attached photo"
                    >
                      <X className="size-3.5" />
                    </Button>
                  )}
                </div>
              </div>
              <p className="mt-2 text-[10.5px] leading-snug text-muted-foreground">
                By uploading a photo, you confirm you hold the rights to share it
                and license it for public gallery display on MEOWIIUM.
              </p>
            </div>
          </div>

          {/* STEP 2: Cat Information Inquiry */}
          <div className="space-y-4 rounded-2xl border border-border bg-card p-4 shadow-xs">
            <div className="flex items-center gap-2">
              <Sparkles className="size-4 text-[#c86d44]" />
              <h3 className="text-sm font-extrabold text-foreground">
                2. Tell Us About This Cat
              </h3>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cat-name">Cat Name / Nickname *</Label>
                <Input
                  id="cat-name"
                  placeholder="e.g. Oyen KICT, Comot, Pak Tam..."
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label>IIUM Checkpoint Spotted At *</Label>
                <Select value={checkpointId} onValueChange={setCheckpointId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose checkpoint" />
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

              <div className="space-y-1.5">
                <Label>Coat Color &amp; Markings</Label>
                <Select value={coatColor} onValueChange={setCoatColor}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {COAT_PRESETS.map((coat) => (
                      <SelectItem key={coat} value={coat}>
                        {coat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label>Gender</Label>
                  <Select
                    value={gender}
                    onValueChange={(v) => setGender(v as CatGender)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="unknown">Not sure</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>Age Group</Label>
                  <Select
                    value={ageGroup}
                    onValueChange={(v) => setAgeGroup(v as CatAgeGroup)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="kitten">Kitten</SelectItem>
                      <SelectItem value="young">Young</SelectItem>
                      <SelectItem value="adult">Adult</SelectItem>
                      <SelectItem value="senior">Senior</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>TNR / Neutered Status</Label>
                <Select
                  value={neuteredStatus}
                  onValueChange={(v) => setNeuteredStatus(v as NeuteredStatus)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ear_tipped">
                      Ear-Tipped (TNR Neutered)
                    </SelectItem>
                    <SelectItem value="neutered">Neutered / Spayed</SelectItem>
                    <SelectItem value="not_neutered">Not Neutered</SelectItem>
                    <SelectItem value="unknown">Not sure</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Listing Status</Label>
                <Select
                  value={status}
                  onValueChange={(v) => setStatus(v as CatStatus)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="campus_resident">
                      Campus Resident
                    </SelectItem>
                    <SelectItem value="for_adoption">Up for Adoption</SelectItem>
                    <SelectItem value="missing">Missing</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Friendliness Rating */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-[#faf7f2] px-3.5 py-2.5">
              <div>
                <Label>Friendliness Toward Students</Label>
                <p className="text-[11px] text-muted-foreground">
                  1 = Very shy · 5 = Instant purr machine
                </p>
              </div>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setFriendliness(n)}
                    className={cn(
                      "flex size-8 items-center justify-center rounded-lg border transition cursor-pointer",
                      n <= friendliness
                        ? "border-[#c86d44] bg-[#fdf0e8] text-[#c86d44]"
                        : "border-border bg-card text-muted-foreground/40 hover:text-muted-foreground"
                    )}
                    title={`${n} / 5 friendliness`}
                  >
                    <Heart
                      className={cn("size-4", n <= friendliness && "fill-current")}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Personality Tags */}
            <div className="space-y-1.5">
              <Label>Personality Traits (up to 5)</Label>
              <div className="flex flex-wrap gap-1.5">
                {PERSONALITY_OPTIONS.map((tag) => {
                  const active = personalityTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition cursor-pointer",
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background text-foreground/80 hover:bg-secondary"
                      )}
                    >
                      {active && <Check className="size-3" />}
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="fav-food">Favorite Food</Label>
                <Input
                  id="fav-food"
                  placeholder="e.g. Tuna wet food, salmon kibble"
                  value={favoriteFood}
                  onChange={(e) => setFavoriteFood(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="spotter-name">Your Name / Kulliyyah</Label>
                <Input
                  id="spotter-name"
                  placeholder="e.g. Sis Aisyah · KICT"
                  value={spotterName}
                  onChange={(e) => setSpotterName(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="health-notes">
                Health, Distinguishing Marks &amp; Notes
              </Label>
              <Textarea
                id="health-notes"
                placeholder="e.g. Small white sock on front left paw, loves sleeping near wakaf steps, looks healthy..."
                value={healthNotes}
                onChange={(e) => setHealthNotes(e.target.value)}
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#b5dfd8] bg-[#e6f5f2]/60 px-3.5 py-2.5 text-xs font-semibold text-[#0c5c55]">
              <input
                type="checkbox"
                checked={alsoAnnounce}
                onChange={(e) => setAlsoAnnounce(e.target.checked)}
                className="size-4 rounded accent-[#0f766e]"
              />
              Also post a &ldquo;New Cat Spotted&rdquo; announcement to the IIUM board
            </label>
          </div>

          {errorMsg && (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs font-bold text-destructive">
              {errorMsg}
            </p>
          )}

          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting} className="px-6">
              {isSubmitting ? "Saving Cat..." : "Save Cat Profile"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
