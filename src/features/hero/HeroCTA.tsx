import { type PointerEvent, useRef, useState, useCallback, useEffect } from 'react';
import { Play } from 'lucide-react';
import { useExperienceStore } from '../../store/useExperienceStore';
import { useUIStore } from '../../store/useUIStore';
import { useDeviceClass } from '../../hooks/useDeviceClass';
import { HeroPortalCanvas } from './HeroPortalCanvas';
import { soundManager } from '../../lib/soundManager';

export interface HeroCTAProps {
  style?: React.CSSProperties;
  className?: string;
  onClick?: () => void;
}

export function HeroCTA({ style, className = '', onClick }: HeroCTAProps) {
  const deviceClass = useDeviceClass();
  const isMobile = deviceClass === 'mobile';
  const buttonRef = useRef<HTMLButtonElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(() => {
    const state = useExperienceStore.getState();
    const isScene01 = state.activeSceneIndex === 0;
    const fade = isScene01 ? Math.max(0, 1 - Math.max(0, (state.scrollProgress - 0.12) / 0.28)) : 0;
    return isScene01 && fade > 0.05;
  });
  const setActiveModal = useUIStore((state) => state.setActiveModal);

  const [isHovered, setIsHovered] = useState(false);
  const [isClicked, setIsClicked] = useState(false);
  const [clickCoord, setClickCoord] = useState<{ x: number; y: number } | null>(null);
  const pointerPosRef = useRef({ x: 0.5, y: 0.5 });

  useEffect(() => {
    return useExperienceStore.subscribe((state) => {
      const scrollProgress = state.scrollProgress;
      const isScene01 = state.activeSceneIndex === 0;
      const fade = isScene01 ? Math.max(0, 1 - Math.max(0, (scrollProgress - 0.12) / 0.28)) : 0;
      const translateY = Math.max(0, scrollProgress - 0.12) * -120;
      const shouldBeInteractive = isScene01 && fade > 0.05;
      
      if (containerRef.current) {
        containerRef.current.style.opacity = fade.toString();
        containerRef.current.style.transform = isMobile
          ? `translate3d(0, ${translateY}px, 0)`
          : `translate3d(-33px, ${translateY}px, 0)`;
        containerRef.current.style.pointerEvents = shouldBeInteractive ? 'auto' : 'none';
        containerRef.current.style.visibility = shouldBeInteractive ? 'visible' : 'hidden';
      }
      
      setIsVisible((prev) => (prev !== shouldBeInteractive ? shouldBeInteractive : prev));
    });
  }, [isMobile]);

  const handlePointerMove = useCallback((event: PointerEvent<HTMLButtonElement>) => {
    const button = buttonRef.current;
    if (!button || window.matchMedia('(pointer: coarse)').matches) {
      return;
    }
    const rect = button.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      pointerPosRef.current = {
        x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
        y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)),
      };
    }
  }, []);

  const handlePointerEnter = useCallback(() => {
    setIsHovered(true);
    soundManager.playCtaHover();
  }, []);

  const handlePointerLeave = useCallback(() => {
    setIsHovered(false);
    setIsClicked(false);
    pointerPosRef.current = { x: 0.5, y: 0.5 };
  }, []);

  const handlePointerDown = useCallback((event: PointerEvent<HTMLButtonElement>) => {
    const button = buttonRef.current;
    if (button) {
      const rect = button.getBoundingClientRect();
      setClickCoord({
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      });
    }
    setIsClicked(true);
    soundManager.playCtaClick();
  }, []);

  const handlePointerUp = useCallback(() => {
    setIsClicked(false);
  }, []);

  const handleClick = useCallback(() => {
    const { activeSceneIndex, scrollProgress } = useExperienceStore.getState();
    if (activeSceneIndex !== 0 || scrollProgress > 0.35) {
      return;
    }

    if (onClick) {
      onClick();
    } else {
      setActiveModal('trailer');
    }
  }, [onClick, setActiveModal]);

  return (
    <div
      ref={containerRef}
      className={`hero-cta ${className}`}
      style={{
        position: isMobile ? 'relative' : 'absolute',
        left: isMobile ? 'auto' : undefined,
        top: isMobile ? 'auto' : undefined,
        bottom: isMobile ? 'auto' : undefined,
        opacity: isVisible ? 1 : 0, // Controlled by imperative ref
        transform: isMobile
          ? `translate3d(0, 0, 0)`
          : `translate3d(-33px, 0, 0)`, // Controlled by imperative ref
        pointerEvents: isVisible ? 'auto' : 'none',
        visibility: isVisible ? 'visible' : 'hidden',
        ...style,
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        className={`liquidglass ${isClicked ? 'liquidglass--pressed' : ''}`}
        disabled={!isVisible}
        data-cursor-hover
        aria-label="Watch PREGAME Cinematic Trailer"
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onClick={handleClick}
      >
        <svg
          className="glass-surface__filter"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <filter
              id="glass-filter-pregame"
              colorInterpolationFilters="sRGB"
              x="0%"
              y="0%"
              width="100%"
              height="100%"
            >
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.015 0.035"
                numOctaves="2"
                seed="9"
                result="noise"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="noise"
                scale="12"
                xChannelSelector="R"
                yChannelSelector="G"
                result="distorted"
              />
              <feGaussianBlur
                in="distorted"
                stdDeviation="3"
              />
            </filter>
          </defs>
        </svg>

        <HeroPortalCanvas
          isHovered={isHovered}
          isClicked={isClicked}
          clickCoord={clickCoord}
          pointerPosRef={pointerPosRef}
          isVisible={isVisible}
        />

        {/* Physical glass surface reflections and highlights */}
        <span
          className="hero-cta__glass-surface"
          aria-hidden="true"
        />

        {/* Play Icon Badge */}
        <span className="hero-cta__icon-badge" aria-hidden="true">
          <span className="hero-cta__icon-glow" />
          <Play size={15} className="hero-cta__play-icon" />
        </span>

        {/* Clean, crisp typography container */}
        <div className="hero-cta__text-group">
          <span className="hero-cta__label">
            WATCH TRAILER
          </span>
          <span className="hero-cta__tagline">
            The WORLD OF PREGAME
          </span>
        </div>
      </button>
    </div>
  );
}