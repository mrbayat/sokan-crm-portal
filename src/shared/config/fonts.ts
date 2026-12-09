export const fontConfig = {
  fa: {
    fontFamily: 'IRANSans, system-ui, sans-serif',
    fontClass: 'font-iran',
  },
  en: {
    fontFamily: 'IRANSans, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif',
    fontClass: 'font-iran',
  },
} as const;

export type AppFontLanguage = keyof typeof fontConfig;

export function getFontConfig(language: string) {
  if (language in fontConfig) {
    return fontConfig[language as AppFontLanguage];
  }
  return fontConfig.en;
}

export const fontWeights = {
  ultraLight: 200,
  light: 300,
  normal: 400,
  medium: 500,
  bold: 700,
} as const;
