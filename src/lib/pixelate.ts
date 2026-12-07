import type {
  PixelFrame,
  PixelPalette,
  PixelateOptions,
} from "@/types/database";

type RGB = [number, number, number];

const COZY_PALETTE: RGB[] = [
  [26, 28, 36], // deep ink
  [54, 48, 56], // warm charcoal
  [107, 83, 74], // espresso brown
  [164, 118, 86], // caramel fur
  [217, 134, 67], // oyen ginger
  [244, 179, 102], // honey gold
  [247, 232, 206], // warm cream
  [255, 251, 245], // pure milk white
  [214, 114, 118], // nose blush
  [200, 109, 68], // terracotta
  [15, 118, 110], // iium teal
  [45, 165, 148], // seafoam
  [134, 168, 128], // campus leaf
  [132, 138, 150], // tabby silver
  [184, 189, 199], // mist grey
  [234, 201, 90], // cat eye amber
];

const PASTEL_PALETTE: RGB[] = [
  [56, 52, 74], // plum ink
  [112, 100, 128], // muted violet
  [180, 166, 188], // lavender grey
  [247, 240, 246], // milk cloud
  [255, 214, 186], // peach cream
  [247, 173, 134], // soft ginger
  [244, 168, 188], // sakura pink
  [170, 218, 208], // mint teal
  [124, 186, 178], // soft teal
  [246, 224, 156], // butter yellow
  [184, 148, 126], // latte brown
  [142, 158, 194], // periwinkle
];

const GAMEBOY_PALETTE: RGB[] = [
  [15, 56, 48],
  [48, 108, 92],
  [139, 186, 160],
  [218, 238, 222],
];

const FRAME_COLORS: Record<
  Exclude<PixelFrame, "none">,
  { outer: string; inner: string; corner: string }
> = {
  "iium-teal": {
    outer: "#0B5B54",
    inner: "#22A699",
    corner: "#F5E6C8",
  },
  terracotta: {
    outer: "#8E4323",
    inner: "#D87C50",
    corner: "#FCEBD7",
  },
  dark: {
    outer: "#1C1F26",
    inner: "#485161",
    corner: "#E8DFD1",
  },
};

function colorDistanceSq(a: RGB, b: RGB): number {
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  // Perceptual weights
  return dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11;
}

function findNearestColor(pixel: RGB, palette: RGB[]): RGB {
  let best = palette[0];
  let bestDist = Infinity;
  for (let i = 0; i < palette.length; i++) {
    const d = colorDistanceSq(pixel, palette[i]);
    if (d < bestDist) {
      bestDist = d;
      best = palette[i];
    }
  }
  return best;
}

function boostSaturationAndContrast(r: number, g: number, b: number): RGB {
  // Subtle pop so cat fur and eyes stand out nicely in pixel art
  const avg = (r + g + b) / 3;
  const sat = 1.15;
  const con = 1.08;
  const nr = Math.max(
    0,
    Math.min(255, Math.round(((avg + (r - avg) * sat) - 128) * con + 128))
  );
  const ng = Math.max(
    0,
    Math.min(255, Math.round(((avg + (g - avg) * sat) - 128) * con + 128))
  );
  const nb = Math.max(
    0,
    Math.min(255, Math.round(((avg + (b - avg) * sat) - 128) * con + 128))
  );
  return [nr, ng, nb];
}

/**
 * Adaptive median-cut style k-means palette extraction for crisp 14-color pixel art
 */
