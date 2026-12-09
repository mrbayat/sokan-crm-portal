export function AuthNavalBackdrop() {
  return (
    <>
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.14]"
        aria-hidden
      >
        <svg className="aspect-square w-full max-w-[680px]" viewBox="0 0 600 600" fill="none">
          <defs>
            <linearGradient
              id="authRadarSweepGrad"
              x1="300"
              y1="300"
              x2="300"
              y2="40"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
            </linearGradient>
          </defs>

          <circle
            cx="300"
            cy="300"
            r="250"
            stroke="#93c5fd"
            strokeWidth="1"
            strokeDasharray="4 6"
          />
          <circle cx="300" cy="300" r="190" stroke="#93c5fd" strokeWidth="1" />
          <circle
            cx="300"
            cy="300"
            r="130"
            stroke="#93c5fd"
            strokeWidth="1"
            strokeDasharray="3 5"
          />
          <circle cx="300" cy="300" r="70" stroke="#d4af37" strokeWidth="1" />

          <line x1="300" y1="30" x2="300" y2="570" stroke="#93c5fd" strokeWidth="0.9" />
          <line x1="30" y1="300" x2="570" y2="300" stroke="#93c5fd" strokeWidth="0.9" />
          <line
            x1="110"
            y1="110"
            x2="490"
            y2="490"
            stroke="#93c5fd"
            strokeWidth="0.6"
            strokeDasharray="4 6"
          />
          <line
            x1="490"
            y1="110"
            x2="110"
            y2="490"
            stroke="#93c5fd"
            strokeWidth="0.6"
            strokeDasharray="4 6"
          />

          <polygon points="300,72 316,284 300,260 284,284" fill="#d4af37" fillOpacity="0.55" />
          <polygon points="300,528 316,316 300,340 284,316" fill="#93c5fd" fillOpacity="0.35" />
          <polygon points="528,300 316,316 340,300 316,284" fill="#93c5fd" fillOpacity="0.35" />
          <polygon points="72,300 284,316 260,300 284,284" fill="#93c5fd" fillOpacity="0.35" />

          <g className="auth-radar-sweep">
            <path
              d="M300 300 L300 50 A250 250 0 0 1 476.7 123.2 Z"
              fill="url(#authRadarSweepGrad)"
            />
            <line x1="300" y1="300" x2="300" y2="50" stroke="#38bdf8" strokeWidth="1.5" />
          </g>

          <circle cx="300" cy="300" r="6" fill="#d4af37" />
        </svg>
      </div>

      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-40 overflow-hidden"
        aria-hidden
      >
        <svg
          className="auth-wave-1 absolute bottom-0 left-[-5%] h-36 w-[112%]"
          viewBox="0 0 1200 130"
          preserveAspectRatio="none"
          fill="none"
        >
          <path
            d="M0,65 C220,15 410,110 640,60 C870,10 1030,95 1200,50 L1200,130 L0,130 Z"
            fill="#1d4ed8"
            fillOpacity="0.18"
          />
        </svg>
        <svg
          className="auth-wave-2 absolute bottom-0 left-[-6%] h-32 w-[114%]"
          viewBox="0 0 1200 110"
          preserveAspectRatio="none"
          fill="none"
        >
          <path
            d="M0,55 C260,105 460,15 720,62 C950,100 1070,35 1200,65 L1200,110 L0,110 Z"
            fill="#38bdf8"
            fillOpacity="0.15"
          />
        </svg>
        <svg
          className="auth-wave-3 absolute bottom-0 left-[-4%] h-24 w-[110%]"
          viewBox="0 0 1200 86"
          preserveAspectRatio="none"
          fill="none"
        >
          <path
            d="M0,42 C180,75 420,12 670,48 C890,80 1050,24 1200,46 L1200,86 L0,86 Z"
            fill="#1d4ed8"
            fillOpacity="0.15"
          />
        </svg>
      </div>
    </>
  );
}
