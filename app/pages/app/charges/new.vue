<script setup lang="ts">
import type { Equipment } from '~/utils/equipment'
import type { Order, OrderBalance, OrderRate } from '~/utils/orders'

definePageMeta({ layout: 'app' })

interface Draft {
  order: Order
  rates: OrderRate[]
  equipmentId?: string
  from?: string
  to?: string
  amountMinor?: number
}

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const route = useRoute()
const { orderSummary } = useOrderFormat()

useHead({ title: () => t('title') })

const machines = ref<Equipment[]>([])
const activeOrders = ref<Order[]>([])
const draft = ref<Draft | null>(null)
const hasLoaded = ref(false)

function queryText(name: string): string | undefined {
  const value = route.query[name]
  return typeof value === 'string' && value ? value : undefined
}

const orderId = computed(() => queryText('order'))
const backTo = computed(() => orderId.value ? `/app/orders/${orderId.value}` : '/app/orders')

// Without a machine and a period in the address the form opens on the oldest uncharged work of the order.
async function loadDraft(id: string) {
  const [orderResult, balanceResult, ratesResult, entriesResult] = await Promise.all([
    supabase.from('orders').select('*').eq('id', id).maybeSingle(),
    supabase.from('order_balances').select('*').eq('order_id', id).maybeSingle(),
    supabase.from('order_rates').select('*').eq('order_id', id),
    supabase
      .from('work_entries')
      .select('equipment_id, work_date')
      .eq('order_id', id)
      .is('charge_id', null)
      .eq('needs_review', false)
      .order('work_date'),
  ])
  if (orderResult.error || ratesResult.error || entriesResult.error) {
    toast.add({ title: t('errors.unknown'), color: 'error' })
    return
  }
  const order = orderResult.data
  if (!order) {
    draft.value = null
    return
  }
  const balance = balanceResult.data as OrderBalance | null
  const queryFrom = queryText('from')
  const queryTo = queryText('to')
  const equipmentId = queryText('equipment') ?? entriesResult.data[0]?.equipment_id
  const dates = entriesResult.data.filter(entry => entry.equipment_id === equipmentId).map(entry => entry.work_date)
  const contractLeft = order.pricing_method === FIXED_METHOD && order.unit_price_minor
    ? order.unit_price_minor - (balance?.charged_minor ?? 0)
    : 0
  draft.value = {
    order,
    rates: ratesResult.data,
    equipmentId,
    from: isIsoDate(queryFrom) ? queryFrom : dates[0],
    to: isIsoDate(queryTo) ? queryTo : dates[dates.length - 1],
    amountMinor: contractLeft > 0 ? contractLeft : undefined,
  }
}

async function load() {
  hasLoaded.value = false
  draft.value = null
  if (orderId.value) {
    await loadDraft(orderId.value)
  }
  else {
    const { data, error } = await supabase.from('orders').select('*').eq('status', 'active').order('created_at', { ascending: false })
    if (error) {
      toast.add({ title: t(errorKey(error)), color: 'error' })
      return
    }
    activeOrders.value = data
  }
  hasLoaded.value = true
}

watch(orderId, load)

onMounted(async () => {
  const [machinesResult] = await Promise.all([
    supabase.from('equipment').select('*').order('name'),
    load(),
  ])
  if (machinesResult.error) {
    toast.add({ title: t(errorKey(machinesResult.error)), color: 'error' })
    return
  }
  machines.value = machinesResult.data
})
</script>

<template>
  <div>
    <AppTopBar :title="t('title')" :back-to="backTo" />

    <template v-if="hasLoaded && draft">
      <NuxtLink :to="`/app/orders/${draft.order.id}`" class="mb-2 flex min-h-12 items-center gap-2 rounded-[10px] border border-[var(--line)] bg-white px-3 text-[var(--ink)]">
        <span class="w-[92px] shrink-0 text-sm text-[var(--muted)]">{{ t('order') }}</span>
        <span class="min-w-0 flex-1 truncate">{{ draft.order.title }}</span>
        <UIcon name="i-lucide-chevron-right" class="size-[18px] shrink-0 text-[var(--faint)]" />
      </NuxtLink>
      <ChargeForm
        :key="draft.order.id"
        :order="draft.order"
        :machines="machines"
        :rates="draft.rates"
        :initial-equipment-id="draft.equipmentId"
        :initial-from="draft.from"
        :initial-to="draft.to"
        :initial-amount-minor="draft.amountMinor"
        @saved="navigateTo(backTo)"
      />
    </template>

    <p v-else-if="hasLoaded && orderId" class="px-1 pt-3 text-[var(--muted)]">{{ t('errors.order_not_found') }}</p>

    <div v-else-if="hasLoaded" class="space-y-2">
      <p class="px-1 text-[13px] leading-snug text-[var(--muted)]">{{ t('chooseOrder') }}</p>
      <ul v-if="activeOrders.length > 0" class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
        <li v-for="order in activeOrders" :key="order.id">
          <NuxtLink :to="{ query: { order: order.id } }" class="flex min-h-[52px] items-center gap-3 px-3 py-2 text-[var(--ink)]">
            <div class="min-w-0 flex-1">
              <p class="truncate font-medium">{{ order.title }}</p>
              <p class="truncate text-[13px] text-[var(--muted)]">{{ orderSummary(order) }}</p>
            </div>
            <UIcon name="i-lucide-chevron-right" class="size-[18px] shrink-0 text-[var(--faint)]" />
          </NuxtLink>
        </li>
      </ul>
      <UButton v-else to="/app/orders/new" icon="i-lucide-plus" class="h-12 w-full justify-center rounded-[10px] text-base font-semibold">{{ t('addOrder') }}</UButton>
    </div>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "New charge",
    "chooseOrder": "Choose the order to charge.",
    "addOrder": "Add an order",
    "order": "Order"
  },
  "th": {
    "title": "รายการเรียกเก็บใหม่",
    "chooseOrder": "เลือกออเดอร์ที่จะเรียกเก็บ",
    "addOrder": "เพิ่มออเดอร์",
    "order": "ออเดอร์"
  },
  "ru": {
    "title": "Новое начисление",
    "chooseOrder": "Выберите заказ, по которому начислить.",
    "addOrder": "Добавить заказ",
    "order": "Заказ"
  }
}
</i18n>
