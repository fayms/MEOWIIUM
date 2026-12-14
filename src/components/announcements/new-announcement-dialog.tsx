"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  HeartHandshake,
  Megaphone,
  Sparkles,
  Upload,
  Utensils,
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
import {
  sanitizeImageFile,
  validatePhotoFile,
} from "@/lib/sanitize-image";
import type {
  AnnouncementType,
  Cat,
  Checkpoint,
  NewAnnouncementInput,
} from "@/types/database";
import { cn } from "@/lib/utils";

const TYPE_OPTIONS: {
  value: AnnouncementType;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  activeClass: string;
}[] = [
  {
    value: "missing",
    label: "Missing Cat",
    desc: "Urgent campus alert",
    icon: AlertTriangle,
    activeClass: "border-[#cf3d35] bg-[#fdeceb] text-[#b42923]",
  },
  {
    value: "new_cat",
    label: "New Cat",
    desc: "Fresh campus sighting",
    icon: Sparkles,
    activeClass: "border-[#0f766e] bg-[#e6f5f2] text-[#0c5c55]",
  },
  {
    value: "adoption",
    label: "Adoption",
    desc: "Seeking forever home",
    icon: HeartHandshake,
    activeClass: "border-[#c86d44] bg-[#fdf0e8] text-[#9b4924]",
  },
  {
    value: "care_alert",
    label: "Care / Feed",
    desc: "Bowl refill or vet help",
    icon: Utensils,
    activeClass: "border-[#4f46e5] bg-[#eef2fe] text-[#324ea8]",
  },
];

interface NewAnnouncementDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  checkpoints: Checkpoint[];
  cats: Cat[];
  initialType?: AnnouncementType;
  initialCatId?: string | null;
  initialCheckpointId?: string | null;
  onSubmitAnnouncement: (input: NewAnnouncementInput) => Promise<void>;
}

