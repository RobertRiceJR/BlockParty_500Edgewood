// Sticker-sheet SVG decor: popsicle logo, wavy dividers, street-sign headers.
// All inline SVG — no network requests, colors ride on CSS custom properties.

export function PopsicleLogo({ size = 44 }) {
  return (
    <svg
      className="pop-logo"
      width={size}
      height={size * (88 / 64)}
      viewBox="0 0 64 88"
      role="img"
      aria-label="Popsicle logo"
    >
      {/* stick */}
      <rect x="27" y="56" width="10" height="27" rx="5" fill="#E3B77E" stroke="#3B2A20" strokeWidth="3" />
      {/* body — coral with a grape melt band */}
      <path
        d="M12 24 a20 20 0 0 1 40 0 v26 a6 6 0 0 1 -6 6 h-28 a6 6 0 0 1 -6 -6 z"
        fill="#FF5D5D"
        stroke="#3B2A20"
        strokeWidth="3"
      />
      <path
        d="M12 40 q8 -5 16 0 t16 0 v10 a6 6 0 0 1 -6 6 h-20 a6 6 0 0 1 -6 -6 z"
        fill="#9B5DE5"
        stroke="#3B2A20"
        strokeWidth="3"
      />
      {/* gloss */}
      <ellipse cx="23" cy="19" rx="4.5" ry="7" fill="#FFF6E9" opacity="0.85" transform="rotate(-18 23 19)" />
    </svg>
  );
}

// Two stacked wave paths (ink offset behind accent) = hard offset shadow, no blur.
const WAVE_PATH =
  'M0 10 Q 20 0 40 10 T 80 10 T 120 10 T 160 10 T 200 10 T 240 10 T 280 10 T 320 10 T 360 10 T 400 10 V 20 Q 380 30 360 20 T 320 20 T 280 20 T 240 20 T 200 20 T 160 20 T 120 20 T 80 20 T 40 20 T 0 20 Z';

export function WavyDivider({ color = 'var(--ink)' }) {
  return (
    <svg
      className="wavy-divider"
      viewBox="0 0 400 34"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <path d={WAVE_PATH} fill="var(--ink)" transform="translate(4 8)" />
      <path d={WAVE_PATH} fill={color} transform="translate(0 4)" />
    </svg>
  );
}

// Street-sign section header: accent plate, bolt heads, count chip.
export function StreetSign({ title, emoji, covered, total, houseRule, wide }) {
  const allCovered = total > 0 && covered === total;
  const chipText =
    total === 0
      ? null
      : covered === 0
        ? `0 of ${total} — wide open!`
        : `${covered} of ${total} covered`;
  return (
    <div className={`street-sign${wide ? ' street-sign--wide' : ''}`}>
      <div className="street-sign-plate">
        <h2 className="street-sign-title">
          <span className="street-sign-emoji" aria-hidden="true">
            {emoji}
          </span>
          {title}
        </h2>
        {chipText && (
          <span className={`count-chip${allCovered ? ' count-chip--done' : ''}`}>
            {allCovered ? `all ${total} covered! ✓` : chipText}
          </span>
        )}
      </div>
      {houseRule && <p className="street-sign-rule">{houseRule}</p>}
    </div>
  );
}
