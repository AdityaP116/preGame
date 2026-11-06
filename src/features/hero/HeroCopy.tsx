import { useEffect, useRef } from 'react';
import { useExperienceStore } from '../../store/useExperienceStore';
import { useDeviceClass } from '../../hooks/useDeviceClass';

export function HeroCopy() {
  const deviceClass = useDeviceClass();
  const isMobile = deviceClass === 'mobile';
  const containerRef = useRef<HTMLDivElement>(null);

  const initialScrollProgress = useExperienceStore.getState().scrollProgress;
  const initialActiveScene = useExperienceStore.getState().activeSceneIndex;
  const isScene01 = initialActiveScene === 0;
  const initialFade = isScene01
    ? Math.max(0, 1 - Math.max(0, (initialScrollProgress - 0.12) / 0.28))
    : 0;
  const initialTranslateY = isScene01
    ? Math.max(0, initialScrollProgress - 0.12) * -120
    : -120;

  useEffect(() => {
    return useExperienceStore.subscribe((state) => {
      const scrollProgress = state.scrollProgress;
      const isCurrentScene01 = state.activeSceneIndex === 0;
      const fade = isCurrentScene01 ? Math.max(0, 1 - Math.max(0, (scrollProgress - 0.12) / 0.28)) : 0;
      const translateY = Math.max(0, scrollProgress - 0.12) * -120;
      
      if (containerRef.current) {
        containerRef.current.style.opacity = fade.toString();
        containerRef.current.style.transform = `translate3d(0, ${translateY}px, 0)`;
        containerRef.current.style.visibility = fade <= 0.005 ? 'hidden' : 'visible';
      }
    });
  }, [isMobile]);

  return (
    <div
      ref={containerRef}
      className="hero-copy"
      style={{
        position: isMobile ? 'relative' : 'absolute',
        left: isMobile ? 'auto' : 'clamp(20px, 2.5vw, 42px)',
        top: isMobile ? 'auto' : '56.5vh',
        bottom: 'auto',
        width: isMobile ? 'min(330px, 86vw, 38vh)' : 'min(36vw, 76vh)',
        opacity: initialFade,
        visibility: initialFade <= 0.005 ? 'hidden' : 'visible',
        transform: `translate3d(0, ${initialTranslateY}px, 0)`,
        zIndex: 18,
        pointerEvents: 'none',
        transformStyle: 'flat',
        textAlign: isMobile ? 'center' : 'left',
      }}
    >
      <p
        className="hero-copy__subline"
        style={{
          position: 'relative',
          left: isMobile ? '0' : '16px',
          top: isMobile ? '0' : '22px',

          margin: isMobile ? '0 auto clamp(2px, 0.8vh, 6px)' : '0 0 clamp(6px, 1vh, 12px) clamp(4px, 0.4vw, 10px)',
          fontSize: isMobile ? 'clamp(10.5px, 2.6vw, 12px)' : 'clamp(10px, 1.25vh, 15px)',
          fontWeight: 720,
          letterSpacing: isMobile ? '0.22em' : '0.26em',
          lineHeight: 1.2,
          color: isMobile ? '#d4d4d896' : 'rgba(245, 245, 245, 0.67)',
          textAlign: isMobile ? 'center' : 'left',
          textTransform: 'uppercase',
          whiteSpace: 'nowrap',
          textShadow: '0 2px 10px rgba(0, 0, 0, 0.6)',
        }}
      >
        PLAY. DARE. CONNECT.
      </p>
      <picture>
        {isMobile && (
          <source
            srcSet="/assets/brand/pregame-hero-title-mobile.webp"
            type="image/webp"
          />
        )}
        <img
          src={
            isMobile
              ? '/assets/brand/pregame-hero-title-mobile.png'
              : '/assets/brand/pregame-hero-title.png'
          }
          alt="INDIA'S BIGGEST PARTY COMPETITION"
          draggable={false}
          decoding="async"
          style={{
            display: 'block',
            width: '100%',
            height: 'auto',
            objectFit: 'contain',
            objectPosition: isMobile ? 'center' : 'left bottom',
            margin: isMobile ? '0 auto' : '0',
            userSelect: 'none',
            pointerEvents: 'none',
            filter: isMobile
              ? 'drop-shadow(0 6px 12px rgba(0,0,0,0.65))'
              : 'drop-shadow(0 14px 20px rgba(0,0,0,0.65))',
          }}
        />
      </picture>
    </div>
  );
}