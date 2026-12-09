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

function balanceText(order: Order): string {
  const balance = balances.value[order.id]?.balance_minor ?? 0
  if (balance === 0) {
    return ''
  }
  return balance > 0 ? formatMoney(balance) : t('advance', { amount: formatMoney(-balance) })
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
  <div class="space-y-4">
    <UButton to="/app/more" color="neutral" variant="link" icon="i-lucide-chevron-left" class="px-0">{{ t('common.back') }}</UButton>
    <div class="flex items-center justify-between gap-3">
      <h1 class="text-2xl font-semibold">{{ t('title') }}</h1>
      <UButton to="/app/orders/new" icon="i-lucide-plus">{{ t('common.add') }}</UButton>
    </div>

    <section v-if="hasLoaded && orders.length === 0" class="rounded-lg border border-[var(--line)] bg-white p-4">
      <h2 class="font-semibold">{{ t('emptyTitle') }}</h2>
      <p class="mt-1 text-sm leading-relaxed text-[var(--muted)]">{{ t('emptyText') }}</p>
    </section>

    <template v-else-if="hasLoaded">
      <UButton to="/app/charges/week" color="neutral" variant="outline" icon="i-lucide-calendar-check" block>{{ t('chargeWeek') }}</UButton>

      <ul v-if="visibleOrders.length > 0" class="divide-y divide-[var(--line)] rounded-lg border border-[var(--line)] bg-white">
        <li v-for="order in visibleOrders" :key="order.id">
          <NuxtLink :to="`/app/orders/${order.id}`" class="flex items-start gap-3 px-4 py-3 text-[var(--ink)]">
            <div class="min-w-0 flex-1">
              <p class="truncate font-medium">{{ order.title }}</p>
              <p class="truncate text-sm text-[var(--muted)]">{{ summary(order) }}</p>
              <UBadge v-if="(balances[order.id]?.uncharged_count ?? 0) > 0" color="warning" variant="subtle" class="mt-1">
                {{ t('orders.uncharged', { count: balances[order.id]?.uncharged_count }) }}
              </UBadge>
            </div>
            <span v-if="balanceText(order)" class="shrink-0 text-right font-medium tabular-nums">{{ balanceText(order) }}</span>
            <UIcon name="i-lucide-chevron-right" class="mt-1 size-4 shrink-0 text-[var(--muted)]" />
          </NuxtLink>
        </li>
      </ul>
      <p v-else class="text-sm text-[var(--muted)]">{{ isCompletedShown ? t('noCompleted') : t('noActive') }}</p>

      <p v-if="visibleOrders.length > 0" class="text-sm text-[var(--muted)]">{{ t('amountHelp') }}</p>

      <UButton v-if="completedCount > 0 || isCompletedShown" color="neutral" variant="link" class="px-0" @click="isCompletedShown = !isCompletedShown">
        {{ isCompletedShown ? t('showActive') : t('showCompleted', { count: completedCount }) }}
      </UButton>
    </template>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Orders",
    "chargeWeek": "Charge the week",
    "advance": "advance {amount}",
    "amountHelp": "The amount on the right is what the client still owes for the order.",
    "emptyTitle": "No orders yet",
    "emptyText": "An order is one job for a client: who pays, where the machines work and at what price. Work entries are then charged to the client from the order.",
    "noActive": "No active orders.",
    "noCompleted": "No completed orders.",
    "showCompleted": "Show completed ({count})",
    "showActive": "Show active"
  },
  "th": {
    "title": "ออเดอร์",
    "chargeWeek": "เรียกเก็บประจำสัปดาห์",
    "advance": "รับล่วงหน้า {amount}",
    "amountHelp": "ยอดทางขวาคือยอดที่ลูกค้ายังค้างสำหรับออเดอร์นั้น",
    "emptyTitle": "ยังไม่มีออเดอร์",
    "emptyText": "ออเดอร์คืองานหนึ่งงานของลูกค้า: ใครจ่าย เครื่องจักรทำงานที่ไหน และราคาเท่าไร จากนั้นรายการงานจะถูกเรียกเก็บจากลูกค้าผ่านออเดอร์",
    "noActive": "ไม่มีออเดอร์ที่กำลังทำ",
    "noCompleted": "ไม่มีออเดอร์ที่เสร็จแล้ว",
    "showCompleted": "แสดงที่เสร็จแล้ว ({count})",
    "showActive": "แสดงที่กำลังทำ"
  },
  "ru": {
    "title": "Заказы",
    "chargeWeek": "Начислить за неделю",
    "advance": "аванс {amount}",
    "amountHelp": "Сумма справа - это то, что клиент еще должен по заказу.",
    "emptyTitle": "Заказов пока нет",
    "emptyText": "Заказ - это одна работа для клиента: кто платит, где работает техника и по какой цене. Записи о работе потом начисляются клиенту из заказа.",
    "noActive": "Активных заказов нет.",
    "noCompleted": "Завершенных заказов нет.",
    "showCompleted": "Показать завершенные ({count})",
    "showActive": "Показать активные"
  }
}
</i18n>
