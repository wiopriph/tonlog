<script setup lang="ts">
definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })

useHead({ title: () => t('title') })
</script>

<template>
  <div>
    <AppTopBar :title="t('title')" back-to="/app/equipment" />
    <EquipmentForm @saved="machine => navigateTo(`/app/equipment/${machine.id}`)" />
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "New machine"
  },
  "th": {
    "title": "เครื่องจักรใหม่"
  },
  "ru": {
    "title": "Новая машина"
  }
}
</i18n>
