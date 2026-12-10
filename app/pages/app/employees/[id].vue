<script setup lang="ts">
import type { Employee, EmployeeBalance, TimesheetDay, TimesheetStatus } from '~/utils/payroll'
import type { Payment } from '~/utils/payments'

definePageMeta({ layout: 'app' })

const RECENT_LIMIT = 20

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const route = useRoute()
const { company } = useAccount()
const { formatDate, formatWorkDate } = useLocaleDate()
const { formatMoney } = useMoney()

const employee = ref<Employee | null>(null)
const balance = ref<EmployeeBalance | null>(null)
const days = ref<TimesheetDay[]>([])
const payments = ref<Payment[]>([])
const hasLoaded = ref(false)
const isArchiving = ref(false)

useHead({ title: () => employee.value?.name ?? t('title') })

// The card is for reading; the fields are changed on the same address with ?edit=1.
const isEditing = computed(() => route.query.edit === '1')
const cardLink = computed(() => ({ path: route.path }))
const editLink = { query: { edit: '1' } }

const fields = computed(() => {
  const current = employee.value
  if (!current) {
    return []
  }
  const opening = current.opening_balance_minor
    ? [formatMoney(current.opening_balance_minor), current.opening_balance_note].filter(Boolean).join(' · ')
    : null
  return [
    { label: t('dailyRate'), value: current.daily_rate_minor ? t('perDay', { amount: formatMoney(current.daily_rate_minor) }) : null },
    { label: t('phone'), value: current.phone },
    { label: t('notes'), value: current.notes, isQuiet: true },
    { label: t('openingBalance'), value: opening, isQuiet: true },
  ]
})

function dayLink(day: TimesheetDay) {
  return { path: '/app/payroll', query: { employee: day.employee_id, day: day.work_date } }
}

const today = computed(() => todayInTimeZone(company.value?.time_zone ?? 'UTC'))
const monthFrom = computed(() => monthStart(today.value))
const monthPay = computed(() => sumConfirmedPay(days.value))
const recentPayments = computed(() => payments.value.slice(0, RECENT_LIMIT))

const payLink = computed(() => ({
  path: '/app/money/new',
  query: {
    direction: 'out',
    employee: employee.value?.id,
    amount: balance.value && balance.value.balance_minor > 0 ? String(balance.value.balance_minor) : undefined,
  },
}))

function dayDetails(day: TimesheetDay): string {
  return [
    t(`timesheetStatuses.${day.status}`),
    day.bonus_minor > 0 ? t('bonus', { amount: formatMoney(day.bonus_minor) }) : null,
    day.note,
  ].filter(Boolean).join(' · ')
}

async function loadBalance(employeeId: string) {
  const { data } = await supabase.from('employee_balances').select('*').eq('employee_id', employeeId).maybeSingle()
  balance.value = data as EmployeeBalance | null
}

async function onSaved(saved: Employee) {
  employee.value = saved
  await loadBalance(saved.id)
  await navigateTo(cardLink.value, { replace: true })
}

async function setArchived(shouldArchive: boolean) {
  if (!employee.value) {
    return
  }
  isArchiving.value = true
  const { data, error } = await supabase
    .from('employees')
    .update({ archived_at: shouldArchive ? new Date().toISOString() : null })
    .eq('id', employee.value.id)
    .select()
    .single()
  isArchiving.value = false
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  employee.value = data
  toast.add({ title: t('common.saved'), color: 'success' })
  await navigateTo(cardLink.value, { replace: true })
}

onMounted(async () => {
  const employeeId = String(route.params.id)
  let paymentsQuery = supabase
    .from('payments')
    .select('*')
    .eq('employee_id', employeeId)
    .order('payment_date', { ascending: false })
    .order('created_at', { ascending: false })
  // Payments before the start of tracking are already inside the opening amount.
  if (company.value?.tracking_start_on) {
    paymentsQuery = paymentsQuery.gte('payment_date', company.value.tracking_start_on)
  }
  const [employeeResult, daysResult, paymentsResult] = await Promise.all([
    supabase.from('employees').select('*').eq('id', employeeId).maybeSingle(),
    supabase
      .from('timesheet_days')
      .select('*')
      .eq('employee_id', employeeId)
      .gte('work_date', monthFrom.value)
      .lte('work_date', monthEnd(monthFrom.value))
      .order('work_date', { ascending: false }),
    paymentsQuery,
    loadBalance(employeeId),
  ])
  if (employeeResult.error || daysResult.error || paymentsResult.error) {
    toast.add({ title: t('errors.unknown'), color: 'error' })
    return
  }
  employee.value = employeeResult.data
  days.value = daysResult.data
  payments.value = paymentsResult.data
  hasLoaded.value = true
})
</script>

