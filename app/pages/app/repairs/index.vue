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
  <div>
    <AppTopBar :title="t('title')" back-to="/app/expenses" add-to="/app/repairs/new" />

    <section v-if="hasLoaded && repairs.length === 0" class="rounded-[10px] border border-[var(--line)] bg-white p-3">
      <h2 class="font-semibold">{{ t('emptyTitle') }}</h2>
      <p class="mt-1 text-sm leading-relaxed text-[var(--muted)]">{{ t('emptyText') }}</p>
    </section>

    <template v-else-if="hasLoaded">
      <template v-if="openRepairs.length > 0">
        <h2 class="px-1 pt-1 pb-1 text-xs text-[var(--muted)]">{{ t('openTitle') }}</h2>
        <RepairList :repairs="openRepairs" :costs="costs" :machines="machines" />
      </template>
      <template v-if="completedRepairs.length > 0">
        <h2 class="px-1 pt-3 pb-1 text-xs text-[var(--muted)]">{{ t('completedTitle') }}</h2>
        <RepairList :repairs="completedRepairs" :costs="costs" :machines="machines" />
      </template>
    </template>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Repairs",
    "openTitle": "In progress",
    "completedTitle": "Finished",
    "emptyTitle": "No repairs yet",
    "emptyText": "A repair collects several purchases into one breakdown, so you see what it cost in total."
  },
  "th": {
    "title": "งานซ่อม",
    "openTitle": "กำลังซ่อม",
    "completedTitle": "ซ่อมเสร็จแล้ว",
    "emptyTitle": "ยังไม่มีงานซ่อม",
    "emptyText": "งานซ่อมรวมการซื้อหลายรายการไว้ในการเสียครั้งเดียว เพื่อให้เห็นค่าใช้จ่ายรวม"
  },
  "ru": {
    "title": "Ремонты",
    "openTitle": "В работе",
    "completedTitle": "Закончены",
    "emptyTitle": "Ремонтов пока нет",
    "emptyText": "Ремонт собирает несколько покупок в одну поломку, и вы видите, во сколько она обошлась в сумме."
  }
}
</i18n>
