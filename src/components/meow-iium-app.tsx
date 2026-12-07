"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import {
  AlertTriangle,
  Camera,
  Cat as CatIcon,
  Database,
  Heart,
  MapPin,
  MapPinPlus,
  Megaphone,
  PanelLeftClose,
  PanelLeftOpen,
  Scissors,
  Search,
  Shield,
  ShieldCheck,
} from "lucide-react";
import { IiumCatMap } from "@/components/map/iium-cat-map";
import { CheckpointDrawer } from "@/components/checkpoints/checkpoint-drawer";
import { AddCheckpointDialog } from "@/components/checkpoints/add-checkpoint-dialog";
import { AddCatDialog } from "@/components/cats/add-cat-dialog";
import { CatDetailDialog } from "@/components/cats/cat-detail-dialog";
import { AnnouncementsPanel } from "@/components/announcements/announcements-panel";
import { NewAnnouncementDialog } from "@/components/announcements/new-announcement-dialog";
import { SupabaseStatusDialog } from "@/components/setup/supabase-status-dialog";
import { AdminAuthDialog } from "@/components/auth/admin-auth-dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { createPixelCatSprite } from "@/lib/pixelate";
import { getSupabaseClient, isAdminUser } from "@/lib/supabase";
import {
  createAnnouncementRecord,
  createCatRecord,
  createCheckpointRecord,
  deleteCheckpointRecord,
  fetchAllData,
  logCheckpointFeeding,
  resetLocalDemoData,
  toggleAnnouncementStatus,
  updateCatSightingOrStatus,
} from "@/lib/repository";
import type {
  Announcement,
  AnnouncementType,
  Cat,
  Checkpoint,
  FoodStatus,
  NewAnnouncementInput,
  NewCatInput,
  NewCheckpointInput,
} from "@/types/database";
import { cn, formatTimeAgo } from "@/lib/utils";

const BRAND_SPRITE = createPixelCatSprite("oyen");

