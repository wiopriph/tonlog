import type { LocationQueryRaw } from 'vue-router'

export type PeriodMode = 'week' | 'month'

// Week (Monday to Sunday) or month taken from the page address: ?period=month&from=2026-12-01.
export function usePeriod() {
  const route = useRoute()
  const { company } = useAccount()
  const { formatWorkDate } = useLocaleDate()

  const today = computed(() => todayInTimeZone(company.value?.time_zone ?? 'UTC'))
  const mode = computed<PeriodMode>(() => route.query.period === 'month' ? 'month' : 'week')
  const from = computed(() => {
    const anchor = isIsoDate(route.query.from) ? route.query.from : today.value
    return mode.value === 'month' ? monthStart(anchor) : weekStart(anchor)
  })
  const to = computed(() => mode.value === 'month' ? monthEnd(from.value) : addDays(from.value, 6))
  const isCurrent = computed(() => today.value >= from.value && today.value <= to.value)

  // The year is shown only when it is not the current one: the period row must fit a phone in all three languages.
  const label = computed(() => {
    const year = from.value.slice(0, 4) === today.value.slice(0, 4) ? undefined : 'numeric'
    if (mode.value === 'month') {
      return formatWorkDate(from.value, { month: 'long', year })
    }
    const firstDay = formatWorkDate(from.value, { day: 'numeric', month: 'short' })
    const lastDay = formatWorkDate(to.value, { day: 'numeric', month: 'short', year })
    return `${firstDay} - ${lastDay}`
  })

  function shifted(steps: number): string {
    return mode.value === 'month' ? addMonths(from.value, steps) : addDays(from.value, steps * 7)
  }

  // Other query values (list filters) are kept when the period changes.
  function queryFor(nextMode: PeriodMode, nextFrom?: string) {
    const query: LocationQueryRaw = { ...route.query, period: nextMode === 'month' ? 'month' : undefined, from: nextFrom }
    return { query }
  }

  const previousLink = computed(() => queryFor(mode.value, shifted(-1)))
  const nextLink = computed(() => queryFor(mode.value, shifted(1)))
  const currentLink = computed(() => queryFor(mode.value))

  function modeLink(nextMode: PeriodMode) {
    // Switching keeps the period in view: the month of the shown week, or the first week of the shown month.
    return queryFor(nextMode, isCurrent.value ? undefined : from.value)
  }

  return { today, mode, from, to, isCurrent, label, previousLink, nextLink, currentLink, modeLink }
}
