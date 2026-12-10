<script setup lang="ts">
import type { Payment } from '~/utils/payments'

definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const route = useRoute()

useHead({ title: () => t('title') })

const payment = ref<Payment | null>(null)
const hasLoaded = ref(false)

function listLink(item: Payment) {
  return { path: '/app/money', query: { from: item.payment_date } }
}

function onDeleted(deleted: Payment) {
  toast.add({ title: t('deletedToast'), color: 'success' })
  navigateTo(listLink(deleted))
}

onMounted(async () => {
  const { data, error } = await supabase.from('payments').select('*').eq('id', String(route.params.id)).maybeSingle()
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  payment.value = data
  hasLoaded.value = true
})
</script>

<template>
  <div>
    <AppTopBar :title="t('title')" :back-to="payment ? listLink(payment) : '/app/money'" />
    <p v-if="hasLoaded && !payment" class="px-1 text-[var(--muted)]">{{ t('errors.payment_not_found') }}</p>
    <section v-else-if="payment?.is_auto" class="rounded-[10px] border border-[var(--line)] bg-white p-3">
      <p class="text-sm leading-relaxed text-[var(--muted)]">{{ t('autoText') }}</p>
      <UButton :to="`/app/expenses/${payment.expense_id}`" icon="i-lucide-receipt" class="mt-3 h-12 w-full justify-center text-base">{{ t('openExpense') }}</UButton>
    </section>
    <PaymentForm v-else-if="payment" :payment="payment" @saved="saved => navigateTo(listLink(saved))" @deleted="onDeleted" />
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Payment",
    "deletedToast": "Payment deleted",
    "autoText": "This payment was created by an expense marked \"paid at once\". Change the amount, the date or the contact in the expense.",
    "openExpense": "Open the expense"
  },
  "th": {
    "title": "รายการเงิน",
    "deletedToast": "ลบรายการเงินแล้ว",
    "autoText": "รายการนี้สร้างจากค่าใช้จ่ายที่ระบุว่า \"จ่ายแล้วทันที\" แก้จำนวนเงิน วันที่ หรือผู้ติดต่อได้ที่ค่าใช้จ่าย",
    "openExpense": "เปิดค่าใช้จ่าย"
  },
  "ru": {
    "title": "Платеж",
    "deletedToast": "Платеж удален",
    "autoText": "Этот платеж создан расходом с отметкой \"Оплачено сразу\". Сумму, дату и контакт меняйте в расходе.",
    "openExpense": "Открыть расход"
  }
}
</i18n>
