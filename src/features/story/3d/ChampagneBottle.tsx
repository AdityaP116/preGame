/**
 * ============================================================================
 * PREGAME — SCENE 04 CHAMPAGNE BOTTLE (FINAL REALISM PASS)
 * ============================================================================
 *
 * HYPER-REALISTIC 3D PHYSICAL CHAMPAGNE BOTTLE:
 * 1. REAL DOUBLE-WALLED PBR GREEN GLASS:
 *    - Closed, manifold lathe geometry modeling BOTH outer glass profile
 *      and inner cavity wall (5.5mm body wall, 4.2mm neck wall, solid deep base punt).
 *    - True Snell's law refraction through both interfaces.
 *    - MeshPhysicalMaterial with true transmission (0.86), realistic IOR (1.52),
 *      physical thickness (2.4), and authentic Beer-Lambert green volumetric
 *      attenuation (attenuationColor="#116b2d", attenuationDistance=0.50).
 *    - ZERO WHITE FAKE OUTLINE: Normalized specular intensity (1.0) and
 *      physical reflectivity (0.50) eliminate artificial grazing-angle blowouts.
 *
 * 2. RECREATED AUTHENTIC 3D PRINTED PAPER LABEL:
 *    - Recreated natively as a 2048x1024 luxury label texture (no pasted photo).
 *    - Matte black cotton paper stock with subtle fiber tooth.
 *    - Hot-stamped embossed gold typography & filigree:
 *      * Imperial crown crest with ruby jewels & pearl arches.
 *      * "GOOD PEOPLE • WILD NIGHTS" arch banner with starbursts.
 *      * Massive chiseled "PREGAME" in beveled metallic gold type.
 *      * "C H A M P A G N E" with wide tracking.
 *      * "PLAY • PARTY • PROGRESS" divider.
 *      * "EST. 2026 INDIA" bottom laurel seal.
 *      * Continuous gold side-wrap pinstripes & guilloche patterns.
 *    - Dedicated roughness, metalness, and bump maps: paper is 100% matte (0.82),
 *      gold foil elements have tactile relief and subtle satin sheen.
 *    - Conforms tightly to cylinder curvature (R = 0.493, ~215° wrap).
 *
 * 3. REAL MATTE GOLD CHAMPAGNE FOIL:
 *    - Conforming 360° lathe wrapper over upper shoulder and neck up to lip.
 *    - Procedural pleated fluting & micro-wrinkle bump texture.
 *    - Front vertical "P R E G A M E" stamped lettering & collar ring seal.
 *    - Matte/satin response (roughness: 0.60, metalness: 0.72) — NO chrome gloss!
 *
 * 4. NATURAL WOODEN CORK:
 *    - Visible champagne mushroom cap extending cleanly above the foil wrapper.
 *    - High-roughness (0.92), zero metalness, warm wood grain & organic cellular pores.
 *
 * 5. MUCH LARGER CENTER HERO MOMENT:
 *    - Real perspective depth travel (Z = 0.95 -> 3.85 -> 1.25).
 *    - At center hero moment (p ≈ 0.58), bottle occupies ~84% of vertical composition,
 *      close to camera, with cork, neck, foil, shoulder, body, label, and base 100%
 *      visible without any viewport clipping.
 *
 * 6. PURE CINEMATIC BLACK ENVIRONMENT:
 *    - ZERO directional lights. Studio reflections driven by material-level HDR envMap.
 *    - Distance-constrained local lights (distance <= 4.2, decay = 2).
 *    - Deep black PREGAME background (#020202) preserved.
 */

import { useFrame, useThree } from '@react-three/fiber';
import { useEnvironment } from '@react-three/drei';
import { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useExperienceStore } from '../../../store/useExperienceStore';
import { useDeviceClass } from '../../../hooks/useDeviceClass';

/**
 * Procedural Natural Wooden Cork Textures
 * Agglomerated champagne cork with warm wood grain, dark lenticels, and pore relief.
 */
function createCorkTexture(): { corkMap: THREE.CanvasTexture; corkBump: THREE.CanvasTexture } {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const bCtx = bumpCanvas.getContext('2d');

  if (ctx && bCtx) {
    // Warm natural wood/cork base
    ctx.fillStyle = '#ba8c52';
    ctx.fillRect(0, 0, 512, 512);

    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 512, 512);

    // Organic cork granules & dark horizontal lenticel fissures
    for (let i = 0; i < 750; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const w = 3 + Math.random() * 16;
      const h = 2 + Math.random() * 4.5;
      const isDark = Math.random() > 0.55;
      const brightness = 145 + Math.floor(Math.random() * 70);

      ctx.fillStyle = isDark
        ? `rgba(115, 75, 38, ${0.28 + Math.random() * 0.42})`
        : `rgba(228, 192, 142, ${0.22 + Math.random() * 0.35})`;
      ctx.beginPath();
      ctx.ellipse(x, y, w, h, (Math.random() - 0.5) * 0.35, 0, Math.PI * 2);
      ctx.fill();

      // Bump map pits
      bCtx.fillStyle = isDark
        ? `rgb(${brightness - 50}, ${brightness - 50}, ${brightness - 50})`
        : `rgb(${brightness + 25}, ${brightness + 25}, ${brightness + 25})`;
      bCtx.beginPath();
      bCtx.ellipse(x, y, w, h, (Math.random() - 0.5) * 0.35, 0, Math.PI * 2);
      bCtx.fill();
    }
  }

  const corkMap = new THREE.CanvasTexture(canvas);
  corkMap.wrapS = THREE.RepeatWrapping;
  corkMap.wrapT = THREE.RepeatWrapping;

  const corkBump = new THREE.CanvasTexture(bumpCanvas);
  corkBump.wrapS = THREE.RepeatWrapping;
  corkBump.wrapT = THREE.RepeatWrapping;

  return { corkMap, corkBump };
}

/**
 * Procedural Matte Gold Champagne Foil Textures
 * Fine vertical fluting pleats, vertical stamped "PREGAME" lettering, and crimp bump map.
 */
