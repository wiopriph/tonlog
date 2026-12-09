<script setup lang="ts">
const { t } = useI18n({ useScope: 'local' })
const { locale } = useI18n({ useScope: 'global' })
const route = useRoute()

const isContentsOpen = ref(false)

watch(() => route.path, () => {
  isContentsOpen.value = false
})

</script>

<template>
  <div class="flex min-h-svh flex-col">
    <header class="sticky top-0 z-10 border-b border-[var(--line)] bg-[var(--paper)]">
      <div class="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4">
        <NuxtLink :to="sitePath('/', locale)" aria-label="Tonlog" class="text-[var(--ink)]">
          <BrandLogo class="guide-brand" />
        </NuxtLink>
        <NuxtLink :to="sitePath('/guide', locale)" class="hidden text-sm font-semibold text-[var(--muted)] hover:text-[var(--ink)] sm:block">{{ t('guide') }}</NuxtLink>
        <div class="ml-auto flex items-center gap-1.5">
          <LocaleSwitch />
          <UButton to="/app" size="sm" color="neutral" variant="outline">{{ t('openApp') }}</UButton>
        </div>
      </div>
    </header>

    <div class="mx-auto flex w-full max-w-6xl flex-1 gap-10 px-4 py-6 lg:py-10">
      <aside class="hidden w-60 shrink-0 lg:block">
        <div class="sticky top-24">
          <GuideNav />
        </div>
      </aside>

      <main class="w-full min-w-0 max-w-2xl">
        <div class="mb-6 lg:hidden">
          <UButton
            color="neutral"
            variant="outline"
            icon="i-lucide-list"
            :trailing-icon="isContentsOpen ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
            :aria-expanded="isContentsOpen"
            @click="isContentsOpen = !isContentsOpen"
          >
            {{ t('contents') }}
          </UButton>
          <div v-show="isContentsOpen" class="mt-3 rounded-lg border border-[var(--line)] bg-[#fbfaf6] p-3">
            <GuideNav />
          </div>
        </div>

        <slot />
      </main>
    </div>

    <footer class="border-t border-[var(--line)]">
      <div class="mx-auto flex w-full max-w-6xl flex-wrap gap-x-5 gap-y-2 px-4 py-6 text-sm text-[var(--muted)]">
        <span>© {{ new Date().getFullYear() }} Tonlog</span>
        <NuxtLink :to="sitePath('/', locale)" class="underline">{{ t('home') }}</NuxtLink>
        <NuxtLink to="/privacy" class="underline">Privacy Policy</NuxtLink>
        <NuxtLink to="/terms" class="underline">Terms of Service</NuxtLink>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.guide-brand { font-size: 26px; letter-spacing: -1.3px; gap: 8px; }
.guide-brand :deep(.brand-symbol) { transform: skew(-12deg) scale(.78); transform-origin: left bottom; margin-right: -4px; }
.guide-brand :deep(.brand-period) { margin-left: -7px; }
</style>

<i18n lang="json">
{
  "en": {
    "guide": "Guide",
    "openApp": "Open Tonlog",
    "contents": "All sections",
    "home": "About Tonlog"
  },
  "th": {
    "guide": "คู่มือ",
    "openApp": "เปิด Tonlog",
    "contents": "หัวข้อทั้งหมด",
    "home": "เกี่ยวกับ Tonlog"
  },
  "ru": {
    "guide": "Руководство",
    "openApp": "Открыть Tonlog",
    "contents": "Все разделы",
    "home": "О Tonlog"
  }
}
</i18n>
