<script setup lang="ts">
import type { Employee, EmployeeBalance, TimesheetDay, TimesheetStatus } from '~/utils/payroll'

definePageMeta({ layout: 'app' })

interface Cell {
  status: TimesheetStatus
  isConfirmed: boolean
  hasBonus: boolean
  isSaved: boolean
}

interface Selection {
  employee: Employee
  date: string
}

const { t, locale } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const route = useRoute()
const { company } = useAccount()
const { formatWorkDate } = useLocaleDate()
const { formatMoney } = useMoney()

useHead({ title: () => t('title') })

const employees = ref<Employee[]>([])
const days = ref<TimesheetDay[]>([])
const balances = ref<EmployeeBalance[]>([])
const hasLoaded = ref(false)
const isConfirming = ref(false)
const selected = ref<Selection | null>(null)
const isDayOpen = ref(false)

const today = computed(() => todayInTimeZone(company.value?.time_zone ?? 'UTC'))
// Thai short weekday names are too wide for seven columns on a phone.
const weekdayStyle = computed(() => locale.value === 'th' ? 'narrow' : 'short')
const startDate = computed(() => company.value?.tracking_start_on ?? null)
// An old link to one day carries the day instead of the week.
const monday = computed(() => {
  if (isIsoDate(route.query.week)) {
    return weekStart(route.query.week)
  }
  return weekStart(isIsoDate(route.query.day) ? route.query.day : today.value)
})
const dates = computed(() => weekDates(monday.value))
const isCurrentWeek = computed(() => monday.value === weekStart(today.value))
const weekLabel = computed(() => {
  const sunday = addDays(monday.value, 6)
  const isThisYear = sunday.slice(0, 4) === today.value.slice(0, 4)
  const firstDay = formatWorkDate(monday.value, { day: 'numeric', month: 'short' })
  const lastDay = formatWorkDate(sunday, { day: 'numeric', month: 'short', year: isThisYear ? undefined : 'numeric' })
  return `${firstDay} - ${lastDay}`
})
const selectedDay = computed(() => selected.value
  ? savedDays.value.get(`${selected.value.employee.id}|${selected.value.date}`) ?? null
  : null)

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
    return { status: saved.status as TimesheetStatus, isConfirmed: saved.is_confirmed, hasBonus: saved.bonus_minor > 0, isSaved: true }
  }
  const proposed = employee.archived_at ? null : proposedStatus(date)
  return proposed ? { status: proposed, isConfirmed: false, hasBonus: false, isSaved: false } : null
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

// No colors: a confirmed paid day is filled, a confirmed unpaid one is framed, the rest is dashed.
function cellClass(cell: Cell | null, date: string): string {
  if (!cell) {
    return 'border-[var(--line)]'
  }
  if (!cell.isConfirmed) {
    return date > today.value && !cell.isSaved
      ? 'border-transparent text-[var(--faint)]'
      : 'border-dashed border-[var(--faint)] text-[var(--faint)]'
  }
  return isRateStatus(cell.status) || cell.status === OTHER_STATUS
    ? 'border-[var(--fill)] bg-[var(--fill)] text-[var(--ink)]'
    : 'border-[var(--ink)] text-[var(--ink)]'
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

function openDay(employee: Employee, date: string) {
  selected.value = { employee, date }
  isDayOpen.value = true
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
  // An old link to one day opens its window and leaves only the week in the address.
  const linked = employees.value.find(employee => employee.id === route.query.employee)
  if (linked && isIsoDate(route.query.day)) {
    openDay(linked, route.query.day)
    await navigateTo({ query: { week: monday.value } }, { replace: true })
  }
})
</script>

