<script setup lang="ts">
import type { FormError } from '@nuxt/ui'
import type { Equipment, WorkEntry } from '~/utils/equipment'
import type { Order } from '~/utils/orders'
import type { WorkInterval } from '~/utils/workTime'

type EntryMode = 'intervals' | 'total' | 'trips'

const props = defineProps<{ entry?: WorkEntry, initialDate?: string, initialEquipmentId?: string, initialOrderId?: string }>()
const emit = defineEmits<{ saved: [entry: WorkEntry], deleted: [entry: WorkEntry] }>()

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const { company } = useAccount()
const { formatWorkDate } = useLocaleDate()
const { formatDuration } = useWorkFormat()

const today = computed(() => todayInTimeZone(company.value?.time_zone ?? 'UTC'))

function initialMode(): EntryMode {
  if (props.entry?.kind === 'trips') {
    return 'trips'
  }
  return props.entry?.manual_minutes ? 'total' : 'intervals'
}

function initialIntervals() {
  const saved = readIntervals(props.entry?.intervals ?? [])
  return saved.length > 0 ? saved.map(interval => ({ start: interval.start, end: interval.end ?? '' })) : [{ start: '', end: '' }]
}

const manualMinutes = props.entry?.manual_minutes ?? 0
const state = reactive({
  workDate: props.entry?.work_date ?? props.initialDate ?? today.value,
  equipmentId: props.entry?.equipment_id ?? props.initialEquipmentId,
  orderId: (props.entry?.order_id ?? props.initialOrderId) as string | undefined | null,
  mode: initialMode(),
  intervals: initialIntervals(),
  hours: manualMinutes ? String(Math.floor(manualMinutes / 60)) : '',
  minutes: manualMinutes % 60 ? String(manualMinutes % 60) : '',
  tripCount: props.entry?.trip_count ? String(props.entry.trip_count) : '',
  place: props.entry?.place ?? '',
  description: props.entry?.description ?? '',
  sourceText: props.entry?.source_text ?? '',
  needsReview: props.entry?.needs_review ?? false,
})

const form = useTemplateRef('form')
const machines = ref<Equipment[]>([])
const hasLoadedMachines = ref(false)
const orders = ref<Order[]>([])
const otherIntervals = ref<WorkInterval[]>([])
const isSaving = ref(false)
const shouldAddAnother = ref(false)
const isDeleteOpen = ref(false)
const isDeleting = ref(false)

const modeItems = computed(() => [
  { label: t('modeIntervals'), value: 'intervals' },
  { label: t('modeTotal'), value: 'total' },
  { label: t('modeTrips'), value: 'trips' },
])

// Archived machines are not offered, except the one this entry already belongs to.
const machineItems = computed(() => machines.value
  .filter(machine => !machine.archived_at || machine.id === props.entry?.equipment_id)
  .map(machine => ({
    label: machine.name,
    value: machine.id,
    description: machine.aliases.join(', '),
    searchText: equipmentSearchText(machine),
  })))

// Completed orders are not offered, except the one this entry already belongs to.
const orderItems = computed(() => orders.value
  .filter(order => order.status === 'active' || order.id === state.orderId)
  .map(order => ({ label: order.title, value: order.id, description: order.place ?? undefined })))

// The order knows where the machine works.
watch(() => [state.orderId, orders.value] as const, () => {
  const order = orders.value.find(item => item.id === state.orderId)
  if (order?.place && !state.place.trim()) {
    state.place = order.place
  }
})

function collectIntervals(): { intervals: WorkInterval[], errorKey: string | null } {
  const intervals: WorkInterval[] = []
  for (const row of state.intervals) {
    if (!row.start.trim() && !row.end.trim()) {
      continue
    }
    const start = parseTimeInput(row.start)
    const end = row.end.trim() ? parseTimeInput(row.end, true) : null
    if (!start || (row.end.trim() && !end)) {
      return { intervals, errorKey: 'timeFormat' }
    }
    if (end && timeToMinutes(end) <= timeToMinutes(start)) {
      return { intervals, errorKey: 'errors.invalid_intervals' }
    }
    intervals.push({ start, end })
  }
  intervals.sort((left, right) => timeToMinutes(left.start) - timeToMinutes(right.start))
  const hasInnerOverlap = intervals.some((interval, index) => {
    const previous = intervals[index - 1]
    return previous?.end ? timeToMinutes(interval.start) < timeToMinutes(previous.end) : false
  })
  if (hasInnerOverlap) {
    return { intervals, errorKey: 'errors.intervals_overlap' }
  }
  if (!state.needsReview && (intervals.length === 0 || intervals.some(interval => !interval.end))) {
    return { intervals, errorKey: 'intervalsRequired' }
  }
  return { intervals, errorKey: null }
}

