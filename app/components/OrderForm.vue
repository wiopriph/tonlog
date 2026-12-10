<script setup lang="ts">
import type { FormError } from '@nuxt/ui'
import type { Equipment } from '~/utils/equipment'
import type { Contact } from '~/utils/expenses'
import type { Order, OrderRate, PricingMethod } from '~/utils/orders'
import { DEFAULT_ROUNDING_STEP } from '~/utils/orders'

interface RateRow {
  equipmentId: string | null | undefined
  method: PricingMethod | null | undefined
  unitPrice: string
}

const props = defineProps<{ order?: Order, rates?: OrderRate[], initialContactId?: string }>()
const emit = defineEmits<{ saved: [order: Order, rates: OrderRate[]], deleted: [order: Order] }>()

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
  rates: (props.rates ?? []).map((rate): RateRow => ({
    equipmentId: rate.equipment_id,
    method: rate.pricing_method as PricingMethod,
    unitPrice: amountInputText(rate.unit_price_minor, minorUnit.value),
  })),
})

const contacts = ref<Contact[]>([])
const machines = ref<Equipment[]>([])
// A new order saved without its rates is changed, not created again, on the next try.
const savedOrderId = ref(props.order?.id)
const isSaving = ref(false)
const isDeleteOpen = ref(false)
const isDeleting = ref(false)

const contactItems = computed(() => contacts.value
  .filter(contact => !contact.archived_at || contact.id === state.contactId)
  .map(contact => ({ label: contact.name, value: contact.id, description: contact.contact_name ?? undefined })))

const methodItems = computed(() => PRICING_METHODS.map(method => ({ label: t(`pricingMethods.${method}`), value: method })))
const machineMethodItems = computed(() => MACHINE_PRICING_METHODS.map(method => ({ label: t(`pricingMethods.${method}`), value: method })))

const isFixed = computed(() => state.pricingMethod === FIXED_METHOD)
const hasHourly = computed(() => state.pricingMethod === 'hourly'
  || (!isFixed.value && state.rates.some(rate => rate.method === 'hourly')))

// A machine is listed once: the machines of the other rows are not offered.
function machineItemsFor(row: RateRow) {
  const takenIds = new Set(state.rates.filter(rate => rate !== row).map(rate => rate.equipmentId))
  return machines.value
    .filter(machine => (!machine.archived_at || machine.id === row.equipmentId) && !takenIds.has(machine.id))
    .map(machine => ({
      label: machine.name,
      value: machine.id,
      description: machine.aliases.join(', '),
      searchText: equipmentSearchText(machine),
    }))
}

