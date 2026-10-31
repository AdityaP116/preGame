import { useEffect, useRef } from 'react';
import { useExperienceStore } from '../../store/useExperienceStore';

export interface HeroPortalCanvasProps {
  isHovered: boolean;
  isClicked: boolean;
  clickCoord: { x: number; y: number } | null;
  pointerPosRef: React.MutableRefObject<{ x: number; y: number }>;
  isVisible: boolean;
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

function drawPillPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}

export function HeroPortalCanvas({
  isHovered,
  isClicked,
  clickCoord,
  pointerPosRef,
  isVisible,
}: HeroPortalCanvasProps) {
  const formOpen = useExperienceStore((state) => state.formOpen);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    isHovered,
    isClicked,
    isVisible,
    energyIntensity: 0.55,
    refractionIntensity: 1.0,
    parallax: { x: 0, y: 0 },
    ripples: [] as Ripple[],
  });

  // Keep stateRef synchronised without triggering re-renders
  useEffect(() => {
    stateRef.current.isHovered = isHovered;
    stateRef.current.isClicked = isClicked;
    stateRef.current.isVisible = isVisible;
  }, [isHovered, isClicked, isVisible]);

  // Handle click ripple creation
  useEffect(() => {
    if (clickCoord) {
      stateRef.current.ripples.push({
        x: clickCoord.x,
        y: clickCoord.y,
        radius: 6,
        maxRadius: 260,
        alpha: 1.0,
      });
    }
  }, [clickCoord]);

  useEffect(() => {
    // Only run the heavy rendering loop when the canvas is actually visible and form is not open
    if (!isVisible || formOpen) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let time = 0;
    let frameCount = 0;

    let cssWidth = canvas.clientWidth || 260;
    let cssHeight = canvas.clientHeight || 56;
    let cachedDarkGrad: CanvasGradient | null = null;
    let cachedBevelGrad: CanvasGradient | null = null;
    let lastGradW = -1;
    let lastGradH = -1;

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0 && entry.contentRect.height > 0) {
          cssWidth = entry.contentRect.width;
          cssHeight = entry.contentRect.height;
        }
      }
    });
    resizeObserver.observe(canvas);

    const isMobileDevice = typeof window !== 'undefined' && window.innerWidth <= 768;

    const render = () => {
      const state = stateRef.current;

      // Cap mobile 2D canvas DPR at 1.5 to save 44% pixel fillrate
      const dpr = Math.min(window.devicePixelRatio || 1, isMobileDevice ? 1.5 : 2);

      if (cssWidth === 0 || cssHeight === 0) {
        animationFrameId = requestAnimationFrame(render);
        return;
      }

      // On mobile when idle (not hovered, not clicked, no active ripples),
      // render every 2nd frame to cut CPU load by 50% while preserving fluid ambient motion
      frameCount++;
      const isIdle = !state.isHovered && !state.isClicked && state.ripples.length === 0;
      if (isMobileDevice && isIdle && frameCount % 2 !== 0) {
        animationFrameId = requestAnimationFrame(render);
        return;
      }

      const targetWidth = Math.round(cssWidth * dpr);
      const targetHeight = Math.round(cssHeight * dpr);

      if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        cachedDarkGrad = null;
        cachedBevelGrad = null;
      }

      // Dynamic motion timing (scale step if running every 2nd frame when idle)
      const speedMultiplier = isMobileDevice && isIdle ? 2.0 : 1.0;
      const targetSpeed = (state.isClicked ? 0.038 : state.isHovered ? 0.024 : 0.013) * speedMultiplier;
      time += targetSpeed;

      const targetEnergy = state.isClicked ? 1.45 : state.isHovered ? 1.05 : 0.62;
      state.energyIntensity += (targetEnergy - state.energyIntensity) * 0.08;

      const targetRefract = state.isHovered ? 1.5 : 1.0;
      state.refractionIntensity += (targetRefract - state.refractionIntensity) * 0.07;

      const targetParallaxX = (pointerPosRef.current.x - 0.5) * 22;
      const targetParallaxY = (pointerPosRef.current.y - 0.5) * 12;
      state.parallax.x += (targetParallaxX - state.parallax.x) * 0.09;
      state.parallax.y += (targetParallaxY - state.parallax.y) * 0.09;

      ctx.save();
      ctx.scale(dpr, dpr);

      const width = cssWidth;
      const height = cssHeight;
      const cx = width / 2;
      const cy = height / 2;
      const pillRadius = height / 2;

      // Strict clipping inside capsule pill
      ctx.beginPath();
      drawPillPath(ctx, 0, 0, width, height, pillRadius);
      ctx.clip();

      ctx.clearRect(0, 0, width, height);

      // Layer 1: Multi-stop rich obsidian-crimson depth foundation (cached)
      if (!cachedDarkGrad || lastGradW !== width || lastGradH !== height) {
        cachedDarkGrad = ctx.createLinearGradient(0, 0, width, height);
        cachedDarkGrad.addColorStop(0, 'rgba(32, 6, 8, 0.42)');
        cachedDarkGrad.addColorStop(0.35, 'rgba(18, 5, 8, 0.55)');
        cachedDarkGrad.addColorStop(0.7, 'rgba(8, 4, 6, 0.68)');
        cachedDarkGrad.addColorStop(1, 'rgba(2, 1, 3, 0.82)');
        lastGradW = width;
        lastGradH = height;
      }
      ctx.fillStyle = cachedDarkGrad;
      ctx.fillRect(0, 0, width, height);

      // Layer 2: Caustic refraction fluid waves (Screen blend)
      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      // Wave 1: Upper undulating liquid band
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let x = 0; x <= width; x += 10) {
        const waveY =
          cy +
          Math.sin(x * 0.018 + time * 0.75) * 8 * state.refractionIntensity +
          Math.cos(x * 0.011 - time * 0.45) * 5 +
          state.parallax.y * 0.45;
        ctx.lineTo(x, waveY);
      }
      ctx.lineTo(width, height);
      ctx.closePath();

      const waveGradA = ctx.createLinearGradient(0, cy - 10, 0, height);
      waveGradA.addColorStop(0, `rgba(255, 60, 40, ${0.08 * state.refractionIntensity})`);
      waveGradA.addColorStop(0.5, `rgba(225, 6, 0, ${0.04 * state.refractionIntensity})`);
      waveGradA.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = waveGradA;
      ctx.fill();

      // Wave 2: Lower counter-wave
      ctx.beginPath();
      ctx.moveTo(0, 0);
      for (let x = 0; x <= width; x += 10) {
        const waveY =
          cy - 4 +
          Math.sin(x * 0.024 - time * 0.65 + 2.1) * 7 * state.refractionIntensity +
          Math.cos(x * 0.016 + time * 0.38) * 4 -
          state.parallax.y * 0.35;
        ctx.lineTo(x, waveY);
      }
      ctx.lineTo(width, 0);
      ctx.closePath();

      const waveGradB = ctx.createLinearGradient(0, 0, 0, cy + 10);
      waveGradB.addColorStop(0, 'rgba(0, 0, 0, 0)');
      waveGradB.addColorStop(1, `rgba(255, 80, 50, ${0.06 * state.refractionIntensity})`);
      ctx.fillStyle = waveGradB;
      ctx.fill();

      // Layer 3: Vibrant Crimson Plasma Energy Flow
      const orbitRx = Math.max(30, cx - 45);
      const orbitRy = Math.max(14, cy - 16);

      const pulseAngle = time * 0.6;
      const p1x = cx + Math.cos(pulseAngle) * orbitRx + state.parallax.x;
      const p1y = cy + Math.sin(pulseAngle) * orbitRy + state.parallax.y;

      const p2Angle = pulseAngle + Math.PI * 0.92;
      const p2x = cx + Math.cos(p2Angle) * orbitRx + state.parallax.x;
      const p2y = cy + Math.sin(p2Angle) * orbitRy + state.parallax.y;

      // Soft circulating plasma trail (optimized steps on mobile)
      const trailSteps = isMobileDevice ? (isIdle ? 4 : 8) : 16;
      for (let s = 0; s < trailSteps; s++) {
        const f = s / trailSteps;
        const segAngle = pulseAngle - f * 1.6;
        const sx = cx + Math.cos(segAngle) * orbitRx + state.parallax.x;
        const sy = cy + Math.sin(segAngle) * orbitRy + state.parallax.y;
        const alpha = (1 - f) * 0.42 * state.energyIntensity;
        const radius = (1 - f * 0.4) * 36;

        const trailGrad = ctx.createRadialGradient(sx, sy, 0, sx, sy, radius);
        trailGrad.addColorStop(0, `rgba(255, 60, 40, ${alpha})`);
        trailGrad.addColorStop(0.4, `rgba(225, 10, 0, ${alpha * 0.75})`);
        trailGrad.addColorStop(0.8, `rgba(140, 0, 0, ${alpha * 0.25})`);
        trailGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

        ctx.fillStyle = trailGrad;
        ctx.beginPath();
        ctx.arc(sx, sy, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Primary Rich Energy Core (Warm Ruby + Crimson)
      const p1Grad = ctx.createRadialGradient(p1x, p1y, 0, p1x, p1y, 64);
      p1Grad.addColorStop(0, `rgba(255, 85, 60, ${0.85 * state.energyIntensity})`);
      p1Grad.addColorStop(0.28, `rgba(235, 15, 0, ${0.62 * state.energyIntensity})`);
      p1Grad.addColorStop(0.65, `rgba(160, 0, 0, ${0.28 * state.energyIntensity})`);
      p1Grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = p1Grad;
      ctx.beginPath();
      ctx.arc(p1x, p1y, 64, 0, Math.PI * 2);
      ctx.fill();

      // Secondary Energy Harmonic
      const p2Grad = ctx.createRadialGradient(p2x, p2y, 0, p2x, p2y, 48);
      p2Grad.addColorStop(0, `rgba(255, 70, 45, ${0.58 * state.energyIntensity})`);
      p2Grad.addColorStop(0.35, `rgba(225, 12, 0, ${0.35 * state.energyIntensity})`);
      p2Grad.addColorStop(0.75, `rgba(130, 0, 0, ${0.12 * state.energyIntensity})`);
      p2Grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = p2Grad;
      ctx.beginPath();
      ctx.arc(p2x, p2y, 48, 0, Math.PI * 2);
      ctx.fill();

      // Layer 4: Specular Sheen & Light Sweep across glass surface
      const sheenCycle = (time * 0.095) % 2.6 - 0.8;
      const sheenCenterX = sheenCycle * width;
      const sheenWidth = 110;
      const sheenGrad = ctx.createLinearGradient(
        sheenCenterX - sheenWidth / 2,
        0,
        sheenCenterX + sheenWidth / 2,
        height
      );
      const sheenAlpha = state.isHovered ? 0.22 : 0.11;
      sheenGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      sheenGrad.addColorStop(0.46, `rgba(255, 255, 255, ${sheenAlpha * 0.8})`);
      sheenGrad.addColorStop(0.5, `rgba(255, 255, 255, ${sheenAlpha * 1.3})`);
      sheenGrad.addColorStop(0.54, `rgba(255, 255, 255, ${sheenAlpha * 0.8})`);
      sheenGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = sheenGrad;
      ctx.fillRect(0, 0, width, height);

      // Layer 5: Dynamic Click Shockwave & Ripple
      const ripples = state.ripples;
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rip = ripples[i];
        rip.radius += (rip.maxRadius - rip.radius) * 0.12 + 3.2;
        rip.alpha *= 0.89;

        if (rip.alpha < 0.01) {
          ripples.splice(i, 1);
          continue;
        }

        // Concentric crimson pulse
        ctx.beginPath();
        ctx.arc(rip.x, rip.y, rip.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 65, 45, ${rip.alpha * 0.8})`;
        ctx.lineWidth = 3.5;
        ctx.stroke();

        // Inner white specular crest
        ctx.beginPath();
        ctx.arc(rip.x, rip.y, Math.max(0, rip.radius - 6), 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 255, 255, ${rip.alpha * 0.55})`;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }

      ctx.restore(); // end screen composite

      // Layer 6: Realistic Glass Edge Specular Bevel (cached)
      if (!cachedBevelGrad) {
        cachedBevelGrad = ctx.createLinearGradient(0, 0, 0, height);
        cachedBevelGrad.addColorStop(0, 'rgba(255, 255, 255, 0.6)');
        cachedBevelGrad.addColorStop(0.18, 'rgba(255, 255, 255, 0.14)');
        cachedBevelGrad.addColorStop(0.8, 'rgba(0, 0, 0, 0.12)');
        cachedBevelGrad.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
      }

      ctx.strokeStyle = cachedBevelGrad;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      drawPillPath(ctx, 0.75, 0.75, width - 1.5, height - 1.5, pillRadius - 0.75);
      ctx.stroke();

      ctx.restore(); // end base transform

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
    };
  }, [isVisible, formOpen]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        borderRadius: 9999,
        pointerEvents: 'none',
        zIndex: 1,
      }}
    />
  );
}
