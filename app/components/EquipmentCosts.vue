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
  <section class="space-y-3">
    <h2 class="font-semibold">{{ t('title') }}</h2>
    <PeriodNav />
    <div class="grid grid-cols-2 gap-3">
      <div class="rounded-lg border border-[var(--line)] bg-white p-3">
        <p class="text-sm text-[var(--muted)]">{{ t('expenses') }}</p>
        <p class="text-lg font-semibold tabular-nums">{{ formatMoney(total) }}</p>
      </div>
      <div class="rounded-lg border border-[var(--line)] bg-white p-3">
        <p class="text-sm text-[var(--muted)]">{{ t('perWorkDay') }}</p>
        <p class="text-lg font-semibold tabular-nums">{{ workDays > 0 ? formatMoney(Math.round(total / workDays)) : '-' }}</p>
        <p class="text-sm text-[var(--muted)]">{{ t('workDays', { count: workDays }) }}</p>
      </div>
      <div class="rounded-lg border border-[var(--line)] bg-white p-3">
        <p class="text-sm text-[var(--muted)]">{{ t('repairsPart') }}</p>
        <p class="text-lg font-semibold tabular-nums">{{ formatMoney(repairsTotal) }}</p>
      </div>
      <div class="rounded-lg border border-[var(--line)] bg-white p-3">
        <p class="text-sm text-[var(--muted)]">{{ t('fuelPart') }}</p>
        <p class="text-lg font-semibold tabular-nums">{{ formatMoney(fuelTotal) }}</p>
        <p v-if="fuelLiters > 0" class="text-sm text-[var(--muted)]">{{ formatLiters(fuelLiters) }}</p>
      </div>
    </div>
    <UButton v-if="expenses.length > 0" :to="listLink" color="neutral" variant="link" class="px-0">{{ t('showExpenses') }}</UButton>
  </section>

  <section class="space-y-3">
    <div class="flex items-center justify-between gap-3">
      <h2 class="font-semibold">{{ t('repairs') }}</h2>
      <UButton
        v-if="!machine.archived_at"
        :to="{ path: '/app/repairs/new', query: { equipment: machine.id } }"
        size="sm"
        color="neutral"
        variant="outline"
        icon="i-lucide-plus"
      >
        {{ t('addRepair') }}
      </UButton>
    </div>
    <RepairList v-if="repairs.length > 0" :repairs="repairs" :costs="repairCosts" />
    <p v-else class="text-sm text-[var(--muted)]">{{ t('noRepairs') }}</p>
  </section>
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
    "addRepair": "Add repair",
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
    "addRepair": "เพิ่มงานซ่อม",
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
    "addRepair": "Добавить ремонт",
    "noRepairs": "Ремонтов пока нет."
  }
}
</i18n>
