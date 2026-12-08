<script setup lang="ts">
import type { Equipment, WorkEntry } from '~/utils/equipment'
import type { Expense } from '~/utils/expenses'
import type { EmployeeBalance, TimesheetDay } from '~/utils/payroll'
import type { ContactBalance, MoneySummary } from '~/utils/payments'

definePageMeta({ layout: 'app' })

type PeriodWork = Pick<WorkEntry, 'equipment_id' | 'work_date' | 'net_minutes' | 'trip_count'>
type PeriodExpense = Pick<Expense, 'equipment_id' | 'amount_minor' | 'category' | 'repair_id' | 'fuel_liters' | 'needs_review'>
type PeriodSalary = Pick<TimesheetDay, 'amount_minor' | 'bonus_minor' | 'is_confirmed'>

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const route = useRoute()
const { isOwner, company } = useAccount()
const { from, to } = usePeriod()
const { formatMoney, formatLiters } = useMoney()
const { formatDuration, formatTrips } = useWorkFormat()
const { pendingReceipt } = useAttachments()

useHead({ title: () => t('title') })

const machines = ref<Equipment[]>([])
const work = ref<PeriodWork[]>([])
const expenses = ref<PeriodExpense[]>([])
const reviewWorkCount = ref(0)
const reviewWorkDate = ref<string | null>(null)
const reviewExpenseCount = ref(0)
const reviewPaymentCount = ref(0)
const money = ref<MoneySummary | null>(null)
const debts = ref<Pick<ContactBalance, 'receivable_minor' | 'payable_minor'>[]>([])
const salaryDays = ref<PeriodSalary[]>([])
const staffDebts = ref<Pick<EmployeeBalance, 'balance_minor'>[]>([])
const hasLoaded = ref(false)

// Two debts sit side by side; with employees there are three, and they go one under another.
const debtLines = computed(() => [
  { label: t('owedToUs'), amountMinor: owedToUs.value },
  { label: t('weOwe'), amountMinor: weOwe.value },
  ...(hasStaff.value ? [{ label: t('weOweStaff'), amountMinor: weOweStaff.value }] : []),
])

// Lists opened from a number keep the period shown here.
const periodQuery = computed(() => ({ period: route.query.period, from: route.query.from }))

const purchasesTotal = computed(() => sumExpenses(expenses.value))
// Salary is an expense on the day it is earned; paying it out later does not add to expenses.
const salaryTotal = computed(() => sumConfirmedPay(salaryDays.value))
const total = computed(() => purchasesTotal.value + salaryTotal.value)
const sharedExpenses = computed(() => expenses.value.filter(expense => !expense.equipment_id))
const sharedTotal = computed(() => sumExpenses(sharedExpenses.value))
const liters = computed(() => sumLiters(expenses.value))

const balanceToday = computed(() => money.value ? moneyBalance(money.value, money.value.total_minor) : null)
// Advances are negative debts and stay out of both totals.
const owedToUs = computed(() => debts.value.reduce((sum, balance) => sum + Math.max(balance.receivable_minor, 0), 0))
const weOwe = computed(() => debts.value.reduce((sum, balance) => sum + Math.max(balance.payable_minor, 0), 0))
// The salary row opens the last week of the period that has already begun.
const salaryWeek = computed(() => {
  const today = todayInTimeZone(company.value?.time_zone ?? 'UTC')
  return weekStart(to.value < today ? to.value : today)
})
const hasStaff = computed(() => staffDebts.value.length > 0)
const weOweStaff = computed(() => staffDebts.value.reduce((sum, balance) => sum + Math.max(balance.balance_minor, 0), 0))

// Active machines, plus archived ones that have work or expenses in the period.
const rows = computed(() => machines.value
  .map((machine) => {
    const machineWork = work.value.filter(entry => entry.equipment_id === machine.id)
    const machineExpenses = expenses.value.filter(expense => expense.equipment_id === machine.id)
    const workDays = new Set(machineWork.map(entry => entry.work_date)).size
    const expensesTotal = sumExpenses(machineExpenses)
    return {
      machine,
      hasRecords: machineWork.length > 0 || machineExpenses.length > 0,
      workDays,
      minutes: machineWork.reduce((sum, entry) => sum + (entry.net_minutes ?? 0), 0),
      trips: machineWork.reduce((sum, entry) => sum + (entry.trip_count ?? 0), 0),
      expensesTotal,
      repairsTotal: sumExpenses(machineExpenses.filter(expense => expense.repair_id)),
      fuelTotal: sumExpenses(machineExpenses.filter(expense => expense.category === FUEL_CATEGORY)),
      perWorkDay: workDays > 0 ? Math.round(expensesTotal / workDays) : null,
    }
  })
  .filter(row => !row.machine.archived_at || row.hasRecords))

