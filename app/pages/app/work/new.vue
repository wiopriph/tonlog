<script setup lang="ts">
definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })
const route = useRoute()

useHead({ title: () => t('title') })

const initialDate = isIsoDate(route.query.date) ? route.query.date : undefined
const initialEquipmentId = typeof route.query.equipment === 'string' ? route.query.equipment : undefined
const backTo = initialDate ? `/app/work/day/${initialDate}` : '/app/work'
</script>

<template>
  <div class="space-y-4">
    <UButton :to="backTo" color="neutral" variant="link" icon="i-lucide-chevron-left" class="px-0">{{ t('common.back') }}</UButton>
    <h1 class="text-2xl font-semibold">{{ t('title') }}</h1>
    <section class="rounded-lg border border-[var(--line)] bg-white p-4">
      <WorkEntryForm
        :initial-date="initialDate"
        :initial-equipment-id="initialEquipmentId"
        @saved="entry => navigateTo(`/app/work/day/${entry.work_date}`)"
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
  }
}
</i18n>
