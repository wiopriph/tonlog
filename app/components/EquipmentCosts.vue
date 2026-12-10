<script setup lang="ts">
import type { Equipment } from '~/utils/equipment'
import type { Expense, Repair } from '~/utils/expenses'

// Machine card: costs and work days of the chosen period, and every repair of the machine.
const props = defineProps<{ machine: Equipment }>()

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const route = useRoute()
const { from, to } = usePeriod()
const { formatMoney, formatLiters } = useMoney()

const expenses = ref<Expense[]>([])
const workDays = ref(0)
const repairs = ref<Repair[]>([])
const repairCosts = ref<Record<string, number>>({})

const total = computed(() => sumExpenses(expenses.value))
const repairsTotal = computed(() => sumExpenses(expenses.value.filter(expense => expense.repair_id)))
const fuelExpenses = computed(() => expenses.value.filter(expense => expense.category === FUEL_CATEGORY))
const fuelTotal = computed(() => sumExpenses(fuelExpenses.value))
const fuelLiters = computed(() => sumLiters(fuelExpenses.value))
const listLink = computed(() => ({
  path: '/app/expenses',
  query: { equipment: props.machine.id, period: route.query.period, from: route.query.from },
}))

const cells = computed(() => [
  { key: 'expenses', text: formatMoney(total.value) },
  { key: 'perWorkDay', text: workDays.value > 0 ? formatMoney(Math.round(total.value / workDays.value)) : '-' },
  { key: 'repairsPart', text: formatMoney(repairsTotal.value) },
  { key: 'fuelPart', text: [formatMoney(fuelTotal.value), fuelLiters.value > 0 ? formatLiters(fuelLiters.value) : null].filter(Boolean).join(' · ') },
])

async function loadPeriod() {
  const [expensesResult, workResult] = await Promise.all([
    supabase.from('expenses').select('*').eq('equipment_id', props.machine.id).gte('expense_date', from.value).lte('expense_date', to.value),
    supabase
      .from('work_entries')
      .select('work_date')
      .eq('equipment_id', props.machine.id)
      .eq('needs_review', false)
      .gte('work_date', from.value)
      .lte('work_date', to.value),
  ])
  if (expensesResult.error || workResult.error) {
    toast.add({ title: t('errors.unknown'), color: 'error' })
    return
  }
  expenses.value = expensesResult.data
  workDays.value = new Set(workResult.data.map(entry => entry.work_date)).size
}

async function loadRepairs() {
  const { data, error } = await supabase
    .from('repairs')
    .select('*, expenses(amount_minor, needs_review)')
    .eq('equipment_id', props.machine.id)
    .order('started_on', { ascending: false })
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  repairs.value = data.map(({ expenses: _linked, ...repair }) => repair)
  repairCosts.value = Object.fromEntries(data.map(repair => [repair.id, sumExpenses(repair.expenses)]))
}

watch([from, to], loadPeriod)

onMounted(() => {
  loadPeriod()
  loadRepairs()
})
</script>

<template>
  <AppSectionHead :title="t('title')" />
  <PeriodNav />
  <dl class="grid grid-cols-2 overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
    <div
      v-for="(cell, index) in cells"
      :key="cell.key"
      class="border-[var(--line)] px-3 py-2"
      :class="[index % 2 === 0 ? 'border-r' : '', index < 2 ? 'border-b' : '']"
    >
      <dt class="text-[13px] text-[var(--muted)]">{{ t(cell.key) }}</dt>
      <dd class="font-medium tabular-nums">{{ cell.text }}</dd>
    </div>
  </dl>
  <p class="px-1 text-[13px] leading-snug text-[var(--muted)]">
    {{ t('workDays', { count: workDays }) }}
    <template v-if="expenses.length > 0">
      ·
      <NuxtLink :to="listLink" class="text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4">{{ t('showExpenses') }}</NuxtLink>
    </template>
  </p>

  <AppSectionHead :title="t('repairs')" :add-to="machine.archived_at ? undefined : { path: '/app/repairs/new', query: { equipment: machine.id } }" />
  <RepairList v-if="repairs.length > 0" :repairs="repairs" :costs="repairCosts" />
  <p v-else class="px-1 text-sm text-[var(--muted)]">{{ t('noRepairs') }}</p>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Costs",
    "expenses": "Expenses",
    "perWorkDay": "Per day of work",
    "workDays": "Days with work: {count}",
    "repairsPart": "Of that, repairs",
    "fuelPart": "Of that, fuel",
    "showExpenses": "Show these expenses",
    "repairs": "Repairs",
    "noRepairs": "No repairs recorded."
  },
  "th": {
    "title": "ต้นทุน",
    "expenses": "ค่าใช้จ่าย",
    "perWorkDay": "ต่อวันทำงาน",
    "workDays": "วันที่มีงาน: {count}",
    "repairsPart": "ในจำนวนนี้เป็นค่าซ่อม",
    "fuelPart": "ในจำนวนนี้เป็นค่าน้ำมัน",
    "showExpenses": "ดูค่าใช้จ่ายเหล่านี้",
    "repairs": "งานซ่อม",
    "noRepairs": "ยังไม่มีงานซ่อม"
  },
  "ru": {
    "title": "Затраты",
    "expenses": "Расходы",
    "perWorkDay": "На день работы",
    "workDays": "Дни с работой: {count}",
    "repairsPart": "Из них ремонты",
    "fuelPart": "Из них топливо",
    "showExpenses": "Показать эти расходы",
    "repairs": "Ремонты",
    "noRepairs": "Ремонтов пока нет."
  }
}
</i18n>
