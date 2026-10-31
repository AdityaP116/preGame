import { useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDaresData } from '../features/dares/useDaresData';
import { DareCard } from '../features/dares/DareCard';
import { soundManager } from '../lib/soundManager';
import { useUIStore } from '../store/useUIStore';
import '../features/dares/daresOverlay.css';

export function DaresPage() {
  const navigate = useNavigate();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const { dares, totalCount, isLoading, error, refetch } = useDaresData();

  const handleReturnHome = useCallback(() => {
    soundManager.playButtonClick();
    navigate('/');
  }, [navigate]);

  const handleApplyClick = useCallback(() => {
    soundManager.playButtonClick();
    useUIStore.getState().setActiveModal('apply');
    navigate('/#apply');
  }, [navigate]);

  return (
    <div className="dares-page-root">
      <div className="dares-editorial-window" role="region" aria-labelledby="dares-page-title">
        {/* FIXED TOP BAR */}
        <header className="dares-top-bar">
          <div className="dares-brand">
            <span>PREGAME</span>
            <span className="dares-brand-dot" aria-hidden="true" />
            <span className="dares-brand-tag">DARES</span>
          </div>

          <button
            type="button"
            className="dares-close-btn"
            onClick={handleReturnHome}
            aria-label="Return to PREGAME Home"
            data-cursor-hover
          >
            <span>← PREGAME</span>
          </button>
        </header>

        {/* SCROLLABLE EDITORIAL CONTENT */}
        <div ref={scrollContainerRef} className="dares-editorial-scroll">
          <div className="dares-editorial-content">
            {/* HEADER & BRIEFING */}
            <section className="dares-header-section">
              <div className="dares-badge-label">
                <span className="dares-badge-dot" aria-hidden="true" />
                <span>ROUND 01 ⚡ AUDITIONS</span>
              </div>

              <h1 id="dares-page-title" className="dares-section-title">
                <span>THE 100 DARES</span>
                <span className="dares-lightning" aria-hidden="true">⚡</span>
              </h1>

              <div className="dares-statement-highlight">
                ₹10 LAKHS STARTS HERE.
              </div>

              <p className="dares-body-text">
                You get 100 dares. Pick <strong>ANY 10</strong>.
              </p>

              <p className="dares-body-text">
                Do them. Film them. Go absolutely feral.
              </p>

              <p className="dares-body-text">
                Perform your chosen dares in public spaces. Assemble all 10 video clips inside a single Google Drive folder and submit the link with your application.
              </p>

              <p className="dares-body-text dares-body-text--emphasis">
                Safety first: do not damage property, break laws, or put anyone at risk. Show us your personality, creativity, and chaos.
              </p>
            </section>

            <hr className="dares-divider" />

            {/* SCANNABILITY INDICATOR */}
            <div className="dares-meta-bar" aria-hidden="true">
              <span className="dares-meta-count">
                {isLoading && dares.length === 0
                  ? 'SYNCING PREGAME CHALLENGES...'
                  : `COMPLETE CHALLENGE LIST // ${totalCount} DARES`}
              </span>
              <span className="dares-meta-tip">
                PICK ANY 10
              </span>
            </div>

            {/* THE CONTINUOUS VERTICAL LIST */}
            <div className="dares-list" role="list">
              {isLoading && dares.length === 0 ? (
                <>
                  <div className="dare-row dare-row--skeleton" aria-hidden="true">
                    <div className="dare-skeleton-lead" />
                    <div className="dare-skeleton-text" />
                  </div>
                  <div className="dare-row dare-row--skeleton" aria-hidden="true">
                    <div className="dare-skeleton-lead" />
                    <div className="dare-skeleton-text" />
                  </div>
                  <div className="dare-row dare-row--skeleton" aria-hidden="true">
                    <div className="dare-skeleton-lead" />
                    <div className="dare-skeleton-text" />
                  </div>
                </>
              ) : error && dares.length === 0 ? (
                <div className="dares-status-banner" role="alert">
                  <div className="dares-status-message">
                    <span className="dares-status-icon" aria-hidden="true">⚠</span>
                    <span>Unable to load live dares. {error}</span>
                  </div>
                  <button
                    type="button"
                    className="dares-retry-button"
                    onClick={() => {
                      soundManager.playButtonClick();
                      refetch();
                    }}
                    data-cursor-hover
                  >
                    RETRY ⚡
                  </button>
                </div>
              ) : dares.length === 0 ? (
                <div className="dares-status-banner">
                  <span>No dares currently available. Please check back shortly.</span>
                </div>
              ) : (
                dares.map((dare) => (
                  <DareCard key={dare.id} dare={dare} />
                ))
              )}
            </div>

            <hr className="dares-divider" />

            {/* FINAL CTA & MANIFESTO */}
            <section className="dares-cta-section">
              <h2 className="dares-section-title" style={{ justifyContent: 'center' }}>
                PICKED YOUR 10 DARES?
              </h2>

              <p className="dares-body-text">
                Film them. Pack them into a Drive folder. Take your shot at the Villa.
              </p>

              <button
                type="button"
                className="dares-cta-button"
                onClick={handleApplyClick}
                data-cursor-hover
              >
                <span>APPLY FOR PREGAME</span>
                <span aria-hidden="true">⚡</span>
              </button>

              <div className="dares-footer-manifesto">
                <span className="dares-footer-line">100 DARES.</span>
                <span className="dares-footer-line">ONE VILLA.</span>
                <span className="dares-footer-line">₹10 LAKHS.</span>
                <span className="dares-footer-line">ONE WINNER.</span>
              </div>

              <div className="dares-footer-welcome">
                WELCOME TO PREGAME.
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
