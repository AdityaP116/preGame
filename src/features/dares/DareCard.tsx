import React from 'react';
import type { DareItem } from './dare.types';

export interface DareCardProps {
  dare: DareItem;
}

export const DareCard = React.memo(function DareCard({ dare }: DareCardProps) {
  const isFinalBoss = Boolean(dare.isFinalBoss);
  const formattedNumber = String(dare.number).padStart(3, '0');
  const numberText = isFinalBoss
    ? (dare.numberLabel || `BOSS 0${dare.number}`)
    : `#${formattedNumber}`;

  return (
    <article
      className={`dare-row ${isFinalBoss ? 'dare-row--final-boss' : ''}`}
      data-cursor-hover
      tabIndex={0}
      aria-label={`Dare ${numberText}: ${dare.title}`}
    >
      <div className="dare-row__header">
        <div className="dare-row__lead">
          <span className="dare-row__number" aria-hidden="true">
            {numberText}
          </span>
          <h3 className="dare-row__title">{dare.title}</h3>
        </div>

        <div className="dare-row__badges">
          {isFinalBoss ? (
            <span className="dare-row__boss-badge">
              <span className="dare-row__boss-dot" aria-hidden="true" />
              FINAL BOSS
            </span>
          ) : dare.locationTip ? (
            <span className="dare-row__location-badge">
              <span className="dare-row__pin-icon" aria-hidden="true">📍</span>
              <span>{dare.locationTip}</span>
            </span>
          ) : null}
        </div>
      </div>

      {dare.description ? (
        <p className="dare-row__text">{dare.description}</p>
      ) : null}

      {isFinalBoss && dare.locationTip && (
        <div className="dare-row__footer">
          <span className="dare-row__location-meta">
            <span className="dare-row__pin-icon" aria-hidden="true">📍</span>
            <span>Recommended Arena: {dare.locationTip}</span>
          </span>
        </div>
      )}
    </article>
  );
});
