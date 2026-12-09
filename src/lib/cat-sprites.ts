export type CatSpriteCategory = "iium" | "classic";

export interface CatSpritePreset {
  id: string;
  label: string;
  badge: string;
  src: string;
  category: CatSpriteCategory;
  suggestedCoat: string;
}

export const DEFAULT_CAT_SPRITE_URL = "/sprites/oyen.svg";

export const CAT_SPRITE_PRESETS: readonly CatSpritePreset[] = [
  // New IIUM-themed & special campus presets
  {
    id: "oyen_grad",
    label: "Oyen Convocation",
    badge: "IIUM Grad",
    src: "/sprites/oyen_grad.svg",
    category: "iium",
    suggestedCoat: "Ginger Tabby (Oyen)",
  },
  {
    id: "tabby_lanyard",
    label: "Tabby Lanyard",
    badge: "Matric ID",
    src: "/sprites/tabby_lanyard.svg",
    category: "iium",
    suggestedCoat: "Brown Tabby",
  },
  {
    id: "kict_void",
    label: "KICT Void",
    badge: "Specs",
    src: "/sprites/kict_void.svg",
    category: "iium",
    suggestedCoat: "Black (Void)",
  },
  {
    id: "ear_tipped_tnr",
    label: "TNR Veteran",
    badge: "Ear-Tipped",
    src: "/sprites/ear_tipped_tnr.svg",
    category: "iium",
    suggestedCoat: "Ginger Tabby (Oyen)",
  },
  {
    id: "mackerel_tabby",
    label: "Mackerel Tabby",
    badge: "Kampung",
    src: "/sprites/mackerel_tabby.svg",
    category: "iium",
    suggestedCoat: "Mackerel Tabby",
  },
  {
    id: "cow_cat",
    label: "Cow Cat",
    badge: "Patched",
    src: "/sprites/cow_cat.svg",
    category: "iium",
    suggestedCoat: "Cow Cat (Black & White)",
  },
  {
    id: "dilute_calico",
    label: "Dilute Calico",
    badge: "Pastel",
    src: "/sprites/dilute_calico.svg",
    category: "iium",
    suggestedCoat: "Dilute Calico",
  },
  {
    id: "colorpoint_fluff",
    label: "Colorpoint Fluff",
    badge: "Blue Eyes",
    src: "/sprites/colorpoint_fluff.svg",
    category: "iium",
    suggestedCoat: "Siamese / Ragdoll Point",
  },

  // Classic 10 campus presets
  {
    id: "oyen",
    label: "Oyen Classic",
    badge: "Classic",
    src: "/sprites/oyen.svg",
    category: "classic",
    suggestedCoat: "Ginger Tabby (Oyen)",
  },
  {
    id: "tuxedo",
    label: "Tuxedo",
    badge: "Formal",
    src: "/sprites/tuxedo.svg",
    category: "classic",
    suggestedCoat: "Tuxedo (Black & White)",
  },
  {
    id: "calico",
    label: "Calico",
    badge: "Classic",
    src: "/sprites/calico.svg",
    category: "classic",
    suggestedCoat: "Calico",
  },
  {
    id: "tortie",
    label: "Tortie",
    badge: "Sassy",
    src: "/sprites/tortie.svg",
    category: "classic",
    suggestedCoat: "Tortoiseshell",
  },
  {
    id: "siamese",
    label: "Siamese",
    badge: "Point",
    src: "/sprites/siamese.svg",
    category: "classic",
    suggestedCoat: "Siamese Point",
  },
  {
    id: "void",
    label: "Midnight Void",
    badge: "Classic",
    src: "/sprites/void.svg",
    category: "classic",
    suggestedCoat: "Black (Void)",
  },
  {
    id: "grey_tabby",
    label: "Grey Tabby",
    badge: "Silver",
    src: "/sprites/grey_tabby.svg",
    category: "classic",
    suggestedCoat: "Silver Grey Tabby",
  },
  {
    id: "bicolor_ginger",
    label: "Ginger Bicolor",
    badge: "Classic",
    src: "/sprites/bicolor_ginger.svg",
    category: "classic",
    suggestedCoat: "Ginger & White Bicolor",
  },
  {
    id: "cream_kitten",
    label: "Cream Kitten",
    badge: "Tiny",
    src: "/sprites/cream_kitten.svg",
    category: "classic",
    suggestedCoat: "Cream / Sandy",
  },
  {
    id: "white_fluff",
    label: "White Fluffy",
    badge: "Cloud",
    src: "/sprites/white_fluff.svg",
    category: "classic",
    suggestedCoat: "White Fluffy",
  },
] as const;

export function getCatSpriteById(id: string): CatSpritePreset | undefined {
  return CAT_SPRITE_PRESETS.find((preset) => preset.id === id);
}

export function getCatSpriteBySrc(src: string): CatSpritePreset | undefined {
  return CAT_SPRITE_PRESETS.find((preset) => preset.src === src);
}
