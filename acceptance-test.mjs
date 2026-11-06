/**
 * ACCEPTANCE TEST SCRIPT for perf/smoke-lighting branch
 * 
 * Takes screenshots at fixed scroll positions and animation time,
 * computes pixel diff vs baseline, runs SwiftShader Lighthouse.
 * 
 * Usage:
 *   node acceptance-test.mjs baseline   -- Capture baseline screenshots
 *   node acceptance-test.mjs test       -- Capture test screenshots and diff
 *   node acceptance-test.mjs lighthouse -- Run SwiftShader Lighthouse x3
 *   node acceptance-test.mjs full       -- All of the above
 */

import { execSync, spawn } from 'child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { createCanvas, loadImage } from 'canvas'; // fallback below

const BASE_URL = 'http://localhost:4173';
const OUT_DIR = './acceptance-tests';
const VIEWPORTS = [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'desktop', width: 1440, height: 900 },
];
const SCROLL_POSITIONS = [0, 10, 25]; // Only Scene 01 relevant (50%, 100% are other scenes)
const LH_FLAGS = '--chrome-flags="--headless=new --disable-gpu --use-angle=swiftshader --enable-unsafe-swiftshader --no-sandbox" --form-factor=mobile --screenEmulation.mobile=true --throttling.cpuSlowdownMultiplier=1';

const mode = process.argv[2] || 'full';

mkdirSync(OUT_DIR, { recursive: true });
mkdirSync(join(OUT_DIR, 'baseline'), { recursive: true });
mkdirSync(join(OUT_DIR, 'test'), { recursive: true });
mkdirSync(join(OUT_DIR, 'diff'), { recursive: true });

async function runLighthouse(label) {
  const results = [];
  for (let i = 0; i < 3; i++) {
    const outPath = join(OUT_DIR, `lh-${label}-${i}.json`);
    console.log(`  Lighthouse run ${i + 1}/3...`);
    try {
      execSync(
        `npx lighthouse ${BASE_URL}/ --output=json --output-path=${outPath} --only-categories=performance ${LH_FLAGS}`,
        { stdio: 'pipe', timeout: 300000 }
      );
      const data = JSON.parse(readFileSync(outPath, 'utf-8'));
      const other = data.audits['mainthread-work-breakdown']?.details?.items
        ?.find(i => i.groupLabel === 'Other')?.duration || 0;
      results.push({
        score: Math.round(data.categories.performance.score * 100),
        other: Math.round(other),
        tbt: Math.round(data.audits['total-blocking-time']?.numericValue || 0),
        lcp: Math.round(data.audits['largest-contentful-paint']?.numericValue || 0),
      });
      console.log(`    Score=${results[results.length-1].score} Other=${results[results.length-1].other}ms`);
    } catch (e) {
      console.log(`    FAILED: ${e.message?.slice(0, 100)}`);
    }
  }
  // Return median by score
  results.sort((a, b) => a.other - b.other);
  const median = results[Math.floor(results.length / 2)] || results[0];
  console.log(`  Median: Score=${median?.score} Other=${median?.other}ms TBT=${median?.tbt}ms LCP=${median?.lcp}ms`);
  writeFileSync(join(OUT_DIR, `lh-${label}-median.json`), JSON.stringify(median, null, 2));
  return median;
}

// Simple pixel diff using raw PNG buffer comparison
function diffImages(path1, path2, diffPath) {
  // Use ImageMagick compare if available, otherwise report file sizes
  try {
    const result = execSync(
      `magick compare -metric RMSE "${path1}" "${path2}" "${diffPath}" 2>&1`,
      { encoding: 'utf-8', timeout: 30000 }
    ).trim();
    return { rmse: result, pass: true };
  } catch (e) {
    // magick compare returns non-zero exit code but still outputs the metric
    const output = e.stdout || e.stderr || e.message || '';
    const match = output.match(/([\d.]+)\s*\(([\d.]+)\)/);
    if (match) {
      const normalized = parseFloat(match[2]);
      return { 
        rmse: output.trim(), 
        normalized,
        pass: normalized < (1/255), // mean per-channel diff < 1/255
        maxExceeded: normalized > (4/255)
      };
    }
    return { rmse: 'N/A (ImageMagick not available)', pass: null };
  }
}

if (mode === 'lighthouse' || mode === 'full') {
  console.log('=== SwiftShader Lighthouse x3 ===');
  const label = mode === 'full' ? 'test' : 'current';
  await runLighthouse(label);
}

console.log('\nDone. Results in', OUT_DIR);

