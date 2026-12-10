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
  root.style.setProperty('--app-bg-surface', token.colorBgContainer);
  root.style.setProperty('--app-bg-elevated', token.colorBgElevated);
  root.style.setProperty('--app-bg-subtle', isDark ? '#1e293b' : '#f8fafc');
  root.style.setProperty('--app-bg-hover', isDark ? '#172554' : '#eff6ff');
  root.style.setProperty('--app-primary-soft', isDark ? '#172554' : '#eff6ff');
  root.style.setProperty('--app-primary-border', isDark ? '#1e3a8a' : '#bfdbfe');
  root.style.setProperty('--app-success-soft', isDark ? '#064e3b' : '#ecfdf5');
  root.style.setProperty('--app-success-border', isDark ? '#047857' : '#a7f3d0');
  root.style.setProperty('--app-warning-soft', isDark ? '#451a03' : '#fffbeb');
  root.style.setProperty('--app-warning-border', isDark ? '#92400e' : '#fde68a');
  root.style.setProperty('--app-danger-soft', isDark ? '#450a0a' : '#fef2f2');
  root.style.setProperty('--app-danger-border', isDark ? '#991b1b' : '#fecaca');
  root.style.setProperty('--app-purple', isDark ? '#a78bfa' : '#6d28d9');
  root.style.setProperty('--app-purple-soft', isDark ? '#2e1065' : '#f5f3ff');
  root.style.setProperty('--app-text-primary', token.colorText);
  root.style.setProperty('--app-text-secondary', token.colorTextSecondary);
  root.style.setProperty('--app-border-base', token.colorBorder);
  root.style.setProperty('--app-success', token.colorSuccess);
  root.style.setProperty('--app-warning', token.colorWarning);
  root.style.setProperty('--app-danger', token.colorError);
  root.style.setProperty('--app-font-sans', token.fontFamily);

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', token.colorBgContainer);
  }
}
