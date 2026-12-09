<script setup lang="ts">
definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })

useHead({ title: () => t('title') })
</script>

<template>
  <div class="space-y-4">
    <UButton to="/app/equipment" color="neutral" variant="link" icon="i-lucide-chevron-left" class="px-0">{{ t('common.back') }}</UButton>
    <h1 class="text-2xl font-semibold">{{ t('title') }}</h1>
    <section class="rounded-lg border border-[var(--line)] bg-white p-4">
      <EquipmentForm @saved="navigateTo('/app/equipment')" />
    </section>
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
