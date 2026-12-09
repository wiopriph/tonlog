<script setup lang="ts">
import type { Equipment } from '~/utils/equipment'
import type { Contact } from '~/utils/expenses'
import type { Charge, Order } from '~/utils/orders'

definePageMeta({ layout: 'app' })

const NO_MACHINE = 'none'

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const route = useRoute()
const { from, to } = usePeriod()
const { formatMoney } = useMoney()

useHead({ title: () => t('title') })

const machines = ref<Equipment[]>([])
const contacts = ref<Contact[]>([])
const orders = ref<Order[]>([])
const charges = ref<Charge[]>([])
const hasLoaded = ref(false)

function queryText(name: string): string | undefined {
  const value = route.query[name]
  return typeof value === 'string' && value ? value : undefined
}

// Filters live in the page address, so a number on the home page can link to its list.
function filterModel(name: string) {
  return computed<string | undefined | null>({
    get: () => queryText(name),
    set: value => navigateTo({ query: { ...route.query, [name]: value || undefined } }, { replace: true }),
  })
}

const equipmentFilter = filterModel('equipment')
const contactFilter = filterModel('contact')
const isReviewOnly = computed(() => route.query.review === '1')
const hasFilters = computed(() => Boolean(equipmentFilter.value || contactFilter.value || isReviewOnly.value))

const reviewLink = computed(() => ({ query: { ...route.query, review: isReviewOnly.value ? undefined : '1' } }))
const clearLink = computed(() => ({ query: { period: route.query.period, from: route.query.from } }))

const machineItems = computed(() => [
  { label: t('noMachine'), value: NO_MACHINE },
  ...machines.value.map(machine => ({ label: machine.name, value: machine.id })),
])
const contactItems = computed(() => contacts.value
  .filter(contact => orders.value.some(order => order.contact_id === contact.id))
  .map(contact => ({ label: contact.name, value: contact.id })))

const total = computed(() => sumCharges(charges.value))
const reviewCount = computed(() => charges.value.filter(charge => charge.needs_review).length)

async function loadCharges() {
  let query = supabase
    .from('charges')
    .select('*')
    .order('charge_date', { ascending: false })
    .order('created_at', { ascending: false })
  // Charges to clarify are listed for all dates: an old unclear one must not get lost.
  if (isReviewOnly.value) {
    query = query.eq('needs_review', true)
  }
  else {
    query = query.gte('charge_date', from.value).lte('charge_date', to.value)
  }
  if (equipmentFilter.value === NO_MACHINE) {
    query = query.is('equipment_id', null)
  }
  else if (equipmentFilter.value) {
    query = query.eq('equipment_id', equipmentFilter.value)
  }
  if (contactFilter.value) {
    query = query.eq('contact_id', contactFilter.value)
  }
  const { data, error } = await query
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  charges.value = data
  hasLoaded.value = true
}

watch(() => route.query, loadCharges)

onMounted(async () => {
  const [machinesResult, contactsResult, ordersResult] = await Promise.all([
    supabase.from('equipment').select('*').order('name'),
    supabase.from('contacts').select('*').order('name'),
    supabase.from('orders').select('*'),
  ])
  machines.value = machinesResult.data ?? []
  contacts.value = contactsResult.data ?? []
  orders.value = ordersResult.data ?? []
  await loadCharges()
})
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between gap-3">
      <h1 class="text-2xl font-semibold">{{ t('title') }}</h1>
      <UButton to="/app/orders" color="neutral" variant="outline" icon="i-lucide-clipboard-list">{{ t('orders') }}</UButton>
    </div>

    <div class="flex flex-wrap gap-2">
      <UButton to="/app/charges/week" icon="i-lucide-receipt-text">{{ t('chargeWeek') }}</UButton>
      <UButton to="/app/charges/new" color="neutral" variant="outline" icon="i-lucide-plus">{{ t('common.add') }}</UButton>
    </div>

    <PeriodNav v-if="!isReviewOnly" />
    <p v-else class="text-sm text-[var(--muted)]">{{ t('reviewAllDates') }}</p>

    <div class="grid grid-cols-2 gap-2">
      <USelectMenu v-model="equipmentFilter" :items="machineItems" value-key="value" :placeholder="t('anyMachine')" clear class="w-full" />
      <USelectMenu v-if="contactItems.length > 0" v-model="contactFilter" :items="contactItems" value-key="value" :placeholder="t('anyClient')" clear class="w-full" />
    </div>
    <div class="flex flex-wrap items-center gap-2">
      <UButton
        :to="reviewLink"
        replace
        size="sm"
        icon="i-lucide-pencil"
        :color="isReviewOnly ? 'warning' : 'neutral'"
        :variant="isReviewOnly ? 'soft' : 'outline'"
        :aria-pressed="isReviewOnly"
      >
        {{ t('common.needsReview') }}
      </UButton>
      <UButton v-if="hasFilters" :to="clearLink" replace size="sm" color="neutral" variant="link">{{ t('clearFilters') }}</UButton>
    </div>

    <template v-if="hasLoaded">
      <section v-if="!isReviewOnly" class="rounded-lg border border-[var(--line)] bg-white p-4">
        <p class="text-sm text-[var(--muted)]">{{ t('total') }}</p>
        <p class="text-2xl font-semibold tabular-nums">{{ formatMoney(total) }}</p>
        <p v-if="reviewCount > 0" class="mt-1 text-sm text-[var(--muted)]">{{ t('reviewNote', { count: reviewCount }) }}</p>
      </section>

      <ChargeList v-if="charges.length > 0" :charges="charges" :machines="machines" :orders="orders" />
      <p v-else class="text-sm text-[var(--muted)]">{{ hasFilters ? t('nothingFound') : t('empty') }}</p>
    </template>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Charges",
    "orders": "Orders",
    "chargeWeek": "Charge the week",
    "anyMachine": "Machine",
    "noMachine": "No machine",
    "anyClient": "Client",
    "clearFilters": "Clear filters",
    "reviewAllDates": "Charges to clarify for all dates.",
    "total": "Charged for the period",
    "reviewNote": "To clarify and not counted: {count}",
    "nothingFound": "No charges match the filters.",
    "empty": "No charges in this period."
  },
  "th": {
    "title": "รายการเรียกเก็บ",
    "orders": "ออเดอร์",
    "chargeWeek": "เรียกเก็บประจำสัปดาห์",
    "anyMachine": "เครื่องจักร",
    "noMachine": "ไม่ระบุเครื่องจักร",
    "anyClient": "ลูกค้า",
    "clearFilters": "ล้างตัวกรอง",
    "reviewAllDates": "รายการเรียกเก็บที่ต้องตรวจสอบ ทุกวันที่",
    "total": "เรียกเก็บในช่วงนี้",
    "reviewNote": "ต้องตรวจสอบและยังไม่นับ: {count}",
    "nothingFound": "ไม่มีรายการเรียกเก็บที่ตรงกับตัวกรอง",
    "empty": "ไม่มีรายการเรียกเก็บในช่วงนี้"
  },
  "ru": {
    "title": "Начисления",
    "orders": "Заказы",
    "chargeWeek": "Начислить за неделю",
    "anyMachine": "Машина",
    "noMachine": "Без машины",
    "anyClient": "Клиент",
    "clearFilters": "Сбросить фильтры",
    "reviewAllDates": "Начисления на уточнение за все даты.",
    "total": "Начислено за период",
    "reviewNote": "На уточнении и не считается: {count}",
    "nothingFound": "Под эти фильтры начислений нет.",
    "empty": "За этот период начислений нет."
  }
}
</i18n>
