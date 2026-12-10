<script setup lang="ts">
definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })

useHead({ title: () => t('title') })
</script>

<template>
  <div>
    <AppTopBar :title="t('title')" back-to="/app/employees" />
    <EmployeeForm @saved="employee => navigateTo(`/app/employees/${employee.id}`)" />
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
