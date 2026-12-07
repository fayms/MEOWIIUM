"use client";

import React, { useState } from "react";
import { MapPin } from "lucide-react";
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
import type {
  CheckpointCategory,
  FoodStatus,
  NewCheckpointInput,
} from "@/types/database";

interface AddCheckpointDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  coords: { lat: number; lng: number } | null;
  onSubmitCheckpoint: (input: NewCheckpointInput) => Promise<void>;
}

export function AddCheckpointDialog({
  open,
  onOpenChange,
  coords,
  onSubmitCheckpoint,
}: AddCheckpointDialogProps) {
  const [name, setName] = useState("");
  const [zone, setZone] = useState("Kulliyyah Zone");
  const [category, setCategory] = useState<CheckpointCategory>("feeding_spot");
  const [feedingSchedule, setFeedingSchedule] = useState("8:00 AM & 6:30 PM");
  const [foodStatus, setFoodStatus] = useState<FoodStatus>("stocked");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coords || !name.trim()) return;
    setIsSubmitting(true);
    try {
      await onSubmitCheckpoint({
        name: name.trim(),
        zone,
        category,
        description:
          description.trim() || "Community-added IIUM cat checkpoint.",
        lat: coords.lat,
        lng: coords.lng,
        feeding_schedule: feedingSchedule.trim() || "Daily",
        food_status: foodStatus,
      });
      setName("");
      setDescription("");
      onOpenChange(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MapPin className="size-5 text-primary" />
            Add IIUM Cat Checkpoint
          </DialogTitle>
          <DialogDescription>
            {coords
              ? `Pinned at ${coords.lat.toFixed(5)}° N, ${coords.lng.toFixed(5)}° E on IIUM Gombak campus.`
              : "Add a new feeding spot, shelter, or nap checkpoint."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="cp-name">Checkpoint Name *</Label>
            <Input
              id="cp-name"
              placeholder="e.g. Mahallah Bilal Wakaf, Rectory Garden..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Campus Zone</Label>
              <Select value={zone} onValueChange={setZone}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Central Campus">Central Campus</SelectItem>
                  <SelectItem value="Kulliyyah Zone">Kulliyyah Zone</SelectItem>
                  <SelectItem value="Mahallah Zone">Mahallah Zone</SelectItem>
                  <SelectItem value="Sports & Gate">Sports & Gate</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Checkpoint Type</Label>
              <Select
                value={category}
                onValueChange={(v) => setCategory(v as CheckpointCategory)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="feeding_spot">Feeding Spot</SelectItem>
                  <SelectItem value="shelter">Rain Shelter</SelectItem>
                  <SelectItem value="nap_spot">Nap Spot</SelectItem>
                  <SelectItem value="care_point">Care Point</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="cp-sched">Feeding Schedule</Label>
              <Input
                id="cp-sched"
                value={feedingSchedule}
                onChange={(e) => setFeedingSchedule(e.target.value)}
                placeholder="Morning & Evening"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Bowl Status</Label>
              <Select
                value={foodStatus}
                onValueChange={(v) => setFoodStatus(v as FoodStatus)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="stocked">Stocked</SelectItem>
                  <SelectItem value="low">Running Low</SelectItem>
                  <SelectItem value="needs_refill">Needs Refill</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cp-desc">Location Notes</Label>
            <Textarea
              id="cp-desc"
              placeholder="Describe landmarks, shade, water bowl placement..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : "Pin Checkpoint"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
