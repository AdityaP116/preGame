import { useMemo, useState, useEffect, useRef, useCallback } from 'react';
import { useExperienceStore } from '../../../store/useExperienceStore';
import { useUIStore } from '../../../store/useUIStore';
import { useDeviceClass } from '../../../hooks/useDeviceClass';
import { soundManager } from '../../../lib/soundManager';

/* ==============================================================
 * SCENE 06 — FINAL ENTRANCE / APPLY NOW (DOM NARRATIVE LAYER)
 * ==============================================================
 *
 * Primary Visual Authority: Supplied Reference Image
 *
 * Composition:
 * 1. Top Scene Identifier: 🔴 4.1 // THE ENTRANCE (red pill badge)
 * 2. Main Heading: ARE YOU READY TO / ENTER? (Massive 3D white typography)
 * 3. Supporting Message: YOU MADE IT THIS FAR.  NOW PLAY.
 * 4. Hero Portal CTA:
 *    - Large liquid-glass capsule with dark transparent core
 *    - Real-time procedural swirling crimson liquid vortex
 *    - Electric crimson plasma filaments arcing along the rim
 *    - Bold chrome metallic "APPLY NOW" typography + chevron circle button
 *    - Interactive hover & click energy responses (anchored, no jump)
 * 5. Platform Rim Inscription: PLAY ✦ PARTY ✦ PEOPLE ✦ PROGRESS
 * 6. Smooth horizontal entry from RIGHT (+100vw -> 0vw), settling cleanly
 */

const smoothstep = (min: number, max: number, value: number) => {
  const x = Math.max(0, Math.min(1, (value - min) / (max - min)));
  return x * x * (3 - 2 * x);
};

/* ==============================================================
 * LIQUID VORTEX CANVAS COMPONENT
 * ==============================================================
 * Renders procedural real-time swirling liquid plasma inside the CTA core.
 */
function LiquidVortexCanvas({
  isHovered,
  isClicked,
  isVisible,
}: {
  isHovered: boolean;
  isClicked: boolean;
  isVisible: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!isVisible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let time = 0;
    let frameCount = 0;
    const isMobileDevice = typeof window !== 'undefined' && window.innerWidth <= 768;

    const render = () => {
      const width = canvas.width;
      const height = canvas.height;
      if (width === 0 || height === 0) return;

      // On mobile when idle, throttle to 30 FPS to save CPU
      frameCount++;
      const isIdle = !isHovered && !isClicked;
      if (isMobileDevice && isIdle && frameCount % 2 !== 0) {
        animationFrameId = requestAnimationFrame(render);
        return;
      }

      const centerX = width / 2;
      const centerY = height / 2;
      const radius = Math.max(centerX, centerY);

      // Speed up slightly on hover/click
      const speed = isClicked ? 0.048 : isHovered ? 0.026 : 0.014;
      time += speed;

      // Dark obsidian core clearing
      ctx.fillStyle = 'rgba(4, 0, 0, 0.25)';
      ctx.fillRect(0, 0, width, height);

      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      // Multi-layer swirling vortex arms matching the reference whirlpool effect
      const armCount = 8;
      for (let arm = 0; arm < armCount; arm++) {
        const armOffset = (arm * Math.PI * 2) / armCount;

        ctx.beginPath();
        for (let r = 12; r < radius * 1.15; r += 6) {
          const spiralAngle = armOffset + Math.log(r * 0.07 + 1) * 3.2 + time;
          const wobble = Math.sin(r * 0.08 - time * 2.2) * 8;
          const px = centerX + Math.cos(spiralAngle) * (r * 1.6 + wobble);
          const py = centerY + Math.sin(spiralAngle) * (r * 0.48 + wobble * 0.25);

          if (r === 12) {
            ctx.moveTo(px, py);
          } else {
            ctx.lineTo(px, py);
          }
        }

        const alpha = (isHovered ? 0.65 : 0.45) + (isClicked ? 0.3 : 0);
        ctx.strokeStyle = arm % 2 === 0
          ? `rgba(255, 45, 45, ${alpha})`
          : `rgba(225, 10, 0, ${alpha * 0.85})`;
        ctx.lineWidth = arm % 3 === 0 ? 4.0 : 2.2;
        ctx.stroke();
      }

      // Bright center accretion disk & fiery plasma core
      const radialGrad = ctx.createRadialGradient(
        centerX,
        centerY,
        0,
        centerX,
        centerY,
        radius * 0.72,
      );
      const centerIntensity = isClicked ? '0.85' : isHovered ? '0.68' : '0.52';
      radialGrad.addColorStop(0, `rgba(255, 55, 35, ${centerIntensity})`);
      radialGrad.addColorStop(0.32, 'rgba(235, 12, 0, 0.42)');
      radialGrad.addColorStop(0.65, 'rgba(140, 0, 0, 0.22)');
      radialGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = radialGrad;
      ctx.fillRect(0, 0, width, height);

      ctx.restore();
      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [isHovered, isClicked, isVisible]);

  return (
    <canvas
      ref={canvasRef}
      width={560}
      height={130}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        borderRadius: 9999,
        pointerEvents: 'none',
        mixBlendMode: 'screen',
        opacity: 0.95,
      }}
    />
  );
}

