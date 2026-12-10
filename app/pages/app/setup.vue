<script setup lang="ts">
import type { CompanyFormState } from '~/components/CompanyFields.vue'

definePageMeta({ layout: 'auth' })

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const { load, signOut } = useAccount()

useHead({ title: () => t('title') })

const state = reactive<CompanyFormState>({
  name: '',
  currencyCode: 'THB',
  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
})
const isSubmitting = ref(false)
const errorMessage = ref('')

async function onSubmit() {
  isSubmitting.value = true
  errorMessage.value = ''
  const { error } = await supabase.rpc('create_company', {
    p_name: state.name.trim(),
    p_currency_code: state.currencyCode,
    p_currency_minor_unit: findCurrency(state.currencyCode)?.minorUnit ?? 2,
    p_time_zone: state.timeZone,
  })
  // A repeated submit finds the company already created; both cases continue into the app.
  if (error && error.message !== 'already_has_company') {
    isSubmitting.value = false
    errorMessage.value = t(errorKey(error))
    return
  }
  await load({ shouldForce: true })
  await navigateTo('/app')
}
</script>

<template>
  <div class="space-y-5">
    <div class="space-y-1">
      <h1 class="text-xl font-semibold">{{ t('title') }}</h1>
      <p class="text-sm leading-relaxed text-[var(--muted)]">{{ t('text') }}</p>
    </div>

    <UAlert v-if="errorMessage" color="error" variant="soft" :title="errorMessage" />

    <UForm :state="state" :validate="values => validateCompanyForm(values, t)" class="space-y-4" @submit="onSubmit">
      <CompanyFields v-model="state" />
      <UButton type="submit" block class="h-12 rounded-[10px] text-base font-semibold" :loading="isSubmitting">{{ t('create') }}</UButton>
    </UForm>

    <p class="text-center text-sm">
      <button type="button" class="underline" @click="signOut">{{ t('common.signOut') }}</button>
    </p>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Create your company",
    "text": "All equipment, work and money will be kept inside it.",
    "create": "Create company"
  },
  "th": {
    "title": "สร้างบริษัทของคุณ",
    "text": "เครื่องจักร งาน และเงินทั้งหมดจะถูกเก็บไว้ในบริษัทนี้",
    "create": "สร้างบริษัท"
  },
  "ru": {
    "title": "Создайте компанию",
    "text": "Вся техника, работа и деньги будут храниться в ней.",
    "create": "Создать компанию"
  }
}
</i18n>
