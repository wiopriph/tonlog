import type { Database } from '~/types/database.types'

type Tables = Database['public']['Tables']
export type Contact = Tables['contacts']['Row']
export type Repair = Tables['repairs']['Row']
export type Expense = Tables['expenses']['Row']
export type Attachment = Tables['attachments']['Row']

// The list lives in code: a new category is added here and in the locale files, without a migration.
export const EXPENSE_CATEGORIES = [
  'fuel',
  'parts',
  'repair_service',
  'maintenance',
  'transport',
  'disposal',
  'hired_equipment',
  'other',
] as const
export type ExpenseCategory = typeof EXPENSE_CATEGORIES[number]

export const FUEL_CATEGORY: ExpenseCategory = 'fuel'

export const ATTACHMENTS_BUCKET = 'attachments'
export const MAX_ATTACHMENTS = 10
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024
export const ATTACHMENT_ACCEPT = 'image/*,application/pdf'

// Expenses marked to clarify stay out of every total.
export function sumExpenses(expenses: Pick<Expense, 'amount_minor' | 'needs_review'>[]): number {
  return expenses.reduce((total, expense) => total + (expense.needs_review ? 0 : expense.amount_minor ?? 0), 0)
}

export function sumLiters(expenses: Pick<Expense, 'fuel_liters' | 'needs_review'>[]): number {
  const milliliters = expenses.reduce((total, expense) => {
    return total + (expense.needs_review ? 0 : Math.round((expense.fuel_liters ?? 0) * 1000))
  }, 0)
  return milliliters / 1000
}
