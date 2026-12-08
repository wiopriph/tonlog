// Work dates are plain 'YYYY-MM-DD' strings; all arithmetic runs in UTC so the device time zone never shifts a day.
const DAY_MS = 24 * 60 * 60 * 1000

export function isIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }
  const parsed = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

export function todayInTimeZone(timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
}

export function addDays(isoDate: string, days: number): string {
  return new Date(Date.parse(`${isoDate}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10)
}

// Weeks run Monday to Sunday.
export function weekStart(isoDate: string): string {
  const weekday = new Date(`${isoDate}T00:00:00Z`).getUTCDay()
  return addDays(isoDate, -((weekday + 6) % 7))
}

export function weekDates(mondayIsoDate: string): string[] {
  return Array.from({ length: 7 }, (_item, offset) => addDays(mondayIsoDate, offset))
}

export function monthStart(isoDate: string): string {
  return `${isoDate.slice(0, 7)}-01`
}

export function addMonths(monthStartIsoDate: string, months: number): string {
  const date = new Date(`${monthStartIsoDate}T00:00:00Z`)
  date.setUTCMonth(date.getUTCMonth() + months)
  return date.toISOString().slice(0, 10)
}

export function monthEnd(monthStartIsoDate: string): string {
  return addDays(addMonths(monthStartIsoDate, 1), -1)
}

// Both ends inclusive.
export function daysBetween(fromIsoDate: string, toIsoDate: string): number {
  return Math.round((Date.parse(`${toIsoDate}T00:00:00Z`) - Date.parse(`${fromIsoDate}T00:00:00Z`)) / DAY_MS) + 1
}