function addRate() {
  state.rates.push({
    equipmentId: null,
    method: isFixed.value ? 'hourly' : state.pricingMethod ?? 'hourly',
    unitPrice: '',
  })
}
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
  if (!isFixed.value) {
    state.rates.forEach((rate, index) => {
      if (!rate.equipmentId) {
        errors.push({ name: `rates.${index}.equipmentId`, message: t('validation.required') })
      }
      if (rate.unitPrice.trim() && parseAmountInput(rate.unitPrice, minorUnit.value) === null) {
        errors.push({ name: `rates.${index}.unitPrice`, message: t('validation.amount') })
      }
    })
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
  const request = savedOrderId.value
    ? supabase.from('orders').update(values).eq('id', savedOrderId.value)
    : supabase.from('orders').insert(values)
  const { data, error } = await request.select().single()
  if (error) {
    isSaving.value = false
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  savedOrderId.value = data.id
  state.title = data.title
  // A fixed price is charged as one amount, so its rates by machine are dropped.
  const rates = isFixed.value
    ? []
    : state.rates.map(rate => ({
        equipment_id: rate.equipmentId,
        pricing_method: rate.method ?? 'hourly',
        unit_price_minor: rate.unitPrice.trim() ? parseAmountInput(rate.unitPrice, minorUnit.value) : null,
      }))
  const ratesResult = await supabase.rpc('set_order_rates', { p_order_id: data.id, p_rates: rates })
  isSaving.value = false
  if (ratesResult.error) {
    toast.add({ title: t(errorKey(ratesResult.error)), color: 'error' })
    return
  }
  toast.add({ title: t('common.saved'), color: 'success' })
  emit('saved', data, ratesResult.data)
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
  const [contactsResult, machinesResult] = await Promise.all([
    supabase.from('contacts').select('*').order('name'),
    supabase.from('equipment').select('*').order('name'),
  ])
  if (contactsResult.error || machinesResult.error) {
    toast.add({ title: t(errorKey(contactsResult.error ?? machinesResult.error)), color: 'error' })
    return
  }
  contacts.value = contactsResult.data
  machines.value = machinesResult.data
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
      <AppFieldRow v-if="hasHourly" :label="t('rounding')" name="roundingStep">
        <AppPicker v-model="state.roundingStep" :items="roundingItems" :title="t('roundingTitle')" />
      </AppFieldRow>
    </div>
    <p class="px-1 text-[13px] leading-snug text-[var(--muted)]">{{ t(`methodHelp.${state.pricingMethod ?? 'hourly'}`) }}</p>

    <template v-if="!isFixed">
      <h2 class="px-1 pt-2 text-xs text-[var(--muted)]">{{ t('ratesTitle') }}</h2>
      <div v-for="(rate, index) in state.rates" :key="index" class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
        <AppFieldRow :label="t('machine')" :name="`rates.${index}.equipmentId`">
          <div class="flex items-center gap-1">
            <div class="min-w-0 flex-1">
              <AppPicker
                v-model="rate.equipmentId"
                :items="machineItemsFor(rate)"
                :title="t('machine')"
                :placeholder="t('chooseMachine')"
                recent-key="machine"
              />
            </div>
            <button
              type="button"
              class="-mr-2 flex size-10 shrink-0 items-center justify-center text-[var(--muted)]"
              :aria-label="t('removeRate')"
              @click="state.rates.splice(index, 1)"
            >
              <UIcon name="i-lucide-x" class="size-5" />
            </button>
          </div>
        </AppFieldRow>
        <AppFieldRow :label="t('method')" :name="`rates.${index}.method`">
          <AppPicker v-model="rate.method" :items="machineMethodItems" :title="t('method')" />
        </AppFieldRow>
        <AppFieldRow :label="t('rate')" :name="`rates.${index}.unitPrice`">
          <div class="flex items-center gap-2">
            <UInput v-model="rate.unitPrice" inputmode="decimal" variant="none" class="min-w-0 flex-1" :ui="PLAIN_INPUT_UI" />
            <span class="shrink-0 text-sm text-[var(--muted)]">{{ company?.currency_code }}</span>
          </div>
        </AppFieldRow>
      </div>
      <button type="button" class="flex h-9 items-center gap-1 rounded-lg border border-[var(--line)] bg-white px-3 text-sm" @click="addRate">
        <UIcon name="i-lucide-plus" class="size-4" />
        {{ t('addRate') }}
      </button>
      <p class="px-1 text-[13px] leading-snug text-[var(--muted)]">{{ t('ratesHelp') }}</p>
    </template>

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
    "notSet": "not set",
    "ratesTitle": "Rates by machine",
    "ratesHelp": "For when machines of one order are paid differently: an excavator by the hour, a truck by the trip. A machine that is not listed is charged by the pricing of the order.",
    "addRate": "Add a machine",
    "removeRate": "Remove the rate",
    "machine": "Machine",
    "chooseMachine": "Choose a machine"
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
    "notSet": "ไม่ระบุ",
    "ratesTitle": "ราคาแยกตามเครื่องจักร",
    "ratesHelp": "ใช้เมื่อเครื่องจักรในออเดอร์เดียวกันคิดราคาไม่เหมือนกัน เช่น รถขุดคิดรายชั่วโมง รถบรรทุกคิดรายเที่ยว เครื่องจักรที่ไม่อยู่ในรายการจะคิดตามราคาของออเดอร์",
    "addRate": "เพิ่มเครื่องจักร",
    "removeRate": "ลบราคานี้",
    "machine": "เครื่องจักร",
    "chooseMachine": "เลือกเครื่องจักร"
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
    "notSet": "не указано",
    "ratesTitle": "Ставки по машинам",
    "ratesHelp": "Для случаев, когда машины одного заказа оплачиваются по-разному: экскаватор по часам, грузовик по рейсам. Машина, которой нет в списке, считается по способу и ставке заказа.",
    "addRate": "Добавить машину",
    "removeRate": "Убрать ставку",
    "machine": "Машина",
    "chooseMachine": "Выберите машину"
  }
}
</i18n>
