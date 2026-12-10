<script setup lang="ts">
import type { Equipment, WorkEntry } from '~/utils/equipment'
import type { ChargeableEntry, ChargeCalculation, Order, OrderBalance, OrderRate, PricingMethod } from '~/utils/orders'

definePageMeta({ layout: 'app' })

// One proposed charge: the uncharged work of one machine for one order in the week.
interface Proposal {
  id: string
  order: Order
  equipmentId: string
  method: PricingMethod
  entries: ChargeableEntry[]
  isSelected: boolean
  unitPrice: string
  quantity: string
  amount: string
  reason: string
  isQuantityManual: boolean
  isAmountManual: boolean
}

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const route = useRoute()
const { company } = useAccount()
const { formatWorkDate } = useLocaleDate()
const { minorUnit, formatMoney } = useMoney()
const { formatAmount } = useWorkFormat()
const { formatQuantity } = useOrderFormat()

useHead({ title: () => t('title') })

const orders = ref<Order[]>([])
const machines = ref<Equipment[]>([])
const rates = ref<OrderRate[]>([])
const balances = ref<Record<string, OrderBalance>>({})
const entries = shallowRef<WorkEntry[]>([])
const proposals = ref<Proposal[]>([])
const hasLoaded = ref(false)
const isSaving = ref(false)
const assigningId = ref<string | null>(null)

const today = computed(() => todayInTimeZone(company.value?.time_zone ?? 'UTC'))
const startDate = computed(() => company.value?.tracking_start_on ?? null)
const monday = computed(() => weekStart(isIsoDate(route.query.week) ? route.query.week : today.value))
const sunday = computed(() => addDays(monday.value, 6))
const isCurrentWeek = computed(() => monday.value === weekStart(today.value))
const chargeDate = computed(() => sunday.value > today.value ? today.value : sunday.value)
const weekLabel = computed(() => {
  const firstDay = formatWorkDate(monday.value, { day: 'numeric', month: 'short' })
  const lastDay = formatWorkDate(sunday.value, { day: 'numeric', month: 'short', year: 'numeric' })
  return `${firstDay} - ${lastDay}`
})

const clearEntries = computed(() => entries.value.filter(entry => !entry.needs_review))
const reviewCount = computed(() => entries.value.length - clearEntries.value.length)
const looseEntries = computed(() => clearEntries.value.filter(entry => !entry.order_id))
const proposedIds = computed(() => new Set(proposals.value.flatMap(proposal => proposal.entries.map(entry => entry.id))))
// What the week cannot charge by itself: active fixed prices with something left, and work that does not fit the method of its machine.
const manualOrders = computed(() => {
  const counts = new Map<string, number>()
  for (const entry of clearEntries.value) {
    if (entry.order_id && !proposedIds.value.has(entry.id)) {
      counts.set(entry.order_id, (counts.get(entry.order_id) ?? 0) + 1)
    }
  }
  // Work of a fixed price that is charged in full has nothing left to charge.
  return orders.value
    .filter(order => (contractLeft(order) ?? 1) > 0)
    .filter(order => counts.has(order.id) || (order.status === 'active' && contractLeft(order) !== null))
    .map(order => ({ order, count: counts.get(order.id) ?? 0 }))
})

const isEmpty = computed(() => proposals.value.length === 0 && looseEntries.value.length === 0
  && manualOrders.value.length === 0 && reviewCount.value === 0)

const orderItems = computed(() => orders.value
  .filter(order => order.status === 'active')
  .map(order => ({ label: order.title, value: order.id })))

const selected = computed(() => proposals.value.filter(proposal => proposal.isSelected))
const selectedTotal = computed(() => selected.value.reduce((total, proposal) => total + (parseAmountInput(proposal.amount, minorUnit.value) ?? 0), 0))
const hasErrors = computed(() => selected.value.some(proposal => problemOf(proposal) !== null))

function machineName(equipmentId: string): string {
  return machines.value.find(machine => machine.id === equipmentId)?.name ?? ''
}

function calculationOf(proposal: Proposal): ChargeCalculation {
  const unitPriceMinor = parseAmountInput(proposal.unitPrice, minorUnit.value) ?? 0
  return calculateCharge(proposal.method, proposal.entries, unitPriceMinor, proposal.order.rounding_step_minutes)
}