<template>
  <div>
    <p v-if="hasLoaded && !employee" class="px-1 pt-3 text-[var(--muted)]">{{ t('errors.employee_not_found') }}</p>

    <template v-else-if="employee && isEditing">
      <AppTopBar :title="t('editTitle')" :back-to="cardLink" />
      <EmployeeForm :employee="employee" @saved="onSaved">
        <AppArchiveRow :is-archived="Boolean(employee.archived_at)" :is-loading="isArchiving" :help="t('archiveHelp')" @toggle="setArchived" />
      </EmployeeForm>
    </template>

    <template v-else-if="employee">
      <AppTopBar :title="employee.name" back-to="/app/employees">
        <NuxtLink :to="editLink" class="flex h-9 shrink-0 items-center px-2 text-sm text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4">{{ t('common.edit') }}</NuxtLink>
      </AppTopBar>

      <div class="space-y-2">
        <AppArchivedNote v-if="employee.archived_at" :title="t('archivedTitle', { date: formatDate(employee.archived_at) })" :text="t('archivedText')" />

        <div v-if="balance" class="rounded-[10px] border border-[var(--line)] bg-white p-3">
          <div class="flex items-center gap-3">
            <div class="min-w-0 flex-1">
              <p class="text-[13px] text-[var(--muted)]">{{ balance.balance_minor < 0 ? t('advance') : t('weOwe') }}</p>
              <p class="text-[28px] leading-9 font-semibold tabular-nums" :class="balance.balance_minor > 0 ? 'text-[var(--danger)]' : ''">
                {{ formatMoney(Math.abs(balance.balance_minor)) }}
              </p>
            </div>
            <UButton :to="payLink" class="h-10 shrink-0 rounded-[10px] px-4 font-semibold">{{ t('pay') }}</UButton>
          </div>
          <p class="mt-1 text-[13px] text-[var(--muted)]">
            {{ t('balanceParts', { opening: formatMoney(balance.opening_balance_minor), accrued: formatMoney(balance.accrued_minor), paid: formatMoney(balance.paid_minor) }) }}
          </p>
        </div>

        <AppCardFields :rows="fields" :edit-to="editLink" />

        <AppSectionHead :title="t('daysTitle', { month: formatWorkDate(monthFrom, { month: 'long', year: 'numeric' }) })">
          <NuxtLink to="/app/payroll" class="flex h-9 shrink-0 items-center px-2 text-sm text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4">{{ t('timesheet') }}</NuxtLink>
        </AppSectionHead>
        <template v-if="days.length > 0">
          <ul class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
            <li v-for="day in days" :key="day.id">
              <NuxtLink :to="dayLink(day)" class="flex min-h-[52px] items-center gap-3 px-3 py-2 text-[var(--ink)]">
                <UIcon :name="TIMESHEET_STATUS_ICONS[day.status as TimesheetStatus]" class="size-[18px] shrink-0 text-[var(--muted)]" />
                <div class="min-w-0 flex-1">
                  <p class="truncate font-medium">{{ formatWorkDate(day.work_date, { weekday: 'short', day: 'numeric', month: 'short' }) }}</p>
                  <p class="truncate text-[13px] text-[var(--muted)]">{{ dayDetails(day) }}</p>
                </div>
                <div class="flex shrink-0 flex-col items-end">
                  <span class="font-medium tabular-nums">{{ formatMoney(dayPay(day, employee.daily_rate_minor)) }}</span>
                  <span v-if="!day.is_confirmed" class="text-[13px] text-[var(--muted)]">{{ t('notConfirmed') }}</span>
                </div>
              </NuxtLink>
            </li>
          </ul>
          <p class="px-1 text-[13px] leading-snug text-[var(--muted)]">{{ t('monthPay', { amount: formatMoney(monthPay) }) }}</p>
        </template>
        <p v-else class="px-1 text-sm text-[var(--muted)]">{{ t('noDays') }}</p>

        <AppSectionHead :title="t('paymentsTitle')" />
        <template v-if="payments.length > 0">
          <PaymentList :payments="recentPayments" is-party-hidden />
          <p v-if="payments.length > RECENT_LIMIT" class="px-1 text-[13px] leading-snug text-[var(--muted)]">{{ t('recentOnly', { count: RECENT_LIMIT }) }}</p>
        </template>
        <p v-else class="px-1 text-sm text-[var(--muted)]">{{ t('noPayments') }}</p>
      </div>
    </template>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Employee",
    "weOwe": "We owe",
    "advance": "Advance to the employee",
    "pay": "Pay",
    "balanceParts": "At the start {opening}, earned {accrued}, paid {paid}",
    "daysTitle": "Days in {month}",
    "timesheet": "Timesheet",
    "monthPay": "Confirmed salary for the month: {amount}",
    "bonus": "bonus {amount}",
    "notConfirmed": "Not confirmed",
    "noDays": "No days marked this month yet.",
    "paymentsTitle": "Payments",
    "recentOnly": "The latest {count} are shown.",
    "noPayments": "No payments to this employee yet.",
    "archiveHelp": "An archived employee is not offered in the timesheet. The history and the debt stay.",
    "archivedTitle": "Archived on {date}",
    "archivedText": "Not offered in the timesheet. The history and the debt stay.",
    "editTitle": "Edit employee",
    "dailyRate": "Rate",
    "perDay": "{amount} per day",
    "phone": "Phone",
    "notes": "Notes",
    "openingBalance": "Old debt"
  },
  "th": {
    "title": "พนักงาน",
    "weOwe": "เราค้างเขา",
    "advance": "เงินเบิกล่วงหน้าของพนักงาน",
    "pay": "จ่าย",
    "balanceParts": "ยอดเริ่มต้น {opening} ค่าแรง {accrued} จ่ายแล้ว {paid}",
    "daysTitle": "วันใน{month}",
    "timesheet": "ตารางลงเวลา",
    "monthPay": "ค่าแรงที่ยืนยันแล้วของเดือนนี้: {amount}",
    "bonus": "โบนัส {amount}",
    "notConfirmed": "ยังไม่ยืนยัน",
    "noDays": "เดือนนี้ยังไม่มีวันที่ระบุ",
    "paymentsTitle": "รายการเงิน",
    "recentOnly": "แสดง {count} รายการล่าสุด",
    "noPayments": "ยังไม่มีรายการเงินกับพนักงานคนนี้",
    "archiveHelp": "พนักงานที่เก็บถาวรจะไม่แสดงในตารางลงเวลา ประวัติและยอดค้างยังคงอยู่",
    "archivedTitle": "เก็บถาวรเมื่อ {date}",
    "archivedText": "ไม่แสดงในตารางลงเวลา ประวัติและยอดค้างยังคงอยู่",
    "editTitle": "แก้ไขพนักงาน",
    "dailyRate": "ค่าแรง",
    "perDay": "{amount} ต่อวัน",
    "phone": "โทรศัพท์",
    "notes": "หมายเหตุ",
    "openingBalance": "ยอดค้างเก่า"
  },
  "ru": {
    "title": "Сотрудник",
    "weOwe": "Мы должны",
    "advance": "Аванс сотруднику",
    "pay": "Выплатить",
    "balanceParts": "На начало {opening}, заработано {accrued}, выплачено {paid}",
    "daysTitle": "Дни за {month}",
    "timesheet": "Табель",
    "monthPay": "Подтвержденная зарплата за месяц: {amount}",
    "bonus": "премия {amount}",
    "notConfirmed": "Не подтвержден",
    "noDays": "В этом месяце дни пока не отмечены.",
    "paymentsTitle": "Выплаты",
    "recentOnly": "Показаны последние {count}.",
    "noPayments": "Этому сотруднику пока ничего не выплачивали.",
    "archiveHelp": "Сотрудник в архиве не предлагается в табеле. История и долг остаются.",
    "archivedTitle": "В архиве с {date}",
    "archivedText": "Не предлагается в табеле. История и долг остаются.",
    "editTitle": "Изменить сотрудника",
    "dailyRate": "Ставка",
    "perDay": "{amount} в день",
    "phone": "Телефон",
    "notes": "Заметки",
    "openingBalance": "Старый долг"
  }
}
</i18n>
