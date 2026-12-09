"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import type { User } from "@supabase/supabase-js";
import {
  AlertTriangle,
  BookOpen,
  Building2,
  Camera,
  ChevronDown,
  ChevronRight,
  Database,
  GraduationCap,
  Heart,
  Home,
  MapPin,
  MapPinPlus,
  Megaphone,
  PawPrint,
  Radio,
  Scissors,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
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
import { DEFAULT_CAT_SPRITE_URL } from "@/lib/cat-sprites";
import { getSupabaseClient, isAdminUser } from "@/lib/supabase";
import {
  createAnnouncementRecord,
  createCatRecord,
  createCheckpointRecord,
  deleteCatRecord,
  deleteCheckpointRecord,
  fetchAllData,
  logCheckpointFeeding,
  resetLocalDemoData,
  toggleAnnouncementStatus,
  updateCatRecord,
  updateCatSightingOrStatus,
  updateCheckpointCoordinates,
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
  UpdateCatInput,
} from "@/types/database";
import { cn, formatTimeAgo } from "@/lib/utils";

const IiumCatMap = dynamic(
  () => import("@/components/map/iium-cat-map").then((mod) => mod.IiumCatMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#eef2e8]">
        <div className="flex items-center gap-3 rounded-2xl border border-border bg-card px-5 py-3 shadow-lg">
          <span className="size-3 animate-ping rounded-full bg-primary" />
          <span className="text-sm font-bold text-foreground">
            Loading IIUM Gombak 3D Atlas...
          </span>
        </div>
      </div>
    ),
  }
);

const BRAND_SPRITE = DEFAULT_CAT_SPRITE_URL;
const MEOWDEX_STORAGE_KEY = "meow_iium_discovered_cats_v1";
const ZONE_SORT_ORDER = ["Central Campus", "Kulliyyah Zone", "Mahallah Zone"];

function getAreaMeta(zone: string) {
  if (zone === "Central Campus") {
    return {
      icon: Building2,
      iconClass: "bg-[#e6f5f2] text-[#0f766e]",
      badgeClass: "bg-[#e6f5f2] text-[#0f766e] border-[#b5dfd8]",
    };
  }
  if (zone === "Kulliyyah Zone") {
    return {
      icon: GraduationCap,
      iconClass: "bg-[#eef2fe] text-[#324ea8]",
      badgeClass: "bg-[#eef2fe] text-[#324ea8] border-[#c7d2fe]",
    };
  }
  if (zone === "Mahallah Zone") {
    return {
      icon: Home,
      iconClass: "bg-[#fdf0e8] text-[#c86d44]",
      badgeClass: "bg-[#fdf0e8] text-[#9b4924] border-[#ecc9b7]",
    };
  }
  return {
    icon: MapPin,
    iconClass: "bg-secondary text-foreground",
    badgeClass: "bg-secondary text-foreground border-border",
  };
}

