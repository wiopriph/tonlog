<script setup lang="ts">
export interface CompanyFormState {
  name: string
  currencyCode: string
  timeZone: string
}

defineProps<{ isDisabled?: boolean, isCurrencyLocked?: boolean }>()
const state = defineModel<CompanyFormState>({ required: true })

const { t } = useI18n({ useScope: 'local' })

const currencyItems = CURRENCIES.map(currency => currency.code)
const timeZoneItems = Intl.supportedValuesOf('timeZone')
</script>

<template>
  <UFormField :label="t('name')" name="name">
    <UInput v-model="state.name" :disabled="isDisabled" autocomplete="organization" size="lg" class="w-full" />
  </UFormField>
  <UFormField :label="t('currency')" :help="isCurrencyLocked ? t('errors.currency_locked') : undefined" name="currencyCode">
    <USelect v-model="state.currencyCode" :items="currencyItems" :disabled="isDisabled || isCurrencyLocked" size="lg" class="w-full" />
  </UFormField>
  <UFormField :label="t('timeZone')" name="timeZone">
    <USelectMenu v-model="state.timeZone" :items="timeZoneItems" :disabled="isDisabled" virtualize size="lg" class="w-full" />
  </UFormField>
</template>

<i18n lang="json">
{
  "en": {
    "name": "Company name",
    "currency": "Currency",
    "timeZone": "Time zone"
  },
  "th": {
    "name": "ชื่อบริษัท",
    "currency": "สกุลเงิน",
    "timeZone": "เขตเวลา"
  },
  "ru": {
    "name": "Название компании",
    "currency": "Валюта",
    "timeZone": "Часовой пояс"
  }
}
</i18n>
