// One machine row of the dashboard_summary function.
export interface DashboardMachine {
  equipment_id: string
  name: string
  is_external: boolean
  is_archived: boolean
  work_days: number
  minutes: number
  trips: number
  charged_minor: number
  expenses_minor: number
  repairs_minor: number
  fuel_minor: number
}

// Debts and advances are separate sums: an advance never reduces the debt of another party.
export interface DashboardDebts {
  receivable_minor: number
  receivable_advances_minor: number
  payable_minor: number
  payable_advances_minor: number
  staff_minor: number
  staff_advances_minor: number
  has_staff: boolean
}

export interface DashboardTasks {
  review_work: number
  review_work_date: string | null
  review_expenses: number
  review_payments: number
  review_charges: number
  work_not_charged: number
  work_not_charged_date: string | null
  timesheet_unconfirmed: number
  timesheet_date: string | null
  is_start_missing: boolean
  is_cash_missing: boolean
}

// What the dashboard_summary function returns for a period.
export interface DashboardSummary {
  as_of: string
  // False for a period that ends before the start of tracking: money and debts are not known then.
  is_tracked: boolean
  tracking_start_on: string | null
  charged_minor: number
  charged_shared_minor: number
  purchases_minor: number
  purchases_shared_minor: number
  fuel_liters: number
  salary_minor: number
  money: { in_minor: number, out_minor: number, balance_minor: number | null }
  debts: DashboardDebts | null
  machines: DashboardMachine[]
  tasks: DashboardTasks
}

// Result of a machine before the shared expenses of the company.
export function machineResult(machine: Pick<DashboardMachine, 'charged_minor' | 'expenses_minor'>): number {
  return machine.charged_minor - machine.expenses_minor
}

// Null when the machine had no day of work: there is nothing to divide by.
export function expensesPerWorkDay(machine: Pick<DashboardMachine, 'expenses_minor' | 'work_days'>): number | null {
  return machine.work_days > 0 ? Math.round(machine.expenses_minor / machine.work_days) : null
}

export function taskCount(tasks: DashboardTasks): number {
  return tasks.review_work + tasks.review_expenses + tasks.review_payments + tasks.review_charges
    + tasks.work_not_charged + tasks.timesheet_unconfirmed
    + (tasks.is_start_missing || tasks.is_cash_missing ? 1 : 0)
}
