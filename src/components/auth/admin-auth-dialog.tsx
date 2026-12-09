"use client";

import React, { useState } from "react";
import type { User } from "@supabase/supabase-js";
import {
  AlertCircle,
  CheckCircle2,
  LogOut,
  Shield,
  ShieldCheck,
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
import { getSupabaseClient, isAdminUser } from "@/lib/supabase";

interface AdminAuthDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "supabase" | "demo";
  user: User | null;
  isAdmin: boolean;
  onToggleDemoAdmin: (next: boolean) => void;
  onAuthFeedback: (message: string) => void;
}

export function AdminAuthDialog({
  open,
  onOpenChange,
  mode,
  user,
  isAdmin,
  onToggleDemoAdmin,
  onAuthFeedback,
}: AdminAuthDialogProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const supabase = getSupabaseClient();
    if (!supabase) {
      setErrorMessage("Supabase client is not configured.");
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      setPassword("");
      if (isAdminUser(data.user)) {
        onAuthFeedback("Signed in as Admin — checkpoint controls unlocked.");
        onOpenChange(false);
      } else {
        setErrorMessage(
          "Signed in, but this account does not have app_metadata.role = 'admin'."
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    setErrorMessage(null);
    const supabase = getSupabaseClient();
    if (!supabase) return;

    setSubmitting(true);
    try {
      await supabase.auth.signOut();
      onAuthFeedback("Signed out of Admin mode.");
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            {isAdmin ? (
              <ShieldCheck className="size-5 text-primary" />
            ) : (
              <Shield className="size-5 text-muted-foreground" />
            )}
            <Badge variant={isAdmin ? "emerald" : "secondary"}>
              {isAdmin ? "Admin Active" : "Community Mode"}
            </Badge>
          </div>
          <DialogTitle>Admin Moderation &amp; Map Access</DialogTitle>
          <DialogDescription>
            Admins can add, move, or delete campus checkpoints and edit or
            delete cats and gallery photos. Community members can register
            cats, upload gallery photos, post announcements, and log feedings.
          </DialogDescription>
        </DialogHeader>

        {mode === "demo" ? (
          <div className="space-y-3 text-xs">
            <div className="rounded-xl border border-border bg-card p-3.5 text-muted-foreground">
              You are running in <strong>Local Demo Mode</strong> (no Supabase
              project connected). Toggle demo admin access below to test moving,
              adding, and deleting checkpoints or editing/deleting cats locally.
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant={isAdmin ? "outline" : "default"}
                size="sm"
                onClick={() => {
                  onToggleDemoAdmin(!isAdmin);
                  onAuthFeedback(
                    !isAdmin
                      ? "Demo Admin mode enabled."
                      : "Demo Admin mode disabled."
                  );
                  onOpenChange(false);
                }}
              >
                {isAdmin ? "Exit Demo Admin" : "Enable Demo Admin"}
              </Button>
            </div>
          </div>
        ) : user ? (
          <div className="space-y-3 text-xs">
            <div className="rounded-xl border border-border bg-card p-3.5 space-y-1.5">
              <p className="font-bold text-foreground">Signed in as</p>
              <p className="font-mono text-[11px] text-muted-foreground">
                {user.email}
              </p>
              {isAdmin ? (
                <p className="flex items-center gap-1.5 pt-1 font-semibold text-emerald-700">
                  <CheckCircle2 className="size-3.5" />
                  Verified admin (<code className="font-mono">app_metadata.role = &quot;admin&quot;</code>)
                </p>
              ) : (
                <p className="flex items-start gap-1.5 pt-1 font-semibold text-[#b42923]">
                  <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
                  <span>
                    This account does not have admin privileges. Grant{" "}
                    <code className="font-mono">app_metadata.role = &quot;admin&quot;</code>{" "}
                    via <code className="font-mono">supabase/admin-migration.sql</code>,
                    then sign out and back in.
                  </span>
                </p>
              )}
            </div>

            <div className="flex justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={submitting}
                onClick={handleSignOut}
              >
                <LogOut className="size-3.5" />
                Sign Out
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSignIn} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="admin-email">Admin Email</Label>
              <Input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@iium.edu.my"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-password">Password</Label>
              <Input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>

            {errorMessage && (
              <div className="flex items-start gap-2 rounded-xl border border-[#f3c3c1] bg-[#fdeceb] p-2.5 text-xs font-medium text-[#b42923]">
                <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={submitting}>
                <ShieldCheck className="size-3.5" />
                {submitting ? "Signing in..." : "Sign In as Admin"}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
