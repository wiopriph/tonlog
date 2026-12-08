import type { WorkEntry } from '~/utils/equipment'

export function useWorkFormat() {
  const { t } = useI18n({ useScope: 'global' })

  // 170 -> '2 h 50 min'
  function formatDuration(minutes: number): string {
    const hours = Math.floor(minutes / 60)
    const rest = minutes % 60
    const parts = []
    if (hours > 0) {
      parts.push(t('units.hours', { count: hours }))
    }
    if (rest > 0 || hours === 0) {
      parts.push(t('units.minutes', { count: rest }))
    }
    return parts.join(' ')
  }

  function formatTrips(count: number): string {
    return t('units.trips', { count }, count)
  }

  // '08:40 - 11:30, 12:30 - 13:30' or an empty string when only the total is known.
  function formatIntervals(entry: WorkEntry): string {
    return readIntervals(entry.intervals)
      .map(interval => `${interval.start} - ${interval.end ?? '?'}`)
      .join(', ')
  }

  function formatAmount(entry: Pick<WorkEntry, 'kind' | 'trip_count' | 'net_minutes'>): string {
    if (entry.kind === 'trips') {
      return entry.trip_count ? formatTrips(entry.trip_count) : ''
    }
    return entry.net_minutes ? formatDuration(entry.net_minutes) : ''
  }

  return { formatDuration, formatTrips, formatIntervals, formatAmount }
}
