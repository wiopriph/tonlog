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
  contactId: (props.order?.contact_id ?? props.initialContactId) as string | undefined,
  title: props.order?.title ?? '',
  place: props.order?.place ?? '',
  pricingMethod: (props.order?.pricing_method ?? 'hourly') as PricingMethod,
  unitPrice: amountInputText(props.order?.unit_price_minor, minorUnit.value),
  roundingStep: props.order?.rounding_step_minutes ?? DEFAULT_ROUNDING_STEP,
  terms: props.order?.terms_text ?? '',
  startsOn: props.order?.starts_on ?? '',
  endsOn: props.order?.ends_on ?? '',
})

const contacts = ref<Contact[]>([])
const isSaving = ref(false)
const isCreatingContact = ref(false)
const isDeleteOpen = ref(false)
const isDeleting = ref(false)

const contactItems = computed(() => contacts.value
  .filter(contact => !contact.archived_at || contact.id === state.contactId)
  .map(contact => ({ label: contact.name, value: contact.id, description: contact.contact_name ?? undefined })))

const methodItems = computed(() => PRICING_METHODS.map(method => ({ label: t(`pricingMethods.${method}`), value: method as string })))
const roundingItems = computed(() => ROUNDING_STEPS.map(step => ({
  label: step === 0 ? t('noRounding') : t('units.minutes', { count: step }),
  value: step as number,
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
  isCreatingContact.value = true
  const { data, error } = await supabase.from('contacts').insert({ name: trimmed }).select().single()
  isCreatingContact.value = false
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
    pricing_method: state.pricingMethod,
    unit_price_minor: state.unitPrice.trim() ? parseAmountInput(state.unitPrice, minorUnit.value) : null,
    rounding_step_minutes: state.roundingStep,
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
  <UForm :state="state" :validate="validate" class="space-y-4" @submit="save">
    <UFormField :label="t('client')" :help="t('clientHelp')" name="contactId">
      <USelectMenu
        v-model="state.contactId"
        :items="contactItems"
        value-key="value"
        :search-input="{ placeholder: t('clientSearch') }"
        :placeholder="t('chooseClient')"
        :loading="isCreatingContact"
        create-item
        size="lg"
        class="w-full"
        @create="createContact"
      />
    </UFormField>

    <UFormField :label="t('place')" name="place">
      <UInput v-model="state.place" maxlength="120" size="lg" class="w-full" />
    </UFormField>
    <UFormField :label="t('title')" :help="t('titleHelp')" name="title">
      <UInput v-model="state.title" maxlength="160" :placeholder="suggestedTitle" size="lg" class="w-full" />
    </UFormField>

    <UFormField :label="t('method')" name="pricingMethod">
      <USelect v-model="state.pricingMethod" :items="methodItems" value-key="value" size="lg" class="w-full" />
    </UFormField>
    <div class="grid grid-cols-2 gap-3">
      <UFormField
        :label="state.pricingMethod === 'fixed' ? t('contractAmount', { currency: company?.currency_code }) : t('rate', { currency: company?.currency_code })"
        name="unitPrice"
      >
        <UInput v-model="state.unitPrice" inputmode="decimal" size="lg" class="w-full" />
      </UFormField>
      <UFormField v-if="state.pricingMethod === 'hourly'" :label="t('rounding')" name="roundingStep">
        <USelect v-model="state.roundingStep" :items="roundingItems" value-key="value" size="lg" class="w-full" />
      </UFormField>
    </div>
    <p class="text-sm leading-relaxed text-[var(--muted)]">{{ t(`methodHelp.${state.pricingMethod}`) }}</p>

    <UFormField :label="t('terms')" :help="t('termsHelp')" name="terms">
      <UTextarea v-model="state.terms" :rows="3" :maxlength="4000" autoresize size="lg" class="w-full" />
    </UFormField>

    <div class="grid grid-cols-2 gap-3">
      <UFormField :label="t('startsOn')" name="startsOn">
        <UInput v-model="state.startsOn" type="date" size="lg" class="w-full" />
      </UFormField>
      <UFormField :label="t('endsOn')" name="endsOn">
        <UInput v-model="state.endsOn" type="date" :min="state.startsOn || undefined" size="lg" class="w-full" />
      </UFormField>
    </div>

    <div class="flex flex-wrap gap-2 pt-2">
      <UButton type="submit" :loading="isSaving">{{ t('common.save') }}</UButton>
      <UButton v-if="order" color="error" variant="soft" icon="i-lucide-trash-2" class="ml-auto" @click="isDeleteOpen = true">
        {{ t('common.delete') }}
      </UButton>
    </div>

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
    "clientHelp": "Any contact can be a client. Type a new name to add it.",
    "clientSearch": "Find or type a new name",
    "chooseClient": "Choose a client",
    "place": "Place",
    "title": "Order name",
    "titleHelp": "Leave empty to name it by the client and the place.",
    "method": "How the client pays",
    "rate": "Rate, {currency}",
    "contractAmount": "Agreed total, {currency}",
    "rounding": "Round a day up to",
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
    "deleteText": "Its work entries stay and lose the order, its files are deleted. An order with charges or payments cannot be deleted: mark it completed."
  },
  "th": {
    "client": "ลูกค้า",
    "clientHelp": "ผู้ติดต่อคนใดก็เป็นลูกค้าได้ พิมพ์ชื่อใหม่เพื่อเพิ่ม",
    "clientSearch": "ค้นหาหรือพิมพ์ชื่อใหม่",
    "chooseClient": "เลือกลูกค้า",
    "place": "หน้างาน",
    "title": "ชื่อออเดอร์",
    "titleHelp": "เว้นว่างไว้เพื่อตั้งชื่อตามลูกค้าและหน้างาน",
    "method": "ลูกค้าจ่ายแบบไหน",
    "rate": "ราคาต่อหน่วย {currency}",
    "contractAmount": "ยอดที่ตกลงกัน {currency}",
    "rounding": "ปัดเวลาของวันขึ้นเป็น",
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
    "deleteText": "รายการงานยังอยู่แต่จะไม่ผูกกับออเดอร์ ไฟล์ของออเดอร์จะถูกลบ ออเดอร์ที่มีรายการเรียกเก็บหรือรายการเงินลบไม่ได้ ให้เปลี่ยนเป็นเสร็จแล้ว"
  },
  "ru": {
    "client": "Клиент",
    "clientHelp": "Клиентом может быть любой контакт. Введите новое название, чтобы добавить.",
    "clientSearch": "Найдите или введите новое название",
    "chooseClient": "Выберите клиента",
    "place": "Место",
    "title": "Название заказа",
    "titleHelp": "Оставьте пустым, чтобы назвать по клиенту и месту.",
    "method": "Как платит клиент",
    "rate": "Ставка, {currency}",
    "contractAmount": "Согласованная сумма, {currency}",
    "rounding": "Округлять день вверх до",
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
    "deleteText": "Его записи о работе останутся без заказа, его файлы будут удалены. Заказ с начислениями или платежами удалить нельзя: отметьте его завершенным."
  }
}
</i18n>
