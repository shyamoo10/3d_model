export function Icon({ name, size = 18, className = '' }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.6,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    className,
    'aria-hidden': true,
  }
  switch (name) {
    case 'upload':
      return (
        <svg {...common}>
          <path d="M12 16V4" />
          <path d="M7.5 8.5 12 4l4.5 4.5" />
          <path d="M4.5 15.5V18a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-2.5" />
        </svg>
      )
    case 'sparkle':
      return (
        <svg {...common}>
          <path d="M12 3.5 13.9 9l5.6 1.9-5.6 1.9L12 18.4l-1.9-5.6L4.5 10.9 10.1 9 12 3.5Z" />
          <path d="M18.5 16.5l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2Z" />
        </svg>
      )
    case 'lock':
      return (
        <svg {...common}>
          <rect x="5" y="10.5" width="14" height="9" rx="2.2" />
          <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
        </svg>
      )
    case 'rotate':
      return (
        <svg {...common}>
          <path d="M20 12a8 8 0 1 1-2.7-6" />
          <path d="M20 3.6V8h-4.4" />
        </svg>
      )
    case 'orbit':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <ellipse cx="12" cy="12" rx="9.2" ry="4.4" transform="rotate(-24 12 12)" />
        </svg>
      )
    case 'reset':
      return (
        <svg {...common}>
          <path d="M4.5 10.5A8 8 0 1 1 6 17" />
          <path d="M4 4.5v6h6" />
        </svg>
      )
    case 'person':
      return (
        <svg {...common}>
          <circle cx="12" cy="7" r="3.2" />
          <path d="M5.5 20c.4-3.6 3-5.8 6.5-5.8s6.1 2.2 6.5 5.8" />
        </svg>
      )
    case 'check':
      return (
        <svg {...common}>
          <path d="M5 12.5 9.6 17 19 7" />
        </svg>
      )
    case 'alert':
      return (
        <svg {...common}>
          <path d="M12 4.2 21 20H3L12 4.2Z" />
          <path d="M12 10v4.2" />
          <circle cx="12" cy="17" r=".6" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'close':
      return (
        <svg {...common}>
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      )
    case 'info':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 11v5.2" />
          <circle cx="12" cy="8" r=".6" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'hanger':
      return (
        <svg {...common}>
          <path d="M12 8.2V7.4a2.2 2.2 0 1 1 2.2-2.2" />
          <path d="M12 8.2 3.6 14.4a1 1 0 0 0 .6 1.8h15.6a1 1 0 0 0 .6-1.8L12 8.2Z" />
        </svg>
      )
    default:
      return null
  }
}

const GLYPHS = {
  tee: (
    <>
      <path d="M24 14 32 10.5 40 14 52.5 20.5 47.5 29.5 42 26v26H22V26l-5.5 3.5L11.5 20.5Z" />
      <path d="M27 12.5c1 3 2.6 4.4 5 4.4s4-1.4 5-4.4" />
    </>
  ),
  sweater: (
    <>
      <path d="M24 14 32 10.5 40 14l11 7-5 10-5-3v25H23V28l-5 3-5-10Z" />
      <path d="M24 52h16M10.5 28.5l4.5 2M53.5 28.5 49 30.5" />
    </>
  ),
  hoodie: (
    <>
      <path d="M24 17c1.6-5 4.4-7.5 8-7.5s6.4 2.5 8 7.5l10.5 6-5.5 10-4.5-3v23H23.5V30l-4.5 3-5.5-10Z" />
      <path d="M26 17.5c1.6 4 3.6 5.8 6 5.8s4.4-1.8 6-5.8" />
      <path d="M25 39h14v9H25z" />
    </>
  ),
  jacket: (
    <>
      <path d="M23 15 32 12l9 3 10.5 6.5-5 10-5-3.5V53H22.5V28l-5 3.5-5-10Z" />
      <path d="M32 12v41" />
      <path d="M36.5 36h6M36.5 41h6" />
    </>
  ),
  dress: (
    <>
      <path d="M25.5 13.5h13l1 12.5 9.5 27H15l9.5-27Z" />
      <path d="M27 13.5 25 6.5M37 13.5l2-7" />
      <path d="M24.5 26h15" />
    </>
  ),
  jeans: (
    <>
      <path d="M22.5 12h19l2 41h-8l-3.5-24-3.5 24h-8Z" />
      <path d="M22.5 18h19M32 12v17" />
    </>
  ),
}

export function GarmentGlyph({ type }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" fill="none">
      <g stroke="rgba(10,11,13,0.5)" strokeWidth="1.1" strokeLinejoin="round">
        <g fill="var(--glyph-fill, #cfd3d8)">{GLYPHS[type] || GLYPHS.tee}</g>
      </g>
    </svg>
  )
}