export function MeowIiumApp() {
  const [checkpoints, setCheckpoints] = useState<Checkpoint[]>([]);
  const [cats, setCats] = useState<Cat[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [dataMode, setDataMode] = useState<"supabase" | "demo">("demo");
  const [isLoading, setIsLoading] = useState(true);

  // Navigation & selection state
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<"spots" | "cats" | "notices">(
    "spots"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [zoneFilter, setZoneFilter] = useState<string>("all");
  const [catStatusFilter, setCatStatusFilter] = useState<string>("all");

  const [selectedCheckpointId, setSelectedCheckpointId] = useState<
    string | null
  >(null);
  const [selectedCat, setSelectedCat] = useState<Cat | null>(null);
  const [flyToTarget, setFlyToTarget] = useState<{
    lng: number;
    lat: number;
    ts: number;
  } | null>(null);

  // Modals & map placement mode
  const [addCatOpen, setAddCatOpen] = useState(false);
  const [addCatDefaultCp, setAddCatDefaultCp] = useState<string | null>(null);

  const [newAnnOpen, setNewAnnOpen] = useState(false);
  const [newAnnPreset, setNewAnnPreset] = useState<{
    type: AnnouncementType;
    catId: string | null;
    checkpointId: string | null;
  }>({ type: "missing", catId: null, checkpointId: null });

  const [isPlacingCheckpoint, setIsPlacingCheckpoint] = useState(false);
  const [pendingCoords, setPendingCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [addCheckpointOpen, setAddCheckpointOpen] = useState(false);

  const [supabaseDialogOpen, setSupabaseDialogOpen] = useState(false);
  const [adminDialogOpen, setAdminDialogOpen] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [demoAdmin, setDemoAdmin] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const isAdmin = dataMode === "supabase" ? isAdminUser(authUser) : demoAdmin;

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3400);
  }, []);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetchAllData();
      setCheckpoints(res.checkpoints);
      setCats(res.cats);
      setAnnouncements(res.announcements);
      setDataMode(res.mode);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Subscribe to Supabase Auth session for admin privileges
  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    let mounted = true;
    supabase.auth.getUser().then(({ data }) => {
      if (mounted) setAuthUser(data.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) setAuthUser(session?.user ?? null);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Cancel checkpoint placement if admin privileges are revoked
  useEffect(() => {
    if (!isAdmin) {
      setIsPlacingCheckpoint(false);
      setAddCheckpointOpen(false);
      setPendingCoords(null);
    }
  }, [isAdmin]);

  // Derived lookups
  const checkpointMap = useMemo(
    () => new Map(checkpoints.map((cp) => [cp.id, cp])),
    [checkpoints]
  );

  const catsByCheckpoint = useMemo(() => {
    const grouped = new Map<string, Cat[]>();
    for (const cat of cats) {
      const list = grouped.get(cat.checkpoint_id) ?? [];
      list.push(cat);
      grouped.set(cat.checkpoint_id, list);
    }
    return grouped;
  }, [cats]);

  const activeMissingAnnouncements = useMemo(
    () =>
      announcements.filter(
        (a) => a.type === "missing" && a.status === "active"
      ),
    [announcements]
  );

  const activeAnnouncementCount = useMemo(
    () => announcements.filter((a) => a.status === "active").length,
    [announcements]
  );

  const selectedCheckpoint = selectedCheckpointId
    ? checkpointMap.get(selectedCheckpointId) ?? null
    : null;

  const selectedCheckpointCats = useMemo(() => {
    if (!selectedCheckpointId) return [];
    return catsByCheckpoint.get(selectedCheckpointId) ?? [];
  }, [selectedCheckpointId, catsByCheckpoint]);

  const selectedCheckpointAnnouncements = useMemo(() => {
    if (!selectedCheckpointId) return [];
    return announcements.filter(
      (a) => a.checkpoint_id === selectedCheckpointId
    );
  }, [selectedCheckpointId, announcements]);

  // Filtered sidebar lists
  const filteredCheckpoints = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return checkpoints.filter((cp) => {
      if (zoneFilter === "needs_refill" && cp.food_status !== "needs_refill") {
        return false;
      }
      if (
        zoneFilter !== "all" &&
        zoneFilter !== "needs_refill" &&
        cp.zone !== zoneFilter
      ) {
        return false;
      }
      if (!q) return true;
      const cpCats = catsByCheckpoint.get(cp.id) ?? [];
      return (
        cp.name.toLowerCase().includes(q) ||
        cp.zone.toLowerCase().includes(q) ||
        cp.description.toLowerCase().includes(q) ||
        cpCats.some((c) => c.name.toLowerCase().includes(q))
      );
    });
  }, [checkpoints, zoneFilter, searchQuery, catsByCheckpoint]);

  const filteredCats = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cats.filter((cat) => {
      if (catStatusFilter !== "all" && cat.status !== catStatusFilter) {
        return false;
      }
      if (!q) return true;
      const cp = checkpointMap.get(cat.checkpoint_id);
      return (
        cat.name.toLowerCase().includes(q) ||
        cat.coat_color.toLowerCase().includes(q) ||
        cat.personality_tags.some((t) => t.toLowerCase().includes(q)) ||
        (cp?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [cats, catStatusFilter, searchQuery, checkpointMap]);

  // Handlers
  const handleSelectCheckpoint = useCallback(
    (checkpointId: string) => {
      setSelectedCheckpointId(checkpointId);
      const cp = checkpointMap.get(checkpointId);
      if (cp) {
        setFlyToTarget({ lng: cp.lng, lat: cp.lat, ts: Date.now() });
      }
    },
    [checkpointMap]
  );

  const handleJumpToCheckpoint = useCallback((cp: Checkpoint) => {
    setSelectedCheckpointId(cp.id);
    setFlyToTarget({ lng: cp.lng, lat: cp.lat, ts: Date.now() });
  }, []);

  const handleOpenAddCat = (checkpointId?: string | null) => {
    setAddCatDefaultCp(checkpointId ?? selectedCheckpointId ?? null);
    setAddCatOpen(true);
  };

  const handleOpenNewAnnouncement = (
    type: AnnouncementType = "missing",
    catId: string | null = null,
    checkpointId: string | null = null
  ) => {
    setNewAnnPreset({ type, catId, checkpointId });
    setNewAnnOpen(true);
  };

  const handleSubmitCat = async (
    input: NewCatInput,
    alsoAnnounce: boolean
  ) => {
    const createdCat = await createCatRecord(input);
    setCats((prev) => [createdCat, ...prev]);

    const cp = checkpointMap.get(createdCat.checkpoint_id);
    if (alsoAnnounce) {
      const annType: AnnouncementType =
        createdCat.status === "missing"
          ? "missing"
          : createdCat.status === "for_adoption"
            ? "adoption"
            : "new_cat";

      const createdAnn = await createAnnouncementRecord({
        type: annType,
        title:
          annType === "adoption"
            ? `Up for Adoption: ${createdCat.name} (${createdCat.coat_color})`
            : annType === "missing"
              ? `Missing: ${createdCat.name} near ${cp?.name ?? "IIUM"}`
              : `New Cat Spotted: ${createdCat.name} at ${cp?.name ?? "IIUM"}!`,
        description:
          createdCat.health_notes ||
          `${createdCat.name} (${createdCat.coat_color}, friendliness ${createdCat.friendliness}/5) was just registered at ${cp?.name ?? "IIUM campus"}.`,
        cat_id: createdCat.id,
        checkpoint_id: createdCat.checkpoint_id,
        image_data_url: input.original_image_data_url,
        pixel_avatar_data_url: createdCat.pixel_avatar_url,
        contact_info: `Spotted by ${createdCat.spotter_name}`,
        author_name: createdCat.spotter_name,
      });
      setAnnouncements((prev) => [createdAnn, ...prev]);
    }

    if (cp) {
      handleJumpToCheckpoint(cp);
    }
    showToast(`${createdCat.name}'s pixel avatar & profile saved!`);
  };

  const handleSubmitAnnouncement = async (input: NewAnnouncementInput) => {
    const created = await createAnnouncementRecord(input);
    setAnnouncements((prev) => [created, ...prev]);
    if (input.cat_id && (input.type === "missing" || input.type === "adoption")) {
      setCats((prev) =>
        prev.map((c) =>
          c.id === input.cat_id
            ? {
                ...c,
                status: input.type === "missing" ? "missing" : "for_adoption",
              }
            : c
        )
      );
    }
    setActiveTab("notices");
    setSidebarOpen(true);
    showToast("Announcement published to the IIUM board!");
  };

  const handleToggleAnnouncementResolved = async (
    announcementId: string,
    nextStatus: "active" | "resolved"
  ) => {
    await toggleAnnouncementStatus(announcementId, nextStatus);
    setAnnouncements((prev) =>
      prev.map((a) =>
        a.id === announcementId ? { ...a, status: nextStatus } : a
      )
    );
    showToast(
      nextStatus === "resolved" ? "Notice marked as resolved." : "Notice reopened."
    );
  };

  const handleLogFeeding = async (
    checkpointId: string,
    fedBy: string,
    status: FoodStatus
  ) => {
    const res = await logCheckpointFeeding(checkpointId, fedBy, status);
    setCheckpoints((prev) =>
      prev.map((cp) => (cp.id === checkpointId ? { ...cp, ...res } : cp))
    );
    showToast(
      status === "stocked"
        ? "Checkpoint marked as freshly fed!"
        : "Checkpoint flagged as needing refill."
    );
  };

  const handleLogSighting = async (catId: string) => {
    const nowIso = new Date().toISOString();
    await updateCatSightingOrStatus(catId, { last_seen_at: nowIso });
    setCats((prev) =>
      prev.map((c) => (c.id === catId ? { ...c, last_seen_at: nowIso } : c))
    );
    setSelectedCat((prev) =>
      prev && prev.id === catId ? { ...prev, last_seen_at: nowIso } : prev
    );
    showToast("Cat sighting timestamp updated!");
  };

  const handleSubmitNewCheckpoint = async (input: NewCheckpointInput) => {
    if (!isAdmin) {
      showToast("Only admins can add checkpoints.");
      return;
    }
    try {
      const created = await createCheckpointRecord(input);
      setCheckpoints((prev) => [created, ...prev]);
      setIsPlacingCheckpoint(false);
      setPendingCoords(null);
      setSelectedCheckpointId(created.id);
      setFlyToTarget({ lng: created.lng, lat: created.lat, ts: Date.now() });
      showToast(`Pinned new IIUM checkpoint: ${created.name}`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to add checkpoint."
      );
    }
  };

  const handleDeleteCheckpoint = async (checkpoint: Checkpoint) => {
    if (!isAdmin) {
      showToast("Only admins can delete checkpoints.");
      return;
    }
    try {
      await deleteCheckpointRecord(checkpoint.id);
      setCheckpoints((prev) => prev.filter((cp) => cp.id !== checkpoint.id));
      setCats((prev) => prev.filter((c) => c.checkpoint_id !== checkpoint.id));
      setAnnouncements((prev) =>
        prev.map((a) =>
          a.checkpoint_id === checkpoint.id ? { ...a, checkpoint_id: null } : a
        )
      );
      if (selectedCheckpointId === checkpoint.id) {
        setSelectedCheckpointId(null);
      }
      showToast(`Deleted checkpoint: ${checkpoint.name}`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to delete checkpoint."
      );
    }
  };

  const handleResetDemo = () => {
    resetLocalDemoData();
    loadData();
    setSelectedCheckpointId(null);
    showToast("Demo data reset to default IIUM Gombak checkpoints.");
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-background">
      {/* Top Header Bar */}
      <header className="z-30 flex h-15 shrink-0 items-center justify-between gap-3 border-b border-border bg-card/95 px-3.5 backdrop-blur-md">
        <div className="flex items-center gap-2.5 min-w-0">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label="Toggle explorer sidebar"
            className="shrink-0"
          >
            {sidebarOpen ? (
              <PanelLeftClose className="size-4.5 text-foreground" />
            ) : (
              <PanelLeftOpen className="size-4.5 text-foreground" />
            )}
          </Button>

          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={BRAND_SPRITE}
              alt="MeowIIUM mascot"
              className="pixelated h-9 w-9 shrink-0 rounded-xl border-2 border-primary/30 bg-[#e6f4f1] shadow-xs"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-base font-extrabold tracking-tight text-foreground">
                  Meow<span className="text-primary">IIUM</span>
                </h1>
                <span className="hidden rounded-md bg-accent px-1.5 py-0.5 font-[family-name:var(--font-pixel)] text-[9px] text-accent-foreground sm:inline-block">
                  GOMBAK ATLAS
                </span>
              </div>
              <p className="hidden text-[11px] font-medium text-muted-foreground lg:block">
                Interactive IIUM Cat Checkpoints · Pixel Avatars · Community
                Alerts
              </p>
            </div>
          </div>

          {/* Quick Campus Stats */}
          <div className="ml-3 hidden items-center gap-1.5 xl:flex">
            <Badge variant="secondary" className="gap-1">
              <MapPin className="size-3 text-primary" />
              {checkpoints.length} Spots
            </Badge>
            <Badge variant="secondary" className="gap-1">
              <CatIcon className="size-3 text-[#c86d44]" />
              {cats.length} Cats
            </Badge>
            {activeMissingAnnouncements.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab("notices");
                  setSidebarOpen(true);
                }}
                className="cursor-pointer"
              >
                <Badge variant="crimson" className="gap-1">
                  <AlertTriangle className="size-3" />
                  {activeMissingAnnouncements.length} Missing
                </Badge>
              </button>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          {isAdmin && (
            <Button
              type="button"
              size="sm"
              variant={isPlacingCheckpoint ? "secondary" : "outline"}
              onClick={() => setIsPlacingCheckpoint((v) => !v)}
              className={cn(
                "hidden md:inline-flex",
                isPlacingCheckpoint && "border-primary text-primary ring-2 ring-primary/20"
              )}
            >
              <MapPinPlus className="size-3.5 text-primary" />
              {isPlacingCheckpoint ? "Click Map..." : "Pin Spot"}
            </Button>
          )}

          <Button
            type="button"
            size="sm"
            variant="terracotta"
            onClick={() => handleOpenNewAnnouncement("missing", null, null)}
          >
            <Megaphone className="size-3.5" />
            <span className="hidden sm:inline">Announce</span>
          </Button>

          <Button
            type="button"
            size="sm"
            variant="default"
            onClick={() => handleOpenAddCat(null)}
          >
            <Camera className="size-3.5" />
            <span>Upload Cat</span>
          </Button>

          <button
            type="button"
            onClick={() => setAdminDialogOpen(true)}
            title={isAdmin ? "Admin mode active" : "Admin sign in"}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer",
              isAdmin
                ? "border-primary/40 bg-primary/10 text-primary hover:bg-primary/15"
                : "border-border bg-background text-muted-foreground hover:bg-secondary hover:text-foreground"
            )}
          >
            {isAdmin ? (
              <ShieldCheck className="size-3.5 text-primary" />
            ) : (
              <Shield className="size-3.5" />
            )}
            <span className="hidden lg:inline">
              {isAdmin ? "Admin" : "Admin"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSupabaseDialogOpen(true)}
            title="Supabase database status"
            className="hidden items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-[11px] font-bold text-foreground transition hover:bg-secondary cursor-pointer sm:inline-flex"
          >
            <span
              className={cn(
                "size-2 rounded-full",
                dataMode === "supabase" ? "bg-emerald-500" : "bg-amber-500"
              )}
            />
            <Database className="size-3.5 text-muted-foreground" />
            <span className="hidden lg:inline">
              {dataMode === "supabase" ? "Supabase" : "Demo DB"}
            </span>
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Left Explorer Sidebar */}
        <aside
          className={cn(
            "z-20 flex h-full shrink-0 flex-col border-r border-border bg-background transition-all duration-200",
            sidebarOpen
              ? "w-full max-w-[350px] sm:w-[350px]"
              : "w-0 overflow-hidden border-r-0"
          )}
        >
          {/* Search Input */}
          <div className="border-b border-border bg-card p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search KICT, Mahallah Ali, Oyen..."
                className="pl-9 bg-background"
              />
            </div>
          </div>

          <Tabs
            value={activeTab}
            onValueChange={(v) =>
              setActiveTab(v as "spots" | "cats" | "notices")
            }
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="border-b border-border bg-card px-3 pb-2.5">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="spots">
                  Spots ({checkpoints.length})
                </TabsTrigger>
                <TabsTrigger value="cats">Cats ({cats.length})</TabsTrigger>
                <TabsTrigger value="notices" className="gap-1">
                  Notices
                  {activeAnnouncementCount > 0 && (
                    <span className="rounded-full bg-[#c86d44] px-1.5 py-0.2 text-[10px] font-extrabold text-white">
                      {activeAnnouncementCount}
                    </span>
                  )}
                </TabsTrigger>
              </TabsList>
            </div>

            {/* TAB 1: Checkpoints List */}
            <TabsContent
              value="spots"
              className="mt-0 flex min-h-0 flex-1 flex-col"
            >
              <div className="flex flex-wrap gap-1 border-b border-border px-3 py-2.5">
                {[
                  ["all", "All"],
                  ["Central Campus", "Central"],
                  ["Kulliyyah Zone", "Kulliyyah"],
                  ["Mahallah Zone", "Mahallah"],
                  ["needs_refill", "Needs Refill"],
                ].map(([val, lbl]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setZoneFilter(val)}
                    className={cn(
                      "rounded-full px-2.5 py-1 text-[11px] font-bold transition cursor-pointer",
                      zoneFilter === val
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              <ScrollArea className="flex-1">
                <div className="space-y-2 p-3">
                  {isLoading ? (
                    <p className="py-8 text-center text-xs text-muted-foreground">
                      Loading IIUM checkpoints...
                    </p>
                  ) : filteredCheckpoints.length === 0 ? (
                    <p className="py-8 text-center text-xs text-muted-foreground">
                      No checkpoints match your filter.
                    </p>
                  ) : (
                    filteredCheckpoints.map((cp) => {
                      const cpCats = catsByCheckpoint.get(cp.id) ?? [];
                      const isSelected = cp.id === selectedCheckpointId;
                      return (
                        <button
                          key={cp.id}
                          type="button"
                          onClick={() => handleJumpToCheckpoint(cp)}
                          className={cn(
                            "flex w-full flex-col gap-2 rounded-xl border p-3 text-left transition cursor-pointer",
                            isSelected
                              ? "border-primary bg-accent/60 shadow-xs"
                              : "border-border bg-card hover:border-primary/40 hover:bg-card/80"
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate text-xs font-extrabold text-foreground">
                                {cp.name}
                              </p>
                              <p className="text-[11px] font-medium text-muted-foreground">
                                {cp.zone} · Fed {formatTimeAgo(cp.last_fed_at)}
                              </p>
                            </div>
                            <span
                              title={`Bowl status: ${cp.food_status}`}
                              className={cn(
                                "mt-1 size-2.5 shrink-0 rounded-full",
                                cp.food_status === "stocked"
                                  ? "bg-emerald-500"
                                  : cp.food_status === "low"
                                    ? "bg-amber-500"
                                    : "bg-red-500"
                              )}
                            />
                          </div>

                          <div className="flex items-center justify-between">
                            <div className="flex items-center -space-x-1.5">
                              {cpCats.slice(0, 4).map((c) => (
                                <img
                                  key={c.id}
                                  src={c.pixel_avatar_url}
                                  alt={c.name}
                                  title={c.name}
                                  className="pixelated h-7 w-7 rounded-lg border-2 border-card bg-[#faf7f2]"
                                />
                              ))}
                              {cpCats.length === 0 && (
                                <span className="text-[11px] italic text-muted-foreground">
                                  No cats logged yet
                                </span>
                              )}
                            </div>
                            <Badge variant="secondary" className="text-[10px]">
                              {cpCats.length}{" "}
                              {cpCats.length === 1 ? "cat" : "cats"}
                            </Badge>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </ScrollArea>
            </TabsContent>

            {/* TAB 2: Campus Cat Directory */}
            <TabsContent
              value="cats"
              className="mt-0 flex min-h-0 flex-1 flex-col"
            >
              <div className="flex flex-wrap gap-1 border-b border-border px-3 py-2.5">
                {[
                  ["all", "All Cats"],
                  ["campus_resident", "Residents"],
                  ["for_adoption", "Adoption"],
                  ["missing", "Missing"],
                ].map(([val, lbl]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setCatStatusFilter(val)}
                    className={cn(
                      "rounded-full px-2.5 py-1 text-[11px] font-bold transition cursor-pointer",
                      catStatusFilter === val
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              <ScrollArea className="flex-1">
                <div className="space-y-2 p-3">
                  {filteredCats.map((cat) => {
                    const cp = checkpointMap.get(cat.checkpoint_id);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setSelectedCat(cat);
                          if (cp) handleJumpToCheckpoint(cp);
                        }}
                        className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-2.5 text-left transition hover:border-primary/50 hover:shadow-xs cursor-pointer"
                      >
                        <img
                          src={cat.pixel_avatar_url}
                          alt={cat.name}
                          className="pixelated h-13 w-13 shrink-0 rounded-xl border border-border bg-[#faf7f2]"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <p className="truncate text-xs font-extrabold text-foreground">
                              {cat.name}
                            </p>
                            {cat.status === "missing" && (
                              <Badge
                                variant="crimson"
                                className="px-1.5 py-0 text-[10px]"
                              >
                                Missing
                              </Badge>
                            )}
                            {cat.status === "for_adoption" && (
                              <Badge
                                variant="terracotta"
                                className="px-1.5 py-0 text-[10px]"
                              >
                                Adopt
                              </Badge>
                            )}
                          </div>
                          <p className="truncate text-[11px] text-muted-foreground">
                            {cat.coat_color}
                          </p>
                          <div className="mt-1 flex items-center gap-2 text-[10px] font-semibold text-muted-foreground">
                            <span className="truncate text-primary">
                              {cp?.name ?? "IIUM Gombak"}
                            </span>
                            <span className="ml-auto inline-flex items-center gap-0.5 text-[#c86d44]">
                              <Heart className="size-2.5 fill-current" />
                              {cat.friendliness}
                            </span>
                            {cat.neutered_status === "ear_tipped" && (
                              <Scissors className="size-2.5 text-primary" />
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </ScrollArea>
            </TabsContent>

            {/* TAB 3: Announcements Board */}
            <TabsContent
              value="notices"
              className="mt-0 flex min-h-0 flex-1 flex-col"
            >
              <AnnouncementsPanel
                announcements={announcements}
                checkpoints={checkpoints}
                cats={cats}
                onCreateAnnouncement={() =>
                  handleOpenNewAnnouncement("missing", null, null)
                }
                onJumpToCheckpoint={handleJumpToCheckpoint}
                onSelectCat={(cat) => setSelectedCat(cat)}
                onToggleResolved={handleToggleAnnouncementResolved}
              />
            </TabsContent>
          </Tabs>
        </aside>

        {/* Interactive OpenFreeMap + MapLibre Canvas */}
        <main className="relative min-w-0 flex-1">
          <IiumCatMap
            checkpoints={checkpoints}
            cats={cats}
            announcements={announcements}
            selectedCheckpointId={selectedCheckpointId}
            onSelectCheckpoint={handleSelectCheckpoint}
            isPlacingCheckpoint={isAdmin && isPlacingCheckpoint}
            onCancelPlacing={() => setIsPlacingCheckpoint(false)}
            onMapClickForNewCheckpoint={(coords) => {
              if (!isAdmin) return;
              setPendingCoords(coords);
              setAddCheckpointOpen(true);
            }}
            flyToTarget={flyToTarget}
          />

          {/* Floating Urgent Missing Cat Alert Ribbon (subtle, clickable) */}
          {!isPlacingCheckpoint &&
            activeMissingAnnouncements.length > 0 &&
            !selectedCheckpoint && (
              <button
                type="button"
                onClick={() => {
                  const topMissing = activeMissingAnnouncements[0];
                  const cp = topMissing.checkpoint_id
                    ? checkpointMap.get(topMissing.checkpoint_id)
                    : null;
                  if (cp) handleJumpToCheckpoint(cp);
                  setActiveTab("notices");
                  setSidebarOpen(true);
                }}
                className="absolute left-4 top-4 z-10 flex max-w-md items-center gap-2.5 rounded-2xl border border-[#f3c3c1] bg-card/95 px-3.5 py-2 text-left shadow-lg backdrop-blur-md transition hover:scale-[1.01] cursor-pointer"
              >
                {activeMissingAnnouncements[0].pixel_avatar_url && (
                  <img
                    src={activeMissingAnnouncements[0].pixel_avatar_url}
                    alt="Missing cat avatar"
                    className="pixelated h-9 w-9 shrink-0 rounded-lg border border-[#f3c3c1]"
                  />
                )}
                <div className="min-w-0">
                  <span className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#b42923]">
                    <AlertTriangle className="size-3" />
                    Missing Cat Alert
                  </span>
                  <p className="truncate text-xs font-bold text-foreground">
                    {activeMissingAnnouncements[0].title}
                  </p>
                </div>
              </button>
            )}

          {/* Selected Checkpoint Detail Drawer */}
          <CheckpointDrawer
            checkpoint={selectedCheckpoint}
            cats={selectedCheckpointCats}
            announcements={selectedCheckpointAnnouncements}
            isAdmin={isAdmin}
            onClose={() => setSelectedCheckpointId(null)}
            onSelectCat={(cat) => setSelectedCat(cat)}
            onAddCatHere={(cpId) => handleOpenAddCat(cpId)}
            onAddAnnouncementHere={(cpId) =>
              handleOpenNewAnnouncement("care_alert", null, cpId)
            }
            onLogFeeding={handleLogFeeding}
            onDeleteCheckpoint={handleDeleteCheckpoint}
          />

          {/* Toast Notification */}
          {toastMessage && (
            <div className="pointer-events-none absolute bottom-6 left-1/2 z-30 -translate-x-1/2 rounded-full border border-primary/30 bg-[#182320] px-4 py-2 text-xs font-bold text-[#f6fffd] shadow-xl">
              {toastMessage}
            </div>
          )}
        </main>
      </div>

      {/* Dialogs */}
      <AddCatDialog
        open={addCatOpen}
        onOpenChange={setAddCatOpen}
        checkpoints={checkpoints}
        defaultCheckpointId={addCatDefaultCp}
        onSubmitCat={handleSubmitCat}
      />

      <CatDetailDialog
        cat={selectedCat}
        checkpoint={
          selectedCat ? checkpointMap.get(selectedCat.checkpoint_id) ?? null : null
        }
        open={Boolean(selectedCat)}
        onOpenChange={(open) => {
          if (!open) setSelectedCat(null);
        }}
        onLogSighting={handleLogSighting}
        onJumpToCheckpoint={handleJumpToCheckpoint}
        onQuickAnnouncement={(type, cat) =>
          handleOpenNewAnnouncement(type, cat.id, cat.checkpoint_id)
        }
      />

      <NewAnnouncementDialog
        open={newAnnOpen}
        onOpenChange={setNewAnnOpen}
        checkpoints={checkpoints}
        cats={cats}
        initialType={newAnnPreset.type}
        initialCatId={newAnnPreset.catId}
        initialCheckpointId={newAnnPreset.checkpointId}
        onSubmitAnnouncement={handleSubmitAnnouncement}
      />

      <AddCheckpointDialog
        open={isAdmin && addCheckpointOpen}
        onOpenChange={(open) => {
          setAddCheckpointOpen(open);
          if (!open) {
            setIsPlacingCheckpoint(false);
          }
        }}
        coords={pendingCoords}
        onSubmitCheckpoint={handleSubmitNewCheckpoint}
      />

      <AdminAuthDialog
        open={adminDialogOpen}
        onOpenChange={setAdminDialogOpen}
        mode={dataMode}
        user={authUser}
        isAdmin={isAdmin}
        onToggleDemoAdmin={setDemoAdmin}
        onAuthFeedback={showToast}
      />

      <SupabaseStatusDialog
        open={supabaseDialogOpen}
        onOpenChange={setSupabaseDialogOpen}
        mode={dataMode}
        onResetDemoData={handleResetDemo}
      />
    </div>
  );
}
