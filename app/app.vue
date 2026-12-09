<script setup lang="ts">
import { en, ru, th } from '@nuxt/ui/locale'

// Built-in texts of the UI components (for example 'Create "..."' in a select) follow the interface language.
const { locale } = useI18n({ useScope: 'global' })
const uiLocales = { en, ru, th }
const uiLocale = computed(() => uiLocales[locale.value] ?? en)
</script>

<template>
  <UApp :locale="uiLocale" :toaster="{ position: 'top-center' }">
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
