const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

async function processImage() {
  const inputPath = path.join(__dirname, '../public/assets/brand/grand-prize.png');
  const outputPath = path.join(__dirname, '../public/assets/brand/grand-prize-transparent.png');

  console.log('Loading image from', inputPath);
  const image = sharp(inputPath);
  const metadata = await image.metadata();
  const width = metadata.width;
  const height = metadata.height;
  
  console.log(`Image size: ${width}x${height}`);
  const buffer = await image.ensureAlpha().raw().toBuffer();
  
  const BACKGROUND_CHANNEL_THRESHOLD = 24;
  
  function isBackgroundPixel(data, index) {
    const r = data[index];
    const g = data[index + 1];
    const b = data[index + 2];
    return (
      r <= BACKGROUND_CHANNEL_THRESHOLD &&
      g <= BACKGROUND_CHANNEL_THRESHOLD &&
      b <= BACKGROUND_CHANNEL_THRESHOLD
    );
  }
  
  const pixelCount = width * height;
  const visited = new Uint8Array(pixelCount);
  const queue = new Int32Array(pixelCount);
  let queueStart = 0;
  let queueEnd = 0;
  
  const enqueueIfBackground = (pixelIndex) => {
    if (pixelIndex < 0 || pixelIndex >= pixelCount) return;
    if (visited[pixelIndex] !== 0) return;
    const dataIndex = pixelIndex * 4;
    if (!isBackgroundPixel(buffer, dataIndex)) return;
    
    visited[pixelIndex] = 1;
    queue[queueEnd] = pixelIndex;
    queueEnd++;
  };
  
  // Seed edges
  for (let x = 0; x < width; x++) {
    enqueueIfBackground(x);
    enqueueIfBackground((height - 1) * width + x);
  }
  
  for (let y = 0; y < height; y++) {
    enqueueIfBackground(y * width);
    enqueueIfBackground(y * width + (width - 1));
  }
  
  console.log('Starting flood fill. Initial queue size:', queueEnd);
  
  while (queueStart < queueEnd) {
    const current = queue[queueStart++];
    buffer[current * 4 + 3] = 0; // Set alpha to 0
    
    const x = current % width;
    const y = Math.floor(current / width);
    
    if (x > 0) enqueueIfBackground(current - 1);
    if (x < width - 1) enqueueIfBackground(current + 1);
    if (y > 0) enqueueIfBackground(current - width);
    if (y < height - 1) enqueueIfBackground(current + width);
  }
  
  console.log('Flood fill complete. Filled', queueEnd, 'pixels.');
  
  await sharp(buffer, { raw: { width, height, channels: 4 } }).png().toFile(outputPath);
  console.log('Processed image saved to', outputPath);
}

processImage().catch(console.error);
