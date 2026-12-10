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
const initialEmployeeId = queryText('employee')
const initialOrderId = queryText('order')
const amountQuery = Number(queryText('amount'))
const initialAmountMinor = Number.isSafeInteger(amountQuery) && amountQuery > 0 ? amountQuery : undefined
const week = queryText('week')

// Back to the purchase, the order, the timesheet week, the employee or the contact the payment was started from.
function originLink() {
  if (initialExpenseId) {
    return `/app/expenses/${initialExpenseId}`
  }
  if (initialOrderId) {
    return `/app/orders/${initialOrderId}`
  }
  if (initialEmployeeId) {
    return week && isIsoDate(week) ? { path: '/app/payroll', query: { week } } : `/app/employees/${initialEmployeeId}`
  }
  return initialContactId ? `/app/contacts/${initialContactId}` : undefined
}

const origin = originLink()

function onSaved(payment: Payment) {
  navigateTo(origin ?? { path: '/app/money', query: { from: payment.payment_date } })
}
</script>

<template>
  <div>
    <AppTopBar :title="t('title')" :back-to="origin ?? '/app/money'" />
    <PaymentForm
      :initial-direction="initialDirection"
      :initial-contact-id="initialContactId"
      :initial-expense-id="initialExpenseId"
      :initial-employee-id="initialEmployeeId"
      :initial-order-id="initialOrderId"
      :initial-amount-minor="initialAmountMinor"
      @saved="onSaved"
    />
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "New payment"
  },
  "th": {
    "title": "รายการเงินใหม่"
  },
  "ru": {
    "title": "Новый платеж"
  }
}
</i18n>
