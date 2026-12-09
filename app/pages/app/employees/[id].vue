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
  <div class="space-y-4">
    <UButton to="/app/employees" color="neutral" variant="link" icon="i-lucide-chevron-left" class="px-0">{{ t('common.back') }}</UButton>

    <p v-if="hasLoaded && !employee" class="text-[var(--muted)]">{{ t('errors.employee_not_found') }}</p>

    <template v-else-if="employee">
      <h1 class="text-2xl font-semibold">{{ employee.name }}</h1>

      <UAlert
        v-if="employee.archived_at"
        color="neutral"
        variant="subtle"
        icon="i-lucide-archive"
        :title="t('archivedTitle', { date: formatDate(employee.archived_at) })"
        :description="t('archivedText')"
      />

      <section v-if="balance" class="space-y-3 rounded-lg border border-[var(--line)] bg-white p-4">
        <div class="flex items-center justify-between gap-3">
          <div>
            <p class="text-sm text-[var(--muted)]">{{ balance.balance_minor < 0 ? t('advance') : t('weOwe') }}</p>
            <p class="text-2xl font-semibold tabular-nums">{{ formatMoney(Math.abs(balance.balance_minor)) }}</p>
          </div>
          <UButton :to="payLink" icon="i-lucide-arrow-up-right">{{ t('pay') }}</UButton>
        </div>
        <p class="text-sm text-[var(--muted)]">
          {{ t('balanceParts', { opening: formatMoney(balance.opening_balance_minor), accrued: formatMoney(balance.accrued_minor), paid: formatMoney(balance.paid_minor) }) }}
        </p>
      </section>

      <section class="rounded-lg border border-[var(--line)] bg-white p-4">
        <EmployeeForm :employee="employee" @saved="onSaved" />
      </section>

      <section class="space-y-3">
        <div class="flex items-center justify-between gap-3">
          <h2 class="font-semibold">{{ t('daysTitle', { month: formatWorkDate(monthFrom, { month: 'long', year: 'numeric' }) }) }}</h2>
          <UButton to="/app/payroll" size="sm" color="neutral" variant="outline" icon="i-lucide-calendar-check">{{ t('timesheet') }}</UButton>
        </div>
        <template v-if="days.length > 0">
          <p class="text-sm text-[var(--muted)]">{{ t('monthPay', { amount: formatMoney(monthPay) }) }}</p>
          <ul class="divide-y divide-[var(--line)] rounded-lg border border-[var(--line)] bg-white">
            <li v-for="day in days" :key="day.id">
              <NuxtLink :to="`/app/payroll/${employee.id}/${day.work_date}`" class="flex items-start gap-3 px-4 py-3 text-[var(--ink)]">
                <UIcon :name="TIMESHEET_STATUS_ICONS[day.status as TimesheetStatus]" class="mt-0.5 size-4 shrink-0 text-[var(--muted)]" />
                <div class="min-w-0 flex-1">
                  <p class="font-medium">{{ formatWorkDate(day.work_date, { weekday: 'short', day: 'numeric', month: 'short' }) }}</p>
                  <p class="text-sm text-[var(--muted)]">{{ dayDetails(day) }}</p>
                </div>
                <div class="flex shrink-0 flex-col items-end gap-1">
                  <span class="font-medium tabular-nums">{{ formatMoney(dayPay(day, employee.daily_rate_minor)) }}</span>
                  <UBadge v-if="!day.is_confirmed" color="warning" variant="subtle">{{ t('notConfirmed') }}</UBadge>
                </div>
                <UIcon name="i-lucide-chevron-right" class="mt-1 size-4 shrink-0 text-[var(--muted)]" />
              </NuxtLink>
            </li>
          </ul>
        </template>
        <p v-else class="text-sm text-[var(--muted)]">{{ t('noDays') }}</p>
      </section>

      <section class="space-y-3">
        <h2 class="font-semibold">{{ t('paymentsTitle') }}</h2>
        <template v-if="payments.length > 0">
          <PaymentList :payments="recentPayments" is-party-hidden />
          <p v-if="payments.length > RECENT_LIMIT" class="text-sm text-[var(--muted)]">{{ t('recentOnly', { count: RECENT_LIMIT }) }}</p>
        </template>
        <p v-else class="text-sm text-[var(--muted)]">{{ t('noPayments') }}</p>
      </section>

      <UButton
        v-if="employee.archived_at"
        color="neutral"
        variant="outline"
        icon="i-lucide-archive-restore"
        :loading="isArchiving"
        @click="setArchived(false)"
      >
        {{ t('common.restore') }}
      </UButton>
      <div v-else class="space-y-1">
        <UButton color="neutral" variant="outline" icon="i-lucide-archive" :loading="isArchiving" @click="setArchived(true)">
          {{ t('common.archive') }}
        </UButton>
        <p class="text-sm text-[var(--muted)]">{{ t('archiveHelp') }}</p>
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
    "archivedText": "Not offered in the timesheet. The history and the debt stay."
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
    "archivedText": "ไม่แสดงในตารางลงเวลา ประวัติและยอดค้างยังคงอยู่"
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
    "archivedText": "Не предлагается в табеле. История и долг остаются."
  }
}
</i18n>
