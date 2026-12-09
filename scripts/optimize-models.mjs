import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const modelsDir = path.resolve(process.cwd(), "public/models");

if (!fs.existsSync(modelsDir)) {
  console.error("Models directory not found:", modelsDir);
  process.exit(1);
}

const files = fs
  .readdirSync(modelsDir)
  .filter((name) => name.toLowerCase().endsWith(".glb"))
  .sort();

if (files.length === 0) {
  console.log("No .glb files found under public/models.");
  process.exit(0);
}

const npxBin = process.platform === "win32" ? "npx.cmd" : "npx";
let totalBefore = 0;
let totalAfter = 0;

for (const file of files) {
  const inputPath = path.join("public", "models", file);
  const tempPath = path.join("public", "models", `${file}.draco.tmp.glb`);
  const beforeBytes = fs.statSync(inputPath).size;
  totalBefore += beforeBytes;

  console.log(`Optimizing ${file} (${(beforeBytes / 1024).toFixed(1)} KB)...`);
  try {
    execFileSync(
      npxBin,
      [
        "--yes",
        "@gltf-transform/cli",
        "optimize",
        inputPath,
        tempPath,
        "--compress",
        "draco",
      ],
      { stdio: "inherit", shell: process.platform === "win32" }
    );

    if (fs.existsSync(tempPath)) {
      const afterBytes = fs.statSync(tempPath).size;
      if (afterBytes > 0 && afterBytes < beforeBytes) {
        fs.renameSync(tempPath, inputPath);
        totalAfter += afterBytes;
        const pct = (((beforeBytes - afterBytes) / beforeBytes) * 100).toFixed(
          1
        );
        console.log(
          `  -> ${(afterBytes / 1024).toFixed(1)} KB (-${pct}%)`
        );
      } else {
        fs.unlinkSync(tempPath);
        totalAfter += beforeBytes;
        console.log("  -> Kept original (already optimal)");
      }
    } else {
      totalAfter += beforeBytes;
    }
  } catch (err) {
    if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
    console.error(`Failed optimizing ${file}:`, err);
    process.exit(1);
  }
}

const savedKb = ((totalBefore - totalAfter) / 1024).toFixed(1);
console.log(
  `\nDraco optimization complete: ${(totalBefore / 1024).toFixed(1)} KB -> ${(
    totalAfter / 1024
  ).toFixed(1)} KB (saved ${savedKb} KB).`
);