export function MeowIiumApp() {
  const [checkpoints, setCheckpoints] = useState<Checkpoint[]>([]);
  const [cats, setCats] = useState<Cat[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [dataMode, setDataMode] = useState<"supabase" | "demo">("demo");
  const [isLoading, setIsLoading] = useState(true);

  // Floating Explorer Sheet & Dock state
  const [explorerOpen, setExplorerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"spots" | "cats" | "notices">(
    "cats"
  );
  const [spotMenuOpen, setSpotMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [zoneFilter, setZoneFilter] = useState<string>("all");
  const [catStatusFilter, setCatStatusFilter] = useState<string>("all");
  const [collapsedZones, setCollapsedZones] = useState<Record<string, boolean>>(
    {}
  );

  // Meowdex discovered cats (localStorage)
  const [discoveredCatIds, setDiscoveredCatIds] = useState<Set<string>>(
    () => new Set()
  );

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

  // Admin Move Checkpoint state
  const [movingCheckpoint, setMovingCheckpoint] = useState<Checkpoint | null>(
    null
  );
  const [moveDraftCoords, setMoveDraftCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [isSavingMove, setIsSavingMove] = useState(false);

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

  // Load Meowdex discovered state from localStorage
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(MEOWDEX_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setDiscoveredCatIds(new Set(parsed.filter((x) => typeof x === "string")));
        }
      }
    } catch {
      // ignore storage read errors
    }
  }, []);

  const unlockCatInMeowdex = useCallback(
    (cat: Cat, announceUnlock = true) => {
      setDiscoveredCatIds((prev) => {
        if (prev.has(cat.id)) return prev;
        const next = new Set(prev);
        next.add(cat.id);
        try {
          window.localStorage.setItem(
            MEOWDEX_STORAGE_KEY,
            JSON.stringify(Array.from(next))
          );
        } catch {
          // ignore storage write errors
        }
        if (announceUnlock) {
          showToast(`✨ Meowdex Unlocked: ${cat.name}!`);
        }
        return next;
      });
    },
    [showToast]
  );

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

  // Cancel checkpoint placement or relocation if admin privileges are revoked
  useEffect(() => {
    if (!isAdmin) {
      setIsPlacingCheckpoint(false);
      setAddCheckpointOpen(false);
      setPendingCoords(null);
      setMovingCheckpoint(null);
      setMoveDraftCoords(null);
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

  // Filtered checkpoints (also reflected live on the 3D map!)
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
        (cp?.name.toLowerCase().includes(q) ?? false) ||
        (cp?.zone.toLowerCase().includes(q) ?? false)
      );
    });
  }, [cats, catStatusFilter, searchQuery, checkpointMap]);

  const catsGroupedByZone = useMemo(() => {
    const groups = new Map<
      string,
      { zone: string; cats: Cat[]; checkpointNames: string[] }
    >();

    for (const cat of filteredCats) {
      const cp = checkpointMap.get(cat.checkpoint_id);
      const zone = cp?.zone?.trim() || "Other Campus Areas";
      let entry = groups.get(zone);
      if (!entry) {
        entry = { zone, cats: [], checkpointNames: [] };
        groups.set(zone, entry);
      }
      entry.cats.push(cat);
      if (cp) {
        const shortCp = cp.name
          .replace(" & Feeding Spot", "")
          .replace(" Courtyard", "")
          .replace(" Walkway", "");
        if (!entry.checkpointNames.includes(shortCp)) {
          entry.checkpointNames.push(shortCp);
        }
      }
    }

    return Array.from(groups.values()).sort((a, b) => {
      const idxA = ZONE_SORT_ORDER.indexOf(a.zone);
      const idxB = ZONE_SORT_ORDER.indexOf(b.zone);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a.zone.localeCompare(b.zone);
    });
  }, [filteredCats, checkpointMap]);

  const nearbyCats = useMemo(() => cats.slice(0, 3), [cats]);

  const discoveredCount = useMemo(
    () => cats.filter((c) => discoveredCatIds.has(c.id)).length,
    [cats, discoveredCatIds]
  );

  // Handlers
  const handleSelectCheckpoint = useCallback(
    (checkpointId: string) => {
      setSpotMenuOpen(false);
      if (typeof window !== "undefined" && window.innerWidth < 640) {
        setExplorerOpen(false);
      }
      setSelectedCheckpointId(checkpointId);
      const cp = checkpointMap.get(checkpointId);
      if (cp) {
        setFlyToTarget({ lng: cp.lng, lat: cp.lat, ts: Date.now() });
      }
    },
    [checkpointMap]
  );

  const handleJumpToCheckpoint = useCallback((cp: Checkpoint) => {
    setSpotMenuOpen(false);
    if (typeof window !== "undefined" && window.innerWidth < 640) {
      setExplorerOpen(false);
    }
    setSelectedCheckpointId(cp.id);
    setFlyToTarget({ lng: cp.lng, lat: cp.lat, ts: Date.now() });
  }, []);

  const handleInspectCat = useCallback(
    (cat: Cat) => {
      setSelectedCat(cat);
      unlockCatInMeowdex(cat, true);
      const cp = checkpointMap.get(cat.checkpoint_id);
      if (cp) handleJumpToCheckpoint(cp);
    },
    [checkpointMap, handleJumpToCheckpoint, unlockCatInMeowdex]
  );

  const handleOpenAddCat = (checkpointId?: string | null) => {
    setSpotMenuOpen(false);
    setAddCatDefaultCp(checkpointId ?? selectedCheckpointId ?? null);
    setAddCatOpen(true);
  };

  const handleOpenNewAnnouncement = (
    type: AnnouncementType = "missing",
    catId: string | null = null,
    checkpointId: string | null = null
  ) => {
    setSpotMenuOpen(false);
    setNewAnnPreset({ type, catId, checkpointId });
    setNewAnnOpen(true);
  };

  const handleSubmitCat = async (
    input: NewCatInput,
    alsoAnnounce: boolean
  ) => {
    const createdCat = await createCatRecord(input);
    setCats((prev) => [createdCat, ...prev]);
    unlockCatInMeowdex(createdCat, false);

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
    showToast(`✨ ${createdCat.name} added & unlocked in your Meowdex!`);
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
    setExplorerOpen(true);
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
        ? "💚 +1 Fed! Beacon refreshed & cats are happy!"
        : "🍖 Checkpoint flagged as needing refill."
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
    const cat = cats.find((c) => c.id === catId);
    if (cat) unlockCatInMeowdex(cat, false);
    showToast("✨ Sighting logged & synced to Meowdex!");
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

  const handleStartMoveCheckpoint = (checkpoint: Checkpoint) => {
    if (!isAdmin) {
      showToast("Only admins can move checkpoints.");
      return;
    }
    setIsPlacingCheckpoint(false);
    setExplorerOpen(false);
    setSelectedCheckpointId(null);
    setMovingCheckpoint(checkpoint);
    setMoveDraftCoords({ lat: checkpoint.lat, lng: checkpoint.lng });
    setFlyToTarget({
      lng: checkpoint.lng,
      lat: checkpoint.lat,
      ts: Date.now(),
    });
    showToast(`Click the map or drag pin to move ${checkpoint.name}.`);
  };

  const handleSaveMoveCheckpoint = async () => {
    if (!isAdmin || !movingCheckpoint || !moveDraftCoords) return;
    setIsSavingMove(true);
    try {
      const updated = await updateCheckpointCoordinates(
        movingCheckpoint.id,
        moveDraftCoords.lat,
        moveDraftCoords.lng
      );
      setCheckpoints((prev) =>
        prev.map((cp) => (cp.id === updated.id ? updated : cp))
      );
      setMovingCheckpoint(null);
      setMoveDraftCoords(null);
      setSelectedCheckpointId(updated.id);
      setFlyToTarget({ lng: updated.lng, lat: updated.lat, ts: Date.now() });
      showToast(`Moved checkpoint: ${updated.name}`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to move checkpoint."
      );
    } finally {
      setIsSavingMove(false);
    }
  };

  const handleCancelMoveCheckpoint = () => {
    const prevId = movingCheckpoint?.id ?? null;
    setMovingCheckpoint(null);
    setMoveDraftCoords(null);
    if (prevId) {
      setSelectedCheckpointId(prevId);
    }
  };

  const handleUpdateCat = async (
    catId: string,
    updates: UpdateCatInput
  ): Promise<Cat> => {
    if (!isAdmin) {
      throw new Error("Admin privileges are required to edit cats.");
    }
    const updated = await updateCatRecord(catId, updates);
    setCats((prev) => prev.map((c) => (c.id === catId ? updated : c)));
    setSelectedCat((prev) => (prev && prev.id === catId ? updated : prev));
    showToast(`Updated ${updated.name}'s profile!`);
    return updated;
  };

  const handleDeleteCat = async (cat: Cat): Promise<void> => {
    if (!isAdmin) {
      throw new Error("Admin privileges are required to delete cats.");
    }
    await deleteCatRecord(cat);
    setCats((prev) => prev.filter((c) => c.id !== cat.id));
    setAnnouncements((prev) =>
      prev.map((a) => (a.cat_id === cat.id ? { ...a, cat_id: null } : a))
    );
    setSelectedCat((prev) => (prev && prev.id === cat.id ? null : prev));
    showToast(`Deleted cat profile: ${cat.name}`);
  };

  const handleCatOriginalUrlCleared = (catId: string) => {
    setCats((prev) =>
      prev.map((c) => (c.id === catId ? { ...c, original_image_url: null } : c))
    );
    setSelectedCat((prev) =>
      prev && prev.id === catId ? { ...prev, original_image_url: null } : prev
    );
  };

  const handleResetDemo = () => {
    resetLocalDemoData();
    loadData();
    setSelectedCheckpointId(null);
    showToast("Demo data reset to default IIUM Gombak checkpoints.");
  };

  const openExplorerTab = (tab: "spots" | "cats" | "notices") => {
    setSpotMenuOpen(false);
    if (explorerOpen && activeTab === tab) {
      setExplorerOpen(false);
    } else {
      if (typeof window !== "undefined" && window.innerWidth < 640) {
        setSelectedCheckpointId(null);
      }
      setActiveTab(tab);
      setExplorerOpen(true);
    }
  };

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#f3f1ec]">
      {/* Full-Bleed 3D Campus Overworld Map */}
      <main className="relative h-full w-full">
        <IiumCatMap
          checkpoints={filteredCheckpoints}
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
          movingCheckpoint={isAdmin ? movingCheckpoint : null}
          moveDraftCoords={isAdmin ? moveDraftCoords : null}
          isSavingMove={isSavingMove}
          onUpdateMoveCoords={(coords) => setMoveDraftCoords(coords)}
          onConfirmMoveCheckpoint={handleSaveMoveCheckpoint}
          onCancelMoveCheckpoint={handleCancelMoveCheckpoint}
          flyToTarget={flyToTarget}
          discoveredCatIds={discoveredCatIds}
        />

        {/* TOP FLOATING HUD (Responsive non-colliding brand, system pills, swipeable filters & missing radar) */}
        <div className="pointer-events-none absolute inset-x-2.5 top-[max(0.625rem,env(safe-area-inset-top))] z-20 flex flex-col gap-1.5 sm:inset-x-3.5 sm:top-3.5 sm:gap-2">
          {/* Top Row: Brand Pill + Desktop Radar + System Pills */}
          <div className="flex items-center justify-between gap-2">
            <div className="pointer-events-auto flex min-w-0 items-center gap-2 rounded-full border border-white/80 bg-white/92 py-1 pl-1.5 pr-3 shadow-lg backdrop-blur-md sm:gap-2.5 sm:py-1.5 sm:pl-2 sm:pr-3.5">
              <img
                src={BRAND_SPRITE}
                alt="MeowIIUM mascot"
                className="pixelated h-7 w-7 shrink-0 rounded-full border-2 border-primary/30 bg-[#e6f4f1] sm:h-8 sm:w-8"
              />
              <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                <h1 className="truncate text-xs font-black tracking-tight text-[#182320] sm:text-sm">
                  Meow<span className="text-primary">IIUM</span>
                </h1>
                <span className="hidden rounded-full bg-[#e6f4f1] px-2 py-0.5 font-[family-name:var(--font-pixel)] text-[8px] font-bold text-[#0f766e] sm:inline-block">
                  3D ATLAS
                </span>
                <span className="flex shrink-0 items-center gap-1 text-[10.5px] font-bold text-muted-foreground sm:text-[11px]">
                  <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="sm:hidden">{cats.length} Cats</span>
                  <span className="hidden sm:inline">
                    {cats.length} Cats · {checkpoints.length} Spots
                  </span>
                </span>
              </div>
            </div>

            {/* Desktop Center Missing Cat Radar Pill */}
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
                    setExplorerOpen(true);
                  }}
                  className="pointer-events-auto hidden items-center gap-2 rounded-full border border-red-300 bg-gradient-to-r from-[#dc2626] to-[#ea580c] py-1.5 pl-2 pr-3.5 text-left text-white shadow-[0_10px_24px_rgba(220,38,38,0.4)] transition hover:scale-[1.02] cursor-pointer lg:flex"
                >
                  {activeMissingAnnouncements[0].pixel_avatar_url && (
                    <img
                      src={activeMissingAnnouncements[0].pixel_avatar_url}
                      alt="Missing cat"
                      className="pixelated h-7 w-7 shrink-0 rounded-full border border-white/60 bg-white/20"
                    />
                  )}
                  <div className="max-w-[230px]">
                    <span className="flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-red-100">
                      <AlertTriangle className="size-2.5" />
                      Missing Cat Radar
                    </span>
                    <p className="truncate text-[11px] font-extrabold">
                      {activeMissingAnnouncements[0].title}
                    </p>
                  </div>
                </button>
              )}

            {/* Right System Pills */}
            <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
              {isAdmin && (
                <Button
                  type="button"
                  size="sm"
                  variant={isPlacingCheckpoint ? "default" : "outline"}
                  onClick={() => {
                    setMovingCheckpoint(null);
                    setMoveDraftCoords(null);
                    setIsPlacingCheckpoint((v) => !v);
                  }}
                  aria-label="Pin new checkpoint"
                  className="h-8 rounded-full border-white/80 bg-white/92 px-2.5 text-xs font-bold shadow-lg backdrop-blur-md sm:px-3"
                >
                  <MapPinPlus className="size-3.5 text-primary" />
                  <span className="hidden sm:inline">
                    {isPlacingCheckpoint ? "Click Map..." : "Pin Spot"}
                  </span>
                </Button>
              )}

              <button
                type="button"
                onClick={() => setAdminDialogOpen(true)}
                title={isAdmin ? "Admin mode active" : "Admin sign in"}
                aria-label={isAdmin ? "Admin mode active" : "Admin sign in"}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-bold shadow-lg backdrop-blur-md transition cursor-pointer sm:px-3",
                  isAdmin
                    ? "border-primary/40 bg-[#0f766e] text-white"
                    : "border-white/80 bg-white/92 text-[#182320] hover:bg-white"
                )}
              >
                {isAdmin ? (
                  <ShieldCheck className="size-3.5" />
                ) : (
                  <Shield className="size-3.5 text-muted-foreground" />
                )}
                <span className="hidden sm:inline">Admin</span>
              </button>

              <button
                type="button"
                onClick={() => setSupabaseDialogOpen(true)}
                title="Supabase database status"
                aria-label="Database connection status"
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/80 bg-white/92 px-2.5 text-[11px] font-bold text-[#182320] shadow-lg backdrop-blur-md transition hover:bg-white cursor-pointer sm:px-3"
              >
                <span
                  className={cn(
                    "size-2 rounded-full",
                    dataMode === "supabase" ? "bg-emerald-500" : "bg-amber-500"
                  )}
                />
                <Database className="size-3.5 text-muted-foreground" />
                <span className="hidden sm:inline">
                  {dataMode === "supabase" ? "Live DB" : "Demo"}
                </span>
              </button>
            </div>
          </div>

          {/* Second Row: Single-line swipeable Zone Filter Pills */}
          <div className="pointer-events-auto flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap">
            {[
              ["all", "All"],
              ["Central Campus", "Central"],
              ["Kulliyyah Zone", "Kulliyyah"],
              ["Mahallah Zone", "Mahallah"],
              ["needs_refill", "🍖 Hungry"],
            ].map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                onClick={() => setZoneFilter(val)}
                className={cn(
                  "shrink-0 whitespace-nowrap rounded-full border px-2.5 py-1 text-[10.5px] font-extrabold shadow-sm backdrop-blur-md transition cursor-pointer",
                  zoneFilter === val
                    ? "border-[#0f766e] bg-[#0f766e] text-white"
                    : "border-white/80 bg-white/88 text-[#182320] hover:bg-white"
                )}
              >
                {lbl}
              </button>
            ))}
          </div>

          {/* Mobile Compact Missing Cat Banner */}
          {!isPlacingCheckpoint &&
            activeMissingAnnouncements.length > 0 &&
            !selectedCheckpoint &&
            !explorerOpen && (
              <button
                type="button"
                onClick={() => {
                  const topMissing = activeMissingAnnouncements[0];
                  const cp = topMissing.checkpoint_id
                    ? checkpointMap.get(topMissing.checkpoint_id)
                    : null;
                  if (cp) handleJumpToCheckpoint(cp);
                  setActiveTab("notices");
                  setExplorerOpen(true);
                }}
                className="pointer-events-auto flex w-full items-center gap-2 rounded-full border border-red-300 bg-gradient-to-r from-[#dc2626] to-[#ea580c] py-1 pl-1.5 pr-3 text-left text-white shadow-lg transition active:scale-[0.99] cursor-pointer lg:hidden"
              >
                {activeMissingAnnouncements[0].pixel_avatar_url && (
                  <img
                    src={activeMissingAnnouncements[0].pixel_avatar_url}
                    alt="Missing cat"
                    className="pixelated h-6 w-6 shrink-0 rounded-full border border-white/60 bg-white/20"
                  />
                )}
                <span className="flex shrink-0 items-center gap-1 text-[9px] font-black uppercase tracking-wider text-red-100">
                  <AlertTriangle className="size-2.5" />
                  Missing
                </span>
                <p className="min-w-0 flex-1 truncate text-[11px] font-extrabold">
                  {activeMissingAnnouncements[0].title}
                </p>
              </button>
            )}
        </div>

        {/* FLOATING GLASS EXPLORER / MEOWDEX SHEET (Left on desktop, safe-area sheet on mobile) */}
        {explorerOpen && (
          <aside className="absolute inset-x-2 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] top-24 z-20 flex max-h-[calc(100dvh-12rem)] flex-col overflow-hidden rounded-3xl border border-white/85 bg-white/95 shadow-[0_20px_50px_rgba(15,23,42,0.22)] backdrop-blur-xl sm:inset-x-auto sm:bottom-24 sm:left-3.5 sm:top-28 sm:max-h-none sm:w-[365px]">
            <div className="flex items-center gap-2 border-b border-border/70 p-3">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search KICT, Mahallah Ali, Oyen..."
                  className="h-8 rounded-full bg-background/80 pl-8 text-xs"
                />
              </div>
              <button
                type="button"
                onClick={() => setExplorerOpen(false)}
                aria-label="Close explorer"
                className="flex size-8 items-center justify-center rounded-full bg-secondary text-foreground transition hover:bg-secondary/80 cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <Tabs
              value={activeTab}
              onValueChange={(v) =>
                setActiveTab(v as "spots" | "cats" | "notices")
              }
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="border-b border-border/70 px-3 py-2">
                <TabsList className="grid w-full grid-cols-3 rounded-full">
                  <TabsTrigger
                    value="cats"
                    className="rounded-full px-1.5 text-[11px] sm:px-3 sm:text-xs"
                  >
                    Meowdex ({discoveredCount}/{cats.length})
                  </TabsTrigger>
                  <TabsTrigger
                    value="spots"
                    className="rounded-full px-1.5 text-[11px] sm:px-3 sm:text-xs"
                  >
                    Spots ({filteredCheckpoints.length})
                  </TabsTrigger>
                  <TabsTrigger
                    value="notices"
                    className="gap-1 rounded-full px-1.5 text-[11px] sm:px-3 sm:text-xs"
                  >
                    Radar
                    {activeAnnouncementCount > 0 && (
                      <span className="rounded-full bg-[#ef4444] px-1.5 text-[9px] font-black text-white">
                        {activeAnnouncementCount}
                      </span>
                    )}
                  </TabsTrigger>
                </TabsList>
              </div>

              {/* TAB 1: MEOWDEX (Silhouette-to-Unlock Collectible Grid) */}
              <TabsContent
                value="cats"
                className="mt-0 flex min-h-0 flex-1 flex-col"
              >
                <div className="border-b border-border/70 px-3 py-2.5">
                  <div className="flex items-center justify-between text-[11px] font-extrabold text-[#182320]">
                    <span className="flex items-center gap-1 text-primary">
                      <Sparkles className="size-3.5" />
                      IIUM Catdex Progress
                    </span>
                    <span>
                      {discoveredCount} / {cats.length} Spotted
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-secondary">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#10b981] to-[#0f766e] transition-all duration-500"
                      style={{
                        width: `${
                          cats.length > 0
                            ? Math.round((discoveredCount / cats.length) * 100)
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {[
                      ["all", "All"],
                      ["campus_resident", "Residents"],
                      ["for_adoption", "Adopt"],
                      ["missing", "Missing"],
                    ].map(([val, lbl]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setCatStatusFilter(val)}
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[10px] font-bold transition cursor-pointer",
                          catStatusFilter === val
                            ? "bg-primary text-primary-foreground"
                            : "bg-secondary text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                <ScrollArea className="flex-1">
                  <div className="space-y-3 p-3">
                    {catsGroupedByZone.length === 0 ? (
                      <p className="py-8 text-center text-xs text-muted-foreground">
                        No cats match your search or status filter.
                      </p>
                    ) : (
                      catsGroupedByZone.map((group) => {
                        const isCollapsed = Boolean(collapsedZones[group.zone]);
                        const areaMeta = getAreaMeta(group.zone);
                        const AreaIcon = areaMeta.icon;
                        const cpSummary =
                          group.checkpointNames.length <= 2
                            ? group.checkpointNames.join(" · ")
                            : `${group.checkpointNames.slice(0, 2).join(" · ")} +${
                                group.checkpointNames.length - 2
                              } more`;

                        return (
                          <section
                            key={group.zone}
                            className="overflow-hidden rounded-2xl border border-border/80 bg-card/60"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setCollapsedZones((prev) => ({
                                  ...prev,
                                  [group.zone]: !prev[group.zone],
                                }))
                              }
                              aria-expanded={!isCollapsed}
                              className="flex w-full items-center gap-2.5 bg-white/90 px-3 py-2 text-left transition hover:bg-white cursor-pointer"
                            >
                              <span
                                className={cn(
                                  "flex size-7 shrink-0 items-center justify-center rounded-xl",
                                  areaMeta.iconClass
                                )}
                              >
                                <AreaIcon className="size-3.5" />
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                  <h3 className="truncate text-xs font-extrabold text-foreground">
                                    {group.zone}
                                  </h3>
                                  <span
                                    className={cn(
                                      "shrink-0 rounded-full border px-1.5 py-0 text-[9.5px] font-black",
                                      areaMeta.badgeClass
                                    )}
                                  >
                                    {group.cats.length}
                                  </span>
                                </div>
                                {cpSummary && (
                                  <p className="truncate text-[10px] font-medium text-muted-foreground">
                                    {cpSummary}
                                  </p>
                                )}
                              </div>
                              {isCollapsed ? (
                                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                              ) : (
                                <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
                              )}
                            </button>

                            {!isCollapsed && (
                              <div className="grid grid-cols-2 gap-2 border-t border-border/60 p-2.5">
                                {group.cats.map((cat) => {
                                  const cp = checkpointMap.get(cat.checkpoint_id);
                                  const isDiscovered = discoveredCatIds.has(
                                    cat.id
                                  );
                                  return (
                                    <button
                                      key={cat.id}
                                      type="button"
                                      onClick={() => handleInspectCat(cat)}
                                      className={cn(
                                        "group flex flex-col items-center rounded-2xl border p-2.5 text-center transition cursor-pointer",
                                        isDiscovered
                                          ? "border-emerald-200 bg-gradient-to-b from-white to-[#f0fdf9] hover:border-primary hover:shadow-md"
                                          : "border-border/80 bg-secondary/40 hover:border-primary/40 hover:bg-white"
                                      )}
                                    >
                                      <div className="relative mb-1.5 flex h-14 w-14 items-center justify-center rounded-2xl border border-border/60 bg-[#faf7f2]">
                                        <img
                                          src={cat.pixel_avatar_url}
                                          alt={
                                            isDiscovered
                                              ? cat.name
                                              : "Undiscovered cat"
                                          }
                                          className={cn(
                                            "pixelated h-12 w-12 object-contain transition",
                                            !isDiscovered && "cat-silhouette"
                                          )}
                                        />
                                        {cat.status === "missing" && (
                                          <span className="absolute -right-1 -top-1 rounded-full bg-[#ef4444] px-1.5 py-0.5 text-[8px] font-black text-white">
                                            !
                                          </span>
                                        )}
                                      </div>
                                      <p className="w-full truncate text-xs font-extrabold text-foreground">
                                        {isDiscovered ? cat.name : "???"}
                                      </p>
                                      <p className="w-full truncate text-[10px] font-semibold text-primary">
                                        {cp?.name
                                          .replace(" & Feeding Spot", "")
                                          .replace(" Courtyard", "") ?? "IIUM"}
                                      </p>
                                      <div className="mt-1 flex items-center justify-center gap-1.5 text-[9.5px] font-bold text-muted-foreground">
                                        {isDiscovered ? (
                                          <>
                                            <span className="inline-flex items-center gap-0.5 text-[#c86d44]">
                                              <Heart className="size-2.5 fill-current" />
                                              {cat.friendliness}
                                            </span>
                                            {cat.neutered_status ===
                                              "ear_tipped" && (
                                              <Scissors className="size-2.5 text-primary" />
                                            )}
                                          </>
                                        ) : (
                                          <span className="text-[9px] italic">
                                            Tap to spot!
                                          </span>
                                        )}
                                      </div>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </section>
                        );
                      })
                    )}
                  </div>
                </ScrollArea>
              </TabsContent>

              {/* TAB 2: CHECKPOINTS */}
              <TabsContent
                value="spots"
                className="mt-0 flex min-h-0 flex-1 flex-col"
              >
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
                              "flex w-full flex-col gap-2 rounded-2xl border p-3 text-left transition cursor-pointer",
                              isSelected
                                ? "border-primary bg-accent/60 shadow-xs"
                                : "border-border/80 bg-white hover:border-primary/40"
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
                                    className="pixelated h-7 w-7 rounded-lg border-2 border-white bg-[#faf7f2]"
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

              {/* TAB 3: RADAR & NOTICES */}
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
                  onSelectCat={(cat) => handleInspectCat(cat)}
                  onToggleResolved={handleToggleAnnouncementResolved}
                />
              </TabsContent>
            </Tabs>
          </aside>
        )}

        {/* BOTTOM-RIGHT NEARBY CATS MINI-BAR (Pokémon GO Nearby Tray) */}
        {!selectedCheckpoint && nearbyCats.length > 0 && (
          <div className="absolute bottom-24 right-14 z-10 hidden items-center gap-1.5 rounded-full border border-white/85 bg-white/92 px-3 py-1.5 shadow-lg backdrop-blur-md md:flex">
            <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
              Nearby
            </span>
            {nearbyCats.map((cat) => {
              const isDiscovered = discoveredCatIds.has(cat.id);
              return (
                <button
                  key={cat.id}
                  type="button"
                  title={isDiscovered ? cat.name : "Tap to spot nearby cat!"}
                  onClick={() => handleInspectCat(cat)}
                  className="flex size-8 items-center justify-center rounded-full border border-border bg-[#faf7f2] transition hover:scale-110 hover:border-primary cursor-pointer"
                >
                  <img
                    src={cat.pixel_avatar_url}
                    alt={isDiscovered ? cat.name : "Nearby cat"}
                    className={cn(
                      "pixelated h-6 w-6 object-contain",
                      !isDiscovered && "cat-silhouette"
                    )}
                  />
                </button>
              );
            })}
          </div>
        )}

        {/* BOTTOM-CENTER POKÉMON GO ACTION DOCK (hidden on mobile while checkpoint bottom sheet is open) */}
        <div
          className={cn(
            "pointer-events-none absolute bottom-[max(1.85rem,calc(env(safe-area-inset-bottom)+1.5rem))] left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-2.5 sm:bottom-5",
            selectedCheckpoint && "hidden sm:flex"
          )}
        >
          {/* Quick Spot Action Popover */}
          {spotMenuOpen && (
            <div className="pointer-events-auto flex max-w-[calc(100vw-1.5rem)] flex-wrap items-center justify-center gap-2 rounded-2xl border border-white/85 bg-[#182320]/95 p-2 text-white shadow-2xl backdrop-blur-md">
              <button
                type="button"
                onClick={() => handleOpenAddCat(null)}
                className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#10b981] to-[#0f766e] px-3 py-2 text-xs font-extrabold text-white transition hover:brightness-110 cursor-pointer"
              >
                <Camera className="size-3.5" />
                Upload Cat
              </button>
              <button
                type="button"
                onClick={() => handleOpenNewAnnouncement("missing", null, null)}
                className="flex items-center gap-1.5 rounded-xl bg-[#ea580c] px-3 py-2 text-xs font-extrabold text-white transition hover:brightness-110 cursor-pointer"
              >
                <Megaphone className="size-3.5" />
                Alert / Notice
              </button>
              <button
                type="button"
                onClick={() => openExplorerTab("spots")}
                className="flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-xs font-extrabold text-white transition hover:bg-white/25 cursor-pointer"
              >
                <MapPin className="size-3.5" />
                Spots
              </button>
            </div>
          )}

          {/* 3-Button Game Dock */}
          <div className="pointer-events-auto flex items-end gap-4">
            {/* Left Orb: Meowdex */}
            <button
              type="button"
              onClick={() => openExplorerTab("cats")}
              className={cn(
                "relative flex h-13 w-13 flex-col items-center justify-center rounded-full border-2 shadow-xl backdrop-blur-md transition hover:scale-105 cursor-pointer",
                explorerOpen && activeTab === "cats"
                  ? "border-[#14b8a6] bg-[#0f766e] text-white"
                  : "border-white/90 bg-white/94 text-[#182320]"
              )}
            >
              <BookOpen className="size-4.5" />
              <span className="mt-0.5 text-[8.5px] font-black tracking-tight">
                Meowdex
              </span>
              <span className="absolute -right-1.5 -top-1 rounded-full bg-[#0f766e] px-1.5 py-0.5 text-[9px] font-black text-white shadow-sm">
                {discoveredCount}/{cats.length}
              </span>
            </button>

            {/* Center Primary Paw FAB */}
            <button
              type="button"
              onClick={() => setSpotMenuOpen((v) => !v)}
              aria-label="Spot or upload cat"
              className="flex h-16 w-16 flex-col items-center justify-center rounded-full border-[3px] border-white bg-gradient-to-b from-[#2dd4bf] to-[#0f766e] text-white shadow-[0_12px_28px_rgba(15,118,110,0.48)] transition hover:scale-105 active:scale-95 cursor-pointer"
            >
              {spotMenuOpen ? (
                <X className="size-6" />
              ) : (
                <>
                  <PawPrint className="size-6 fill-white/20" />
                  <span className="font-[family-name:var(--font-pixel)] text-[8px] font-bold tracking-wider">
                    SPOT
                  </span>
                </>
              )}
            </button>

            {/* Right Orb: Campus Radar / Notices */}
            <button
              type="button"
              onClick={() => openExplorerTab("notices")}
              className={cn(
                "relative flex h-13 w-13 flex-col items-center justify-center rounded-full border-2 shadow-xl backdrop-blur-md transition hover:scale-105 cursor-pointer",
                explorerOpen && activeTab === "notices"
                  ? "border-[#14b8a6] bg-[#0f766e] text-white"
                  : "border-white/90 bg-white/94 text-[#182320]"
              )}
            >
              <Radio className="size-4.5" />
              <span className="mt-0.5 text-[8.5px] font-black tracking-tight">
                Radar
              </span>
              {activeAnnouncementCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#ef4444] px-1 text-[9px] font-black text-white shadow-sm">
                  {activeAnnouncementCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Selected Checkpoint Detail Drawer */}
        <CheckpointDrawer
          checkpoint={selectedCheckpoint}
          cats={selectedCheckpointCats}
          announcements={selectedCheckpointAnnouncements}
          isAdmin={isAdmin}
          onClose={() => setSelectedCheckpointId(null)}
          onSelectCat={(cat) => handleInspectCat(cat)}
          onAddCatHere={(cpId) => handleOpenAddCat(cpId)}
          onAddAnnouncementHere={(cpId) =>
            handleOpenNewAnnouncement("care_alert", null, cpId)
          }
          onLogFeeding={handleLogFeeding}
          onStartMoveCheckpoint={handleStartMoveCheckpoint}
          onDeleteCheckpoint={handleDeleteCheckpoint}
        />

        {/* Toast Notification */}
        {toastMessage && (
          <div className="pointer-events-none absolute bottom-[calc(6.25rem+env(safe-area-inset-bottom))] left-1/2 z-30 max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-full border border-emerald-400/40 bg-[#182320]/95 px-4 py-2 text-center text-xs font-extrabold text-[#f6fffd] shadow-2xl backdrop-blur-md sm:bottom-24">
            {toastMessage}
          </div>
        )}
      </main>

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
        checkpoints={checkpoints}
        isAdmin={isAdmin}
        open={Boolean(selectedCat)}
        onOpenChange={(open) => {
          if (!open) setSelectedCat(null);
        }}
        onLogSighting={handleLogSighting}
        onJumpToCheckpoint={handleJumpToCheckpoint}
        onQuickAnnouncement={(type, cat) =>
          handleOpenNewAnnouncement(type, cat.id, cat.checkpoint_id)
        }
        onUpdateCat={handleUpdateCat}
        onDeleteCat={handleDeleteCat}
        onCatOriginalUrlCleared={handleCatOriginalUrlCleared}
        onFeedback={showToast}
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
