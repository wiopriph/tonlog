<script setup lang="ts">
import type { FormError } from '@nuxt/ui'
import type { Employee } from '~/utils/payroll'

const props = defineProps<{ employee?: Employee }>()
const emit = defineEmits<{ saved: [employee: Employee] }>()

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const { company } = useAccount()
const { minorUnit } = useMoney()

const state = reactive({
  name: props.employee?.name ?? '',
  dailyRate: amountInputText(props.employee?.daily_rate_minor, minorUnit.value),
  phone: props.employee?.phone ?? '',
  notes: props.employee?.notes ?? '',
  // Zero is shown as an empty field: most employees have no old debt.
  openingBalance: signedAmountInputText(props.employee?.opening_balance_minor || null, minorUnit.value),
  openingNote: props.employee?.opening_balance_note ?? '',
})
const isSaving = ref(false)

function openingAmount(text: string): number | null {
  return text.trim() ? parseSignedAmountInput(text, minorUnit.value) : 0
}

function validate(values: Partial<typeof state>): FormError[] {
  const errors: FormError[] = []
  const name = (values.name ?? '').trim()
  if (!name) {
    errors.push({ name: 'name', message: t('validation.required') })
  }
  else if (name.length > 120) {
    errors.push({ name: 'name', message: t('validation.tooLong') })
  }
  const dailyRate = (values.dailyRate ?? '').trim()
  if (dailyRate && parseAmountInput(dailyRate, minorUnit.value) === null) {
    errors.push({ name: 'dailyRate', message: t('validation.amount') })
  }
  if (openingAmount(values.openingBalance ?? '') === null) {
    errors.push({ name: 'openingBalance', message: t('validation.signedAmount') })
  }
  return errors
}

async function save() {
  isSaving.value = true
  const values = {
    name: state.name,
    daily_rate_minor: state.dailyRate.trim() ? parseAmountInput(state.dailyRate, minorUnit.value) : null,
    phone: state.phone,
    notes: state.notes,
    opening_balance_minor: openingAmount(state.openingBalance) ?? 0,
    opening_balance_note: state.openingNote,
  }
  const request = props.employee
    ? supabase.from('employees').update(values).eq('id', props.employee.id)
    : supabase.from('employees').insert(values)
  const { data, error } = await request.select().single()
  isSaving.value = false
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  toast.add({ title: t('common.saved'), color: 'success' })
  emit('saved', data)
}
</script>

<template>
  <UForm :state="state" :validate="validate" class="space-y-4" @submit="save">
    <UFormField :label="t('name')" name="name">
      <UInput v-model="state.name" maxlength="120" size="lg" class="w-full" />
    </UFormField>
    <div class="grid grid-cols-2 gap-3">
      <UFormField :label="t('dailyRate', { currency: company?.currency_code })" name="dailyRate">
        <UInput v-model="state.dailyRate" inputmode="decimal" size="lg" class="w-full" />
      </UFormField>
      <UFormField :label="t('phone')" name="phone">
        <UInput v-model="state.phone" type="tel" maxlength="40" size="lg" class="w-full" />
      </UFormField>
    </div>
    <p class="text-sm leading-relaxed text-[var(--muted)]">{{ t('dailyRateHelp') }}</p>
    <UFormField :label="t('notes')" name="notes">
      <UTextarea v-model="state.notes" :rows="2" :maxlength="2000" autoresize size="lg" class="w-full" />
    </UFormField>

    <div class="space-y-3 border-t border-[var(--line)] pt-4">
      <div>
        <h3 class="text-sm font-medium">{{ t('openingTitle') }}</h3>
        <p class="text-sm leading-relaxed text-[var(--muted)]">{{ t('openingHelp') }}</p>
      </div>
      <UFormField :label="t('openingBalance', { currency: company?.currency_code })" name="openingBalance">
        <UInput v-model="state.openingBalance" inputmode="text" placeholder="0" size="lg" class="w-full" />
      </UFormField>
      <UFormField :label="t('openingNote')" name="openingNote">
        <UInput v-model="state.openingNote" maxlength="500" size="lg" class="w-full" />
      </UFormField>
    </div>

    <UButton type="submit" :loading="isSaving">{{ t('common.save') }}</UButton>
  </UForm>
</template>

<i18n lang="json">
{
  "en": {
    "name": "Name",
    "dailyRate": "Daily rate, {currency}",
    "dailyRateHelp": "A new rate applies to days that are not confirmed yet. Confirmed days keep the amount they were confirmed with.",
    "phone": "Phone",
    "notes": "Notes",
    "openingTitle": "Old debt at the start of tracking",
    "openingHelp": "What the company owed this employee on the day you started keeping the books here. Leave empty if nothing. A negative number is an advance.",
    "openingBalance": "We owed, {currency}",
    "openingNote": "What the old debt is for"
  },
  "th": {
    "name": "ชื่อ",
    "dailyRate": "ค่าแรงรายวัน {currency}",
    "dailyRateHelp": "ค่าแรงใหม่ใช้กับวันที่ยังไม่ได้ยืนยัน วันที่ยืนยันแล้วคงจำนวนเงินเดิมไว้",
    "phone": "โทรศัพท์",
    "notes": "หมายเหตุ",
    "openingTitle": "ยอดค้างเก่า ณ วันเริ่มบันทึกบัญชี",
    "openingHelp": "ยอดที่บริษัทค้างจ่ายพนักงานคนนี้ในวันที่เริ่มบันทึกบัญชีที่นี่ เว้นว่างถ้าไม่มี ตัวเลขติดลบคือเงินเบิกล่วงหน้า",
    "openingBalance": "เราค้างเขา {currency}",
    "openingNote": "ยอดค้างเก่านี้คือค่าอะไร"
  },
  "ru": {
    "name": "Имя",
    "dailyRate": "Дневная ставка, {currency}",
    "dailyRateHelp": "Новая ставка действует на дни, которые еще не подтверждены. Подтвержденные дни сохраняют сумму, с которой их подтвердили.",
    "phone": "Телефон",
    "notes": "Заметки",
    "openingTitle": "Старый долг на начало учета",
    "openingHelp": "Сколько компания была должна этому сотруднику в день, когда вы начали вести учет здесь. Оставьте пустым, если ничего. Отрицательное число - это аванс.",
    "openingBalance": "Были должны мы, {currency}",
    "openingNote": "За что старый долг"
  }
}
</i18n>
