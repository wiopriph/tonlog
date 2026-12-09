<script setup lang="ts">
definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })
const route = useRoute()

useHead({ title: () => t('title') })

const initialEquipmentId = typeof route.query.equipment === 'string' ? route.query.equipment : undefined
const backTo = initialEquipmentId ? `/app/equipment/${initialEquipmentId}` : '/app/repairs'
</script>

<template>
  <div class="space-y-4">
    <UButton :to="backTo" color="neutral" variant="link" icon="i-lucide-chevron-left" class="px-0">{{ t('common.back') }}</UButton>
    <h1 class="text-2xl font-semibold">{{ t('title') }}</h1>
    <section class="rounded-lg border border-[var(--line)] bg-white p-4">
      <RepairForm :initial-equipment-id="initialEquipmentId" @saved="repair => navigateTo(`/app/repairs/${repair.id}`)" />
    </section>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "New repair"
  },
  "th": {
    "title": "งานซ่อมใหม่"
  },
  "ru": {
    "title": "Новый ремонт"
  }
}
</i18n>
