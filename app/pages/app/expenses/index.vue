<script setup lang="ts">
import type { Equipment } from '~/utils/equipment'
import type { Contact, Expense, Repair } from '~/utils/expenses'

definePageMeta({ layout: 'app' })

const SHARED = 'shared'

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const route = useRoute()
const { from, to } = usePeriod()
const { formatMoney, formatLiters } = useMoney()
const { pendingReceipt } = useAttachments()
const { loadPaidAmounts } = useExpensePayments()

useHead({ title: () => t('title') })

const machines = ref<Equipment[]>([])
const repairs = ref<Repair[]>([])
const contacts = ref<Contact[]>([])
const expenses = ref<Expense[]>([])
const attachmentCounts = ref<Record<string, number>>({})
const hasLoaded = ref(false)

function queryText(name: string): string | undefined {
  const value = route.query[name]
  return typeof value === 'string' && value ? value : undefined
}

// Filters live in the page address, so a number on another page can link to its list.
function filterModel(name: string) {
  return computed<string | undefined | null>({
    get: () => queryText(name),
    set: value => navigateTo({ query: { ...route.query, [name]: value || undefined } }, { replace: true }),
  })
}

const equipmentFilter = filterModel('equipment')
const categoryFilter = filterModel('category')
const repairFilter = filterModel('repair')
const contactFilter = filterModel('contact')
const isUnpaidOnly = computed(() => route.query.unpaid === '1')
const isReviewOnly = computed(() => route.query.review === '1')
const hasFilters = computed(() => Boolean(
  equipmentFilter.value || categoryFilter.value || repairFilter.value || contactFilter.value || isUnpaidOnly.value || isReviewOnly.value,
))

function toggleLink(name: 'unpaid' | 'review', isOn: boolean) {
  return { query: { ...route.query, [name]: isOn ? undefined : '1' } }
}

const clearLink = computed(() => ({ query: { period: route.query.period, from: route.query.from } }))

const machineItems = computed(() => [
  { label: t('sharedOnly'), value: SHARED },
  ...machines.value.map(machine => ({ label: machine.name, value: machine.id })),
])
const categoryItems = computed(() => EXPENSE_CATEGORIES.map(category => ({ label: t(`expenseCategories.${category}`), value: category as string })))
const repairItems = computed(() => repairs.value.map(repair => ({ label: repair.title, value: repair.id })))
const contactItems = computed(() => contacts.value.map(contact => ({ label: contact.name, value: contact.id })))

const total = computed(() => sumExpenses(expenses.value))
const liters = computed(() => sumLiters(expenses.value))
const reviewCount = computed(() => expenses.value.filter(expense => expense.needs_review).length)

async function loadExpenses() {
  let query = supabase
    .from('expenses')
    .select('*')
    .order('expense_date', { ascending: false })
    .order('created_at', { ascending: false })
  // Expenses to clarify are listed for all dates: an old unclear one must not get lost.
  if (!isReviewOnly.value) {
    query = query.gte('expense_date', from.value).lte('expense_date', to.value)
  }
  if (equipmentFilter.value === SHARED) {
    query = query.is('equipment_id', null)
  }
  else if (equipmentFilter.value) {
    query = query.eq('equipment_id', equipmentFilter.value)
  }
  if (categoryFilter.value) {
    query = query.eq('category', categoryFilter.value)
  }
  if (repairFilter.value) {
    query = query.eq('repair_id', repairFilter.value)
  }
  if (contactFilter.value) {
    query = query.eq('contact_id', contactFilter.value)
  }
  if (isUnpaidOnly.value) {
    query = query.eq('is_paid_now', false)
  }
  if (isReviewOnly.value) {
    query = query.eq('needs_review', true)
  }
  const { data, error } = await query
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  let listed = data
  if (isUnpaidOnly.value) {
    // Purchases fully covered by later payments are no longer unpaid.
    const paidAmounts = await loadPaidAmounts(data)
    listed = data.filter(expense => (paidAmounts[expense.id] ?? 0) < (expense.amount_minor ?? 1))
  }
  expenses.value = listed
  hasLoaded.value = true
  await loadAttachmentCounts()
}

