const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const targets = [
  'public/assets/brand/grand-prize-transparent.png',
  'public/assets/brand/pregame-logo.png',
  'public/assets/brand/grand-prize-text.png',
  'public/assets/images/cards/pregame-card-back.png',
  'public/assets/images/cards/pregame-card-joker.png',
  'public/assets/images/cards/pregame-card-king.png',
  'public/favicon.png'
];

async function run() {
  console.log('--- STARTING OPTIMIZATION OF TARGET ASSETS ---');
  let totalBefore = 0;
  let totalAfter = 0;

  for (const relPath of targets) {
    const fullPath = path.resolve(__dirname, '..', relPath);
    if (!fs.existsSync(fullPath)) {
      console.warn('Skipping missing:', relPath);
      continue;
    }

    const statBefore = fs.statSync(fullPath);
    const metaBefore = await sharp(fullPath).metadata();

    const tempPath = fullPath + '.tmp.png';

    // Lossless compression with maximum deflate effort
    await sharp(fullPath)
      .png({ effort: 10, compressionLevel: 9 })
      .toFile(tempPath);

    const statAfter = fs.statSync(tempPath);
    const metaAfter = await sharp(tempPath).metadata();

    // Verify dimensions did NOT change
    if (metaBefore.width !== metaAfter.width || metaBefore.height !== metaAfter.height) {
      fs.unlinkSync(tempPath);
      throw new Error(`Dimension mismatch for ${relPath}: ${metaBefore.width}x${metaBefore.height} vs ${metaAfter.width}x${metaAfter.height}`);
    }

    if (statAfter.size < statBefore.size) {
      fs.renameSync(tempPath, fullPath);
      console.log(`✓ ${relPath}: ${(statBefore.size/1024).toFixed(1)} KB -> ${(statAfter.size/1024).toFixed(1)} KB (-${((1 - statAfter.size/statBefore.size)*100).toFixed(1)}%)`);
      totalBefore += statBefore.size;
      totalAfter += statAfter.size;
    } else {
      fs.unlinkSync(tempPath);
      console.log(`- ${relPath}: already optimal (${(statBefore.size/1024).toFixed(1)} KB)`);
      totalBefore += statBefore.size;
      totalAfter += statBefore.size;
    }
  }

  console.log(`Total saved: ${((totalBefore - totalAfter)/1024).toFixed(1)} KB (from ${(totalBefore/1024).toFixed(1)} KB to ${(totalAfter/1024).toFixed(1)} KB)`);
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
