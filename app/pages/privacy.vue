<script setup lang="ts">
import PrivacyEn from '~/components/legal/PrivacyEn.vue'
import PrivacyRu from '~/components/legal/PrivacyRu.vue'
import PrivacyTh from '~/components/legal/PrivacyTh.vue'

definePageMeta({ layout: 'legal' })

const { t } = useI18n({ useScope: 'local' })
const { locale } = useI18n({ useScope: 'global' })

const bodies = { en: PrivacyEn, ru: PrivacyRu, th: PrivacyTh }
const body = computed(() => bodies[locale.value] ?? PrivacyEn)

useSiteSeo({
  title: () => `${t('title')} - Tonlog`,
  description: () => t('description'),
})
</script>

<template>
  <article>
    <LegalHeading :title="t('title')" :updated-on="PRIVACY_UPDATED_ON" />
    <component :is="body" />
  </article>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Privacy Policy",
    "description": "What data Tonlog collects, how it is used, stored, shared and deleted, including data received from Google."
  },
  "th": {
    "title": "นโยบายความเป็นส่วนตัว",
    "description": "Tonlog เก็บข้อมูลอะไร ใช้ เก็บรักษา เปิดเผย และลบข้อมูลอย่างไร รวมถึงข้อมูลที่ได้รับจาก Google"
  },
  "ru": {
    "title": "Политика конфиденциальности",
    "description": "Какие данные собирает Tonlog, как они используются, хранятся, передаются и удаляются, включая данные, полученные от Google."
  }
}
</i18n>