function isByHand(proposal: Proposal): boolean {
  const calculation = calculationOf(proposal)
  return parseQuantityInput(proposal.quantity) !== calculation.quantity
    || parseAmountInput(proposal.amount, minorUnit.value) !== calculation.amountMinor
}

function problemOf(proposal: Proposal): string | null {
  if (parseAmountInput(proposal.unitPrice, minorUnit.value) === null) {
    return 'errors.charge_rate_required'
  }
  if (parseQuantityInput(proposal.quantity) === null) {
    return 'errors.charge_quantity_required'
  }
  if (parseAmountInput(proposal.amount, minorUnit.value) === null) {
    return 'validation.amount'
  }
  return isByHand(proposal) && !proposal.reason.trim() ? 'errors.charge_reason_required' : null
}

// A quantity typed by hand is still multiplied by the rate until the amount is typed too.
function refreshProposal(proposal: Proposal) {
  const calculation = calculationOf(proposal)
  if (!proposal.isQuantityManual) {
    proposal.quantity = String(calculation.quantity)
  }
  if (proposal.isAmountManual) {
    return
  }
  const quantity = parseQuantityInput(proposal.quantity)
  const unitPriceMinor = parseAmountInput(proposal.unitPrice, minorUnit.value) ?? 0
  const amountMinor = proposal.isQuantityManual && quantity !== null ? Math.round(quantity * unitPriceMinor) : calculation.amountMinor
  proposal.amount = amountInputText(amountMinor, minorUnit.value)
}

function onQuantityInput(proposal: Proposal) {
  proposal.isQuantityManual = true
  refreshProposal(proposal)
}

function resetProposal(proposal: Proposal) {
  proposal.isQuantityManual = false
  proposal.isAmountManual = false
  proposal.reason = ''
  refreshProposal(proposal)
}

function buildProposals() {
  const groups = new Map<string, WorkEntry[]>()
  for (const entry of clearEntries.value) {
    const order = orders.value.find(item => item.id === entry.order_id)
    if (!order || order.pricing_method === FIXED_METHOD
      || !fitsMethod(entry, pricingFor(order, rates.value, entry.equipment_id).method)) {
      continue
    }
    const key = `${order.id}|${entry.equipment_id}`
    groups.set(key, [...(groups.get(key) ?? []), entry])
  }
  proposals.value = [...groups.values()].map((groupEntries) => {
    const first = groupEntries[0] as WorkEntry
    const order = orders.value.find(item => item.id === first.order_id) as Order
    const pricing = pricingFor(order, rates.value, first.equipment_id)
    const proposal: Proposal = {
      id: crypto.randomUUID(),
      order,
      equipmentId: first.equipment_id,
      method: pricing.method,
      entries: groupEntries,
      isSelected: Boolean(pricing.unitPriceMinor),
      unitPrice: amountInputText(pricing.unitPriceMinor, minorUnit.value),
      quantity: '',
      amount: '',
      reason: '',
      isQuantityManual: false,
      isAmountManual: false,
    }
    refreshProposal(proposal)
    return proposal
  })
}

async function loadWeek() {
  const [entriesResult, balancesResult] = await Promise.all([
    supabase
      .from('work_entries')
      .select('*')
      .is('charge_id', null)
      .gte('work_date', monday.value)
      .lte('work_date', sunday.value)
      .order('work_date')
      .order('created_at'),
    supabase.from('order_balances').select('*'),
  ])
  if (entriesResult.error || balancesResult.error) {
    toast.add({ title: t('errors.unknown'), color: 'error' })
    return
  }
  entries.value = entriesResult.data
  balances.value = Object.fromEntries((balancesResult.data as OrderBalance[]).map(balance => [balance.order_id, balance]))
  buildProposals()
}

async function assignOrder(entry: WorkEntry, orderId: string) {
  assigningId.value = entry.id
  const { error } = await supabase.from('work_entries').update({ order_id: orderId }).eq('id', entry.id)
  assigningId.value = null
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  // Proposals are rebuilt, so the numbers typed by hand in other rows are kept only for unchanged rows.
  const typed = new Map(proposals.value.map(proposal => [`${proposal.order.id}|${proposal.equipmentId}`, proposal]))
  entries.value = entries.value.map(item => item.id === entry.id ? { ...item, order_id: orderId } : item)
  buildProposals()
  proposals.value = proposals.value.map((proposal) => {
    const previous = typed.get(`${proposal.order.id}|${proposal.equipmentId}`)
    return previous && previous.entries.length === proposal.entries.length ? previous : proposal
  })
}

