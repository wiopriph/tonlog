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
const { minorUnit } = useMoney()
const startState = reactive({
  startDate: company.value?.tracking_start_on ?? '',
  openingCash: signedAmountInputText(company.value?.opening_cash_minor, minorUnit.value),
  note: company.value?.opening_cash_note ?? '',
})
const isSavingCompany = ref(false)
const isSavingProfile = ref(false)
const isSavingStart = ref(false)
const isCurrencyLocked = ref(false)

const today = computed(() => todayInTimeZone(company.value?.time_zone ?? 'UTC'))

const localeItems = computed(() => locales.value.map(option => ({ label: option.name ?? option.code, value: option.code })))

function validateProfile(values: Partial<typeof profileState>): FormError[] {
  const name = (values.displayName ?? '').trim()
  if (!name) {
    return [{ name: 'displayName', message: t('validation.required') }]
  }
  return name.length > 80 ? [{ name: 'displayName', message: t('validation.tooLong') }] : []
}

function validateStart(values: Partial<typeof startState>): FormError[] {
  const errors: FormError[] = []
  const startDate = values.startDate ?? ''
  const openingCash = (values.openingCash ?? '').trim()
  if (startDate && !isIsoDate(startDate)) {
    errors.push({ name: 'startDate', message: t('validation.date') })
  }
  else if (startDate > today.value) {
    errors.push({ name: 'startDate', message: t('validation.dateInFuture') })
  }
  else if (!startDate && openingCash) {
    errors.push({ name: 'startDate', message: t('errors.start_date_required') })
  }
  if (openingCash && parseSignedAmountInput(openingCash, minorUnit.value) === null) {
    errors.push({ name: 'openingCash', message: t('validation.signedAmount') })
  }
  return errors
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

async function saveStart() {
  if (!company.value) {
    return
  }
  isSavingStart.value = true
  const openingCash = startState.openingCash.trim()
  const { error } = await supabase
    .from('companies')
    .update({
      tracking_start_on: startState.startDate || null,
      // Empty means the amount is unknown, which is not the same as zero.
      opening_cash_minor: openingCash ? parseSignedAmountInput(openingCash, minorUnit.value) : null,
      opening_cash_note: startState.note,
    })
    .eq('id', company.value.id)
  if (error) {
    isSavingStart.value = false
    notifyError(error)
    return
  }
  await load({ shouldForce: true })
  isSavingStart.value = false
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
  if (!company.value) {
    return
  }
  const { data } = await supabase.rpc('company_has_amounts', { p_company_id: company.value.id })
  isCurrencyLocked.value = data === true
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
      <div>
        <h2 class="font-semibold">{{ t('start') }}</h2>
        <p class="mt-1 text-sm leading-relaxed text-[var(--muted)]">{{ t('startHelp') }}</p>
      </div>
      <UForm :state="startState" :validate="validateStart" class="space-y-4" @submit="saveStart">
        <UFormField :label="t('startDate')" :help="t('startDateHelp')" name="startDate">
          <UInput v-model="startState.startDate" type="date" :max="today" :disabled="!isOwner" size="lg" class="w-full" />
        </UFormField>
        <UFormField :label="t('openingCash', { currency: company?.currency_code })" :help="t('openingCashHelp')" name="openingCash">
          <UInput v-model="startState.openingCash" inputmode="text" :disabled="!isOwner" size="lg" class="w-full" />
        </UFormField>
        <UFormField :label="t('startNote')" name="note">
          <UInput v-model="startState.note" maxlength="500" :disabled="!isOwner" size="lg" class="w-full" />
        </UFormField>
        <UButton v-if="isOwner" type="submit" :loading="isSavingStart">{{ t('common.save') }}</UButton>
      </UForm>
    </section>

    <section v-if="isOwner" class="rounded-lg border border-[var(--line)] bg-white p-4">
      <h2 class="font-semibold">{{ t('inviteTitle') }}</h2>
      <p class="mt-1 text-sm leading-relaxed text-[var(--muted)]">{{ t('inviteText') }}</p>
      <UButton to="/app/members" class="mt-3" color="neutral" variant="outline" icon="i-lucide-user-plus">{{ t('inviteAction') }}</UButton>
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
    "inviteTitle": "Work together",
    "inviteText": "Invite your partner so you both see the same numbers.",
    "inviteAction": "Invite partner",
    "company": "Company",
    "start": "Start of tracking",
    "startHelp": "Money and debts are counted from this day. Earlier expenses stay in the history of the machines, but not in money and debts: the opening amounts already contain them.",
    "startDate": "Start date",
    "startDateHelp": "Payments earlier than this date cannot be entered.",
    "openingCash": "Company money that morning, {currency}",
    "openingCashHelp": "Cash plus bank accounts, one number. Leave empty if you cannot name it yet.",
    "startNote": "Note",
    "profile": "Profile",
    "language": "Language",
    "readOnly": "Only the owner can change company settings."
  },
  "th": {
    "title": "การตั้งค่า",
    "inviteTitle": "ทำงานร่วมกัน",
    "inviteText": "เชิญหุ้นส่วนของคุณ เพื่อให้ทั้งสองคนเห็นตัวเลขเดียวกัน",
    "inviteAction": "เชิญหุ้นส่วน",
    "company": "บริษัท",
    "start": "วันเริ่มบันทึกบัญชี",
    "startHelp": "เงินและยอดค้างนับตั้งแต่วันนี้ ค่าใช้จ่ายก่อนหน้านั้นยังอยู่ในประวัติของเครื่องจักร แต่ไม่นับในเงินและยอดค้าง เพราะรวมอยู่ในยอดเริ่มต้นแล้ว",
    "startDate": "วันเริ่มต้น",
    "startDateHelp": "ไม่สามารถบันทึกรายการเงินก่อนวันที่นี้",
    "openingCash": "เงินของบริษัทในเช้าวันนั้น {currency}",
    "openingCashHelp": "เงินสดรวมกับเงินในบัญชีธนาคาร เป็นตัวเลขเดียว เว้นว่างถ้ายังบอกไม่ได้",
    "startNote": "หมายเหตุ",
    "profile": "โปรไฟล์",
    "language": "ภาษา",
    "readOnly": "เฉพาะเจ้าของเท่านั้นที่เปลี่ยนการตั้งค่าบริษัทได้"
  },
  "ru": {
    "title": "Настройки",
    "inviteTitle": "Работайте вместе",
    "inviteText": "Пригласите партнера, чтобы вы оба видели одни и те же цифры.",
    "inviteAction": "Пригласить партнера",
    "company": "Компания",
    "start": "Начало учета",
    "startHelp": "Деньги и долги считаются с этого дня. Более ранние расходы остаются в истории техники, но не в деньгах и долгах: суммы на начало их уже содержат.",
    "startDate": "Дата начала",
    "startDateHelp": "Платежи раньше этой даты внести нельзя.",
    "openingCash": "Деньги компании в то утро, {currency}",
    "openingCashHelp": "Наличные плюс счета в банке, одним числом. Оставьте пустым, если пока не можете назвать.",
    "startNote": "Заметка",
    "profile": "Профиль",
    "language": "Язык",
    "readOnly": "Настройки компании может менять только владелец."
  }
}
</i18n>
