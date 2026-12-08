// Thai interface shows the Buddhist-era year; stored dates stay Gregorian.
export function useLocaleDate() {
  const { locale } = useI18n({ useScope: 'global' })

  function formatDate(value: string | Date): string {
    const tag = locale.value === 'th' ? 'th-TH-u-ca-buddhist' : 'en-GB'
    return new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value))
  }

  return { formatDate }
}
