import { useEffect, useCallback, useRef, lazy, Suspense } from 'react';
import { createPortal } from 'react-dom';
import { soundManager } from '../../lib/soundManager';
import { useExperienceStore } from '../../store/useExperienceStore';
import { useUIStore } from '../../store/useUIStore';
import './videoSubmissionGuide.css';

const PdfInlineViewer = lazy(() => import('./PdfInlineViewer'));

/**
 * SOURCE OF TRUTH FOR THE OFFICIAL VIDEO SUBMISSION GUIDE PDF.
 * Located in the project's public asset documents directory:
 *   File path: /public/assets/documents/VIDEO SUBMISSION GUIDE.pdf
 *   Clean path: /public/assets/documents/video-submission-guide.pdf
 *
 * To swap or replace the PDF in the future, simply place the new PDF
 * at /public/assets/documents/VIDEO SUBMISSION GUIDE.pdf or update the path below.
 */
export const OFFICIAL_VIDEO_GUIDE_PDF = '/assets/documents/video-submission-guide.pdf';
export const OFFICIAL_VIDEO_GUIDE_DOWNLOAD_NAME = 'PREGAME_Video_Submission_Guide.pdf';

export interface VideoSubmissionGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function VideoSubmissionGuideModal({ isOpen, onClose }: VideoSubmissionGuideModalProps) {
  const lenis = useExperienceStore((state) => state.lenis);
  const setFormOpen = useExperienceStore((state) => state.setFormOpen);
  const previousHashRef = useRef<string>('');

  // Lock body scroll, pause Lenis, and freeze background 3D canvas frameloop while open
  useEffect(() => {
    if (isOpen) {
      previousHashRef.current = window.location.hash || '#apply';
      lenis?.stop();
      setFormOpen(true);
      document.body.style.overflow = 'hidden';

      // Update URL hash for history/refresh support without breaking navigation
      if (window.location.hash !== '#video-guide') {
        window.history.pushState({ modal: 'video-guide' }, '', '#video-guide');
      }
    } else {
      const isParentModalOpen = Boolean(
        useUIStore.getState().activeModal ||
        (typeof document !== 'undefined' && document.querySelector('.application-page-wrapper'))
      );
      if (isParentModalOpen) {
        lenis?.stop();
        setFormOpen(true);
        document.body.style.overflow = 'hidden';
      } else {
        lenis?.start();
        setFormOpen(false);
        document.body.style.overflow = '';
      }
    }

    return () => {
      const isParentModalOpen = Boolean(
        useUIStore.getState().activeModal ||
        (typeof document !== 'undefined' && document.querySelector('.application-page-wrapper'))
      );
      if (isParentModalOpen) {
        lenis?.stop();
        setFormOpen(true);
        document.body.style.overflow = 'hidden';
      } else {
        lenis?.start();
        setFormOpen(false);
        document.body.style.overflow = '';
      }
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

  // Handle browser Back button (popstate)
  useEffect(() => {
    if (!isOpen) return;

    const handlePopState = () => {
      onClose();
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [isOpen, onClose]);

  // Close handler
  const handleClose = useCallback(() => {
    soundManager.playButtonClick();
    // Restore previous hash if still on #video-guide
    if (window.location.hash === '#video-guide') {
      const restoreHash = previousHashRef.current || '#apply';
      window.history.replaceState({ modal: 'apply' }, '', restoreHash);
    }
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

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      data-lenis-prevent
      className="pdf-viewer-backdrop pdf-viewer-backdrop--open"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-viewer-title"
    >
      <div
        data-lenis-prevent
        className="pdf-viewer-window"
        onClick={(e) => e.stopPropagation()}
        style={{ touchAction: 'pan-y' }}
      >
        {/* ========================================================
            FIXED TOP BAR
            Left: PREGAME • VIDEO SUBMISSION GUIDE
            Right: PDF ↗  +  × CLOSE
            ======================================================== */}
        <header className="pdf-viewer-topbar">
          <div className="pdf-viewer-brand">
            <span className="pdf-viewer-brand-title">PREGAME</span>
            <span className="pdf-viewer-bullet" aria-hidden="true">•</span>
            <h2 id="pdf-viewer-title" className="pdf-viewer-doc-title">
              VIDEO SUBMISSION GUIDE
            </h2>
          </div>

          <div className="pdf-viewer-actions">
            <a
              href={OFFICIAL_VIDEO_GUIDE_PDF}
              target="_blank"
              rel="noopener noreferrer"
              className="pdf-viewer-open-link"
              aria-label="Open PDF in new tab"
              data-cursor-hover
            >
              <span>PDF ↗</span>
            </a>
            <button
              type="button"
              className="pdf-viewer-close-btn"
              onClick={handleClose}
              aria-label="Close PDF Viewer"
              data-cursor-hover
            >
              <span>× CLOSE</span>
            </button>
          </div>
        </header>

        {/* ========================================================
            LIGHTWEIGHT IN-APP PDF VIEWER AREA
            Renders PDF document inline on canvas.
            Loads only when opened. Zero mobile download prompt!
            ======================================================== */}
        <div
          className="pdf-viewer-frame-container"
          data-lenis-prevent
          style={{ touchAction: 'pan-y' }}
        >
          <Suspense
            fallback={
              <div className="pdf-inline-loader">
                <span className="submit-spinner" aria-hidden="true" />
                <span className="pdf-inline-loader-text">LOADING GUIDE...</span>
              </div>
            }
          >
            <PdfInlineViewer url={OFFICIAL_VIDEO_GUIDE_PDF} />
          </Suspense>
        </div>
      </div>
    </div>,
    document.body
  );
}

// Re-export as UploadInstructionsModal for backward compatibility
export { VideoSubmissionGuideModal as UploadInstructionsModal };
