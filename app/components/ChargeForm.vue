<script setup lang="ts">
import type { FormError } from '@nuxt/ui'
import type { Equipment, WorkEntry } from '~/utils/equipment'
import type { Charge, Order, PricingMethod } from '~/utils/orders'

// initialAmountMinor is for a fixed price: what is left of the agreed total.
const props = defineProps<{
  order: Order
  charge?: Charge
  machines: Equipment[]
  initialEquipmentId?: string
  initialFrom?: string
  initialTo?: string
  initialAmountMinor?: number
}>()
const emit = defineEmits<{ saved: [charge: Charge], deleted: [charge: Charge] }>()

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const { company } = useAccount()
const { formatWorkDate } = useLocaleDate()
const { minorUnit, formatMoney } = useMoney()
const { formatAmount } = useWorkFormat()
const { formatQuantity } = useOrderFormat()

const today = computed(() => todayInTimeZone(company.value?.time_zone ?? 'UTC'))
const startDate = computed(() => company.value?.tracking_start_on ?? null)

function cappedAtToday(date: string): string {
  return date > today.value ? today.value : date
}

const initialTo = props.charge?.period_to ?? props.initialTo ?? today.value
const state = reactive({
  equipmentId: (props.charge ? props.charge.equipment_id : props.initialEquipmentId) as string | undefined | null,
  periodFrom: props.charge?.period_from ?? props.initialFrom ?? weekStart(today.value),
  periodTo: initialTo,
  method: (props.charge?.pricing_method ?? props.order.pricing_method) as PricingMethod,
  unitPrice: amountInputText(props.charge ? props.charge.unit_price_minor : props.order.unit_price_minor, minorUnit.value),
  quantity: props.charge ? String(props.charge.quantity) : '',
  amount: amountInputText(props.charge?.amount_minor ?? props.initialAmountMinor, minorUnit.value),
  reason: props.charge?.reason ?? '',
  chargeDate: props.charge?.charge_date ?? cappedAtToday(initialTo),
  description: props.charge?.description ?? '',
  needsReview: props.charge?.needs_review ?? false,
})

const entries = shallowRef<WorkEntry[]>([])
const selectedIds = ref<string[]>([])
const reviewCount = ref(0)
const hasLoadedEntries = ref(false)
// A saved charge keeps its numbers until the first list of work shows whether they were typed by hand.
const isQuantityManual = ref(Boolean(props.charge))
const isAmountManual = ref(Boolean(props.charge) || props.order.pricing_method === FIXED_METHOD)
const isChargeDateManual = ref(Boolean(props.charge))
// The id is chosen here, so a save that is sent twice creates one charge.
const draftId = crypto.randomUUID()
const isSaving = ref(false)
const isDeleteOpen = ref(false)
const isDeleting = ref(false)

const isFixed = computed(() => state.method === FIXED_METHOD)
const unitPriceMinor = computed(() => parseAmountInput(state.unitPrice, minorUnit.value))
const quantity = computed(() => parseQuantityInput(state.quantity))
const amountMinor = computed(() => parseAmountInput(state.amount, minorUnit.value))
const isPeriodValid = computed(() => isIsoDate(state.periodFrom) && isIsoDate(state.periodTo) && state.periodFrom <= state.periodTo)

const methodItems = computed(() => PRICING_METHODS.map(method => ({ label: t(`pricingMethods.${method}`), value: method as string })))

// Archived machines are not offered, except the one this charge already belongs to.
const machineItems = computed(() => props.machines
  .filter(machine => !machine.archived_at || machine.id === state.equipmentId)
  .map(machine => ({
    label: machine.name,
    value: machine.id,
    description: machine.aliases.join(', '),
    searchText: equipmentSearchText(machine),
  })))

const candidates = computed(() => entries.value.filter(entry => fitsMethod(entry, state.method)))
const selectedEntries = computed(() => candidates.value.filter(entry => selectedIds.value.includes(entry.id)))
const calculation = computed(() => calculateCharge(state.method, selectedEntries.value, unitPriceMinor.value ?? 0, props.order.rounding_step_minutes))

// A quantity typed by hand is still multiplied by the rate until the amount is typed too.
const proposedAmountMinor = computed(() => {
  if (isQuantityManual.value && quantity.value !== null) {
    return Math.round(quantity.value * (unitPriceMinor.value ?? 0))
  }
  return calculation.value.amountMinor
})

