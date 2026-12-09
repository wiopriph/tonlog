<script setup lang="ts">
import type { Employee, EmployeeBalance, TimesheetDay, TimesheetStatus } from '~/utils/payroll'

definePageMeta({ layout: 'app' })

interface Cell {
  status: TimesheetStatus
  isConfirmed: boolean
  hasBonus: boolean
}

const { t, locale } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const route = useRoute()
const { company } = useAccount()
const { formatWorkDate } = useLocaleDate()
const { formatMoney } = useMoney()

useHead({ title: () => t('title') })

const scroller = useTemplateRef('scroller')
const employees = ref<Employee[]>([])
const days = ref<TimesheetDay[]>([])
const balances = ref<EmployeeBalance[]>([])
const hasLoaded = ref(false)
const isConfirming = ref(false)

const today = computed(() => todayInTimeZone(company.value?.time_zone ?? 'UTC'))
// Thai short weekday names are too wide for seven columns on a phone.
const weekdayStyle = computed(() => locale.value === 'th' ? 'narrow' : 'short')
const startDate = computed(() => company.value?.tracking_start_on ?? null)
const monday = computed(() => weekStart(isIsoDate(route.query.week) ? route.query.week : today.value))
const dates = computed(() => weekDates(monday.value))
const isCurrentWeek = computed(() => monday.value === weekStart(today.value))
const weekLabel = computed(() => {
  const firstDay = formatWorkDate(monday.value, { day: 'numeric', month: 'short' })
  const lastDay = formatWorkDate(addDays(monday.value, 6), { day: 'numeric', month: 'short', year: 'numeric' })
  return `${firstDay} - ${lastDay}`
})

const savedDays = computed(() => new Map(days.value.map(day => [`${day.employee_id}|${day.work_date}`, day])))

// Active employees, plus archived ones that still have days in this week.
const rows = computed(() => {
  const markedIds = new Set(days.value.map(day => day.employee_id))
  return employees.value
    .filter(employee => !employee.archived_at || markedIds.has(employee.id))
    .map((employee) => {
      const ownDays = days.value.filter(day => day.employee_id === employee.id)
      return {
        employee,
        weekPay: sumConfirmedPay(ownDays),
        balance: balances.value.find(balance => balance.employee_id === employee.id)?.balance_minor ?? 0,
      }
    })
})

// A saved day, or the proposal for a day nobody has marked yet: Monday to Saturday "worked".
function cellOf(employee: Employee, date: string): Cell | null {
  const saved = savedDays.value.get(`${employee.id}|${date}`)
  if (saved) {
    return { status: saved.status as TimesheetStatus, isConfirmed: saved.is_confirmed, hasBonus: saved.bonus_minor > 0 }
  }
  const proposed = employee.archived_at ? null : proposedStatus(date)
  return proposed ? { status: proposed, isConfirmed: false, hasBonus: false } : null
}

const pendingCells = computed(() => rows.value.flatMap(row => dates.value
  .filter(date => date <= today.value)
  .map(date => ({ employee: row.employee, cell: cellOf(row.employee, date) }))
  .filter(item => item.cell && !item.cell.isConfirmed)))

// A day paid by the rate cannot be confirmed while the employee has no rate.
const namesWithoutRate = computed(() => [...new Set(pendingCells.value
  .filter(item => !item.employee.daily_rate_minor && item.cell && isRateStatus(item.cell.status))
  .map(item => item.employee.name))])

const weekPay = computed(() => sumConfirmedPay(days.value))

const CELL_COLORS: Record<TimesheetStatus, string> = {
  worked: 'bg-green-100 text-green-800',
  available: 'bg-green-100 text-green-800',
  sick: 'bg-red-100 text-red-800',
  leave: 'bg-amber-100 text-amber-800',
  day_off: 'bg-stone-200 text-stone-700',
  other: 'bg-sky-100 text-sky-800',
}

function cellClass(cell: Cell | null): string {
  if (!cell) {
    return ''
  }
  return cell.isConfirmed ? CELL_COLORS[cell.status] : 'text-[var(--muted)]'
}

function cellLabel(employee: Employee, date: string, cell: Cell | null): string {
  const state = cell ? `${t(`timesheetStatuses.${cell.status}`)}, ${cell.isConfirmed ? t('confirmed') : t('notConfirmed')}` : t('empty')
  return `${employee.name}, ${formatWorkDate(date)}: ${state}`
}

