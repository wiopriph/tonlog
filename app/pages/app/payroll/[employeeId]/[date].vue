<script setup lang="ts">
import type { FormError } from '@nuxt/ui'
import type { Employee, TimesheetDay, TimesheetStatus } from '~/utils/payroll'

definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const route = useRoute()
const { company } = useAccount()
const { formatWorkDate } = useLocaleDate()
const { minorUnit, formatMoney } = useMoney()

const employeeId = String(route.params.employeeId)
const workDate = String(route.params.date)
const isValidDate = isIsoDate(workDate)

const employee = ref<Employee | null>(null)
const day = ref<TimesheetDay | null>(null)
const hasLoaded = ref(false)
const isSaving = ref(false)
// Which button was pressed; the form is validated for that outcome.
const shouldConfirm = ref(false)

const state = reactive({
  status: undefined as TimesheetStatus | undefined,
  amount: '',
  bonus: '',
  note: '',
})

useHead({ title: () => employee.value?.name ?? t('title') })

const today = computed(() => todayInTimeZone(company.value?.time_zone ?? 'UTC'))
const isFuture = computed(() => workDate > today.value)
const isConfirmed = computed(() => day.value?.is_confirmed ?? false)
const weekLink = computed(() => ({ path: '/app/payroll', query: { week: isValidDate ? weekStart(workDate) : undefined } }))

const isOther = computed(() => state.status === OTHER_STATUS)
const amountMinor = computed(() => state.amount.trim() ? nonNegative(state.amount) : null)
const bonusMinor = computed(() => state.bonus.trim() ? nonNegative(state.bonus) : 0)

