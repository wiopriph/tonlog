<script setup lang="ts">
import type { FormError } from '@nuxt/ui'
import type { CompanyFormState } from '~/components/CompanyFields.vue'

definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })
const { locale, locales, setLocale } = useI18n({ useScope: 'global' })
const supabase = useSupabaseClient()
const toast = useToast()
const { profile, company, isOwner, load } = useAccount()
const { formatWorkDate } = useLocaleDate()

useHead({ title: () => t('title') })

const { minorUnit } = useMoney()
// One form and one save for the company, the start of tracking and the profile.
const state = reactive({
  name: company.value?.name ?? '',
  currencyCode: company.value?.currency_code as string | null | undefined,
  timeZone: company.value?.time_zone as string | null | undefined,
  startDate: company.value?.tracking_start_on ?? '',
  openingCash: signedAmountInputText(company.value?.opening_cash_minor, minorUnit.value),
  note: company.value?.opening_cash_note ?? '',
  displayName: profile.value?.display_name ?? '',
  locale: locale.value as typeof locale.value | null | undefined,
})
const isSaving = ref(false)
const isCurrencyLocked = ref(false)

const today = computed(() => todayInTimeZone(company.value?.time_zone ?? 'UTC'))

const localeItems = computed(() => locales.value.map(option => ({ label: option.name ?? option.code, value: option.code })))
const currencyItems = CURRENCIES.map(currency => ({ label: currency.code, value: currency.code }))
const timeZoneItems = Intl.supportedValuesOf('timeZone').map(zone => ({ label: zone, value: zone }))

function companyValues(values: Partial<typeof state>): CompanyFormState {
  return { name: values.name ?? '', currencyCode: values.currencyCode ?? '', timeZone: values.timeZone ?? '' }
}

function validateProfile(values: Partial<typeof state>): FormError[] {
  const name = (values.displayName ?? '').trim()
  if (!name) {
    return [{ name: 'displayName', message: t('validation.required') }]
  }
  return name.length > 80 ? [{ name: 'displayName', message: t('validation.tooLong') }] : []
}

