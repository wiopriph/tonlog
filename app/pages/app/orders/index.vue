<script setup lang="ts">
import type { Contact } from '~/utils/expenses'
import type { Order, OrderBalance } from '~/utils/orders'

definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const { formatMoney } = useMoney()
const { formatRate } = useOrderFormat()

useHead({ title: () => t('title') })

const orders = ref<Order[]>([])
const contacts = ref<Contact[]>([])
const balances = ref<Record<string, OrderBalance>>({})
const hasLoaded = ref(false)
const isCompletedShown = ref(false)

const completedCount = computed(() => orders.value.filter(order => order.status === 'completed').length)
const visibleOrders = computed(() => orders.value.filter(order => (order.status === 'completed') === isCompletedShown.value))

function summary(order: Order): string {
  const contactName = contacts.value.find(contact => contact.id === order.contact_id)?.name
  // The default name already starts with the client.
  const shownContact = contactName && !order.title.includes(contactName) ? contactName : null
  return [shownContact, formatRate(order.pricing_method, order.unit_price_minor)].filter(Boolean).join(' · ')
}

function debt(order: Order): number {
  return balances.value[order.id]?.balance_minor ?? 0
}

onMounted(async () => {
  const [ordersResult, contactsResult, balancesResult] = await Promise.all([
    supabase.from('orders').select('*').order('created_at', { ascending: false }),
    supabase.from('contacts').select('*'),
    supabase.from('order_balances').select('*'),
  ])
  if (ordersResult.error || contactsResult.error || balancesResult.error) {
    toast.add({ title: t('errors.unknown'), color: 'error' })
    return
  }
  orders.value = ordersResult.data
  contacts.value = contactsResult.data
  balances.value = Object.fromEntries((balancesResult.data as OrderBalance[]).map(balance => [balance.order_id, balance]))
  hasLoaded.value = true
})
</script>

<template>
  <div>
    <AppTopBar :title="t('title')" back-to="/app/more" add-to="/app/orders/new">
      <NuxtLink to="/app/charges" class="flex h-9 shrink-0 items-center px-2 text-sm text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4">{{ t('charges') }}</NuxtLink>
    </AppTopBar>

    <section v-if="hasLoaded && orders.length === 0" class="rounded-[10px] border border-[var(--line)] bg-white p-3">
      <h2 class="font-semibold">{{ t('emptyTitle') }}</h2>
      <p class="mt-1 text-sm leading-relaxed text-[var(--muted)]">{{ t('emptyText') }}</p>
    </section>

    <div v-else-if="hasLoaded" class="space-y-2">
      <UButton to="/app/charges/week" color="neutral" variant="outline" icon="i-lucide-receipt-text" class="h-11 w-full justify-center rounded-[10px] text-base">
        {{ t('chargeWeek') }}
      </UButton>

      <ul v-if="visibleOrders.length > 0" class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
        <li v-for="order in visibleOrders" :key="order.id">
          <NuxtLink :to="`/app/orders/${order.id}`" class="flex min-h-[52px] items-center gap-3 px-3 py-2 text-[var(--ink)]">
            <div class="min-w-0 flex-1">
              <p class="truncate font-medium">{{ order.title }}</p>
              <p class="truncate text-[13px] text-[var(--muted)]">{{ summary(order) }}</p>
              <p v-if="(balances[order.id]?.uncharged_count ?? 0) > 0" class="truncate text-[13px] text-[var(--muted)]">
                {{ t('orders.uncharged', { count: balances[order.id]?.uncharged_count }) }}
              </p>
            </div>
            <div v-if="debt(order) !== 0" class="flex shrink-0 flex-col items-end">
              <span class="font-medium tabular-nums">{{ formatMoney(Math.abs(debt(order))) }}</span>
              <span class="text-[13px] text-[var(--muted)]">{{ debt(order) > 0 ? t('owes') : t('advance') }}</span>
            </div>
            <UIcon name="i-lucide-chevron-right" class="size-[18px] shrink-0 text-[var(--faint)]" />
          </NuxtLink>
        </li>
      </ul>
      <p v-else class="px-1 text-sm text-[var(--muted)]">{{ isCompletedShown ? t('noCompleted') : t('noActive') }}</p>

      <p v-if="visibleOrders.length > 0" class="px-1 text-[13px] leading-snug text-[var(--muted)]">{{ t('amountHelp') }}</p>

      <button v-if="completedCount > 0 || isCompletedShown" type="button" class="flex h-10 items-center px-1 text-sm text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4" @click="isCompletedShown = !isCompletedShown">
        {{ isCompletedShown ? t('showActive') : t('showCompleted', { count: completedCount }) }}
      </button>
    </div>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Orders",
    "chargeWeek": "Charge the week",
    "advance": "advance",
    "amountHelp": "The amount on the right is what the client still owes for the order.",
    "emptyTitle": "No orders yet",
    "emptyText": "An order is one job for a client: who pays, where the machines work and at what price. Work entries are then charged to the client from the order.",
    "noActive": "No active orders.",
    "noCompleted": "No completed orders.",
    "showCompleted": "Show completed ({count})",
    "showActive": "Show active",
    "charges": "Charges",
    "owes": "owes"
  },
  "th": {
    "title": "ออเดอร์",
    "chargeWeek": "เรียกเก็บประจำสัปดาห์",
    "advance": "รับล่วงหน้า",
    "amountHelp": "ยอดทางขวาคือยอดที่ลูกค้ายังค้างสำหรับออเดอร์นั้น",
    "emptyTitle": "ยังไม่มีออเดอร์",
    "emptyText": "ออเดอร์คืองานหนึ่งงานของลูกค้า: ใครจ่าย เครื่องจักรทำงานที่ไหน และราคาเท่าไร จากนั้นรายการงานจะถูกเรียกเก็บจากลูกค้าผ่านออเดอร์",
    "noActive": "ไม่มีออเดอร์ที่กำลังทำ",
    "noCompleted": "ไม่มีออเดอร์ที่เสร็จแล้ว",
    "showCompleted": "แสดงที่เสร็จแล้ว ({count})",
    "showActive": "แสดงที่กำลังทำ",
    "charges": "รายการเรียกเก็บ",
    "owes": "ค้าง"
  },
  "ru": {
    "title": "Заказы",
    "chargeWeek": "Начислить за неделю",
    "advance": "аванс",
    "amountHelp": "Сумма справа - это то, что клиент еще должен по заказу.",
    "emptyTitle": "Заказов пока нет",
    "emptyText": "Заказ - это одна работа для клиента: кто платит, где работает техника и по какой цене. Записи о работе потом начисляются клиенту из заказа.",
    "noActive": "Активных заказов нет.",
    "noCompleted": "Завершенных заказов нет.",
    "showCompleted": "Показать завершенные ({count})",
    "showActive": "Показать активные",
    "charges": "Начисления",
    "owes": "должен"
  }
}
</i18n>
