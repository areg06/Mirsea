export const supportedLanguages = ['en', 'hy', 'ka', 'ru'];

export function normalizeLanguage(value) {
  return supportedLanguages.includes(value) ? value : 'en';
}

export function selectCopy(language, english, armenian, georgian, russian) {
  switch (language) {
    case 'hy': return armenian;
    case 'ka': return georgian;
    case 'ru': return russian;
    default: return english;
  }
}
