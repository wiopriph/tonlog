<script setup lang="ts">
import type { NuxtError } from '#app'
import { en, ru, th } from '@nuxt/ui/locale'

const props = defineProps<{ error: NuxtError }>()

const { t } = useI18n({ useScope: 'local' })
const { locale } = useI18n({ useScope: 'global' })
const uiLocales = { en, ru, th }
const uiLocale = computed(() => uiLocales[locale.value] ?? en)

const isNotFound = computed(() => props.error.statusCode === 404)
const title = computed(() => isNotFound.value ? t('notFoundTitle') : t('errorTitle'))

useHead({
  title: () => `${title.value} - Tonlog`,
  htmlAttrs: { lang: () => locale.value },
  meta: [{ name: 'robots', content: 'noindex' }],
})

function leave(path: string) {
  return clearError({ redirect: path })
}
</script>

<template>
  <UApp :locale="uiLocale">
    <div class="flex min-h-svh flex-col">
      <SiteHeader />

      <main class="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <p class="text-sm font-semibold text-[var(--muted)]">{{ error.statusCode }}</p>
        <h1 class="mt-2 text-3xl leading-tight font-semibold tracking-tight">{{ title }}</h1>
        <p class="mt-3 max-w-md leading-relaxed text-[var(--muted)]">{{ isNotFound ? t('notFoundText') : t('errorText') }}</p>
        <div class="mt-7 flex flex-wrap justify-center gap-3">
          <button type="button" class="cta cta-primary" @click="leave(sitePath('/', locale))">{{ t('home') }}</button>
          <button type="button" class="cta cta-secondary" @click="leave('/app')">{{ t('openApp') }}</button>
        </div>
      </main>

      <SiteFooter />
    </div>
  </UApp>
</template>

<i18n lang="json">
{
  "en": {
    "notFoundTitle": "Page not found",
    "notFoundText": "This address does not exist. The page may have been moved, or the address has a mistake.",
    "errorTitle": "Something went wrong",
    "errorText": "The page could not be opened. Try again in a minute.",
    "home": "To the home page",
    "openApp": "Open Tonlog"
  },
  "th": {
    "notFoundTitle": "ไม่พบหน้านี้",
    "notFoundText": "ไม่มีที่อยู่นี้ หน้าอาจถูกย้าย หรือที่อยู่พิมพ์ผิด",
    "errorTitle": "เกิดข้อผิดพลาด",
    "errorText": "เปิดหน้านี้ไม่ได้ ลองอีกครั้งในอีกสักครู่",
    "home": "ไปหน้าแรก",
    "openApp": "เปิด Tonlog"
  },
  "ru": {
    "notFoundTitle": "Страница не найдена",
    "notFoundText": "Такого адреса нет. Возможно, страницу перенесли или в адресе ошибка.",
    "errorTitle": "Что-то пошло не так",
    "errorText": "Страницу не удалось открыть. Попробуйте еще раз через минуту.",
    "home": "На главную",
    "openApp": "Открыть Tonlog"
  }
}
</i18n>
