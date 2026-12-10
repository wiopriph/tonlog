<script setup lang="ts">
export interface CompanyFormState {
  name: string
  currencyCode: string
  timeZone: string
}

const state = defineModel<CompanyFormState>({ required: true })

const { t } = useI18n({ useScope: 'local' })

const currencyItems = CURRENCIES.map(currency => ({ label: currency.code, value: currency.code }))
const timeZoneItems = Intl.supportedValuesOf('timeZone').map(zone => ({ label: zone, value: zone }))

// The picker may hand back an empty choice; both fields are required and keep the last value.
function requiredField(key: 'currencyCode' | 'timeZone') {
  return computed<string | null | undefined>({
    get: () => state.value[key],
    set: (chosen) => {
      if (chosen) {
        state.value[key] = chosen
      }
    },
  })
}
const currencyCode = requiredField('currencyCode')
const timeZone = requiredField('timeZone')
</script>

<template>
  <UFormField :label="t('name')" name="name">
    <UInput v-model="state.name" autocomplete="organization" class="w-full" :ui="AUTH_INPUT_UI" />
  </UFormField>
  <UFormField :label="t('currency')" name="currencyCode">
    <div class="flex h-12 items-center rounded-lg bg-white px-3 ring ring-accented ring-inset">
      <AppPicker v-model="currencyCode" :items="currencyItems" :title="t('currency')" />
    </div>
  </UFormField>
  <UFormField :label="t('timeZone')" name="timeZone">
    <div class="flex h-12 items-center rounded-lg bg-white px-3 ring ring-accented ring-inset">
      <AppPicker v-model="timeZone" :items="timeZoneItems" :title="t('timeZone')" />
    </div>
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
