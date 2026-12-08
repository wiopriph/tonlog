import type { Database } from '~/types/database.types'

export type Payment = Database['public']['Tables']['payments']['Row']
export type PaymentDirection = 'in' | 'out'

// One row of the contact_balances view; a negative receivable or payable is an advance.
export interface ContactBalance {
  contact_id: string
  opening_receivable_minor: number
  charged_minor: number
  received_minor: number
  receivable_minor: number
  opening_payable_minor: number
  purchased_minor: number
  paid_minor: number
  payable_minor: number
}

// The row returned by the money_summary function.
export interface MoneySummary {
  tracking_start_on: string | null
  opening_cash_minor: number | null
  before_minor: number
  in_minor: number
  out_minor: number
  total_minor: number
}

// Balance with the payments of the summary; null while the opening amount is not set.
export function moneyBalance(summary: MoneySummary, paymentsMinor: number): number | null {
  return summary.opening_cash_minor === null ? null : summary.opening_cash_minor + paymentsMinor
}

// Sum of manual payments per expense, to tell paid, partly paid and unpaid purchases apart.
export function paidByExpense(payments: Pick<Payment, 'expense_id' | 'amount_minor' | 'needs_review'>[]): Record<string, number> {
  const totals: Record<string, number> = {}
  for (const payment of payments) {
    if (payment.expense_id && !payment.needs_review) {
      totals[payment.expense_id] = (totals[payment.expense_id] ?? 0) + payment.amount_minor
    }
  }
  return totals
}
