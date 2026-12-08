"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Camera,
  Check,
  Heart,
  ImagePlus,
  Sparkles,
  Upload,
  Wand2,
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
  compressOriginalImage,
  createPixelCatSprite,
  pixelateImageToDataUrl,
  readFileAsDataUrl,
  type PixelCatVariant,
} from "@/lib/pixelate";
import type {
  CatAgeGroup,
  CatGender,
  CatStatus,
  Checkpoint,
  NeuteredStatus,
  NewCatInput,
  PixelFrame,
  PixelPalette,
  PixelResolution,
  PixelateOptions,
} from "@/types/database";
import { cn } from "@/lib/utils";

const COAT_PRESETS = [
  "Ginger Tabby (Oyen)",
  "Tuxedo (Black & White)",
  "Calico",
  "Black (Void)",
  "Silver Grey Tabby",
  "White Fluffy",
  "Tortoiseshell",
  "Siamese Point",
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

const SAMPLE_SPRITES: { key: PixelCatVariant; label: string; coat: string }[] = [
  { key: "oyen", label: "Oyen", coat: "Ginger Tabby (Oyen)" },
  { key: "tuxedo", label: "Tuxedo", coat: "Tuxedo (Black & White)" },
  { key: "calico", label: "Calico", coat: "Calico" },
  { key: "void", label: "Void", coat: "Black (Void)" },
  { key: "siamese", label: "Siamese", coat: "Siamese Point" },
  { key: "white_fluff", label: "White", coat: "White Fluffy" },
];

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

  // Uploaded photo & Pixelator state
  const [rawPhotoUrl, setRawPhotoUrl] = useState<string | null>(null);
  const [pixelAvatarUrl, setPixelAvatarUrl] = useState<string>(() =>
    createPixelCatSprite("oyen")
  );
  const [isUsingUploadedPhoto, setIsUsingUploadedPhoto] = useState(false);
  const [isPixelating, setIsPixelating] = useState(false);
  const [pixelOpts, setPixelOpts] = useState<PixelateOptions>({
    resolution: 24,
    palette: "auto",
    frame: "iium-teal",
    zoom: 1.15,
    offsetX: 0,
    offsetY: 0,
  });

  // Cat inquiry form fields
  const [name, setName] = useState("");
  const [checkpointId, setCheckpointId] = useState<string>(
    defaultCheckpointId || checkpoints[0]?.id || ""
  );
  const [coatColor, setCoatColor] = useState("Ginger Tabby (Oyen)");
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

  // Re-generate pixel avatar live whenever photo or pixel options change
  useEffect(() => {
    if (!rawPhotoUrl || !isUsingUploadedPhoto) return;
    let cancelled = false;
    setIsPixelating(true);

    pixelateImageToDataUrl(rawPhotoUrl, pixelOpts)
      .then((result) => {
        if (!cancelled) {
          setPixelAvatarUrl(result);
        }
      })
      .catch((err) => {
        console.error("Pixelation error:", err);
      })
      .finally(() => {
        if (!cancelled) setIsPixelating(false);
      });

    return () => {
      cancelled = true;
    };
  }, [rawPhotoUrl, isUsingUploadedPhoto, pixelOpts]);

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setErrorMsg("Please upload a JPG, PNG, or WebP cat photo.");
      return;
    }
    setErrorMsg(null);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setRawPhotoUrl(dataUrl);
      setIsUsingUploadedPhoto(true);
    } catch {
      setErrorMsg("Could not read that image file. Please try another photo.");
    }
  };

  const handleSelectSampleSprite = (
    variant: PixelCatVariant,
    suggestedCoat: string
  ) => {
    setIsUsingUploadedPhoto(false);
    setRawPhotoUrl(null);
    setPixelAvatarUrl(createPixelCatSprite(variant));
    setCoatColor(suggestedCoat);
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
        ? await compressOriginalImage(rawPhotoUrl, 900)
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
          pixel_avatar_data_url: pixelAvatarUrl,
          pixel_style: isUsingUploadedPhoto
            ? `${pixelOpts.resolution}px · ${pixelOpts.palette}`
            : "16px · preset sprite",
          status,
          spotter_name: spotterName.trim() || "IIUM Student",
        },
        alsoAnnounce
      );

      // Reset form cleanly
      setName("");
      setHealthNotes("");
      setRawPhotoUrl(null);
      setIsUsingUploadedPhoto(false);
      setPixelAvatarUrl(createPixelCatSprite("oyen"));
      onOpenChange(false);
    } catch (err) {
      console.error(err);
      setErrorMsg("Could not save cat profile. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Badge variant="teal" className="font-[family-name:var(--font-pixel)] text-[10px]">
              PIXEL STUDIO
            </Badge>
            <Badge variant="terracotta">IIUM Cat Registry</Badge>
          </div>
          <DialogTitle className="text-xl">
            Register a Campus Cat & Generate Pixel Avatar
          </DialogTitle>
          <DialogDescription>
            Upload a photo of a cat you met at IIUM — we&apos;ll pixelate it into a
            collectible map avatar and save their care profile to the checkpoint.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* STEP 1: Photo Upload + Pixel Avatar Generator */}
          <div className="rounded-2xl border border-border bg-card p-4 shadow-xs">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Wand2 className="size-4 text-primary" />
                <h3 className="text-sm font-extrabold text-foreground">
                  1. Upload Photo → Auto Pixel Avatar
                </h3>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFileChange(e.target.files?.[0])}
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="size-3.5 text-primary" />
                {isUsingUploadedPhoto ? "Change Cat Photo" : "Upload Cat Photo"}
              </Button>
            </div>
            <p className="mb-3 text-[11px] leading-snug text-muted-foreground">
              By uploading a photo, you confirm you have the right to share it and
              license it for public display and pixel-avatar generation on MEOWIIUM.
            </p>

            <div className="grid gap-4 md:grid-cols-[220px_1fr]">
              {/* Live Pixel Avatar Preview Box */}
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-[#faf7f2] p-3">
                <div className="relative">
                  <img
                    src={pixelAvatarUrl}
                    alt="Generated pixelated cat avatar"
                    className={cn(
                      "pixelated h-40 w-40 rounded-xl border-2 border-primary/30 bg-white shadow-md transition-opacity",
                      isPixelating && "opacity-60"
                    )}
                  />
                  <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#182320] px-2.5 py-0.5 font-[family-name:var(--font-pixel)] text-[9px] text-[#f6fffd] shadow-xs">
                    {isUsingUploadedPhoto
                      ? `${pixelOpts.resolution}x${pixelOpts.resolution} PIXEL`
                      : "SPRITE PRESET"}
                  </span>
                </div>

                {rawPhotoUrl && isUsingUploadedPhoto ? (
                  <div className="mt-4 flex items-center gap-2">
                    <img
                      src={rawPhotoUrl}
                      alt="Original uploaded photo"
                      className="h-9 w-9 rounded-lg border border-border object-cover"
                    />
                    <span className="text-[11px] font-medium text-muted-foreground">
                      Original saved alongside pixel sprite
                    </span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-4 flex items-center gap-1.5 rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary transition hover:bg-primary/15 cursor-pointer"
                  >
                    <ImagePlus className="size-3.5" />
                    Drop or browse real photo
                  </button>
                )}
              </div>

              {/* Controls: Either Pixelator Tuning (when photo uploaded) OR Preset Picker + Dropzone */}
              <div className="space-y-3">
                {!isUsingUploadedPhoto ? (
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      handleFileChange(e.dataTransfer.files?.[0]);
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-primary/30 bg-accent/40 px-4 py-5 text-center transition hover:border-primary hover:bg-accent/70"
                  >
                    <Camera className="mb-1.5 size-7 text-primary" />
                    <p className="text-sm font-bold text-foreground">
                      Drop your cat photo here, or click to upload
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Instantly pixelates into a crisp 16×16, 24×24, or 32×32 RPG
                      cat avatar right in your browser
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 rounded-xl bg-[#faf7f2] p-3 border border-border/80">
                    {/* Resolution */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Label>Pixel Grid</Label>
                      <div className="flex gap-1">
                        {([16, 24, 32] as PixelResolution[]).map((res) => (
                          <button
                            key={res}
                            type="button"
                            onClick={() =>
                              setPixelOpts((p) => ({ ...p, resolution: res }))
                            }
                            className={cn(
                              "rounded-md px-2.5 py-1 text-xs font-bold transition cursor-pointer",
                              pixelOpts.resolution === res
                                ? "bg-primary text-primary-foreground"
                                : "bg-card border border-border text-muted-foreground hover:text-foreground"
                            )}
                          >
                            {res}×{res}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Palette */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Label>Color Palette</Label>
                      <div className="flex flex-wrap gap-1">
                        {(
                          [
                            ["auto", "Auto Fur"],
                            ["cozy", "Cozy"],
                            ["pastel", "Pastel"],
                            ["gameboy", "GameBoy"],
                            ["natural", "Crisp"],
                          ] as [PixelPalette, string][]
                        ).map(([val, lbl]) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() =>
                              setPixelOpts((p) => ({ ...p, palette: val }))
                            }
                            className={cn(
                              "rounded-md px-2 py-1 text-[11px] font-bold transition cursor-pointer",
                              pixelOpts.palette === val
                                ? "bg-[#c86d44] text-white"
                                : "bg-card border border-border text-muted-foreground hover:text-foreground"
                            )}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Frame */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Label>Portrait Frame</Label>
                      <div className="flex flex-wrap gap-1">
                        {(
                          [
                            ["iium-teal", "IIUM Teal"],
                            ["terracotta", "Terracotta"],
                            ["dark", "Dark"],
                            ["none", "None"],
                          ] as [PixelFrame, string][]
                        ).map(([val, lbl]) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() =>
                              setPixelOpts((p) => ({ ...p, frame: val }))
                            }
                            className={cn(
                              "rounded-md px-2 py-1 text-[11px] font-bold transition cursor-pointer",
                              pixelOpts.frame === val
                                ? "bg-[#182320] text-white"
                                : "bg-card border border-border text-muted-foreground hover:text-foreground"
                            )}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Zoom & Focal Offset */}
                    <div className="grid grid-cols-3 gap-2 pt-1">
                      <div>
                        <Label className="text-[11px]">
                          Zoom ({pixelOpts.zoom.toFixed(1)}×)
                        </Label>
                        <input
                          type="range"
                          min={1}
                          max={2.2}
                          step={0.05}
                          value={pixelOpts.zoom}
                          onChange={(e) =>
                            setPixelOpts((p) => ({
                              ...p,
                              zoom: Number(e.target.value),
                            }))
                          }
                          className="mt-1 w-full accent-[#0f766e]"
                        />
                      </div>
                      <div>
                        <Label className="text-[11px]">Pan X</Label>
                        <input
                          type="range"
                          min={-0.6}
                          max={0.6}
                          step={0.05}
                          value={pixelOpts.offsetX}
                          onChange={(e) =>
                            setPixelOpts((p) => ({
                              ...p,
                              offsetX: Number(e.target.value),
                            }))
                          }
                          className="mt-1 w-full accent-[#0f766e]"
                        />
                      </div>
                      <div>
                        <Label className="text-[11px]">Pan Y</Label>
                        <input
                          type="range"
                          min={-0.6}
                          max={0.6}
                          step={0.05}
                          value={pixelOpts.offsetY}
                          onChange={(e) =>
                            setPixelOpts((p) => ({
                              ...p,
                              offsetY: Number(e.target.value),
                            }))
                          }
                          className="mt-1 w-full accent-[#0f766e]"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Quick fallback pixel presets if user has no photo on hand */}
                <div>
                  <p className="mb-1.5 text-[11px] font-semibold text-muted-foreground">
                    No photo on hand? Pick a quick IIUM pixel sprite preset:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {SAMPLE_SPRITES.map((s) => (
                      <button
                        key={s.key}
                        type="button"
                        onClick={() => handleSelectSampleSprite(s.key, s.coat)}
                        className="flex items-center gap-1.5 rounded-lg border border-border bg-background px-2 py-1 text-[11px] font-bold text-foreground transition hover:border-primary hover:bg-accent/50 cursor-pointer"
                      >
                        <img
                          src={createPixelCatSprite(s.key)}
                          alt={s.label}
                          className="pixelated h-5 w-5 rounded-sm"
                        />
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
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
                <Label>Coat Color & Markings</Label>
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
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#faf7f2] px-3.5 py-2.5 border border-border/70">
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
                Health, Distinguishing Marks & Notes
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
              {isSubmitting ? "Saving Cat..." : "Save Cat & Pixel Avatar"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