function readCount(text: string): number | null {
  const trimmed = text.trim()
  if (!trimmed) {
    return 0
  }
  return /^\d{1,4}$/.test(trimmed) ? Number(trimmed) : null
}

// Null when the fields are not numbers, 0 when both are empty.
function totalMinutes(): number | null {
  const hours = readCount(state.hours)
  const minutes = readCount(state.minutes)
  if (hours === null || minutes === null || minutes > 59) {
    return null
  }
  return hours * 60 + minutes
}

const previewMinutes = computed(() => {
  if (state.mode === 'total') {
    return totalMinutes() ?? 0
  }
  return state.mode === 'intervals' ? intervalsMinutes(collectIntervals().intervals) : 0
})

const hasOtherOverlap = computed(() => {
  return state.mode === 'intervals' && hasOverlap(collectIntervals().intervals, otherIntervals.value)
})

function validate(): FormError[] {
  const errors: FormError[] = []
  if (!isIsoDate(state.workDate)) {
    errors.push({ name: 'workDate', message: t('validation.date') })
  }
  else if (state.workDate > today.value) {
    errors.push({ name: 'workDate', message: t('validation.dateInFuture') })
  }
  if (!state.equipmentId) {
    errors.push({ name: 'equipmentId', message: t('validation.required') })
  }

  if (state.mode === 'intervals') {
    const { errorKey: intervalsError } = collectIntervals()
    if (intervalsError) {
      errors.push({ name: 'intervals', message: t(intervalsError) })
    }
  }
  else if (state.mode === 'total') {
    const total = totalMinutes()
    if (total === null) {
      errors.push({ name: 'total', message: t('validation.number') })
    }
    else if (total > DAY_MINUTES) {
      errors.push({ name: 'total', message: t('errors.day_minutes_exceeded') })
    }
    else if (total === 0 && !state.needsReview) {
      errors.push({ name: 'total', message: t('validation.required') })
    }
  }
  else {
    const count = readCount(state.tripCount)
    if (count === null || count > 999) {
      errors.push({ name: 'tripCount', message: t('validation.number') })
    }
    else if (count === 0 && !state.needsReview) {
      errors.push({ name: 'tripCount', message: t('validation.required') })
    }
  }
  return errors
}

function resetForNext() {
  state.intervals = [{ start: '', end: '' }]
  state.hours = ''
  state.minutes = ''
  state.tripCount = ''
  state.place = ''
  state.description = ''
  state.sourceText = ''
  state.needsReview = false
  form.value?.clear()
  window.scrollTo({ top: 0 })
}

async function save() {
  if (!state.equipmentId) {
    return
  }
  isSaving.value = true
  const values = {
    equipment_id: state.equipmentId,
    order_id: state.orderId || null,
    work_date: state.workDate,
    kind: state.mode === 'trips' ? 'trips' : 'time',
    intervals: state.mode === 'intervals' ? collectIntervals().intervals : [],
    manual_minutes: state.mode === 'total' ? (totalMinutes() || null) : null,
    trip_count: state.mode === 'trips' ? (readCount(state.tripCount) || null) : null,
    place: state.place,
    description: state.description,
    source_text: state.sourceText,
    needs_review: state.needsReview,
  }
  const request = props.entry
    ? supabase.from('work_entries').update(values).eq('id', props.entry.id)
    : supabase.from('work_entries').insert(values)
  const { data, error } = await request.select().single()
  isSaving.value = false
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  toast.add({ title: t('common.saved'), color: 'success' })
  if (shouldAddAnother.value) {
    resetForNext()
    await loadOtherIntervals()
    return
  }
  emit('saved', data)
}

async function remove() {
  if (!props.entry) {
    return
  }
  isDeleting.value = true
  const { error } = await supabase.from('work_entries').delete().eq('id', props.entry.id)
  isDeleting.value = false
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  isDeleteOpen.value = false
  emit('deleted', props.entry)
}

async function loadMachines() {
  const { data, error } = await supabase.from('equipment').select('*').order('name')
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  machines.value = data
  hasLoadedMachines.value = true
}

