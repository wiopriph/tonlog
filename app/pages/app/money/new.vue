<script setup lang="ts">
import type { Payment, PaymentDirection } from '~/utils/payments'

definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })
const route = useRoute()

useHead({ title: () => t('title') })

function queryText(name: string): string | undefined {
  const value = route.query[name]
  return typeof value === 'string' && value ? value : undefined
}

const initialDirection: PaymentDirection = route.query.direction === 'out' ? 'out' : 'in'
const initialContactId = queryText('contact')
const initialExpenseId = queryText('expense')

// Back to the purchase or the contact the payment was started from.
const origin = initialExpenseId
  ? `/app/expenses/${initialExpenseId}`
  : initialContactId ? `/app/contacts/${initialContactId}` : undefined

function onSaved(payment: Payment) {
  navigateTo(origin ?? { path: '/app/money', query: { from: payment.payment_date } })
}
</script>

<template>
  <div class="space-y-4">
    <UButton :to="origin ?? '/app/money'" color="neutral" variant="link" icon="i-lucide-chevron-left" class="px-0">{{ t('common.back') }}</UButton>
    <h1 class="text-2xl font-semibold">{{ t('title') }}</h1>
    <section class="rounded-lg border border-[var(--line)] bg-white p-4">
      <PaymentForm
        :initial-direction="initialDirection"
        :initial-contact-id="initialContactId"
        :initial-expense-id="initialExpenseId"
        @saved="onSaved"
      />
    </section>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "New payment"
  },
  "th": {
    "title": "รายการเงินใหม่"
  }
}
</i18n>