// What the day pays without the bonus, as text under the status buttons.
const payText = computed(() => {
  if (!state.status || isOther.value) {
    return ''
  }
  if (!isRateStatus(state.status)) {
    return t('unpaid')
  }
  const frozen = day.value?.is_confirmed && isRateStatus(day.value.status) ? day.value.amount_minor : null
  if (frozen !== null && frozen !== undefined) {
    return t('frozen', { amount: formatMoney(frozen) })
  }
  const rate = employee.value?.daily_rate_minor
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

function fill(saved: TimesheetDay | null) {
  day.value = saved
  state.status = (saved?.status as TimesheetStatus | undefined) ?? proposedStatus(workDate) ?? undefined
  state.amount = saved?.status === OTHER_STATUS ? signedAmountInputText(saved.amount_minor, minorUnit.value) : ''
  state.bonus = saved?.bonus_minor ? amountInputText(saved.bonus_minor, minorUnit.value) : ''
  state.note = saved?.note ?? ''
}

async function findDay() {
  return supabase.from('timesheet_days').select('*').eq('employee_id', employeeId).eq('work_date', workDate).maybeSingle()
}

async function save() {
  if (!state.status || bonusMinor.value === null) {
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
  let existing = day.value
  let result
  if (!existing) {
    result = await supabase.from('timesheet_days').insert({ employee_id: employeeId, work_date: workDate, ...values }).select().single()
    // Duplicate key: the day was saved a moment ago (a double tap or the other partner), so it is updated instead.
    if (result.error?.code === '23505') {
      existing = (await findDay()).data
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
  toast.add({ title: shouldConfirm.value ? t('confirmedToast') : t('common.saved'), color: 'success' })
  await navigateTo(weekLink.value)
}

async function clear() {
  if (!day.value) {
    return
  }
  isSaving.value = true
  const { error } = await supabase.from('timesheet_days').delete().eq('id', day.value.id)
  isSaving.value = false
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  toast.add({ title: t('clearedToast'), color: 'success' })
  await navigateTo(weekLink.value)
}

onMounted(async () => {
  if (!isValidDate) {
    hasLoaded.value = true
    return
  }
  const [employeeResult, dayResult] = await Promise.all([
    supabase.from('employees').select('*').eq('id', employeeId).maybeSingle(),
    findDay(),
  ])
  if (employeeResult.error || dayResult.error) {
    toast.add({ title: t('errors.unknown'), color: 'error' })
    return
  }
  employee.value = employeeResult.data
  fill(dayResult.data)
  hasLoaded.value = true
})
</script>

<template>
  <div class="space-y-4">
    <UButton :to="weekLink" color="neutral" variant="link" icon="i-lucide-chevron-left" class="px-0">{{ t('common.back') }}</UButton>

    <p v-if="hasLoaded && !employee" class="text-[var(--muted)]">{{ t('errors.employee_not_found') }}</p>

    <template v-else-if="employee">
      <div>
        <h1 class="text-2xl font-semibold">{{ employee.name }}</h1>
        <p class="text-[var(--muted)]">{{ formatWorkDate(workDate) }}</p>
      </div>

      <UAlert
        v-if="isConfirmed"
        color="success"
        variant="subtle"
        icon="i-lucide-check-check"
        :title="t('confirmedTitle')"
        :description="t('confirmedText')"
      />

      <section class="rounded-lg border border-[var(--line)] bg-white p-4">
        <UForm :state="state" :validate="validate" class="space-y-4" @submit="save">
          <UFormField :label="t('status')" :help="payText" name="status">
            <div class="grid w-full grid-cols-2 gap-2">
              <button
                v-for="status in TIMESHEET_STATUSES"
                :key="status"
                type="button"
                class="flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-sm"
                :class="state.status === status ? 'border-[var(--ink)] bg-[var(--ink)] font-medium text-white' : 'border-[var(--line)] bg-white text-[var(--ink)]'"
                :aria-pressed="state.status === status"
                @click="state.status = status"
              >
                <UIcon :name="TIMESHEET_STATUS_ICONS[status]" class="size-4 shrink-0" />
                {{ t(`timesheetStatuses.${status}`) }}
              </button>
            </div>
          </UFormField>

          <UFormField v-if="isOther" :label="t('amount', { currency: company?.currency_code })" :help="t('amountHelp')" name="amount">
            <UInput v-model="state.amount" inputmode="decimal" size="lg" class="w-full" />
          </UFormField>

          <UFormField :label="t('bonus', { currency: company?.currency_code })" :help="t('bonusHelp')" name="bonus">
            <UInput v-model="state.bonus" inputmode="decimal" placeholder="0" size="lg" class="w-full" />
          </UFormField>

          <UFormField :label="t('note')" name="note">
            <UInput v-model="state.note" maxlength="500" size="lg" class="w-full" />
          </UFormField>

          <p v-if="isFuture" class="text-sm text-[var(--muted)]">{{ t('futureHelp') }}</p>

          <div class="flex flex-wrap gap-2 pt-2">
            <UButton
              type="submit"
              icon="i-lucide-check"
              :loading="isSaving && shouldConfirm"
              :disabled="isFuture"
              @click="shouldConfirm = true"
            >
              {{ isConfirmed ? t('common.save') : t('confirm') }}
            </UButton>
            <UButton type="submit" color="neutral" variant="outline" :loading="isSaving && !shouldConfirm" @click="shouldConfirm = false">
              {{ isConfirmed ? t('reopen') : t('saveDraft') }}
            </UButton>
            <UButton v-if="day" color="error" variant="soft" icon="i-lucide-eraser" class="ml-auto" :disabled="isSaving" @click="clear">
              {{ t('clear') }}
            </UButton>
          </div>
          <p v-if="isConfirmed" class="text-sm leading-relaxed text-[var(--muted)]">{{ t('reopenHelp') }}</p>
        </UForm>
      </section>
    </template>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Timesheet day",
    "status": "What happened that day",
    "byRate": "Paid by the daily rate: {amount}",
    "frozen": "Confirmed with {amount}",
    "noRate": "The daily rate is not set. Set it in the employee card before confirming.",
    "unpaid": "Not paid",
    "amount": "Amount for the day, {currency}",
    "amountHelp": "For a part of a day, a paid absence or a special arrangement.",
    "bonus": "Bonus, {currency}",
    "bonusHelp": "A weekly bonus is entered once, usually on Saturday.",
    "note": "Note",
    "futureHelp": "A day in the future can be marked, but not confirmed.",
    "confirm": "Confirm",
    "saveDraft": "Save without confirming",
    "reopen": "Reopen",
    "reopenHelp": "A confirmed day keeps its amount even if the rate changes later. Reopen it to count it again with the current rate.",
    "clear": "Clear",
    "confirmedTitle": "Confirmed",
    "confirmedText": "This day is counted in the salary and in what the company owes.",
    "confirmedToast": "Day confirmed",
    "clearedToast": "Day cleared"
  },
  "th": {
    "title": "วันในตารางลงเวลา",
    "status": "วันนั้นเป็นอย่างไร",
    "byRate": "จ่ายตามค่าแรงรายวัน: {amount}",
    "frozen": "ยืนยันไว้ที่ {amount}",
    "noRate": "ยังไม่ได้กำหนดค่าแรงรายวัน กำหนดในหน้าพนักงานก่อนยืนยัน",
    "unpaid": "ไม่จ่าย",
    "amount": "จำนวนเงินของวัน {currency}",
    "amountHelp": "สำหรับทำงานไม่เต็มวัน ลาแบบได้ค่าแรง หรือข้อตกลงพิเศษ",
    "bonus": "โบนัส {currency}",
    "bonusHelp": "โบนัสประจำสัปดาห์กรอกครั้งเดียว ปกติเป็นวันเสาร์",
    "note": "หมายเหตุ",
    "futureHelp": "วันในอนาคตระบุได้ แต่ยังยืนยันไม่ได้",
    "confirm": "ยืนยัน",
    "saveDraft": "บันทึกโดยไม่ยืนยัน",
    "reopen": "เปิดแก้ไขใหม่",
    "reopenHelp": "วันที่ยืนยันแล้วคงจำนวนเงินเดิมแม้ค่าแรงจะเปลี่ยนภายหลัง เปิดแก้ไขใหม่เพื่อคิดตามค่าแรงปัจจุบัน",
    "clear": "ล้าง",
    "confirmedTitle": "ยืนยันแล้ว",
    "confirmedText": "วันนี้นับรวมในค่าแรงและในยอดที่บริษัทค้างจ่าย",
    "confirmedToast": "ยืนยันวันแล้ว",
    "clearedToast": "ล้างวันแล้ว"
  },
  "ru": {
    "title": "День табеля",
    "status": "Что было в этот день",
    "byRate": "Оплачивается по дневной ставке: {amount}",
    "frozen": "Подтверждено с суммой {amount}",
    "noRate": "Дневная ставка не указана. Укажите ее в карточке сотрудника перед подтверждением.",
    "unpaid": "Не оплачивается",
    "amount": "Сумма за день, {currency}",
    "amountHelp": "Для неполного дня, оплачиваемого отсутствия или особой договоренности.",
    "bonus": "Премия, {currency}",
    "bonusHelp": "Недельная премия вносится один раз, обычно в субботу.",
    "note": "Заметка",
    "futureHelp": "День в будущем можно отметить, но нельзя подтвердить.",
    "confirm": "Подтвердить",
    "saveDraft": "Сохранить без подтверждения",
    "reopen": "Открыть заново",
    "reopenHelp": "Подтвержденный день сохраняет свою сумму, даже если ставка потом изменится. Откройте его заново, чтобы пересчитать по текущей ставке.",
    "clear": "Очистить",
    "confirmedTitle": "Подтверждено",
    "confirmedText": "Этот день считается в зарплате и в том, что компания должна.",
    "confirmedToast": "День подтвержден",
    "clearedToast": "День очищен"
  }
}
</i18n>