function validateStart(values: Partial<typeof state>): FormError[] {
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

// A manager sees the company as it is and changes only the profile.
function validate(values: Partial<typeof state>): FormError[] {
  const companyErrors = isOwner.value ? [...validateCompanyForm(companyValues(values), t), ...validateStart(values)] : []
  return [...companyErrors, ...validateProfile(values)]
}

async function saveCompany(companyId: string) {
  const values = companyValues(state)
  const openingCash = state.openingCash.trim()
  return supabase
    .from('companies')
    .update({
      name: values.name.trim(),
      currency_code: values.currencyCode,
      currency_minor_unit: findCurrency(values.currencyCode)?.minorUnit ?? 2,
      time_zone: values.timeZone,
      tracking_start_on: state.startDate || null,
      // Empty means the amount is unknown, which is not the same as zero.
      opening_cash_minor: openingCash ? parseSignedAmountInput(openingCash, minorUnit.value) : null,
      opening_cash_note: state.note,
    })
    .eq('id', companyId)
}

async function save() {
  if (!company.value || !profile.value) {
    return
  }
  isSaving.value = true
  const chosenLocale = state.locale ?? locale.value
  const companyError = isOwner.value ? (await saveCompany(company.value.id)).error : null
  const profileError = companyError
    ? null
    : (await supabase.from('profiles').update({ display_name: state.displayName.trim(), ui_locale: chosenLocale }).eq('id', profile.value.id)).error
  if (companyError || profileError) {
    isSaving.value = false
    toast.add({ title: t(errorKey(companyError ?? profileError)), color: 'error' })
    return
  }
  await setLocale(chosenLocale)
  await load({ shouldForce: true })
  isSaving.value = false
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
  <div>
    <AppTopBar :title="t('title')" back-to="/app/more" />
    <UForm :state="state" :validate="validate" class="space-y-2" @submit="save">
      <h2 class="px-1 pt-0 text-xs text-[var(--muted)]">{{ t('company') }}</h2>
      <div v-if="isOwner" class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
        <AppFieldRow :label="t('name')" name="name">
          <UInput v-model="state.name" autocomplete="organization" variant="none" class="w-full" :ui="PLAIN_INPUT_UI" />
        </AppFieldRow>
        <AppFieldRow :label="t('currency')" name="currencyCode">
          <AppPicker v-model="state.currencyCode" :items="currencyItems" :title="t('currency')" :is-disabled="isCurrencyLocked" />
        </AppFieldRow>
        <AppFieldRow :label="t('timeZoneLabel')" name="timeZone">
          <AppPicker v-model="state.timeZone" :items="timeZoneItems" :title="t('timeZone')" />
        </AppFieldRow>
      </div>
      <dl v-else class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
        <div v-for="row in [{ label: t('name'), value: state.name }, { label: t('currency'), value: state.currencyCode }, { label: t('timeZone'), value: state.timeZone }]" :key="row.label" class="flex min-h-12 items-center gap-2 px-3 py-1">
          <dt class="w-[92px] shrink-0 text-sm text-[var(--muted)]">{{ row.label }}</dt>
          <dd class="min-w-0 flex-1 truncate text-[var(--muted)]">{{ row.value }}</dd>
        </div>
      </dl>
      <p v-if="!isOwner" class="px-1 text-[13px] leading-snug text-[var(--muted)]">{{ t('readOnly') }}</p>
      <p v-else-if="isCurrencyLocked" class="px-1 text-[13px] leading-snug text-[var(--muted)]">{{ t('errors.currency_locked') }}</p>

      <h2 class="px-1 pt-2 text-xs text-[var(--muted)]">{{ t('start') }}</h2>
      <div v-if="isOwner" class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
        <AppFieldRow :label="t('startDate')" name="startDate">
          <AppDateField v-model="state.startDate" :max="today" :placeholder="t('notSet')" is-clearable />
        </AppFieldRow>
        <AppFieldRow :label="t('openingCash', { currency: company?.currency_code })" name="openingCash" is-stacked>
          <UInput v-model="state.openingCash" inputmode="text" variant="none" class="w-full" :ui="PLAIN_INPUT_UI" />
        </AppFieldRow>
        <AppFieldRow :label="t('startNote')" name="note">
          <UInput v-model="state.note" maxlength="500" variant="none" class="w-full" :ui="PLAIN_INPUT_UI" />
        </AppFieldRow>
      </div>
      <dl v-else class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
        <div class="flex min-h-12 items-center gap-2 px-3 py-1">
          <dt class="w-[92px] shrink-0 text-sm text-[var(--muted)]">{{ t('startDate') }}</dt>
          <dd class="min-w-0 flex-1 truncate text-[var(--muted)]">
            {{ state.startDate ? formatWorkDate(state.startDate, { day: 'numeric', month: 'short', year: 'numeric' }) : t('notSet') }}
          </dd>
        </div>
      </dl>
      <p class="px-1 text-[13px] leading-snug text-[var(--muted)]">{{ t('startHelp') }}</p>
      <p v-if="isOwner" class="px-1 text-[13px] leading-snug text-[var(--muted)]">{{ t('openingCashHelp') }}</p>

      <h2 class="px-1 pt-2 text-xs text-[var(--muted)]">{{ t('profile') }}</h2>
      <div class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
        <AppFieldRow :label="t('common.name')" name="displayName">
          <UInput v-model="state.displayName" autocomplete="name" variant="none" class="w-full" :ui="PLAIN_INPUT_UI" />
        </AppFieldRow>
        <AppFieldRow :label="t('language')" name="locale">
          <AppPicker v-model="state.locale" :items="localeItems" :title="t('language')" />
        </AppFieldRow>
      </div>

      <NuxtLink v-if="isOwner" to="/app/members" class="flex min-h-14 items-center gap-3 rounded-[10px] border border-[var(--line)] bg-white px-3 py-2 text-[var(--ink)]">
        <UIcon name="i-lucide-user-plus" class="size-5 shrink-0 text-[var(--muted)]" />
        <span class="min-w-0 flex-1">
          <span class="block">{{ t('inviteAction') }}</span>
          <span class="block text-[13px] text-[var(--muted)]">{{ t('inviteText') }}</span>
        </span>
        <UIcon name="i-lucide-chevron-right" class="size-[18px] shrink-0 text-[var(--faint)]" />
      </NuxtLink>

      <AppActionBar>
        <UButton type="submit" :loading="isSaving">{{ t('common.save') }}</UButton>
      </AppActionBar>
    </UForm>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Settings",
    "inviteText": "Invite your partner so you both see the same numbers.",
    "inviteAction": "Invite partner",
    "company": "Company",
    "start": "Start of tracking",
    "startHelp": "Money and debts are counted from this day. Payments earlier than this date cannot be entered.",
    "startDate": "Start date",
    "openingCash": "Company money that morning, {currency}",
    "openingCashHelp": "Cash plus bank accounts, one number. Leave empty if you cannot name it yet.",
    "startNote": "Note",
    "profile": "Profile",
    "language": "Language",
    "readOnly": "Only the owner can change company settings.",
    "name": "Name",
    "currency": "Currency",
    "timeZone": "Time zone",
    "notSet": "Not set",
    "timeZoneLabel": "Time zone"
  },
  "th": {
    "title": "การตั้งค่า",
    "inviteText": "เชิญหุ้นส่วนของคุณ เพื่อให้ทั้งสองคนเห็นตัวเลขเดียวกัน",
    "inviteAction": "เชิญหุ้นส่วน",
    "company": "บริษัท",
    "start": "วันเริ่มบันทึกบัญชี",
    "startHelp": "เงินและยอดค้างนับตั้งแต่วันนี้ ไม่สามารถบันทึกรายการเงินก่อนวันที่นี้",
    "startDate": "วันเริ่มต้น",
    "openingCash": "เงินของบริษัทในเช้าวันนั้น {currency}",
    "openingCashHelp": "เงินสดรวมกับเงินในบัญชีธนาคาร เป็นตัวเลขเดียว เว้นว่างถ้ายังบอกไม่ได้",
    "startNote": "หมายเหตุ",
    "profile": "โปรไฟล์",
    "language": "ภาษา",
    "readOnly": "เฉพาะเจ้าของเท่านั้นที่เปลี่ยนการตั้งค่าบริษัทได้",
    "name": "ชื่อบริษัท",
    "currency": "สกุลเงิน",
    "timeZone": "เขตเวลา",
    "notSet": "ยังไม่ได้กำหนด",
    "timeZoneLabel": "เขตเวลา"
  },
  "ru": {
    "title": "Настройки",
    "inviteText": "Пригласите партнера, чтобы вы оба видели одни и те же цифры.",
    "inviteAction": "Пригласить партнера",
    "company": "Компания",
    "start": "Начало учета",
    "startHelp": "Деньги и долги считаются с этого дня. Платежи раньше этой даты внести нельзя.",
    "startDate": "Дата начала",
    "openingCash": "Деньги компании в то утро, {currency}",
    "openingCashHelp": "Наличные плюс счета в банке, одним числом. Оставьте пустым, если пока не можете назвать.",
    "startNote": "Заметка",
    "profile": "Профиль",
    "language": "Язык",
    "readOnly": "Настройки компании может менять только владелец.",
    "name": "Название",
    "currency": "Валюта",
    "timeZone": "Часовой пояс",
    "notSet": "Не указана",
    "timeZoneLabel": "Пояс"
  }
}
</i18n>
