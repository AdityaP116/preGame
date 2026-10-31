import React from 'react';

export interface MobileSwipeGuidanceProps {
  direction?: 'horizontal' | 'vertical';
  text?: string;
  className?: string;
  style?: React.CSSProperties;
}

export function MobileSwipeGuidance({
  direction = 'horizontal',
  text,
  className = '',
  style,
}: MobileSwipeGuidanceProps) {
  const isVertical = direction === 'vertical';
  const label = text ?? (isVertical ? 'SWIPE UP' : 'SWIPE LEFT');

  return (
    <div
      className={`pg-swipe-guidance ${className}`.trim()}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 10,
        padding: '8px 18px',
        borderRadius: 9999,
        background: 'rgba(10, 10, 10, 0.75)',
        border: '1px solid rgba(255, 255, 255, 0.12)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        pointerEvents: 'none',
        userSelect: 'none',
        zIndex: 50,
        ...style,
      }}
      aria-hidden="true"
    >
      <span
        style={{
          width: 6,
          height: 6,
          borderRadius: '50%',
          background: '#e10600',
          boxShadow: '0 0 8px #e10600',
          flexShrink: 0,
        }}
      />
      <span
        style={{
          fontFamily: 'Arial Narrow, Arial, sans-serif',
          fontSize: 'clamp(11px, 0.85vw, 13px)',
          fontWeight: 700,
          letterSpacing: '0.14em',
          textTransform: 'uppercase',
          color: '#d1d5db',
          whiteSpace: 'nowrap',
        }}
      >
        {label}
      </span>
    </div>
  );
}
