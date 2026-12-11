<script setup lang="ts">
const props = defineProps<{ title: string, updatedOn: string }>()

const { t } = useI18n({ useScope: 'local' })
const { locale } = useI18n({ useScope: 'global' })
const { formatWorkDate } = useLocaleDate()

const updatedDate = computed(() => formatWorkDate(props.updatedOn, { day: 'numeric', month: 'long', year: 'numeric' }))
</script>

<template>
  <h1>{{ title }}</h1>
  <p class="updated">{{ t('updated', { date: updatedDate }) }}</p>
  <p v-if="locale !== DEFAULT_SITE_LOCALE" class="translation-note">{{ t('translationNote') }}</p>
</template>

<i18n lang="json">
{
  "en": {
    "updated": "Last updated: {date}",
    "translationNote": "This is a translation for convenience. If it differs from the English version, the English version applies."
  },
  "th": {
    "updated": "อัปเดตล่าสุด: {date}",
    "translationNote": "ฉบับนี้เป็นคำแปลเพื่อความสะดวกในการอ่าน หากเนื้อหาไม่ตรงกับฉบับภาษาอังกฤษ ให้ยึดฉบับภาษาอังกฤษเป็นหลัก"
  },
  "ru": {
    "updated": "Обновлено: {date}",
    "translationNote": "Это перевод для удобства чтения. Если он расходится с английской версией, действует английская."
  }
}
</i18n>