function buildAdaptivePalette(pixels: RGB[], k = 14): RGB[] {
  if (pixels.length <= k) return pixels;

  // Initialize centroids evenly spaced by luminance
  const sorted = [...pixels].sort(
    (a, b) =>
      a[0] * 0.299 +
      a[1] * 0.587 +
      a[2] * 0.114 -
      (b[0] * 0.299 + b[1] * 0.587 + b[2] * 0.114)
  );
  let centroids: RGB[] = Array.from({ length: k }, (_, i) => {
    const idx = Math.floor((i / Math.max(1, k - 1)) * (sorted.length - 1));
    return [...sorted[idx]] as RGB;
  });

  // 6 fast iterations of k-means (tiny grid <= 1024 px, runs in <3ms)
  for (let iter = 0; iter < 6; iter++) {
    const sums: [number, number, number, number][] = Array.from(
      { length: k },
      () => [0, 0, 0, 0]
    );

    for (let p = 0; p < pixels.length; p++) {
      const px = pixels[p];
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let c = 0; c < k; c++) {
        const d = colorDistanceSq(px, centroids[c]);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = c;
        }
      }
      sums[bestIdx][0] += px[0];
      sums[bestIdx][1] += px[1];
      sums[bestIdx][2] += px[2];
      sums[bestIdx][3] += 1;
    }

    centroids = centroids.map((old, idx) => {
      const count = sums[idx][3];
      if (count === 0) return old;
      return [
        Math.round(sums[idx][0] / count),
        Math.round(sums[idx][1] / count),
        Math.round(sums[idx][2] / count),
      ];
    });
  }

  return centroids;
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Failed to read uploaded image"));
    reader.readAsDataURL(file);
  });
}

export async function compressOriginalImage(
  imageSrc: string,
  maxSize = 900
): Promise<string> {
  const img = await loadImageElement(imageSrc);
  const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return imageSrc;
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL("image/jpeg", 0.82);
}

/**
 * Converts any cat photo into a razor-sharp pixelated RPG avatar PNG data URL.
 */
export async function pixelateImageToDataUrl(
  imageSrc: string,
  options: PixelateOptions
): Promise<string> {
  const img = await loadImageElement(imageSrc);
  const res = options.resolution;

  // 1. Compute centered square crop with zoom & focal offsets
  const minSide = Math.min(img.width, img.height);
  const cropSide = minSide / Math.max(1, options.zoom);
  const maxShiftX = (img.width - cropSide) / 2;
  const maxShiftY = (img.height - cropSide) / 2;
  const sx = Math.max(
    0,
    Math.min(
      img.width - cropSide,
      (img.width - cropSide) / 2 + options.offsetX * maxShiftX * 1.4
    )
  );
  const sy = Math.max(
    0,
    Math.min(
      img.height - cropSide,
      (img.height - cropSide) / 2 + options.offsetY * maxShiftY * 1.4
    )
  );

  // 2. Downsample onto tiny pixel canvas
  const smallCanvas = document.createElement("canvas");
  smallCanvas.width = res;
  smallCanvas.height = res;
  const sCtx = smallCanvas.getContext("2d", { willReadFrequently: true });
  if (!sCtx) throw new Error("Canvas context unavailable");

  sCtx.imageSmoothingEnabled = true;
  sCtx.imageSmoothingQuality = "medium";
  sCtx.drawImage(img, sx, sy, cropSide, cropSide, 0, 0, res, res);

  const imgData = sCtx.getImageData(0, 0, res, res);
  const data = imgData.data;

  // 3. Collect boosted pixels
  const boostedPixels: RGB[] = [];
  for (let i = 0; i < data.length; i += 4) {
    if (options.palette === "natural") {
      boostedPixels.push([data[i], data[i + 1], data[i + 2]]);
    } else {
      boostedPixels.push(
        boostSaturationAndContrast(data[i], data[i + 1], data[i + 2])
      );
    }
  }

  // 4. Quantize according to chosen palette
  let palette: RGB[] | null = null;
  if (options.palette === "auto") {
    palette = buildAdaptivePalette(boostedPixels, res === 16 ? 12 : 16);
  } else if (options.palette === "cozy") {
    palette = COZY_PALETTE;
  } else if (options.palette === "pastel") {
    palette = PASTEL_PALETTE;
  } else if (options.palette === "gameboy") {
    palette = GAMEBOY_PALETTE;
  }

  for (let p = 0; p < boostedPixels.length; p++) {
    const mapped = palette
      ? findNearestColor(boostedPixels[p], palette)
      : boostedPixels[p];
    const idx = p * 4;
    data[idx] = mapped[0];
    data[idx + 1] = mapped[1];
    data[idx + 2] = mapped[2];
    data[idx + 3] = 255;
  }

  sCtx.putImageData(imgData, 0, 0);

  // 5. Render crisp upscaled 256x256 avatar with optional retro pixel frame
  const outputSize = 256;
  const outCanvas = document.createElement("canvas");
  outCanvas.width = outputSize;
  outCanvas.height = outputSize;
  const oCtx = outCanvas.getContext("2d");
  if (!oCtx) throw new Error("Output canvas context unavailable");

  oCtx.imageSmoothingEnabled = false;

  if (options.frame === "none") {
    oCtx.drawImage(smallCanvas, 0, 0, outputSize, outputSize);
  } else {
    const unit = Math.round(outputSize / res);
    const pad = unit * 1;
    const colors = FRAME_COLORS[options.frame];

    // Outer frame fill
    oCtx.fillStyle = colors.outer;
    oCtx.fillRect(0, 0, outputSize, outputSize);

    // Inner art
    oCtx.drawImage(
      smallCanvas,
      pad,
      pad,
      outputSize - pad * 2,
      outputSize - pad * 2
    );

    // Crisp pixel bevel highlight
    oCtx.fillStyle = colors.inner;
    oCtx.fillRect(pad, 0, outputSize - pad * 2, Math.max(3, Math.floor(unit / 2)));
    oCtx.fillRect(0, pad, Math.max(3, Math.floor(unit / 2)), outputSize - pad * 2);

    // 4 pixel corner rivets
    oCtx.fillStyle = colors.corner;
    oCtx.fillRect(0, 0, unit, unit);
    oCtx.fillRect(outputSize - unit, 0, unit, unit);
    oCtx.fillRect(0, outputSize - unit, unit, unit);
    oCtx.fillRect(outputSize - unit, outputSize - unit, unit, unit);
  }

  return outCanvas.toDataURL("image/png");
}

