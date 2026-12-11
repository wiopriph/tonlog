export const SITE_URL = 'https://tonlog.com'
export const SITE_LOCALES = ['en', 'th', 'ru']
export const DEFAULT_SITE_LOCALE = 'en'

const LOCALIZED_PATH = /^(?:\/(th|ru))?(\/guide(?:\/[a-z0-9-]+)?|\/privacy|\/terms)?\/?$/

// '/th/guide/orders' -> { locale: 'th', basePath: '/guide/orders' }; null for a page with one address for every language.
export function parseSitePath(path: string): { locale: string, basePath: string } | null {
  const match = LOCALIZED_PATH.exec(path)
  if (!match) {
    return null
  }
  return { locale: match[1] ?? DEFAULT_SITE_LOCALE, basePath: match[2] ?? '/' }
}

// English lives at the plain address, the other languages under their code.
export function sitePath(basePath: string, locale: string): string {
  if (locale === DEFAULT_SITE_LOCALE || !SITE_LOCALES.includes(locale)) {
    return basePath
  }
  return basePath === '/' ? `/${locale}` : `/${locale}${basePath}`
}

export function siteUrl(path: string): string {
  return `${SITE_URL}${path}`
}
