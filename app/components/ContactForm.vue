<script setup lang="ts">
import type { FormError } from '@nuxt/ui'
import type { Contact } from '~/utils/expenses'

const props = defineProps<{ contact?: Contact }>()
const emit = defineEmits<{ saved: [contact: Contact] }>()

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const { company } = useAccount()
const { minorUnit } = useMoney()

const state = reactive({
  name: props.contact?.name ?? '',
  contactName: props.contact?.contact_name ?? '',
  phone: props.contact?.phone ?? '',
  notes: props.contact?.notes ?? '',
  // Zero is shown as an empty field: most contacts have no old debts.
  openingReceivable: signedAmountInputText(props.contact?.opening_receivable_minor || null, minorUnit.value),
  openingPayable: signedAmountInputText(props.contact?.opening_payable_minor || null, minorUnit.value),
  openingNote: props.contact?.opening_note ?? '',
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
  if (openingAmount(values.openingReceivable ?? '') === null) {
    errors.push({ name: 'openingReceivable', message: t('validation.signedAmount') })
  }
  if (openingAmount(values.openingPayable ?? '') === null) {
    errors.push({ name: 'openingPayable', message: t('validation.signedAmount') })
  }
  return errors
}

async function save() {
  isSaving.value = true
  const values = {
    name: state.name,
    contact_name: state.contactName,
    phone: state.phone,
    notes: state.notes,
    opening_receivable_minor: openingAmount(state.openingReceivable) ?? 0,
    opening_payable_minor: openingAmount(state.openingPayable) ?? 0,
    opening_note: state.openingNote,
  }
  const request = props.contact
    ? supabase.from('contacts').update(values).eq('id', props.contact.id)
    : supabase.from('contacts').insert(values)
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
    <UFormField :label="t('name')" :help="t('nameHelp')" name="name">
      <UInput v-model="state.name" maxlength="120" size="lg" class="w-full" />
    </UFormField>
    <div class="grid grid-cols-2 gap-3">
      <UFormField :label="t('contactName')" name="contactName">
        <UInput v-model="state.contactName" maxlength="120" size="lg" class="w-full" />
      </UFormField>
      <UFormField :label="t('phone')" name="phone">
        <UInput v-model="state.phone" type="tel" maxlength="40" size="lg" class="w-full" />
      </UFormField>
    </div>
    <UFormField :label="t('notes')" name="notes">
      <UTextarea v-model="state.notes" :rows="2" :maxlength="2000" autoresize size="lg" class="w-full" />
    </UFormField>

    <div class="space-y-3 border-t border-[var(--line)] pt-4">
      <div>
        <h3 class="text-sm font-medium">{{ t('openingTitle') }}</h3>
        <p class="text-sm leading-relaxed text-[var(--muted)]">{{ t('openingHelp') }}</p>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <UFormField :label="t('openingReceivable', { currency: company?.currency_code })" name="openingReceivable">
          <UInput v-model="state.openingReceivable" inputmode="text" placeholder="0" size="lg" class="w-full" />
        </UFormField>
        <UFormField :label="t('openingPayable', { currency: company?.currency_code })" name="openingPayable">
          <UInput v-model="state.openingPayable" inputmode="text" placeholder="0" size="lg" class="w-full" />
        </UFormField>
      </div>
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
    "nameHelp": "A client, shop, workshop or machine owner. One card for everything you do with them.",
    "contactName": "Contact person",
    "phone": "Phone",
    "notes": "Notes",
    "openingTitle": "Old debts at the start of tracking",
    "openingHelp": "What was owed on the day you started keeping the books here. Leave empty if nothing. A negative number is an advance.",
    "openingReceivable": "Owed us, {currency}",
    "openingPayable": "We owed, {currency}",
    "openingNote": "What the old debt is for"
  },
  "th": {
    "name": "ชื่อ",
    "nameHelp": "ลูกค้า ร้านค้า อู่ซ่อม หรือเจ้าของเครื่องจักร ใช้การ์ดเดียวสำหรับทุกรายการกับเขา",
    "contactName": "ผู้ติดต่อ",
    "phone": "โทรศัพท์",
    "notes": "หมายเหตุ",
    "openingTitle": "ยอดค้างเก่า ณ วันเริ่มบันทึกบัญชี",
    "openingHelp": "ยอดที่ค้างกันในวันที่เริ่มบันทึกบัญชีที่นี่ เว้นว่างถ้าไม่มี ตัวเลขติดลบคือเงินล่วงหน้า",
    "openingReceivable": "เขาค้างเรา {currency}",
    "openingPayable": "เราค้างเขา {currency}",
    "openingNote": "ยอดค้างเก่านี้คือค่าอะไร"
  },
  "ru": {
    "name": "Название",
    "nameHelp": "Клиент, магазин, мастерская или владелец техники. Одна карточка на все, что вы с ним делаете.",
    "contactName": "Контактное лицо",
    "phone": "Телефон",
    "notes": "Заметки",
    "openingTitle": "Старые долги на начало учета",
    "openingHelp": "Сколько были должны в день, когда вы начали вести учет здесь. Оставьте пустым, если ничего. Отрицательное число - это аванс.",
    "openingReceivable": "Были должны нам, {currency}",
    "openingPayable": "Были должны мы, {currency}",
    "openingNote": "За что старый долг"
  }
}
</i18n>
