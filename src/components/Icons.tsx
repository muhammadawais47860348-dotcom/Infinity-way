export function SunwayTitleLockup({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 460 128"
      className={className}
      role="img"
      aria-label="Sunway Runner"
    >
      {/* Rising daylight sun emblem positioned clearly above title */}
      <g transform="translate(230, 26)">
        <circle cx="0" cy="0" r="19" fill="#f2c14e" stroke="#8f5d1a" strokeWidth="2.4" />
        <path d="M-32 7 H32" stroke="#6f543b" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M-20 12 L-10 2 M0 12 L0 -1 M20 12 L10 2" stroke="#5c4632" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M-12 0 A12 12 0 0 1 12 0" fill="#fff4d1" opacity="0.65" />
      </g>

      {/* Main title lettering in warm espresso with sunlit ivory halo */}
      <text
        x="230"
        y="94"
        textAnchor="middle"
        fontFamily="'Barlow Condensed', sans-serif"
        fontWeight="700"
        fontSize="58"
        letterSpacing="2.5"
        fill="#332d26"
        stroke="#f7f3ea"
        strokeWidth="7"
        style={{ paintOrder: 'stroke fill' }}
      >
        SUNWAY RUNNER
      </text>

      {/* Crisp rail accent rule */}
      <line x1="88" y1="108" x2="372" y2="108" stroke="#c85a3f" strokeWidth="4" strokeLinecap="round" />
      <line x1="128" y1="116" x2="332" y2="116" stroke="#2e5e3f" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function CoinIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" fill="#f0bd36" stroke="#8c5f14" strokeWidth="2" />
      <circle cx="12" cy="12" r="6" fill="#d99b26" stroke="#fff2c2" strokeWidth="1" />
      <path d="M12 8.2v7.6M9.6 10.6h4.8" stroke="#fff7db" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function HeartSocketIcon({
  state,
  size = 24,
}: {
  state: 'full' | 'shield' | 'empty';
  size?: number;
}) {
  const fill =
    state === 'full' ? '#c85a3f' : state === 'shield' ? '#e8b42c' : 'rgba(220, 212, 198, 0.45)';
  const stroke =
    state === 'full' ? '#7a311f' : state === 'shield' ? '#7c5812' : '#7e7160';
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 20.5c-.3 0-.6-.1-.8-.3C7.1 16.5 3.5 13.3 3.5 9.2 3.5 6.4 5.7 4.2 8.4 4.2c1.6 0 3 .8 3.6 2 .6-1.2 2-2 3.6-2 2.7 0 4.9 2.2 4.9 5 0 4.1-3.6 7.3-7.7 11-.2.2-.5.3-.8.3z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {state !== 'empty' && (
        <path
          d="M6.8 8.3a2.4 2.4 0 0 1 2.2-1.7"
          stroke="#fff6e0"
          strokeWidth="1.5"
          strokeLinecap="round"
          fill="none"
        />
      )}
      {state === 'shield' && (
        <path
          d="M12 9.4v5.2M9.4 12h5.2"
          stroke="#fff9e6"
          strokeWidth="2"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

export function SkateboardIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="2.5" y="10" width="19" height="3.6" rx="1.8" fill="#c9975b" stroke="#5c4328" strokeWidth="1.6" />
      <circle cx="7" cy="15.8" r="2" fill="#c85a3f" stroke="#5c4328" strokeWidth="1.4" />
      <circle cx="17" cy="15.8" r="2" fill="#c85a3f" stroke="#5c4328" strokeWidth="1.4" />
    </svg>
  );
}

export function MagnetIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M7 5v7a5 5 0 0 0 10 0V5"
        fill="none"
        stroke="#c85a3f"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      <rect x="5" y="4" width="4" height="3.2" fill="#e6dfd1" stroke="#5c4938" strokeWidth="1.2" />
      <rect x="15" y="4" width="4" height="3.2" fill="#e6dfd1" stroke="#5c4938" strokeWidth="1.2" />
    </svg>
  );
}
