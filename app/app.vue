<script setup lang="ts">
import { en, th } from '@nuxt/ui/locale'

// Built-in texts of the UI components (for example 'Create "..."' in a select) follow the interface language.
const { locale } = useI18n({ useScope: 'global' })
const uiLocale = computed(() => locale.value === 'th' ? th : en)
</script>

<template>
  <UApp :locale="uiLocale" :toaster="{ position: 'top-center' }">
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
