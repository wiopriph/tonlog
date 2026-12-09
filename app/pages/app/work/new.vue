<script setup lang="ts">
definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })
const route = useRoute()

useHead({ title: () => t('title') })

const initialDate = isIsoDate(route.query.date) ? route.query.date : undefined
const initialEquipmentId = typeof route.query.equipment === 'string' ? route.query.equipment : undefined
const initialOrderId = typeof route.query.order === 'string' && route.query.order ? route.query.order : undefined
const dayLink = initialDate ? `/app/work/day/${initialDate}` : '/app/work'
// Work started from an order card returns to it.
const backTo = initialOrderId ? `/app/orders/${initialOrderId}` : dayLink
</script>

<template>
  <div class="space-y-4">
    <UButton :to="backTo" color="neutral" variant="link" icon="i-lucide-chevron-left" class="px-0">{{ t('common.back') }}</UButton>
    <h1 class="text-2xl font-semibold">{{ t('title') }}</h1>
    <section class="rounded-lg border border-[var(--line)] bg-white p-4">
      <WorkEntryForm
        :initial-date="initialDate"
        :initial-equipment-id="initialEquipmentId"
        :initial-order-id="initialOrderId"
        @saved="entry => navigateTo(initialOrderId ? backTo : `/app/work/day/${entry.work_date}`)"
      />
    </section>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "New work entry"
  },
  "th": {
    "title": "บันทึกงานใหม่"
  },
  "ru": {
    "title": "Новая запись о работе"
  }
}
</i18n>
