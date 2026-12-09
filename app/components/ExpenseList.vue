<script setup lang="ts">
import type { Equipment } from '~/utils/equipment'
import type { Expense } from '~/utils/expenses'

// attachmentCounts maps an expense id to the number of its files, to show the photo mark.
const props = defineProps<{ expenses: Expense[], machines?: Equipment[], attachmentCounts?: Record<string, number> }>()

const { t } = useI18n({ useScope: 'local' })
const { formatWorkDate } = useLocaleDate()
const { formatMoney, formatLiters } = useMoney()
const { loadPaidAmounts } = useExpensePayments()

const paidAmounts = ref<Record<string, number>>({})

type PaymentState = 'paid' | 'partlyPaid' | 'unpaid'

// Null for a purchase paid at once: it needs no mark.
function paymentState(expense: Expense): PaymentState | null {
  if (expense.is_paid_now) {
    return null
  }
  const paid = paidAmounts.value[expense.id] ?? 0
  if (paid <= 0) {
    return 'unpaid'
  }
  return paid >= (expense.amount_minor ?? 0) ? 'paid' : 'partlyPaid'
}

const PAYMENT_COLORS = { paid: 'success', partlyPaid: 'warning', unpaid: 'error' } as const

watch(() => props.expenses, async (expenses) => {
  paidAmounts.value = await loadPaidAmounts(expenses)
}, { immediate: true })

function details(expense: Expense): string {
  const machineName = props.machines?.find(machine => machine.id === expense.equipment_id)?.name
  return [
    formatWorkDate(expense.expense_date, { day: 'numeric', month: 'short' }),
    machineName,
    t(`expenseCategories.${expense.category}`),
    expense.fuel_liters ? formatLiters(expense.fuel_liters) : null,
  ].filter(Boolean).join(' · ')
}
</script>

<template>
  <ul class="divide-y divide-[var(--line)] rounded-lg border border-[var(--line)] bg-white">
    <li v-for="expense in expenses" :key="expense.id">
      <NuxtLink :to="`/app/expenses/${expense.id}`" class="flex items-start gap-3 px-4 py-3 text-[var(--ink)]">
        <div class="min-w-0 flex-1">
          <p class="truncate font-medium">{{ expense.description }}</p>
          <p class="text-sm text-[var(--muted)]">{{ details(expense) }}</p>
        </div>
        <div class="flex shrink-0 flex-col items-end gap-1">
          <span class="flex items-center gap-1.5 font-medium tabular-nums">
            <UIcon v-if="attachmentCounts?.[expense.id]" name="i-lucide-paperclip" class="size-4 text-[var(--muted)]" :aria-label="t('hasFiles')" />
            {{ expense.amount_minor ? formatMoney(expense.amount_minor) : '?' }}
          </span>
          <UBadge v-if="expense.needs_review" color="warning" variant="subtle" icon="i-lucide-pencil">{{ t('common.needsReview') }}</UBadge>
          <UBadge v-else-if="paymentState(expense)" :color="PAYMENT_COLORS[paymentState(expense)!]" variant="subtle">
            {{ t(paymentState(expense)!) }}
          </UBadge>
        </div>
        <UIcon name="i-lucide-chevron-right" class="mt-1 size-4 shrink-0 text-[var(--muted)]" />
      </NuxtLink>
    </li>
  </ul>
</template>

<i18n lang="json">
{
  "en": {
    "unpaid": "Not paid",
    "partlyPaid": "Partly paid",
    "paid": "Paid later",
    "hasFiles": "Has photos or files"
  },
  "th": {
    "unpaid": "ยังไม่จ่าย",
    "partlyPaid": "จ่ายบางส่วน",
    "paid": "จ่ายภายหลังแล้ว",
    "hasFiles": "มีรูปหรือไฟล์"
  },
  "ru": {
    "unpaid": "Не оплачено",
    "partlyPaid": "Оплачено частично",
    "paid": "Оплачено позже",
    "hasFiles": "Есть фото или файлы"
  }
}
</i18n>