// ============================================================================
// Hand-crafted 16x16 Pixel-Art Cat Sprites for seeded IIUM Campus Cats
// ============================================================================

export type PixelCatVariant =
  | "oyen"
  | "tuxedo"
  | "calico"
  | "void"
  | "siamese"
  | "grey_tabby"
  | "white_fluff"
  | "tortie"
  | "bicolor_ginger"
  | "cream_kitten";

interface CatSpritePalette {
  bg: string;
  frame: string;
  fur: string;
  furDark: string;
  furLight: string;
  belly: string;
  earInner: string;
  eye: string;
  nose: string;
  patch?: string;
  earTip?: boolean;
}

const CAT_VARIANTS: Record<PixelCatVariant, CatSpritePalette> = {
  oyen: {
    bg: "#E6F4F1",
    frame: "#0F766E",
    fur: "#E88B3A",
    furDark: "#B95E1D",
    furLight: "#F7B76D",
    belly: "#FDF2E1",
    earInner: "#F2A5A0",
    eye: "#22312B",
    nose: "#D97575",
    earTip: true,
  },
  tuxedo: {
    bg: "#F5EFE6",
    frame: "#1F2937",
    fur: "#262B35",
    furDark: "#14171E",
    furLight: "#454D5E",
    belly: "#F9FAFB",
    earInner: "#EBA3A7",
    eye: "#EAB308",
    nose: "#EC9AA0",
    earTip: true,
  },
  calico: {
    bg: "#FDF3EA",
    frame: "#C86D44",
    fur: "#FAF5EE",
    furDark: "#322A28",
    furLight: "#E68A3E",
    belly: "#FFFFFF",
    earInner: "#F4A6A6",
    eye: "#166534",
    nose: "#E38787",
    patch: "#E68A3E",
    earTip: true,
  },
  void: {
    bg: "#E7F2F0",
    frame: "#0F766E",
    fur: "#20222B",
    furDark: "#101117",
    furLight: "#3B4052",
    belly: "#292C38",
    earInner: "#7A5B6B",
    eye: "#FACC15",
    nose: "#494D60",
    earTip: false,
  },
  siamese: {
    bg: "#F3EFE8",
    frame: "#7C5A43",
    fur: "#EFE4D2",
    furDark: "#4B382E",
    furLight: "#FAF4EA",
    belly: "#FAF4EA",
    earInner: "#7A5E52",
    eye: "#38BDF8",
    nose: "#3E2D24",
    earTip: true,
  },
  grey_tabby: {
    bg: "#EEF4F4",
    frame: "#475569",
    fur: "#8E99A8",
    furDark: "#535E6E",
    furLight: "#BCC5D1",
    belly: "#EEF2F6",
    earInner: "#E7A5A8",
    eye: "#15803D",
    nose: "#C77D82",
    earTip: true,
  },
  white_fluff: {
    bg: "#E7F5F2",
    frame: "#0F766E",
    fur: "#F8F7F4",
    furDark: "#D7D3CA",
    furLight: "#FFFFFF",
    belly: "#FFFFFF",
    earInner: "#F6B3BA",
    eye: "#0EA5E9",
    nose: "#F29CA3",
    earTip: false,
  },
  tortie: {
    bg: "#F8F1E7",
    frame: "#8E4323",
    fur: "#4A372F",
    furDark: "#241A16",
    furLight: "#DF883B",
    belly: "#E6B47C",
    earInner: "#D9958F",
    eye: "#D97706",
    nose: "#7A4C3E",
    patch: "#DF883B",
    earTip: true,
  },
  bicolor_ginger: {
    bg: "#FFF4E8",
    frame: "#C86D44",
    fur: "#EA9346",
    furDark: "#C06722",
    furLight: "#F8C280",
    belly: "#FFFDF9",
    earInner: "#F5ACAA",
    eye: "#365314",
    nose: "#E78C8C",
    earTip: true,
  },
  cream_kitten: {
    bg: "#F4F0FA",
    frame: "#6D5A9E",
    fur: "#F0D3A8",
    furDark: "#C99F6E",
    furLight: "#FAE8C8",
    belly: "#FFFBF2",
    earInner: "#F7B2B7",
    eye: "#1E293B",
    nose: "#EE9A9E",
    earTip: false,
  },
};