async function chargeSelected() {
  if (selected.value.length === 0 || hasErrors.value) {
    return
  }
  isSaving.value = true
  const items = selected.value.map(proposal => ({
    id: proposal.id,
    order_id: proposal.order.id,
    equipment_id: proposal.equipmentId,
    period_from: monday.value,
    period_to: sunday.value,
    charge_date: chargeDate.value,
    pricing_method: proposal.method,
    quantity: parseQuantityInput(proposal.quantity),
    unit_price_minor: parseAmountInput(proposal.unitPrice, minorUnit.value),
    amount_minor: parseAmountInput(proposal.amount, minorUnit.value),
    reason: isByHand(proposal) ? proposal.reason : '',
    work_entry_ids: proposal.entries.map(entry => entry.id),
  }))
  const { data, error } = await supabase.rpc('save_charges', { p_items: items })
  isSaving.value = false
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  toast.add({ title: t('chargedToast', { count: data.length, amount: formatMoney(selectedTotal.value) }), color: 'success' })
  await loadWeek()
}

function contractLeft(order: Order): number | null {
  if (order.pricing_method !== FIXED_METHOD || !order.unit_price_minor) {
    return null
  }
  return order.unit_price_minor - (balances.value[order.id]?.charged_minor ?? 0)
}

function chargeLink(order: Order) {
  return { path: '/app/charges/new', query: { order: order.id, from: monday.value, to: chargeDate.value } }
}

watch(monday, loadWeek)

onMounted(async () => {
  const [ordersResult, machinesResult, ratesResult] = await Promise.all([
    supabase.from('orders').select('*').order('created_at', { ascending: false }),
    supabase.from('equipment').select('*'),
    supabase.from('order_rates').select('*'),
  ])
  if (ordersResult.error || machinesResult.error || ratesResult.error) {
    toast.add({ title: t('errors.unknown'), color: 'error' })
    return
  }
  orders.value = ordersResult.data
  machines.value = machinesResult.data
  rates.value = ratesResult.data
  await loadWeek()
  hasLoaded.value = true
})
</script>

