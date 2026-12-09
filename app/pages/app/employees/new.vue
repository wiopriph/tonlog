<script setup lang="ts">
definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })

useHead({ title: () => t('title') })
</script>

<template>
  <div class="space-y-4">
    <UButton to="/app/employees" color="neutral" variant="link" icon="i-lucide-chevron-left" class="px-0">{{ t('common.back') }}</UButton>
    <h1 class="text-2xl font-semibold">{{ t('title') }}</h1>
    <section class="rounded-lg border border-[var(--line)] bg-white p-4">
      <EmployeeForm @saved="navigateTo('/app/employees')" />
    </section>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "New employee"
  },
  "th": {
    "title": "พนักงานใหม่"
  },
  "ru": {
    "title": "Новый сотрудник"
  }
}
</i18n>
