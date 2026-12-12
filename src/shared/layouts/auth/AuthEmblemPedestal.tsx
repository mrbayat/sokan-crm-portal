import { useTranslation } from 'react-i18next';

export function AuthEmblemPedestal() {
  const { t } = useTranslation('common');

  return (
    <div className="relative flex size-[132px] shrink-0 items-center justify-center sm:size-[148px]">
      <div
        className="auth-emblem-glow pointer-events-none absolute inset-[-16px] rounded-full"
        aria-hidden
      />
      <div
        className="auth-emblem-medallion pointer-events-none absolute inset-0 rounded-full shadow-2xl"
        aria-hidden
      />

      <svg
        className="pointer-events-none absolute inset-0 size-full"
        viewBox="0 0 208 208"
        fill="none"
        aria-hidden
      >
        <g className="auth-pedestal-cw">
          <circle
            cx="104"
            cy="104"
            r="99"
            stroke="#c9a23a"
            strokeOpacity="0.35"
            strokeWidth="1"
            strokeDasharray="2 6"
          />
          <circle
            cx="104"
            cy="104"
            r="95"
            stroke="#5bb7f0"
            strokeOpacity="0.22"
            strokeWidth="0.75"
          />
          <line
            x1="104"
            y1="2"
            x2="104"
            y2="10"
            stroke="#c9a23a"
            strokeOpacity="0.65"
            strokeWidth="1.2"
          />
          <line
            x1="104"
            y1="198"
            x2="104"
            y2="206"
            stroke="#c9a23a"
            strokeOpacity="0.65"
            strokeWidth="1.2"
          />
          <line
            x1="2"
            y1="104"
            x2="10"
            y2="104"
            stroke="#c9a23a"
            strokeOpacity="0.65"
            strokeWidth="1.2"
          />
          <line
            x1="198"
            y1="104"
            x2="206"
            y2="104"
            stroke="#c9a23a"
            strokeOpacity="0.65"
            strokeWidth="1.2"
          />
        </g>
        <g className="auth-pedestal-ccw">
          <circle
            cx="104"
            cy="104"
            r="85"
            stroke="#5bb7f0"
            strokeOpacity="0.3"
            strokeWidth="1"
            strokeDasharray="1 5"
          />
          <circle
            cx="104"
            cy="104"
            r="81"
            stroke="#c9a23a"
            strokeOpacity="0.25"
            strokeWidth="0.75"
            strokeDasharray="10 14"
          />
        </g>
      </svg>

      <div className="relative z-10 flex size-[94px] items-center justify-center sm:size-[106px]">
        <img
          src="/logo/logo.webp"
          alt={t('auth.emblemAlt')}
          width={106}
          height={106}
          decoding="async"
          className="aspect-square size-full object-contain"
        />
      </div>
    </div>
  );
}
