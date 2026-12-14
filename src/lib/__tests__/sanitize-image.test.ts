import { afterEach, describe, expect, it, vi } from "vitest";
import {
  computeSanitizedDimensions,
  MAX_PHOTO_BYTES,
  SANITIZED_MAX_DIMENSION,
  sanitizeImageDataUrl,
  validatePhotoFile,
} from "../sanitize-image";

describe("sanitize-image utilities", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("validates allowed raster MIME types and 5 MB upload ceiling", () => {
    const validPng = new File([new Uint8Array(1024)], "cat.png", {
      type: "image/png",
    });
    expect(validatePhotoFile(validPng)).toBeNull();

    const invalidSvg = new File(["<svg></svg>"], "xss.svg", {
      type: "image/svg+xml",
    });
    expect(validatePhotoFile(invalidSvg)).toContain("JPG, PNG, or WebP");

    const hugeFile = {
      type: "image/jpeg",
      size: MAX_PHOTO_BYTES + 1,
    } as File;
    expect(validatePhotoFile(hugeFile)).toContain("5 MB");
  });

  it("downscales images above 1280px proportionally and never upscales smaller photos", () => {
    expect(computeSanitizedDimensions(2560, 1280)).toEqual({
      width: SANITIZED_MAX_DIMENSION,
      height: 640,
    });
    expect(computeSanitizedDimensions(1600, 3200)).toEqual({
      width: 640,
      height: SANITIZED_MAX_DIMENSION,
    });
    expect(computeSanitizedDimensions(800, 600)).toEqual({
      width: 800,
      height: 600,
    });
  });

  it("re-encodes through an offscreen canvas and frees canvas memory in finally", async () => {
    const drawImage = vi.fn();
    const toDataURL = vi
      .fn()
      .mockReturnValue("data:image/webp;base64,UklGRh4AAABXRUJQVlA4");
    const mockCanvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => ({ drawImage })),
      toDataURL,
    };

    class MockImage {
      crossOrigin = "";
      width = 2560;
      height = 1920;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_value: string) {
        queueMicrotask(() => this.onload?.());
      }
    }

    vi.stubGlobal("Image", MockImage);
    vi.stubGlobal("document", {
      createElement: vi.fn((tag: string) => {
        if (tag === "canvas") return mockCanvas;
        return {};
      }),
    });

    const sanitized = await sanitizeImageDataUrl("data:image/jpeg;base64,/9j/");
    expect(sanitized).toBe("data:image/webp;base64,UklGRh4AAABXRUJQVlA4");
    expect(drawImage).toHaveBeenCalledWith(expect.any(MockImage), 0, 0, 1280, 960);
    expect(toDataURL).toHaveBeenCalledWith("image/webp", 0.82);
    // Canvas memory freed immediately in finally block
    expect(mockCanvas.width).toBe(0);
    expect(mockCanvas.height).toBe(0);
  });
});
