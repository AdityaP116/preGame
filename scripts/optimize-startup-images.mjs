import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const TARGETS = [
  {
    input: 'public/assets/brand/pregame-logo-mobile.png',
    output: 'public/assets/brand/pregame-logo-mobile.webp',
    width: 800,
    quality: 84,
  },
  {
    input: 'public/assets/brand/pregame-logo.png',
    output: 'public/assets/brand/pregame-logo.webp',
    width: 1600,
    quality: 84,
  },
  {
    input: 'public/assets/brand/grand-prize-transparent-mobile.png',
    output: 'public/assets/brand/grand-prize-transparent-mobile.webp',
    width: 800,
    quality: 84,
  },
  {
    input: 'public/assets/brand/grand-prize-transparent.png',
    output: 'public/assets/brand/grand-prize-transparent.webp',
    width: 1500,
    quality: 84,
  },
  {
    input: 'public/assets/brand/grand-prize-text.png',
    output: 'public/assets/brand/grand-prize-text.webp',
    width: 1200,
    quality: 84,
  },
  {
    input: 'public/assets/images/rs500-note.png',
    output: 'public/assets/images/rs500-note.webp',
    width: 512,
    quality: 82,
  },
];

async function run() {
  for (const item of TARGETS) {
    const inPath = path.resolve(item.input);
    const outPath = path.resolve(item.output);
    const oldSize = fs.statSync(inPath).size;

    const info = await sharp(inPath)
      .resize({ width: item.width, withoutEnlargement: true })
      .webp({ quality: item.quality, alphaQuality: 90, effort: 5 })
      .toFile(outPath);

    const savings = (((oldSize - info.size) / oldSize) * 100).toFixed(1);
    console.log(
      `${item.input} (${oldSize} B) -> ${item.output} (${info.size} B, ${info.width}x${info.height}, -${savings}%)`
    );
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
