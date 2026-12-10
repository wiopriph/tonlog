<script setup lang="ts">
import type { FormError } from '@nuxt/ui'
import type { Employee, TimesheetDay, TimesheetStatus } from '~/utils/payroll'

// One day of one employee in a window from the bottom: what happened, a bonus, a note, and confirming.
const props = defineProps<{ employee: Employee | null, date: string, day: TimesheetDay | null }>()
const emit = defineEmits<{ saved: [] }>()
const isOpen = defineModel<boolean>('open', { required: true })

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const { company } = useAccount()
const { formatWorkDate } = useLocaleDate()
const { minorUnit, formatMoney } = useMoney()

const isSaving = ref(false)
// Which button was pressed; the form is validated for that outcome.
const shouldConfirm = ref(false)

const state = reactive({
  status: undefined as TimesheetStatus | undefined,
  amount: '',
  bonus: '',
  note: '',
})

const today = computed(() => todayInTimeZone(company.value?.time_zone ?? 'UTC'))
const isFuture = computed(() => props.date > today.value)
const isConfirmed = computed(() => props.day?.is_confirmed ?? false)
const title = computed(() => `${props.employee?.name ?? ''} · ${formatWorkDate(props.date, { weekday: 'short', day: 'numeric', month: 'short' })}`)

const isOther = computed(() => state.status === OTHER_STATUS)
const amountMinor = computed(() => state.amount.trim() ? nonNegative(state.amount) : null)
const bonusMinor = computed(() => state.bonus.trim() ? nonNegative(state.bonus) : 0)

// A confirmed day paid by the rate keeps the amount it was confirmed with.
const frozenText = computed(() => {
  const saved = props.day
  const isFrozen = saved?.is_confirmed && isRateStatus(saved.status) && state.status && isRateStatus(state.status)
  return isFrozen && saved.amount_minor !== null ? t('frozen', { amount: formatMoney(saved.amount_minor) }) : ''
})

// What the day pays without the bonus, as text under the status buttons.
const payText = computed(() => {
  if (!state.status) {
    return ''
  }
  if (isOther.value) {
    return t('amountHelp')
  }
  if (!isRateStatus(state.status)) {
    return t('unpaid')
  }
  if (frozenText.value) {
    return ''
  }
  const rate = props.employee?.daily_rate_minor
  return rate ? t('byRate', { amount: formatMoney(rate) }) : t('noRate')
})

function nonNegative(text: string): number | null {
  const amount = parseSignedAmountInput(text, minorUnit.value)
  return amount !== null && amount >= 0 ? amount : null
}

function validate(): FormError[] {
  const errors: FormError[] = []
  if (!state.status) {
    errors.push({ name: 'status', message: t('validation.required') })
  }
  if (isOther.value) {
    if (state.amount.trim() ? amountMinor.value === null : shouldConfirm.value) {
      errors.push({ name: 'amount', message: t('errors.timesheet_amount_required') })
    }
    if (shouldConfirm.value && !state.note.trim()) {
      errors.push({ name: 'note', message: t('errors.timesheet_note_required') })
    }
  }
  if (bonusMinor.value === null) {
    errors.push({ name: 'bonus', message: t('validation.number') })
  }
  return errors
}

function fill() {
  const saved = props.day
  state.status = (saved?.status as TimesheetStatus | undefined) ?? proposedStatus(props.date) ?? undefined
  state.amount = saved?.status === OTHER_STATUS ? signedAmountInputText(saved.amount_minor, minorUnit.value) : ''
  state.bonus = saved?.bonus_minor ? amountInputText(saved.bonus_minor, minorUnit.value) : ''
  state.note = saved?.note ?? ''
}

function finish(message: string) {
  toast.add({ title: message, color: 'success' })
  isOpen.value = false
  emit('saved')
}

async function save() {
  const employee = props.employee
  if (!employee || !state.status || bonusMinor.value === null) {
    return
  }
  isSaving.value = true
  const values = {
    status: state.status,
    amount_minor: isOther.value ? amountMinor.value : null,
    bonus_minor: bonusMinor.value,
    note: state.note,
    is_confirmed: shouldConfirm.value,
  }
  let existing: Pick<TimesheetDay, 'id'> | null = props.day
  let result
  if (!existing) {
    result = await supabase.from('timesheet_days').insert({ employee_id: employee.id, work_date: props.date, ...values }).select().single()
    // Duplicate key: the day was saved a moment ago (a double tap or the other partner), so it is updated instead.
    if (result.error?.code === '23505') {
      existing = (await supabase.from('timesheet_days').select('id').eq('employee_id', employee.id).eq('work_date', props.date).maybeSingle()).data
    }
  }
  if (existing) {
    result = await supabase.from('timesheet_days').update(values).eq('id', existing.id).select().single()
  }
  isSaving.value = false
  if (!result || result.error) {
    toast.add({ title: t(errorKey(result?.error)), color: 'error' })
    return
  }
  finish(shouldConfirm.value ? t('confirmedToast') : t('common.saved'))
}