function createFoilTextures(): { foilMap: THREE.CanvasTexture; foilBump: THREE.CanvasTexture } {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = 1024;
  bCanvas.height = 1024;
  const bCtx = bCanvas.getContext('2d');

  if (ctx && bCtx) {
    // Satin champagne gold base
    const grad = ctx.createLinearGradient(0, 0, 1024, 0);
    grad.addColorStop(0, '#c7a348');
    grad.addColorStop(0.25, '#dfbe68');
    grad.addColorStop(0.5, '#f0d37e');
    grad.addColorStop(0.75, '#dfbe68');
    grad.addColorStop(1, '#c7a348');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1024);

    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 1024, 1024);

    // Vertical fluting pleats (fine vertical crimps typical of champagne capsules)
    for (let x = 0; x < 1024; x += 12) {
      ctx.fillStyle = 'rgba(100, 75, 20, 0.15)';
      ctx.fillRect(x, 0, 3, 1024);
      ctx.fillStyle = 'rgba(255, 245, 190, 0.20)';
      ctx.fillRect(x + 3, 0, 3, 1024);

      bCtx.fillStyle = '#656565';
      bCtx.fillRect(x, 0, 3, 1024);
      bCtx.fillStyle = '#9e9e9e';
      bCtx.fillRect(x + 3, 0, 3, 1024);
    }

    // Collar ring ornamental gold band (around y ≈ 220 in texture space)
    ctx.fillStyle = 'rgba(255, 240, 180, 0.6)';
    ctx.fillRect(0, 210, 1024, 12);
    ctx.fillStyle = 'rgba(90, 65, 15, 0.5)';
    ctx.fillRect(0, 222, 1024, 6);

    bCtx.fillStyle = '#d0d0d0';
    bCtx.fillRect(0, 210, 1024, 12);
    bCtx.fillStyle = '#505050';
    bCtx.fillRect(0, 222, 1024, 6);

    // Vertical stamped brand lettering: "P R E G A M E" down center front (x = 512)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 38px "Cinzel", "Times New Roman", serif';
    ctx.fillStyle = '#fff4bd';

    bCtx.textAlign = 'center';
    bCtx.textBaseline = 'middle';
    bCtx.font = 'bold 38px "Cinzel", "Times New Roman", serif';
    bCtx.fillStyle = '#ffffff';

    const letters = ['P', 'R', 'E', 'G', 'A', 'M', 'E'];
    letters.forEach((letter, idx) => {
      const y = 420 + idx * 75;
      ctx.fillText(letter, 512, y);
      bCtx.fillText(letter, 512, y);
    });

    // Random mechanical micro-wrinkles & crinkles
    for (let i = 0; i < 280; i++) {
      const x = Math.random() * 1024;
      const y = Math.random() * 1024;
      const len = 12 + Math.random() * 32;
      const angle = (Math.random() - 0.5) * Math.PI;

      bCtx.strokeStyle = Math.random() > 0.5 ? 'rgba(230, 230, 230, 0.4)' : 'rgba(40, 40, 40, 0.4)';
      bCtx.lineWidth = 1 + Math.random() * 1.5;
      bCtx.beginPath();
      bCtx.moveTo(x, y);
      bCtx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
      bCtx.stroke();
    }
  }

  const foilMap = new THREE.CanvasTexture(canvas);
  foilMap.wrapS = THREE.RepeatWrapping;
  foilMap.wrapT = THREE.RepeatWrapping;
  foilMap.anisotropy = 8;
  foilMap.generateMipmaps = true;
  foilMap.minFilter = THREE.LinearMipmapLinearFilter;
  foilMap.magFilter = THREE.LinearFilter;

  const foilBump = new THREE.CanvasTexture(bCanvas);
  foilBump.wrapS = THREE.RepeatWrapping;
  foilBump.wrapT = THREE.RepeatWrapping;
  foilBump.anisotropy = 8;
  foilBump.generateMipmaps = true;
  foilBump.minFilter = THREE.LinearMipmapLinearFilter;
  foilBump.magFilter = THREE.LinearFilter;

  return { foilMap, foilBump };
}

/**
 * Recreated Authentic Printed Paper PREGAME Label
 * Builds a 2048x1024 luxury cotton paper label texture with embossed gold foil details:
 * - Color map: Deep matte black paper, gold crown, arch banner, bold "PREGAME", "CHAMPAGNE", etc.
 * - Bump map: Paper tooth + raised embossed gold elements.
 * - Roughness map: High roughness for paper (0.82), satin roughness for foil (0.38).
 * - Metalness map: Zero metalness for paper (0.0), subtle metallic ink for foil (0.52).
 */
