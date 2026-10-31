import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

async function optimizeImages() {
  const imagesToOptimizePNG = [
    'public/assets/images/cards/pregame-card-back.png',
    'public/assets/images/cards/pregame-card-joker.png',
    'public/assets/images/cards/pregame-card-king.png',
    'public/assets/brand/pregame-logo.png',
    'public/assets/brand/grand-prize.png',
    'public/assets/brand/pregame-hero-title.png',
    'public/assets/brand/grand-prize-text.png',
    'public/assets/images/rs500-note.png'
  ];

  const imagesToOptimizeJPG = [
    'public/assets/textures/red-leather.jpg',
    'public/assets/textures/red-leather-landscape.jpg'
  ];

  for (const file of imagesToOptimizePNG) {
    const fullPath = path.resolve(file);
    if (fs.existsSync(fullPath)) {
      const tempPath = fullPath + '.tmp.png';
      const statsBefore = fs.statSync(fullPath);
      
      // Optimize PNG
      await sharp(fullPath)
        .png({ effort: 10, quality: 80, palette: true }) // palette true creates indexed colors, reducing size massively
        .toFile(tempPath);
      
      const statsAfter = fs.statSync(tempPath);
      console.log(`Optimized ${file}: ${(statsBefore.size / 1024 / 1024).toFixed(2)} MB -> ${(statsAfter.size / 1024 / 1024).toFixed(2)} MB`);
      
      fs.renameSync(tempPath, fullPath);
    }
  }

  for (const file of imagesToOptimizeJPG) {
    const fullPath = path.resolve(file);
    if (fs.existsSync(fullPath)) {
      const tempPath = fullPath + '.tmp.jpg';
      const statsBefore = fs.statSync(fullPath);
      
      // Optimize JPG
      await sharp(fullPath)
        .jpeg({ mozjpeg: true, quality: 80 })
        .toFile(tempPath);
      
      const statsAfter = fs.statSync(tempPath);
      console.log(`Optimized ${file}: ${(statsBefore.size / 1024).toFixed(2)} KB -> ${(statsAfter.size / 1024).toFixed(2)} KB`);
      
      fs.renameSync(tempPath, fullPath);
    }
  }
}

// Delete orphaned bottle directory
const bottleDir = path.resolve('public/assets/textures/bottle');
if (fs.existsSync(bottleDir)) {
  fs.rmSync(bottleDir, { recursive: true, force: true });
  console.log(`Deleted orphaned directory: ${bottleDir}`);
}

optimizeImages().catch(console.error);