// 16x16 grid character map:
// . = bg, B = frame, O = outline, F = fur, D = furDark, L = furLight,
// W = belly/muzzle, P = earInner, E = eye, N = nose, C = patch/stripe, H = eye shine
const BASE_CAT_GRID = [
  "BBBBBBBBBBBBBBBB",
  "B..............B",
  "B..OO......OO..B",
  "B.OFOO....OOFO.B",
  "B.OFPOOOOOOPFO.B",
  "B.OFCFDFFDFCFO.B",
  "B.OFFFFFFFFFFO.B",
  "B.OFLELFFLELFO.B",
  "B.OFFEFFFFEFFO.B",
  "B.ODFWWNNWWFDO.B",
  "B..OFWWWWWWFO..B",
  "B..OOFWWWWFOO..B",
  "B...OFFFFFFO...B",
  "B..OFWFFFFWFO..B",
  "B..OOOOOOOOOO..B",
  "BBBBBBBBBBBBBBBB",
];

export function createPixelCatSprite(variant: PixelCatVariant): string {
  const p = CAT_VARIANTS[variant];
  const colorMap: Record<string, string> = {
    ".": p.bg,
    B: p.frame,
    O: "#1E2229",
    F: p.fur,
    D: p.furDark,
    L: p.furLight,
    W: p.belly,
    P: p.earInner,
    E: p.eye,
    N: p.nose,
    C: p.patch ?? p.furDark,
  };

  let rects = "";
  for (let y = 0; y < 16; y++) {
    const row = BASE_CAT_GRID[y];
    let x = 0;
    while (x < 16) {
      const getChar = (col: number) => {
        let ch = row[col];
        if (p.earTip && y === 2 && (col === 11 || col === 12)) ch = ".";
        if (p.earTip && y === 3 && col === 12) ch = "O";
        return ch;
      };
      const ch = getChar(x);
      let span = 1;
      while (x + span < 16 && getChar(x + span) === ch) {
        span++;
      }
      const fill = colorMap[ch] ?? p.bg;
      rects += `<rect x="${x}" y="${y}" width="${span}" height="1" fill="${fill}"/>`;
      x += span;
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">${rects}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
