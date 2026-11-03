import { useState, useEffect, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Maximize2,
  Minimize2,
  PictureInPicture2,
  Video,
} from 'lucide-react';
import { useExperienceStore } from '../../store/useExperienceStore';
import './trailer.css';

export interface CinematicTrailerWindowProps {
  isOpen: boolean;
  onClose: () => void;
  youtubeVideoId?: string;
  youtubeUrl?: string;
  posterSrc?: string;
}

export type TrailerViewMode = 'normal' | 'maximized' | 'minimized';

const DEFAULT_POSTER_SRC = '/assets/images/trailer-poster.webp';
export const DEFAULT_TRAILER_YOUTUBE_ID = 'C0ObuvvAvms';

/**
 * Extracts an 11-character YouTube video ID from various formats:
 * - Direct ID: dQw4w9WgXcQ
 * - Watch URL: https://www.youtube.com/watch?v=dQw4w9WgXcQ
 * - Short URL: https://youtu.be/dQw4w9WgXcQ
 * - Shorts URL: https://www.youtube.com/shorts/dQw4w9WgXcQ
 * - Embed URL: https://www.youtube.com/embed/dQw4w9WgXcQ
 */
export function extractYouTubeVideoId(input?: string | null): string | null {
  if (!input || !input.trim()) return null;
  const clean = input.trim();

  // 1. Direct 11-char video ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(clean)) {
    return clean;
  }

  // 2. youtube.com/watch?v=VIDEO_ID
  const vMatch = clean.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
  if (vMatch) return vMatch[1];

  // 3. youtu.be/VIDEO_ID
  const shortMatch = clean.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
  if (shortMatch) return shortMatch[1];

  // 4. youtube.com/shorts/VIDEO_ID (standard for 9:16 vertical trailers)
  const shortsMatch = clean.match(/youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/);
  if (shortsMatch) return shortsMatch[1];

  // 5. youtube.com/embed/VIDEO_ID
  const embedMatch = clean.match(/youtube(?:-nocookie)?\.com\/embed\/([a-zA-Z0-9_-]{11})/);
  if (embedMatch) return embedMatch[1];

  return null;
}

function resolveYouTubeId(propId?: string, propUrl?: string): string | null {
  if (propId && propId.trim()) {
    const extracted = extractYouTubeVideoId(propId);
    if (extracted) return extracted;
  }
  if (propUrl && propUrl.trim()) {
    const extracted = extractYouTubeVideoId(propUrl);
    if (extracted) return extracted;
  }

  // Environment variables
  const envId = (import.meta as any).env?.VITE_YOUTUBE_TRAILER_ID;
  if (envId && typeof envId === 'string' && envId.trim()) {
    const extracted = extractYouTubeVideoId(envId);
    if (extracted) return extracted;
  }

  const envUrl = (import.meta as any).env?.VITE_YOUTUBE_TRAILER_URL;
  if (envUrl && typeof envUrl === 'string' && envUrl.trim()) {
    const extracted = extractYouTubeVideoId(envUrl);
    if (extracted) return extracted;
  }

  // Runtime window injection for manual testing
  if (typeof window !== 'undefined') {
    const winId = (window as any).__PREGAME_YOUTUBE_ID__ || (window as any).__PREGAME_YOUTUBE_URL__;
    if (winId && typeof winId === 'string' && winId.trim()) {
      const extracted = extractYouTubeVideoId(winId);
      if (extracted) return extracted;
    }
  }

  // Fallback default: C0ObuvvAvms
  return DEFAULT_TRAILER_YOUTUBE_ID;
}

