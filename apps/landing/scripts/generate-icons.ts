import { mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const here = dirname(fileURLToPath(import.meta.url));
const SOURCE = join(here, "..", "icons", "app-icon.png");
const PUBLIC = join(here, "..", "public");
const OUTPUT = join(PUBLIC, "icons");

const renderPng = async (size: number, outPath: string) => {
  await sharp(SOURCE).resize(size, size).png({ compressionLevel: 9 }).toFile(outPath);
  console.log(`✓ ${outPath} (${size}×${size})`);
};

await mkdir(OUTPUT, { recursive: true });

// The app icon is full-bleed with the mark inside the safe zone, so it doubles as the maskable icon.
await Promise.all([
  renderPng(96, join(PUBLIC, "favicon.png")),
  renderPng(180, join(OUTPUT, "apple-touch-icon.png")),
  renderPng(192, join(OUTPUT, "icon-192.png")),
  renderPng(512, join(OUTPUT, "icon-512.png")),
  renderPng(192, join(OUTPUT, "icon-maskable-192.png")),
  renderPng(512, join(OUTPUT, "icon-maskable-512.png")),
]);
