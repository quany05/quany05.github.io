// Offline build step for the 16 × 8 EOxCloudless 2024 input grid described
// in README.md. Source JPEGs use column-row, site tiles follow WMTS row-column.
const fs = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");

const source = process.argv[2];
if (!source) throw new Error("Usage: node scripts/build-globe-tiles.js <source-directory>");
const output = path.join(__dirname, "../assets/globe-tiles");
const input = (x, y) => sharp(path.join(source, `${x}-${y}.jpg`), { failOn: "warning" });
const file = (cols, x, y) => path.join(output, String(cols), `${y}-${x}.webp`);

async function build() {
  for (const cols of [8, 32]) fs.mkdirSync(path.join(output, String(cols)), { recursive: true });
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 16; x++) {
      const image = input(x, y);
      const { width, height } = await image.metadata();
      if (width !== 2048 || height !== 2048) throw new Error(`Invalid input size at ${x}, ${y}`);
      const parts = [];
      for (let i = 0; i < 2; i++) {
        for (let j = 0; j < 2; j++) {
          await image.clone().extract({ left: i * 1024, top: j * 1024, width: 1024, height: 1024 })
            .webp({ quality: 76 }).toFile(file(32, 2 * x + i, 2 * y + j));
          if (x % 2 === 0 && y % 2 === 0) {
            const small = await input(x + i, y + j).resize(512).png().toBuffer();
            parts.push({ input: small, left: i * 512, top: j * 512 });
          }
        }
      }
      if (parts.length) {
        await sharp({ create: { width: 1024, height: 1024, channels: 3, background: "#000" } })
          .composite(parts).webp({ quality: 80 }).toFile(file(8, x / 2, y / 2));
      }
    }
  }
}

build().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