function workSummary(row: typeof rows.value[number]): string {
  const parts = [t('workDays', { count: row.workDays })]
  if (row.minutes > 0) {
    parts.push(formatDuration(row.minutes))
  }
  if (row.trips > 0) {
    parts.push(formatTrips(row.trips))
  }
  return parts.join(' · ')
}

function costSummary(row: typeof rows.value[number]): string {
  const parts = []
  if (row.repairsTotal > 0) {
    parts.push(t('repairsPart', { amount: formatMoney(row.repairsTotal) }))
  }
  if (row.fuelTotal > 0) {
    parts.push(t('fuelPart', { amount: formatMoney(row.fuelTotal) }))
  }
  return parts.join(' · ')
}

async function loadPeriod() {
  // Work marked to clarify stays out of the totals, so it is not loaded at all.
  const [workResult, expensesResult, moneyResult, salaryResult] = await Promise.all([
    supabase
      .from('work_entries')
      .select('equipment_id, work_date, net_minutes, trip_count')
      .eq('needs_review', false)
      .gte('work_date', from.value)
      .lte('work_date', to.value),
    supabase
      .from('expenses')
      .select('equipment_id, amount_minor, category, repair_id, fuel_liters, needs_review')
      .gte('expense_date', from.value)
      .lte('expense_date', to.value),
    supabase.rpc('money_summary', { p_from: from.value, p_to: to.value }).single(),
    supabase
      .from('timesheet_days')
      .select('amount_minor, bonus_minor, is_confirmed')
      .eq('is_confirmed', true)
      .gte('work_date', from.value)
      .lte('work_date', to.value),
  ])
  if (workResult.error || expensesResult.error || moneyResult.error || salaryResult.error) {
    toast.add({ title: t('errors.unknown'), color: 'error' })
    return
  }
  work.value = workResult.data
  expenses.value = expensesResult.data
  money.value = moneyResult.data as MoneySummary
  salaryDays.value = salaryResult.data
  hasLoaded.value = true
}

// Records to clarify are counted for all dates: an old unclear entry must not get lost.
async function loadReview() {
  const [workResult, expensesResult, paymentsResult] = await Promise.all([
    supabase
      .from('work_entries')
      .select('work_date', { count: 'exact' })
      .eq('needs_review', true)
      .order('work_date')
      .limit(1),
    supabase.from('expenses').select('id', { count: 'exact', head: true }).eq('needs_review', true),
    // An expense to clarify is already counted above, so its automatic payment is left out here.
    supabase.from('payments').select('id', { count: 'exact', head: true }).eq('needs_review', true).eq('is_auto', false),
  ])
  reviewWorkCount.value = workResult.count ?? 0
  reviewWorkDate.value = workResult.data?.[0]?.work_date ?? null
  reviewExpenseCount.value = expensesResult.count ?? 0
  reviewPaymentCount.value = paymentsResult.count ?? 0
}

async function loadDebts() {
  const [contactsResult, staffResult] = await Promise.all([
    supabase.from('contact_balances').select('receivable_minor, payable_minor'),
    supabase.from('employee_balances').select('balance_minor'),
  ])
  debts.value = (contactsResult.data ?? []) as Pick<ContactBalance, 'receivable_minor' | 'payable_minor'>[]
  staffDebts.value = (staffResult.data ?? []) as Pick<EmployeeBalance, 'balance_minor'>[]
}

function onReceipt(files: File[]) {
  pendingReceipt.value = files[0] ?? null
  navigateTo('/app/expenses/new')
}

watch([from, to], loadPeriod)

onMounted(async () => {
  const { data, error } = await supabase.from('equipment').select('*').order('name')
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  machines.value = data
  await Promise.all([loadPeriod(), loadReview(), loadDebts()])
})
</script>

