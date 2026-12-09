<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'
import type { DashboardSummary } from '~/utils/dashboard'

definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const route = useRoute()
const { from, to, today, isCurrent } = usePeriod()
const { formatMoney, formatLiters } = useMoney()
const { formatWorkDate } = useLocaleDate()
const { pendingReceipt } = useAttachments()

useHead({ title: () => t('title') })

const summary = ref<DashboardSummary | null>(null)
const hasMachines = ref(true)

// Lists opened from a number keep the period shown here.
const periodQuery = computed(() => ({ period: route.query.period, from: route.query.from }))

const expensesMinor = computed(() => summary.value ? summary.value.purchases_minor + summary.value.salary_minor : 0)
const resultMinor = computed(() => summary.value ? summary.value.charged_minor - expensesMinor.value : 0)
// A company without employees does not see an empty salary row.
const hasSalary = computed(() => Boolean(summary.value && (summary.value.salary_minor > 0 || summary.value.debts?.has_staff)))
const changeMinor = computed(() => summary.value ? summary.value.money.in_minor - summary.value.money.out_minor : 0)

// The timesheet is a week screen: the row opens the last week of the period that has already begun.
const salaryLink = computed<RouteLocationRaw>(() => ({
  path: '/app/payroll',
  query: { week: weekStart(to.value < today.value ? to.value : today.value) },
}))
const debtsLink = computed<RouteLocationRaw>(() => ({
  path: '/app/debts',
  query: { on: isCurrent.value ? undefined : summary.value?.as_of },
}))

const asOfLabel = computed(() => summary.value ? formatWorkDate(summary.value.as_of, { day: 'numeric', month: 'short', year: 'numeric' }) : '')
const startLabel = computed(() => summary.value?.tracking_start_on
  ? formatWorkDate(summary.value.tracking_start_on, { day: 'numeric', month: 'short', year: 'numeric' })
  : '')

const debtLines = computed(() => {
  const debts = summary.value?.debts
  if (!debts) {
    return []
  }
  return [
    { key: 'receivable', amountMinor: debts.receivable_minor, advancesMinor: debts.receivable_advances_minor },
    { key: 'payable', amountMinor: debts.payable_minor, advancesMinor: debts.payable_advances_minor },
    // Shown once the company has employees, so a company without staff keeps two lines.
    ...(debts.has_staff ? [{ key: 'staff', amountMinor: debts.staff_minor, advancesMinor: debts.staff_advances_minor }] : []),
  ]
})

function signed(amountMinor: number): string {
  return `${amountMinor > 0 ? '+' : ''}${formatMoney(amountMinor)}`
}

async function loadSummary() {
  const { data, error } = await supabase.rpc('dashboard_summary', { p_from: from.value, p_to: to.value })
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  summary.value = data as unknown as DashboardSummary
}

function onReceipt(files: File[]) {
  pendingReceipt.value = files[0] ?? null
  navigateTo('/app/expenses/new')
}

watch([from, to], loadSummary)

onMounted(async () => {
  const [machinesResult] = await Promise.all([
    supabase.from('equipment').select('id', { count: 'exact', head: true }),
    loadSummary(),
  ])
  hasMachines.value = (machinesResult.count ?? 0) > 0
})
</script>

