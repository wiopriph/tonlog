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

// What is still owed for a purchase on credit.
function leftToPay(expense: Expense): number {
  return Math.max((expense.amount_minor ?? 0) - (paidAmounts.value[expense.id] ?? 0), 0)
}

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
  <ul class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
    <li v-for="expense in expenses" :key="expense.id">
      <NuxtLink
        :to="`/app/expenses/${expense.id}`"
        class="flex min-h-[52px] items-center gap-3 px-3 py-2 text-[var(--ink)]"
        :class="expense.needs_review ? 'bg-[var(--review-bg)]' : ''"
      >
        <div class="min-w-0 flex-1">
          <p class="truncate font-medium">{{ expense.description }}</p>
          <p class="truncate text-[13px] text-[var(--muted)]">{{ details(expense) }}</p>
        </div>
        <div class="flex shrink-0 flex-col items-end">
          <span class="flex items-center gap-1.5 font-medium tabular-nums">
            <UIcon v-if="attachmentCounts?.[expense.id]" name="i-lucide-paperclip" class="size-4 text-[var(--muted)]" :aria-label="t('hasFiles')" />
            {{ expense.amount_minor ? formatMoney(expense.amount_minor) : '?' }}
          </span>
          <span v-if="expense.needs_review" class="flex items-center gap-1 text-[13px] text-[var(--review-ink)]">
            <UIcon name="i-lucide-pencil" class="size-3.5" />
            {{ t('common.needsReview') }}
          </span>
          <span v-else-if="paymentState(expense) === 'paid'" class="text-[13px] text-[var(--muted)]">{{ t('paid') }}</span>
          <span v-else-if="paymentState(expense) === 'partlyPaid'" class="text-[13px] text-[var(--danger)] tabular-nums">
            {{ t('left', { amount: formatMoney(leftToPay(expense)) }) }}
          </span>
          <span v-else-if="paymentState(expense) === 'unpaid'" class="text-[13px] text-[var(--danger)]">{{ t('unpaid') }}</span>
        </div>
      </NuxtLink>
    </li>
  </ul>
</template>

<i18n lang="json">
{
  "en": {
    "unpaid": "Not paid",
    "paid": "Paid later",
    "hasFiles": "Has photos or files",
    "left": "left {amount}"
  },
  "th": {
    "unpaid": "ยังไม่จ่าย",
    "paid": "จ่ายภายหลังแล้ว",
    "hasFiles": "มีรูปหรือไฟล์",
    "left": "ค้าง {amount}"
  },
  "ru": {
    "unpaid": "Не оплачено",
    "paid": "Оплачено позже",
    "hasFiles": "Есть фото или файлы",
    "left": "осталось {amount}"
  }
}
</i18n>