<template>
  <div class="space-y-4">
    <h1 class="text-2xl font-semibold">{{ t('title') }}</h1>

    <section v-if="hasLoaded && machines.length === 0" class="rounded-lg border border-[var(--line)] bg-white p-4">
      <h2 class="font-semibold">{{ t('startTitle') }}</h2>
      <p class="mt-1 text-sm leading-relaxed text-[var(--muted)]">{{ t('startText') }}</p>
      <UButton to="/app/equipment/new" class="mt-3" icon="i-lucide-plus">{{ t('addMachine') }}</UButton>
    </section>

    <template v-else-if="hasLoaded">
      <section v-if="reviewWorkCount + reviewExpenseCount + reviewPaymentCount > 0" class="rounded-lg border border-amber-300 bg-amber-50 p-4">
        <h2 class="flex items-center gap-2 font-semibold">
          <UIcon name="i-lucide-pencil" class="size-4" />
          {{ t('reviewTitle') }}
        </h2>
        <p class="mt-1 text-sm text-[var(--muted)]">{{ t('reviewText') }}</p>
        <div class="mt-3 flex flex-wrap gap-2">
          <UButton
            v-if="reviewWorkCount > 0"
            :to="{ path: '/app/work', query: { week: reviewWorkDate ?? undefined } }"
            size="sm"
            color="neutral"
            variant="outline"
          >
            {{ t('reviewWork', { count: reviewWorkCount }) }}
          </UButton>
          <UButton
            v-if="reviewExpenseCount > 0"
            :to="{ path: '/app/expenses', query: { review: '1' } }"
            size="sm"
            color="neutral"
            variant="outline"
          >
            {{ t('reviewExpenses', { count: reviewExpenseCount }) }}
          </UButton>
          <UButton
            v-if="reviewPaymentCount > 0"
            :to="{ path: '/app/money', query: { review: '1' } }"
            size="sm"
            color="neutral"
            variant="outline"
          >
            {{ t('reviewPayments', { count: reviewPaymentCount }) }}
          </UButton>
        </div>
      </section>

      <PeriodNav />

      <section class="rounded-lg border border-[var(--line)] bg-white">
        <NuxtLink :to="{ path: '/app/expenses', query: periodQuery }" class="flex items-center gap-3 p-4 text-[var(--ink)]">
          <div class="min-w-0 flex-1">
            <p class="text-sm text-[var(--muted)]">{{ t('expenses') }}</p>
            <p class="text-2xl font-semibold tabular-nums">{{ formatMoney(total) }}</p>
            <p v-if="salaryTotal > 0" class="text-sm text-[var(--muted)]">
              {{ t('expensesParts', { purchases: formatMoney(purchasesTotal), salary: formatMoney(salaryTotal) }) }}
            </p>
            <p v-if="liters > 0" class="text-sm text-[var(--muted)]">{{ t('fuelBought', { liters: formatLiters(liters) }) }}</p>
          </div>
          <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-[var(--muted)]" />
        </NuxtLink>
      </section>

      <section v-if="money" class="divide-y divide-[var(--line)] rounded-lg border border-[var(--line)] bg-white">
        <NuxtLink :to="{ path: '/app/money', query: periodQuery }" class="flex items-center gap-3 p-4 text-[var(--ink)]">
          <div class="min-w-0 flex-1">
            <p class="text-sm text-[var(--muted)]">{{ t('moneyToday') }}</p>
            <p class="text-2xl font-semibold tabular-nums">{{ balanceToday === null ? t('moneyNotSet') : formatMoney(balanceToday) }}</p>
            <p class="text-sm text-[var(--muted)]">
              {{ t('moneyPeriod', { received: formatMoney(money.in_minor), paid: formatMoney(money.out_minor) }) }}
            </p>
          </div>
          <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-[var(--muted)]" />
        </NuxtLink>
        <NuxtLink to="/app/debts" class="flex items-center gap-3 p-4 text-[var(--ink)]">
          <div class="min-w-0 flex-1" :class="hasStaff ? 'space-y-1.5' : 'grid grid-cols-2 gap-3'">
            <div v-for="line in debtLines" :key="line.label" :class="hasStaff ? 'flex items-baseline justify-between gap-3' : ''">
              <p class="text-sm text-[var(--muted)]">{{ line.label }}</p>
              <p class="text-lg font-semibold tabular-nums">{{ formatMoney(line.amountMinor) }}</p>
            </div>
          </div>
          <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-[var(--muted)]" />
        </NuxtLink>
      </section>

      <section class="space-y-2">
        <h2 class="font-semibold">{{ t('machines') }}</h2>
        <ul class="divide-y divide-[var(--line)] rounded-lg border border-[var(--line)] bg-white">
          <li v-for="row in rows" :key="row.machine.id">
            <NuxtLink :to="{ path: `/app/equipment/${row.machine.id}`, query: periodQuery }" class="flex items-start gap-3 px-4 py-3 text-[var(--ink)]">
              <div class="min-w-0 flex-1">
                <p class="truncate font-medium">{{ row.machine.name }}</p>
                <p class="text-sm text-[var(--muted)]">{{ workSummary(row) }}</p>
                <p v-if="costSummary(row)" class="text-sm text-[var(--muted)]">{{ costSummary(row) }}</p>
              </div>
              <div class="shrink-0 text-right">
                <p class="font-medium tabular-nums">{{ formatMoney(row.expensesTotal) }}</p>
                <p class="text-sm text-[var(--muted)] tabular-nums">
                  {{ row.perWorkDay === null ? t('perDayNone') : t('perDay', { amount: formatMoney(row.perWorkDay) }) }}
                </p>
              </div>
              <UIcon name="i-lucide-chevron-right" class="mt-1 size-4 shrink-0 text-[var(--muted)]" />
            </NuxtLink>
          </li>
          <li>
            <NuxtLink
              :to="{ path: '/app/expenses', query: { ...periodQuery, equipment: 'shared' } }"
              class="flex items-start gap-3 px-4 py-3 text-[var(--ink)]"
            >
              <div class="min-w-0 flex-1">
                <p class="font-medium">{{ t('shared') }}</p>
                <p class="text-sm text-[var(--muted)]">{{ t('sharedHelp') }}</p>
              </div>
              <p class="shrink-0 font-medium tabular-nums">{{ formatMoney(sharedTotal) }}</p>
              <UIcon name="i-lucide-chevron-right" class="mt-1 size-4 shrink-0 text-[var(--muted)]" />
            </NuxtLink>
          </li>
          <li v-if="hasStaff || salaryTotal > 0">
            <NuxtLink :to="{ path: '/app/payroll', query: { week: salaryWeek } }" class="flex items-start gap-3 px-4 py-3 text-[var(--ink)]">
              <div class="min-w-0 flex-1">
                <p class="font-medium">{{ t('salary') }}</p>
                <p class="text-sm text-[var(--muted)]">{{ t('salaryHelp') }}</p>
              </div>
              <p class="shrink-0 font-medium tabular-nums">{{ formatMoney(salaryTotal) }}</p>
              <UIcon name="i-lucide-chevron-right" class="mt-1 size-4 shrink-0 text-[var(--muted)]" />
            </NuxtLink>
          </li>
        </ul>
        <p class="text-sm text-[var(--muted)]">{{ t('machinesHelp') }}</p>
      </section>

      <section class="flex flex-wrap gap-2">
        <UButton to="/app/work/new" color="neutral" variant="outline" icon="i-lucide-plus">{{ t('addWork') }}</UButton>
        <UButton to="/app/expenses/new" color="neutral" variant="outline" icon="i-lucide-plus">{{ t('addExpense') }}</UButton>
        <UButton to="/app/money/new" color="neutral" variant="outline" icon="i-lucide-plus">{{ t('addPayment') }}</UButton>
        <UButton to="/app/payroll" color="neutral" variant="outline" icon="i-lucide-calendar-check">{{ t('timesheet') }}</UButton>
        <FilePickButton is-camera :label="t('photographReceipt')" @picked="onReceipt" />
      </section>
    </template>

    <section v-if="isOwner" class="rounded-lg border border-[var(--line)] bg-white p-4">
      <h2 class="font-semibold">{{ t('inviteTitle') }}</h2>
      <p class="mt-1 text-sm leading-relaxed text-[var(--muted)]">{{ t('inviteText') }}</p>
      <UButton to="/app/members" class="mt-3" color="neutral" variant="outline" icon="i-lucide-user-plus">{{ t('inviteAction') }}</UButton>
    </section>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Home",
    "startTitle": "Start with your machines",
    "startText": "Add each machine with the nickname your team uses in the chat. Then enter its work and expenses, and this page will show the totals.",
    "addMachine": "Add machine",
    "reviewTitle": "To clarify",
    "reviewText": "These records are saved but not counted in the totals yet.",
    "reviewWork": "Work: {count}",
    "reviewExpenses": "Expenses: {count}",
    "reviewPayments": "Payments: {count}",
    "moneyToday": "Company money today",
    "moneyNotSet": "Not set",
    "moneyPeriod": "For the period: received {received}, paid {paid}",
    "owedToUs": "They owe us",
    "weOwe": "We owe",
    "weOweStaff": "We owe employees",
    "addPayment": "Payment",
    "timesheet": "Timesheet",
    "expenses": "Expenses for the period",
    "expensesParts": "Purchases and bills {purchases}, salary {salary}",
    "salary": "Salary",
    "salaryHelp": "Confirmed days of the timesheet.",
    "fuelBought": "Fuel bought: {liters}",
    "machines": "Machines",
    "machinesHelp": "A day without work is a day of downtime. Expenses per day of work show which machine costs the most.",
    "workDays": "Days with work: {count}",
    "repairsPart": "repairs {amount}",
    "fuelPart": "fuel {amount}",
    "perDay": "{amount} per day",
    "perDayNone": "- per day",
    "shared": "Shared expenses",
    "sharedHelp": "Not linked to a machine.",
    "addWork": "Work",
    "addExpense": "Expense",
    "photographReceipt": "Photograph receipt",
    "inviteTitle": "Work together",
    "inviteText": "Invite your partner so you both see the same numbers.",
    "inviteAction": "Invite partner"
  },
  "th": {
    "title": "หน้าหลัก",
    "startTitle": "เริ่มจากเครื่องจักรของคุณ",
    "startText": "เพิ่มเครื่องจักรแต่ละคันด้วยชื่อเล่นที่ทีมใช้ในแชต แล้วบันทึกงานและค่าใช้จ่าย หน้านี้จะแสดงยอดรวม",
    "addMachine": "เพิ่มเครื่องจักร",
    "reviewTitle": "ต้องตรวจสอบ",
    "reviewText": "รายการเหล่านี้บันทึกแล้ว แต่ยังไม่นับรวมในยอด",
    "reviewWork": "งาน: {count}",
    "reviewExpenses": "ค่าใช้จ่าย: {count}",
    "reviewPayments": "รายการเงิน: {count}",
    "moneyToday": "เงินของบริษัทวันนี้",
    "moneyNotSet": "ยังไม่ได้กำหนด",
    "moneyPeriod": "ในช่วงนี้: รับ {received} จ่าย {paid}",
    "owedToUs": "เขาค้างเรา",
    "weOwe": "เราค้างเขา",
    "weOweStaff": "เราค้างพนักงาน",
    "addPayment": "รายการเงิน",
    "timesheet": "ตารางลงเวลา",
    "expenses": "ค่าใช้จ่ายในช่วงนี้",
    "expensesParts": "ซื้อและบิล {purchases} ค่าแรง {salary}",
    "salary": "ค่าแรง",
    "salaryHelp": "วันที่ยืนยันแล้วในตารางลงเวลา",
    "fuelBought": "น้ำมันที่ซื้อ: {liters}",
    "machines": "เครื่องจักร",
    "machinesHelp": "วันที่ไม่มีงานคือวันที่เครื่องจักรหยุด ค่าใช้จ่ายต่อวันทำงานบอกว่าเครื่องจักรคันไหนมีต้นทุนสูงที่สุด",
    "workDays": "วันที่มีงาน: {count}",
    "repairsPart": "ซ่อม {amount}",
    "fuelPart": "น้ำมัน {amount}",
    "perDay": "{amount} ต่อวัน",
    "perDayNone": "- ต่อวัน",
    "shared": "ค่าใช้จ่ายรวม",
    "sharedHelp": "ไม่ได้ระบุเครื่องจักร",
    "addWork": "งาน",
    "addExpense": "ค่าใช้จ่าย",
    "photographReceipt": "ถ่ายรูปใบเสร็จ",
    "inviteTitle": "ทำงานร่วมกัน",
    "inviteText": "เชิญหุ้นส่วนของคุณ เพื่อให้ทั้งสองคนเห็นตัวเลขเดียวกัน",
    "inviteAction": "เชิญหุ้นส่วน"
  }
}
</i18n>
