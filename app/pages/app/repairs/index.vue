<script setup lang="ts">
import type { Equipment } from '~/utils/equipment'
import type { Repair } from '~/utils/expenses'

definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()

useHead({ title: () => t('title') })

const machines = ref<Equipment[]>([])
const repairs = ref<Repair[]>([])
const costs = ref<Record<string, number>>({})
const hasLoaded = ref(false)

const openRepairs = computed(() => repairs.value.filter(repair => !repair.completed_on))
const completedRepairs = computed(() => repairs.value.filter(repair => repair.completed_on))

onMounted(async () => {
  const [machinesResult, repairsResult, expensesResult] = await Promise.all([
    supabase.from('equipment').select('*').order('name'),
    supabase.from('repairs').select('*').order('started_on', { ascending: false }).order('created_at', { ascending: false }),
    supabase.from('expenses').select('repair_id, amount_minor, needs_review').not('repair_id', 'is', null),
  ])
  if (machinesResult.error || repairsResult.error || expensesResult.error) {
    toast.add({ title: t('errors.unknown'), color: 'error' })
    return
  }
  machines.value = machinesResult.data
  repairs.value = repairsResult.data
  const sums: Record<string, number> = {}
  for (const expense of expensesResult.data) {
    if (expense.repair_id) {
      sums[expense.repair_id] = (sums[expense.repair_id] ?? 0) + sumExpenses([expense])
    }
  }
  costs.value = sums
  hasLoaded.value = true
})
</script>

<template>
  <div class="space-y-4">
    <UButton to="/app/expenses" color="neutral" variant="link" icon="i-lucide-chevron-left" class="px-0">{{ t('expenses') }}</UButton>
    <div class="flex items-center justify-between gap-3">
      <h1 class="text-2xl font-semibold">{{ t('title') }}</h1>
      <UButton to="/app/repairs/new" icon="i-lucide-plus">{{ t('common.add') }}</UButton>
    </div>

    <section v-if="hasLoaded && repairs.length === 0" class="rounded-lg border border-[var(--line)] bg-white p-4">
      <h2 class="font-semibold">{{ t('emptyTitle') }}</h2>
      <p class="mt-1 text-sm leading-relaxed text-[var(--muted)]">{{ t('emptyText') }}</p>
    </section>

    <template v-else-if="hasLoaded">
      <section v-if="openRepairs.length > 0" class="space-y-2">
        <h2 class="font-semibold">{{ t('openTitle') }}</h2>
        <RepairList :repairs="openRepairs" :costs="costs" :machines="machines" />
      </section>
      <section v-if="completedRepairs.length > 0" class="space-y-2">
        <h2 class="font-semibold">{{ t('completedTitle') }}</h2>
        <RepairList :repairs="completedRepairs" :costs="costs" :machines="machines" />
      </section>
    </template>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Repairs",
    "expenses": "Expenses",
    "openTitle": "In progress",
    "completedTitle": "Finished",
    "emptyTitle": "No repairs yet",
    "emptyText": "A repair collects several purchases into one breakdown, so you see what it cost in total."
  },
  "th": {
    "title": "งานซ่อม",
    "expenses": "ค่าใช้จ่าย",
    "openTitle": "กำลังซ่อม",
    "completedTitle": "ซ่อมเสร็จแล้ว",
    "emptyTitle": "ยังไม่มีงานซ่อม",
    "emptyText": "งานซ่อมรวมการซื้อหลายรายการไว้ในการเสียครั้งเดียว เพื่อให้เห็นค่าใช้จ่ายรวม"
  },
  "ru": {
    "title": "Ремонты",
    "expenses": "Расходы",
    "openTitle": "В работе",
    "completedTitle": "Закончены",
    "emptyTitle": "Ремонтов пока нет",
    "emptyText": "Ремонт собирает несколько покупок в одну поломку, и вы видите, во сколько она обошлась в сумме."
  }
}
</i18n>