<template>
  <div>
    <AppTopBar :title="t('title')" back-to="/app/more">
      <NuxtLink to="/app/employees" class="flex h-9 shrink-0 items-center px-2 text-sm text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4">
        {{ t('employees') }}
      </NuxtLink>
    </AppTopBar>

    <div class="flex h-10 items-center gap-1">
      <p class="min-w-0 flex-1 truncate px-1 text-[15px] font-medium">{{ weekLabel }}</p>
      <NuxtLink v-if="!isCurrentWeek" :to="{ query: {} }" replace class="shrink-0 px-2 text-sm text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4">
        {{ t('period.thisWeek') }}
      </NuxtLink>
      <NuxtLink :to="{ query: { week: addDays(monday, -7) } }" replace class="flex size-9 shrink-0 items-center justify-center text-[var(--ink)]" :aria-label="t('period.previous')">
        <UIcon name="i-lucide-chevron-left" class="size-5" />
      </NuxtLink>
      <NuxtLink v-if="!isCurrentWeek" :to="{ query: { week: addDays(monday, 7) } }" replace class="flex size-9 shrink-0 items-center justify-center text-[var(--ink)]" :aria-label="t('period.next')">
        <UIcon name="i-lucide-chevron-right" class="size-5" />
      </NuxtLink>
      <span v-else class="flex size-9 shrink-0 items-center justify-center text-[var(--faint)]">
        <UIcon name="i-lucide-chevron-right" class="size-5" />
      </span>
    </div>

    <section v-if="hasLoaded && rows.length === 0" class="rounded-[10px] border border-[var(--line)] bg-white p-3">
      <h2 class="font-semibold">{{ t('emptyTitle') }}</h2>
      <p class="mt-1 text-sm leading-relaxed text-[var(--muted)]">{{ t('emptyText') }}</p>
      <UButton to="/app/employees/new" icon="i-lucide-plus" class="mt-3 h-12 w-full justify-center text-base">{{ t('addEmployee') }}</UButton>
    </section>

    <div v-else-if="hasLoaded" class="space-y-2">
      <div class="overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
        <div class="grid grid-cols-7 gap-1 px-2" aria-hidden="true">
          <div
            v-for="date in dates"
            :key="date"
            class="flex h-[42px] flex-col items-center justify-center border-b-2 text-xs"
            :class="date === today ? 'border-[var(--ink)] text-[var(--ink)]' : 'border-transparent text-[var(--muted)]'"
          >
            <span class="leading-none">{{ formatWorkDate(date, { weekday: weekdayStyle }) }}</span>
            <span class="mt-1 text-sm leading-none tabular-nums" :class="date === today ? 'font-semibold' : ''">{{ formatWorkDate(date, { day: 'numeric' }) }}</span>
          </div>
        </div>
        <div v-for="row in rows" :key="row.employee.id" class="border-t border-[var(--line)] pt-1.5 pb-2">
          <div class="flex items-baseline gap-3 px-3 pb-1">
            <NuxtLink :to="`/app/employees/${row.employee.id}`" class="min-w-0 flex-1 truncate text-[15px] font-medium text-[var(--ink)]">{{ row.employee.name }}</NuxtLink>
            <span class="shrink-0 text-[13px] text-[var(--muted)] tabular-nums">{{ formatMoney(row.weekPay) }}</span>
          </div>
          <div class="grid grid-cols-7 gap-1 px-2">
            <button
              v-for="date in dates"
              :key="date"
              type="button"
              class="relative flex h-11 items-center justify-center rounded-lg border"
              :class="cellClass(cellOf(row.employee, date), date)"
              :aria-label="cellLabel(row.employee, date, cellOf(row.employee, date))"
              @click="openDay(row.employee, date)"
            >
              <template v-if="cellOf(row.employee, date)">
                <UIcon :name="TIMESHEET_STATUS_ICONS[cellOf(row.employee, date)!.status]" class="size-[19px]" />
                <span v-if="cellOf(row.employee, date)!.hasBonus" class="absolute top-px right-1 text-xs leading-none font-semibold">+</span>
              </template>
            </button>
          </div>
        </div>
      </div>

      <ul class="flex flex-wrap gap-x-3 gap-y-0.5 px-1 text-xs text-[var(--muted)]">
        <li v-for="status in TIMESHEET_STATUSES" :key="status" class="flex items-center gap-1">
          <UIcon :name="TIMESHEET_STATUS_ICONS[status]" class="size-3.5" />
          {{ t(`timesheetStatuses.${status}`) }}
        </li>
      </ul>
      <p class="px-1 text-[13px] leading-snug text-[var(--muted)]">{{ t('hint') }}</p>
      <p v-if="startDate && monday < startDate" class="px-1 text-[13px] leading-snug text-[var(--muted)]">
        {{ t('beforeStart', { date: formatWorkDate(startDate, { day: 'numeric', month: 'short', year: 'numeric' }) }) }}
      </p>

      <div class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
        <div class="flex min-h-12 items-center gap-2 px-3">
          <span class="min-w-0 flex-1">{{ t('weekPay') }}</span>
          <span class="shrink-0 text-lg font-semibold tabular-nums">{{ formatMoney(weekPay) }}</span>
        </div>
        <p v-if="namesWithoutRate.length > 0" class="px-3 py-2 text-[13px] text-[var(--danger)]">{{ t('noRate', { names: namesWithoutRate.join(', ') }) }}</p>
        <template v-if="pendingCells.length > 0">
          <div class="flex min-h-12 items-center gap-2 px-3">
            <span class="min-w-0 flex-1">{{ t('pending') }}</span>
            <span class="shrink-0 font-semibold tabular-nums">{{ pendingCells.length }}</span>
          </div>
          <div class="p-2">
            <UButton
              icon="i-lucide-check-check"
              class="h-12 w-full justify-center rounded-[10px] text-base font-semibold"
              :loading="isConfirming"
              :disabled="namesWithoutRate.length > 0"
              @click="confirmWeek"
            >
              {{ t('confirmWeek') }}
            </UButton>
          </div>
        </template>
        <div v-else class="flex min-h-12 items-center gap-2 px-3 text-sm text-[var(--muted)]">
          <span class="min-w-0 flex-1">{{ t('allConfirmed') }}</span>
          <UIcon name="i-lucide-check-check" class="size-5 shrink-0" />
        </div>
      </div>

      <h2 class="px-1 pt-1 text-xs text-[var(--muted)]">{{ t('payTitle') }}</h2>
      <ul class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
        <li v-for="row in rows" :key="row.employee.id" class="flex min-h-[54px] items-center gap-3 py-1.5 pr-2 pl-3">
          <div class="min-w-0 flex-1">
            <p class="truncate font-medium">{{ row.employee.name }}</p>
            <p class="text-[13px] text-[var(--muted)] tabular-nums">
              {{ row.balance < 0 ? t('advance', { amount: formatMoney(-row.balance) }) : t('weOwe', { amount: formatMoney(row.balance) }) }}
            </p>
          </div>
          <NuxtLink :to="payLink(row)" class="flex h-9 shrink-0 items-center rounded-lg border border-[var(--line)] bg-white px-3 text-sm font-medium text-[var(--ink)]">
            {{ t('pay') }}
          </NuxtLink>
        </li>
      </ul>
    </div>

    <TimesheetDaySheet
      v-model:open="isDayOpen"
      :employee="selected?.employee ?? null"
      :date="selected?.date ?? today"
      :day="selectedDay"
      @saved="loadWeek"
    />
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Timesheet",
    "employees": "Employees",
    "emptyTitle": "Start with your employees",
    "emptyText": "Add each worker with a daily rate. The week then opens filled in: Monday to Saturday as worked. You only correct the exceptions and confirm.",
    "addEmployee": "Add employee",
    "confirmed": "confirmed",
    "notConfirmed": "not confirmed",
    "empty": "not marked",
    "hint": "Days with a dashed frame are not confirmed yet and are not counted. Tap a day to change it, add a bonus or confirm it alone.",
    "beforeStart": "Days before {date}, the start of tracking, do not add to the debt: they are inside the old debt of the employee.",
    "weekPay": "Confirmed for the week",
    "pending": "Days to confirm",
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
    "emptyTitle": "เริ่มจากพนักงานของคุณ",
    "emptyText": "เพิ่มพนักงานแต่ละคนพร้อมค่าแรงรายวัน สัปดาห์จะเปิดมาพร้อมข้อมูล: จันทร์ถึงเสาร์เป็นวันทำงาน คุณแก้เฉพาะวันที่ต่างออกไปแล้วยืนยัน",
    "addEmployee": "เพิ่มพนักงาน",
    "confirmed": "ยืนยันแล้ว",
    "notConfirmed": "ยังไม่ยืนยัน",
    "empty": "ยังไม่ได้ระบุ",
    "hint": "วันที่มีกรอบเส้นประยังไม่ได้ยืนยันและยังไม่นับรวม แตะที่วันเพื่อแก้ไข เพิ่มโบนัส หรือยืนยันเฉพาะวันนั้น",
    "beforeStart": "วันก่อน {date} ซึ่งเป็นวันเริ่มบันทึก ไม่เพิ่มยอดค้าง เพราะรวมอยู่ในยอดค้างเดิมของพนักงานแล้ว",
    "weekPay": "ยืนยันแล้วในสัปดาห์นี้",
    "pending": "วันที่รอยืนยัน",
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
    "emptyTitle": "Начните с сотрудников",
    "emptyText": "Добавьте каждого работника с дневной ставкой. После этого неделя открывается уже заполненной: с понедельника по субботу стоит \"Работал\". Вы правите только исключения и подтверждаете.",
    "addEmployee": "Добавить сотрудника",
    "confirmed": "подтверждено",
    "notConfirmed": "не подтверждено",
    "empty": "не отмечено",
    "hint": "Дни с пунктирной рамкой еще не подтверждены и не считаются. Нажмите на день, чтобы изменить его, добавить премию или подтвердить отдельно.",
    "beforeStart": "Дни до {date}, начала учета, не увеличивают долг: они уже внутри старого долга сотрудника.",
    "weekPay": "Подтверждено за неделю",
    "pending": "Дней к подтверждению",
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
