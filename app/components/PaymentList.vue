<script setup lang="ts">
import type { Contact } from '~/utils/expenses'
import type { Employee } from '~/utils/payroll'
import type { Payment } from '~/utils/payments'

// expenseDescriptions maps an expense id to its text: it names a payment that came with an expense.
// isPartyHidden is for a contact or employee card, where every row belongs to the same party.
const props = defineProps<{
  payments: Payment[]
  contacts?: Contact[]
  employees?: Employee[]
  expenseDescriptions?: Record<string, string>
  isPartyHidden?: boolean
}>()

const { t } = useI18n({ useScope: 'global' })
const { formatWorkDate } = useLocaleDate()
const { formatMoney } = useMoney()

function expenseText(payment: Payment): string | undefined {
  return payment.expense_id ? props.expenseDescriptions?.[payment.expense_id] : undefined
}

function title(payment: Payment): string {
  if (props.isPartyHidden) {
    return t(`payments.${payment.direction}`)
  }
  const partyName = payment.employee_id
    ? props.employees?.find(employee => employee.id === payment.employee_id)?.name
    : props.contacts?.find(contact => contact.id === payment.contact_id)?.name
  return partyName ?? expenseText(payment) ?? t('payments.noParty')
}

function details(payment: Payment): string {
  const hasPartyTitle = props.isPartyHidden || Boolean(payment.contact_id ?? payment.employee_id)
  return [
    formatWorkDate(payment.payment_date, { day: 'numeric', month: 'short' }),
    hasPartyTitle ? expenseText(payment) : null,
    payment.is_auto ? t('payments.fromExpense') : null,
    payment.description,
    payment.reference,
  ].filter(Boolean).join(' · ')
}

// A payment that came with an expense is changed through that expense.
function link(payment: Payment): string {
  return payment.is_auto && payment.expense_id ? `/app/expenses/${payment.expense_id}` : `/app/money/${payment.id}`
}
</script>

<template>
  <ul class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
    <li v-for="payment in payments" :key="payment.id">
      <NuxtLink
        :to="link(payment)"
        class="flex min-h-[52px] items-center gap-3 px-3 py-2 text-[var(--ink)]"
        :class="payment.needs_review ? 'bg-[var(--review-bg)]' : ''"
      >
        <div class="min-w-0 flex-1">
          <p class="truncate font-medium">{{ title(payment) }}</p>
          <p class="truncate text-[13px] text-[var(--muted)]">{{ details(payment) }}</p>
        </div>
        <div class="flex shrink-0 flex-col items-end">
          <span class="font-medium tabular-nums">{{ payment.direction === 'in' ? '+' : '-' }}{{ formatMoney(payment.amount_minor) }}</span>
          <span v-if="payment.needs_review" class="flex items-center gap-1 text-[13px] text-[var(--review-ink)]">
            <UIcon name="i-lucide-pencil" class="size-3.5" />
            {{ t('common.needsReview') }}
          </span>
        </div>
      </NuxtLink>
    </li>
  </ul>
</template>
