<script setup lang="ts">
const { t } = useI18n({ useScope: 'local' })
const { locale, locales, setLocale } = useI18n({ useScope: 'global' })
const { profile, company } = useAccount()
const route = useRoute()

const navItems = computed(() => {
  const isWork = route.path.startsWith('/app/work')
  const isExpenses = route.path.startsWith('/app/expenses') || route.path.startsWith('/app/repairs')
  const isEquipment = route.path.startsWith('/app/equipment')
  const isHome = route.path === '/app'
  return [
    { to: '/app', label: t('home'), icon: 'i-lucide-house', isActive: isHome },
    { to: '/app/work', label: t('work'), icon: 'i-lucide-calendar-days', isActive: isWork },
    { to: '/app/expenses', label: t('expenses'), icon: 'i-lucide-receipt', isActive: isExpenses },
    { to: '/app/equipment', label: t('equipment'), icon: 'i-lucide-tractor', isActive: isEquipment },
    { to: '/app/more', label: t('more'), icon: 'i-lucide-ellipsis', isActive: !isHome && !isWork && !isExpenses && !isEquipment },
  ]
})

// The saved profile language wins over the browser language.
watch(() => profile.value?.ui_locale, (code) => {
  const isSupported = locales.value.some(option => option.code === code)
  if (code && isSupported && code !== locale.value) {
    setLocale(code as typeof locale.value)
  }
}, { immediate: true })
</script>

<template>
  <div class="min-h-svh flex flex-col">
    <header class="sticky top-0 z-10 border-b border-[var(--line)] bg-[var(--paper)]">
      <div class="mx-auto flex h-14 w-full max-w-2xl items-center px-4">
        <span class="truncate text-base font-semibold">{{ company?.name }}</span>
      </div>
    </header>

    <main class="mx-auto w-full max-w-2xl flex-1 px-4 pt-5 pb-28">
      <slot />
    </main>

    <nav class="fixed inset-x-0 bottom-0 z-10 border-t border-[var(--line)] bg-white pb-[env(safe-area-inset-bottom)]">
      <div class="mx-auto flex w-full max-w-2xl">
        <NuxtLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="flex flex-1 flex-col items-center gap-1 py-2.5 text-xs"
          :class="item.isActive ? 'font-semibold text-[var(--ink)]' : 'text-[var(--muted)]'"
          :aria-current="item.isActive ? 'page' : undefined"
        >
          <UIcon :name="item.icon" class="size-5" />
          {{ item.label }}
        </NuxtLink>
      </div>
    </nav>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "home": "Home",
    "work": "Work",
    "expenses": "Expenses",
    "equipment": "Machines",
    "more": "More"
  },
  "th": {
    "home": "หน้าหลัก",
    "work": "งาน",
    "expenses": "ค่าใช้จ่าย",
    "equipment": "เครื่องจักร",
    "more": "เพิ่มเติม"
  }
}
</i18n>