async function clear() {
  if (!props.day) {
    return
  }
  isSaving.value = true
  const { error } = await supabase.from('timesheet_days').delete().eq('id', props.day.id)
  isSaving.value = false
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  finish(t('clearedToast'))
}

watch(isOpen, (isNowOpen) => {
  if (isNowOpen) {
    fill()
  }
})
</script>

<template>
  <UModal
    v-model:open="isOpen"
    :title="title"
    fullscreen
    :ui="{ content: 'top-auto max-h-[calc(100dvh-3.5rem)] divide-y-0 overflow-y-auto rounded-t-[14px] lg:inset-auto lg:top-1/2 lg:left-1/2 lg:w-full lg:max-w-md lg:-translate-x-1/2 lg:-translate-y-1/2 lg:rounded-[14px] lg:ring lg:ring-[var(--line)]' }"
  >
    <template #content>
      <div class="flex h-12 shrink-0 items-center pr-1 pl-4">
        <p class="min-w-0 flex-1 truncate text-[17px] font-semibold">{{ title }}</p>
        <button type="button" class="flex size-11 items-center justify-center" :aria-label="t('close')" @click="isOpen = false">
          <UIcon name="i-lucide-x" class="size-5" />
        </button>
      </div>

      <UForm :state="state" :validate="validate" class="px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]" @submit="save">
        <UFormField name="status" :ui="{ error: 'mt-1 px-1 text-[13px] text-[var(--danger)]' }">
          <div class="grid w-full grid-cols-2 gap-1.5" role="group" :aria-label="t('status')">
            <button
              v-for="status in TIMESHEET_STATUSES"
              :key="status"
              type="button"
              class="flex h-11 items-center gap-2 rounded-lg border px-2.5 text-left text-sm leading-tight"
              :class="state.status === status ? 'border-[var(--ink)] bg-[var(--ink)] font-medium text-white' : 'border-[var(--line)] bg-white text-[var(--ink)]'"
              :aria-pressed="state.status === status"
              @click="state.status = status"
            >
              <UIcon :name="TIMESHEET_STATUS_ICONS[status]" class="size-[18px] shrink-0" />
              {{ t(`timesheetStatuses.${status}`) }}
            </button>
          </div>
        </UFormField>

        <p class="min-h-9 px-1 py-2 text-[13px] leading-snug text-[var(--muted)]">
          <template v-if="isConfirmed">
            <UIcon name="i-lucide-check-check" class="mr-1 inline-block size-4 align-[-3px] text-[var(--ink)]" />
            <span class="text-[var(--ink)]">{{ frozenText || t('confirmedTitle') }}</span>
            <template v-if="payText"> · </template>
          </template>
          {{ payText }}
        </p>

        <div class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
          <AppFieldRow v-if="isOther" :label="t('amount')" name="amount">
            <div class="flex items-center gap-2">
              <UInput v-model="state.amount" inputmode="decimal" variant="none" class="min-w-0 flex-1" :ui="PLAIN_INPUT_UI" placeholder="0" />
              <span class="shrink-0 text-sm text-[var(--muted)]">{{ company?.currency_code }}</span>
            </div>
          </AppFieldRow>
          <AppFieldRow :label="t('bonus')" name="bonus">
            <div class="flex items-center gap-2">
              <UInput v-model="state.bonus" inputmode="decimal" variant="none" class="min-w-0 flex-1" :ui="PLAIN_INPUT_UI" placeholder="0" />
              <span class="shrink-0 text-sm text-[var(--muted)]">{{ company?.currency_code }}</span>
            </div>
          </AppFieldRow>
          <AppFieldRow :label="t('note')" name="note">
            <UInput v-model="state.note" maxlength="500" variant="none" class="w-full" :ui="PLAIN_INPUT_UI" />
          </AppFieldRow>
        </div>
        <p class="px-1 pt-1.5 text-[13px] leading-snug text-[var(--muted)]">
          {{ isFuture ? t('futureHelp') : isConfirmed ? t('reopenHelp') : t('bonusHelp') }}
        </p>

        <div class="flex gap-2 pt-3">
          <UButton
            type="submit"
            color="neutral"
            variant="outline"
            class="h-12 min-w-0 flex-1 justify-center rounded-[10px] text-[15px] font-semibold"
            :loading="isSaving && !shouldConfirm"
            @click="shouldConfirm = false"
          >
            {{ isConfirmed ? t('reopen') : t('saveDraft') }}
          </UButton>
          <UButton
            type="submit"
            class="h-12 min-w-0 flex-1 justify-center rounded-[10px] text-[15px] font-semibold"
            :loading="isSaving && shouldConfirm"
            :disabled="isFuture"
            @click="shouldConfirm = true"
          >
            {{ isConfirmed ? t('common.save') : t('confirm') }}
          </UButton>
        </div>
        <button v-if="day" type="button" class="mt-1 flex h-11 w-full items-center justify-center gap-2 text-[15px] text-[var(--danger)]" :disabled="isSaving" @click="clear">
          <UIcon name="i-lucide-eraser" class="size-[18px]" />
          {{ t('clear') }}
        </button>
      </UForm>
    </template>
  </UModal>
