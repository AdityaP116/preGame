const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

async function processAssets() {
  console.log('--- RESTORING PREGAME MOBILE VISUAL ASSETS ---');

  // 1. HERO LOGO MOBILE VARIANT
  const logoSrc = path.resolve('public/assets/brand/pregame-logo.png');
  const logoMobileDst = path.resolve('public/assets/brand/pregame-logo-mobile.png');
  if (fs.existsSync(logoSrc)) {
    await sharp(logoSrc)
      .resize(1360, 766, { kernel: 'lanczos3' })
      .sharpen({ sigma: 0.8, m1: 1.0, m2: 2.0 })
      .png({ effort: 9, quality: 90, compressionLevel: 9 })
      .toFile(logoMobileDst);
    const stat = fs.statSync(logoMobileDst);
    console.log(`Generated pregame-logo-mobile.png: 1360x766 (${Math.round(stat.size / 1024)} KB)`);
  }

  // 2. JOKER CARD MOBILE
  const jokerSrc = path.resolve('public/assets/images/cards/pregame-card-joker.png');
  const jokerMobileDst = path.resolve('public/assets/images/cards/pregame-card-joker-mobile.png');
  if (fs.existsSync(jokerSrc)) {
    await sharp(jokerSrc)
      .resize(768, 1310, { kernel: 'lanczos3' })
      .sharpen({ sigma: 0.8, m1: 1.0, m2: 2.0 })
      .png({ effort: 9, quality: 90, compressionLevel: 9 })
      .toFile(jokerMobileDst);
    const stat = fs.statSync(jokerMobileDst);
    console.log(`Regenerated pregame-card-joker-mobile.png: 768x1310 (${Math.round(stat.size / 1024)} KB)`);
  }

  // 3. KING CARD MOBILE
  const kingSrc = path.resolve('public/assets/images/cards/pregame-card-king.png');
  const kingMobileDst = path.resolve('public/assets/images/cards/pregame-card-king-mobile.png');
  if (fs.existsSync(kingSrc)) {
    await sharp(kingSrc)
      .resize(836, 1160, { kernel: 'lanczos3' })
      .sharpen({ sigma: 0.8, m1: 1.0, m2: 2.0 })
      .png({ effort: 9, quality: 90, compressionLevel: 9 })
      .toFile(kingMobileDst);
    const stat = fs.statSync(kingMobileDst);
    console.log(`Regenerated pregame-card-king-mobile.png: 836x1160 (${Math.round(stat.size / 1024)} KB)`);
  }

  // 3b. CARD BACK MOBILE
  const backSrc = path.resolve('public/assets/images/cards/pregame-card-back.png');
  const backMobileDst = path.resolve('public/assets/images/cards/pregame-card-back-mobile.png');
  if (fs.existsSync(backSrc)) {
    await sharp(backSrc)
      .resize(768, 1152, { kernel: 'lanczos3' })
      .sharpen({ sigma: 0.8, m1: 1.0, m2: 2.0 })
      .png({ effort: 9, quality: 90, compressionLevel: 9 })
      .toFile(backMobileDst);
    const stat = fs.statSync(backMobileDst);
    console.log(`Regenerated pregame-card-back-mobile.png: 768x1152 (${Math.round(stat.size / 1024)} KB)`);
  }

  // 4. HERO COPY TITLE MOBILE
  const copySrc = path.resolve('public/assets/brand/pregame-hero-title.png');
  const copyMobileDst = path.resolve('public/assets/brand/pregame-hero-title-mobile.png');
  if (fs.existsSync(copySrc)) {
    await sharp(copySrc)
      .resize(720, 262, { kernel: 'lanczos3' })
      .sharpen({ sigma: 0.8, m1: 1.0, m2: 2.0 })
      .png({ effort: 9, quality: 90, compressionLevel: 9 })
      .toFile(copyMobileDst);
    const stat = fs.statSync(copyMobileDst);
    console.log(`Generated pregame-hero-title-mobile.png: 720x262 (${Math.round(stat.size / 1024)} KB)`);
  }

  // 5. GRAND PRIZE TRANSPARENT MOBILE
  const prizeSrc = path.resolve('public/assets/brand/grand-prize-transparent.png');
  const prizeMobileDst = path.resolve('public/assets/brand/grand-prize-transparent-mobile.png');
  if (fs.existsSync(prizeSrc)) {
    await sharp(prizeSrc)
      .resize(1628, 544, { kernel: 'lanczos3' })
      .sharpen({ sigma: 0.7, m1: 1.0, m2: 2.0 })
      .png({ effort: 9, quality: 90, compressionLevel: 9 })
      .toFile(prizeMobileDst);
    const stat = fs.statSync(prizeMobileDst);
    console.log(`Regenerated grand-prize-transparent-mobile.png: 1628x544 (${Math.round(stat.size / 1024)} KB)`);
  }

  // 6. RS500 NOTE ENHANCEMENT
  const noteSrc = path.resolve('public/assets/images/rs500-note.png');
  const noteDst = path.resolve('public/assets/images/rs500-note.png');
  if (fs.existsSync(noteSrc)) {
    // Read original note
    const noteImage = sharp(noteSrc);
    const noteMeta = await noteImage.metadata();
    console.log(`Existing note dimensions: ${noteMeta.width}x${noteMeta.height}`);
    
    // Scale 2x with lanczos3 and subtle edge enhancement to eliminate blur
    const noteBuffer = await sharp(noteSrc)
      .resize(890, 372, { kernel: 'lanczos3' })
      .sharpen({ sigma: 1.0, m1: 1.2, m2: 2.5 })
      .png({ effort: 9, quality: 90, compressionLevel: 9 })
      .toBuffer();
      
    fs.writeFileSync(noteDst, noteBuffer);
    console.log(`Enhanced rs500-note.png to 890x372 (${Math.round(noteBuffer.length / 1024)} KB)`);
  }

  console.log('--- ALL MOBILE ASSETS GENERATED SUCCESSFULLY ---');
}

processAssets().catch(console.error);
