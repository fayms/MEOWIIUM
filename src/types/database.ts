export type CheckpointCategory =
  | "feeding_spot"
  | "shelter"
  | "nap_spot"
  | "care_point";

export type FoodStatus = "stocked" | "low" | "needs_refill";

export type CatGender = "male" | "female" | "unknown";
export type CatAgeGroup = "kitten" | "young" | "adult" | "senior";
export type NeuteredStatus =
  | "ear_tipped"
  | "neutered"
  | "not_neutered"
  | "unknown";
export type CatStatus =
  | "campus_resident"
  | "missing"
  | "for_adoption"
  | "adopted";

export type AnnouncementType =
  | "missing"
  | "new_cat"
  | "adoption"
  | "care_alert";

export type AnnouncementStatus = "active" | "resolved";

export type AvatarGender = "male" | "female";

export interface UserProfile {
  id: string;
  display_name: string;
  auth_provider: string;
  avatar_gender: AvatarGender;
  is_beta_tester: boolean;
  updated_at: string;
}

export interface LiveLocation {
  lat: number;
  lng: number;
  accuracy: number;
  heading: number | null;
  speed: number | null;
  timestamp: number;
}

export interface Checkpoint {
  id: string;
  name: string;
  zone: string;
  category: CheckpointCategory;
  description: string;
  lat: number;
  lng: number;
  feeding_schedule: string;
  food_status: FoodStatus;
  last_fed_at: string;
  last_fed_by: string;
  created_at: string;
}

export interface Cat {
  id: string;
  checkpoint_id: string;
  name: string;
  coat_color: string;
  gender: CatGender;
  age_group: CatAgeGroup;
  neutered_status: NeuteredStatus;
  friendliness: number; // 1 to 5
  personality_tags: string[];
  favorite_food: string;
  health_notes: string;
  original_image_url: string | null;
  pixel_avatar_url: string;
  pixel_style: string;
  status: CatStatus;
  spotter_name: string;
  last_seen_at: string;
  created_at: string;
}

export interface Announcement {
  id: string;
  type: AnnouncementType;
  title: string;
  description: string;
  cat_id: string | null;
  checkpoint_id: string | null;
  image_url: string | null;
  pixel_avatar_url: string | null;
  contact_info: string;
  author_name: string;
  status: AnnouncementStatus;
  created_at: string;
}

export interface CatPhoto {
  id: string;
  cat_id: string;
  image_url: string;
  caption: string;
  uploaded_by: string;
  created_at: string;
}

export interface NewCatPhotoInput {
  cat_id: string;
  image_data_url: string;
  caption: string;
  uploaded_by: string;
}

export interface UpdateCatInput {
  name: string;
  pixel_avatar_url: string;
  pixel_style: string;
  checkpoint_id?: string;
  status?: CatStatus;
  coat_color?: string;
}

export interface FeedingLog {
  id: string;
  checkpoint_id: string;
  fed_by: string;
  food_type: string;
  notes: string;
  created_at: string;
}

export interface NewCatInput {
  checkpoint_id: string;
  name: string;
  coat_color: string;
  gender: CatGender;
  age_group: CatAgeGroup;
  neutered_status: NeuteredStatus;
  friendliness: number;
  personality_tags: string[];
  favorite_food: string;
  health_notes: string;
  original_image_data_url: string | null;
  pixel_avatar_data_url: string;
  pixel_style: string;
  status: CatStatus;
  spotter_name: string;
}

export interface NewAnnouncementInput {
  type: AnnouncementType;
  title: string;
  description: string;
  cat_id: string | null;
  checkpoint_id: string | null;
  image_data_url: string | null;
  pixel_avatar_data_url: string | null;
  contact_info: string;
  author_name: string;
}

export interface NewCheckpointInput {
  name: string;
  zone: string;
  category: CheckpointCategory;
  description: string;
  lat: number;
  lng: number;
  feeding_schedule: string;
  food_status: FoodStatus;
}
