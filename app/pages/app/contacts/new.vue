<script setup lang="ts">
definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })

useHead({ title: () => t('title') })
</script>

<template>
  <div>
    <AppTopBar :title="t('title')" back-to="/app/contacts" />
    <ContactForm @saved="contact => navigateTo(`/app/contacts/${contact.id}`)" />
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "New contact"
  },
  "th": {
    "title": "ผู้ติดต่อใหม่"
  },
  "ru": {
    "title": "Новый контакт"
  }
}
</i18n>