export function CinematicTrailerWindow({
  isOpen,
  onClose,
  youtubeVideoId,
  youtubeUrl,
  posterSrc = DEFAULT_POSTER_SRC,
}: CinematicTrailerWindowProps) {
  const [viewMode, setViewMode] = useState<TrailerViewMode>('normal');

  const resolvedVideoId = resolveYouTubeId(youtubeVideoId, youtubeUrl);
  const lenis = useExperienceStore((state) => state.lenis);

  // Manage Lenis Smooth Scroll based on modal visibility & mode
  useEffect(() => {
    if (isOpen) {
      if (viewMode === 'minimized') {
        lenis?.start();
      } else {
        lenis?.stop();
      }
    } else {
      lenis?.start();
    }
    return () => {
      lenis?.start();
    };
  }, [isOpen, viewMode, lenis]);

  // Reset viewMode when opened
  useEffect(() => {
    if (isOpen) {
      setViewMode('normal');
    }
  }, [isOpen]);

  // Keyboard controls (Escape to close/restore, F to maximize)
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (viewMode === 'maximized') {
          setViewMode('normal');
        } else {
          onClose();
        }
      } else if (e.key === 'f' || e.key === 'F') {
        setViewMode((prev) => (prev === 'maximized' ? 'normal' : 'maximized'));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, viewMode, onClose]);

  if (!isOpen) return null;

  const embedUrl = resolvedVideoId
    ? `https://www.youtube.com/embed/${resolvedVideoId}?autoplay=1&playsinline=1&controls=1&rel=0`
    : null;

  return createPortal(
    <>
      {/* Cinematic Blur Backdrop (active only in normal & maximized modes) */}
      <div
        className={`trailer-backdrop ${viewMode !== 'minimized' ? 'trailer-backdrop--active' : ''}`}
        onClick={viewMode === 'maximized' ? () => setViewMode('normal') : onClose}
        aria-hidden="true"
      />

      {/* Main Cinematic Video Theater Window */}
      <div
        className={`trailer-window trailer-window--${viewMode}`}
        role="dialog"
        aria-modal="true"
        aria-label="PREGAME Cinematic Trailer"
      >
        {/* Dynamic ambient backlight */}
        <div className="trailer-ambient-glow" aria-hidden="true" />

        {/* HUD Top Bar Header */}
        <header className="trailer-hud-header">
          <div className="trailer-hud-left">
            <div className="trailer-hud-badge">
              <span className="trailer-hud-pulse" />
              <span>{resolvedVideoId ? 'OFFICIAL TEASER' : 'YOUTUBE SETUP'}</span>
            </div>
            <span className="trailer-hud-title">PREGAME // OFFICIAL TRAILER</span>
            <span className="trailer-hud-spec">1080×1920 • 9:16</span>
          </div>

          <div className="trailer-hud-controls">
            {viewMode !== 'minimized' && (
              <button
                type="button"
                className="trailer-btn-icon"
                title="Picture-in-Picture Mini Mode"
                aria-label="Minimize to corner dock"
                onClick={() => setViewMode('minimized')}
              >
                <PictureInPicture2 size={16} />
              </button>
            )}

            <button
              type="button"
              className="trailer-btn-icon"
              title={viewMode === 'maximized' ? 'Restore Theater Mode' : 'Maximize Theater Mode'}
              aria-label={viewMode === 'maximized' ? 'Restore window size' : 'Maximize window'}
              onClick={() =>
                setViewMode((prev) => (prev === 'maximized' ? 'normal' : 'maximized'))
              }
            >
              {viewMode === 'maximized' ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>

            <button
              type="button"
              className="trailer-btn-icon trailer-btn-icon--close"
              title="Close Trailer"
              aria-label="Close trailer interface"
              onClick={onClose}
            >
              <X size={18} />
            </button>
          </div>
        </header>

        {/* Video Stage Container (Strict 9:16 Portrait Area) */}
        <div className="trailer-stage">
          <div className="trailer-stage-inner">
            {/* Embedded YouTube Player (Mounted strictly when modal is open and ID is available) */}
            {embedUrl ? (
              <iframe
                className="trailer-youtube-iframe"
                src={embedUrl}
                title="PREGAME Official Trailer"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            ) : (
              /* Awaiting YouTube Video ID Placeholder with immediate poster background */
              <>
                <img
                  src={posterSrc}
                  alt="PREGAME Trailer Poster"
                  className="trailer-poster-img"
                />

                <div className="trailer-scanlines" aria-hidden="true" />

                <div className="trailer-setup-overlay" onClick={(e: MouseEvent) => e.stopPropagation()}>
                  <div className="trailer-setup-card">
                    <div className="trailer-setup-badge">
                      <Video size={14} />
                      <span>YOUTUBE EMBED READY</span>
                    </div>
                    <h3 className="trailer-setup-title">PREGAME // OFFICIAL TRAILER</h3>
                    <p className="trailer-setup-specs">
                      1080×1920 • 9:16 PORTRAIT • EMBEDDED PLAYER
                    </p>
                    <div className="trailer-setup-info">
                      <div className="trailer-setup-row">
                        <span className="trailer-setup-key">Player:</span>
                        <span className="trailer-setup-val">YouTube Embed (Native Controls)</span>
                      </div>
                      <div className="trailer-setup-row">
                        <span className="trailer-setup-key">Status:</span>
                        <span className="trailer-setup-val">Awaiting Video ID or Link</span>
                      </div>
                      <div className="trailer-setup-row">
                        <span className="trailer-setup-key">Env Config:</span>
                        <code className="trailer-setup-code">VITE_YOUTUBE_TRAILER_ID</code>
                      </div>
                    </div>
                    <p className="trailer-setup-hint">
                      Set your YouTube Video ID or Shorts link in <code>.env</code> to activate playback.
                    </p>
                  </div>
                </div>
              </>
            )}

            {/* Minimized Dock Overlay (Hover to Restore) */}
            {viewMode === 'minimized' && (
              <div className="trailer-minimized-overlay">
                <button
                  type="button"
                  className="trailer-mini-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    setViewMode('normal');
                  }}
                >
                  <Maximize2 size={13} />
                  <span>EXPAND</span>
                </button>
                <button
                  type="button"
                  className="trailer-btn-icon trailer-btn-icon--close"
                  onClick={(e) => {
                    e.stopPropagation();
                    onClose();
                  }}
                >
                  <X size={14} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </>,
    document.body
  );
}
