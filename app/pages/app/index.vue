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

useHead({ title: () => t('title') })

const summary = ref<DashboardSummary | null>(null)
const hasMachines = ref(true)

// Lists opened from a number keep the period shown here.
const periodQuery = computed(() => ({ period: route.query.period, from: route.query.from }))

const expensesMinor = computed(() => summary.value ? summary.value.purchases_minor + summary.value.salary_minor : 0)
const resultMinor = computed(() => summary.value ? summary.value.charged_minor - expensesMinor.value : 0)
// A company without employees does not see an empty salary row.
const hasSalary = computed(() => Boolean(summary.value && (summary.value.salary_minor > 0 || summary.value.debts?.has_staff)))

// The timesheet is a week screen: the row opens the last week of the period that has already begun.
const salaryLink = computed<RouteLocationRaw>(() => ({
  path: '/app/payroll',
  query: { week: weekStart(to.value < today.value ? to.value : today.value) },
}))
const debtsLink = computed<RouteLocationRaw>(() => ({
  path: '/app/debts',
  query: { on: isCurrent.value ? undefined : summary.value?.as_of },
}))

// The year is named only when it is not the current one, so the row stays on one line.
const asOfLabel = computed(() => {
  if (!summary.value) {
    return ''
  }
  const isThisYear = summary.value.as_of.slice(0, 4) === today.value.slice(0, 4)
  return formatWorkDate(summary.value.as_of, { day: 'numeric', month: 'short', year: isThisYear ? undefined : 'numeric' })
})
const startLabel = computed(() => summary.value?.tracking_start_on
  ? formatWorkDate(summary.value.tracking_start_on, { day: 'numeric', month: 'short', year: 'numeric' })
  : '')

const moneyHint = computed(() => {
  if (!summary.value) {
    return ''
  }
  if (!summary.value.is_tracked) {
    return t('beforeStart', { date: startLabel.value })
  }
  return t('moneyFlow', { received: formatMoney(summary.value.money.in_minor), paid: formatMoney(summary.value.money.out_minor) })
})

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

// Expenses are shown with a minus: the rows under the result add up to it.
function spent(amountMinor: number): string {
  return formatMoney(amountMinor > 0 ? -amountMinor : 0)
}

