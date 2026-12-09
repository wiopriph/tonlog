<script setup lang="ts">
import type { Expense } from '~/utils/expenses'

definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })
const route = useRoute()

useHead({ title: () => t('title') })

function queryText(name: string): string | undefined {
  const value = route.query[name]
  return typeof value === 'string' && value ? value : undefined
}

const initialDate = isIsoDate(route.query.date) ? route.query.date : undefined
const initialRepairId = queryText('repair')
const backTo = initialRepairId ? `/app/repairs/${initialRepairId}` : '/app/expenses'

function onSaved(expense: Expense) {
  // Back to the repair it was added from, otherwise to the week that holds the new expense.
  navigateTo(initialRepairId ? backTo : { path: '/app/expenses', query: { from: expense.expense_date } })
}
</script>

<template>
  <div class="space-y-4">
    <UButton :to="backTo" color="neutral" variant="link" icon="i-lucide-chevron-left" class="px-0">{{ t('common.back') }}</UButton>
    <h1 class="text-2xl font-semibold">{{ t('title') }}</h1>
    <section class="rounded-lg border border-[var(--line)] bg-white p-4">
      <ExpenseForm
        :initial-date="initialDate"
        :initial-equipment-id="queryText('equipment')"
        :initial-repair-id="initialRepairId"
        :initial-contact-id="queryText('contact')"
        @saved="onSaved"
      />
    </section>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "New expense"
  },
  "th": {
    "title": "ค่าใช้จ่ายใหม่"
  },
  "ru": {
    "title": "Новый расход"
  }
}
</i18n>