async function loadAttachmentCounts() {
  const counts: Record<string, number> = {}
  if (expenses.value.length > 0) {
    const { data } = await supabase.from('attachments').select('expense_id').in('expense_id', expenses.value.map(expense => expense.id))
    for (const row of data ?? []) {
      if (row.expense_id) {
        counts[row.expense_id] = (counts[row.expense_id] ?? 0) + 1
      }
    }
  }
  attachmentCounts.value = counts
}

function onReceipt(files: File[]) {
  pendingReceipt.value = files[0] ?? null
  navigateTo('/app/expenses/new')
}

watch(() => route.query, loadExpenses)

onMounted(async () => {
  const [machinesResult, repairsResult, contactsResult] = await Promise.all([
    supabase.from('equipment').select('*').order('name'),
    supabase.from('repairs').select('*').order('started_on', { ascending: false }),
    supabase.from('contacts').select('*').order('name'),
  ])
  machines.value = machinesResult.data ?? []
  repairs.value = repairsResult.data ?? []
  contacts.value = contactsResult.data ?? []
  await loadExpenses()
})
</script>

<template>
  <div>
    <AppTopBar :title="t('title')" add-to="/app/expenses/new">
      <NuxtLink to="/app/repairs" class="flex h-9 shrink-0 items-center px-2 text-sm text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4">
        {{ t('repairs') }}
      </NuxtLink>
      <FilePickButton is-camera :label="t('photographReceipt')" class="hidden lg:block" @picked="onReceipt" />
    </AppTopBar>
    <FilePickButton is-camera is-floating :label="t('photographReceipt')" @picked="onReceipt" />

    <PeriodNav v-if="!isReviewOnly" />
    <p v-else class="flex min-h-10 items-center px-1 text-[13px] text-[var(--muted)]">{{ t('reviewAllDates') }}</p>

    <div class="-mx-3 mb-1 flex gap-2 overflow-x-auto px-3 py-1 [scrollbar-width:none]">
      <NuxtLink
        :to="toggleLink('unpaid', isUnpaidOnly)"
        replace
        class="flex h-[34px] shrink-0 items-center rounded-full border px-3 text-sm"
        :class="isUnpaidOnly ? 'border-[var(--ink)] bg-[var(--ink)] text-white' : 'border-[var(--line)] bg-white text-[var(--ink)]'"
        :aria-current="isUnpaidOnly ? 'true' : undefined"
      >
        {{ t('unpaidOnly') }}
      </NuxtLink>
      <NuxtLink
        :to="toggleLink('review', isReviewOnly)"
        replace
        class="flex h-[34px] shrink-0 items-center gap-1 rounded-full border px-3 text-sm"
        :class="isReviewOnly ? 'border-[var(--review-line)] bg-[var(--review-bg)] text-[var(--review-ink)]' : 'border-[var(--line)] bg-white text-[var(--ink)]'"
        :aria-current="isReviewOnly ? 'true' : undefined"
      >
        <UIcon name="i-lucide-pencil" class="size-3.5" />
        {{ t('common.needsReview') }}
      </NuxtLink>
      <AppPicker v-model="equipmentFilter" :items="machineItems" :title="t('anyMachine')" :placeholder="t('common.all')" is-clearable is-chip />
      <AppPicker v-model="categoryFilter" :items="categoryItems" :title="t('anyCategory')" :placeholder="t('common.all')" is-clearable is-chip />
      <AppPicker v-if="repairItems.length > 0" v-model="repairFilter" :items="repairItems" :title="t('anyRepair')" :placeholder="t('common.all')" is-clearable is-chip />
      <AppPicker v-if="contactItems.length > 0" v-model="contactFilter" :items="contactItems" :title="t('anyContact')" :placeholder="t('common.all')" is-clearable is-chip />
      <NuxtLink v-if="hasFilters" :to="clearLink" replace class="flex h-[34px] shrink-0 items-center gap-1 px-2 text-sm text-[var(--muted)]">
        <UIcon name="i-lucide-x" class="size-4" />
        {{ t('clearFilters') }}
      </NuxtLink>
    </div>

    <template v-if="hasLoaded">
      <template v-if="!isReviewOnly">
        <div class="flex min-h-10 items-baseline gap-2 px-1 pt-1">
          <span class="min-w-0 flex-1 truncate text-sm text-[var(--muted)]">
            {{ liters > 0 ? t('summaryFuel', { liters: formatLiters(liters) }) : t('summary') }}
          </span>
          <span class="shrink-0 text-xl font-semibold tabular-nums">{{ formatMoney(total) }}</span>
        </div>
        <p v-if="reviewCount > 0" class="px-1 pb-2 text-[13px] text-[var(--muted)]">{{ t('reviewNote', { count: reviewCount }) }}</p>
      </template>

      <ExpenseList v-if="expenses.length > 0" :expenses="expenses" :machines="machines" :attachment-counts="attachmentCounts" />
      <p v-else class="px-1 py-2 text-sm text-[var(--muted)]">{{ hasFilters ? t('nothingFound') : t('empty') }}</p>
    </template>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Expenses",
    "repairs": "Repairs",
    "photographReceipt": "Photograph receipt",
    "anyMachine": "Machine",
    "sharedOnly": "No machine (shared)",
    "anyCategory": "Category",
    "anyRepair": "Repair",
    "anyContact": "Contact",
    "unpaidOnly": "Not paid",
    "clearFilters": "Clear",
    "reviewAllDates": "Expenses to clarify for all dates. They are not counted in totals.",
    "reviewNote": "Not counted, to clarify: {count}",
    "empty": "No expenses in this period.",
    "nothingFound": "Nothing found with these filters.",
    "summary": "Total for the period",
    "summaryFuel": "Total for the period · fuel {liters}"
  },
  "th": {
    "title": "ค่าใช้จ่าย",
    "repairs": "งานซ่อม",
    "photographReceipt": "ถ่ายรูปใบเสร็จ",
    "anyMachine": "เครื่องจักร",
    "sharedOnly": "ไม่ระบุเครื่องจักร (รวม)",
    "anyCategory": "หมวด",
    "anyRepair": "งานซ่อม",
    "anyContact": "ผู้ติดต่อ",
    "unpaidOnly": "ยังไม่จ่าย",
    "clearFilters": "ล้าง",
    "reviewAllDates": "ค่าใช้จ่ายที่ต้องตรวจสอบของทุกวันที่ ยังไม่นับรวมในยอด",
    "reviewNote": "ยังไม่นับ ต้องตรวจสอบ: {count}",
    "empty": "ไม่มีค่าใช้จ่ายในช่วงนี้",
    "nothingFound": "ไม่พบรายการตามตัวกรองนี้",
    "summary": "รวมในช่วงนี้",
    "summaryFuel": "รวมในช่วงนี้ · น้ำมัน {liters}"
  },
  "ru": {
    "title": "Расходы",
    "repairs": "Ремонты",
    "photographReceipt": "Сфотографировать чек",
    "anyMachine": "Машина",
    "sharedOnly": "Без машины (общие)",
    "anyCategory": "Категория",
    "anyRepair": "Ремонт",
    "anyContact": "Контакт",
    "unpaidOnly": "Не оплачено",
    "clearFilters": "Сбросить",
    "reviewAllDates": "Расходы на уточнение за все даты. В итогах они не считаются.",
    "reviewNote": "Не считается, на уточнении: {count}",
    "empty": "За этот период расходов нет.",
    "nothingFound": "С этими фильтрами ничего не найдено.",
    "summary": "Итого за период",
    "summaryFuel": "Итого за период · топливо {liters}"
  }
}
</i18n>
