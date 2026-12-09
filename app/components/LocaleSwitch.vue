<script setup lang="ts">
const { locale, locales, setLocale } = useI18n()

const currentName = computed(() => locales.value.find(option => option.code === locale.value)?.name ?? locale.value)

const items = computed(() => locales.value.map(option => ({
  label: option.name ?? option.code,
  type: 'checkbox' as const,
  checked: option.code === locale.value,
  onSelect: () => setLocale(option.code),
})))
</script>

<template>
  <div class="flex justify-center">
    <UDropdownMenu :items="items" :content="{ align: 'end' }">
      <UButton
        :label="currentName"
        icon="i-lucide-languages"
        trailing-icon="i-lucide-chevron-down"
        size="sm"
        color="neutral"
        variant="ghost"
      />
    </UDropdownMenu>
  </div>
</template>
