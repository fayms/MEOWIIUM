import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import {
  SEED_ANNOUNCEMENTS,
  SEED_CATS,
  SEED_CHECKPOINTS,
} from "@/lib/seed-data";
import { dataUrlToBlob, generateId } from "@/lib/utils";
import type {
  Announcement,
  Cat,
  CatStatus,
  Checkpoint,
  FoodStatus,
  NewAnnouncementInput,
  NewCatInput,
  NewCheckpointInput,
} from "@/types/database";

const STORAGE_KEY = "iium_cat_map_store_v1";

interface LocalStoreState {
  checkpoints: Checkpoint[];
  cats: Cat[];
  announcements: Announcement[];
}

function loadLocalStore(): LocalStoreState {
  if (typeof window === "undefined") {
    return {
      checkpoints: SEED_CHECKPOINTS,
      cats: SEED_CATS,
      announcements: SEED_ANNOUNCEMENTS,
    };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial: LocalStoreState = {
        checkpoints: SEED_CHECKPOINTS,
        cats: SEED_CATS,
        announcements: SEED_ANNOUNCEMENTS,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<LocalStoreState>;
    return {
      checkpoints:
        parsed.checkpoints && parsed.checkpoints.length > 0
          ? parsed.checkpoints
          : SEED_CHECKPOINTS,
      cats: parsed.cats ?? SEED_CATS,
      announcements: parsed.announcements ?? SEED_ANNOUNCEMENTS,
    };
  } catch {
    return {
      checkpoints: SEED_CHECKPOINTS,
      cats: SEED_CATS,
      announcements: SEED_ANNOUNCEMENTS,
    };
  }
}

function saveLocalStore(state: LocalStoreState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota overflow if user uploaded huge photos in demo mode
  }
}

