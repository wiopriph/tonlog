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
  <div class="space-y-4">
    <UButton :to="payment ? listLink(payment) : '/app/money'" color="neutral" variant="link" icon="i-lucide-chevron-left" class="px-0">
      {{ t('common.back') }}
    </UButton>
    <h1 class="text-2xl font-semibold">{{ t('title') }}</h1>
    <p v-if="hasLoaded && !payment" class="text-[var(--muted)]">{{ t('errors.payment_not_found') }}</p>
    <section v-else-if="payment?.is_auto" class="space-y-3 rounded-lg border border-[var(--line)] bg-white p-4">
      <p class="text-sm leading-relaxed text-[var(--muted)]">{{ t('autoText') }}</p>
      <UButton :to="`/app/expenses/${payment.expense_id}`" icon="i-lucide-receipt">{{ t('openExpense') }}</UButton>
    </section>
    <section v-else-if="payment" class="rounded-lg border border-[var(--line)] bg-white p-4">
      <PaymentForm :payment="payment" @saved="saved => navigateTo(listLink(saved))" @deleted="onDeleted" />
    </section>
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