const isByHand = computed(() => {
  if (isFixed.value || (quantity.value === null && amountMinor.value === null)) {
    return false
  }
  return quantity.value !== calculation.value.quantity || amountMinor.value !== calculation.value.amountMinor
})

function applyCalculation() {
  if (isFixed.value) {
    return
  }
  if (!isQuantityManual.value) {
    state.quantity = calculation.value.quantity > 0 ? String(calculation.value.quantity) : ''
  }
  if (!isAmountManual.value) {
    state.amount = amountInputText(proposedAmountMinor.value, minorUnit.value)
  }
}

watch([calculation, proposedAmountMinor, isQuantityManual, isAmountManual], applyCalculation)

watch(() => state.method, (method) => {
  isQuantityManual.value = false
  isAmountManual.value = method === FIXED_METHOD
})

watch(() => state.periodTo, (periodTo) => {
  if (!isChargeDateManual.value && isIsoDate(periodTo)) {
    state.chargeDate = cappedAtToday(periodTo)
  }
})

function backToCalculation() {
  isQuantityManual.value = false
  isAmountManual.value = false
  state.reason = ''
}

function toggleEntry(entryId: string, isTicked: boolean) {
  selectedIds.value = isTicked ? [...selectedIds.value, entryId] : selectedIds.value.filter(id => id !== entryId)
}

function entryDetails(entry: WorkEntry): string {
  return [formatAmount(entry), entry.place, entry.order_id ? null : t('orders.noOrder')].filter(Boolean).join(' · ')
}

// Work of the machine in the period that can go into this charge: clarified, not charged elsewhere, of this order or of none.
async function loadEntries() {
  const wasLoaded = hasLoadedEntries.value
  if (!state.equipmentId || !isPeriodValid.value) {
    entries.value = []
    selectedIds.value = []
    reviewCount.value = 0
    return
  }
  const { data, error } = await supabase
    .from('work_entries')
    .select('*')
    .eq('equipment_id', state.equipmentId)
    .gte('work_date', state.periodFrom)
    .lte('work_date', state.periodTo)
    .order('work_date')
    .order('created_at')
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  const ownChargeId = props.charge?.id
  const available = data.filter(entry => (!entry.charge_id || entry.charge_id === ownChargeId)
    && (!entry.order_id || entry.order_id === props.order.id))
  const knownIds = new Set(entries.value.map(entry => entry.id))
  const previousIds = selectedIds.value
  reviewCount.value = available.filter(entry => entry.needs_review).length
  entries.value = available.filter(entry => !entry.needs_review)
  selectedIds.value = entries.value
    .filter((entry) => {
      if (knownIds.has(entry.id)) {
        return previousIds.includes(entry.id)
      }
      // A saved charge opens with its own work; new work of the order is ticked, work without an order is only offered.
      return ownChargeId && !wasLoaded ? entry.charge_id === ownChargeId : entry.order_id === props.order.id
    })
    .map(entry => entry.id)
  hasLoadedEntries.value = true
  if (ownChargeId && !wasLoaded) {
    isQuantityManual.value = !isFixed.value && quantity.value !== calculation.value.quantity
    isAmountManual.value = isFixed.value || amountMinor.value !== proposedAmountMinor.value
  }
}

watch(() => [state.equipmentId, state.periodFrom, state.periodTo], loadEntries)

function validate(): FormError[] {
  const errors: FormError[] = []
  if (!isFixed.value && !state.equipmentId) {
    errors.push({ name: 'equipmentId', message: t('errors.charge_equipment_required') })
  }
  if (!isPeriodValid.value) {
    errors.push({ name: 'periodTo', message: t('errors.invalid_charge_period') })
  }
  if (!isIsoDate(state.chargeDate)) {
    errors.push({ name: 'chargeDate', message: t('validation.date') })
  }
  else if (state.chargeDate > today.value) {
    errors.push({ name: 'chargeDate', message: t('validation.dateInFuture') })
  }
  if (!isFixed.value && unitPriceMinor.value === null) {
    errors.push({ name: 'unitPrice', message: t('errors.charge_rate_required') })
  }
  if (!isFixed.value && quantity.value === null) {
    errors.push({ name: 'quantity', message: t('errors.charge_quantity_required') })
  }
  if (amountMinor.value === null) {
    errors.push({ name: 'amount', message: t('validation.amount') })
  }
  if (isByHand.value && !state.reason.trim()) {
    errors.push({ name: 'reason', message: t('errors.charge_reason_required') })
  }
  return errors
}

