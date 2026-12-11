<script setup lang="ts">
const { t } = useI18n({ useScope: 'local' })
const { locale } = useI18n({ useScope: 'global' })
</script>

<template>
  <header class="sticky top-0 z-10 border-b border-[var(--line)] bg-[var(--paper)]">
    <div class="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4">
      <NuxtLink :to="sitePath('/', locale)" aria-label="Tonlog" class="text-[var(--ink)]">
        <BrandLogo class="site-header-brand" />
      </NuxtLink>
      <div class="ml-auto flex items-center gap-1.5 sm:gap-3">
        <LocaleSwitch is-compact />
        <NuxtLink :to="sitePath('/guide', locale)" class="hidden text-sm font-semibold text-[var(--muted)] hover:text-[var(--ink)] sm:block">{{ t('guide') }}</NuxtLink>
        <!-- /app sends a guest to the sign-in page and a signed-in person to the cabinet. -->
        <UButton to="/app" size="sm" color="neutral" variant="outline">{{ t('signIn') }}</UButton>
      </div>
    </div>
  </header>
</template>

<style scoped>
.site-header-brand { font-size: 26px; letter-spacing: -1.3px; }
</style>

<i18n lang="json">
{
  "en": {
    "guide": "Guide",
    "signIn": "Sign in"
  },
  "th": {
    "guide": "คู่มือ",
    "signIn": "เข้าสู่ระบบ"
  },
  "ru": {
    "guide": "Руководство",
    "signIn": "Войти"
  }
}
</i18n>
