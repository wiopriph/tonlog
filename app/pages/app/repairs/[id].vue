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
// The card is for reading; the fields are changed on the same address with ?edit=1.
const isEditing = computed(() => route.query.edit === '1')
const cardLink = computed(() => ({ path: route.path }))
const machineName = ref('')

function onSaved(saved: Repair) {
  repair.value = saved
  navigateTo(cardLink.value, { replace: true })
}

watch(() => repair.value?.equipment_id, async (equipmentId) => {
  if (!equipmentId) {
    return
  }
  const { data } = await supabase.from('equipment').select('name').eq('id', equipmentId).maybeSingle()
  machineName.value = data?.name ?? ''
})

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
  <div>
    <p v-if="hasLoaded && !repair" class="px-1 pt-3 text-[var(--muted)]">{{ t('errors.repair_not_found') }}</p>

    <template v-else-if="repair && isEditing">
      <AppTopBar :title="t('editTitle')" :back-to="cardLink" />
      <RepairForm :repair="repair" @saved="onSaved">
        <button type="button" class="flex h-12 w-full items-center justify-center gap-2 text-[var(--danger)]" @click="isDeleteOpen = true">
          <UIcon name="i-lucide-trash-2" class="size-[18px]" />
          {{ t('common.delete') }}
        </button>
        <p class="px-1 text-center text-[13px] text-[var(--muted)]">{{ t('deleteHelp') }}</p>
      </RepairForm>
    </template>

    <template v-else-if="repair">
      <AppTopBar :title="repair.title" back-to="/app/repairs">
        <NuxtLink :to="{ query: { edit: '1' } }" class="flex h-9 shrink-0 items-center px-2 text-sm text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4">
          {{ t('edit') }}
        </NuxtLink>
      </AppTopBar>

      <div class="space-y-2">
        <div class="divide-y divide-[var(--line)] rounded-[10px] border border-[var(--line)] bg-white">
          <div class="flex min-h-12 items-baseline gap-2 px-3 py-2">
            <span class="min-w-0 flex-1 text-sm text-[var(--muted)]">{{ t('cost') }}</span>
            <span class="text-xl font-semibold tabular-nums">{{ formatMoney(cost) }}</span>
          </div>
          <NuxtLink :to="`/app/equipment/${repair.equipment_id}`" class="flex min-h-12 items-center gap-2 px-3 text-[var(--ink)]">
            <span class="w-[92px] shrink-0 text-sm text-[var(--muted)]">{{ t('machine') }}</span>
            <span class="min-w-0 flex-1 truncate">{{ machineName }}</span>
            <UIcon name="i-lucide-chevron-right" class="size-[18px] shrink-0 text-[var(--muted)]" />
          </NuxtLink>
          <p class="px-3 py-2 text-sm">{{ formatRepairPeriod(repair) }}</p>
          <p v-if="repair.description" class="px-3 py-2 text-sm whitespace-pre-line">{{ repair.description }}</p>
        </div>

        <div class="flex min-h-10 items-center gap-2 px-1 pt-1">
          <h2 class="min-w-0 flex-1 text-xs text-[var(--muted)]">{{ t('expenses') }}</h2>
          <NuxtLink
            :to="{ path: '/app/expenses/new', query: { repair: repair.id } }"
            class="flex h-9 shrink-0 items-center gap-1 rounded-lg border border-[var(--line)] bg-white px-3 text-sm text-[var(--ink)]"
          >
            <UIcon name="i-lucide-plus" class="size-4" />
            {{ t('addExpense') }}
          </NuxtLink>
        </div>
        <ExpenseList v-if="expenses.length > 0" :expenses="expenses" />
        <p v-else class="px-1 text-sm text-[var(--muted)]">{{ t('noExpenses') }}</p>

        <div class="space-y-2 rounded-[10px] border border-[var(--line)] bg-white p-3">
          <h2 class="text-sm text-[var(--muted)]">{{ t('attachments.title') }}</h2>
          <AttachmentList :parent="{ repairId: repair.id }" />
        </div>
      </div>
    </template>

    <UModal v-model:open="isDeleteOpen" :title="t('deleteTitle')" :description="t('deleteText')">
      <template #footer>
        <UButton color="neutral" variant="outline" @click="isDeleteOpen = false">{{ t('common.cancel') }}</UButton>
        <UButton color="error" :loading="isDeleting" @click="remove">{{ t('common.delete') }}</UButton>
      </template>
    </UModal>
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
    "deletedToast": "Repair deleted",
    "edit": "Edit",
    "editTitle": "Edit repair",
    "machine": "Machine"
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
    "deletedToast": "ลบงานซ่อมแล้ว",
    "edit": "แก้ไข",
    "editTitle": "แก้ไขงานซ่อม",
    "machine": "เครื่องจักร"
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
    "deletedToast": "Ремонт удален",
    "edit": "Изменить",
    "editTitle": "Изменить ремонт",
    "machine": "Машина"
  }
}
</i18n>