</template>

<i18n lang="json">
{
  "en": {
    "status": "What happened that day",
    "byRate": "Paid by the daily rate: {amount}",
    "frozen": "Confirmed with {amount}",
    "noRate": "The daily rate is not set. Set it in the employee card before confirming.",
    "unpaid": "Not paid",
    "amount": "Amount",
    "amountHelp": "For a part of a day, a paid absence or a special arrangement.",
    "bonus": "Bonus",
    "bonusHelp": "A weekly bonus is entered once, usually on Saturday.",
    "note": "Note",
    "futureHelp": "A day in the future can be marked, but not confirmed.",
    "confirm": "Confirm",
    "saveDraft": "Without confirming",
    "reopen": "Reopen",
    "reopenHelp": "A confirmed day keeps its amount even if the rate changes later. Reopen it to count it again with the current rate.",
    "clear": "Clear the day",
    "confirmedTitle": "Confirmed",
    "confirmedToast": "Day confirmed",
    "clearedToast": "Day cleared",
    "close": "Close"
  },
  "th": {
    "status": "วันนั้นเป็นอย่างไร",
    "byRate": "จ่ายตามค่าแรงรายวัน: {amount}",
    "frozen": "ยืนยันไว้ที่ {amount}",
    "noRate": "ยังไม่ได้กำหนดค่าแรงรายวัน กำหนดในหน้าพนักงานก่อนยืนยัน",
    "unpaid": "ไม่จ่าย",
    "amount": "จำนวนเงิน",
    "amountHelp": "สำหรับทำงานไม่เต็มวัน ลาแบบได้ค่าแรง หรือข้อตกลงพิเศษ",
    "bonus": "โบนัส",
    "bonusHelp": "โบนัสประจำสัปดาห์กรอกครั้งเดียว ปกติเป็นวันเสาร์",
    "note": "หมายเหตุ",
    "futureHelp": "วันในอนาคตระบุได้ แต่ยังยืนยันไม่ได้",
    "confirm": "ยืนยัน",
    "saveDraft": "ยังไม่ยืนยัน",
    "reopen": "เปิดแก้ไขใหม่",
    "reopenHelp": "วันที่ยืนยันแล้วคงจำนวนเงินเดิมแม้ค่าแรงจะเปลี่ยนภายหลัง เปิดแก้ไขใหม่เพื่อคิดตามค่าแรงปัจจุบัน",
    "clear": "ล้างวันนี้",
    "confirmedTitle": "ยืนยันแล้ว",
    "confirmedToast": "ยืนยันวันแล้ว",
    "clearedToast": "ล้างวันแล้ว",
    "close": "ปิด"
  },
  "ru": {
    "status": "Что было в этот день",
    "byRate": "Оплачивается по дневной ставке: {amount}",
    "frozen": "Подтверждено с суммой {amount}",
    "noRate": "Дневная ставка не указана. Укажите ее в карточке сотрудника перед подтверждением.",
    "unpaid": "Не оплачивается",
    "amount": "Сумма",
    "amountHelp": "Для неполного дня, оплачиваемого отсутствия или особой договоренности.",
    "bonus": "Премия",
    "bonusHelp": "Недельная премия вносится один раз, обычно в субботу.",
    "note": "Заметка",
    "futureHelp": "День в будущем можно отметить, но нельзя подтвердить.",
    "confirm": "Подтвердить",
    "saveDraft": "Без подтверждения",
    "reopen": "Открыть заново",
    "reopenHelp": "Подтвержденный день сохраняет свою сумму, даже если ставка потом изменится. Откройте его заново, чтобы пересчитать по текущей ставке.",
    "clear": "Очистить день",
    "confirmedTitle": "Подтверждено",
    "confirmedToast": "День подтвержден",
    "clearedToast": "День очищен",
    "close": "Закрыть"
  }
}
</i18n>