async function loadSummary() {
  const { data, error } = await supabase.rpc('dashboard_summary', { p_from: from.value, p_to: to.value })
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  summary.value = data as unknown as DashboardSummary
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
  <div>
    <AppTopBar :title="t('title')">
      <DashboardAddMenu v-if="summary && hasMachines" />
    </AppTopBar>

    <section v-if="summary && !hasMachines" class="rounded-[10px] border border-[var(--line)] bg-white p-3">
      <h2 class="font-semibold">{{ t('startTitle') }}</h2>
      <p class="mt-1 text-sm leading-relaxed text-[var(--muted)]">{{ t('startText') }}</p>
      <UButton to="/app/equipment/new" icon="i-lucide-plus" class="mt-3 h-12 w-full justify-center text-base">{{ t('addMachine') }}</UButton>
    </section>

    <template v-else-if="summary">
      <PeriodNav />

      <div class="mt-1 space-y-2">
        <div class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
          <div class="px-3 pt-2 pb-3">
            <p class="text-sm text-[var(--muted)]">{{ t('resultTitle') }}</p>
            <p class="text-[34px] leading-10 font-semibold tabular-nums" :class="resultMinor < 0 ? 'text-[var(--danger)]' : ''">{{ formatMoney(resultMinor) }}</p>
          </div>
          <AppSumRow :label="t('charged')" :value="formatMoney(summary.charged_minor)" :to="{ path: '/app/charges', query: periodQuery }" />
          <AppSumRow
            :label="t('purchases')"
            :hint="summary.fuel_liters > 0 ? t('fuelBought', { liters: formatLiters(summary.fuel_liters) }) : undefined"
            :value="spent(summary.purchases_minor)"
            :to="{ path: '/app/expenses', query: periodQuery }"
          />
          <AppSumRow v-if="hasSalary" :label="t('salary')" :hint="t('salaryHelp')" :value="spent(summary.salary_minor)" :to="salaryLink" />
        </div>
        <p class="px-1 text-[13px] text-[var(--muted)]">{{ t('resultHelp') }}</p>

        <DashboardTasks :tasks="summary.tasks" />

        <div class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
          <AppSumRow
            :label="isCurrent ? t('moneyToday') : t('moneyOn', { date: asOfLabel })"
            :hint="moneyHint"
            :value="summary.money.balance_minor !== null ? formatMoney(summary.money.balance_minor) : t('moneyNotSet')"
            :to="{ path: '/app/money', query: periodQuery }"
          />
          <AppSumRow
            v-for="line in debtLines"
            :key="line.key"
            :label="t(`debts.${line.key}`)"
            :hint="line.advancesMinor > 0 ? t(`advances.${line.key}`, { amount: formatMoney(line.advancesMinor) }) : undefined"
            :value="formatMoney(line.amountMinor)"
            :to="debtsLink"
          />
        </div>

        <DashboardMachines
          :title="t('machines')"
          :machines="summary.machines"
          :charged-shared-minor="summary.charged_shared_minor"
          :purchases-shared-minor="summary.purchases_shared_minor"
          :salary-minor="summary.salary_minor"
          :charged-minor="summary.charged_minor"
          :expenses-minor="expensesMinor"
          :period-query="periodQuery"
          :salary-link="salaryLink"
        />
        <p class="px-1 text-[13px] text-[var(--muted)]">{{ t('machinesHelp') }}</p>
      </div>
    </template>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Home",
    "startTitle": "Start with your machines",
    "startText": "Add each machine with the nickname your team uses. Then enter its work and expenses, and this page will show the totals.",
    "addMachine": "Add machine",
    "resultTitle": "Result for the period",
    "charged": "Charged to clients",
    "purchases": "Purchases and bills",
    "fuelBought": "Fuel bought: {liters}",
    "salary": "Salary",
    "salaryHelp": "Confirmed days of the timesheet.",
    "resultHelp": "Taxes, wear of the machines and buying machines are not in the result.",
    "moneyToday": "Company money today",
    "moneyOn": "Company money on {date}",
    "moneyNotSet": "Not set",
    "beforeStart": "Money and debts are counted from {date}.",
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
    "machinesHelp": "A day without work is a day of downtime. Tap a machine to see its records.",
    "moneyFlow": "In the period: received {received}, paid {paid}"
  },
  "th": {
    "title": "หน้าหลัก",
    "startTitle": "เริ่มจากเครื่องจักรของคุณ",
    "startText": "เพิ่มเครื่องจักรแต่ละคันด้วยชื่อเล่นที่ทีมใช้ แล้วบันทึกงานและค่าใช้จ่าย หน้านี้จะแสดงยอดรวม",
    "addMachine": "เพิ่มเครื่องจักร",
    "resultTitle": "ผลลัพธ์ในช่วงนี้",
    "charged": "เรียกเก็บจากลูกค้า",
    "purchases": "ซื้อและบิล",
    "fuelBought": "น้ำมันที่ซื้อ: {liters}",
    "salary": "ค่าแรง",
    "salaryHelp": "วันที่ยืนยันแล้วในตารางลงเวลา",
    "resultHelp": "ผลลัพธ์ยังไม่รวมภาษี ค่าเสื่อมของเครื่องจักร และการซื้อเครื่องจักร",
    "moneyToday": "เงินของบริษัทวันนี้",
    "moneyOn": "เงินของบริษัท ณ วันที่ {date}",
    "moneyNotSet": "ยังไม่ได้กำหนด",
    "beforeStart": "เงินและยอดค้างนับตั้งแต่วันที่ {date}",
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
    "machinesHelp": "วันที่ไม่มีงานคือวันที่เครื่องจักรหยุด แตะเครื่องจักรเพื่อดูรายการ",
    "moneyFlow": "ในช่วงนี้: รับ {received} จ่าย {paid}"
  },
  "ru": {
    "title": "Главная",
    "startTitle": "Начните с техники",
    "startText": "Добавьте каждую машину под названием, которым ее зовет команда. Потом вносите ее работу и расходы, и на этой странице появятся итоги.",
    "addMachine": "Добавить машину",
    "resultTitle": "Результат за период",
    "charged": "Начислено клиентам",
    "purchases": "Покупки и счета",
    "fuelBought": "Куплено топлива: {liters}",
    "salary": "Зарплата",
    "salaryHelp": "Подтвержденные дни табеля.",
    "resultHelp": "Налоги, износ техники и покупка техники в результат не входят.",
    "moneyToday": "Деньги компании сегодня",
    "moneyOn": "Деньги компании на {date}",
    "moneyNotSet": "Не указано",
    "beforeStart": "Деньги и долги считаются с {date}.",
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
    "machinesHelp": "День без работы - это день простоя. Нажмите на машину, чтобы увидеть ее записи.",
    "moneyFlow": "За период: получено {received}, выплачено {paid}"
  }
}
</i18n>
