// The soft map behind the Desk, as on the approved boards: the same drawing, blurred.
export function DeskBackdrop() {
  return (
    <div className="desk-bg" aria-hidden="true">
      <svg viewBox="0 0 1440 1700" preserveAspectRatio="xMidYMid slice">
        <rect width="1440" height="1700" style={{ fill: 'var(--map-land)' }} />
        <path d="M-40 -40 L 520 -40 C 430 120 300 220 120 300 C 40 330 -20 360 -40 380 Z" style={{ fill: 'var(--map-water)' }} />
        <path
          d="M980 -40 C 1000 120 1080 200 1100 320 C 1110 420 1060 470 980 520 C 900 560 760 560 640 600 C 560 625 470 640 380 700"
          style={{ stroke: 'var(--map-water)', strokeWidth: 46, fill: 'none' }}
        />
        <ellipse cx="1050" cy="560" rx="120" ry="70" style={{ fill: 'var(--map-green)' }} />
        <ellipse cx="300" cy="640" rx="110" ry="60" style={{ fill: 'var(--map-green)' }} />
        <path d="M40 900 C 300 640 520 520 760 420 S 1180 180 1500 -40" style={{ stroke: 'var(--map-motorway)', strokeWidth: 14, fill: 'none' }} />
        <path d="M0 520 L 1440 380 M 0 760 L 1440 640 M 260 0 L 420 900 M 860 0 L 760 900 M 1200 0 L 1140 900" style={{ stroke: 'var(--map-road)', strokeWidth: 7, fill: 'none' }} />
        <g style={{ fill: 'var(--bld-high)' }}>
          <rect x="700" y="400" width="44" height="64" />
          <rect x="760" y="430" width="30" height="40" />
          <rect x="1120" y="300" width="46" height="70" />
          <rect x="1180" y="340" width="30" height="50" />
          <rect x="300" y="720" width="36" height="44" />
          <rect x="360" y="700" width="40" height="40" />
        </g>
        <g style={{ fill: 'var(--bld-mid)' }}>
          <rect x="640" y="470" width="60" height="30" />
          <rect x="1060" y="260" width="50" height="40" />
          <rect x="240" y="760" width="40" height="40" />
          <rect x="420" y="780" width="50" height="34" />
        </g>
      </svg>
    </div>
  );
}
