import type { Repair } from '~/utils/expenses'

export function useRepairFormat() {
  const { t } = useI18n({ useScope: 'global' })
  const { company } = useAccount()
  const { formatWorkDate } = useLocaleDate()

  // Calendar days from the start to the end, or to today while the repair goes on.
  function repairDays(repair: Repair): number {
    const lastDay = repair.completed_on ?? todayInTimeZone(company.value?.time_zone ?? 'UTC')
    return Math.max(1, daysBetween(repair.started_on, lastDay))
  }

  // '10 Nov - 12 Nov 2026 · 3 days'; an open repair shows only its start.
  function formatRepairPeriod(repair: Repair): string {
    const days = t('units.days', { count: repairDays(repair) }, repairDays(repair))
    if (!repair.completed_on) {
      return `${t('repairs.since', { date: formatWorkDate(repair.started_on, { day: 'numeric', month: 'short', year: 'numeric' }) })} · ${days}`
    }
    const firstDay = formatWorkDate(repair.started_on, { day: 'numeric', month: 'short' })
    const lastDay = formatWorkDate(repair.completed_on, { day: 'numeric', month: 'short', year: 'numeric' })
    return `${repair.started_on === repair.completed_on ? lastDay : `${firstDay} - ${lastDay}`} · ${days}`
  }

  return { repairDays, formatRepairPeriod }
}
