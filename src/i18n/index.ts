import { translations } from './ruToEn';

export type Language = 'ru' | 'en';
let activeLanguage: Language = 'ru';

export function setTranslationLanguage(language: Language): void {
  activeLanguage = language;
}

export function t(russian: string): string {
  return activeLanguage === 'en' ? translations[russian] ?? russian : russian;
}

/** Use for copy with an explicit English variant, including dynamic messages. */
export function translatePair(russian: string, english: string): string {
  return activeLanguage === 'en' ? english : russian;
}

export function localizedDateLocale(): string {
  return activeLanguage === 'en' ? 'en-US' : 'ru-RU';
}

export function isEnglish(): boolean {
  return activeLanguage === 'en';
}