async function save() {
  if (amountMinor.value === null) {
    return
  }
  isSaving.value = true
  const item = {
    id: props.charge?.id ?? draftId,
    order_id: props.order.id,
    equipment_id: state.equipmentId || null,
    period_from: state.periodFrom,
    period_to: state.periodTo,
    charge_date: state.chargeDate,
    pricing_method: state.method,
    quantity: isFixed.value ? 1 : quantity.value,
    unit_price_minor: isFixed.value ? null : unitPriceMinor.value,
    amount_minor: amountMinor.value,
    reason: isByHand.value ? state.reason : '',
    description: state.description,
    needs_review: state.needsReview,
    work_entry_ids: state.equipmentId ? selectedEntries.value.map(entry => entry.id) : [],
  }
  const { data, error } = await supabase.rpc('save_charges', { p_items: [item] })
  isSaving.value = false
  const saved = data?.[0]
  if (error || !saved) {
    toast.add({ title: t(error ? errorKey(error) : 'errors.unknown'), color: 'error' })
    return
  }
  toast.add({ title: t('common.saved'), color: 'success' })
  emit('saved', saved)
}

async function remove() {
  if (!props.charge) {
    return
  }
  isDeleting.value = true
  const { error } = await supabase.from('charges').delete().eq('id', props.charge.id)
  isDeleting.value = false
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  isDeleteOpen.value = false
  emit('deleted', props.charge)
}

onMounted(loadEntries)
</script>

