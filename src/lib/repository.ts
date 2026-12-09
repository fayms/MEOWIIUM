import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import {
  SEED_ANNOUNCEMENTS,
  SEED_CATS,
  SEED_CAT_PHOTOS,
  SEED_CHECKPOINTS,
} from "@/lib/seed-data";
import { dataUrlToBlob, generateId } from "@/lib/utils";
import type {
  Announcement,
  AvatarGender,
  Cat,
  CatPhoto,
  CatStatus,
  Checkpoint,
  FoodStatus,
  NewAnnouncementInput,
  NewCatInput,
  NewCatPhotoInput,
  NewCheckpointInput,
  UpdateCatInput,
  UserProfile,
} from "@/types/database";

const STORAGE_KEY = "iium_cat_map_store_v1";
const EXPLORER_PROFILE_KEY = "meow_iium_explorer_profile_v1";

interface LocalStoreState {
  checkpoints: Checkpoint[];
  cats: Cat[];
  catPhotos: CatPhoto[];
  announcements: Announcement[];
}

function loadLocalStore(): LocalStoreState {
  if (typeof window === "undefined") {
    return {
      checkpoints: SEED_CHECKPOINTS,
      cats: SEED_CATS,
      catPhotos: SEED_CAT_PHOTOS,
      announcements: SEED_ANNOUNCEMENTS,
    };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial: LocalStoreState = {
        checkpoints: SEED_CHECKPOINTS,
        cats: SEED_CATS,
        catPhotos: SEED_CAT_PHOTOS,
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
      catPhotos: parsed.catPhotos ?? SEED_CAT_PHOTOS,
      announcements: parsed.announcements ?? SEED_ANNOUNCEMENTS,
    };
  } catch {
    return {
      checkpoints: SEED_CHECKPOINTS,
      cats: SEED_CATS,
      catPhotos: SEED_CAT_PHOTOS,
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

function getFileExtensionForMime(mime: string): string {
  if (mime.includes("png")) return "png";
  if (mime.includes("webp")) return "webp";
  return "jpg";
}

function extractStoragePathFromPublicUrl(
  url: string,
  bucket = "cat-photos"
): string | null {
  if (!url || !url.startsWith("http")) return null;
  const marker = `/storage/v1/object/public/${bucket}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  const path = url.slice(idx + marker.length).split("?")[0];
  return decodeURIComponent(path) || null;
}

async function removeStorageFiles(
  urls: Array<string | null | undefined>,
  bucket = "cat-photos"
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase || !isSupabaseConfigured()) return;

  const paths = Array.from(
    new Set(
      urls
        .map((url) =>
          url ? extractStoragePathFromPublicUrl(url, bucket) : null
        )
        .filter((p): p is string => Boolean(p))
    )
  );
  if (paths.length === 0) return;

  try {
    const { error } = await supabase.storage.from(bucket).remove(paths);
    if (error) {
      console.warn(`Supabase storage cleanup warning (${bucket}):`, error.message);
    }
  } catch (err) {
    console.warn(`Supabase storage cleanup failed (${bucket}):`, err);
  }
}

async function uploadDataUrlToCatPhotosBucket(
  dataUrl: string,
  filePrefix: string
): Promise<string> {
  const supabase = getSupabaseClient();
  if (!supabase) return dataUrl;

  try {
    const blob = dataUrlToBlob(dataUrl);
    const ext = getFileExtensionForMime(blob.type);
    const filePath = `${filePrefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const { error } = await supabase.storage
      .from("cat-photos")
      .upload(filePath, blob, {
        contentType: blob.type,
        upsert: false,
      });
    if (error) {
      console.warn("Supabase storage upload fallback (cat-photos):", error.message);
      return dataUrl;
    }
    const { data } = supabase.storage.from("cat-photos").getPublicUrl(filePath);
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
    return {
      checkpoints: store.checkpoints,
      cats: store.cats,
      announcements: store.announcements,
      mode: "demo",
    };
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
      return {
        checkpoints: store.checkpoints,
        cats: store.cats,
        announcements: store.announcements,
        mode: "demo",
      };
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
    return {
      checkpoints: store.checkpoints,
      cats: store.cats,
      announcements: store.announcements,
      mode: "demo",
    };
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

export async function updateCheckpointCoordinates(
  checkpointId: string,
  lat: number,
  lng: number
): Promise<Checkpoint> {
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    throw new Error("Invalid checkpoint coordinates.");
  }

  const roundedLat = Number(lat.toFixed(6));
  const roundedLng = Number(lng.toFixed(6));
  const supabase = getSupabaseClient();

  if (supabase && isSupabaseConfigured()) {
    const { data, error } = await supabase
      .from("checkpoints")
      .update({ lat: roundedLat, lng: roundedLng })
      .eq("id", checkpointId)
      .select()
      .single();

    if (error || !data) {
      throw new Error(
        error?.message || "Admin privileges are required to move checkpoints."
      );
    }
    return data as Checkpoint;
  }

  const store = loadLocalStore();
  let updated: Checkpoint | null = null;
  store.checkpoints = store.checkpoints.map((cp) => {
    if (cp.id === checkpointId) {
      updated = { ...cp, lat: roundedLat, lng: roundedLng };
      return updated;
    }
    return cp;
  });
  if (!updated) {
    throw new Error("Checkpoint not found.");
  }
  saveLocalStore(store);
  return updated;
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
  const removedCatIds = new Set(
    store.cats.filter((cat) => cat.checkpoint_id === checkpointId).map((c) => c.id)
  );
  store.checkpoints = store.checkpoints.filter((cp) => cp.id !== checkpointId);
  store.cats = store.cats.filter((cat) => cat.checkpoint_id !== checkpointId);
  store.catPhotos = store.catPhotos.filter((p) => !removedCatIds.has(p.cat_id));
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
    const photoUrl = input.original_image_data_url
      ? await uploadDataUrlToCatPhotosBucket(
          input.original_image_data_url,
          "photo"
        )
      : null;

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
        pixel_avatar_url: input.pixel_avatar_data_url,
        pixel_style: input.pixel_style,
        status: input.status,
        spotter_name: input.spotter_name || "IIUM Student",
        last_seen_at: nowIso,
      })
      .select()
      .single();

    if (error || !data) {
      throw new Error(error?.message || "Could not register cat.");
    }

    const createdCat = data as Cat;
    if (photoUrl) {
      try {
        await supabase.from("cat_photos").insert({
          cat_id: createdCat.id,
          image_url: photoUrl,
          caption: "Initial sighting photo",
          uploaded_by: input.spotter_name || "IIUM Student",
        });
      } catch {
        // Non-fatal if cat_photos migration hasn't been applied yet
      }
    }

    return createdCat;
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
  if (input.original_image_data_url) {
    store.catPhotos = [
      {
        id: generateId("photo"),
        cat_id: created.id,
        image_url: input.original_image_data_url,
        caption: "Initial sighting photo",
        uploaded_by: input.spotter_name || "IIUM Student",
        created_at: nowIso,
      },
      ...store.catPhotos,
    ];
  }
  saveLocalStore(store);
  return created;
}

export async function updateCatSightingOrStatus(
  catId: string,
  updates: { status?: CatStatus; last_seen_at?: string }
): Promise<void> {
  const supabase = getSupabaseClient();
  if (supabase && isSupabaseConfigured()) {
    try {
      // Admin RLS may restrict public updates on public.cats; treat as best-effort
      await supabase.from("cats").update(updates).eq("id", catId);
    } catch {
      // Non-fatal for public check-in / Meowdex local tracking
    }
    return;
  }

  const store = loadLocalStore();
  store.cats = store.cats.map((c) =>
    c.id === catId ? { ...c, ...updates } : c
  );
  saveLocalStore(store);
}

export async function updateCatRecord(
  catId: string,
  updates: UpdateCatInput
): Promise<Cat> {
  const cleanName = updates.name.trim();
  if (!cleanName || cleanName.length > 80) {
    throw new Error("Cat name must be between 1 and 80 characters.");
  }

  const payload: UpdateCatInput = {
    ...updates,
    name: cleanName,
  };

  const supabase = getSupabaseClient();
  if (supabase && isSupabaseConfigured()) {
    const { data, error } = await supabase
      .from("cats")
      .update(payload)
      .eq("id", catId)
      .select()
      .single();

    if (error || !data) {
      throw new Error(
        error?.message || "Admin privileges are required to edit cats."
      );
    }
    return data as Cat;
  }

  const store = loadLocalStore();
  let updated: Cat | null = null;
  store.cats = store.cats.map((c) => {
    if (c.id === catId) {
      updated = { ...c, ...payload };
      return updated;
    }
    return c;
  });
  if (!updated) {
    throw new Error("Cat not found.");
  }
  saveLocalStore(store);
  return updated;
}

export async function deleteCatRecord(cat: Cat): Promise<void> {
  const supabase = getSupabaseClient();

  if (supabase && isSupabaseConfigured()) {
    let photoUrls: string[] = [];
    if (cat.original_image_url) {
      photoUrls.push(cat.original_image_url);
    }

    try {
      const { data: galleryRows } = await supabase
        .from("cat_photos")
        .select("image_url")
        .eq("cat_id", cat.id);

      if (Array.isArray(galleryRows)) {
        photoUrls = [
          ...photoUrls,
          ...galleryRows.map((row) => String(row.image_url)),
        ];
      }
    } catch {
      // Ignore if cat_photos table hasn't been created yet
    }

    const { data, error } = await supabase
      .from("cats")
      .delete()
      .eq("id", cat.id)
      .select("id");

    if (error) {
      throw new Error(error.message);
    }
    if (!data || data.length === 0) {
      throw new Error("Admin privileges are required to delete cats.");
    }

    await removeStorageFiles(photoUrls, "cat-photos");
    return;
  }

  const store = loadLocalStore();
  store.cats = store.cats.filter((c) => c.id !== cat.id);
  store.catPhotos = store.catPhotos.filter((p) => p.cat_id !== cat.id);
  store.announcements = store.announcements.map((a) =>
    a.cat_id === cat.id ? { ...a, cat_id: null } : a
  );
  saveLocalStore(store);
}

export async function fetchCatPhotos(catId: string): Promise<CatPhoto[]> {
  const supabase = getSupabaseClient();

  if (supabase && isSupabaseConfigured()) {
    try {
      const { data, error } = await supabase
        .from("cat_photos")
        .select("*")
        .eq("cat_id", catId)
        .order("created_at", { ascending: false });

      if (error) {
        console.warn("Could not load cat_photos:", error.message);
        return [];
      }
      return (data as CatPhoto[]) ?? [];
    } catch {
      return [];
    }
  }

  const store = loadLocalStore();
  return store.catPhotos
    .filter((p) => p.cat_id === catId)
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
}

export async function uploadCatPhotoRecord(
  input: NewCatPhotoInput
): Promise<CatPhoto> {
  const nowIso = new Date().toISOString();
  const cleanUploader = input.uploaded_by.trim().slice(0, 80) || "IIUM Student";
  const cleanCaption = input.caption.trim().slice(0, 300);
  const supabase = getSupabaseClient();

  if (supabase && isSupabaseConfigured()) {
    const publicUrl = await uploadDataUrlToCatPhotosBucket(
      input.image_data_url,
      `gallery-${input.cat_id.slice(0, 8)}`
    );

    if (publicUrl === input.image_data_url) {
      throw new Error("Could not upload photo to cat-photos storage.");
    }

    const { data, error } = await supabase
      .from("cat_photos")
      .insert({
        cat_id: input.cat_id,
        image_url: publicUrl,
        caption: cleanCaption,
        uploaded_by: cleanUploader,
      })
      .select()
      .single();

    if (error || !data) {
      await removeStorageFiles([publicUrl], "cat-photos");
      throw new Error(error?.message || "Could not save gallery photo.");
    }

    return data as CatPhoto;
  }

  const created: CatPhoto = {
    id: generateId("photo"),
    cat_id: input.cat_id,
    image_url: input.image_data_url,
    caption: cleanCaption,
    uploaded_by: cleanUploader,
    created_at: nowIso,
  };
  const store = loadLocalStore();
  store.catPhotos = [created, ...store.catPhotos];
  saveLocalStore(store);
  return created;
}

export async function deleteCatPhotoRecord(
  photo: CatPhoto,
  cat: Cat
): Promise<{ clearedOriginalUrl: boolean }> {
  const supabase = getSupabaseClient();
  const matchesOriginal = cat.original_image_url === photo.image_url;

  if (supabase && isSupabaseConfigured()) {
    if (photo.id === "legacy-original") {
      const { data, error } = await supabase
        .from("cats")
        .update({ original_image_url: null })
        .eq("id", cat.id)
        .select("id");

      if (error || !data || data.length === 0) {
        throw new Error(
          error?.message || "Admin privileges are required to delete photos."
        );
      }
      await removeStorageFiles([photo.image_url], "cat-photos");
      return { clearedOriginalUrl: true };
    }

    const { data, error } = await supabase
      .from("cat_photos")
      .delete()
      .eq("id", photo.id)
      .select("id");

    if (error) {
      throw new Error(error.message);
    }
    if (!data || data.length === 0) {
      throw new Error("Admin privileges are required to delete gallery photos.");
    }

    if (matchesOriginal) {
      await supabase
        .from("cats")
        .update({ original_image_url: null })
        .eq("id", cat.id);
    }

    await removeStorageFiles([photo.image_url], "cat-photos");
    return { clearedOriginalUrl: matchesOriginal };
  }

  const store = loadLocalStore();
  if (photo.id !== "legacy-original") {
    store.catPhotos = store.catPhotos.filter((p) => p.id !== photo.id);
  }
  if (matchesOriginal) {
    store.cats = store.cats.map((c) =>
      c.id === cat.id ? { ...c, original_image_url: null } : c
    );
  }
  saveLocalStore(store);
  return { clearedOriginalUrl: matchesOriginal };
}

export async function createAnnouncementRecord(
  input: NewAnnouncementInput
): Promise<Announcement> {
  const nowIso = new Date().toISOString();
  const supabase = getSupabaseClient();

  if (supabase && isSupabaseConfigured()) {
    const imgUrl = input.image_data_url
      ? await uploadDataUrlToCatPhotosBucket(input.image_data_url, "ann-photo")
      : null;

    const { data, error } = await supabase
      .from("announcements")
      .insert({
        type: input.type,
        title: input.title,
        description: input.description,
        cat_id: input.cat_id,
        checkpoint_id: input.checkpoint_id,
        image_url: imgUrl,
        pixel_avatar_url: input.pixel_avatar_data_url,
        contact_info: input.contact_info,
        author_name: input.author_name || "IIUM Student",
        status: "active",
      })
      .select()
      .single();

    if (!error && data) {
      // Best-effort status sync (admin RLS applies on public.cats)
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

function loadLocalExplorerProfile(
  id: string,
  displayName: string,
  authProvider: string
): UserProfile {
  const fallback: UserProfile = {
    id,
    display_name: displayName || "IIUM Explorer",
    auth_provider: authProvider || "demo",
    avatar_gender: "male",
    is_beta_tester: true,
    updated_at: new Date().toISOString(),
  };
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(EXPLORER_PROFILE_KEY);
    if (!raw) {
      window.localStorage.setItem(EXPLORER_PROFILE_KEY, JSON.stringify(fallback));
      return fallback;
    }
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    return {
      ...fallback,
      ...parsed,
      id,
      display_name: displayName || parsed.display_name || "IIUM Explorer",
      auth_provider: authProvider || parsed.auth_provider || "demo",
      avatar_gender:
        parsed.avatar_gender === "female" ? "female" : "male",
    };
  } catch {
    return fallback;
  }
}

function saveLocalExplorerProfile(profile: UserProfile): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(EXPLORER_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchOrCreateUserProfile(params: {
  id: string;
  displayName: string;
  authProvider: string;
}): Promise<UserProfile> {
  const local = loadLocalExplorerProfile(
    params.id,
    params.displayName,
    params.authProvider
  );
  const supabase = getSupabaseClient();
  if (!supabase || !isSupabaseConfigured() || params.id === "demo-explorer") {
    saveLocalExplorerProfile(local);
    return local;
  }

  try {
    const { data: existing, error: selectErr } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", params.id)
      .maybeSingle();

    if (!selectErr && existing) {
      const profile = existing as UserProfile;
      saveLocalExplorerProfile(profile);
      return profile;
    }

    const { data: inserted, error: insertErr } = await supabase
      .from("user_profiles")
      .upsert(
        {
          id: params.id,
          display_name: params.displayName || "IIUM Explorer",
          auth_provider: params.authProvider || "google",
          avatar_gender: local.avatar_gender,
          is_beta_tester: true,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      )
      .select()
      .single();

    if (!insertErr && inserted) {
      const profile = inserted as UserProfile;
      saveLocalExplorerProfile(profile);
      return profile;
    }
  } catch {
    // Fallback to local profile if user_profiles table has not been migrated yet
  }

  saveLocalExplorerProfile(local);
  return local;
}

export async function updateUserAvatarGender(
  userId: string,
  avatarGender: AvatarGender
): Promise<UserProfile> {
  const nowIso = new Date().toISOString();
  const existingLocal = loadLocalExplorerProfile(
    userId,
    "IIUM Explorer",
    userId === "demo-explorer" ? "demo" : "google"
  );
  const updatedLocal: UserProfile = {
    ...existingLocal,
    avatar_gender: avatarGender,
    updated_at: nowIso,
  };
  saveLocalExplorerProfile(updatedLocal);

  const supabase = getSupabaseClient();
  if (!supabase || !isSupabaseConfigured() || userId === "demo-explorer") {
    return updatedLocal;
  }

  try {
    const { data, error } = await supabase
      .from("user_profiles")
      .upsert(
        {
          id: userId,
          display_name: existingLocal.display_name,
          auth_provider: existingLocal.auth_provider,
          avatar_gender: avatarGender,
          is_beta_tester: true,
          updated_at: nowIso,
        },
        { onConflict: "id" }
      )
      .select()
      .single();

    if (!error && data) {
      const profile = data as UserProfile;
      saveLocalExplorerProfile(profile);
      return profile;
    }
  } catch {
    // Keep local preference if Supabase table is unavailable
  }

  return updatedLocal;
}
