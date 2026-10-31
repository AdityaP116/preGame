import { useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useExperienceStore } from '../../store/useExperienceStore';
import { useUIStore } from '../../store/useUIStore';
import { soundManager } from '../../lib/soundManager';
import './aboutOverlay.css';

export interface AboutPregameOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AboutPregameOverlay({ isOpen, onClose }: AboutPregameOverlayProps) {
  const lenis = useExperienceStore((state) => state.lenis);
  const setFormOpen = useExperienceStore((state) => state.setFormOpen);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Lock body scroll, pause Lenis, and freeze background 3D canvas frameloop while open
  useEffect(() => {
    if (isOpen) {
      lenis?.stop();
      setFormOpen(true);
      document.body.style.overflow = 'hidden';
      // Reset scroll to top on open
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
    } else {
      lenis?.start();
      setFormOpen(false);
      document.body.style.overflow = '';
    }

    return () => {
      lenis?.start();
      setFormOpen(false);
      document.body.style.overflow = '';
    };
  }, [isOpen, lenis, setFormOpen]);

  // Handle ESC key to dismiss
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        soundManager.playButtonClick();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Close handlers
  const handleClose = useCallback(() => {
    soundManager.playButtonClick();
    onClose();
  }, [onClose]);

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (e.target === e.currentTarget) {
        handleClose();
      }
    },
    [handleClose]
  );

  // Transition to the existing application flow
  const handleApplyClick = useCallback(() => {
    soundManager.playButtonClick();
    onClose();

    // Small timeout to allow overlay exit transition before opening existing application flow
    setTimeout(() => {
      useUIStore.getState().setActiveModal('apply');
      try {
        window.history.replaceState(null, '', '#apply');
      } catch {
        // Safe fallback in restricted environments
      }
    }, 60);
  }, [onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className={`about-overlay-backdrop ${isOpen ? 'about-overlay-backdrop--open' : ''}`}
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-pregame-title"
      aria-hidden={!isOpen}
    >
      <div className="about-editorial-window" onClick={(e) => e.stopPropagation()}>
        {/* ========================================================
            FIXED TOP BAR
            Left: PREGAME
            Right: × CLOSE
            ======================================================== */}
        <header className="about-top-bar">
          <div className="about-brand">
            <span>PREGAME</span>
            <span className="about-brand-dot" aria-hidden="true" />
          </div>

          <button
            type="button"
            className="about-close-btn"
            onClick={handleClose}
            aria-label="Close About PREGAME"
            data-cursor-hover
          >
            <span>× CLOSE</span>
          </button>
        </header>

        {/* ========================================================
            SCROLLABLE 2D EDITORIAL CONTENT
            ======================================================== */}
        <div ref={scrollContainerRef} className="about-editorial-scroll">
          <div className="about-editorial-content">
            {/* --------------------------------------------------
                01. WHAT IS PREGAME?
                -------------------------------------------------- */}
            <section className="about-section">
              <h2 id="about-pregame-title" className="about-section-title">
                <span>ABOUT PREGAME</span>
                <span className="about-lightning" aria-hidden="true">⚡</span>
              </h2>

              <p className="about-body-text">
                PREGAME is India’s most chaotic party competition.
              </p>

              <p className="about-body-text">
                A reality entertainment experience where personality, spontaneity, competition and pure chaos come together.
              </p>

              <p className="about-body-text">
                Think unpredictable challenges, wild moments, unexpected twists, party madness and ₹10,00,000 on the line.
              </p>

              <p className="about-body-text">
                You don’t just audition for PREGAME.
              </p>

              <p className="about-body-text about-body-text--emphasis">
                You have to earn your way in.
              </p>
            </section>

            <hr className="about-divider" />

            {/* --------------------------------------------------
                02. HOW PREGAME WORKS
                -------------------------------------------------- */}
            <section className="about-section">
              <h2 className="about-section-title">HOW PREGAME WORKS</h2>

              {/* Round 01 */}
              <div className="about-round-block">
                <h3 className="about-round-title">
                  01 ⚡ THE 100 DARES
                </h3>

                <div className="about-statement-highlight">
                  ₹10 LAKHS STARTS HERE.
                </div>

                <p className="about-body-text">You get 100 dares.</p>
                <p className="about-body-text">Pick ANY 10.</p>
                <p className="about-body-text">Do them. Film them. Submit them.</p>
                <p className="about-body-text">
                  Public challenges. Indoor challenges. Ridiculous situations. Unexpected moments.
                </p>
                <p className="about-body-text">
                  This is your chance to show us your personality, creativity, confidence and ability to create chaos.
                </p>
                <p className="about-body-text about-body-text--emphasis">
                  100 Dares. Pick 10. Make your mark.
                </p>
              </div>

              <div className="about-arrow-separator" aria-hidden="true">↓</div>

              {/* Round 02 */}
              <div className="about-round-block">
                <h3 className="about-round-title">
                  02 🔥 THE CHAOS AUDITION
                </h3>

                <div className="about-statement-highlight">
                  NOW WE MEET YOU IRL.
                </div>

                <p className="about-body-text">
                  Make it through Round 01 and you’re invited to the PREGAME Chaos Audition.
                </p>
                <p className="about-body-text">
                  Forget the usual audition.
                </p>
                <p className="about-body-text">
                  You’ll face wild challenges, unpredictable games, surprise twists and situations you cannot prepare for.
                </p>
                <p className="about-body-text">
                  We want to see how you react under pressure.
                </p>
                <p className="about-body-text">
                  How quickly can you think?
                </p>
                <p className="about-body-text">
                  How well can you adapt?
                </p>
                <p className="about-body-text">
                  Can you turn chaos into entertainment?
                </p>
                <p className="about-body-text about-body-text--emphasis">
                  Make it through Round 02 and the Villa is waiting.
                </p>
              </div>

              <div className="about-arrow-separator" aria-hidden="true">↓</div>

              {/* Round 03 */}
              <div className="about-round-block">
                <h3 className="about-round-title">
                  03 🏠 THE PREGAME VILLA
                </h3>

                <div className="about-statement-highlight">
                  THIS IS WHERE THE REAL GAME BEGINS.
                </div>

                <p className="about-body-text">
                  The finalists enter the PREGAME Villa, where competition meets party madness.
                </p>

                <div className="about-list-pulse">
                  <span className="about-list-item">Music.</span>
                  <span className="about-list-item">Games.</span>
                  <span className="about-list-item">Challenges.</span>
                  <span className="about-list-item">Twists.</span>
                  <span className="about-list-item">Competition.</span>
                  <span className="about-list-item">Chaos.</span>
                </div>

                <p className="about-body-text about-body-text--emphasis">
                  And ₹10,00,000 at stake.
                </p>
                <p className="about-body-text">
                  Every contestant wants the same thing.
                </p>
                <p className="about-body-text">
                  To become the PREGAME Champion.
                </p>
                <p className="about-body-text about-body-text--emphasis">
                  Only one contestant takes home the prize.
                </p>
              </div>
            </section>

            <hr className="about-divider" />

            {/* --------------------------------------------------
                03. WHY PREGAME?
                -------------------------------------------------- */}
            <section className="about-section">
              <h2 className="about-section-title">WHY PREGAME?</h2>

              <p className="about-body-text">
                PREGAME isn’t looking for the most polished contestant.
              </p>
              <p className="about-body-text">
                We’re looking for people who can own the moment.
              </p>
              <p className="about-body-text">
                People who can think fast.
              </p>
              <p className="about-body-text">
                People who can handle pressure.
              </p>
              <p className="about-body-text">
                People who can make people laugh.
              </p>
              <p className="about-body-text">
                People who aren’t afraid to be themselves.
              </p>
              <p className="about-body-text">
                People who can walk into chaos and make it even crazier.
              </p>
              <p className="about-body-text about-body-text--emphasis">
                Your personality is your advantage.
              </p>
            </section>

            <hr className="about-divider" />

            {/* --------------------------------------------------
                04. THE JOURNEY (2D EDITORIAL PROGRESSION)
                -------------------------------------------------- */}
            <section className="about-section">
              <h2 className="about-section-title">THE JOURNEY</h2>

              <div className="about-journey-flow">
                <div className="about-journey-step">
                  <h4 className="about-journey-heading">100 DARES</h4>
                  <p className="about-journey-subtext">Pick 10. Prove yourself.</p>
                </div>

                <div className="about-journey-arrow" aria-hidden="true">↓</div>

                <div className="about-journey-step">
                  <h4 className="about-journey-heading">CHAOS AUDITION</h4>
                  <p className="about-journey-subtext">Face the unexpected.</p>
                </div>

                <div className="about-journey-arrow" aria-hidden="true">↓</div>

                <div className="about-journey-step">
                  <h4 className="about-journey-heading">PREGAME VILLA</h4>
                  <p className="about-journey-subtext">Compete. Party. Survive the chaos.</p>
                </div>

                <div className="about-journey-arrow" aria-hidden="true">↓</div>

                <div className="about-journey-step about-journey-step--final">
                  <div className="about-journey-prize">₹10,00,000</div>
                  <div className="about-journey-winner">ONE WINNER.</div>
                </div>
              </div>
            </section>

            <hr className="about-divider" />

            {/* --------------------------------------------------
                05. READY TO PLAY? & FINAL CTA
                -------------------------------------------------- */}
            <section className="about-section about-cta-section">
              <h2 className="about-section-title" style={{ justifyContent: 'center' }}>
                READY TO PLAY?
              </h2>

              <p className="about-body-text">
                You can watch from the sidelines.
              </p>
              <p className="about-body-text">
                Or you can step into the chaos.
              </p>

              {/* Premium CTA (Reuses Existing PREGAME Application Flow) */}
              <button
                type="button"
                className="about-cta-button"
                onClick={handleApplyClick}
                data-cursor-hover
              >
                <span>APPLY FOR PREGAME</span>
                <span aria-hidden="true">⚡</span>
              </button>

              <div className="about-footer-manifesto">
                <span className="about-footer-line">100 DARES.</span>
                <span className="about-footer-line">ONE VILLA.</span>
                <span className="about-footer-line">₹10 LAKHS.</span>
                <span className="about-footer-line">ONE WINNER.</span>
              </div>

              <div className="about-footer-welcome">
                WELCOME TO PREGAME.
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