<template>
  <UForm :state="state" :validate="validate" class="space-y-4" @submit="save">
    <UFormField :label="t('machine')" :help="isFixed ? t('machineOptional') : undefined" name="equipmentId">
      <USelectMenu
        v-model="state.equipmentId"
        :items="machineItems"
        value-key="value"
        :filter-fields="['label', 'searchText']"
        :search-input="{ placeholder: t('common.search') }"
        :placeholder="t('chooseMachine')"
        :clear="isFixed"
        size="lg"
        class="w-full"
      />
    </UFormField>

    <div class="grid grid-cols-2 gap-3">
      <UFormField :label="t('periodFrom')" name="periodFrom">
        <UInput v-model="state.periodFrom" type="date" :max="state.periodTo || undefined" size="lg" class="w-full" />
      </UFormField>
      <UFormField :label="t('periodTo')" name="periodTo">
        <UInput v-model="state.periodTo" type="date" :min="state.periodFrom || undefined" size="lg" class="w-full" />
      </UFormField>
    </div>

    <UFormField :label="t('method')" name="method">
      <USelect v-model="state.method" :items="methodItems" value-key="value" size="lg" class="w-full" />
    </UFormField>

    <div v-if="state.equipmentId && isPeriodValid && hasLoadedEntries" class="space-y-2">
      <p class="text-sm font-medium">{{ t('workTitle') }}</p>
      <ul v-if="candidates.length > 0" class="divide-y divide-[var(--line)] rounded-lg border border-[var(--line)]">
        <li v-for="entry in candidates" :key="entry.id" class="px-3 py-2.5">
          <UCheckbox
            :model-value="selectedIds.includes(entry.id)"
            :label="formatWorkDate(entry.work_date, { weekday: 'short', day: 'numeric', month: 'short' })"
            :description="entryDetails(entry)"
            @update:model-value="toggleEntry(entry.id, $event === true)"
          />
        </li>
      </ul>
      <p v-else class="text-sm text-[var(--muted)]">{{ t('noWork') }}</p>
      <p v-if="reviewCount > 0" class="text-sm text-[var(--muted)]">{{ t('reviewSkipped', { count: reviewCount }) }}</p>
    </div>

    <template v-if="!isFixed">
      <div class="grid grid-cols-2 gap-3">
        <UFormField :label="t('quantity')" name="quantity">
          <UInput v-model="state.quantity" inputmode="decimal" size="lg" class="w-full" @update:model-value="isQuantityManual = true" />
        </UFormField>
        <UFormField :label="t(`rateLabels.${state.method}`, { currency: company?.currency_code })" name="unitPrice">
          <UInput v-model="state.unitPrice" inputmode="decimal" size="lg" class="w-full" />
        </UFormField>
      </div>
      <p v-if="selectedEntries.length > 0 && unitPriceMinor" class="text-sm text-[var(--muted)]">
        {{ t('calculated', { quantity: formatQuantity(state.method, calculation.quantity), amount: formatMoney(calculation.amountMinor) }) }}
      </p>
    </template>

    <UFormField :label="t('amount', { currency: company?.currency_code })" name="amount">
      <UInput v-model="state.amount" inputmode="decimal" size="lg" class="w-full" @update:model-value="isAmountManual = true" />
    </UFormField>

    <div v-if="isByHand" class="space-y-2">
      <UFormField :label="t('reason')" :help="t('reasonHelp')" name="reason">
        <UInput v-model="state.reason" maxlength="500" size="lg" class="w-full" />
      </UFormField>
      <UButton
        v-if="calculation.amountMinor > 0"
        size="sm"
        color="neutral"
        variant="outline"
        icon="i-lucide-rotate-ccw"
        @click="backToCalculation"
      >
        {{ t('backToCalculation') }}
      </UButton>
    </div>

    <UFormField :label="t('chargeDate')" :help="t('chargeDateHelp')" name="chargeDate">
      <UInput v-model="state.chargeDate" type="date" :max="today" size="lg" class="w-full" @update:model-value="isChargeDateManual = true" />
    </UFormField>
    <UAlert
      v-if="startDate && isIsoDate(state.chargeDate) && state.chargeDate < startDate"
      color="warning"
      variant="subtle"
      icon="i-lucide-triangle-alert"
      :title="t('beforeStart', { date: formatWorkDate(startDate) })"
    />

    <UFormField :label="t('description')" name="description">
      <UInput v-model="state.description" maxlength="500" size="lg" class="w-full" />
    </UFormField>

    <div class="space-y-1">
      <UButton
        icon="i-lucide-pencil"
        :color="state.needsReview ? 'warning' : 'neutral'"
        :variant="state.needsReview ? 'soft' : 'outline'"
        :aria-pressed="state.needsReview"
        @click="state.needsReview = !state.needsReview"
      >
        {{ t('common.needsReview') }}
      </UButton>
      <p class="text-sm text-[var(--muted)]">{{ state.needsReview ? t('needsReviewOn') : t('needsReviewOff') }}</p>
    </div>

    <div class="flex flex-wrap gap-2 pt-2">
      <UButton type="submit" :loading="isSaving">{{ t('common.save') }}</UButton>
      <UButton v-if="charge" color="error" variant="soft" icon="i-lucide-trash-2" class="ml-auto" @click="isDeleteOpen = true">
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
    "machine": "Machine",
    "machineOptional": "Optional for a fixed price.",
    "chooseMachine": "Choose a machine",
    "periodFrom": "Work from",
    "periodTo": "Work to",
    "method": "How it is charged",
    "workTitle": "Work in this charge",
    "noWork": "This machine has no uncharged work in the period.",
    "reviewSkipped": "Entries marked \"To clarify\" are not offered: {count}. Clarify them first.",
    "quantity": "Quantity",
    "rateLabels": {
      "hourly": "Per hour, {currency}",
      "daily": "Per day, {currency}",
      "weekly": "Per week, {currency}",
      "per_trip": "Per trip, {currency}",
      "fixed": "Rate, {currency}"
    },
    "calculated": "By the work entries: {quantity}, {amount}",
    "amount": "Amount to pay, {currency}",
    "reason": "Why it differs from the calculation",
    "reasonHelp": "For example: agreed a discount, minimum call-out, downtime at the client's fault.",
    "backToCalculation": "Back to the calculation",
    "chargeDate": "Date of the charge",
    "chargeDateHelp": "From this date the client owes the amount.",
    "beforeStart": "Earlier than the start of tracking ({date}): this charge will not be counted in debts.",
    "description": "Note",
    "needsReviewOn": "Saved, but not counted in debts until you clarify it.",
    "needsReviewOff": "Use it when the amount or the terms are still being agreed.",
    "deleteTitle": "Delete this charge?",
    "deleteText": "Its work entries become not charged again and the client's debt is recalculated."
  },
  "th": {
    "machine": "เครื่องจักร",
    "machineOptional": "ไม่บังคับสำหรับราคาเหมา",
    "chooseMachine": "เลือกเครื่องจักร",
    "periodFrom": "งานตั้งแต่",
    "periodTo": "งานถึง",
    "method": "คิดเงินแบบไหน",
    "workTitle": "งานในรายการเรียกเก็บนี้",
    "noWork": "เครื่องจักรนี้ไม่มีงานที่ยังไม่เรียกเก็บในช่วงนี้",
    "reviewSkipped": "รายการที่ \"ต้องตรวจสอบ\" จะไม่แสดงให้เลือก: {count} ตรวจสอบให้เรียบร้อยก่อน",
    "quantity": "จำนวน",
    "rateLabels": {
      "hourly": "ต่อชั่วโมง {currency}",
      "daily": "ต่อวัน {currency}",
      "weekly": "ต่อสัปดาห์ {currency}",
      "per_trip": "ต่อเที่ยว {currency}",
      "fixed": "ราคา {currency}"
    },
    "calculated": "ตามรายการงาน: {quantity} {amount}",
    "amount": "ยอดที่ต้องจ่าย {currency}",
    "reason": "ทำไมไม่ตรงกับที่คำนวณ",
    "reasonHelp": "เช่น ตกลงส่วนลด ขั้นต่ำต่อครั้ง หรือเครื่องจอดรอเพราะลูกค้า",
    "backToCalculation": "กลับไปใช้ยอดที่คำนวณ",
    "chargeDate": "วันที่เรียกเก็บ",
    "chargeDateHelp": "ลูกค้าค้างยอดนี้ตั้งแต่วันที่นี้",
    "beforeStart": "ก่อนวันเริ่มบันทึก ({date}): รายการนี้จะไม่นับรวมในยอดค้าง",
    "description": "หมายเหตุ",
    "needsReviewOn": "บันทึกแล้ว แต่ยังไม่นับรวมในยอดค้างจนกว่าจะตรวจสอบ",
    "needsReviewOff": "ใช้เมื่อยอดเงินหรือเงื่อนไขยังตกลงกันไม่เสร็จ",
    "deleteTitle": "ลบรายการเรียกเก็บนี้?",
    "deleteText": "รายการงานจะกลับเป็นยังไม่เรียกเก็บ และยอดค้างของลูกค้าจะคำนวณใหม่"
  },
  "ru": {
    "machine": "Машина",
    "machineOptional": "Для фиксированной цены необязательно.",
    "chooseMachine": "Выберите машину",
    "periodFrom": "Работа с",
    "periodTo": "Работа по",
    "method": "Как начисляется",
    "workTitle": "Работа в этом начислении",
    "noWork": "У этой машины нет неначисленной работы за период.",
    "reviewSkipped": "Записи с отметкой \"Уточнить\" не предлагаются: {count}. Сначала уточните их.",
    "quantity": "Количество",
    "rateLabels": {
      "hourly": "За час, {currency}",
      "daily": "За день, {currency}",
      "weekly": "За неделю, {currency}",
      "per_trip": "За рейс, {currency}",
      "fixed": "Ставка, {currency}"
    },
    "calculated": "По записям о работе: {quantity}, {amount}",
    "amount": "Сумма к оплате, {currency}",
    "reason": "Почему отличается от расчета",
    "reasonHelp": "Например: договорились о скидке, минимальный выезд, простой по вине клиента.",
    "backToCalculation": "Вернуть расчет",
    "chargeDate": "Дата начисления",
    "chargeDateHelp": "С этой даты клиент должен эту сумму.",
    "beforeStart": "Раньше начала учета ({date}): это начисление не попадет в долги.",
    "description": "Заметка",
    "needsReviewOn": "Сохранено, но не считается в долгах, пока вы не уточните.",
    "needsReviewOff": "Включите, если сумма или условия еще согласуются.",
    "deleteTitle": "Удалить это начисление?",
    "deleteText": "Его записи о работе снова станут неначисленными, а долг клиента пересчитается."
  }
}
</i18n>
