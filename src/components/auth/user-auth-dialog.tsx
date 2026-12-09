"use client";

import React, { useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import {
  AlertCircle,
  CheckCircle2,
  Compass,
  LogOut,
  Navigation,
  Send,
  Shield,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getSupabaseClient, isAdminUser } from "@/lib/supabase";
import type { AvatarGender, UserProfile } from "@/types/database";
import { cn } from "@/lib/utils";

declare global {
  interface Window {
    onMeowIiumTelegramAuth?: (tgUser: Record<string, unknown>) => void;
  }
}

interface UserAuthDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialTab?: "explorer" | "admin";
  mode: "supabase" | "demo";
  user: User | null;
  demoExplorer: boolean;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  onToggleDemoExplorer: (next: boolean) => void;
  onToggleDemoAdmin: (next: boolean) => void;
  onChangeAvatarGender: (gender: AvatarGender) => Promise<void>;
  onRequestLocation?: () => void;
  onAuthFeedback: (message: string) => void;
}

export function UserAuthDialog({
  open,
  onOpenChange,
  initialTab = "explorer",
  mode,
  user,
  demoExplorer,
  userProfile,
  isAdmin,
  onToggleDemoExplorer,
  onToggleDemoAdmin,
  onChangeAvatarGender,
  onRequestLocation,
  onAuthFeedback,
}: UserAuthDialogProps) {
  const telegramWidgetRef = useRef<HTMLDivElement | null>(null);
  const telegramBotUsername =
    process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME?.trim() || "";

  const [activeTab, setActiveTab] = useState<"explorer" | "admin">(initialTab);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [tgLoading, setTgLoading] = useState(false);
  const [savingGender, setSavingGender] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isExplorerSignedIn = Boolean(user) || (mode === "demo" && demoExplorer);
  const activeGender: AvatarGender = userProfile?.avatar_gender ?? "male";

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
      setErrorMessage(null);
    }
  }, [open, initialTab]);

  // Dynamically mount official Telegram Login Widget when configured
  useEffect(() => {
    if (
      !open ||
      activeTab !== "explorer" ||
      isExplorerSignedIn ||
      !telegramBotUsername ||
      mode !== "supabase"
    ) {
      return;
    }

    const container = telegramWidgetRef.current;
    if (!container) return;

    window.onMeowIiumTelegramAuth = async (tgUser: Record<string, unknown>) => {
      setErrorMessage(null);
      setTgLoading(true);
      try {
        const res = await fetch("/api/auth/telegram", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(tgUser),
        });
        const payload = (await res.json()) as {
          token_hash?: string;
          error?: string;
          user?: { displayName?: string };
        };

        if (!res.ok || !payload.token_hash) {
          setErrorMessage(
            payload.error || "Telegram verification failed. Please try again."
          );
          return;
        }

        const supabase = getSupabaseClient();
        if (!supabase) {
          setErrorMessage("Supabase client is not configured.");
          return;
        }

        const { error: verifyErr } = await supabase.auth.verifyOtp({
          token_hash: payload.token_hash,
          type: "magiclink",
        });

        if (verifyErr) {
          setErrorMessage(verifyErr.message);
          return;
        }

        onAuthFeedback(
          `Welcome, ${payload.user?.displayName || "Explorer"}! Choose your 3D avatar and enable GPS.`
        );
        onOpenChange(false);
      } catch {
        setErrorMessage("Network error while verifying Telegram login.");
      } finally {
        setTgLoading(false);
      }
    };

    container.innerHTML = "";
    const script = document.createElement("script");
    script.src = "https://telegram.org/js/telegram-widget.js?22";
    script.async = true;
    script.setAttribute("data-telegram-login", telegramBotUsername);
    script.setAttribute("data-size", "large");
    script.setAttribute("data-radius", "12");
    script.setAttribute("data-onauth", "onMeowIiumTelegramAuth(user)");
    script.setAttribute("data-request-access", "write");
    container.appendChild(script);

    return () => {
      container.innerHTML = "";
      delete window.onMeowIiumTelegramAuth;
    };
  }, [
    open,
    activeTab,
    isExplorerSignedIn,
    telegramBotUsername,
    mode,
    onAuthFeedback,
    onOpenChange,
  ]);

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    const supabase = getSupabaseClient();
    if (!supabase) {
      setErrorMessage("Supabase client is not configured.");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/`,
        },
      });
      if (error) {
        setErrorMessage(error.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminSignIn = async (e: React.FormEvent) => {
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
        onAuthFeedback("Signed in as Admin — map & cat controls unlocked.");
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
    if (mode === "demo") {
      onToggleDemoExplorer(false);
      onToggleDemoAdmin(false);
      onAuthFeedback("Signed out of Demo Explorer mode.");
      onOpenChange(false);
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) return;

    setSubmitting(true);
    try {
      await supabase.auth.signOut();
      onAuthFeedback("Signed out of Explorer Mode.");
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGenderSwitch = async (gender: AvatarGender) => {
    setSavingGender(true);
    try {
      await onChangeAvatarGender(gender);
      onAuthFeedback(
        `3D campus avatar switched to ${gender === "female" ? "Female" : "Male"}.`
      );
    } finally {
      setSavingGender(false);
    }
  };

  const displayName =
    userProfile?.display_name ||
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email ||
    "IIUM Beta Explorer";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Badge
              variant={isExplorerSignedIn ? "emerald" : "teal"}
              className="gap-1"
            >
              <Sparkles className="size-3" />
              {isExplorerSignedIn ? "Beta Explorer Active" : "Beta Explorer"}
            </Badge>
            {isAdmin && (
              <Badge variant="indigo" className="gap-1">
                <ShieldCheck className="size-3" />
                Admin
              </Badge>
            )}
          </div>
          <DialogTitle>
            {isExplorerSignedIn
              ? "IIUM Explorer Profile"
              : "Sign In to Beta Explorer"}
          </DialogTitle>
          <DialogDescription>
            {isExplorerSignedIn
              ? "Customize your 3D IIUM avatar, track live campus cats within 40m–150m, or manage your session."
              : "Signing in unlocks live GPS exploration, your 3D Male/Female campus avatar, and the Nearby Cats Radar."}
          </DialogDescription>
        </DialogHeader>

        <Tabs
          value={activeTab}
          onValueChange={(v) => {
            setActiveTab(v as "explorer" | "admin");
            setErrorMessage(null);
          }}
          className="w-full"
        >
          <TabsList className="grid w-full grid-cols-2 rounded-full">
            <TabsTrigger value="explorer" className="rounded-full text-xs">
              <Compass className="mr-1.5 size-3.5" />
              Explorer Sign-In
            </TabsTrigger>
            <TabsTrigger value="admin" className="rounded-full text-xs">
              <Shield className="mr-1.5 size-3.5" />
              Admin Login
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: GOOGLE / TELEGRAM / EXPLORER PROFILE */}
          <TabsContent value="explorer" className="mt-4 space-y-4">
            {isExplorerSignedIn ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-[#faf7f2] p-3.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <UserIcon className="size-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-foreground">
                        {displayName}
                      </p>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        Signed in via{" "}
                        {mode === "demo"
                          ? "Demo Explorer"
                          : userProfile?.auth_provider ||
                            (user?.app_metadata?.provider as string) ||
                            "Supabase"}
                      </p>
                    </div>
                  </div>
                  <Badge variant="emerald" className="shrink-0 text-[10px]">
                    Active
                  </Badge>
                </div>

                {/* 3D Male / Female Explorer Avatar Selector */}
                <div className="space-y-2 rounded-2xl border border-border bg-card p-3.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-extrabold">
                      3D Campus Explorer Avatar
                    </Label>
                    <span className="text-[11px] font-semibold text-primary">
                      {activeGender === "female"
                        ? "Modest Hijab Explorer"
                        : "Varsity Explorer"}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        {
                          value: "male",
                          title: "Male Explorer",
                          desc: "IIUM teal collar & backpack",
                          emoji: "🧑‍🎓",
                        },
                        {
                          value: "female",
                          title: "Female Explorer",
                          desc: "IIUM teal hijab, tunic & sling bag",
                          emoji: "👩‍🎓",
                        },
                      ] as const
                    ).map((opt) => {
                      const selected = activeGender === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          disabled={savingGender}
                          aria-pressed={selected}
                          onClick={() => handleGenderSwitch(opt.value)}
                          className={cn(
                            "min-h-11 touch-manipulation flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition cursor-pointer",
                            selected
                              ? "border-primary bg-[#e6f5f2] ring-2 ring-primary/25"
                              : "border-border bg-background hover:bg-secondary/60"
                          )}
                        >
                          <div className="flex w-full items-center justify-between">
                            <span className="text-lg">{opt.emoji}</span>
                            {selected && (
                              <CheckCircle2 className="size-4 text-primary" />
                            )}
                          </div>
                          <span className="text-xs font-extrabold text-foreground">
                            {opt.title}
                          </span>
                          <span className="text-[10.5px] leading-tight text-muted-foreground">
                            {opt.desc}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  {onRequestLocation && (
                    <Button
                      type="button"
                      size="sm"
                      variant="default"
                      onClick={() => {
                        onOpenChange(false);
                        onRequestLocation();
                      }}
                      className="min-h-11 touch-manipulation flex-1"
                    >
                      <Navigation className="size-3.5" />
                      Center Live GPS
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={submitting}
                    onClick={handleSignOut}
                    className="min-h-11 touch-manipulation"
                  >
                    <LogOut className="size-3.5" />
                    Sign Out
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {mode === "demo" ? (
                  <div className="space-y-3 rounded-2xl border border-border bg-[#faf7f2] p-3.5 text-xs">
                    <p className="text-muted-foreground">
                      Running in <strong>Local Demo Mode</strong>. Launch Demo
                      Explorer to preview live GPS tracking, 3D Male/Female
                      avatars, and the Proximity Radar locally.
                    </p>
                    <Button
                      type="button"
                      onClick={() => {
                        onToggleDemoExplorer(true);
                        onAuthFeedback(
                          "Demo Explorer signed in — enable Live Location to launch radar."
                        );
                        onOpenChange(false);
                      }}
                      className="min-h-11 w-full touch-manipulation"
                    >
                      <Compass className="size-4" />
                      Continue as Demo Explorer
                    </Button>
                  </div>
                ) : (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={submitting || tgLoading}
                      onClick={handleGoogleSignIn}
                      className="min-h-11 w-full justify-center gap-2.5 rounded-xl border-border bg-white text-xs font-extrabold text-[#182320] shadow-xs hover:bg-secondary/60 touch-manipulation"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                        className="size-4 shrink-0"
                      >
                        <path
                          fill="#4285F4"
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                        />
                      </svg>
                      Continue with Google
                    </Button>

                    <div className="relative flex items-center py-1">
                      <div className="flex-1 border-t border-border" />
                      <span className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        Or Telegram
                      </span>
                      <div className="flex-1 border-t border-border" />
                    </div>

                    {telegramBotUsername ? (
                      <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-[#f4f8fb] p-3">
                        <div
                          ref={telegramWidgetRef}
                          className="flex min-h-10 items-center justify-center"
                        />
                        {tgLoading && (
                          <p className="mt-2 text-[11px] font-semibold text-primary">
                            Verifying Telegram session...
                          </p>
                        )}
                      </div>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() =>
                          setErrorMessage(
                            "Telegram widget requires NEXT_PUBLIC_TELEGRAM_BOT_USERNAME, TELEGRAM_BOT_TOKEN, and SUPABASE_SERVICE_ROLE_KEY in environment settings."
                          )
                        }
                        className="min-h-11 w-full justify-center gap-2 rounded-xl border-[#bae6fd] bg-[#f0f9ff] text-xs font-extrabold text-[#0369a1] hover:bg-[#e0f2fe] touch-manipulation"
                      >
                        <Send className="size-3.5" />
                        Continue with Telegram
                      </Button>
                    )}
                  </>
                )}
              </div>
            )}

            {errorMessage && activeTab === "explorer" && (
              <div className="flex items-start gap-2 rounded-xl border border-[#f3c3c1] bg-[#fdeceb] p-2.5 text-xs font-medium text-[#b42923]">
                <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}
          </TabsContent>

          {/* TAB 2: EXISTING ADMIN LOGIN */}
          <TabsContent value="admin" className="mt-4 space-y-3">
            {mode === "demo" ? (
              <div className="space-y-3 text-xs">
                <div className="rounded-xl border border-border bg-card p-3.5 text-muted-foreground">
                  Toggle Demo Admin to test moving, adding, and deleting
                  checkpoints or editing/deleting cats locally.
                </div>
                <div className="flex justify-end">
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
                    className="min-h-11 touch-manipulation"
                  >
                    {isAdmin ? "Exit Demo Admin" : "Enable Demo Admin"}
                  </Button>
                </div>
              </div>
            ) : user && isAdmin ? (
              <div className="space-y-3 text-xs">
                <div className="space-y-1.5 rounded-xl border border-border bg-card p-3.5">
                  <p className="font-bold text-foreground">
                    Signed in as Admin
                  </p>
                  <p className="font-mono text-[11px] text-muted-foreground">
                    {user.email}
                  </p>
                  <p className="flex items-center gap-1.5 pt-1 font-semibold text-emerald-700">
                    <CheckCircle2 className="size-3.5" />
                    Verified admin (
                    <code className="font-mono">
                      app_metadata.role = &quot;admin&quot;
                    </code>
                    )
                  </p>
                </div>
                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={submitting}
                    onClick={handleSignOut}
                    className="min-h-11 touch-manipulation"
                  >
                    <LogOut className="size-3.5" />
                    Sign Out
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleAdminSignIn} className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="user-auth-admin-email">Admin Email</Label>
                  <Input
                    id="user-auth-admin-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@iium.edu.my"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="user-auth-admin-password">Password</Label>
                  <Input
                    id="user-auth-admin-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                  />
                </div>

                {errorMessage && activeTab === "admin" && (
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
                    className="min-h-11 touch-manipulation"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={submitting}
                    className="min-h-11 touch-manipulation"
                  >
                    <ShieldCheck className="size-3.5" />
                    {submitting ? "Signing in..." : "Sign In as Admin"}
                  </Button>
                </div>
              </form>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
