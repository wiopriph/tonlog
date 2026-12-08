import type { Database } from '~/types/database.types'

type Tables = Database['public']['Tables']
export type Employee = Tables['employees']['Row']
export type TimesheetDay = Tables['timesheet_days']['Row']

export const TIMESHEET_STATUSES = ['worked', 'available', 'sick', 'leave', 'day_off', 'other'] as const
export type TimesheetStatus = typeof TIMESHEET_STATUSES[number]

// Paid by the daily rate of the employee; the rest is zero or a hand-entered amount.
const RATE_STATUSES: readonly string[] = ['worked', 'available']
export const OTHER_STATUS: TimesheetStatus = 'other'

// Icons instead of letters, so the week table reads the same in every language.
export const TIMESHEET_STATUS_ICONS: Record<TimesheetStatus, string> = {
  worked: 'i-lucide-check',
  available: 'i-lucide-clock',
  sick: 'i-lucide-thermometer',
  leave: 'i-lucide-user-minus',
  day_off: 'i-lucide-moon',
  other: 'i-lucide-banknote',
}

// One row of the employee_balances view; a negative balance is an advance.
export interface EmployeeBalance {
  employee_id: string
  opening_balance_minor: number
  accrued_minor: number
  paid_minor: number
  balance_minor: number
}

export function isRateStatus(status: string): boolean {
  return RATE_STATUSES.includes(status)
}

// Monday to Saturday open as "worked"; Sunday stays empty until someone marks it.
export function proposedStatus(isoDate: string): TimesheetStatus | null {
  return new Date(`${isoDate}T00:00:00Z`).getUTCDay() === 0 ? null : 'worked'
}

// Pay of a day with its bonus. A day paid by the rate shows the current rate until it is confirmed.
export function dayPay(day: Pick<TimesheetDay, 'status' | 'amount_minor' | 'bonus_minor'>, rateMinor: number | null): number {
  const base = day.amount_minor ?? (isRateStatus(day.status) ? rateMinor ?? 0 : 0)
  return base + day.bonus_minor
}

// Only confirmed days are salary; an unconfirmed day is not a zero, it is simply not counted yet.
export function sumConfirmedPay(days: Pick<TimesheetDay, 'amount_minor' | 'bonus_minor' | 'is_confirmed'>[]): number {
  return days.reduce((total, day) => total + (day.is_confirmed ? (day.amount_minor ?? 0) + day.bonus_minor : 0), 0)
}
