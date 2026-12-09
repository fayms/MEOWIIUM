import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CAT_SPRITE_PRESETS,
  DEFAULT_CAT_SPRITE_URL,
  getCatSpriteById,
  getCatSpriteBySrc,
} from "@/lib/cat-sprites";
import {
  getDefaultGraphicsQuality,
  getTargetPixelRatio,
} from "@/lib/map-quality";

describe("cat-sprites presets", () => {
  it("contains 18 unique presets backed by existing public/sprites SVGs", () => {
    expect(CAT_SPRITE_PRESETS).toHaveLength(18);
    expect(DEFAULT_CAT_SPRITE_URL).toBe("/sprites/oyen.svg");

    const ids = new Set(CAT_SPRITE_PRESETS.map((p) => p.id));
    const srcs = new Set(CAT_SPRITE_PRESETS.map((p) => p.src));
    expect(ids.size).toBe(18);
    expect(srcs.size).toBe(18);

    for (const preset of CAT_SPRITE_PRESETS) {
      expect(["iium", "classic"]).toContain(preset.category);
      const diskPath = path.join(process.cwd(), "public", preset.src);
      expect(fs.existsSync(diskPath)).toBe(true);
    }
  });

  it("looks up presets by id and src", () => {
    expect(getCatSpriteById("oyen_grad")?.label).toBe("Oyen Convocation");
    expect(getCatSpriteBySrc("/sprites/kict_void.svg")?.id).toBe("kict_void");
    expect(getCatSpriteById("non_existent")).toBeUndefined();
  });
});

describe("map-quality helpers", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("caps DPR cleanly per quality preset", () => {
    vi.stubGlobal("window", { devicePixelRatio: 3 });
    expect(getTargetPixelRatio("performance")).toBe(1);
    expect(getTargetPixelRatio("balanced")).toBe(1.5);
    expect(getTargetPixelRatio("ultra")).toBe(2);
  });

  it("defaults to performance on narrow or reduced-motion viewports and balanced on desktop", () => {
    vi.stubGlobal("window", {
      innerWidth: 390,
      matchMedia: () => ({ matches: false }),
    });
    expect(getDefaultGraphicsQuality()).toBe("performance");

    vi.stubGlobal("window", {
      innerWidth: 1280,
      matchMedia: () => ({ matches: true }),
    });
    expect(getDefaultGraphicsQuality()).toBe("performance");

    vi.stubGlobal("window", {
      innerWidth: 1280,
      matchMedia: () => ({ matches: false }),
    });
    expect(getDefaultGraphicsQuality()).toBe("balanced");
  });
});
