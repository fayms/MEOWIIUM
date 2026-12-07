"use client";

import React from "react";
import { Database, RefreshCw } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface SupabaseStatusDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "supabase" | "demo";
  onResetDemoData: () => void;
}

export function SupabaseStatusDialog({
  open,
  onOpenChange,
  mode,
  onResetDemoData,
}: SupabaseStatusDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Database className="size-5 text-primary" />
            <Badge variant={mode === "supabase" ? "emerald" : "amber"}>
              {mode === "supabase" ? "Connected to Supabase" : "Local Demo Mode"}
            </Badge>
          </div>
          <DialogTitle>Supabase Backend Configuration</DialogTitle>
          <DialogDescription>
            {mode === "supabase"
              ? "Your app is reading and writing live checkpoints, cat profiles, pixel avatars, and announcements directly to Supabase."
              : "Everything works locally in your browser right now. Connect your Supabase project anytime in 3 quick steps."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 text-xs">
          <div className="rounded-xl border border-border bg-card p-3.5 space-y-2">
            <p className="font-extrabold text-foreground">
              1. Run SQL Schema & Seed in Supabase SQL Editor
            </p>
            <p className="text-muted-foreground">
              Execute <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[11px]">supabase/schema.sql</code> to create{" "}
              <code className="font-mono">checkpoints</code>,{" "}
              <code className="font-mono">cats</code>,{" "}
              <code className="font-mono">announcements</code>,{" "}
              <code className="font-mono">feeding_logs</code>, RLS policies, and the{" "}
              <code className="font-mono">cat-photos</code> &{" "}
              <code className="font-mono">cat-avatars</code> Storage buckets. Then optionally run{" "}
              <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[11px]">supabase/seed.sql</code>.
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-3.5 space-y-2">
            <p className="font-extrabold text-foreground">
              2. Add Keys to <code className="font-mono">.env.local</code>
            </p>
            <pre className="overflow-x-auto rounded-lg bg-[#182320] p-3 font-mono text-[11px] text-[#e6f5f2]">
{`NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_PUBLIC_KEY`}
            </pre>
          </div>

          <div className="rounded-xl border border-border bg-card p-3.5">
            <p className="font-extrabold text-foreground">
              3. Restart Next.js Dev Server
            </p>
            <p className="mt-1 text-muted-foreground">
              The app automatically detects your credentials and switches from
              Local Demo Mode to live Supabase Postgres + Storage!
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between pt-1">
          {mode === "demo" ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                onResetDemoData();
                onOpenChange(false);
              }}
            >
              <RefreshCw className="size-3.5" />
              Reset Demo Data
            </Button>
          ) : (
            <span />
          )}
          <Button type="button" onClick={() => onOpenChange(false)}>
            Got it
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
