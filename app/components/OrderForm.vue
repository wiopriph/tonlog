<script setup lang="ts">
import type { FormError } from '@nuxt/ui'
import type { Contact } from '~/utils/expenses'
import type { Order, PricingMethod } from '~/utils/orders'
import { DEFAULT_ROUNDING_STEP } from '~/utils/orders'

const props = defineProps<{ order?: Order, initialContactId?: string }>()
const emit = defineEmits<{ saved: [order: Order], deleted: [order: Order] }>()

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const { company } = useAccount()
const { minorUnit } = useMoney()
const { list, removeStored } = useAttachments()

const state = reactive({
  contactId: (props.order?.contact_id ?? props.initialContactId) as string | null | undefined,
  title: props.order?.title ?? '',
  place: props.order?.place ?? '',
  pricingMethod: (props.order?.pricing_method ?? 'hourly') as PricingMethod | null | undefined,
  unitPrice: amountInputText(props.order?.unit_price_minor, minorUnit.value),
  // The picker works with text values.
  roundingStep: String(props.order?.rounding_step_minutes ?? DEFAULT_ROUNDING_STEP) as string | null | undefined,
  terms: props.order?.terms_text ?? '',
  startsOn: props.order?.starts_on ?? '',
  endsOn: props.order?.ends_on ?? '',
})

const contacts = ref<Contact[]>([])
const isSaving = ref(false)
const isDeleteOpen = ref(false)
const isDeleting = ref(false)

const contactItems = computed(() => contacts.value
  .filter(contact => !contact.archived_at || contact.id === state.contactId)
  .map(contact => ({ label: contact.name, value: contact.id, description: contact.contact_name ?? undefined })))

const methodItems = computed(() => PRICING_METHODS.map(method => ({ label: t(`pricingMethods.${method}`), value: method })))
const roundingItems = computed(() => ROUNDING_STEPS.map(step => ({
  label: step === 0 ? t('noRounding') : t('units.minutes', { count: step }),
  value: String(step),
})))

// What the database puts in when the title is left empty.
const suggestedTitle = computed(() => {
  const contactName = contacts.value.find(contact => contact.id === state.contactId)?.name
  return [contactName, state.place.trim()].filter(Boolean).join(', ')
})

function validate(): FormError[] {
  const errors: FormError[] = []
  if (!state.contactId) {
    errors.push({ name: 'contactId', message: t('validation.required') })
  }
  if (state.unitPrice.trim() && parseAmountInput(state.unitPrice, minorUnit.value) === null) {
    errors.push({ name: 'unitPrice', message: t('validation.amount') })
  }
  if (state.startsOn && state.endsOn && state.endsOn < state.startsOn) {
    errors.push({ name: 'endsOn', message: t('errors.invalid_order_dates') })
  }
  return errors
}

async function createContact(name: string) {
  const trimmed = name.trim()
  if (!trimmed) {
    return
  }
  // The same name typed again selects its card instead of failing.
  const existing = contacts.value.find(contact => contact.name.toLocaleLowerCase() === trimmed.toLocaleLowerCase())
  if (existing) {
    state.contactId = existing.id
    return
  }
  const { data, error } = await supabase.from('contacts').insert({ name: trimmed }).select().single()
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  contacts.value.push(data)
  state.contactId = data.id
}

async function save() {
  if (!state.contactId) {
    return
  }
  isSaving.value = true
  const values = {
    contact_id: state.contactId,
    title: state.title,
    place: state.place,
    pricing_method: state.pricingMethod ?? 'hourly',
    unit_price_minor: state.unitPrice.trim() ? parseAmountInput(state.unitPrice, minorUnit.value) : null,
    rounding_step_minutes: Number(state.roundingStep ?? DEFAULT_ROUNDING_STEP),
    terms_text: state.terms,
    starts_on: state.startsOn || null,
    ends_on: state.endsOn || null,
  }
  const request = props.order
    ? supabase.from('orders').update(values).eq('id', props.order.id)
    : supabase.from('orders').insert(values)
  const { data, error } = await request.select().single()
  isSaving.value = false
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  state.title = data.title
  toast.add({ title: t('common.saved'), color: 'success' })
  emit('saved', data)
}

