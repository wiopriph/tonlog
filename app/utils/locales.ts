const NUMBER_TAGS: Record<string, string> = { en: 'en-GB', th: 'th-TH', ru: 'ru-RU' }

export function numberTag(locale: string): string {
  return NUMBER_TAGS[locale] ?? 'en-GB'
}
