export function Wings() {
  return (
    <svg className="wings" aria-hidden="true" viewBox="0 0 240 92" fill="none" stroke="currentColor">
      <defs>
        <g id="wing" strokeWidth="2" strokeLinejoin="round">
          <path
            d="M91 42 Q55 37 9 27 Q17 41 37 44 L86 53 M26 42 Q34 54 52 55 L86 59 M42 53 Q52 65 86 66 M60 62 Q71 72 88 71"
            fill="currentColor"
          />
          <path
            stroke="#ffdca1"
            strokeWidth="1.5"
            d="M23 35L85 48 M33 43L85 55 M47 53L85 61 M61 62L85 67"
          />
        </g>
      </defs>
      <use href="#wing" />
      <use href="#wing" transform="translate(240 0) scale(-1 1)" />
      {Array.from({ length: 25 }, (_, i) => (
        <path
          key={i}
          strokeWidth="1.3"
          d={'M120 30V' + (i % 2 ? 17 : 10)}
          transform={'rotate(' + (i - 12) * 6 + ' 120 58)'}
        />
      ))}
      <path d="M120 1L122 10L128 12L122 14L120 23L118 14L112 12L118 10Z" fill="currentColor" />
      <g strokeWidth="2.6" strokeLinejoin="round">
        <rect x="84" y="36" width="72" height="46" rx="2" fill="#ffebbc" />
        <path d="M85 81L113 58M155 81L127 58M85 38L118 62Q120 64 122 62L155 38" />
      </g>
      <circle cx="120" cy="60" r="8" fill="#a13421" stroke="#ffe7b3" strokeWidth="1.4" />
      <circle cx="120" cy="60" r="5" stroke="#e49165" />
    </svg>
  )
}

export function Postmark() {
  return (
    <svg viewBox="0 0 132 72" className="postmark" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.2">
        <circle cx="95" cy="36" r="34" />
        <circle cx="95" cy="36" r="31" />
        <path d="M65 26H125 M65 46H125" />
        {[0, 6, 12, 18].map((y) => (
          <path key={y} d="M1 30 Q12 21 26 28 T53 30 T71 26" transform={'translate(0 ' + y + ')'} />
        ))}
      </g>
      <g fill="currentColor" textAnchor="middle" fontWeight="bold">
        <text x="95" y="21" fontSize="13">
          横 濱
        </text>
        <text x="95" y="40" fontSize="13">
          1913.11
        </text>
        <text x="95" y="58" fontSize="9">
          JAPAN
        </text>
      </g>
    </svg>
  )
}
