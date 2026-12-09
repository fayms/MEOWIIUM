import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase", () => ({
  isSupabaseConfigured: () => false,
  getSupabaseClient: () => null,
}));

import {
  createAnnouncementRecord,
  createCatRecord,
  createCheckpointRecord,
  deleteCatPhotoRecord,
  deleteCatRecord,
  deleteCheckpointRecord,
  fetchAllData,
  fetchCatPhotos,
  fetchOrCreateUserProfile,
  logCheckpointFeeding,
  resetLocalDemoData,
  toggleAnnouncementStatus,
  updateCatRecord,
  updateCheckpointCoordinates,
  updateUserAvatarGender,
  uploadCatPhotoRecord,
} from "@/lib/repository";
import { SEED_CATS, SEED_CHECKPOINTS } from "@/lib/seed-data";

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  };
}

describe("repository local demo fallback", () => {
  beforeEach(() => {
    const localStorage = createMemoryStorage();
    vi.stubGlobal("window", { localStorage });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("loads seeded data in demo mode and resets cleanly", async () => {
    const data = await fetchAllData();
    expect(data.mode).toBe("demo");
    expect(data.checkpoints.length).toBe(SEED_CHECKPOINTS.length);
    expect(data.cats.length).toBe(SEED_CATS.length);
    expect(data.announcements.length).toBeGreaterThan(0);

    await createCheckpointRecord({
      name: "Temp Spot",
      zone: "Central Campus",
      category: "feeding_spot",
      description: "Test feeder",
      lat: 3.251,
      lng: 101.735,
      feeding_schedule: "8:00 AM",
      food_status: "stocked",
    });
    const afterAdd = await fetchAllData();
    expect(afterAdd.checkpoints.length).toBe(SEED_CHECKPOINTS.length + 1);

    resetLocalDemoData();
    const afterReset = await fetchAllData();
    expect(afterReset.checkpoints.length).toBe(SEED_CHECKPOINTS.length);
  });

  it("validates and updates checkpoint coordinates & feeding logs", async () => {
    const targetCp = SEED_CHECKPOINTS[0];

    await expect(
      updateCheckpointCoordinates(targetCp.id, 95, 101.73)
    ).rejects.toThrow("Invalid checkpoint coordinates.");
    await expect(
      updateCheckpointCoordinates(targetCp.id, 3.25, 190)
    ).rejects.toThrow("Invalid checkpoint coordinates.");

    const moved = await updateCheckpointCoordinates(
      targetCp.id,
      3.25123456,
      101.73456789
    );
    expect(moved.lat).toBe(3.251235);
    expect(moved.lng).toBe(101.734568);

    const feeding = await logCheckpointFeeding(targetCp.id, "  Ahmad  ", "low");
    expect(feeding.last_fed_by).toBe("Ahmad");
    expect(feeding.food_status).toBe("low");

    await deleteCheckpointRecord(targetCp.id);
    const afterDelete = await fetchAllData();
    expect(afterDelete.checkpoints.some((c) => c.id === targetCp.id)).toBe(false);
  });

  it("supports full cat CRUD, gallery photos, and announcement links", async () => {
    const cpId = SEED_CHECKPOINTS[0].id;
    const createdCat = await createCatRecord({
      checkpoint_id: cpId,
      name: "Comot Jr",
      coat_color: "Ginger Tabby",
      gender: "male",
      age_group: "young",
      neutered_status: "ear_tipped",
      friendliness: 5,
      personality_tags: ["Cuddly"],
      favorite_food: "Tuna",
      health_notes: "Healthy",
      original_image_data_url: "data:image/png;base64,ZmFrZQ==",
      pixel_avatar_data_url: "/sprites/oyen_grad.svg",
      pixel_style: "Oyen Convocation",
      status: "campus_resident",
      spotter_name: "Aisyah",
    });

    const initialPhotos = await fetchCatPhotos(createdCat.id);
    expect(initialPhotos).toHaveLength(1);
    expect(initialPhotos[0].caption).toBe("Initial sighting photo");

    const addedPhoto = await uploadCatPhotoRecord({
      cat_id: createdCat.id,
      image_data_url: "data:image/jpeg;base64,dGVzdA==",
      caption: "Napping by KICT",
      uploaded_by: "Hafiz",
    });
    const twoPhotos = await fetchCatPhotos(createdCat.id);
    expect(twoPhotos).toHaveLength(2);

    const deletePhotoResult = await deleteCatPhotoRecord(addedPhoto, createdCat);
    expect(deletePhotoResult.clearedOriginalUrl).toBe(false);
    expect(await fetchCatPhotos(createdCat.id)).toHaveLength(1);

    await expect(
      updateCatRecord(createdCat.id, {
        name: "   ",
        pixel_avatar_url: "/sprites/oyen.svg",
        pixel_style: "Oyen Classic",
      })
    ).rejects.toThrow("Cat name must be between 1 and 80 characters.");

    const updated = await updateCatRecord(createdCat.id, {
      name: "  Profesor Comot  ",
      pixel_avatar_url: "/sprites/kict_void.svg",
      pixel_style: "KICT Void",
    });
    expect(updated.name).toBe("Profesor Comot");
    expect(updated.pixel_avatar_url).toBe("/sprites/kict_void.svg");

    const ann = await createAnnouncementRecord({
      type: "missing",
      title: "Missing Profesor Comot",
      description: "Last seen near KICT",
      cat_id: createdCat.id,
      checkpoint_id: cpId,
      image_data_url: null,
      pixel_avatar_data_url: updated.pixel_avatar_url,
      contact_info: "@aisyah",
      author_name: "Aisyah",
    });
    expect(ann.status).toBe("active");

    await toggleAnnouncementStatus(ann.id, "resolved");
    const afterToggle = await fetchAllData();
    expect(
      afterToggle.announcements.find((a) => a.id === ann.id)?.status
    ).toBe("resolved");

    await deleteCatRecord(updated);
    expect(await fetchCatPhotos(createdCat.id)).toHaveLength(0);
    const afterDelete = await fetchAllData();
    expect(afterDelete.cats.some((c) => c.id === createdCat.id)).toBe(false);
    expect(afterDelete.announcements.find((a) => a.id === ann.id)?.cat_id).toBeNull();
  });

  it("persists explorer profile & 3D avatar gender locally", async () => {
    const profile = await fetchOrCreateUserProfile({
      id: "demo-explorer",
      displayName: "Zainab Explorer",
      authProvider: "demo",
    });
    expect(profile.avatar_gender).toBe("male");

    const updated = await updateUserAvatarGender("demo-explorer", "female");
    expect(updated.avatar_gender).toBe("female");

    const reloaded = await fetchOrCreateUserProfile({
      id: "demo-explorer",
      displayName: "Zainab Explorer",
      authProvider: "demo",
    });
    expect(reloaded.avatar_gender).toBe("female");
  });
});