/* ==============================================================
 * SCENE 06 APPLY COMPONENT
 * ==============================================================
 */
export function Scene06Apply() {
  const deviceClass = useDeviceClass();
  const isMobile = deviceClass === 'mobile';

  const activeSceneIndex = useExperienceStore((state) => state.activeSceneIndex);
  const p5 = useExperienceStore((state) => state.sceneProgresses[4] ?? 0);
  const p6 = useExperienceStore((state) => state.sceneProgresses[5] ?? 0);

  const [isHovered, setIsHovered] = useState(false);
  const [isClicked, setIsClicked] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  /* ============================================================
   * UNIFIED SCENE 05 -> SCENE 06 CONTINUOUS HANDOFF PROGRESS
   * ============================================================
   * Seamless mathematical bridge across the scene index boundary:
   * Scene 05 departure: p5 in [0.88, 1.00] -> handoffT in [0.0, 0.5]
   * Scene 06 arrival:   p6 in [0.00, 0.24] -> handoffT in [0.5, 1.0]
   */
  const { masterOpacity, translateX, translateY, scale, isInteractive } = useMemo(() => {
    let handoffT = 0;
    if (activeSceneIndex === 4) {
      if (p5 >= 0.88) {
        handoffT = 0.5 * ((p5 - 0.88) / 0.12);
      }
    } else if (activeSceneIndex === 5) {
      if (p6 <= 0.24) {
        handoffT = 0.5 + 0.5 * (p6 / 0.24);
      } else {
        handoffT = 1.0;
      }
    } else if (activeSceneIndex > 5) {
      handoffT = 1.0;
    }

    if (handoffT <= 0.08) {
      return {
        masterOpacity: 0,
        translateX: isMobile ? 18 : 26,
        translateY: isMobile ? 8 : 14,
        scale: 0.95,
        isInteractive: false,
      };
    }

    const easeHandoff = handoffT * handoffT * (3 - 2 * handoffT);
    const enterFactor = smoothstep(0.08, 1.0, easeHandoff);
    const opacityFactor = smoothstep(0.08, 0.70, easeHandoff);

    return {
      masterOpacity: Math.min(1, opacityFactor),
      translateX: (1 - enterFactor) * (isMobile ? 18 : 26),
      translateY: (1 - enterFactor) * (isMobile ? 8 : 14),
      scale: 0.95 + 0.05 * enterFactor,
      isInteractive: easeHandoff > 0.65,
    };
  }, [activeSceneIndex, p5, p6, isMobile]);

  const handleCtaClick = useCallback(() => {
    setIsClicked(true);
    soundManager.playCtaClick();
    setTimeout(() => setIsClicked(false), 500);

    useUIStore.getState().setActiveModal('apply');
    if (window.location.hash !== '#apply') {
      window.location.hash = 'apply';
    }
  }, []);

  if (masterOpacity <= 0.005) {
    return null;
  }

  return (
    <div
      className="scene-layer scene-layer--06"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: isInteractive ? 'auto' : 'none',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        opacity: masterOpacity,
        overflow: 'hidden',
        zIndex: 26,
        transform: `translate3d(${translateX.toFixed(2)}vw, ${translateY.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`,
        willChange: 'transform, opacity',
      }}
    >
      {/* Centered Composition Container matching reference layout */}
      <div
        ref={containerRef}
        style={{
          width: '100%',
          maxWidth: 1380,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: isMobile ? '14px' : 'clamp(14px, 2.4vh, 26px)',
          padding: isMobile ? '12px 14px 28px' : '16px 28px 36px',
          transform: `translate3d(0px, 0px, 0)`,
          willChange: 'transform',
        }}
      >
        {/* ========================================================
            1. TOP SCENE IDENTIFIER: 🔴 4.1 // THE ENTRANCE
            ======================================================== */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 9,
            padding: isMobile ? '4px 12px' : '5px 15px',
            borderRadius: 9999,
            background: 'rgba(20, 2, 2, 0.94)',
            border: '1.5px solid rgba(255, 30, 30, 0.65)',
            boxShadow: '0 0 16px rgba(225, 6, 0, 0.4)',
          }}
        >
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              background: '#ff1818',
              boxShadow: '0 0 10px #ff1818',
            }}
          />
          <span
            style={{
              fontFamily: 'Arial Narrow, Arial, sans-serif',
              fontSize: 'clamp(13px, 0.9vw, 14px)',
              fontWeight: 800,
              letterSpacing: '0.24em',
              textTransform: 'uppercase',
              color: '#ff2828',
            }}
          >
            6 // THE ENTRANCE
          </span>
        </div>

        {/* ========================================================
            2. MAIN EDITORIAL HEADING: ARE YOU READY TO / ENTER?
            ======================================================== */}
        <h1
          className="scene-06-heading"
          style={{
            fontSize: isMobile
              ? 'clamp(36px, 9.4vw, 50px)'
              : 'clamp(56px, 6.2vw, 92px)',
          }}
        >
          ARE YOU READY TO
          <br />
          ENTER?
        </h1>

        {/* ========================================================
            3. SUPPORTING MESSAGE: YOU MADE IT THIS FAR.  NOW PLAY.
            ======================================================== */}
        <p
          style={{
            margin: 0,
            fontFamily: 'Arial, sans-serif',
            fontSize: 'clamp(11px, 1.0vw, 15px)',
            fontWeight: 700,
            letterSpacing: '0.30em',
            textTransform: 'uppercase',
            color: '#c8c8c8',
            textAlign: 'center',
          }}
        >
          YOU MADE IT THIS FAR. &nbsp;NOW PLAY.
        </p>

        {/* ========================================================
            4. HERO LIQUID-GLASS PORTAL CTA
            ======================================================== */}
        <div
          style={{
            position: 'relative',
            marginTop: isMobile ? 6 : 10,
            pointerEvents: 'auto',
          }}
        >
          {/* Electric Crimson Plasma Filaments / Rim Splatters */}
          <div className="scene-06-plasma-ring" aria-hidden="true">
            <svg
              width="100%"
              height="100%"
              viewBox="0 0 740 160"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              style={{ overflow: 'visible' }}
            >
              <defs>
                <filter id="plasmaGlowStrong" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Main glowing contour electric plasma line */}
              <path
                d="M 85,16 C 210,8 530,10 655,16 C 705,20 725,55 725,80 C 725,105 705,140 655,144 C 530,152 210,150 85,144 C 35,140 15,105 15,80 C 15,55 35,20 85,16 Z"
                stroke="rgba(255, 40, 40, 0.85)"
                strokeWidth="3.2"
                filter="url(#plasmaGlowStrong)"
              />
              {/* Secondary delicate plasma splatter arcs */}
              <path
                d="M 65,28 Q 80,4 105,22 T 180,12 Q 260,4 370,12 T 550,8 Q 640,4 675,30 Q 710,55 718,75 Q 726,105 685,134 Q 625,154 510,148 T 240,150 Q 120,156 60,130 Q 16,105 18,78 Q 20,50 65,28 Z"
                stroke="rgba(255, 110, 110, 0.55)"
                strokeWidth="2.0"
              />
              {/* Electric liquid flare splashes left rim */}
              <path
                d="M 28,52 Q 6,42 2,64 Q -2,86 24,96"
                stroke="#ff4040"
                strokeWidth="2.5"
                filter="url(#plasmaGlowStrong)"
              />
              <circle cx="10" cy="44" r="2.5" fill="#ff6060" filter="url(#plasmaGlowStrong)" />
              <circle cx="18" cy="106" r="2.2" fill="#ff6060" filter="url(#plasmaGlowStrong)" />

              {/* Electric liquid flare splashes right rim */}
              <path
                d="M 712,52 Q 734,42 738,64 Q 742,86 716,96"
                stroke="#ff4040"
                strokeWidth="2.5"
                filter="url(#plasmaGlowStrong)"
              />
              <circle cx="730" cy="44" r="2.5" fill="#ff6060" filter="url(#plasmaGlowStrong)" />
              <circle cx="722" cy="106" r="2.2" fill="#ff6060" filter="url(#plasmaGlowStrong)" />
            </svg>
          </div>

          {/* Interactive Portal Button Capsule */}
          <button
            type="button"
            className="scene-06-portal-btn"
            data-cursor-hover
            aria-label="Apply Now for PREGAME ₹10,00,000"
            style={{
              width: isMobile ? 'calc(90vw - 12px)' : 'clamp(500px, 48vw, 710px)',
              height: isMobile ? 88 : 'clamp(104px, 12vh, 134px)',
              padding: isMobile ? '0 24px' : '0 clamp(36px, 3.8vw, 64px)',
              transform: isClicked ? 'scale(0.985)' : 'scale(1)',
              transition: 'transform 150ms ease-out',
            }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onClick={handleCtaClick}
          >
            {/* Real-time Swirling Red Vortex Core */}
            <LiquidVortexCanvas
              isHovered={isHovered}
              isClicked={isClicked}
              isVisible={masterOpacity > 0.05}
            />

            {/* Bright Liquid Glass Perimeter Highlights */}
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: 2,
                borderRadius: 9999,
                border: '1.5px solid rgba(255, 255, 255, 0.45)',
                boxShadow: 'inset 0 0 20px rgba(255, 255, 255, 0.15), inset 0 2px 6px rgba(255, 255, 255, 0.4)',
                pointerEvents: 'none',
                zIndex: 2,
              }}
            />

            {/* Centered CTA Content */}
            <div
              style={{
                position: 'relative',
                zIndex: 5,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: isMobile ? 18 : 'clamp(22px, 2.5vw, 40px)',
                width: '100%',
              }}
            >
              {/* Metallic Chrome "APPLY NOW" */}
              <span
                className="scene-06-chrome-text"
                style={{
                  fontSize: isMobile
                    ? 'clamp(28px, 7.2vw, 38px)'
                    : 'clamp(40px, 3.8vw, 56px)',
                }}
              >
                APPLY NOW
              </span>

              {/* Circular Crimson Chevron Button */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: isMobile ? 44 : 'clamp(48px, 4.6vw, 62px)',
                  height: isMobile ? 44 : 'clamp(48px, 4.6vw, 62px)',
                  borderRadius: '50%',
                  background: 'rgba(25, 2, 2, 0.88)',
                  border: '2.5px solid rgba(255, 55, 55, 0.95)',
                  boxShadow: isHovered
                    ? '0 0 24px rgba(255, 30, 30, 0.95), inset 0 0 10px rgba(255, 30, 30, 0.5)'
                    : '0 0 14px rgba(225, 6, 0, 0.65), inset 0 0 6px rgba(225, 6, 0, 0.35)',
                  transition: 'box-shadow 300ms ease, transform 300ms ease',
                  transform: isHovered ? 'scale(1.08)' : 'scale(1)',
                  flexShrink: 0,
                }}
              >
                <svg
                  width={isMobile ? 19 : 24}
                  height={isMobile ? 19 : 24}
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M 9,5 L 16,12 L 9,19"
                    stroke="#ffffff"
                    strokeWidth="3.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>
          </button>
        </div>

        {/* ========================================================
            5. PLATFORM RIM BANNER: PLAY ✦ PARTY ✦ PEOPLE ✦ PROGRESS
            ======================================================== */}
        <div
          style={{
            marginTop: isMobile ? 4 : 8,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexWrap: 'nowrap',
            gap: isMobile ? 5 : 'clamp(10px, 1.4vw, 22px)',
            fontFamily: 'Arial, sans-serif',
            fontSize: isMobile ? '9px' : 'clamp(9px, 0.82vw, 12px)',
            fontWeight: 800,
            letterSpacing: isMobile ? '0.14em' : '0.36em',
            textTransform: 'uppercase',
            color: '#a4a4a4',
            textAlign: 'center',
            maxWidth: '100%',
          }}
        >
          <span>PLAY</span>
          <span style={{ color: '#ff2020', fontSize: isMobile ? '8px' : '10px' }}>✦</span>
          <span>PARTY</span>
          <span style={{ color: '#ff2020', fontSize: isMobile ? '8px' : '10px' }}>✦</span>
          <span>PEOPLE</span>
          <span style={{ color: '#ff2020', fontSize: isMobile ? '8px' : '10px' }}>✦</span>
          <span>PROGRESS</span>
        </div>
      </div>
    </div>
  );
}
