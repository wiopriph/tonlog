<script setup lang="ts">
import TermsEn from '~/components/legal/TermsEn.vue'
import TermsRu from '~/components/legal/TermsRu.vue'
import TermsTh from '~/components/legal/TermsTh.vue'

definePageMeta({ layout: 'legal' })

const { t } = useI18n({ useScope: 'local' })
const { locale } = useI18n({ useScope: 'global' })

const bodies = { en: TermsEn, ru: TermsRu, th: TermsTh }
const body = computed(() => bodies[locale.value] ?? TermsEn)

useSiteSeo({
  title: () => `${t('title')} - Tonlog`,
  description: () => t('description'),
})
</script>

<template>
  <article>
    <LegalHeading :title="t('title')" :updated-on="TERMS_UPDATED_ON" />
    <component :is="body" />
  </article>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Terms of Service",
    "description": "The rules for using Tonlog."
  },
  "th": {
    "title": "ข้อกำหนดการใช้งาน",
    "description": "กฎการใช้งาน Tonlog"
  },
  "ru": {
    "title": "Условия использования",
    "description": "Правила использования Tonlog."
  }
}
</i18n>
