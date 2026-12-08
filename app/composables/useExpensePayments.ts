import type { Expense } from '~/utils/expenses'

// Amounts already paid for purchases that were not paid at once.
export function useExpensePayments() {
  const supabase = useSupabaseClient()

  async function loadPaidAmounts(expenses: Pick<Expense, 'id' | 'is_paid_now'>[]): Promise<Record<string, number>> {
    const unpaidIds = expenses.filter(expense => !expense.is_paid_now).map(expense => expense.id)
    if (unpaidIds.length === 0) {
      return {}
    }
    const { data } = await supabase
      .from('payments')
      .select('expense_id, amount_minor, needs_review')
      .in('expense_id', unpaidIds)
      .eq('is_auto', false)
    return paidByExpense(data ?? [])
  }

  return { loadPaidAmounts }
}
