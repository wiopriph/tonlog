// Thai interface shows the Buddhist-era year; stored dates stay Gregorian.
const DATE_TAGS: Record<string, string> = { en: 'en-GB', th: 'th-TH-u-ca-buddhist', ru: 'ru-RU' }

export function useLocaleDate() {
  const { locale } = useI18n({ useScope: 'global' })

  const tag = computed(() => DATE_TAGS[locale.value] ?? DATE_TAGS.en)

  function formatDate(value: string | Date): string {
    return new Intl.DateTimeFormat(tag.value, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value))
  }

  // Work dates are 'YYYY-MM-DD' without a time zone, so they are formatted in UTC to keep the day.
  function formatWorkDate(isoDate: string, options: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }): string {
    return new Intl.DateTimeFormat(tag.value, { ...options, timeZone: 'UTC' }).format(new Date(`${isoDate}T00:00:00Z`))
  }

  return { formatDate, formatWorkDate }
}
