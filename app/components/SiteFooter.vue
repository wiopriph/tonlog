<script setup lang="ts">
const { t } = useI18n({ useScope: 'local' })
const { locale } = useI18n({ useScope: 'global' })
</script>

<template>
  <footer class="border-t border-[var(--line)]">
    <div class="mx-auto flex w-full max-w-6xl flex-wrap gap-x-5 gap-y-2 px-4 py-6 text-sm text-[var(--muted)]">
      <span>© {{ new Date().getFullYear() }} Tonlog</span>
      <NuxtLink :to="sitePath('/', locale)" class="hover:text-[var(--ink)]">{{ t('home') }}</NuxtLink>
      <NuxtLink :to="sitePath('/guide', locale)" class="hover:text-[var(--ink)]">{{ t('guide') }}</NuxtLink>
      <NuxtLink :to="sitePath('/privacy', locale)" class="hover:text-[var(--ink)]">{{ t('privacy') }}</NuxtLink>
      <NuxtLink :to="sitePath('/terms', locale)" class="hover:text-[var(--ink)]">{{ t('terms') }}</NuxtLink>
    </div>
  </footer>
</template>

<i18n lang="json">
{
  "en": {
    "home": "About Tonlog",
    "guide": "Guide",
    "privacy": "Privacy Policy",
    "terms": "Terms of Service"
  },
  "th": {
    "home": "เกี่ยวกับ Tonlog",
    "guide": "คู่มือ",
    "privacy": "นโยบายความเป็นส่วนตัว",
    "terms": "ข้อกำหนดการใช้งาน"
  },
  "ru": {
    "home": "О Tonlog",
    "guide": "Руководство",
    "privacy": "Политика конфиденциальности",
    "terms": "Условия использования"
  }
}
</i18n>
