<script setup lang="ts">
import type { FormError } from '@nuxt/ui'
import type { CompanyFormState } from '~/components/CompanyFields.vue'

definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })
const { locale, locales, setLocale } = useI18n({ useScope: 'global' })
const supabase = useSupabaseClient()
const toast = useToast()
const { profile, company, isOwner, load } = useAccount()

useHead({ title: () => t('title') })

const companyState = reactive<CompanyFormState>({
  name: company.value?.name ?? '',
  currencyCode: company.value?.currency_code ?? '',
  timeZone: company.value?.time_zone ?? '',
})
const profileState = reactive({
  displayName: profile.value?.display_name ?? '',
  locale: locale.value,
})
const isSavingCompany = ref(false)
const isSavingProfile = ref(false)
const isCurrencyLocked = ref(false)

const localeItems = computed(() => locales.value.map(option => ({ label: option.name ?? option.code, value: option.code })))

function validateProfile(values: Partial<typeof profileState>): FormError[] {
  const name = (values.displayName ?? '').trim()
  if (!name) {
    return [{ name: 'displayName', message: t('validation.required') }]
  }
  return name.length > 80 ? [{ name: 'displayName', message: t('validation.tooLong') }] : []
}

function notifyError(error: unknown) {
  toast.add({ title: t(errorKey(error)), color: 'error' })
}

async function saveCompany() {
  if (!company.value) {
    return
  }
  isSavingCompany.value = true
  const { error } = await supabase
    .from('companies')
    .update({
      name: companyState.name.trim(),
      currency_code: companyState.currencyCode,
      currency_minor_unit: findCurrency(companyState.currencyCode)?.minorUnit ?? 2,
      time_zone: companyState.timeZone,
    })
    .eq('id', company.value.id)
  if (error) {
    isSavingCompany.value = false
    notifyError(error)
    return
  }
  await load({ shouldForce: true })
  isSavingCompany.value = false
  toast.add({ title: t('common.saved'), color: 'success' })
}

async function saveProfile() {
  if (!profile.value) {
    return
  }
  isSavingProfile.value = true
  const { error } = await supabase
    .from('profiles')
    .update({ display_name: profileState.displayName.trim(), ui_locale: profileState.locale })
    .eq('id', profile.value.id)
  if (error) {
    isSavingProfile.value = false
    notifyError(error)
    return
  }
  await setLocale(profileState.locale)
  await load({ shouldForce: true })
  isSavingProfile.value = false
  toast.add({ title: t('common.saved'), color: 'success' })
}

// The database refuses a currency change once amounts exist; the field is locked up front to say why.
onMounted(async () => {
  const { count } = await supabase.from('expenses').select('id', { count: 'exact', head: true })
  isCurrencyLocked.value = (count ?? 0) > 0
})
</script>

<template>
  <div class="space-y-6">
    <h1 class="text-2xl font-semibold">{{ t('title') }}</h1>

    <section class="space-y-4 rounded-lg border border-[var(--line)] bg-white p-4">
      <h2 class="font-semibold">{{ t('company') }}</h2>
      <p v-if="!isOwner" class="text-sm text-[var(--muted)]">{{ t('readOnly') }}</p>
      <UForm :state="companyState" :validate="values => validateCompanyForm(values, t)" class="space-y-4" @submit="saveCompany">
        <CompanyFields v-model="companyState" :is-disabled="!isOwner" :is-currency-locked="isCurrencyLocked" />
        <UButton v-if="isOwner" type="submit" :loading="isSavingCompany">{{ t('common.save') }}</UButton>
      </UForm>
    </section>

    <section class="space-y-4 rounded-lg border border-[var(--line)] bg-white p-4">
      <h2 class="font-semibold">{{ t('profile') }}</h2>
      <UForm :state="profileState" :validate="validateProfile" class="space-y-4" @submit="saveProfile">
        <UFormField :label="t('common.name')" name="displayName">
          <UInput v-model="profileState.displayName" autocomplete="name" size="lg" class="w-full" />
        </UFormField>
        <UFormField :label="t('language')" name="locale">
          <USelect v-model="profileState.locale" :items="localeItems" size="lg" class="w-full" />
        </UFormField>
        <UButton type="submit" :loading="isSavingProfile">{{ t('common.save') }}</UButton>
      </UForm>
    </section>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Settings",
    "company": "Company",
    "profile": "Profile",
    "language": "Language",
    "readOnly": "Only the owner can change company settings."
  },
  "th": {
    "title": "การตั้งค่า",
    "company": "บริษัท",
    "profile": "โปรไฟล์",
    "language": "ภาษา",
    "readOnly": "เฉพาะเจ้าของเท่านั้นที่เปลี่ยนการตั้งค่าบริษัทได้"
  }
}
</i18n>
