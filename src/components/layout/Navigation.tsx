import { useState, useRef, useEffect, useCallback, lazy, Suspense } from 'react';
import { CustomCursor } from './CustomCursor';
import { soundManager } from '../../lib/soundManager';
import { useExperienceStore } from '../../store/useExperienceStore';
import { useUIStore } from '../../store/useUIStore';
import type { LegalDocType } from '../../features/application/LegalModal';

const LegalModal = lazy(() =>
  import('../../features/application/LegalModal').then((m) => ({ default: m.LegalModal }))
);

interface MagneticNavItemProps {
  children: React.ReactNode;
  onClick: () => void;
  className?: string;
  isPrimary?: boolean;
  isLegal?: boolean;
}

function MagneticNavItem({
  children,
  onClick,
  className = '',
  isPrimary = false,
  isLegal = false,
}: MagneticNavItemProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (window.matchMedia('(pointer: coarse)').matches) return;
    const el = buttonRef.current;
    const textEl = textRef.current;
    if (!el || !textEl) return;
    const rect = el.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const normX = (e.clientX - centerX) / (rect.width / 2);
    const normY = (e.clientY - centerY) / (rect.height / 2);
    const ox = Math.max(-6, Math.min(6, normX * 6));
    const oy = Math.max(-3, Math.min(3, normY * 3));
    textEl.style.transform = `translate3d(${ox.toFixed(1)}px, ${oy.toFixed(1)}px, 0)`;
  };

  const handlePointerLeave = () => {
    if (textRef.current) {
      textRef.current.style.transform = 'translate3d(0, 0, 0)';
    }
  };

  const roleClass = isPrimary
    ? 'nav-menu-item--primary'
    : isLegal
    ? 'nav-menu-item--legal'
    : 'nav-menu-item--secondary';

  return (
    <button
      ref={buttonRef}
      type="button"
      className={`nav-menu-item ${roleClass} ${className}`}
      onClick={onClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <span
        ref={textRef}
        className="nav-menu-item__text"
      >
        {children}
      </span>
    </button>
  );
}

