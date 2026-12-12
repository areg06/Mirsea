export const supportedLanguages = ['en', 'hy', 'ka'];

export function normalizeLanguage(value) {
  return supportedLanguages.includes(value) ? value : 'en';
}
