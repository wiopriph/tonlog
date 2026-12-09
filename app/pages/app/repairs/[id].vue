<script setup lang="ts">
import type { Expense, Repair } from '~/utils/expenses'

definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const route = useRoute()
const { formatMoney } = useMoney()
const { formatRepairPeriod } = useRepairFormat()
const { list, removeStored } = useAttachments()

const repair = ref<Repair | null>(null)
const expenses = ref<Expense[]>([])
const hasLoaded = ref(false)
const isDeleteOpen = ref(false)
const isDeleting = ref(false)

useHead({ title: () => repair.value?.title ?? t('title') })

const cost = computed(() => sumExpenses(expenses.value))

async function remove() {
  if (!repair.value) {
    return
  }
  isDeleting.value = true
  try {
    const files = await list({ repairId: repair.value.id })
    const { error } = await supabase.from('repairs').delete().eq('id', repair.value.id)
    if (error) {
      throw error
    }
    await removeStored(files)
  }
  catch (error) {
    isDeleting.value = false
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  toast.add({ title: t('deletedToast'), color: 'success' })
  await navigateTo('/app/repairs')
}

onMounted(async () => {
  const repairId = String(route.params.id)
  const [repairResult, expensesResult] = await Promise.all([
    supabase.from('repairs').select('*').eq('id', repairId).maybeSingle(),
    supabase
      .from('expenses')
      .select('*')
      .eq('repair_id', repairId)
      .order('expense_date', { ascending: false })
      .order('created_at', { ascending: false }),
  ])
  if (repairResult.error || expensesResult.error) {
    toast.add({ title: t('errors.unknown'), color: 'error' })
    return
  }
  repair.value = repairResult.data
  expenses.value = expensesResult.data
  hasLoaded.value = true
})
</script>

<template>
  <div class="space-y-4">
    <UButton to="/app/repairs" color="neutral" variant="link" icon="i-lucide-chevron-left" class="px-0">{{ t('common.back') }}</UButton>

    <p v-if="hasLoaded && !repair" class="text-[var(--muted)]">{{ t('errors.repair_not_found') }}</p>

    <template v-else-if="repair">
      <h1 class="text-2xl font-semibold">{{ repair.title }}</h1>

      <section class="rounded-lg border border-[var(--line)] bg-white p-4">
        <p class="text-sm text-[var(--muted)]">{{ t('cost') }}</p>
        <p class="text-2xl font-semibold tabular-nums">{{ formatMoney(cost) }}</p>
        <p class="text-sm text-[var(--muted)]">{{ formatRepairPeriod(repair) }}</p>
      </section>

      <section class="space-y-3">
        <div class="flex items-center justify-between gap-3">
          <h2 class="font-semibold">{{ t('expenses') }}</h2>
          <UButton :to="{ path: '/app/expenses/new', query: { repair: repair.id } }" size="sm" color="neutral" variant="outline" icon="i-lucide-plus">
            {{ t('addExpense') }}
          </UButton>
        </div>
        <ExpenseList v-if="expenses.length > 0" :expenses="expenses" />
        <p v-else class="text-sm text-[var(--muted)]">{{ t('noExpenses') }}</p>
      </section>

      <section class="space-y-3 rounded-lg border border-[var(--line)] bg-white p-4">
        <h2 class="font-semibold">{{ t('attachments.title') }}</h2>
        <AttachmentList :parent="{ repairId: repair.id }" />
      </section>

      <section class="rounded-lg border border-[var(--line)] bg-white p-4">
        <RepairForm :repair="repair" @saved="saved => repair = saved" />
      </section>

      <div class="space-y-1">
        <UButton color="error" variant="soft" icon="i-lucide-trash-2" @click="isDeleteOpen = true">{{ t('common.delete') }}</UButton>
        <p class="text-sm text-[var(--muted)]">{{ t('deleteHelp') }}</p>
      </div>

      <UModal v-model:open="isDeleteOpen" :title="t('deleteTitle')" :description="t('deleteText')">
        <template #footer>
          <UButton color="neutral" variant="outline" @click="isDeleteOpen = false">{{ t('common.cancel') }}</UButton>
          <UButton color="error" :loading="isDeleting" @click="remove">{{ t('common.delete') }}</UButton>
        </template>
      </UModal>
    </template>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Repair",
    "cost": "Cost of the repair",
    "expenses": "Expenses",
    "addExpense": "Add expense",
    "noExpenses": "No expenses linked yet.",
    "deleteHelp": "The expenses stay; they are only unlinked from the repair.",
    "deleteTitle": "Delete this repair?",
    "deleteText": "Its expenses stay in the list without a repair. The photos of the repair are removed. This cannot be undone.",
    "deletedToast": "Repair deleted"
  },
  "th": {
    "title": "งานซ่อม",
    "cost": "ค่าใช้จ่ายของงานซ่อม",
    "expenses": "ค่าใช้จ่าย",
    "addExpense": "เพิ่มค่าใช้จ่าย",
    "noExpenses": "ยังไม่มีค่าใช้จ่ายที่เชื่อมไว้",
    "deleteHelp": "ค่าใช้จ่ายยังคงอยู่ เพียงแต่ไม่เชื่อมกับงานซ่อมนี้",
    "deleteTitle": "ลบงานซ่อมนี้?",
    "deleteText": "ค่าใช้จ่ายยังอยู่ในรายการโดยไม่มีงานซ่อม รูปของงานซ่อมจะถูกลบ และไม่สามารถกู้คืนได้",
    "deletedToast": "ลบงานซ่อมแล้ว"
  },
  "ru": {
    "title": "Ремонт",
    "cost": "Стоимость ремонта",
    "expenses": "Расходы",
    "addExpense": "Добавить расход",
    "noExpenses": "Расходы пока не привязаны.",
    "deleteHelp": "Расходы останутся; они только отвяжутся от ремонта.",
    "deleteTitle": "Удалить этот ремонт?",
    "deleteText": "Его расходы останутся в списке без ремонта. Фото ремонта будут удалены. Это нельзя отменить.",
    "deletedToast": "Ремонт удален"
  }
}
</i18n>
