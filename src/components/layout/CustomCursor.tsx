import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

/**
 * PREGAME NATIVE CURSOR & CLICK EFFECT
 *
 * Normal cursor movement is 100% handled by the browser's native OS hardware cursor
 * via CSS cursor: url(...) with ZERO JavaScript overhead, ZERO RAF, ZERO lag.
 *
 * This component ONLY provides the event-driven click-glow pulse on mousedown/pointerdown:
 * 1. Briefly flashes intensified red glow at the click hotspot.
 * 2. Smoothly fades back to the normal native cursor glow via CSS keyframes.
 * 3. Never moves with the mouse (zero mousemove listeners).
 * 4. Never delays or intercepts clicks (passive listener, pointer-events: none).
 * 5. Does not scale, reposition, or alter the native cursor.
 */
export function CustomCursor() {
  const pulseRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Disable completely on touch devices
    if (window.matchMedia('(pointer: coarse)').matches) {
      return;
    }

    const pulseEl = pulseRef.current;
    if (!pulseEl) return;

    const handlePointerDown = (e: PointerEvent) => {
      // Only react to primary left mouse clicks
      if (e.button !== 0) return;

      // Position the glow pulse precisely over the pointer hotspot (2px display offset)
      pulseEl.style.transform = `translate3d(${e.clientX - 2}px, ${e.clientY - 2}px, 0)`;

      // Restart CSS animation for the smooth return
      pulseEl.classList.remove('pregame-click-glow--active');
      void pulseEl.offsetWidth; // Trigger reflow to restart animation reliably
      pulseEl.classList.add('pregame-click-glow--active');
    };

    const handleAnimationEnd = () => {
      pulseEl.classList.remove('pregame-click-glow--active');
    };

    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    pulseEl.addEventListener('animationend', handleAnimationEnd);

    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      pulseEl.removeEventListener('animationend', handleAnimationEnd);
    };
  }, []);

  return createPortal(
    <div
      ref={pulseRef}
      className="pregame-click-glow"
      aria-hidden="true"
    >
      <svg
        className="pregame-click-glow__svg"
        width="24"
        height="32"
        viewBox="0 0 120 160"
      >
        <g transform="translate(10, 10)">
          {/* Intense red explosive aura */}
          <path
            d="M 0 0 L 98 98 L 38 98 L 0 140 Z"
            fill="none"
            stroke="#ff0a00"
            strokeWidth="24"
            strokeLinejoin="round"
            opacity="0.8"
          />
          <path
            d="M 0 0 L 98 98 L 38 98 L 0 140 Z"
            fill="none"
            stroke="#ff3333"
            strokeWidth="16"
            strokeLinejoin="round"
            opacity="0.9"
          />
          {/* White-hot center stroke */}
          <path
            d="M 0 0 L 98 98 L 38 98 L 0 140 Z"
            fill="#000000"
            stroke="#ffffff"
            strokeWidth="8"
            strokeLinejoin="round"
          />
        </g>
      </svg>
    </div>,
    document.body,
  );
}
