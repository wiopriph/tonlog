<script setup lang="ts">
const { locale, locales, setLocale } = useI18n()
</script>

<template>
  <div class="flex items-center justify-center gap-1">
    <UButton
      v-for="option in locales"
      :key="option.code"
      :label="option.name"
      size="sm"
      color="neutral"
      :variant="option.code === locale ? 'soft' : 'ghost'"
      @click="setLocale(option.code)"
    />
  </div>
</template>