function payLink(row: typeof rows.value[number]) {
  return {
    path: '/app/money/new',
    query: {
      direction: 'out',
      employee: row.employee.id,
      amount: row.balance > 0 ? String(row.balance) : undefined,
      week: monday.value,
    },
  }
}

async function loadWeek() {
  const [daysResult, balancesResult] = await Promise.all([
    supabase.from('timesheet_days').select('*').gte('work_date', monday.value).lte('work_date', addDays(monday.value, 6)),
    supabase.from('employee_balances').select('*'),
  ])
  if (daysResult.error || balancesResult.error) {
    toast.add({ title: t('errors.unknown'), color: 'error' })
    return
  }
  days.value = daysResult.data
  balances.value = balancesResult.data as EmployeeBalance[]
}

async function confirmWeek() {
  isConfirming.value = true
  const { data, error } = await supabase.rpc('confirm_timesheet_week', { p_week_start: monday.value })
  isConfirming.value = false
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  toast.add({ title: t('confirmedToast', { count: data }), color: 'success' })
  await loadWeek()
}

watch(monday, loadWeek)

onMounted(async () => {
  const [employeesResult] = await Promise.all([
    supabase.from('employees').select('*').order('name'),
    loadWeek(),
  ])
  if (employeesResult.error) {
    toast.add({ title: t(errorKey(employeesResult.error)), color: 'error' })
    return
  }
  employees.value = employeesResult.data
  hasLoaded.value = true
  // On a phone only a few days fit, so the table opens on today's column.
  await nextTick()
  scroller.value?.querySelector('[data-today]')?.scrollIntoView({ inline: 'nearest', block: 'nearest' })
})
</script>

