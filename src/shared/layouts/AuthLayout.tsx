import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import '@/shared/layouts/auth/auth-portal.css';

interface AuthLayoutProps {
  children: ReactNode;
}

const COMPASS_TICKS = Array.from({ length: 120 }, (_, i) => {
  const angle = (i * 3 * Math.PI) / 180;
  const len = i % 10 ? (i % 5 ? 4 : 7) : 11;
  const r = 114;
  return {
    key: i,
    x1: 116 + r * Math.cos(angle),
    y1: 116 + r * Math.sin(angle),
    x2: 116 + (r - len) * Math.cos(angle),
    y2: 116 + (r - len) * Math.sin(angle),
    strokeOpacity: i % 10 ? 0.5 : 0.95,
    strokeWidth: i % 10 ? 1 : 1.6,
  };
});

export function AuthLayout({ children }: AuthLayoutProps) {
  const { t } = useTranslation('common');
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const fit = () => {
      setScale(Math.max(window.innerWidth / 1440, window.innerHeight / 900));
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  return (
    <div className="sokan-login-shell flex flex-col items-center justify-center px-4 py-4">
      <div className="sokan-login-backdrop" aria-hidden="true" />

      <div
        className="sokan-login-frame"
        style={{ transform: `scale(${scale})` }}
        aria-hidden="true"
      >
        <div className="sokan-login-heli">
          <img src="/images/auth-heli.webp" alt="" />
        </div>
      </div>

      <main className="relative z-10 flex w-full max-w-[440px] flex-col items-center text-center">
        <div className="sokan-login-seal">
          <svg className="sokan-login-ring" viewBox="0 0 232 232" aria-hidden="true">
            <g>
              {COMPASS_TICKS.map((tk) => (
                <line
                  key={tk.key}
                  x1={tk.x1}
                  y1={tk.y1}
                  x2={tk.x2}
                  y2={tk.y2}
                  stroke="#C9A961"
                  strokeOpacity={tk.strokeOpacity}
                  strokeWidth={tk.strokeWidth}
                />
              ))}
            </g>
            <circle cx="116" cy="116" r="114" fill="none" stroke="rgba(201,169,97,.55)" />
          </svg>
          <svg className="sokan-login-ring2" viewBox="0 0 208 208" aria-hidden="true">
            <circle
              cx="104"
              cy="104"
              r="102"
              fill="none"
              stroke="rgba(237,224,184,.4)"
              strokeDasharray="1.5 7"
            />
            <path
              d="M104 0l4 8h-8zM104 208l4-8h-8zM0 104l8 4v-8zM208 104l-8 4v-8z"
              fill="#C9A961"
            />
          </svg>
          <img src="/logo/logo.webp" alt={t('auth.emblemAlt')} />
          <div className="sokan-login-shine" />
        </div>

        <h1 className="sokan-login-mark">{t('app.name')}</h1>
        <p className="sokan-login-sub">{t('app.fullName')}</p>

        <div className="sokan-login-rope" aria-hidden="true">
          <i />
          <svg width="16" height="16" viewBox="0 0 24 24">
            <path d="M12 2 14 10 22 12 14 14 12 22 10 14 2 12 10 10Z" fill="#C9A961" />
          </svg>
          <i />
        </div>

        <div className="sokan-glass-panel mt-3 text-start">{children}</div>
      </main>
    </div>
  );
}