async function remove() {
  if (!props.order) {
    return
  }
  isDeleting.value = true
  try {
    const files = await list({ orderId: props.order.id })
    const { error } = await supabase.from('orders').delete().eq('id', props.order.id)
    if (error) {
      throw error
    }
    await removeStored(files)
  }
  catch (error) {
    isDeleting.value = false
    isDeleteOpen.value = false
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  isDeleting.value = false
  isDeleteOpen.value = false
  emit('deleted', props.order)
}

onMounted(async () => {
  const { data, error } = await supabase.from('contacts').select('*').order('name')
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  contacts.value = data
})
</script>

<template>
  <UForm :state="state" :validate="validate" class="space-y-2" @submit="save">
    <div class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
      <AppFieldRow :label="t('client')" name="contactId">
        <AppPicker
          v-model="state.contactId"
          :items="contactItems"
          :title="t('client')"
          :placeholder="t('chooseClient')"
          recent-key="contact"
          can-create
          @create="createContact"
        />
      </AppFieldRow>
      <AppFieldRow :label="t('place')" name="place">
        <UInput v-model="state.place" maxlength="120" variant="none" class="w-full" :ui="PLAIN_INPUT_UI" />
      </AppFieldRow>
      <AppFieldRow :label="t('title')" name="title">
        <UInput v-model="state.title" maxlength="160" variant="none" class="w-full" :ui="PLAIN_INPUT_UI" :placeholder="suggestedTitle || t('titleHelp')" />
      </AppFieldRow>
    </div>

    <div class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
      <AppFieldRow :label="t('method')" name="pricingMethod">
        <AppPicker v-model="state.pricingMethod" :items="methodItems" :title="t('method')" />
      </AppFieldRow>
      <AppFieldRow :label="state.pricingMethod === 'fixed' ? t('contractAmount') : t('rate')" name="unitPrice">
        <div class="flex items-center gap-2">
          <UInput v-model="state.unitPrice" inputmode="decimal" variant="none" class="min-w-0 flex-1" :ui="PLAIN_INPUT_UI" />
          <span class="shrink-0 text-sm text-[var(--muted)]">{{ company?.currency_code }}</span>
        </div>
      </AppFieldRow>
      <AppFieldRow v-if="state.pricingMethod === 'hourly'" :label="t('rounding')" name="roundingStep">
        <AppPicker v-model="state.roundingStep" :items="roundingItems" :title="t('roundingTitle')" />
      </AppFieldRow>
    </div>
    <p class="px-1 text-[13px] leading-snug text-[var(--muted)]">{{ t(`methodHelp.${state.pricingMethod ?? 'hourly'}`) }}</p>

    <div class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
      <AppFieldRow :label="t('terms')" name="terms" is-stacked>
        <UTextarea
          v-model="state.terms"
          :rows="2"
          :maxlength="4000"
          autoresize
          variant="none"
          class="w-full"
          :ui="PLAIN_TEXTAREA_UI"
          :placeholder="t('termsHelp')"
        />
      </AppFieldRow>
      <AppFieldRow :label="t('startsOn')" name="startsOn">
        <AppDateField v-model="state.startsOn" :placeholder="t('notSet')" is-clearable />
      </AppFieldRow>
      <AppFieldRow :label="t('endsOn')" name="endsOn">
        <AppDateField v-model="state.endsOn" :min="state.startsOn || undefined" :placeholder="t('notSet')" is-clearable />
      </AppFieldRow>
    </div>

    <button v-if="order" type="button" class="flex h-12 w-full items-center justify-center gap-2 text-[var(--danger)]" @click="isDeleteOpen = true">
      <UIcon name="i-lucide-trash-2" class="size-[18px]" />
      {{ t('common.delete') }}
    </button>

    <AppActionBar>
      <UButton type="submit" :loading="isSaving">{{ t('common.save') }}</UButton>
    </AppActionBar>

    <UModal v-model:open="isDeleteOpen" :title="t('deleteTitle')" :description="t('deleteText')">
      <template #footer>
        <UButton color="neutral" variant="outline" @click="isDeleteOpen = false">{{ t('common.cancel') }}</UButton>
        <UButton color="error" :loading="isDeleting" @click="remove">{{ t('common.delete') }}</UButton>
      </template>
    </UModal>
  </UForm>
</template>

<i18n lang="json">
{
  "en": {
    "client": "Client",
    "chooseClient": "Choose a client",
    "place": "Place",
    "title": "Name",
    "titleHelp": "by client and place",
    "method": "Pricing",
    "rate": "Rate",
    "contractAmount": "Total",
    "rounding": "Rounding",
    "noRounding": "No rounding",
    "methodHelp": {
      "hourly": "The working minutes of a day are added up and rounded up once, then multiplied by the rate.",
      "daily": "Every date with work counts as one day.",
      "weekly": "A week is six working days: each date with work is one sixth of the weekly rate.",
      "per_trip": "The trips entered for the machine are multiplied by the rate.",
      "fixed": "The total is agreed in advance. You charge it by hand, in one piece or in parts."
    },
    "terms": "What was agreed",
    "termsHelp": "Delivery, dumping, the minimum call-out, what happens if a machine breaks down.",
    "startsOn": "Start",
    "endsOn": "End",
    "deleteTitle": "Delete this order?",
    "deleteText": "Its work entries stay and lose the order, its files are deleted. An order with charges or payments cannot be deleted: mark it completed.",
    "roundingTitle": "Round a day up to",
    "notSet": "not set"
  },
  "th": {
    "client": "ลูกค้า",
    "chooseClient": "เลือกลูกค้า",
    "place": "หน้างาน",
    "title": "ชื่อ",
    "titleHelp": "ตามลูกค้าและหน้างาน",
    "method": "คิดราคา",
    "rate": "ราคา",
    "contractAmount": "ยอดรวม",
    "rounding": "ปัดเวลา",
    "noRounding": "ไม่ปัด",
    "methodHelp": {
      "hourly": "รวมนาทีทำงานของทั้งวัน ปัดขึ้นครั้งเดียว แล้วคูณราคาต่อชั่วโมง",
      "daily": "ทุกวันที่มีงานนับเป็นหนึ่งวัน",
      "weekly": "หนึ่งสัปดาห์คือหกวันทำงาน แต่ละวันที่มีงานคือหนึ่งในหกของราคาต่อสัปดาห์",
      "per_trip": "จำนวนเที่ยวที่บันทึกของเครื่องจักรคูณราคาต่อเที่ยว",
      "fixed": "ตกลงยอดรวมไว้ล่วงหน้า คุณเรียกเก็บเอง ครั้งเดียวหรือแบ่งเป็นงวด"
    },
    "terms": "ตกลงอะไรกันไว้",
    "termsHelp": "ค่าขนส่ง ค่าทิ้งดิน ขั้นต่ำต่อครั้ง และถ้าเครื่องจักรเสียจะทำอย่างไร",
    "startsOn": "เริ่ม",
    "endsOn": "สิ้นสุด",
    "deleteTitle": "ลบออเดอร์นี้?",
    "deleteText": "รายการงานยังอยู่แต่จะไม่ผูกกับออเดอร์ ไฟล์ของออเดอร์จะถูกลบ ออเดอร์ที่มีรายการเรียกเก็บหรือรายการเงินลบไม่ได้ ให้เปลี่ยนเป็นเสร็จแล้ว",
    "roundingTitle": "ปัดเวลาของวันขึ้นเป็น",
    "notSet": "ไม่ระบุ"
  },
  "ru": {
    "client": "Клиент",
    "chooseClient": "Выберите клиента",
    "place": "Место",
    "title": "Название",
    "titleHelp": "по клиенту и месту",
    "method": "Как платит",
    "rate": "Ставка",
    "contractAmount": "Сумма",
    "rounding": "Округление",
    "noRounding": "Без округления",
    "methodHelp": {
      "hourly": "Рабочие минуты за день складываются и один раз округляются вверх, потом умножаются на ставку.",
      "daily": "Каждая дата с работой считается как один день.",
      "weekly": "Неделя - это шесть рабочих дней: каждая дата с работой равна одной шестой недельной ставки.",
      "per_trip": "Рейсы, записанные для машины, умножаются на ставку.",
      "fixed": "Сумма согласована заранее. Вы начисляете ее вручную, целиком или частями."
    },
    "terms": "О чем договорились",
    "termsHelp": "Доставка, свалка, минимальный выезд, что делать, если машина сломается.",
    "startsOn": "Начало",
    "endsOn": "Окончание",
    "deleteTitle": "Удалить этот заказ?",
    "deleteText": "Его записи о работе останутся без заказа, его файлы будут удалены. Заказ с начислениями или платежами удалить нельзя: отметьте его завершенным.",
    "roundingTitle": "Округлять день вверх до",
    "notSet": "не указано"
  }
}
</i18n>