async function loadOrders() {
  const { data } = await supabase.from('orders').select('*').order('created_at', { ascending: false })
  orders.value = data ?? []
}

// Other entries of the same machine and day, to warn about overlapping time.
async function loadOtherIntervals() {
  otherIntervals.value = []
  if (!state.equipmentId || !isIsoDate(state.workDate)) {
    return
  }
  let query = supabase
    .from('work_entries')
    .select('id, intervals')
    .eq('equipment_id', state.equipmentId)
    .eq('work_date', state.workDate)
  if (props.entry) {
    query = query.neq('id', props.entry.id)
  }
  const { data } = await query
  otherIntervals.value = (data ?? []).flatMap(row => readIntervals(row.intervals))
}

watch(() => [state.equipmentId, state.workDate], loadOtherIntervals)

onMounted(() => {
  loadMachines()
  loadOrders()
  loadOtherIntervals()
})
</script>

<template>
  <UAlert
    v-if="hasLoadedMachines && machineItems.length === 0"
    color="neutral"
    variant="subtle"
    icon="i-lucide-tractor"
    :title="t('noMachinesTitle')"
    :actions="[{ label: t('addMachine'), to: '/app/equipment/new' }]"
  />

  <UForm v-else ref="form" :state="state" :validate="validate" class="space-y-4" @submit="save">
    <UAlert
      v-if="entry?.charge_id"
      color="neutral"
      variant="subtle"
      icon="i-lucide-receipt-text"
      :title="t('chargedTitle')"
      :description="t('chargedText')"
      :actions="[{ label: t('openCharge'), to: `/app/charges/${entry.charge_id}` }]"
    />

    <UFormField :label="t('date')" :help="isIsoDate(state.workDate) ? formatWorkDate(state.workDate) : undefined" name="workDate">
      <UInput v-model="state.workDate" type="date" :max="today" size="lg" class="w-full" />
    </UFormField>

    <UFormField :label="t('machine')" name="equipmentId">
      <USelectMenu
        v-model="state.equipmentId"
        :items="machineItems"
        value-key="value"
        :filter-fields="['label', 'searchText']"
        :search-input="{ placeholder: t('common.search') }"
        :placeholder="t('chooseMachine')"
        size="lg"
        class="w-full"
      />
    </UFormField>

    <UFormField v-if="orderItems.length > 0" :label="t('order')" :help="t('orderHelp')" name="orderId">
      <USelectMenu
        v-model="state.orderId"
        :items="orderItems"
        value-key="value"
        :search-input="{ placeholder: t('common.search') }"
        :placeholder="t('orders.noOrder')"
        :disabled="Boolean(entry?.charge_id)"
        clear
        size="lg"
        class="w-full"
      />
    </UFormField>

    <UTabs v-model="state.mode" :items="modeItems" :content="false" class="w-full" />

    <UFormField v-if="state.mode === 'intervals'" :label="t('intervals')" name="intervals">
      <div class="space-y-2">
        <div v-for="(row, index) in state.intervals" :key="index" class="flex items-center gap-2">
          <TimeField v-model="row.start" placeholder="08:40" :aria-label="t('start')" />
          <span class="text-[var(--muted)]">-</span>
          <TimeField v-model="row.end" is-end placeholder="11:30" :aria-label="t('end')" />
          <UButton
            v-if="state.intervals.length > 1"
            icon="i-lucide-x"
            color="neutral"
            variant="ghost"
            :aria-label="t('removeInterval')"
            @click="state.intervals.splice(index, 1)"
          />
        </div>
        <UButton size="sm" color="neutral" variant="outline" icon="i-lucide-plus" @click="state.intervals.push({ start: '', end: '' })">
          {{ t('addInterval') }}
        </UButton>
      </div>
    </UFormField>

    <UFormField v-else-if="state.mode === 'total'" :label="t('totalTime')" :help="t('totalHelp')" name="total">
      <div class="flex items-center gap-2">
        <UInput v-model="state.hours" inputmode="numeric" maxlength="2" size="lg" class="w-20" :aria-label="t('hours')" />
        <span class="text-sm text-[var(--muted)]">{{ t('hours') }}</span>
        <UInput v-model="state.minutes" inputmode="numeric" maxlength="2" size="lg" class="w-20" :aria-label="t('minutes')" />
        <span class="text-sm text-[var(--muted)]">{{ t('minutes') }}</span>
      </div>
    </UFormField>

    <UFormField v-else :label="t('trips')" :help="t('tripsHelp')" name="tripCount">
      <UInput v-model="state.tripCount" inputmode="numeric" maxlength="3" size="lg" class="w-28" />
    </UFormField>

    <p v-if="state.mode !== 'trips' && previewMinutes > 0" class="text-sm font-medium">
      {{ t('netTime', { amount: formatDuration(previewMinutes) }) }}
    </p>

    <UAlert v-if="hasOtherOverlap" color="warning" variant="subtle" icon="i-lucide-triangle-alert" :title="t('overlapWarning')" />

    <UFormField :label="t('place')" name="place">
      <UInput v-model="state.place" maxlength="120" size="lg" class="w-full" />
    </UFormField>
    <UFormField :label="t('description')" name="description">
      <UInput v-model="state.description" maxlength="2000" size="lg" class="w-full" />
    </UFormField>
    <UFormField :label="t('sourceText')" :help="t('sourceTextHelp')" name="sourceText">
      <UTextarea v-model="state.sourceText" :rows="2" :maxlength="4000" autoresize size="lg" class="w-full" />
    </UFormField>

    <div class="space-y-1">
      <UButton
        icon="i-lucide-pencil"
        :color="state.needsReview ? 'warning' : 'neutral'"
        :variant="state.needsReview ? 'soft' : 'outline'"
        :aria-pressed="state.needsReview"
        @click="state.needsReview = !state.needsReview"
      >
        {{ t('needsReview') }}
      </UButton>
      <p class="text-sm text-[var(--muted)]">{{ state.needsReview ? t('needsReviewOn') : t('needsReviewOff') }}</p>
    </div>

    <div class="flex flex-wrap gap-2 pt-2">
      <UButton type="submit" :loading="isSaving && !shouldAddAnother" @click="shouldAddAnother = false">{{ t('common.save') }}</UButton>
      <UButton
        v-if="!entry"
        type="submit"
        color="neutral"
        variant="outline"
        :loading="isSaving && shouldAddAnother"
        @click="shouldAddAnother = true"
      >
        {{ t('saveAndAdd') }}
      </UButton>
      <UButton v-if="entry" color="error" variant="soft" icon="i-lucide-trash-2" class="ml-auto" @click="isDeleteOpen = true">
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
    "date": "Date",
    "machine": "Machine",
    "chooseMachine": "Choose a machine",
    "order": "Order",
    "orderHelp": "Optional. You can also set it later, when you charge the client.",
    "chargedTitle": "This work is charged to the client",
    "chargedText": "The machine, the date, the amount of work and the order stay as they are. To change them, take the entry out of the charge first.",
    "openCharge": "Open the charge",
    "noMachinesTitle": "Add a machine first, then enter its work.",
    "addMachine": "Add machine",
    "modeIntervals": "From - to",
    "modeTotal": "Total time",
    "modeTrips": "Trips",
    "intervals": "Work time",
    "start": "Start",
    "end": "End",
    "addInterval": "Add interval",
    "removeInterval": "Remove interval",
    "timeFormat": "Enter time like 08:40",
    "intervalsRequired": "Enter the start and the end of each interval",
    "totalTime": "Worked",
    "totalHelp": "Net working time. Lunch is not subtracted again.",
    "hours": "h",
    "minutes": "min",
    "trips": "Trips for the day",
    "tripsHelp": "The total number for this day.",
    "netTime": "Net time: {amount}",
    "overlapWarning": "This machine already has work at this time on this day.",
    "place": "Place",
    "description": "Description",
    "sourceText": "Original message",
    "sourceTextHelp": "Paste the chat message as it is.",
    "needsReview": "To clarify",
    "needsReviewOn": "Saved, but not counted in totals until you clarify it.",
    "needsReviewOff": "Use it when something is missing or unclear.",
    "saveAndAdd": "Save and add another",
    "deleteTitle": "Delete this entry?",
    "deleteText": "It will be removed from the totals. This cannot be undone."
  },
  "th": {
    "date": "วันที่",
    "machine": "เครื่องจักร",
    "chooseMachine": "เลือกเครื่องจักร",
    "order": "ออเดอร์",
    "orderHelp": "ไม่บังคับ กำหนดทีหลังตอนเรียกเก็บจากลูกค้าก็ได้",
    "chargedTitle": "งานนี้เรียกเก็บจากลูกค้าแล้ว",
    "chargedText": "เครื่องจักร วันที่ ปริมาณงาน และออเดอร์จะแก้ไขไม่ได้ ถ้าต้องการแก้ ให้นำรายการออกจากรายการเรียกเก็บก่อน",
    "openCharge": "เปิดรายการเรียกเก็บ",
    "noMachinesTitle": "เพิ่มเครื่องจักรก่อน แล้วจึงบันทึกงาน",
    "addMachine": "เพิ่มเครื่องจักร",
    "modeIntervals": "เริ่ม - เลิก",
    "modeTotal": "เวลารวม",
    "modeTrips": "เที่ยว",
    "intervals": "เวลาทำงาน",
    "start": "เริ่ม",
    "end": "เลิก",
    "addInterval": "เพิ่มช่วงเวลา",
    "removeInterval": "ลบช่วงเวลา",
    "timeFormat": "กรอกเวลาแบบ 08:40",
    "intervalsRequired": "กรอกเวลาเริ่มและเวลาเลิกของทุกช่วง",
    "totalTime": "ทำงาน",
    "totalHelp": "เวลาทำงานสุทธิ ไม่หักพักเที่ยงซ้ำ",
    "hours": "ชม.",
    "minutes": "นาที",
    "trips": "จำนวนเที่ยวของวัน",
    "tripsHelp": "จำนวนรวมของวันนี้",
    "netTime": "เวลาสุทธิ: {amount}",
    "overlapWarning": "เครื่องจักรนี้มีงานในช่วงเวลานี้ของวันนี้อยู่แล้ว",
    "place": "หน้างาน",
    "description": "รายละเอียด",
    "sourceText": "ข้อความต้นฉบับ",
    "sourceTextHelp": "วางข้อความจากแชตตามเดิม",
    "needsReview": "ต้องตรวจสอบ",
    "needsReviewOn": "บันทึกแล้ว แต่ยังไม่นับรวมจนกว่าจะตรวจสอบ",
    "needsReviewOff": "ใช้เมื่อข้อมูลไม่ครบหรือไม่ชัดเจน",
    "saveAndAdd": "บันทึกและเพิ่มอีก",
    "deleteTitle": "ลบรายการนี้?",
    "deleteText": "รายการจะถูกลบออกจากยอดรวม และไม่สามารถกู้คืนได้"
  },
  "ru": {
    "date": "Дата",
    "machine": "Машина",
    "chooseMachine": "Выберите машину",
    "order": "Заказ",
    "orderHelp": "Необязательно. Можно указать и позже, когда будете начислять клиенту.",
    "chargedTitle": "Эта работа начислена клиенту",
    "chargedText": "Машина, дата, объем работы и заказ остаются как есть. Чтобы изменить их, сначала уберите запись из начисления.",
    "openCharge": "Открыть начисление",
    "noMachinesTitle": "Сначала добавьте машину, потом вносите ее работу.",
    "addMachine": "Добавить машину",
    "modeIntervals": "С - по",
    "modeTotal": "Общее время",
    "modeTrips": "Рейсы",
    "intervals": "Время работы",
    "start": "Начало",
    "end": "Конец",
    "addInterval": "Добавить интервал",
    "removeInterval": "Убрать интервал",
    "timeFormat": "Введите время в виде 08:40",
    "intervalsRequired": "Укажите начало и конец каждого интервала",
    "totalTime": "Отработано",
    "totalHelp": "Чистое рабочее время. Обед повторно не вычитается.",
    "hours": "ч",
    "minutes": "мин",
    "trips": "Рейсов за день",
    "tripsHelp": "Общее число за этот день.",
    "netTime": "Чистое время: {amount}",
    "overlapWarning": "У этой машины уже есть работа в это время в этот день.",
    "place": "Место",
    "description": "Описание",
    "sourceText": "Исходное сообщение",
    "sourceTextHelp": "Вставьте сообщение из чата как есть.",
    "needsReview": "Уточнить",
    "needsReviewOn": "Сохранено, но не считается в итогах, пока вы не уточните.",
    "needsReviewOff": "Включите, если чего-то не хватает или что-то непонятно.",
    "saveAndAdd": "Сохранить и добавить еще",
    "deleteTitle": "Удалить эту запись?",
    "deleteText": "Она будет убрана из итогов. Это нельзя отменить."
  }
}
</i18n>
