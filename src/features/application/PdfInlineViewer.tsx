import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';

interface PdfInlineViewerProps {
  url: string;
}

interface PageItemProps {
  pdf: PDFDocumentProxy;
  pageNumber: number;
  containerWidth: number;
}

function PdfPageItem({ pdf, pageNumber, containerWidth }: PageItemProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    let renderTask: any = null;

    async function renderPage() {
      try {
        const page = await pdf.getPage(pageNumber);
        if (cancelled || !canvasRef.current) return;

        const baseViewport = page.getViewport({ scale: 1.0 });
        const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);

        // Fit width cleanly to available container width with padding
        const targetWidth = Math.max(containerWidth || 340, 280);
        const scaleByWidth = (targetWidth / baseViewport.width) * dpr;

        // Cap scale to ensure canvas dimension doesn't exceed safe mobile canvas bounds (4096px)
        const maxScaleByHeight = 4096 / baseViewport.height;
        const renderScale = Math.min(scaleByWidth, maxScaleByHeight);

        const viewport = page.getViewport({ scale: renderScale });
        const canvas = canvasRef.current;
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.style.width = '100%';
        canvas.style.height = 'auto';

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        renderTask = page.render({
          canvasContext: ctx,
          viewport,
        });

        await renderTask.promise;
      } catch (err: any) {
        if (err?.name !== 'RenderingCancelledException') {
          console.error(`Error rendering PDF page ${pageNumber}:`, err);
        }
      }
    }

    renderPage();

    return () => {
      cancelled = true;
      if (renderTask) {
        try {
          renderTask.cancel();
        } catch {}
      }
    };
  }, [pdf, pageNumber, containerWidth]);

  return (
    <div className="pdf-page-wrapper" style={{ touchAction: 'pan-y' }}>
      <canvas
        ref={canvasRef}
        className="pdf-page-canvas"
        style={{ touchAction: 'pan-y', pointerEvents: 'none' }}
      />
    </div>
  );
}

export default function PdfInlineViewer({ url }: PdfInlineViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(360);
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [pageNumbers, setPageNumbers] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Measure container width and adjust on resize
  useEffect(() => {
    if (!containerRef.current) return;

    const updateWidth = () => {
      if (containerRef.current) {
        // Subtract horizontal padding if any
        const measured = containerRef.current.clientWidth;
        if (measured > 0) {
          setContainerWidth(measured);
        }
      }
    };

    updateWidth();

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const measured = entry.contentRect.width;
        if (measured > 0) {
          setContainerWidth(measured);
        }
      }
    });

    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  // Dynamically load PDF.js and fetch document on mount
  useEffect(() => {
    let cancelled = false;

    async function loadPdf() {
      try {
        setLoading(true);
        setError(null);

        const pdfjsLib = await import('pdfjs-dist');
        if (cancelled) return;

        try {
          pdfjsLib.GlobalWorkerOptions.workerSrc = '/assets/documents/pdf.worker.min.mjs';
        } catch {
          // If worker script path cannot be assigned, pdfjs-dist falls back to main thread
        }

        const loadingTask = pdfjsLib.getDocument({
          url,
          cMapPacked: true,
        });

        const pdf = await loadingTask.promise;
        if (cancelled) return;

        const pages = Array.from({ length: pdf.numPages }, (_, i) => i + 1);
        setPdfDoc(pdf);
        setPageNumbers(pages);
        setLoading(false);
      } catch (err) {
        if (cancelled) return;
        console.error('Failed to load PDF via in-app viewer:', err);
        setError('Could not load the guide document.');
        setLoading(false);
      }
    }

    loadPdf();

    return () => {
      cancelled = true;
    };
  }, [url]);

  if (loading) {
    return (
      <div className="pdf-inline-loader">
        <span className="submit-spinner" aria-hidden="true" />
        <span className="pdf-inline-loader-text">LOADING GUIDE...</span>
      </div>
    );
  }

  if (error || !pdfDoc) {
    return (
      <div className="pdf-viewer-fallback-card">
        <div className="pdf-viewer-fallback-icon" aria-hidden="true">📄</div>
        <h3 className="pdf-viewer-fallback-title">VIDEO SUBMISSION GUIDE</h3>
        <p className="pdf-viewer-fallback-desc">
          {error || 'Unable to display the PDF document inside this window.'}
        </p>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="pdf-viewer-fallback-action-btn"
          data-cursor-hover
        >
          <span>VIEW FULL PDF DOCUMENT ↗</span>
        </a>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="pdf-inline-scroll-container"
      data-lenis-prevent
      style={{ touchAction: 'pan-y', overscrollBehaviorY: 'contain' }}
    >
      <div className="pdf-inline-pages-stack" style={{ touchAction: 'pan-y' }}>
        {pageNumbers.map((num) => (
          <PdfPageItem
            key={num}
            pdf={pdfDoc}
            pageNumber={num}
            containerWidth={containerWidth}
          />
        ))}
      </div>
    </div>
  );
}