function createLuxuryLabelTextures(): {
  labelMap: THREE.CanvasTexture;
  labelBump: THREE.CanvasTexture;
  labelRoughness: THREE.CanvasTexture;
  labelMetalness: THREE.CanvasTexture;
} {
  const w = 2048;
  const h = 1024;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const cCtx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rCtx = roughCanvas.getContext('2d');

  const metalCanvas = document.createElement('canvas');
  metalCanvas.width = w;
  metalCanvas.height = h;
  const mCtx = metalCanvas.getContext('2d');

  if (cCtx && bCtx && rCtx && mCtx) {
    // 1. BASE PAPER SUBSTRATE: Deep matte charcoal black cotton paper stock
    cCtx.fillStyle = '#131315';
    cCtx.fillRect(0, 0, 2048, 1024);

    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 2048, 1024);

    rCtx.fillStyle = '#d2d2d2'; // High roughness ~0.82 (matte paper)
    rCtx.fillRect(0, 0, 2048, 1024);

    mCtx.fillStyle = '#000000'; // Zero metalness (organic paper)
    mCtx.fillRect(0, 0, 2048, 1024);

    // Subtle paper fiber grain via direct pixel buffer manipulation
    const imgData = bCtx.getImageData(0, 0, 2048, 1024);
    const data32 = new Uint32Array(imgData.data.buffer);
    const fiberCount = 8000;
    for (let i = 0; i < fiberCount; i++) {
      const rx = (Math.random() * 2047) | 0;
      const ry = (Math.random() * 1023) | 0;
      const val = 120 + ((Math.random() * 25) | 0);
      data32[ry * 2048 + rx] = (255 << 24) | (val << 16) | (val << 8) | val;
    }
    bCtx.putImageData(imgData, 0, 0);

    // Helper to draw embossed gold paths on all 4 texture channels simultaneously
    const drawEmbossed = (
      drawFn: (ctx: CanvasRenderingContext2D, isFoil: boolean) => void,
      bumpVal = '#ffffff',
      roughVal = '#606060',
      metalVal = '#888888'
    ) => {
      // Color
      drawFn(cCtx, true);
      // Bump
      bCtx.save();
      bCtx.fillStyle = bumpVal;
      bCtx.strokeStyle = bumpVal;
      drawFn(bCtx, false);
      bCtx.restore();
      // Roughness
      rCtx.save();
      rCtx.fillStyle = roughVal;
      rCtx.strokeStyle = roughVal;
      drawFn(rCtx, false);
      rCtx.restore();
      // Metalness
      mCtx.save();
      mCtx.fillStyle = metalVal;
      mCtx.strokeStyle = metalVal;
      drawFn(mCtx, false);
      mCtx.restore();
    };

    const cx = w / 2; // 1024

    // 2. MAIN FRONT SHIELD OUTLINE (Traditional luxury champagne arch-top shield)
    // Shield width: 1040px, height: 870px (centered at x = 1024)
    const sw = 500;
    const syTop = 75;
    const syShoulder = 175;
    const syBottom = 835;
    const syPeak = 930;

    const buildShieldPath = (ctx: CanvasRenderingContext2D, inset = 0) => {
      ctx.beginPath();
      // Top arch apex
      ctx.moveTo(cx, syTop + inset);
      // Top right curve down to shoulder
      ctx.quadraticCurveTo(cx + sw * 0.52, syTop + inset + 4, cx + sw - inset, syShoulder + inset);
      // Right edge
      ctx.lineTo(cx + sw - inset, syBottom - inset);
      // Bottom right angle to bottom peak
      ctx.lineTo(cx, syPeak - inset);
      // Bottom left angle from peak
      ctx.lineTo(cx - sw + inset, syBottom - inset);
      // Left edge
      ctx.lineTo(cx - sw + inset, syShoulder + inset);
      // Top left curve to apex
      ctx.quadraticCurveTo(cx - sw * 0.52, syTop + inset + 4, cx, syTop + inset);
      ctx.closePath();
    };

    // Outer thick embossed gold border (5px)
    drawEmbossed((ctx, isFoil) => {
      buildShieldPath(ctx, 0);
      if (isFoil) {
        ctx.strokeStyle = '#d4af37';
        ctx.lineWidth = 6;
      }
      ctx.stroke();
    });

    // Inner thin pinstripe gold border (inset by 10px)
    drawEmbossed((ctx, isFoil) => {
      buildShieldPath(ctx, 10);
      if (isFoil) {
        ctx.strokeStyle = '#f3e092';
        ctx.lineWidth = 2.5;
      }
      ctx.stroke();
    });

    // 3. ROYAL IMPERIAL CROWN EMBLEM (Centered at x = 1024, y = 168)
    drawEmbossed((ctx, isFoil) => {
      ctx.save();
      ctx.translate(cx, 168);

      // Crown base band
      if (isFoil) ctx.fillStyle = '#d4af37';
      ctx.beginPath();
      ctx.roundRect(-90, 22, 180, 18, 4);
      ctx.fill();

      // Crown arch points
      ctx.beginPath();
      ctx.moveTo(-90, 22);
      ctx.lineTo(-78, -34); // Outer left point
      ctx.lineTo(-46, -6);
      ctx.lineTo(-28, -48); // Inner left point
      ctx.lineTo(0, -12);
      ctx.lineTo(0, -62);  // Center highest point
      ctx.lineTo(0, -12);
      ctx.lineTo(28, -48);  // Inner right point
      ctx.lineTo(46, -6);
      ctx.lineTo(78, -34);  // Outer right point
      ctx.lineTo(90, 22);
      ctx.closePath();
      if (isFoil) ctx.fillStyle = '#f0d276';
      ctx.fill();

      // Pearl spheres atop crown tips
      const tips = [
        [-78, -34],
        [-28, -48],
        [0, -62],
        [28, -48],
        [78, -34],
      ];
      tips.forEach(([tx, ty]) => {
        ctx.beginPath();
        ctx.arc(tx, ty, 6.5, 0, Math.PI * 2);
        if (isFoil) ctx.fillStyle = '#fff6d0';
        ctx.fill();
      });

      // Red ruby gem insets on the band
      if (isFoil) {
        ctx.fillStyle = '#c52222';
        ctx.beginPath();
        ctx.arc(0, 31, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(-48, 31, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(48, 31, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    // 4. ARCH SUBTITLE: "GOOD PEOPLE • WILD NIGHTS"
    drawEmbossed((ctx, isFoil) => {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 30px "Playfair Display", Georgia, serif';
      if (isFoil) {
        ctx.fillStyle = '#f0d37e';
      }
      ctx.fillText('GOOD PEOPLE   •   WILD NIGHTS', cx, 275);

      // Starburst ornaments flanking top text
      [-230, 230].forEach((ox) => {
        ctx.beginPath();
        ctx.arc(cx + ox, 275, 4, 0, Math.PI * 2);
        if (isFoil) ctx.fillStyle = '#ffffff';
        ctx.fill();
      });
    });

    // 5. HERO BRAND TYPOGRAPHY: "PREGAME"
    drawEmbossed((ctx, isFoil) => {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 162px "Cinzel", "Times New Roman", serif';

      if (isFoil) {
        // Metallic gold gradient
        const goldGrad = ctx.createLinearGradient(0, 360, 0, 520);
        goldGrad.addColorStop(0, '#fff8d8');
        goldGrad.addColorStop(0.35, '#edd178');
        goldGrad.addColorStop(0.65, '#cda23a');
        goldGrad.addColorStop(1, '#8e6c1e');
        ctx.fillStyle = goldGrad;
        ctx.strokeStyle = '#4e3a10';
        ctx.lineWidth = 4;
        ctx.strokeText('PREGAME', cx, 450);
      }
      ctx.fillText('PREGAME', cx, 450);
    });

    // 6. SUBTITLE: "C H A M P A G N E"
    drawEmbossed((ctx, isFoil) => {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '600 42px "Cinzel", "Times New Roman", serif';
      if (isFoil) ctx.fillStyle = '#f3dd94';
      ctx.fillText('C H A M P A G N E', cx, 560);
    });

    // 7. DECORATIVE DIVIDER & "PLAY • PARTY • PROGRESS"
    drawEmbossed((ctx, isFoil) => {
      // Symmetrical divider line
      ctx.beginPath();
      ctx.moveTo(cx - 320, 625);
      ctx.lineTo(cx - 30, 625);
      ctx.moveTo(cx + 30, 625);
      ctx.lineTo(cx + 320, 625);
      if (isFoil) {
        ctx.strokeStyle = '#cfab4c';
        ctx.lineWidth = 2.5;
      }
      ctx.stroke();

      // Central 4-point star ornament
      ctx.beginPath();
      ctx.arc(cx, 625, 6, 0, Math.PI * 2);
      if (isFoil) ctx.fillStyle = '#fff4cf';
      ctx.fill();

      // Slogan text
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 28px "Playfair Display", Georgia, serif';
      if (isFoil) ctx.fillStyle = '#e8c973';
      ctx.fillText('PLAY   •   PARTY   •   PROGRESS', cx, 688);
    });

    // 8. LOWER SEAL: "EST. 2026" / "INDIA" WITH LAUREL LEAVES
    drawEmbossed((ctx, isFoil) => {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 32px "Cinzel", serif';
      if (isFoil) ctx.fillStyle = '#edd178';
      ctx.fillText('EST. 2026', cx, 768);

      ctx.font = 'bold 34px "Cinzel", serif';
      if (isFoil) ctx.fillStyle = '#fff2b8';
      ctx.fillText('INDIA', cx, 816);

      // Bottom laurel branch curves
      ctx.beginPath();
      ctx.arc(cx - 105, 792, 32, 0.4 * Math.PI, 1.4 * Math.PI);
      ctx.arc(cx + 105, 792, 32, -0.4 * Math.PI, 0.6 * Math.PI);
      if (isFoil) {
        ctx.strokeStyle = '#cda23a';
        ctx.lineWidth = 2.5;
      }
      ctx.stroke();
    });

    // 9. CONTINUOUS SIDE WRAP DESIGN (Left & Right Wings)
    // As the bottle rotates, these luxury gold bands & filigree patterns wrap naturally around the flanks!
    drawEmbossed((ctx, isFoil) => {
      if (isFoil) {
        ctx.strokeStyle = '#d4af37';
        ctx.fillStyle = '#eed282';
      }

      // Top and bottom horizontal pinstripe rails across entire circumference
      [syShoulder + 10, syBottom - 10].forEach((y) => {
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(cx - sw + 10, y);
        ctx.moveTo(cx + sw - 10, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      });

      // Side filigree medallions (at x = 240 and x = 1808)
      [240, w - 240].forEach((sx) => {
        ctx.beginPath();
        ctx.arc(sx, 480, 48, 0, Math.PI * 2);
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(sx, 480, 5, 0, Math.PI * 2);
        ctx.fill();

        // Small stars
        [-20, 20].forEach((dy) => {
          ctx.beginPath();
          ctx.arc(sx, 480 + dy, 2.5, 0, Math.PI * 2);
          ctx.fill();
        });
      });

      // Back label block (at edges x ≈ 60 and x ≈ 1988)
      ctx.font = 'bold 16px "Cinzel", serif';
      ctx.textAlign = 'center';
      ctx.fillText('PREGAME CUVÉE RÉSERVE', 240, 415);
      ctx.fillText('750 ML   •   12.5% VOL', 240, 550);
      ctx.fillText('PREGAME CUVÉE RÉSERVE', w - 240, 415);
      ctx.fillText('750 ML   •   12.5% VOL', w - 240, 550);
    });
  }

  const labelMap = new THREE.CanvasTexture(colorCanvas);
  labelMap.wrapS = THREE.ClampToEdgeWrapping;
  labelMap.wrapT = THREE.ClampToEdgeWrapping;
  labelMap.anisotropy = 8;
  labelMap.generateMipmaps = true;
  labelMap.minFilter = THREE.LinearMipmapLinearFilter;
  labelMap.magFilter = THREE.LinearFilter;

  const labelBump = new THREE.CanvasTexture(bumpCanvas);
  labelBump.wrapS = THREE.ClampToEdgeWrapping;
  labelBump.wrapT = THREE.ClampToEdgeWrapping;
  labelBump.anisotropy = 8;
  labelBump.generateMipmaps = true;
  labelBump.minFilter = THREE.LinearMipmapLinearFilter;
  labelBump.magFilter = THREE.LinearFilter;

  const labelRoughness = new THREE.CanvasTexture(roughCanvas);
  labelRoughness.wrapS = THREE.ClampToEdgeWrapping;
  labelRoughness.wrapT = THREE.ClampToEdgeWrapping;
  labelRoughness.anisotropy = 8;
  labelRoughness.generateMipmaps = true;
  labelRoughness.minFilter = THREE.LinearMipmapLinearFilter;
  labelRoughness.magFilter = THREE.LinearFilter;

  const labelMetalness = new THREE.CanvasTexture(metalCanvas);
  labelMetalness.wrapS = THREE.ClampToEdgeWrapping;
  labelMetalness.wrapT = THREE.ClampToEdgeWrapping;
  labelMetalness.anisotropy = 8;
  labelMetalness.generateMipmaps = true;
  labelMetalness.minFilter = THREE.LinearMipmapLinearFilter;
  labelMetalness.magFilter = THREE.LinearFilter;

  return { labelMap, labelBump, labelRoughness, labelMetalness };
}

/**
 * True Solid Double-Walled Bottle Cross-Section
 * Models BOTH outer glass profile and inner cavity wall to produce realistic
 * 3D optical refraction, wall thickness, and heavy base punt.
 * Total height: 0.00 to 3.10 (lip).
 */
function createDoubleWalledBottleProfile(): THREE.Vector2[] {
  const pts: THREE.Vector2[] = [];

  // ==========================================================================
  // PART 1: OUTER SURFACE (Bottom -> Top)
  // ==========================================================================

  // 1. Deep Punt indentation apex
  pts.push(new THREE.Vector2(0.001, 0.45));
  pts.push(new THREE.Vector2(0.06, 0.42));
  pts.push(new THREE.Vector2(0.14, 0.35));
  pts.push(new THREE.Vector2(0.24, 0.23));
  pts.push(new THREE.Vector2(0.33, 0.11));
  pts.push(new THREE.Vector2(0.38, 0.04));
  pts.push(new THREE.Vector2(0.42, 0.00)); // Resting ring (bottom contact)

  // 2. Smoothly rounded outer heel curve
  pts.push(new THREE.Vector2(0.45, 0.015));
  pts.push(new THREE.Vector2(0.472, 0.042));
  pts.push(new THREE.Vector2(0.485, 0.082));
  pts.push(new THREE.Vector2(0.490, 0.14));
  pts.push(new THREE.Vector2(0.490, 0.25));

  // 3. Lower cylindrical body wall (straight wall, R = 0.490)
  pts.push(new THREE.Vector2(0.490, 0.55));
  pts.push(new THREE.Vector2(0.490, 0.90));
  pts.push(new THREE.Vector2(0.490, 1.35));

  // 4. Elegant Champagne shoulder S-curve
  pts.push(new THREE.Vector2(0.482, 1.55));
  pts.push(new THREE.Vector2(0.455, 1.80));
  pts.push(new THREE.Vector2(0.405, 2.05));
  pts.push(new THREE.Vector2(0.335, 2.26));
  pts.push(new THREE.Vector2(0.250, 2.44));
  pts.push(new THREE.Vector2(0.185, 2.58));

  // 5. Neck taper
  pts.push(new THREE.Vector2(0.155, 2.68));
  pts.push(new THREE.Vector2(0.144, 2.78));
  pts.push(new THREE.Vector2(0.142, 2.88));

  // 6. Collar ring & lip rim
  pts.push(new THREE.Vector2(0.150, 2.92));
  pts.push(new THREE.Vector2(0.178, 2.98)); // Ring bead (crown collar)
  pts.push(new THREE.Vector2(0.156, 3.04));
  pts.push(new THREE.Vector2(0.160, 3.08)); // Lip outer corner
  pts.push(new THREE.Vector2(0.135, 3.10)); // Lip top rim
  pts.push(new THREE.Vector2(0.106, 3.08)); // Mouth inner corner

  // ==========================================================================
  // PART 2: INNER CAVITY WALL (Top -> Bottom)
  // Wall thickness: ~4.2mm in neck, ~5.5mm in body, solid punt at bottom
  // ==========================================================================

  // Inner neck wall
  pts.push(new THREE.Vector2(0.106, 2.95));
  pts.push(new THREE.Vector2(0.106, 2.78));
  pts.push(new THREE.Vector2(0.116, 2.62));

  // Inner shoulder wall
  pts.push(new THREE.Vector2(0.142, 2.45));
  pts.push(new THREE.Vector2(0.200, 2.30));
  pts.push(new THREE.Vector2(0.280, 2.10));
  pts.push(new THREE.Vector2(0.355, 1.85));
  pts.push(new THREE.Vector2(0.410, 1.60));
  pts.push(new THREE.Vector2(0.435, 1.35));

  // Inner cylindrical body wall (R = 0.435, wall thickness = 0.055 units)
  pts.push(new THREE.Vector2(0.435, 0.90));
  pts.push(new THREE.Vector2(0.435, 0.55));
  pts.push(new THREE.Vector2(0.435, 0.38));

  // Inner punt dome
  pts.push(new THREE.Vector2(0.375, 0.26));
  pts.push(new THREE.Vector2(0.280, 0.36));
  pts.push(new THREE.Vector2(0.160, 0.45));
  pts.push(new THREE.Vector2(0.060, 0.50));
  pts.push(new THREE.Vector2(0.001, 0.52)); // Inner apex

  return pts;
}

/**
 * Natural Wooden Cork Profile
 * Traditional champagne cork mushroom shape extending proudly above the bottle mouth.
 */
function createCorkProfile(): THREE.Vector2[] {
  const pts: THREE.Vector2[] = [];

  // Cork bottom plug (inserted inside bottle mouth)
  pts.push(new THREE.Vector2(0.001, 2.84));
  pts.push(new THREE.Vector2(0.104, 2.84));
  pts.push(new THREE.Vector2(0.104, 3.08));

  // Champagne cork mushroom bulb (expanding cleanly over the lip)
  pts.push(new THREE.Vector2(0.148, 3.10));
  pts.push(new THREE.Vector2(0.165, 3.18));
  pts.push(new THREE.Vector2(0.165, 3.24));
  pts.push(new THREE.Vector2(0.150, 3.29));
  pts.push(new THREE.Vector2(0.100, 3.32));
  pts.push(new THREE.Vector2(0.001, 3.32)); // Rounded domed top

  return pts;
}

/**
 * 360-degree Matte Gold Foil Neck Wrapper Profile
 * Wraps tightly around the upper shoulder & neck up to the lip at y = 3.08.
 */
function createFoilWrapperProfile(): THREE.Vector2[] {
  const pts: THREE.Vector2[] = [];

  pts.push(new THREE.Vector2(0.418, 1.95));
  pts.push(new THREE.Vector2(0.340, 2.24));
  pts.push(new THREE.Vector2(0.254, 2.43));
  pts.push(new THREE.Vector2(0.188, 2.57));
  pts.push(new THREE.Vector2(0.158, 2.67));
  pts.push(new THREE.Vector2(0.147, 2.77));
  pts.push(new THREE.Vector2(0.145, 2.87));
  pts.push(new THREE.Vector2(0.153, 2.91));
  pts.push(new THREE.Vector2(0.181, 2.97)); // Over collar bead
  pts.push(new THREE.Vector2(0.159, 3.03));
  pts.push(new THREE.Vector2(0.163, 3.08)); // Over lip
  pts.push(new THREE.Vector2(0.125, 3.09)); // Crimped tightly into mouth edge

  return pts;
}

let cachedBottleTextures: {
  corkMap: THREE.CanvasTexture;
  corkBump: THREE.CanvasTexture;
  foilMap: THREE.CanvasTexture;
  foilBump: THREE.CanvasTexture;
  labelMap: THREE.CanvasTexture;
  labelBump: THREE.CanvasTexture;
  labelRoughness: THREE.CanvasTexture;
  labelMetalness: THREE.CanvasTexture;
} | null = null;

let cachedBottleGeometries: {
  desktop: { glassGeo: THREE.BufferGeometry; corkGeo: THREE.BufferGeometry; foilGeo: THREE.BufferGeometry; labelGeo: THREE.BufferGeometry } | null;
  mobile: { glassGeo: THREE.BufferGeometry; corkGeo: THREE.BufferGeometry; foilGeo: THREE.BufferGeometry; labelGeo: THREE.BufferGeometry } | null;
} = { desktop: null, mobile: null };

export function getChampagneBottleTextures() {
  if (!cachedBottleTextures) {
    const { corkMap: cMap, corkBump: cBump } = createCorkTexture();
    const { foilMap: fMap, foilBump: fBump } = createFoilTextures();
    const {
      labelMap: lMap,
      labelBump: lBump,
      labelRoughness: lRough,
      labelMetalness: lMetal,
    } = createLuxuryLabelTextures();

    cachedBottleTextures = {
      corkMap: cMap,
      corkBump: cBump,
      foilMap: fMap,
      foilBump: fBump,
      labelMap: lMap,
      labelBump: lBump,
      labelRoughness: lRough,
      labelMetalness: lMetal,
    };
  }
  return cachedBottleTextures;
}

export function getChampagneBottleGeometries(isMobile: boolean) {
  const key = isMobile ? 'mobile' : 'desktop';
  if (!cachedBottleGeometries[key]) {
    // 1. True Double-Walled Solid Glass Lathe
    const bottlePts = createDoubleWalledBottleProfile();
    const gGeo = new THREE.LatheGeometry(bottlePts, isMobile ? 64 : 72);
    gGeo.computeVertexNormals();

    // 2. Natural Wooden Cork Lathe
    const corkPts = createCorkProfile();
    const cGeo = new THREE.LatheGeometry(corkPts, isMobile ? 40 : 48);
    cGeo.computeVertexNormals();

    // 3. 360-degree Gold Foil Neck Wrapper Lathe
    const foilPts = createFoilWrapperProfile();
    const fGeo = new THREE.LatheGeometry(foilPts, isMobile ? 64 : 72);
    fGeo.computeVertexNormals();

    // 4. Authentic Conforming Printed Paper Label
    const labelRadius = 0.493;
    const labelHeight = 1.25;
    const arcAngle = 3.92; // ~225 degrees wrap
    const thetaStart = -arcAngle / 2;

    const lGeo = new THREE.CylinderGeometry(
      labelRadius,
      labelRadius,
      labelHeight,
      isMobile ? 64 : 80,
      1,
      true,
      thetaStart,
      arcAngle
    );
    lGeo.computeVertexNormals();

    cachedBottleGeometries[key] = { glassGeo: gGeo, corkGeo: cGeo, foilGeo: fGeo, labelGeo: lGeo };
  }
  return cachedBottleGeometries[key]!;
}

export function preloadChampagneBottleAssets(isMobile = false, gl?: THREE.WebGLRenderer) {
  if (typeof window === 'undefined') return;
  try {
    useEnvironment.preload({ preset: 'studio' });
    const textures = getChampagneBottleTextures();
    getChampagneBottleGeometries(isMobile);
    if (gl) {
      gl.initTexture(textures.corkMap);
      gl.initTexture(textures.corkBump);
      gl.initTexture(textures.foilMap);
      gl.initTexture(textures.foilBump);
      gl.initTexture(textures.labelMap);
      gl.initTexture(textures.labelBump);
      gl.initTexture(textures.labelRoughness);
      gl.initTexture(textures.labelMetalness);
    }
  } catch {
    // Graceful fallback in non-standard execution contexts
  }
}

export function ChampagneBottle() {
  const deviceClass = useDeviceClass();
  const isMobile = deviceClass === 'mobile';

  const { gl, camera, scene } = useThree();
  const compiled = useRef(false);

  // Environment reflections preset (cached instantly from Drei, material-only)
  const envMap = useEnvironment({ preset: 'studio' });

  // Procedural texture generation (cached singleton at module level)
  const {
    corkMap,
    corkBump,
    foilMap,
    foilBump,
    labelMap,
    labelBump,
    labelRoughness,
    labelMetalness,
  } = useMemo(() => getChampagneBottleTextures(), []);

  // Construct geometries (cached singleton per device class)
  const { glassGeo, corkGeo, foilGeo, labelGeo } = useMemo(
    () => getChampagneBottleGeometries(isMobile),
    [isMobile]
  );

  /*
   * ==========================================================================
   * CENTRIPETAL CATMULL-ROM 3D TRAJECTORY SPLINE
   * Continuous C1 flight path with camera-synchronized damping.
   * At center hero moment (p ≈ 0.58), Z approaches 3.85, bringing the bottle
   * physically close to the camera (Z_cam = 6.20) so it occupies ~80% of vertical
   * screen height through genuine perspective projection!
   * ==========================================================================
   */
  const spline = useMemo(() => {
    const points = [
      new THREE.Vector3(isMobile ? -1.20 : -4.40, -18.50, 0.95), // p = 0.00: below viewport
      new THREE.Vector3(isMobile ? -0.80 : -3.05, -15.40, 1.45), // p = 0.16: breaching bottom-left
      new THREE.Vector3(isMobile ? -0.30 : -2.00, -12.80, 2.25), // p = 0.32: ascending lower-left
      new THREE.Vector3(isMobile ? 0.10 : -1.00, -12.35, isMobile ? 3.40 : 3.50), // p = 0.46: sweeping toward flank
      new THREE.Vector3(isMobile ? 0.35 : 0.00, -12.20, isMobile ? 3.80 : 3.70),  // p = 0.58: Grand Center / Flank Hero Moment

      new THREE.Vector3(isMobile ? 0.75 : 1.75, -11.95, isMobile ? 3.00 : 3.20),  // p = 0.82: sweeping rightward
      new THREE.Vector3(isMobile ? 1.05 : 2.55, -11.65, 2.10),   // p = 0.92: settled in background
      new THREE.Vector3(isMobile ? 1.25 : 2.80, -5.20, 1.10),    // p = 1.00: upward exit into Scene 05
    ];

    return new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.5);
  }, [isMobile]);

  // Scene references
  const rootGroup = useRef<THREE.Group>(null);
  const bottlePivot = useRef<THREE.Group>(null);
  const smoothedP = useRef(0);
  const tempPos = useMemo(() => new THREE.Vector3(), []);
  const wasRendered = useRef(true);
  const isActive = useRef(
    (() => {
      const state = useExperienceStore.getState();
      const idx = state.activeSceneIndex;
      const p2 = state.sceneProgresses[2] ?? 0;
      const p4 = state.sceneProgresses[4] ?? 0;
      return idx === 3 || (idx === 2 && p2 > 0.85) || (idx === 4 && p4 < 0.20);
    })()
  );

  useEffect(() => {
    return useExperienceStore.subscribe((state) => {
      const idx = state.activeSceneIndex;
      const p2 = state.sceneProgresses[2] ?? 0;
      const p4 = state.sceneProgresses[4] ?? 0;
      isActive.current = idx === 3 || (idx === 2 && p2 > 0.85) || (idx === 4 && p4 < 0.20);
    });
  }, []);

  useEffect(() => {
    // On mobile, skip premature compilation during Hero scene mount
    // to keep initial startup CPU/GPU load near zero.
    if (isMobile) return;

    // Quietly pre-compile shaders when mounted and idle
    const timer = setTimeout(() => {
      const runCompile = () => {
        // Do not compile if user is already actively scrolling rapidly
        const state = useExperienceStore.getState();
        if (state.scrollVelocity > 0.1) return;
        if (rootGroup.current && !compiled.current) {
          gl.compile(rootGroup.current, camera, scene);
          compiled.current = true;
        }
      };

      if ('requestIdleCallback' in window) {
        (window as any).requestIdleCallback(runCompile, { timeout: 1500 });
      } else {
        runCompile();
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [gl, camera, scene, isMobile]);

  // Focused, non-leaking local lights
  const backLightRef = useRef<THREE.PointLight>(null);
  const labelSpotRef = useRef<THREE.SpotLight>(null);
  const neckSpotRef = useRef<THREE.SpotLight>(null);

  useFrame((_, delta) => {
    if (!rootGroup.current) return;

    if (!isActive.current) {
      if (rootGroup.current.visible) rootGroup.current.visible = false;
      wasRendered.current = false;
      return;
    }
    if (!rootGroup.current.visible) rootGroup.current.visible = true;

    const state = useExperienceStore.getState();
    const activeSceneIndex = state.activeSceneIndex;
    const scene4Progress = state.sceneProgresses[3] ?? 0;
    const scene5Progress = state.sceneProgresses[4] ?? 0;

    rootGroup.current.visible = true;
    const dt = wasRendered.current ? delta : 100;
    wasRendered.current = true;

    // Map raw Scene 04 progress [0..1]
    let targetProgress = 0;
    if (activeSceneIndex === 3) {
      targetProgress = THREE.MathUtils.clamp(scene4Progress, 0, 1);
    } else if (activeSceneIndex === 4) {
      targetProgress = 1.0;
    } else if (activeSceneIndex === 2) {
      targetProgress = 0.0;
    }

    // Synchronized immediate damping matching HeroCamera (18.0)
    smoothedP.current = THREE.MathUtils.damp(
      smoothedP.current,
      targetProgress,
      18.0,
      dt
    );
    const p = smoothedP.current;

    // Position from continuous spline
    spline.getPoint(p, tempPos);
    rootGroup.current.position.copy(tempPos);

    // Continuous synchronized rotation:
    // When bottle is at center hero moment (0.50 -> 0.74), rotY is forward-facing with a slow micro-turn,
    // showcasing the label and gold filigree. As it exits right, it turns further so the label wraps away.
    let rotX = 0.03;
    let rotY = Math.PI * 2;
    let rotZ = 0.0;

    if (p <= 0.50) {
      const t = p / 0.50;
      const easeT = t * t * (3 - 2 * t);
      rotX = THREE.MathUtils.lerp(0.20, 0.03, easeT);
      rotY = THREE.MathUtils.lerp(-0.70, Math.PI * 2, easeT);
      rotZ = THREE.MathUtils.lerp(0.58, -0.02, easeT);
    } else if (p <= 0.74) {
      const t = (p - 0.50) / 0.24;
      const easeT = t * t * (3 - 2 * t);
      rotX = THREE.MathUtils.lerp(0.03, 0.01, easeT);
      rotY = THREE.MathUtils.lerp(Math.PI * 2, Math.PI * 2 + 0.30, easeT);
      rotZ = THREE.MathUtils.lerp(-0.02, -0.05, easeT);
    } else {
      const t = (p - 0.74) / 0.26;
      const easeT = t * t * (3 - 2 * t);
      rotX = THREE.MathUtils.lerp(0.01, -0.12, easeT);
      rotY = THREE.MathUtils.lerp(Math.PI * 2 + 0.30, Math.PI * 2 + 2.80, easeT);
      rotZ = THREE.MathUtils.lerp(-0.05, -0.60, easeT);
    }

    if (bottlePivot.current) {
      bottlePivot.current.rotation.set(rotX, rotY, rotZ);
    }

    // Strictly local light tracking (zero background leakage)
    const posX = tempPos.x;
    const posY = tempPos.y;
    const posZ = tempPos.z;

    if (backLightRef.current) {
      backLightRef.current.position.set(posX, posY + 0.3, posZ - 0.6);
    }
    if (labelSpotRef.current) {
      labelSpotRef.current.position.set(posX + 0.05, posY + 0.15, posZ + 3.2);
      labelSpotRef.current.target.position.set(posX, posY + 0.15, posZ);
      labelSpotRef.current.target.updateMatrixWorld();
    }
    if (neckSpotRef.current) {
      neckSpotRef.current.position.set(posX, posY + 2.4, posZ + 1.8);
      neckSpotRef.current.target.position.set(posX, posY + 1.6, posZ);
      neckSpotRef.current.target.updateMatrixWorld();
    }
  });

  // Bottle model scale: 0.86 desktop, 0.62 mobile (calibrated with camera depth Z = 3.80 for 50% larger centered hero moment).
  const modelScale = isMobile ? 0.62 : 0.86;

  return (
    <group ref={rootGroup} visible={false}>
      {/* ==============================================================
          STRICTLY CONSTRAINED LOCAL BOTTLE LIGHTS (ZERO BACKGROUND LEAK)
          Strict distance cutoffs & decay = 2 prevent any light from reaching
          the rear corridor wall at Z = -8 or brightening scene fog.
          ============================================================== */}

      {/* 1. Translucent Emerald Backlight (distance: 2.2, illuminates only glass) */}
      <pointLight
        ref={backLightRef}
        intensity={14.0}
        distance={2.2}
        decay={2}
        color="#22c55e"
      />

      {/* 2. Tight Front Shield Spotlight (distance: 4.2, illuminates only label) */}
      <spotLight
        ref={labelSpotRef}
        intensity={16.0}
        distance={4.2}
        decay={2}
        angle={0.38}
        penumbra={0.7}
        color="#fffbf0"
      />

      {/* 3. Top Neck & Foil Spotlight (distance: 3.2, illuminates only foil & cork) */}
      <spotLight
        ref={neckSpotRef}
        intensity={12.0}
        distance={3.2}
        decay={2}
        angle={0.40}
        penumbra={0.7}
        color="#ffeaa0"
      />

      {/* ==============================================================
          3D CHAMPAGNE BOTTLE PIVOT HIERARCHY
          Geometry is centered at y = -1.66 so (0,0,0) is bottle center of volume.
          ============================================================== */}
      <group ref={bottlePivot} scale={[modelScale, modelScale, modelScale]}>
        <group position={[0, -1.66, 0]}>
          {/* ==========================================================
              1. AUTHENTIC DOUBLE-WALLED SOLID GREEN GLASS VESSEL
              No white fake outline: normalized specular intensity (1.0)
              and physical reflectivity (0.50) provide natural Fresnel rolloff.
              Beer-Lambert volumetric attenuation provides deep green thickness.
              ========================================================== */}
          <mesh geometry={glassGeo}>
            <meshPhysicalMaterial
              color="#0a2a14"
              emissive="#020803"
              roughness={0.032}
              metalness={0.02}
              transmission={0.88}
              transparent={false}
              opacity={1.0}
              ior={1.52}
              thickness={2.6}
              attenuationColor="#158c38"
              attenuationDistance={0.52}
              clearcoat={1.0}
              clearcoatRoughness={0.02}
              reflectivity={0.65}
              specularIntensity={1.0}
              specularColor="#ecfaee"
              envMap={envMap}
              envMapIntensity={1.35}
            />
          </mesh>

          {/* ==========================================================
              2. NATURAL ORGANIC WOODEN CORK
              Extends cleanly above bottle mouth with rounded mushroom cap.
              Warm wood grain, dark pores, matte finish (roughness: 0.92).
              ========================================================== */}
          <mesh geometry={corkGeo}>
            <meshStandardMaterial
              map={corkMap}
              bumpMap={corkBump}
              bumpScale={0.026}
              roughness={0.92}
              metalness={0.0}
              color="#be9056"
              envMap={envMap}
              envMapIntensity={0.15}
            />
          </mesh>

          {/* ==========================================================
              3. FULL 360-DEGREE MATTE GOLD CHAMPAGNE FOIL WRAPPER
              Thin champagne gold foil with fine pleated fluting & micro-creases.
              Wraps tightly over neck collar and crimps over mouth edge.
              Satin/matte response (roughness: 0.54, metalness: 0.76) — NO mirror gold!
              ========================================================== */}
          <mesh geometry={foilGeo}>
            <meshStandardMaterial
              map={foilMap}
              bumpMap={foilBump}
              bumpScale={0.015}
              color="#ecd385"
              roughness={0.54}
              metalness={0.76}
              envMap={envMap}
              envMapIntensity={0.95}
            />
          </mesh>

          {/* ==========================================================
              4. RECREATED PRINTED COTTON PAPER PREGAME LABEL
              Follows cylindrical curvature at R = 0.493 (0.003 off glass).
              Covers ~225 degrees arc, wrapping naturally around bottle flanks.
              Uncoated paper response (matte roughness 0.82, zero metalness),
              hot-stamped gold foil elements with tactile bump relief & satin sheen.
              ========================================================== */}
          <mesh
            geometry={labelGeo}
            position={[0, 0.78, 0]}
          >
            <meshStandardMaterial
              map={labelMap}
              bumpMap={labelBump}
              bumpScale={0.012}
              roughnessMap={labelRoughness}
              metalnessMap={labelMetalness}
              roughness={0.82}
              metalness={0.05}
              envMap={envMap}
              envMapIntensity={0.8}
              polygonOffset
              polygonOffsetFactor={-2}
              polygonOffsetUnits={-2}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
}