export function NewAnnouncementDialog({
  open,
  onOpenChange,
  checkpoints,
  cats,
  initialType = "missing",
  initialCatId = null,
  initialCheckpointId = null,
  onSubmitAnnouncement,
}: NewAnnouncementDialogProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [type, setType] = useState<AnnouncementType>(initialType);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [catId, setCatId] = useState<string>(initialCatId || "none");
  const [checkpointId, setCheckpointId] = useState<string>(
    initialCheckpointId || "none"
  );
  const [contactInfo, setContactInfo] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [uploadedPhoto, setUploadedPhoto] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setType(initialType);
    setCatId(initialCatId || "none");
    setCheckpointId(initialCheckpointId || "none");

    if (initialCatId) {
      const cat = cats.find((c) => c.id === initialCatId);
      if (cat) {
        setCheckpointId(cat.checkpoint_id);
        if (initialType === "missing") {
          setTitle(`Missing: ${cat.name} (${cat.coat_color})`);
        } else if (initialType === "adoption") {
          setTitle(`Up for Adoption: ${cat.name} (${cat.coat_color})`);
        }
      }
    }
  }, [open, initialType, initialCatId, initialCheckpointId, cats]);

  const handlePhotoUpload = async (file: File | undefined) => {
    if (!file) return;
    const validationError = validatePhotoFile(file);
    if (validationError) {
      setPhotoError(validationError);
      return;
    }
    setPhotoError(null);
    try {
      const sanitized = await sanitizeImageFile(file);
      setUploadedPhoto(sanitized);
    } catch {
      setPhotoError("Could not process that image file. Please try another.");
    }
  };

  const selectedCat = catId !== "none" ? cats.find((c) => c.id === catId) : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    setIsSubmitting(true);
    try {
      await onSubmitAnnouncement({
        type,
        title: title.trim(),
        description: description.trim(),
        cat_id: catId !== "none" ? catId : null,
        checkpoint_id: checkpointId !== "none" ? checkpointId : null,
        image_data_url: uploadedPhoto,
        pixel_avatar_data_url: selectedCat?.pixel_avatar_url || null,
        contact_info: contactInfo.trim() || "IIUM Cat Club",
        author_name: authorName.trim() || "IIUM Student",
      });

      setTitle("");
      setDescription("");
      setContactInfo("");
      setUploadedPhoto(null);
      setPhotoError(null);
      onOpenChange(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Megaphone className="size-5 text-[#c86d44]" />
            Post an IIUM Cat Announcement
          </DialogTitle>
          <DialogDescription>
            Alert the IIUM community about a missing cat, a new campus arrival,
            an adoption opportunity, or a feeding bowl needing refill.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Announcement Type Selector */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {TYPE_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const isSelected = type === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setType(opt.value)}
                  className={cn(
                    "flex flex-col items-start gap-1 rounded-xl border p-2.5 text-left transition cursor-pointer",
                    isSelected
                      ? opt.activeClass
                      : "border-border bg-card text-foreground hover:bg-secondary/60"
                  )}
                >
                  <Icon className="size-4" />
                  <span className="text-xs font-extrabold">{opt.label}</span>
                  <span className="text-[10px] opacity-80">{opt.desc}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ann-title">Headline *</Label>
            <Input
              id="ann-title"
              placeholder={
                type === "missing"
                  ? "e.g. Missing: Oyen wearing blue collar near Mahallah Ali"
                  : type === "adoption"
                    ? "e.g. Adoption: Sweet 4-month Tuxedo Kitten at KICT"
                    : type === "new_cat"
                      ? "e.g. New Calico Spotted near SHAS Mosque!"
                      : "e.g. Kibble bowl empty at KENMS walkway"
              }
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Related IIUM Checkpoint</Label>
              <Select value={checkpointId} onValueChange={setCheckpointId}>
                <SelectTrigger>
                  <SelectValue placeholder="Optional checkpoint" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Whole Campus / General</SelectItem>
                  {checkpoints.map((cp) => (
                    <SelectItem key={cp.id} value={cp.id}>
                      {cp.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Link Existing Campus Cat (Optional)</Label>
              <Select
                value={catId}
                onValueChange={(val) => {
                  setCatId(val);
                  const found = cats.find((c) => c.id === val);
                  if (found) setCheckpointId(found.checkpoint_id);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose cat" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Not linked to a profile</SelectItem>
                  {cats.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name} ({c.coat_color})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Optional Photo Upload */}
          <div className="flex items-center gap-3 rounded-xl border border-dashed border-border bg-card p-3">
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => handlePhotoUpload(e.target.files?.[0])}
            />
            {uploadedPhoto ? (
              <img
                src={uploadedPhoto}
                alt="Announcement photo preview"
                className="h-14 w-14 shrink-0 rounded-xl border border-border bg-[#faf7f2] object-cover"
              />
            ) : selectedCat?.pixel_avatar_url ? (
              <img
                src={selectedCat.pixel_avatar_url}
                alt="Selected cat sprite"
                className="pixelated h-14 w-14 shrink-0 rounded-xl border border-border bg-[#faf7f2]"
              />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-secondary text-muted-foreground">
                <Upload className="size-5" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-foreground">
                Attach Cat Photo (Optional)
              </p>
              <p className="text-[11px] text-muted-foreground">
                JPG, PNG, or WebP up to 5 MB — helps students recognize the cat immediately.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => fileRef.current?.click()}
            >
              Upload
            </Button>
          </div>
          {photoError && (
            <p className="-mt-2 px-1 text-[11px] font-bold text-destructive">
              {photoError}
            </p>
          )}
          <p className="-mt-2 px-1 text-[11px] leading-snug text-muted-foreground">
            By uploading a photo, you confirm you hold the rights to share it and
            license it for public display on MEOWIIUM.
          </p>

          <div className="space-y-1.5">
            <Label htmlFor="ann-desc">Details *</Label>
            <Textarea
              id="ann-desc"
              placeholder="Include last seen time, collar/markings, temperament, medical/adoption requirements..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ann-contact">Contact (Telegram / Club Handle)</Label>
              <Input
                id="ann-contact"
                placeholder="e.g. Telegram @username or @iiumcatclub"
                value={contactInfo}
                onChange={(e) => setContactInfo(e.target.value)}
              />
              <p className="text-[11px] leading-snug text-muted-foreground">
                Privacy tip: Enter a Telegram handle or club contact instead of a personal phone number — notices are visible to everyone.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ann-author">Posted By</Label>
              <Input
                id="ann-author"
                placeholder="e.g. Sis Maryam · Mahallah Aminah"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="terracotta" disabled={isSubmitting}>
              {isSubmitting ? "Publishing..." : "Publish Announcement"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
