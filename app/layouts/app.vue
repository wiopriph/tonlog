<script setup lang="ts">
const { t } = useI18n({ useScope: 'local' })
const { locale, locales, setLocale } = useI18n({ useScope: 'global' })
const { profile, company } = useAccount()
const route = useRoute()

const navItems = computed(() => {
  const isWork = route.path.startsWith('/app/work')
  const isExpenses = route.path.startsWith('/app/expenses') || route.path.startsWith('/app/repairs')
  const isMoney = route.path.startsWith('/app/money') || route.path.startsWith('/app/debts')
  const isHome = route.path === '/app'
  return [
    { to: '/app', label: t('home'), icon: 'i-lucide-house', isActive: isHome },
    { to: '/app/work', label: t('work'), icon: 'i-lucide-calendar-days', isActive: isWork },
    { to: '/app/expenses', label: t('expenses'), icon: 'i-lucide-receipt', isActive: isExpenses },
    { to: '/app/money', label: t('money'), icon: 'i-lucide-wallet', isActive: isMoney },
    { to: '/app/more', label: t('more'), icon: 'i-lucide-ellipsis', isActive: !isHome && !isWork && !isExpenses && !isMoney },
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
  <!-- Bottom bar on a phone, side menu on a computer. -->
  <div class="flex min-h-svh flex-col lg:pl-56">
    <header class="sticky top-0 z-10 border-b border-[var(--line)] bg-[var(--paper)]">
      <div class="mx-auto flex h-14 w-full max-w-2xl items-center px-4">
        <span class="truncate text-base font-semibold">{{ company?.name }}</span>
      </div>
    </header>

    <main class="mx-auto w-full max-w-2xl flex-1 px-4 pt-5 pb-28 lg:pb-10">
      <slot />
    </main>

    <nav
      class="fixed inset-x-0 bottom-0 z-10 border-t border-[var(--line)] bg-white pb-[env(safe-area-inset-bottom)] lg:inset-y-0 lg:right-auto lg:w-56 lg:border-t-0 lg:border-r lg:pb-0"
    >
      <div class="mx-auto flex w-full max-w-2xl lg:flex-col lg:gap-1 lg:p-3">
        <NuxtLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="flex flex-1 flex-col items-center gap-1 py-2.5 text-xs lg:flex-none lg:flex-row lg:gap-3 lg:rounded-md lg:px-3 lg:text-sm"
          :class="item.isActive ? 'font-semibold text-[var(--ink)] lg:bg-[var(--paper)]' : 'text-[var(--muted)]'"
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
    "money": "Money",
    "more": "More"
  },
  "th": {
    "home": "หน้าหลัก",
    "work": "งาน",
    "expenses": "ค่าใช้จ่าย",
    "money": "เงิน",
    "more": "เพิ่มเติม"
  }
}
</i18n>
