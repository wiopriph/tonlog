<script setup lang="ts">
const { t } = useI18n({ useScope: 'local' })
const { locale, locales, setLocale } = useI18n({ useScope: 'global' })
const { profile, company, email, signOut } = useAccount()
const { moreLinks } = useAppMenu()
const route = useRoute()
const { isShown: hasActionBar } = useActionBar()

// The class carries the cabinet theme to windows that open outside the layout.
useHead({ htmlAttrs: { class: 'app-ui' } })
// Head updates wait for the page to load; set at once, the first paint is already in the theme.
if (import.meta.client) {
  document.documentElement.classList.add('app-ui')
}

const mainItems = computed(() => [
  { to: '/app', label: t('home'), icon: 'i-lucide-house' },
  { to: '/app/work', label: t('work'), icon: 'i-lucide-calendar-days' },
  { to: '/app/expenses', label: t('expenses'), icon: 'i-lucide-receipt' },
  { to: '/app/money', label: t('money'), icon: 'i-lucide-wallet' },
])

// The longest matching address wins, so "Charge the week" does not light up "Charges".
const sideActive = computed(() => {
  const path = route.path.startsWith('/app/repairs') ? '/app/expenses' : route.path
  return [...mainItems.value, ...moreLinks.value]
    .map(item => item.to)
    .filter(to => path === to || (to !== '/app' && path.startsWith(`${to}/`)))
    .sort((first, second) => second.length - first.length)[0]
})

// The bottom bar has no item for debts, so they light up Money there.
const barActive = computed(() => {
  if (sideActive.value === '/app/debts') {
    return '/app/money'
  }
  return mainItems.value.some(item => item.to === sideActive.value) ? sideActive.value : '/app/more'
})

const barItems = computed(() => [
  ...mainItems.value,
  { to: '/app/more', label: t('more'), icon: 'i-lucide-ellipsis' },
])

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
    <main class="mx-auto w-full max-w-2xl flex-1 px-3 pt-1 pb-36 lg:pt-4 lg:pb-10">
      <slot />
    </main>

    <!-- A screen with a save bar is one task: the bar takes the place of the menu. -->
    <nav v-if="!hasActionBar" class="fixed inset-x-0 bottom-0 z-10 border-t border-[var(--line)] bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
      <div class="mx-auto flex w-full max-w-2xl">
        <NuxtLink
          v-for="item in barItems"
          :key="item.to"
          :to="item.to"
          class="flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] leading-tight"
          :class="item.to === barActive ? 'font-semibold text-[var(--ink)]' : 'text-[var(--muted)]'"
          :aria-current="item.to === barActive ? 'page' : undefined"
        >
          <UIcon :name="item.icon" class="size-[22px]" />
          {{ item.label }}
        </NuxtLink>
      </div>
    </nav>

    <aside class="fixed inset-y-0 left-0 z-10 hidden w-56 flex-col border-r border-[var(--line)] bg-white lg:flex">
      <p class="truncate px-6 pt-5 pb-2 font-semibold">{{ company?.name }}</p>
      <nav class="flex-1 overflow-y-auto p-3">
        <div v-for="(group, groupIndex) in [mainItems, moreLinks]" :key="groupIndex" class="space-y-1" :class="groupIndex > 0 ? 'mt-3 border-t border-[var(--line)] pt-3' : ''">
          <NuxtLink
            v-for="item in group"
            :key="item.to"
            :to="item.to"
            class="flex items-center gap-3 rounded-md px-3 py-2 text-sm"
            :class="item.to === sideActive ? 'bg-[var(--paper)] font-semibold text-[var(--ink)]' : 'text-[var(--muted)]'"
            :aria-current="item.to === sideActive ? 'page' : undefined"
          >
            <UIcon :name="item.icon" class="size-5 shrink-0" />
            {{ item.label }}
          </NuxtLink>
        </div>
      </nav>

      <div class="space-y-2 border-t border-[var(--line)] p-3">
        <p class="truncate px-1 text-xs text-[var(--muted)]">{{ email }}</p>
        <UButton color="neutral" variant="ghost" size="sm" icon="i-lucide-log-out" @click="signOut">{{ t('common.signOut') }}</UButton>
      </div>
    </aside>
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
  },
  "ru": {
    "home": "Главная",
    "work": "Работа",
    "expenses": "Расходы",
    "money": "Деньги",
    "more": "Еще"
  }
}
</i18n>
