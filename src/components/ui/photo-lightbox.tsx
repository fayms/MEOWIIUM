"use client";

import React, { useEffect, useRef } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

export interface LightboxPhotoItem {
  id: string;
  imageUrl: string;
  title: string;
  subtitle?: string;
  alt?: string;
}

interface PhotoLightboxProps {
  photos: LightboxPhotoItem[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex?: (nextIndex: number) => void;
  headerExtra?: React.ReactNode;
}

export function PhotoLightbox({
  photos,
  activeIndex,
  onClose,
  onChangeIndex,
  headerExtra,
}: PhotoLightboxProps) {
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const isOpen =
    activeIndex !== null && activeIndex >= 0 && activeIndex < photos.length;
  const activePhoto = isOpen ? photos[activeIndex] : null;
  const canNavigate = photos.length > 1 && Boolean(onChangeIndex);

  useEffect(() => {
    if (!isOpen || !canNavigate || activeIndex === null || !onChangeIndex) {
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        onChangeIndex((activeIndex - 1 + photos.length) % photos.length);
      } else if (e.key === "ArrowRight") {
        onChangeIndex((activeIndex + 1) % photos.length);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, canNavigate, activeIndex, photos.length, onChangeIndex]);

  const handlePrev = () => {
    if (!canNavigate || activeIndex === null || !onChangeIndex) return;
    onChangeIndex((activeIndex - 1 + photos.length) % photos.length);
  };

  const handleNext = () => {
    if (!canNavigate || activeIndex === null || !onChangeIndex) return;
    onChangeIndex((activeIndex + 1) % photos.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    e.stopPropagation();
    const touch = e.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    e.stopPropagation();
    if (!canNavigate || !touchStartRef.current) {
      touchStartRef.current = null;
      return;
    }
    const touch = e.changedTouches[0];
    if (!touch) {
      touchStartRef.current = null;
      return;
    }
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) handleNext();
      else handlePrev();
    }
  };

  return (
    <DialogPrimitive.Root
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          onClick={onClose}
          onTouchStart={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
          onWheel={(e) => e.stopPropagation()}
          className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-xs data-[state=open]:animate-in data-[state=closed]:animate-out"
        />
        <DialogPrimitive.Content
          onClick={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
          onWheel={(e) => e.stopPropagation()}
          onPointerDownOutside={(e) => {
            e.preventDefault();
            onClose();
          }}
          className="fixed left-1/2 top-1/2 z-[70] flex max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#121917] text-white shadow-2xl focus:outline-none pointer-events-auto"
        >
          {activePhoto && (
            <>
              <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5">
                <div className="min-w-0">
                  <DialogPrimitive.Title className="truncate text-sm font-extrabold">
                    {activePhoto.title}
                  </DialogPrimitive.Title>
                  {activePhoto.subtitle ? (
                    <DialogPrimitive.Description className="text-[11px] text-white/70">
                      {activePhoto.subtitle}
                    </DialogPrimitive.Description>
                  ) : (
                    <DialogPrimitive.Description className="sr-only">
                      Fullscreen photo preview
                    </DialogPrimitive.Description>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {headerExtra}
                  <button
                    type="button"
                    aria-label="Close lightbox"
                    onClick={onClose}
                    className="flex min-h-11 min-w-11 touch-manipulation items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 active:bg-white/30 cursor-pointer"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              </div>

              <div
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                className="relative flex flex-1 items-center justify-center bg-black/50 p-3 select-none"
              >
                <img
                  src={activePhoto.imageUrl}
                  alt={activePhoto.alt || activePhoto.title}
                  className="max-h-[68dvh] w-auto max-w-full rounded-lg object-contain"
                />
                {canNavigate && (
                  <>
                    <button
                      type="button"
                      aria-label="Previous photo"
                      onClick={handlePrev}
                      className="absolute left-2.5 top-1/2 flex min-h-11 min-w-11 -translate-y-1/2 touch-manipulation items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/80 active:bg-black/90 cursor-pointer"
                    >
                      <ChevronLeft className="size-5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next photo"
                      onClick={handleNext}
                      className="absolute right-2.5 top-1/2 flex min-h-11 min-w-11 -translate-y-1/2 touch-manipulation items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/80 active:bg-black/90 cursor-pointer"
                    >
                      <ChevronRight className="size-5" />
                    </button>
                  </>
                )}
              </div>
            </>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