<template>
  <div class="space-y-4">
    <h1 class="text-2xl font-semibold">{{ t('title') }}</h1>

    <section v-if="summary && !hasMachines" class="rounded-lg border border-[var(--line)] bg-white p-4">
      <h2 class="font-semibold">{{ t('startTitle') }}</h2>
      <p class="mt-1 text-sm leading-relaxed text-[var(--muted)]">{{ t('startText') }}</p>
      <UButton to="/app/equipment/new" class="mt-3" icon="i-lucide-plus">{{ t('addMachine') }}</UButton>
    </section>

    <template v-else-if="summary">
      <DashboardTasks :tasks="summary.tasks" />

      <PeriodNav />

      <section class="space-y-2">
        <h2 class="font-semibold">{{ t('resultTitle') }}</h2>
        <div class="divide-y divide-[var(--line)] rounded-lg border border-[var(--line)] bg-white">
          <NuxtLink :to="{ path: '/app/charges', query: periodQuery }" class="flex items-center gap-3 px-4 py-3 text-[var(--ink)]">
            <p class="min-w-0 flex-1">{{ t('charged') }}</p>
            <p class="shrink-0 text-lg font-semibold tabular-nums">{{ formatMoney(summary.charged_minor) }}</p>
            <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-[var(--muted)]" />
          </NuxtLink>
          <NuxtLink :to="{ path: '/app/expenses', query: periodQuery }" class="flex items-center gap-3 px-4 py-3 text-[var(--ink)]">
            <div class="min-w-0 flex-1">
              <p>{{ t('purchases') }}</p>
              <p v-if="summary.fuel_liters > 0" class="text-sm text-[var(--muted)]">{{ t('fuelBought', { liters: formatLiters(summary.fuel_liters) }) }}</p>
            </div>
            <p class="shrink-0 text-lg font-semibold tabular-nums">{{ formatMoney(summary.purchases_minor) }}</p>
            <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-[var(--muted)]" />
          </NuxtLink>
          <NuxtLink v-if="hasSalary" :to="salaryLink" class="flex items-center gap-3 px-4 py-3 text-[var(--ink)]">
            <div class="min-w-0 flex-1">
              <p>{{ t('salary') }}</p>
              <p class="text-sm text-[var(--muted)]">{{ t('salaryHelp') }}</p>
            </div>
            <p class="shrink-0 text-lg font-semibold tabular-nums">{{ formatMoney(summary.salary_minor) }}</p>
            <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-[var(--muted)]" />
          </NuxtLink>
          <div class="px-4 py-3">
            <div class="flex items-baseline justify-between gap-3">
              <p class="font-semibold">{{ t('result') }}</p>
              <p class="text-2xl font-semibold tabular-nums">{{ formatMoney(resultMinor) }}</p>
            </div>
            <p class="mt-1 text-sm leading-relaxed text-[var(--muted)]">
              {{ t('resultHelp', { charged: formatMoney(summary.charged_minor), expenses: formatMoney(expensesMinor) }) }}
            </p>
          </div>
        </div>
      </section>

      <section class="space-y-2">
        <h2 class="font-semibold">{{ t('moneyTitle') }}</h2>
        <div class="divide-y divide-[var(--line)] rounded-lg border border-[var(--line)] bg-white">
          <NuxtLink :to="{ path: '/app/money', query: periodQuery }" class="flex items-center gap-3 px-4 py-3 text-[var(--ink)]">
            <div class="min-w-0 flex-1">
              <p class="text-sm text-[var(--muted)]">{{ isCurrent ? t('moneyToday') : t('moneyOn', { date: asOfLabel }) }}</p>
              <p v-if="summary.money.balance_minor !== null" class="text-2xl font-semibold tabular-nums">{{ formatMoney(summary.money.balance_minor) }}</p>
              <p v-else class="text-2xl font-semibold">{{ t('moneyNotSet') }}</p>
              <p v-if="!summary.is_tracked" class="text-sm text-[var(--muted)]">{{ t('beforeStart', { date: startLabel }) }}</p>
            </div>
            <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-[var(--muted)]" />
          </NuxtLink>
          <NuxtLink :to="{ path: '/app/money', query: { ...periodQuery, direction: 'in' } }" class="flex items-center gap-3 px-4 py-3 text-[var(--ink)]">
            <p class="min-w-0 flex-1">{{ t('received') }}</p>
            <p class="shrink-0 font-semibold tabular-nums">{{ formatMoney(summary.money.in_minor) }}</p>
            <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-[var(--muted)]" />
          </NuxtLink>
          <NuxtLink :to="{ path: '/app/money', query: { ...periodQuery, direction: 'out' } }" class="flex items-center gap-3 px-4 py-3 text-[var(--ink)]">
            <p class="min-w-0 flex-1">{{ t('paid') }}</p>
            <p class="shrink-0 font-semibold tabular-nums">{{ formatMoney(summary.money.out_minor) }}</p>
            <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-[var(--muted)]" />
          </NuxtLink>
          <div class="flex items-center gap-3 px-4 py-3 pr-11">
            <p class="min-w-0 flex-1">{{ t('change') }}</p>
            <p class="shrink-0 font-semibold tabular-nums">{{ signed(changeMinor) }}</p>
          </div>
        </div>
      </section>

      <section class="space-y-2">
        <h2 class="font-semibold">{{ isCurrent ? t('debtsToday') : t('debtsOn', { date: asOfLabel }) }}</h2>
        <NuxtLink v-if="summary.debts" :to="debtsLink" class="flex items-center gap-3 rounded-lg border border-[var(--line)] bg-white px-4 py-3 text-[var(--ink)]">
          <div class="min-w-0 flex-1 space-y-2">
            <div v-for="line in debtLines" :key="line.key">
              <div class="flex items-baseline justify-between gap-3">
                <p>{{ t(`debts.${line.key}`) }}</p>
                <p class="text-lg font-semibold tabular-nums">{{ formatMoney(line.amountMinor) }}</p>
              </div>
              <p v-if="line.advancesMinor > 0" class="text-sm text-[var(--muted)]">
                {{ t(`advances.${line.key}`, { amount: formatMoney(line.advancesMinor) }) }}
              </p>
            </div>
          </div>
          <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-[var(--muted)]" />
        </NuxtLink>
        <p v-else class="text-sm text-[var(--muted)]">{{ t('beforeStart', { date: startLabel }) }}</p>
      </section>

      <section class="space-y-2">
        <h2 class="font-semibold">{{ t('machines') }}</h2>
        <DashboardMachines
          :machines="summary.machines"
          :charged-shared-minor="summary.charged_shared_minor"
          :purchases-shared-minor="summary.purchases_shared_minor"
          :salary-minor="summary.salary_minor"
          :charged-minor="summary.charged_minor"
          :expenses-minor="expensesMinor"
          :period-query="periodQuery"
          :salary-link="salaryLink"
        />
        <p class="text-sm leading-relaxed text-[var(--muted)]">{{ t('machinesHelp') }}</p>
      </section>

      <section class="flex flex-wrap gap-2">
        <UButton to="/app/work/new" color="neutral" variant="outline" icon="i-lucide-plus">{{ t('addWork') }}</UButton>
        <UButton to="/app/expenses/new" color="neutral" variant="outline" icon="i-lucide-plus">{{ t('addExpense') }}</UButton>
        <FilePickButton is-camera :label="t('photographReceipt')" @picked="onReceipt" />
        <UButton to="/app/money/new" color="neutral" variant="outline" icon="i-lucide-plus">{{ t('addPayment') }}</UButton>
        <UButton to="/app/payroll" color="neutral" variant="outline" icon="i-lucide-calendar-check">{{ t('timesheet') }}</UButton>
      </section>
    </template>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Home",
    "startTitle": "Start with your machines",
    "startText": "Add each machine with the nickname your team uses in the chat. Then enter its work and expenses, and this page will show the totals.",
    "addMachine": "Add machine",
    "resultTitle": "Result for the period",
    "charged": "Charged to clients",
    "purchases": "Purchases and bills",
    "fuelBought": "Fuel bought: {liters}",
    "salary": "Salary",
    "salaryHelp": "Confirmed days of the timesheet.",
    "result": "Result",
    "resultHelp": "Result after recorded expenses: {charged} charged minus {expenses} spent. Taxes, wear of the machines and buying machines are not in it.",
    "moneyTitle": "Money",
    "moneyToday": "Company money today",
    "moneyOn": "Company money on {date}",
    "moneyNotSet": "Not set",
    "beforeStart": "Money and debts are counted from {date}.",
    "received": "Received in the period",
    "paid": "Paid in the period",
    "change": "Change in the period",
    "debtsToday": "Debts today",
    "debtsOn": "Debts on {date}",
    "debts": {
      "receivable": "They owe us",
      "payable": "We owe",
      "staff": "We owe employees"
    },
    "advances": {
      "receivable": "Advances received and not worked off yet: {amount}",
      "payable": "Our advances not used yet: {amount}",
      "staff": "Advances to employees not worked off yet: {amount}"
    },
    "machines": "Machines in the period",
    "machinesHelp": "A day without work is a day of downtime. Tap a sum to see its records.",
    "addWork": "Work",
    "addExpense": "Expense",
    "addPayment": "Payment",
    "timesheet": "Timesheet",
    "photographReceipt": "Photograph receipt"
  },
  "th": {
    "title": "หน้าหลัก",
    "startTitle": "เริ่มจากเครื่องจักรของคุณ",
    "startText": "เพิ่มเครื่องจักรแต่ละคันด้วยชื่อเล่นที่ทีมใช้ในแชต แล้วบันทึกงานและค่าใช้จ่าย หน้านี้จะแสดงยอดรวม",
    "addMachine": "เพิ่มเครื่องจักร",
    "resultTitle": "ผลลัพธ์ในช่วงนี้",
    "charged": "เรียกเก็บจากลูกค้า",
    "purchases": "ซื้อและบิล",
    "fuelBought": "น้ำมันที่ซื้อ: {liters}",
    "salary": "ค่าแรง",
    "salaryHelp": "วันที่ยืนยันแล้วในตารางลงเวลา",
    "result": "ผลลัพธ์",
    "resultHelp": "ผลลัพธ์หลังหักค่าใช้จ่ายที่บันทึกไว้: เรียกเก็บ {charged} ลบค่าใช้จ่าย {expenses} ยังไม่รวมภาษี ค่าเสื่อมของเครื่องจักร และการซื้อเครื่องจักร",
    "moneyTitle": "เงิน",
    "moneyToday": "เงินของบริษัทวันนี้",
    "moneyOn": "เงินของบริษัท ณ วันที่ {date}",
    "moneyNotSet": "ยังไม่ได้กำหนด",
    "beforeStart": "เงินและยอดค้างนับตั้งแต่วันที่ {date}",
    "received": "รับในช่วงนี้",
    "paid": "จ่ายในช่วงนี้",
    "change": "เปลี่ยนแปลงในช่วงนี้",
    "debtsToday": "ยอดค้างวันนี้",
    "debtsOn": "ยอดค้าง ณ วันที่ {date}",
    "debts": {
      "receivable": "เขาค้างเรา",
      "payable": "เราค้างเขา",
      "staff": "เราค้างพนักงาน"
    },
    "advances": {
      "receivable": "เงินล่วงหน้าที่รับมาและยังไม่ได้ทำงาน: {amount}",
      "payable": "เงินล่วงหน้าของเราที่ยังไม่ได้ใช้: {amount}",
      "staff": "เงินเบิกล่วงหน้าของพนักงานที่ยังไม่ได้ทำงาน: {amount}"
    },
    "machines": "เครื่องจักรในช่วงนี้",
    "machinesHelp": "วันที่ไม่มีงานคือวันที่เครื่องจักรหยุด แตะยอดเงินเพื่อดูรายการ",
    "addWork": "งาน",
    "addExpense": "ค่าใช้จ่าย",
    "addPayment": "รายการเงิน",
    "timesheet": "ตารางลงเวลา",
    "photographReceipt": "ถ่ายรูปใบเสร็จ"
  },
  "ru": {
    "title": "Главная",
    "startTitle": "Начните с техники",
    "startText": "Добавьте каждую машину под названием, которым ее зовет команда в чате. Потом вносите ее работу и расходы, и на этой странице появятся итоги.",
    "addMachine": "Добавить машину",
    "resultTitle": "Результат за период",
    "charged": "Начислено клиентам",
    "purchases": "Покупки и счета",
    "fuelBought": "Куплено топлива: {liters}",
    "salary": "Зарплата",
    "salaryHelp": "Подтвержденные дни табеля.",
    "result": "Результат",
    "resultHelp": "Результат после записанных расходов: начислено {charged} минус потрачено {expenses}. Налоги, износ техники и покупка техники сюда не входят.",
    "moneyTitle": "Деньги",
    "moneyToday": "Деньги компании сегодня",
    "moneyOn": "Деньги компании на {date}",
    "moneyNotSet": "Не указано",
    "beforeStart": "Деньги и долги считаются с {date}.",
    "received": "Получено за период",
    "paid": "Выплачено за период",
    "change": "Изменение за период",
    "debtsToday": "Долги сегодня",
    "debtsOn": "Долги на {date}",
    "debts": {
      "receivable": "Нам должны",
      "payable": "Мы должны",
      "staff": "Мы должны сотрудникам"
    },
    "advances": {
      "receivable": "Авансы получены и еще не отработаны: {amount}",
      "payable": "Наши авансы, еще не использованные: {amount}",
      "staff": "Авансы сотрудникам, еще не отработанные: {amount}"
    },
    "machines": "Техника за период",
    "machinesHelp": "День без работы - это день простоя. Нажмите на сумму, чтобы увидеть ее записи.",
    "addWork": "Работа",
    "addExpense": "Расход",
    "addPayment": "Платеж",
    "timesheet": "Табель",
    "photographReceipt": "Сфотографировать чек"
  }
}
</i18n>
