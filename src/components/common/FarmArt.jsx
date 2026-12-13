/** Decorative farm scene: sun, hills and a poultry house. */
export default function FarmArt({ className = '', fit = 'slice' }) {
  return (
    // The left edge fades out so the hills do not end in a hard line.
    <svg style={{ maskImage: 'linear-gradient(to right, transparent, black 35%)' }} viewBox="0 0 320 140" className={className} aria-hidden="true" preserveAspectRatio={`xMaxYMax ${fit}`}>
      <circle cx="250" cy="42" r="24" fill="#f2b441" />
      <circle cx="250" cy="42" r="36" fill="#f2b441" opacity="0.18" />
      <path d="M0 110 Q70 62 150 96 T320 78 V140 H0Z" fill="#fff" opacity="0.1" />
      <path d="M0 128 Q90 92 180 118 T320 106 V140 H0Z" fill="#fff" opacity="0.14" />
      <g transform="translate(150 64)">
        <path d="M0 24 L46 0 L92 24Z" fill="#f2b441" />
        <rect x="6" y="24" width="80" height="38" fill="#fff" opacity="0.92" />
        <rect x="38" y="38" width="16" height="24" rx="2" fill="#1d6846" />
        <rect x="14" y="34" width="14" height="11" rx="1.5" fill="#1d6846" opacity="0.6" />
        <rect x="64" y="34" width="14" height="11" rx="1.5" fill="#1d6846" opacity="0.6" />
      </g>
    </svg>
  )
}