<template>
  <div>
    <AppTopBar :title="t('title')" back-to="/app/orders" />

    <div class="flex h-10 items-center gap-1">
      <p class="min-w-0 flex-1 truncate px-1 text-[15px] font-medium">{{ weekLabel }}</p>
      <NuxtLink v-if="!isCurrentWeek" :to="{ query: {} }" replace class="flex h-9 shrink-0 items-center px-2 text-sm text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4">{{ t('period.thisWeek') }}</NuxtLink>
      <NuxtLink :to="{ query: { week: addDays(monday, -7) } }" replace class="flex size-9 shrink-0 items-center justify-center text-[var(--ink)]" :aria-label="t('period.previous')">
        <UIcon name="i-lucide-chevron-left" class="size-5" />
      </NuxtLink>
      <NuxtLink v-if="!isCurrentWeek" :to="{ query: { week: addDays(monday, 7) } }" replace class="flex size-9 shrink-0 items-center justify-center text-[var(--ink)]" :aria-label="t('period.next')">
        <UIcon name="i-lucide-chevron-right" class="size-5" />
      </NuxtLink>
      <span v-else class="flex size-9 shrink-0 items-center justify-center text-[var(--faint)]">
        <UIcon name="i-lucide-chevron-right" class="size-5" />
      </span>
    </div>

    <div v-if="hasLoaded" class="space-y-2">
      <p v-if="startDate && chargeDate < startDate" class="px-1 text-[13px] leading-snug text-[var(--danger)]">
        {{ t('beforeStart', { date: formatWorkDate(startDate) }) }}
      </p>

      <section v-if="isEmpty" class="rounded-[10px] border border-[var(--line)] bg-white p-3">
        <h2 class="font-semibold">{{ t('emptyTitle') }}</h2>
        <p class="mt-1 text-sm leading-relaxed text-[var(--muted)]">{{ t('emptyText') }}</p>
      </section>

      <template v-if="proposals.length > 0">
        <h2 class="px-1 pt-1 text-xs text-[var(--muted)]">{{ t('proposalsTitle') }}</h2>
        <div v-for="proposal in proposals" :key="proposal.id" class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
          <label class="flex min-h-14 cursor-pointer items-center gap-3 px-3 py-2">
            <UCheckbox v-model="proposal.isSelected" size="lg" :aria-label="proposal.order.title" />
            <span class="min-w-0 flex-1">
              <span class="block truncate font-medium">{{ proposal.order.title }}</span>
              <span class="block truncate text-[13px] text-[var(--muted)]">
                {{ [machineName(proposal.equipmentId), t(`pricingMethods.${proposal.method}`)].filter(Boolean).join(' · ') }}
              </span>
            </span>
          </label>
          <div class="px-3 py-2">
            <ul class="text-sm">
              <li v-for="entry in proposal.entries" :key="entry.id" class="flex min-h-7 items-center justify-between gap-3">
                <NuxtLink :to="`/app/work/${entry.id}`" class="text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4">
                  {{ formatWorkDate(entry.work_date, { weekday: 'short', day: 'numeric', month: 'short' }) }}
                </NuxtLink>
                <span class="text-[var(--muted)] tabular-nums">{{ formatAmount(entry) }}</span>
              </li>
            </ul>
            <p class="pt-1 text-[13px] text-[var(--muted)]">
              {{ calculationOf(proposal).amountMinor > 0
                ? t('calculated', { quantity: formatQuantity(proposal.method, calculationOf(proposal).quantity), amount: formatMoney(calculationOf(proposal).amountMinor) })
                : t('noRate') }}
            </p>
          </div>
          <div class="grid grid-cols-3 divide-x divide-[var(--line)]">
            <label class="block min-w-0 px-3 py-2">
              <span class="block truncate text-[13px] text-[var(--muted)]">{{ t('quantity') }}</span>
              <UInput v-model="proposal.quantity" inputmode="decimal" variant="none" class="w-full" :ui="PLAIN_INPUT_UI" @update:model-value="onQuantityInput(proposal)" />
            </label>
            <label class="block min-w-0 px-3 py-2">
              <span class="block truncate text-[13px] text-[var(--muted)]">{{ t('rate') }}</span>
              <UInput v-model="proposal.unitPrice" inputmode="decimal" variant="none" class="w-full" :ui="PLAIN_INPUT_UI" @update:model-value="refreshProposal(proposal)" />
            </label>
            <label class="block min-w-0 px-3 py-2">
              <span class="block truncate text-[13px] text-[var(--muted)]">{{ t('amount', { currency: company?.currency_code }) }}</span>
              <UInput v-model="proposal.amount" inputmode="decimal" variant="none" class="w-full font-semibold" :ui="PLAIN_INPUT_UI" @update:model-value="proposal.isAmountManual = true" />
            </label>
          </div>
          <div v-if="isByHand(proposal)" class="px-3 py-2">
            <label class="block">
              <span class="block truncate text-[13px] text-[var(--muted)]">{{ t('reason') }}</span>
              <UInput v-model="proposal.reason" maxlength="500" variant="none" class="w-full" :ui="PLAIN_INPUT_UI" />
            </label>
            <button type="button" class="flex h-9 items-center gap-1 text-sm text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4" @click="resetProposal(proposal)">
              {{ t('backToCalculation') }}
            </button>
          </div>
          <p v-if="proposal.isSelected && problemOf(proposal)" class="px-3 py-2 text-[13px] text-[var(--danger)]">{{ t(problemOf(proposal) ?? '') }}</p>
        </div>
      </template>

      <template v-if="looseEntries.length > 0">
        <h2 class="px-1 pt-2 text-xs text-[var(--muted)]">{{ t('looseTitle') }}</h2>
        <ul class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
          <li v-for="entry in looseEntries" :key="entry.id" class="px-3 py-2">
            <div class="flex items-center gap-3">
              <NuxtLink :to="`/app/work/${entry.id}`" class="min-w-0 flex-1 text-[var(--ink)]">
                <p class="truncate font-medium">{{ machineName(entry.equipment_id) }}</p>
                <p class="truncate text-[13px] text-[var(--muted)]">
                  {{ [formatWorkDate(entry.work_date, { weekday: 'short', day: 'numeric', month: 'short' }), entry.place].filter(Boolean).join(' · ') }}
                </p>
              </NuxtLink>
              <span class="shrink-0 font-medium tabular-nums">{{ formatAmount(entry) }}</span>
            </div>
            <div v-if="orderItems.length > 0" class="flex pt-1.5 pb-0.5">
              <AppPicker
                :model-value="null"
                :items="orderItems"
                :title="t('chooseOrder')"
                is-chip
                @update:model-value="orderId => orderId && assignOrder(entry, orderId)"
              />
            </div>
          </li>
        </ul>
        <p class="px-1 text-[13px] leading-snug text-[var(--muted)]">{{ orderItems.length > 0 ? t('looseText') : t('looseNoOrders') }}</p>
        <UButton v-if="orderItems.length === 0" to="/app/orders/new" icon="i-lucide-plus" class="h-12 w-full justify-center rounded-[10px] text-base font-semibold">{{ t('addOrder') }}</UButton>
      </template>

      <template v-if="manualOrders.length > 0">
        <h2 class="px-1 pt-2 text-xs text-[var(--muted)]">{{ t('manualTitle') }}</h2>
        <ul class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
          <li v-for="item in manualOrders" :key="item.order.id" class="flex min-h-[52px] items-center gap-3 px-3 py-2">
            <div class="min-w-0 flex-1">
              <p class="truncate font-medium">{{ item.order.title }}</p>
              <p class="truncate text-[13px] text-[var(--muted)]">
                {{ [
                  item.count > 0 ? t('orders.uncharged', { count: item.count }) : null,
                  contractLeft(item.order) !== null ? t('contractLeft', { left: formatMoney(Math.max(contractLeft(item.order) ?? 0, 0)) }) : null,
                ].filter(Boolean).join(' · ') }}
              </p>
            </div>
            <NuxtLink :to="chargeLink(item.order)" class="flex h-9 shrink-0 items-center rounded-lg border border-[var(--line)] bg-white px-3 text-sm text-[var(--ink)]">
              {{ t('charge') }}
            </NuxtLink>
          </li>
        </ul>
        <p class="px-1 text-[13px] leading-snug text-[var(--muted)]">{{ t('manualText') }}</p>
      </template>

      <NuxtLink
        v-if="reviewCount > 0"
        :to="{ path: '/app/work', query: { week: monday } }"
        class="flex min-h-[52px] items-center gap-3 rounded-[10px] border border-[var(--review-line)] bg-[var(--review-bg)] px-3 py-2 text-[var(--ink)]"
      >
        <UIcon name="i-lucide-pencil" class="size-[18px] shrink-0 text-[var(--review-ink)]" />
        <span class="min-w-0 flex-1 text-sm">
          {{ t('reviewSkipped', { count: reviewCount }) }}
          <span class="block text-[13px] text-[var(--review-ink)]">{{ t('openReview') }}</span>
        </span>
        <UIcon name="i-lucide-chevron-right" class="size-[18px] shrink-0 text-[var(--review-ink)]" />
      </NuxtLink>
    </div>

    <AppActionBar v-if="hasLoaded && proposals.length > 0">
      <template #top>
        <div class="flex items-baseline gap-3">
          <span class="min-w-0 flex-1 truncate text-[13px] text-[var(--muted)]">
            {{ t('selectedTotal', { count: selected.length }) }} · {{ t('chargeDateText', { date: formatWorkDate(chargeDate) }) }}
          </span>
          <span class="shrink-0 text-lg font-semibold tabular-nums">{{ formatMoney(selectedTotal) }}</span>
        </div>
      </template>
      <UButton :loading="isSaving" :disabled="selected.length === 0 || hasErrors" @click="chargeSelected">{{ t('chargeSelected') }}</UButton>
    </AppActionBar>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Charge the week",
    "beforeStart": "This week is earlier than the start of tracking ({date}): its charges will not be counted in debts.",
    "emptyTitle": "Nothing to charge",
    "emptyText": "All work of this week is charged, or there was no work.",
    "proposalsTitle": "Ready to charge",
    "calculated": "By the work entries: {quantity}, {amount}",
    "quantity": "Quantity",
    "amount": "Amount, {currency}",
    "reason": "Why it differs from the calculation",
    "backToCalculation": "Back to the calculation",
    "rate": "Rate",
    "noRate": "No rate is set yet: type the rate here.",
    "selectedTotal": "Chosen: {count}",
    "chargeDateText": "charge date {date}",
    "chargeSelected": "Charge the chosen",
    "chargedToast": "Charged: {count}, {amount}",
    "looseTitle": "Work without an order",
    "looseText": "Choose an order and the work joins the charges above.",
    "looseNoOrders": "There are no active orders yet. Add an order to charge this work.",
    "chooseOrder": "Choose an order",
    "addOrder": "Add an order",
    "manualTitle": "Charged by hand",
    "manualText": "Fixed prices with something left to charge, and work that does not fit the pricing of its machine in the order. Open the charge and set the amount yourself.",
    "contractLeft": "still to charge {left}",
    "charge": "Charge",
    "reviewSkipped": "Entries marked \"To clarify\" are not offered: {count}",
    "openReview": "Open the work week"
  },
  "th": {
    "title": "เรียกเก็บประจำสัปดาห์",
    "beforeStart": "สัปดาห์นี้อยู่ก่อนวันเริ่มบันทึก ({date}): รายการเรียกเก็บจะไม่นับรวมในยอดค้าง",
    "emptyTitle": "ไม่มีอะไรต้องเรียกเก็บ",
    "emptyText": "งานของสัปดาห์นี้เรียกเก็บครบแล้ว หรือไม่มีงาน",
    "proposalsTitle": "พร้อมเรียกเก็บ",
    "calculated": "ตามรายการงาน: {quantity} {amount}",
    "quantity": "จำนวน",
    "amount": "ยอดเงิน {currency}",
    "reason": "ทำไมไม่ตรงกับที่คำนวณ",
    "backToCalculation": "กลับไปใช้ยอดที่คำนวณ",
    "rate": "ราคา",
    "noRate": "ยังไม่ได้กำหนดราคา พิมพ์ราคาที่นี่",
    "selectedTotal": "เลือกแล้ว: {count}",
    "chargeDateText": "วันที่เรียกเก็บ {date}",
    "chargeSelected": "เรียกเก็บรายการที่เลือก",
    "chargedToast": "เรียกเก็บแล้ว: {count} รายการ {amount}",
    "looseTitle": "งานที่ไม่มีออเดอร์",
    "looseText": "เลือกออเดอร์ แล้วงานจะไปรวมกับรายการเรียกเก็บด้านบน",
    "looseNoOrders": "ยังไม่มีออเดอร์ที่กำลังทำ เพิ่มออเดอร์เพื่อเรียกเก็บงานนี้",
    "chooseOrder": "เลือกออเดอร์",
    "addOrder": "เพิ่มออเดอร์",
    "manualTitle": "เรียกเก็บเอง",
    "manualText": "ราคาเหมาที่ยังเรียกเก็บไม่ครบ และงานที่ไม่ตรงกับวิธีคิดราคาของเครื่องจักรในออเดอร์ เปิดรายการเรียกเก็บแล้วกำหนดยอดเอง",
    "contractLeft": "เหลือเรียกเก็บ {left}",
    "charge": "เรียกเก็บ",
    "reviewSkipped": "รายการที่ \"ต้องตรวจสอบ\" จะไม่แสดงให้เลือก: {count}",
    "openReview": "เปิดสัปดาห์งาน"
  },
  "ru": {
    "title": "Начислить за неделю",
    "beforeStart": "Эта неделя раньше начала учета ({date}): ее начисления не попадут в долги.",
    "emptyTitle": "Начислять нечего",
    "emptyText": "Вся работа этой недели начислена, или работы не было.",
    "proposalsTitle": "Готово к начислению",
    "calculated": "По записям о работе: {quantity}, {amount}",
    "quantity": "Количество",
    "amount": "Сумма, {currency}",
    "reason": "Почему отличается от расчета",
    "backToCalculation": "Вернуть расчет",
    "rate": "Ставка",
    "noRate": "Ставка пока не указана: введите ее здесь.",
    "selectedTotal": "Выбрано: {count}",
    "chargeDateText": "дата начисления {date}",
    "chargeSelected": "Начислить выбранное",
    "chargedToast": "Начислено: {count}, {amount}",
    "looseTitle": "Работа без заказа",
    "looseText": "Выберите заказ, и работа перейдет в начисления выше.",
    "looseNoOrders": "Активных заказов пока нет. Добавьте заказ, чтобы начислить эту работу.",
    "chooseOrder": "Выберите заказ",
    "addOrder": "Добавить заказ",
    "manualTitle": "Начисляется вручную",
    "manualText": "Фиксированные цены, по которым еще есть что начислить, и работа, которая не подходит под способ оплаты своей машины в заказе. Откройте начисление и укажите сумму сами.",
    "contractLeft": "осталось начислить {left}",
    "charge": "Начислить",
    "reviewSkipped": "Записи с отметкой \"Уточнить\" не предлагаются: {count}",
    "openReview": "Открыть неделю работы"
  }
}
</i18n>
