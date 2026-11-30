import React, { useMemo } from 'react';

const PHASE_COLORS = {
  work: 'var(--signal)',
  down: 'var(--signal)',
  rest: 'var(--olive)',
  up: 'var(--olive)',
  ready: 'var(--ochre)',
  hold: 'var(--signal)',
  neutral: 'var(--ink)',
};

export default function ChronoDial({
  progress = 0, // 0..1
  phase = 'work', // 'work' | 'down' | 'rest' | 'up' | 'ready' | 'hold' | 'neutral'
  phaseLabel = 'EFFORT',
  mainValue = '00:20',
  subLabel = '',
  secondaryText = '',
  size = 264,
}) {
  const clamped = Math.max(0, Math.min(1, Number(progress) || 0));
  const strokeColor = PHASE_COLORS[phase] || PHASE_COLORS.work;

  const radius = 114;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped);

  const ticks = useMemo(() => {
    const arr = [];
    for (let i = 0; i < 60; i++) {
      const angle = (i * 6 - 90) * (Math.PI / 180);
      const isMajor = i % 15 === 0;
      const isMedium = i % 5 === 0 && !isMajor;
      const rOuter = 132;
      const rInner = isMajor ? 122 : isMedium ? 125 : 128;
      arr.push({
        i,
        x1: 140 + Math.cos(angle) * rInner,
        y1: 140 + Math.sin(angle) * rInner,
        x2: 140 + Math.cos(angle) * rOuter,
        y2: 140 + Math.sin(angle) * rOuter,
        isMajor,
        isMedium,
      });
    }
    return arr;
  }, []);

  return (
    <div
      className="relative mx-auto flex items-center justify-center select-none"
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 280 280"
        className="w-full h-full overflow-visible"
        aria-hidden="true"
      >
        {/* 60 graduations de chronomètre suisse */}
        {ticks.map((t) => (
          <line
            key={t.i}
            x1={t.x1}
            y1={t.y1}
            x2={t.x2}
            y2={t.y2}
            stroke={t.isMajor ? 'var(--ink-secondary)' : 'var(--line-strong)'}
            strokeWidth={t.isMajor ? 2 : t.isMedium ? 1.4 : 1}
            strokeLinecap="round"
            opacity={t.isMajor ? 0.85 : t.isMedium ? 0.55 : 0.35}
          />
        ))}

        {/* Piste de fond mate */}
        <circle
          cx="140"
          cy="140"
          r={radius}
          fill="none"
          stroke="var(--line)"
          strokeWidth="8"
        />

        {/* Arc de progression précis */}
        <circle
          cx="140"
          cy="140"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform="rotate(-90 140 140)"
          style={{ transition: 'stroke 0.16s ease' }}
        />
      </svg>

      {/* Affichage central à fort contraste */}
      <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
        <span
          className="mono-nums text-[11px] font-bold tracking-[0.14em] uppercase px-2.5 py-0.5 rounded-md border mb-2"
          style={{
            color: strokeColor,
            borderColor: 'var(--line-strong)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          {phaseLabel}
        </span>

        <div className="mono-nums text-[46px] sm:text-[50px] font-bold leading-none tracking-tight text-[var(--ink)]">
          {mainValue}
        </div>

        {subLabel && (
          <p className="mt-2.5 text-xs font-semibold text-[var(--ink-secondary)] max-w-[175px] truncate">
            {subLabel}
          </p>
        )}

        {secondaryText && (
          <p className="mt-0.5 mono-nums text-[11px] text-[var(--ink-muted)]">
            {secondaryText}
          </p>
        )}
      </div>
    </div>
  );
}