async function uploadDataUrlToBucket(
  bucket: "cat-photos" | "cat-avatars",
  dataUrl: string,
  filePrefix: string
): Promise<string> {
  const supabase = getSupabaseClient();
  if (!supabase) return dataUrl;

  try {
    const blob = dataUrlToBlob(dataUrl);
    const ext = blob.type.includes("jpeg") ? "jpg" : "png";
    const filePath = `${filePrefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const { error } = await supabase.storage.from(bucket).upload(filePath, blob, {
      contentType: blob.type,
      upsert: false,
    });
    if (error) {
      console.warn(`Supabase storage upload fallback (${bucket}):`, error.message);
      return dataUrl;
    }
    const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
    return data.publicUrl;
  } catch {
    return dataUrl;
  }
}

export async function fetchAllData(): Promise<{
  checkpoints: Checkpoint[];
  cats: Cat[];
  announcements: Announcement[];
  mode: "supabase" | "demo";
}> {
  const supabase = getSupabaseClient();
  if (!supabase || !isSupabaseConfigured()) {
    const store = loadLocalStore();
    return { ...store, mode: "demo" };
  }

  try {
    const [cpRes, catRes, annRes] = await Promise.all([
      supabase.from("checkpoints").select("*").order("name", { ascending: true }),
      supabase
        .from("cats")
        .select("*")
        .order("last_seen_at", { ascending: false }),
      supabase
        .from("announcements")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);

    if (cpRes.error || catRes.error || annRes.error) {
      console.warn(
        "Supabase query failed, falling back to local demo data:",
        cpRes.error || catRes.error || annRes.error
      );
      const store = loadLocalStore();
      return { ...store, mode: "demo" };
    }

    return {
      checkpoints: (cpRes.data as Checkpoint[]) ?? [],
      cats: (catRes.data as Cat[]) ?? [],
      announcements: (annRes.data as Announcement[]) ?? [],
      mode: "supabase",
    };
  } catch (err) {
    console.warn("Supabase unreachable, falling back to local demo data:", err);
    const store = loadLocalStore();
    return { ...store, mode: "demo" };
  }
}

export async function createCheckpointRecord(
  input: NewCheckpointInput
): Promise<Checkpoint> {
  const nowIso = new Date().toISOString();
  const supabase = getSupabaseClient();

  if (supabase && isSupabaseConfigured()) {
    const { data, error } = await supabase
      .from("checkpoints")
      .insert({
        name: input.name,
        zone: input.zone,
        category: input.category,
        description: input.description,
        lat: input.lat,
        lng: input.lng,
        feeding_schedule: input.feeding_schedule,
        food_status: input.food_status,
        last_fed_at: nowIso,
        last_fed_by: "IIUM Admin",
      })
      .select()
      .single();

    if (error || !data) {
      throw new Error(
        error?.message || "Admin privileges are required to add checkpoints."
      );
    }
    return data as Checkpoint;
  }

  const created: Checkpoint = {
    id: generateId("cp"),
    name: input.name,
    zone: input.zone,
    category: input.category,
    description: input.description,
    lat: input.lat,
    lng: input.lng,
    feeding_schedule: input.feeding_schedule,
    food_status: input.food_status,
    last_fed_at: nowIso,
    last_fed_by: "IIUM Admin",
    created_at: nowIso,
  };
  const store = loadLocalStore();
  store.checkpoints = [created, ...store.checkpoints];
  saveLocalStore(store);
  return created;
}

export async function deleteCheckpointRecord(
  checkpointId: string
): Promise<void> {
  const supabase = getSupabaseClient();

  if (supabase && isSupabaseConfigured()) {
    const { data, error } = await supabase
      .from("checkpoints")
      .delete()
      .eq("id", checkpointId)
      .select("id");

    if (error) {
      throw new Error(error.message);
    }
    if (!data || data.length === 0) {
      throw new Error("Admin privileges are required to delete checkpoints.");
    }
    return;
  }

  const store = loadLocalStore();
  store.checkpoints = store.checkpoints.filter((cp) => cp.id !== checkpointId);
  store.cats = store.cats.filter((cat) => cat.checkpoint_id !== checkpointId);
  store.announcements = store.announcements.map((ann) =>
    ann.checkpoint_id === checkpointId ? { ...ann, checkpoint_id: null } : ann
  );
  saveLocalStore(store);
}

export async function logCheckpointFeeding(
  checkpointId: string,
  fedBy: string,
  foodStatus: FoodStatus = "stocked",
  foodType = "Dry kibble & fresh water"
): Promise<{ last_fed_at: string; last_fed_by: string; food_status: FoodStatus }> {
  const nowIso = new Date().toISOString();
  const cleanFeeder = fedBy.trim() || "IIUM Volunteer";
  const supabase = getSupabaseClient();

  if (supabase && isSupabaseConfigured()) {
    if (foodStatus === "stocked") {
      // Rely on the AFTER INSERT database trigger (sync_checkpoint_on_feeding_log)
      // to atomically update checkpoints.food_status, last_fed_at, and last_fed_by.
      const { data, error } = await supabase
        .from("feeding_logs")
        .insert({
          checkpoint_id: checkpointId,
          fed_by: cleanFeeder,
          food_type: foodType,
        })
        .select("created_at")
        .single();

      if (error) {
        throw new Error(error.message);
      }

      return {
        last_fed_at: (data?.created_at as string | undefined) ?? nowIso,
        last_fed_by: cleanFeeder,
        food_status: "stocked",
      };
    } else {
      // Flagging bowls as low / needs_refill uses the column-restricted UPDATE grant
      const { error } = await supabase
        .from("checkpoints")
        .update({
          last_fed_at: nowIso,
          last_fed_by: cleanFeeder,
          food_status: foodStatus,
        })
        .eq("id", checkpointId);

      if (error) {
        throw new Error(error.message);
      }
    }
  } else {
    const store = loadLocalStore();
    store.checkpoints = store.checkpoints.map((cp) =>
      cp.id === checkpointId
        ? {
            ...cp,
            last_fed_at: nowIso,
            last_fed_by: cleanFeeder,
            food_status: foodStatus,
          }
        : cp
    );
    saveLocalStore(store);
  }

  return {
    last_fed_at: nowIso,
    last_fed_by: cleanFeeder,
    food_status: foodStatus,
  };
}

export async function createCatRecord(input: NewCatInput): Promise<Cat> {
  const nowIso = new Date().toISOString();
  const supabase = getSupabaseClient();

  if (supabase && isSupabaseConfigured()) {
    const isRasterAvatar =
      input.pixel_avatar_data_url.startsWith("data:image/png") ||
      input.pixel_avatar_data_url.startsWith("data:image/webp");

    const [pixelUrl, photoUrl] = await Promise.all([
      isRasterAvatar
        ? uploadDataUrlToBucket("cat-avatars", input.pixel_avatar_data_url, "avatar")
        : Promise.resolve(input.pixel_avatar_data_url),
      input.original_image_data_url
        ? uploadDataUrlToBucket(
            "cat-photos",
            input.original_image_data_url,
            "photo"
          )
        : Promise.resolve(null),
    ]);

    const { data, error } = await supabase
      .from("cats")
      .insert({
        checkpoint_id: input.checkpoint_id,
        name: input.name,
        coat_color: input.coat_color,
        gender: input.gender,
        age_group: input.age_group,
        neutered_status: input.neutered_status,
        friendliness: input.friendliness,
        personality_tags: input.personality_tags,
        favorite_food: input.favorite_food,
        health_notes: input.health_notes,
        original_image_url: photoUrl,
        pixel_avatar_url: pixelUrl,
        pixel_style: input.pixel_style,
        status: input.status,
        spotter_name: input.spotter_name || "IIUM Student",
        last_seen_at: nowIso,
      })
      .select()
      .single();

    if (!error && data) {
      return data as Cat;
    }
  }

  const created: Cat = {
    id: generateId("cat"),
    checkpoint_id: input.checkpoint_id,
    name: input.name,
    coat_color: input.coat_color,
    gender: input.gender,
    age_group: input.age_group,
    neutered_status: input.neutered_status,
    friendliness: input.friendliness,
    personality_tags: input.personality_tags,
    favorite_food: input.favorite_food,
    health_notes: input.health_notes,
    original_image_url: input.original_image_data_url,
    pixel_avatar_url: input.pixel_avatar_data_url,
    pixel_style: input.pixel_style,
    status: input.status,
    spotter_name: input.spotter_name || "IIUM Student",
    last_seen_at: nowIso,
    created_at: nowIso,
  };

  const store = loadLocalStore();
  store.cats = [created, ...store.cats];
  saveLocalStore(store);
  return created;
}

export async function updateCatSightingOrStatus(
  catId: string,
  updates: { status?: CatStatus; last_seen_at?: string }
): Promise<void> {
  const supabase = getSupabaseClient();
  if (supabase && isSupabaseConfigured()) {
    await supabase.from("cats").update(updates).eq("id", catId);
    return;
  }

  const store = loadLocalStore();
  store.cats = store.cats.map((c) =>
    c.id === catId ? { ...c, ...updates } : c
  );
  saveLocalStore(store);
}

export async function createAnnouncementRecord(
  input: NewAnnouncementInput
): Promise<Announcement> {
  const nowIso = new Date().toISOString();
  const supabase = getSupabaseClient();

  if (supabase && isSupabaseConfigured()) {
    const [imgUrl, avatarUrl] = await Promise.all([
      input.image_data_url
        ? uploadDataUrlToBucket("cat-photos", input.image_data_url, "ann-photo")
        : Promise.resolve(null),
      input.pixel_avatar_data_url && input.pixel_avatar_data_url.startsWith("data:image/png")
        ? uploadDataUrlToBucket(
            "cat-avatars",
            input.pixel_avatar_data_url,
            "ann-avatar"
          )
        : Promise.resolve(input.pixel_avatar_data_url),
    ]);

    const { data, error } = await supabase
      .from("announcements")
      .insert({
        type: input.type,
        title: input.title,
        description: input.description,
        cat_id: input.cat_id,
        checkpoint_id: input.checkpoint_id,
        image_url: imgUrl,
        pixel_avatar_url: avatarUrl,
        contact_info: input.contact_info,
        author_name: input.author_name || "IIUM Student",
        status: "active",
      })
      .select()
      .single();

    if (!error && data) {
      // If marking an existing cat missing or for adoption, sync cat status too
      if (input.cat_id && (input.type === "missing" || input.type === "adoption")) {
        await updateCatSightingOrStatus(input.cat_id, {
          status: input.type === "missing" ? "missing" : "for_adoption",
        });
      }
      return data as Announcement;
    }
  }

  const created: Announcement = {
    id: generateId("ann"),
    type: input.type,
    title: input.title,
    description: input.description,
    cat_id: input.cat_id,
    checkpoint_id: input.checkpoint_id,
    image_url: input.image_data_url,
    pixel_avatar_url: input.pixel_avatar_data_url,
    contact_info: input.contact_info,
    author_name: input.author_name || "IIUM Student",
    status: "active",
    created_at: nowIso,
  };

  const store = loadLocalStore();
  store.announcements = [created, ...store.announcements];
  if (input.cat_id && (input.type === "missing" || input.type === "adoption")) {
    store.cats = store.cats.map((c) =>
      c.id === input.cat_id
        ? {
            ...c,
            status: input.type === "missing" ? "missing" : "for_adoption",
          }
        : c
    );
  }
  saveLocalStore(store);
  return created;
}

export async function toggleAnnouncementStatus(
  announcementId: string,
  nextStatus: "active" | "resolved"
): Promise<void> {
  const supabase = getSupabaseClient();
  if (supabase && isSupabaseConfigured()) {
    await supabase
      .from("announcements")
      .update({ status: nextStatus })
      .eq("id", announcementId);
    return;
  }

  const store = loadLocalStore();
  store.announcements = store.announcements.map((a) =>
    a.id === announcementId ? { ...a, status: nextStatus } : a
  );
  saveLocalStore(store);
}

export function resetLocalDemoData(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STORAGE_KEY);
}