export function Navigation() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isContactExpanded, setIsContactExpanded] = useState(false);
  const activeModal = useUIStore((state) => state.activeModal);
  const setActiveModal = useUIStore((state) => state.setActiveModal);
  const activeLegalDoc: LegalDocType =
    activeModal === 'terms' ? 'terms' : activeModal === 'privacy' ? 'privacy' : null;
  const menuContainerRef = useRef<HTMLDivElement>(null);

  // Toggle menu open / close
  const toggleMenu = useCallback(() => {
    soundManager.playButtonClick();
    setIsMenuOpen((prev) => {
      if (prev) {
        setIsContactExpanded(false);
      }
      return !prev;
    });
  }, []);

  // Close menu on click outside or Escape key
  useEffect(() => {
    if (!isMenuOpen) return;

    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(event.target as Node)
      ) {
        setIsMenuOpen(false);
        setIsContactExpanded(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
        setIsContactExpanded(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen]);

  // Navigate to scene using Lenis or smooth scroll
  const handleNavigate = (
    anchorId: string,
    options?: { targetProgress?: number },
  ) => {
    soundManager.playButtonClick();
    const wasMenuOpen = isMenuOpen;
    if (wasMenuOpen) {
      setIsMenuOpen(false);
      setIsContactExpanded(false);
    }

    try {
      if (window.location.hash !== anchorId) {
        window.history.pushState(null, '', anchorId);
      }
    } catch {
      // Ignore in environments where history API might be restricted
    }

    const delay = wasMenuOpen ? 140 : 10;
    setTimeout(() => {
      window.dispatchEvent(
        new CustomEvent('pregame-navigate', {
          detail: { anchorId, targetProgress: options?.targetProgress },
        })
      );

      const lenis = useExperienceStore.getState().lenis;

      let targetScroll: number | null = null;
      if (options?.targetProgress !== undefined) {
        const runway = document.querySelector<HTMLElement>('.story-runway');
        const viewportHeight = window.innerHeight;
        const scrollableDistance = runway
          ? Math.max(runway.offsetHeight - viewportHeight, viewportHeight * 2)
          : 0;
        targetScroll = scrollableDistance * options.targetProgress;
      }

      if (lenis) {
        if (targetScroll !== null) {
          lenis.scrollTo(targetScroll, { duration: 1.5, lock: false });
        } else if (anchorId === '#scene-01' || anchorId === '#hero') {
          lenis.scrollTo(0, { duration: 1.5, lock: false });
        } else {
          lenis.scrollTo(anchorId, { duration: 1.5, lock: false });
        }
      } else {
        if (targetScroll !== null) {
          window.scrollTo({ top: targetScroll, behavior: 'smooth' });
        } else if (anchorId === '#scene-01' || anchorId === '#hero') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          const el = document.querySelector(anchorId);
          if (el) {
            const targetTop = el.getBoundingClientRect().top + window.scrollY;
            window.scrollTo({ top: targetTop, behavior: 'smooth' });
          }
        }
      }
    }, delay);
  };

  const handleOpenLegal = (type: 'terms' | 'privacy') => {
    soundManager.playButtonClick();
    setIsMenuOpen(false);
    setIsContactExpanded(false);
    setActiveModal(type);
  };

  const handleOpenAbout = () => {
    soundManager.playButtonClick();
    setIsMenuOpen(false);
    setIsContactExpanded(false);
    setActiveModal('about');
  };

  const handleOpenDares = () => {
    soundManager.playButtonClick();
    setIsMenuOpen(false);
    setIsContactExpanded(false);
    setActiveModal('dares');
  };

  const toggleContact = (e: React.MouseEvent) => {

    e.stopPropagation();
    soundManager.playButtonClick();
    setIsContactExpanded((prev) => !prev);
  };

  return (
    <>
      <nav
        className="top-navigation"
        aria-label="Primary navigation"
      >
        {/* LEFT CLUSTER: [☰ Menu] [PREGAME Brand] */}
        <div
          ref={menuContainerRef}
          className="top-navigation__left"
          style={{ position: 'relative' }}
        >
          {/* 1. Menu Capsule */}
          <button
            type="button"
            className={`nav-capsule nav-capsule--menu ${isMenuOpen ? 'is-active' : ''}`}
            onClick={toggleMenu}
            aria-expanded={isMenuOpen}
            aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            <div className="nav-hamburger-icon" aria-hidden="true">
              <span className="nav-hamburger-line" />
              <span className="nav-hamburger-line" />
              <span className="nav-hamburger-line" />
            </div>
          </button>

          {/* 2. PREGAME Brand Capsule */}
          <a
            className="nav-capsule nav-capsule--brand"
            href="#scene-01"
            onClick={(e) => {
              e.preventDefault();
              handleNavigate('#scene-01');
            }}
            aria-label="PREGAME home"
          >
            <span className="brand-text">PREGAME</span>
            <span className="nav-brand-dot" aria-hidden="true" />
          </a>

          {/* 3. CINEMATIC FROSTED-GLASS MENU PANEL */}
          <div className={`nav-menu-wrapper ${isMenuOpen ? 'is-open' : ''}`}>
            <div
              className="nav-glass-panel"
              role="dialog"
              aria-label="Site navigation"
            >
              {/* PRIMARY SCENE NAVIGATION */}
              <div className="nav-menu-primary">
                <MagneticNavItem
                  isPrimary
                  onClick={() =>
                    handleNavigate('#scene-03', {
                      // Scene 03 spans [2/15 .. 6/15]. Point 01 finishes entry at p = 0.305,
                      // reading plateau extends to 0.355. Local progress p = 0.31 lands squarely
                      // on Point 01 fully visible and settled.
                      targetProgress: 2 / 15 + 0.31 * (4 / 15),
                    })
                  }
                >
                  THE WORLD
                </MagneticNavItem>
                <MagneticNavItem
                  isPrimary
                  onClick={() =>
                    handleNavigate('#scene-04', {
                      // Scene 04 spans [6/15 .. 9/15]. All 3 existing containers/cards are fully entered,
                      // crystal-clear, and established during the holding plateau at local p = 0.85.
                      targetProgress: 6 / 15 + 0.85 * (3 / 15),
                    })
                  }
                >
                  HOW IT WORKS
                </MagneticNavItem>
                <MagneticNavItem
                  isPrimary
                  onClick={handleOpenDares}
                >
                  DARES LIST
                </MagneticNavItem>
                <MagneticNavItem
                  isPrimary
                  onClick={() =>
                    handleNavigate('#scene-02', {
                      // Scene 02 spans [1/15 .. 2/15]. Target progress lands where the ₹10,00,000
                      // prize reveal is fully established, centered, and before Scene 03 initiates.
                      targetProgress: 1 / 15 + 0.88 * (1 / 15),
                    })
                  }
                >
                  PRIZE
                </MagneticNavItem>
              </div>

              {/* DIVIDER */}
              <div className="nav-menu-divider" />

              {/* SECONDARY NAVIGATION */}
              <div className="nav-menu-secondary">
                <MagneticNavItem
                  onClick={handleOpenAbout}
                >
                  ABOUT PREGAME
                </MagneticNavItem>

                {/* CONTACT US (EXPANDABLE) */}
                <div>
                  <button
                    type="button"
                    className="nav-menu-item nav-menu-item--secondary"
                    onClick={toggleContact}
                    aria-expanded={isContactExpanded}
                  >
                    <span className="nav-menu-item__text">
                      CONTACT US
                      <span
                        className="nav-menu-arrow"
                        style={{
                          transform: isContactExpanded ? 'rotate(90deg)' : 'none',
                        }}
                      >
                        →
                      </span>
                    </span>
                  </button>

                  <div className={`nav-contact-expansion ${isContactExpanded ? 'is-expanded' : ''}`}>
                    <a
                      href="https://ig.me/m/liveshow.pregame"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="nav-contact-link"
                      onClick={() => soundManager.playButtonClick()}
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                      </svg>
                      <span>DM US ON INSTAGRAM</span>
                    </a>

                    <a
                      href="https://wa.me/919082522131"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="nav-contact-link"
                      onClick={() => soundManager.playButtonClick()}
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                      </svg>
                      <span>WhatsApp  9082522131</span>
                    </a>

                    <a
                      href="https://mail.google.com/mail/?view=cm&to=pregameliveshow@gmail.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="nav-contact-link"
                      onClick={() => soundManager.playButtonClick()}
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                        <polyline points="22,6 12,13 2,6" />
                      </svg>
                      <span>pregameliveshow@gmail.com</span>
                    </a>
                  </div>
                </div>
              </div>

              {/* DIVIDER */}
              <div className="nav-menu-divider" />

              {/* LEGAL LINKS */}
              <div className="nav-menu-legal">
                <MagneticNavItem
                  isLegal
                  onClick={() => handleOpenLegal('terms')}
                >
                  TERMS & CONDITIONS
                </MagneticNavItem>
                <MagneticNavItem
                  isLegal
                  onClick={() => handleOpenLegal('privacy')}
                >
                  PRIVACY POLICY
                </MagneticNavItem>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT CLUSTER: [Apply] */}
        <div className="top-navigation__right">
          {/* Apply Capsule (Primary Action) */}
          <a
            href="#apply"
            className="nav-capsule nav-capsule--apply"
            onClick={(e) => {
              e.preventDefault();
              soundManager.playButtonClick();
              setActiveModal('apply');
            }}
          >
            <span>APPLY</span>
          </a>
        </div>

        <CustomCursor />
      </nav>

      {/* Legal document modal */}
      {activeLegalDoc && (
        <Suspense fallback={null}>
          <LegalModal
            type={activeLegalDoc}
            onClose={() => setActiveModal(null)}
          />
        </Suspense>
      )}
    </>
  );
}