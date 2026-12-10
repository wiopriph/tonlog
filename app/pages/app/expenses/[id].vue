<script setup lang="ts">
import type { Expense } from '~/utils/expenses'
import type { Payment } from '~/utils/payments'

definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const route = useRoute()
const { formatMoney } = useMoney()

useHead({ title: () => t('title') })

const expense = ref<Expense | null>(null)
const payments = ref<Payment[]>([])
const hasLoaded = ref(false)

// A purchase on credit is paid by payments to its contact; payments to clarify do not count yet.
const isOnCredit = computed(() => Boolean(expense.value && !expense.value.is_paid_now && expense.value.contact_id))
const paidTotal = computed(() => payments.value.reduce((total, payment) => total + (payment.needs_review ? 0 : payment.amount_minor), 0))
const leftToPay = computed(() => Math.max((expense.value?.amount_minor ?? 0) - paidTotal.value, 0))
const payLink = computed(() => ({
  path: '/app/money/new',
  query: { direction: 'out', contact: expense.value?.contact_id, expense: expense.value?.id },
}))

function listLink(item: Expense) {
  return { path: '/app/expenses', query: { from: item.expense_date } }
}

function onDeleted(deleted: Expense) {
  toast.add({ title: t('deletedToast'), color: 'success' })
  navigateTo(listLink(deleted))
}

onMounted(async () => {
  const { data, error } = await supabase.from('expenses').select('*').eq('id', String(route.params.id)).maybeSingle()
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  expense.value = data
  hasLoaded.value = true
  if (data && !data.is_paid_now) {
    const paymentsResult = await supabase
      .from('payments')
      .select('*')
      .eq('expense_id', data.id)
      .eq('is_auto', false)
      .order('payment_date', { ascending: false })
    payments.value = paymentsResult.data ?? []
  }
})
</script>

<template>
  <div>
    <AppTopBar :title="t('title')" :back-to="expense ? listLink(expense) : '/app/expenses'" />
    <p v-if="hasLoaded && !expense" class="px-1 text-[var(--muted)]">{{ t('errors.expense_not_found') }}</p>
    <template v-else-if="expense">
      <div v-if="isOnCredit" class="mb-2 space-y-2">
        <div class="flex items-center gap-3 rounded-[10px] border border-[var(--line)] bg-white p-3">
          <div class="min-w-0 flex-1">
            <p class="text-[13px] text-[var(--muted)]">{{ t('paid', { paid: formatMoney(paidTotal), total: formatMoney(expense.amount_minor ?? 0) }) }}</p>
            <p class="font-semibold tabular-nums" :class="leftToPay > 0 ? 'text-[var(--danger)]' : ''">
              {{ leftToPay > 0 ? t('leftToPay', { amount: formatMoney(leftToPay) }) : t('paidInFull') }}
            </p>
          </div>
          <UButton v-if="leftToPay > 0" :to="payLink" icon="i-lucide-arrow-up-right">{{ t('pay') }}</UButton>
        </div>
        <PaymentList v-if="payments.length > 0" :payments="payments" is-party-hidden />
      </div>
      <ExpenseForm :expense="expense" @saved="saved => navigateTo(listLink(saved))" @deleted="onDeleted" />
    </template>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Expense",
    "deletedToast": "Expense deleted",
    "paid": "Paid {paid} of {total}",
    "leftToPay": "Left to pay {amount}",
    "paidInFull": "Paid in full",
    "pay": "Pay"
  },
  "th": {
    "title": "ค่าใช้จ่าย",
    "deletedToast": "ลบค่าใช้จ่ายแล้ว",
    "paid": "จ่ายแล้ว {paid} จาก {total}",
    "leftToPay": "เหลือต้องจ่าย {amount}",
    "paidInFull": "จ่ายครบแล้ว",
    "pay": "จ่าย"
  },
  "ru": {
    "title": "Расход",
    "deletedToast": "Расход удален",
    "paid": "Оплачено {paid} из {total}",
    "leftToPay": "Осталось оплатить {amount}",
    "paidInFull": "Оплачено полностью",
    "pay": "Оплатить"
  }
}
</i18n>
