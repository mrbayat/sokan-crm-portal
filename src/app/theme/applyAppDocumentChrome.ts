import type { ResolvedTheme } from '@/shared/hooks/useResolvedTheme';
import type { AppLanguage } from '@/shared/stores/uiStore';

export interface AppChromeToken {
  colorPrimary: string;
  colorBgLayout: string;
  colorBgContainer: string;
  colorBgElevated: string;
  colorText: string;
  colorTextSecondary: string;
  colorBorder: string;
  colorSuccess: string;
  colorWarning: string;
  colorError: string;
  fontFamily: string;
}

export function applyAppDocumentChrome(
  token: AppChromeToken,
  resolvedTheme: ResolvedTheme,
  language: AppLanguage,
): void {
  if (typeof document === 'undefined') {
    return;
  }

  const root = document.documentElement;
  root.dataset.theme = resolvedTheme;
  root.style.colorScheme = resolvedTheme;
  root.lang = language;
  root.dir = language === 'fa' ? 'rtl' : 'ltr';

  root.style.setProperty('--app-brand', token.colorPrimary);
  root.style.setProperty('--app-bg-layout', token.colorBgLayout);
  const isDark = resolvedTheme === 'dark';
  root.style.setProperty('--app-band-1', isDark ? '#050a15' : '#06122b');
  root.style.setProperty('--app-band-2', isDark ? '#0b1a38' : '#0d2455');
  root.style.setProperty('--app-on-primary', isDark ? '#0b1220' : '#ffffff');
  root.style.setProperty('--app-accent', isDark ? '#5bb7f0' : '#0369a1');
  root.style.setProperty('--app-accent-soft', isDark ? '#0e2638' : '#e6f1f8');
  root.style.setProperty('--app-ring', isDark ? '#5bb7f0' : '#0369a1');
  root.style.setProperty('--app-gold', isDark ? '#e2be62' : '#9a6b12');
  root.style.setProperty('--app-gold-2', isDark ? '#e2be62' : '#d4af4f');
  root.style.setProperty('--app-gold-soft', isDark ? '#2a2210' : '#faf3e2');
  root.style.setProperty('--app-gold-border', isDark ? '#4f3f1b' : '#ead7a4');
  root.style.setProperty('--app-chip', isDark ? '#1a2230' : '#eef0f3');
  root.style.setProperty('--app-bg-surface', token.colorBgContainer);
  root.style.setProperty('--app-bg-elevated', token.colorBgElevated);
  root.style.setProperty('--app-bg-subtle', isDark ? '#141b27' : '#f8fafc');
  root.style.setProperty('--app-bg-hover', isDark ? '#0e2638' : '#e6f1f8');
  root.style.setProperty('--app-primary-soft', isDark ? '#0e2638' : '#e6f1f8');
  root.style.setProperty('--app-primary-border', isDark ? '#184260' : '#b8d7ec');
  root.style.setProperty('--app-success-soft', isDark ? '#143026' : '#e3f5eb');
  root.style.setProperty('--app-success-border', isDark ? '#1f4636' : '#c5e8d6');
  root.style.setProperty('--app-warning-soft', isDark ? '#2e220e' : '#fdf1e1');
  root.style.setProperty('--app-warning-border', isDark ? '#523b17' : '#f0d1a6');
  root.style.setProperty('--app-danger-soft', isDark ? '#341616' : '#fdecec');
  root.style.setProperty('--app-danger-border', isDark ? '#5b2323' : '#f5bdbd');
  root.style.setProperty('--app-purple', isDark ? '#b79cff' : '#6d28d9');
  root.style.setProperty('--app-purple-soft', isDark ? '#211a3d' : '#f1ebfd');
  root.style.setProperty('--app-purple-border', isDark ? '#3b2e6b' : '#d5c6f7');
  root.style.setProperty('--app-text-primary', token.colorText);
  root.style.setProperty('--app-text-secondary', token.colorTextSecondary);
  root.style.setProperty('--app-text-muted', isDark ? '#9aa5b7' : '#5b6474');
  root.style.setProperty('--app-text-faint', isDark ? '#6c778a' : '#8a93a3');
  root.style.setProperty('--app-border-base', token.colorBorder);
  root.style.setProperty('--app-border-subtle', isDark ? '#1a2230' : '#eef0f3');
  root.style.setProperty('--app-success', token.colorSuccess);
  root.style.setProperty('--app-warning', token.colorWarning);
  root.style.setProperty('--app-danger', token.colorError);
  root.style.setProperty(
    '--app-shadow-1',
    isDark
      ? '0 10px 30px -14px rgba(0, 0, 0, 0.8)'
      : '0 1px 2px rgba(11, 18, 32, 0.04), 0 8px 24px -12px rgba(11, 18, 32, 0.12)',
  );
  root.style.setProperty(
    '--app-shadow-2',
    isDark
      ? '0 24px 48px -24px rgba(0, 0, 0, 0.85)'
      : '0 24px 48px -24px rgba(11, 18, 32, 0.28), 0 2px 6px rgba(11, 18, 32, 0.05)',
  );
  root.style.setProperty('--app-font-sans', token.fontFamily);

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', token.colorBgContainer);
  }
}
