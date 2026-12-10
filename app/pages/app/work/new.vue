<script setup lang="ts">
definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })
const route = useRoute()

useHead({ title: () => t('title') })

const initialDate = isIsoDate(route.query.date) ? route.query.date : undefined
const initialEquipmentId = typeof route.query.equipment === 'string' ? route.query.equipment : undefined
const initialOrderId = typeof route.query.order === 'string' && route.query.order ? route.query.order : undefined
const dayLink = initialDate ? { path: '/app/work', query: { date: initialDate } } : '/app/work'
// Work started from an order card returns to it.
const backTo = initialOrderId ? `/app/orders/${initialOrderId}` : dayLink
</script>

<template>
  <div>
    <AppTopBar :title="t('title')" :back-to="backTo" />
    <WorkEntryForm
      :initial-date="initialDate"
      :initial-equipment-id="initialEquipmentId"
      :initial-order-id="initialOrderId"
      @saved="entry => navigateTo(initialOrderId ? backTo : { path: '/app/work', query: { date: entry.work_date } })"
    />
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
