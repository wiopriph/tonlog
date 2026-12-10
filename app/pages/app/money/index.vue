<script setup lang="ts">
import type { Contact } from '~/utils/expenses'
import type { Employee } from '~/utils/payroll'
import type { MoneySummary, Payment } from '~/utils/payments'

definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const route = useRoute()
const { company, isOwner } = useAccount()
const { from, to } = usePeriod()
const { formatMoney } = useMoney()
const { formatWorkDate } = useLocaleDate()

useHead({ title: () => t('title') })

const contacts = ref<Contact[]>([])
const employees = ref<Employee[]>([])
const payments = ref<Payment[]>([])
const expenseDescriptions = ref<Record<string, string>>({})
const summary = ref<MoneySummary | null>(null)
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

const contactFilter = filterModel('contact')
const directionFilter = filterModel('direction')
const isReviewOnly = computed(() => route.query.review === '1')
const hasFilters = computed(() => Boolean(contactFilter.value || directionFilter.value || isReviewOnly.value))

const reviewLink = computed(() => ({ query: { ...route.query, review: isReviewOnly.value ? undefined : '1' } }))
const clearLink = computed(() => ({ query: { period: route.query.period, from: route.query.from } }))

const contactItems = computed(() => contacts.value.map(contact => ({ label: contact.name, value: contact.id })))
const directionItems = computed(() => (['in', 'out'] as const).map(direction => ({ label: t(`payments.${direction}`), value: direction as string })))

// Four numbers of the period; the first is unknown until the opening amount is entered.
const periodCells = computed(() => summary.value
  ? [
      { key: 'atStart', text: balanceAtStart.value === null ? t('notSet') : formatMoney(balanceAtStart.value) },
      { key: 'received', text: `+${formatMoney(summary.value.in_minor)}` },
      { key: 'paid', text: `-${formatMoney(summary.value.out_minor)}` },
      { key: 'change', text: signed(change.value) },
    ]
  : [])

const startDate = computed(() => company.value?.tracking_start_on ?? null)
const balanceToday = computed(() => summary.value ? moneyBalance(summary.value, summary.value.total_minor) : null)
const balanceAtStart = computed(() => summary.value ? moneyBalance(summary.value, summary.value.before_minor) : null)
const change = computed(() => summary.value ? summary.value.in_minor - summary.value.out_minor : 0)

const counted = computed(() => payments.value.filter(payment => !payment.needs_review))
const listedIn = computed(() => counted.value.filter(payment => payment.direction === 'in').reduce((total, payment) => total + payment.amount_minor, 0))
const listedOut = computed(() => counted.value.filter(payment => payment.direction === 'out').reduce((total, payment) => total + payment.amount_minor, 0))

function signed(amountMinor: number): string {
  return `${amountMinor > 0 ? '+' : ''}${formatMoney(amountMinor)}`
}

async function loadSummary() {
  const { data, error } = await supabase.rpc('money_summary', { p_from: from.value, p_to: to.value }).single()
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  summary.value = data as MoneySummary
}

async function loadPayments() {
  let query = supabase
    .from('payments')
    .select('*')
    .order('payment_date', { ascending: false })
    .order('created_at', { ascending: false })
  // Payments before the start of tracking came with old expenses and are not money of this ledger.
  if (startDate.value) {
    query = query.gte('payment_date', startDate.value)
  }
  // Payments to clarify are listed for all dates: an old unclear one must not get lost.
  if (isReviewOnly.value) {
    // A payment that came with an expense is clarified in that expense.
    query = query.eq('needs_review', true).eq('is_auto', false)
  }
  else {
    query = query.gte('payment_date', from.value).lte('payment_date', to.value)
  }
  if (contactFilter.value) {
    query = query.eq('contact_id', contactFilter.value)
  }
  if (directionFilter.value === 'in' || directionFilter.value === 'out') {
    query = query.eq('direction', directionFilter.value)
  }
  const { data, error } = await query
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  payments.value = data
  hasLoaded.value = true
  await loadExpenseDescriptions()
}

