import React from 'react';

// Silhouettes minimalistes et lisibles à distance (sol / barre fixe) pour distinguer instantanément BAS vs HAUT

export default function PostureCueGraphic({ discipline = 'pompes', state = 'up' }) {
  const isDown = state === 'down' || state === 'work' || state === 'hold';
  const strokeAccent = isDown ? 'var(--signal)' : 'var(--olive)';
  const strokeBody = 'var(--ink)';

  if (discipline === 'tractions') {
    // Barre fixe en haut : HAUT = menton au-dessus de la barre, BAS = bras tendus en suspension
    const headY = isDown ? 48 : 16;
    const shoulderY = isDown ? 58 : 28;
    const hipY = isDown ? 84 : 56;
    const footY = isDown ? 102 : 78;
    const elbowX = isDown ? 86 : 70;
    const elbowY = isDown ? 36 : 42;
    const elbowRX = isDown ? 114 : 130;

    return (
      <svg viewBox="0 0 200 110" className="w-40 h-22 mx-auto" aria-hidden="true">
        {/* Barre fixe */}
        <line x1="36" y1="18" x2="164" y2="18" stroke="var(--ink-muted)" strokeWidth="4" strokeLinecap="round" />
        {/* Bras gauche & droit */}
        <polyline
          points={`82,18 ${elbowX},${elbowY} 90,${shoulderY}`}
          fill="none"
          stroke={strokeAccent}
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="transition-all duration-200"
        />
        <polyline
          points={`118,18 ${elbowRX},${elbowY} 110,${shoulderY}`}
          fill="none"
          stroke={strokeAccent}
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="transition-all duration-200"
        />
        {/* Tête & buste */}
        <circle cx="100" cy={headY} r="7.5" fill={strokeBody} className="transition-all duration-200" />
        <line
          x1="100"
          y1={shoulderY}
          x2="100"
          y2={hipY}
          stroke={strokeBody}
          strokeWidth="8"
          strokeLinecap="round"
          className="transition-all duration-200"
        />
        {/* Jambes */}
        <line
          x1="96"
          y1={hipY}
          x2="94"
          y2={footY}
          stroke={strokeBody}
          strokeWidth="5.5"
          strokeLinecap="round"
          className="transition-all duration-200"
        />
        <line
          x1="104"
          y1={hipY}
          x2="106"
          y2={footY}
          stroke={strokeBody}
          strokeWidth="5.5"
          strokeLinecap="round"
          className="transition-all duration-200"
        />
      </svg>
    );
  }

  if (discipline === 'gainage') {
    // Gainage : BAS = sur les avant-bras, HAUT = planche bras tendus
    const shoulderY = isDown ? 64 : 44;
    const headY = isDown ? 58 : 37;
    const hipY = isDown ? 68 : 58;

    return (
      <svg viewBox="0 0 200 100" className="w-44 h-20 mx-auto" aria-hidden="true">
        <line x1="20" y1="84" x2="180" y2="84" stroke="var(--line-strong)" strokeWidth="2" strokeLinecap="round" />
        {/* Corps tendu */}
        <line
          x1="44"
          y1="82"
          x2="96"
          y2={hipY}
          stroke={strokeBody}
          strokeWidth="6"
          strokeLinecap="round"
          className="transition-all duration-200"
        />
        <line
          x1="96"
          y1={hipY}
          x2="142"
          y2={shoulderY}
          stroke={strokeAccent}
          strokeWidth="8"
          strokeLinecap="round"
          className="transition-all duration-200"
        />
        {/* Tête */}
        <circle cx="158" cy={headY} r="7" fill={strokeBody} className="transition-all duration-200" />
        {/* Appui avant-bras ou mains */}
        {isDown ? (
          <polyline
            points={`142,${shoulderY} 142,82 162,82`}
            fill="none"
            stroke={strokeAccent}
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <line
            x1="142"
            y1={shoulderY}
            x2="144"
            y2="82"
            stroke={strokeAccent}
            strokeWidth="5.5"
            strokeLinecap="round"
          />
        )}
      </svg>
    );
  }

  // Pompes par défaut : HAUT = bras tendus, BAS = poitrine ras du sol
  const shoulderY = isDown ? 68 : 38;
  const headY = isDown ? 63 : 32;
  const hipY = isDown ? 72 : 56;
  const elbowX = isDown ? 128 : 140;
  const elbowY = isDown ? 60 : 60;

  return (
    <svg viewBox="0 0 200 100" className="w-44 h-20 mx-auto" aria-hidden="true">
      <line x1="20" y1="84" x2="180" y2="84" stroke="var(--line-strong)" strokeWidth="2" strokeLinecap="round" />
      {/* Jambes */}
      <line
        x1="42"
        y1="82"
        x2="96"
        y2={hipY}
        stroke={strokeBody}
        strokeWidth="6"
        strokeLinecap="round"
        className="transition-all duration-200"
      />
      {/* Buste */}
      <line
        x1="96"
        y1={hipY}
        x2="142"
        y2={shoulderY}
        stroke={strokeBody}
        strokeWidth="8"
        strokeLinecap="round"
        className="transition-all duration-200"
      />
      {/* Tête */}
      <circle cx="158" cy={headY} r="7" fill={strokeBody} className="transition-all duration-200" />
      {/* Bras actif */}
      <polyline
        points={`142,${shoulderY} ${elbowX},${elbowY} 144,82`}
        fill="none"
        stroke={strokeAccent}
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="transition-all duration-200"
      />
    </svg>
  );
}
