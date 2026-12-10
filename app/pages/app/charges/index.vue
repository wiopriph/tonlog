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
  <div>
    <AppTopBar :title="t('title')" back-to="/app/more" add-to="/app/charges/new">
      <NuxtLink to="/app/orders" class="flex h-9 shrink-0 items-center px-2 text-sm text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4">{{ t('orders') }}</NuxtLink>
    </AppTopBar>

    <div class="space-y-2">
      <UButton to="/app/charges/week" color="neutral" variant="outline" icon="i-lucide-receipt-text" class="h-11 w-full justify-center rounded-[10px] text-base">
        {{ t('chargeWeek') }}
      </UButton>

      <PeriodNav v-if="!isReviewOnly" />
      <p v-else class="px-1 text-[13px] leading-snug text-[var(--muted)]">{{ t('reviewAllDates') }}</p>

      <div class="-mx-3 flex gap-2 overflow-x-auto px-3 py-1 [scrollbar-width:none]">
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
        <AppPicker v-model="equipmentFilter" :items="machineItems" :title="t('anyMachine')" :placeholder="t('common.all')" recent-key="machine" is-clearable is-chip />
        <AppPicker
          v-if="contactItems.length > 0"
          v-model="contactFilter"
          :items="contactItems"
          :title="t('anyClient')"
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
        <div v-if="!isReviewOnly" class="rounded-[10px] border border-[var(--line)] bg-white px-3 py-2">
          <div class="flex items-baseline gap-3">
            <span class="min-w-0 flex-1 text-sm text-[var(--muted)]">{{ t('total') }}</span>
            <span class="text-xl font-semibold tabular-nums">{{ formatMoney(total) }}</span>
          </div>
          <p v-if="reviewCount > 0" class="text-[13px] text-[var(--muted)]">{{ t('reviewNote', { count: reviewCount }) }}</p>
        </div>

        <ChargeList v-if="charges.length > 0" :charges="charges" :machines="machines" :orders="orders" />
        <p v-else class="px-1 text-sm text-[var(--muted)]">{{ hasFilters ? t('nothingFound') : t('empty') }}</p>
      </template>
    </div>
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
    "clearFilters": "Clear",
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
    "clearFilters": "ล้าง",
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
    "clearFilters": "Сбросить",
    "reviewAllDates": "Начисления на уточнение за все даты.",
    "total": "Начислено за период",
    "reviewNote": "На уточнении и не считается: {count}",
    "nothingFound": "Под эти фильтры начислений нет.",
    "empty": "За этот период начислений нет."
  }
}
</i18n>