<template>
  <div class="space-y-4">
    <UButton to="/app/more" color="neutral" variant="link" icon="i-lucide-chevron-left" class="px-0">{{ t('common.back') }}</UButton>
    <div class="flex items-center justify-between gap-3">
      <h1 class="text-2xl font-semibold">{{ t('title') }}</h1>
      <UButton to="/app/employees" color="neutral" variant="outline" icon="i-lucide-users">{{ t('employees') }}</UButton>
    </div>

    <div class="flex items-center gap-2">
      <UButton
        :to="{ query: { week: addDays(monday, -7) } }"
        color="neutral"
        variant="outline"
        icon="i-lucide-chevron-left"
        :aria-label="t('period.previous')"
      />
      <p class="flex-1 text-center font-medium">{{ weekLabel }}</p>
      <UButton
        :to="{ query: { week: addDays(monday, 7) } }"
        color="neutral"
        variant="outline"
        icon="i-lucide-chevron-right"
        :disabled="isCurrentWeek"
        :aria-label="t('period.next')"
      />
    </div>
    <UButton v-if="!isCurrentWeek" :to="{ query: {} }" color="neutral" variant="link" class="px-0">{{ t('period.thisWeek') }}</UButton>

    <section v-if="hasLoaded && rows.length === 0" class="rounded-lg border border-[var(--line)] bg-white p-4">
      <h2 class="font-semibold">{{ t('emptyTitle') }}</h2>
      <p class="mt-1 text-sm leading-relaxed text-[var(--muted)]">{{ t('emptyText') }}</p>
      <UButton to="/app/employees/new" class="mt-3" icon="i-lucide-plus">{{ t('addEmployee') }}</UButton>
    </section>

    <template v-else-if="hasLoaded">
      <div ref="scroller" class="overflow-x-auto rounded-lg border border-[var(--line)] bg-white">
        <table class="w-full border-separate border-spacing-0 text-sm">
          <thead>
            <tr>
              <th scope="col" class="sticky left-0 z-[1] w-[5.5rem] min-w-[5.5rem] border-b border-[var(--line)] bg-white px-2 py-2 text-left font-medium text-[var(--muted)]">
                {{ t('employee') }}
              </th>
              <th
                v-for="date in dates"
                :key="date"
                scope="col"
                class="min-w-9 border-b border-l border-[var(--line)] px-0.5 py-2 text-center"
                :class="date === today ? 'font-semibold text-[var(--ink)]' : 'font-normal text-[var(--muted)]'"
                :data-today="date === today ? '' : undefined"
              >
                <span class="block text-xs">{{ formatWorkDate(date, { weekday: weekdayStyle }) }}</span>
                <span class="block">{{ formatWorkDate(date, { day: 'numeric' }) }}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in rows" :key="row.employee.id" class="group">
              <th scope="row" class="sticky left-0 z-[1] w-[5.5rem] min-w-[5.5rem] max-w-[5.5rem] border-b border-[var(--line)] bg-white px-2 py-2 text-left group-last:border-b-0">
                <NuxtLink :to="`/app/employees/${row.employee.id}`" class="block truncate font-medium text-[var(--ink)]">{{ row.employee.name }}</NuxtLink>
                <span class="block truncate text-xs font-normal text-[var(--muted)] tabular-nums">{{ formatMoney(row.weekPay) }}</span>
              </th>
              <td v-for="date in dates" :key="date" class="border-b border-l border-[var(--line)] p-0 group-last:border-b-0">
                <NuxtLink
                  :to="`/app/payroll/${row.employee.id}/${date}`"
                  class="flex min-h-12 w-full flex-col items-center justify-center gap-0.5"
                  :class="cellClass(cellOf(row.employee, date))"
                  :aria-label="cellLabel(row.employee, date, cellOf(row.employee, date))"
                >
                  <template v-if="cellOf(row.employee, date)">
                    <UIcon :name="TIMESHEET_STATUS_ICONS[cellOf(row.employee, date)!.status]" class="size-4" />
                    <span v-if="cellOf(row.employee, date)!.hasBonus" class="text-[10px] leading-none font-semibold">+</span>
                  </template>
                </NuxtLink>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <ul class="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--muted)]">
        <li v-for="status in TIMESHEET_STATUSES" :key="status" class="flex items-center gap-1">
          <UIcon :name="TIMESHEET_STATUS_ICONS[status]" class="size-3.5" />
          {{ t(`timesheetStatuses.${status}`) }}
        </li>
      </ul>
      <p class="text-sm leading-relaxed text-[var(--muted)]">{{ t('hint') }}</p>
      <p v-if="startDate && monday < startDate" class="text-sm leading-relaxed text-[var(--muted)]">
        {{ t('beforeStart', { date: formatWorkDate(startDate, { day: 'numeric', month: 'short', year: 'numeric' }) }) }}
      </p>

      <section class="space-y-2 rounded-lg border border-[var(--line)] bg-white p-4">
        <div class="flex items-baseline justify-between gap-3">
          <p class="text-sm text-[var(--muted)]">{{ t('weekPay') }}</p>
          <p class="text-lg font-semibold tabular-nums">{{ formatMoney(weekPay) }}</p>
        </div>
        <p v-if="namesWithoutRate.length > 0" class="text-sm text-red-700">{{ t('noRate', { names: namesWithoutRate.join(', ') }) }}</p>
        <template v-if="pendingCells.length > 0">
          <p class="text-sm text-[var(--muted)]">{{ t('pending', { count: pendingCells.length }) }}</p>
          <UButton icon="i-lucide-check-check" :loading="isConfirming" :disabled="namesWithoutRate.length > 0" @click="confirmWeek">
            {{ t('confirmWeek') }}
          </UButton>
        </template>
        <p v-else class="text-sm text-[var(--muted)]">{{ t('allConfirmed') }}</p>
      </section>

      <section class="space-y-2">
        <h2 class="font-semibold">{{ t('payTitle') }}</h2>
        <ul class="divide-y divide-[var(--line)] rounded-lg border border-[var(--line)] bg-white">
          <li v-for="row in rows" :key="row.employee.id" class="flex items-center gap-3 px-4 py-3">
            <div class="min-w-0 flex-1">
              <p class="truncate font-medium">{{ row.employee.name }}</p>
              <p class="text-sm text-[var(--muted)] tabular-nums">
                {{ row.balance < 0 ? t('advance', { amount: formatMoney(-row.balance) }) : t('weOwe', { amount: formatMoney(row.balance) }) }}
              </p>
            </div>
            <UButton :to="payLink(row)" size="sm" :color="row.balance > 0 ? 'primary' : 'neutral'" :variant="row.balance > 0 ? 'solid' : 'outline'">
              {{ t('pay') }}
            </UButton>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Timesheet",
    "employees": "Employees",
    "employee": "Employee",
    "emptyTitle": "Start with your employees",
    "emptyText": "Add each worker with a daily rate. The week then opens filled in: Monday to Saturday as worked. You only correct the exceptions and confirm.",
    "addEmployee": "Add employee",
    "confirmed": "confirmed",
    "notConfirmed": "not confirmed",
    "empty": "not marked",
    "hint": "Grey days are not confirmed yet and are not counted. Tap a day to change it, add a bonus or confirm it alone.",
    "beforeStart": "Days before {date}, the start of tracking, do not add to the debt: they are inside the old debt of the employee.",
    "weekPay": "Salary for the week, confirmed",
    "pending": "Days to confirm: {count}",
    "confirmWeek": "Confirm the week",
    "confirmedToast": "Days confirmed: {count}",
    "allConfirmed": "Every day up to today is confirmed.",
    "noRate": "Set the daily rate first: {names}",
    "payTitle": "Pay",
    "weOwe": "We owe {amount}",
    "advance": "Advance {amount}",
    "pay": "Pay"
  },
  "th": {
    "title": "ตารางลงเวลา",
    "employees": "พนักงาน",
    "employee": "พนักงาน",
    "emptyTitle": "เริ่มจากพนักงานของคุณ",
    "emptyText": "เพิ่มพนักงานแต่ละคนพร้อมค่าแรงรายวัน สัปดาห์จะเปิดมาพร้อมข้อมูล: จันทร์ถึงเสาร์เป็นวันทำงาน คุณแก้เฉพาะวันที่ต่างออกไปแล้วยืนยัน",
    "addEmployee": "เพิ่มพนักงาน",
    "confirmed": "ยืนยันแล้ว",
    "notConfirmed": "ยังไม่ยืนยัน",
    "empty": "ยังไม่ได้ระบุ",
    "hint": "วันที่เป็นสีเทายังไม่ได้ยืนยันและยังไม่นับรวม แตะที่วันเพื่อแก้ไข เพิ่มโบนัส หรือยืนยันเฉพาะวันนั้น",
    "beforeStart": "วันก่อน {date} ซึ่งเป็นวันเริ่มบันทึก ไม่เพิ่มยอดค้าง เพราะรวมอยู่ในยอดค้างเดิมของพนักงานแล้ว",
    "weekPay": "ค่าแรงของสัปดาห์ที่ยืนยันแล้ว",
    "pending": "วันที่ต้องยืนยัน: {count}",
    "confirmWeek": "ยืนยันทั้งสัปดาห์",
    "confirmedToast": "ยืนยันแล้ว {count} วัน",
    "allConfirmed": "ยืนยันครบทุกวันจนถึงวันนี้แล้ว",
    "noRate": "กำหนดค่าแรงรายวันก่อน: {names}",
    "payTitle": "จ่ายเงิน",
    "weOwe": "เราค้างเขา {amount}",
    "advance": "เบิกล่วงหน้า {amount}",
    "pay": "จ่าย"
  },
  "ru": {
    "title": "Табель",
    "employees": "Сотрудники",
    "employee": "Сотрудник",
    "emptyTitle": "Начните с сотрудников",
    "emptyText": "Добавьте каждого работника с дневной ставкой. После этого неделя открывается уже заполненной: с понедельника по субботу стоит \"Работал\". Вы правите только исключения и подтверждаете.",
    "addEmployee": "Добавить сотрудника",
    "confirmed": "подтверждено",
    "notConfirmed": "не подтверждено",
    "empty": "не отмечено",
    "hint": "Серые дни еще не подтверждены и не считаются. Нажмите на день, чтобы изменить его, добавить премию или подтвердить отдельно.",
    "beforeStart": "Дни до {date}, начала учета, не увеличивают долг: они уже внутри старого долга сотрудника.",
    "weekPay": "Зарплата за неделю, подтверждено",
    "pending": "Дней к подтверждению: {count}",
    "confirmWeek": "Подтвердить неделю",
    "confirmedToast": "Подтверждено дней: {count}",
    "allConfirmed": "Все дни до сегодняшнего подтверждены.",
    "noRate": "Сначала укажите дневную ставку: {names}",
    "payTitle": "Выплаты",
    "weOwe": "Мы должны {amount}",
    "advance": "Аванс {amount}",
    "pay": "Выплатить"
  }
}
</i18n>