async function loadExpenseDescriptions() {
  const expenseIds = [...new Set(payments.value.map(payment => payment.expense_id).filter(expenseId => expenseId !== null))]
  const descriptions: Record<string, string> = {}
  if (expenseIds.length > 0) {
    const { data } = await supabase.from('expenses').select('id, description').in('id', expenseIds)
    for (const expense of data ?? []) {
      descriptions[expense.id] = expense.description
    }
  }
  expenseDescriptions.value = descriptions
}

watch(() => route.query, () => Promise.all([loadSummary(), loadPayments()]))

onMounted(async () => {
  const [contactsResult, employeesResult] = await Promise.all([
    supabase.from('contacts').select('*').order('name'),
    supabase.from('employees').select('*').order('name'),
  ])
  contacts.value = contactsResult.data ?? []
  employees.value = employeesResult.data ?? []
  await Promise.all([loadSummary(), loadPayments()])
})
</script>

<template>
  <div>
    <AppTopBar :title="t('title')" add-to="/app/money/new">
      <NuxtLink to="/app/debts" class="flex h-9 shrink-0 items-center px-2 text-sm text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4">
        {{ t('debts') }}
      </NuxtLink>
    </AppTopBar>

    <div v-if="summary" class="px-1 pb-1">
      <p class="text-[13px] text-[var(--muted)]">{{ t('today') }}</p>
      <p v-if="balanceToday !== null" class="text-[34px] leading-10 font-semibold tabular-nums" :class="balanceToday < 0 ? 'text-[var(--danger)]' : ''">
        {{ formatMoney(balanceToday) }}
      </p>
      <template v-else>
        <p class="text-[22px] leading-8 font-semibold">{{ t('notSet') }}</p>
        <p class="text-[13px] leading-snug text-[var(--muted)]">{{ isOwner ? t('notSetOwner') : t('notSetManager') }}</p>
        <NuxtLink v-if="isOwner" to="/app/settings" class="flex h-9 items-center text-sm text-[var(--ink)] underline decoration-[var(--faint)] underline-offset-4">
          {{ t('openSettings') }}
        </NuxtLink>
      </template>
      <p v-if="startDate" class="text-[13px] text-[var(--muted)]">{{ t('since', { date: formatWorkDate(startDate, { day: 'numeric', month: 'short', year: 'numeric' }) }) }}</p>
    </div>

    <PeriodNav v-if="!isReviewOnly" />
    <p v-else class="flex min-h-10 items-center px-1 text-[13px] text-[var(--muted)]">{{ t('reviewAllDates') }}</p>

    <dl v-if="summary && !isReviewOnly" class="mt-1 grid grid-cols-2 overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
      <div
        v-for="(cell, index) in periodCells"
        :key="cell.key"
        class="border-[var(--line)] px-3 py-2"
        :class="[index % 2 === 0 ? 'border-r' : '', index < 2 ? 'border-b' : '']"
      >
        <dt class="text-[13px] text-[var(--muted)]">{{ t(cell.key) }}</dt>
        <dd class="font-medium tabular-nums">{{ cell.text }}</dd>
      </div>
    </dl>

    <div class="-mx-3 my-1 flex gap-2 overflow-x-auto px-3 py-1 [scrollbar-width:none]">
      <NuxtLink
        :to="reviewLink"
        replace
        class="flex h-[34px] shrink-0 items-center gap-1 rounded-full border px-3 text-sm"
        :class="isReviewOnly ? 'border-[var(--review-line)] bg-[var(--review-bg)] text-[var(--review-ink)]' : 'border-[var(--line)] bg-white text-[var(--ink)]'"
        :aria-current="isReviewOnly ? 'true' : undefined"
      >
        <UIcon name="i-lucide-pencil" class="size-3.5" />
        {{ t('common.needsReview') }}
      </NuxtLink>
      <AppPicker v-model="directionFilter" :items="directionItems" :title="t('anyDirection')" :placeholder="t('common.all')" is-clearable is-chip />
      <AppPicker
        v-if="contactItems.length > 0"
        v-model="contactFilter"
        :items="contactItems"
        :title="t('anyContact')"
        :placeholder="t('common.all')"
        recent-key="contact"
        is-clearable
        is-chip
      />
      <NuxtLink v-if="hasFilters" :to="clearLink" replace class="flex h-[34px] shrink-0 items-center gap-1 px-2 text-sm text-[var(--muted)]">
        <UIcon name="i-lucide-x" class="size-4" />
        {{ t('clearFilters') }}
      </NuxtLink>
    </div>

    <template v-if="hasLoaded">
      <p v-if="hasFilters && !isReviewOnly && payments.length > 0" class="px-1 pb-2 text-[13px] text-[var(--muted)]">
        {{ t('listed', { received: formatMoney(listedIn), paid: formatMoney(listedOut) }) }}
      </p>
      <PaymentList v-if="payments.length > 0" :payments="payments" :contacts="contacts" :employees="employees" :expense-descriptions="expenseDescriptions" />
      <p v-else class="px-1 py-2 text-sm text-[var(--muted)]">{{ hasFilters ? t('nothingFound') : t('empty') }}</p>
    </template>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Money",
    "debts": "Debts",
    "today": "Company money today",
    "notSet": "Not set",
    "notSetOwner": "Enter the start date and the money the company had that morning. Until then only the movement is shown.",
    "notSetManager": "The owner has not entered the opening amount yet. Until then only the movement is shown.",
    "openSettings": "Open settings",
    "since": "Counted from {date}",
    "atStart": "At the start",
    "change": "Change",
    "anyContact": "Contact",
    "anyDirection": "All payments",
    "clearFilters": "Clear",
    "reviewAllDates": "Payments to clarify for all dates. They are not counted in money and debts.",
    "listed": "In the list: received {received}, paid {paid}",
    "empty": "No payments in this period.",
    "nothingFound": "Nothing found with these filters.",
    "received": "Received",
    "paid": "Paid"
  },
  "th": {
    "title": "เงิน",
    "debts": "ยอดค้าง",
    "today": "เงินของบริษัทวันนี้",
    "notSet": "ยังไม่ได้กำหนด",
    "notSetOwner": "กรอกวันเริ่มต้นและจำนวนเงินที่บริษัทมีในเช้าวันนั้น ก่อนหน้านั้นจะแสดงเฉพาะเงินเข้าออก",
    "notSetManager": "เจ้าของยังไม่ได้กรอกยอดเงินเริ่มต้น ก่อนหน้านั้นจะแสดงเฉพาะเงินเข้าออก",
    "openSettings": "เปิดการตั้งค่า",
    "since": "นับตั้งแต่ {date}",
    "atStart": "ต้นช่วง",
    "change": "เปลี่ยนแปลง",
    "anyContact": "ผู้ติดต่อ",
    "anyDirection": "ทุกรายการ",
    "clearFilters": "ล้าง",
    "reviewAllDates": "รายการเงินที่ต้องตรวจสอบของทุกวันที่ ยังไม่นับรวมในเงินและยอดค้าง",
    "listed": "ในรายการ: รับ {received} จ่าย {paid}",
    "empty": "ไม่มีรายการเงินในช่วงนี้",
    "nothingFound": "ไม่พบรายการตามตัวกรองนี้",
    "received": "รับเงิน",
    "paid": "จ่ายเงิน"
  },
  "ru": {
    "title": "Деньги",
    "debts": "Долги",
    "today": "Деньги компании сегодня",
    "notSet": "Не указано",
    "notSetOwner": "Укажите дату начала и деньги, которые были у компании в то утро. До этого показывается только движение.",
    "notSetManager": "Владелец еще не указал сумму на начало. До этого показывается только движение.",
    "openSettings": "Открыть настройки",
    "since": "Считается с {date}",
    "atStart": "На начало",
    "change": "Изменение",
    "anyContact": "Контакт",
    "anyDirection": "Все платежи",
    "clearFilters": "Сбросить",
    "reviewAllDates": "Платежи на уточнение за все даты. В деньгах и долгах они не считаются.",
    "listed": "В списке: получено {received}, выплачено {paid}",
    "empty": "За этот период платежей нет.",
    "nothingFound": "С этими фильтрами ничего не найдено.",
    "received": "Получено",
    "paid": "Выплачено"
  }
}
</i18n>
