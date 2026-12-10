<script setup lang="ts">
definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })
const route = useRoute()

useHead({ title: () => t('title') })

const initialEquipmentId = typeof route.query.equipment === 'string' ? route.query.equipment : undefined
const backTo = initialEquipmentId ? `/app/equipment/${initialEquipmentId}` : '/app/repairs'
</script>

<template>
  <div>
    <AppTopBar :title="t('title')" :back-to="backTo" />
    <RepairForm :initial-equipment-id="initialEquipmentId" @saved="repair => navigateTo(`/app/repairs/${repair.id}`)" />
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
