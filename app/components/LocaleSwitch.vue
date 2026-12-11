<script setup lang="ts">
// Compact: on a narrow screen only the icon is shown, to leave room in a header.
defineProps<{ isCompact?: boolean }>()

const { locale, locales, setLocale } = useI18n()

const currentName = computed(() => locales.value.find(option => option.code === locale.value)?.name ?? locale.value)

const route = useRoute()

// On the public site every language has its own address, so the switch also moves to it.
async function choose(code: typeof locale.value) {
  await setLocale(code)
  const parsed = parseSitePath(route.path)
  if (parsed) {
    await navigateTo({ path: sitePath(parsed.basePath, code), hash: route.hash })
  }
}

const items = computed(() => locales.value.map(option => ({
  label: option.name ?? option.code,
  type: 'checkbox' as const,
  checked: option.code === locale.value,
  onSelect: () => choose(option.code),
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
        :ui="isCompact ? { label: 'max-sm:hidden' } : undefined"
      />
    </UDropdownMenu>
  </div>
</template>
