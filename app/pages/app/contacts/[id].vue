<script setup lang="ts">
import type { Equipment } from '~/utils/equipment'
import type { Contact, Expense } from '~/utils/expenses'
import type { Charge, Order, OrderBalance } from '~/utils/orders'
import type { ContactBalance, Payment } from '~/utils/payments'

definePageMeta({ layout: 'app' })

const RECENT_LIMIT = 20

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const route = useRoute()
const { formatDate } = useLocaleDate()
const { formatMoney } = useMoney()
const { company } = useAccount()
const { formatRate } = useOrderFormat()

const contact = ref<Contact | null>(null)
const machines = ref<Equipment[]>([])
const purchases = ref<Expense[]>([])
const payments = ref<Payment[]>([])
const orders = ref<Order[]>([])
const orderBalances = ref<Record<string, OrderBalance>>({})
const charges = ref<Charge[]>([])
const balance = ref<ContactBalance | null>(null)
const hasLoaded = ref(false)
const isArchiving = ref(false)

useHead({ title: () => contact.value?.name ?? t('title') })

const recentPurchases = computed(() => purchases.value.slice(0, RECENT_LIMIT))
const purchasesTotal = computed(() => sumExpenses(purchases.value))
const recentPayments = computed(() => payments.value.slice(0, RECENT_LIMIT))
const recentCharges = computed(() => charges.value.slice(0, RECENT_LIMIT))
const expenseDescriptions = computed(() => Object.fromEntries(purchases.value.map(expense => [expense.id, expense.description])))

// The two sides are shown apart; the net line is only a hint and settles nothing.
const net = computed(() => balance.value ? balance.value.receivable_minor - balance.value.payable_minor : 0)
const netLabel = computed(() => {
  if (net.value === 0) {
    return t('netZero')
  }
  return net.value > 0 ? t('netOurs') : t('netTheirs')
})

function orderDetails(order: Order): string {
  const debt = orderBalances.value[order.id]?.balance_minor ?? 0
  return [
    formatRate(order.pricing_method, order.unit_price_minor),
    order.status === 'completed' ? t('orders.completed') : null,
    debt > 0 ? t('orderOwes', { amount: formatMoney(debt) }) : null,
    debt < 0 ? t('orderAdvance', { amount: formatMoney(-debt) }) : null,
  ].filter(Boolean).join(' · ')
}

function paymentLink(direction: 'in' | 'out') {
  return { path: '/app/money/new', query: { direction, contact: contact.value?.id } }
}

async function loadBalance(contactId: string) {
  const { data } = await supabase.from('contact_balances').select('*').eq('contact_id', contactId).maybeSingle()
  balance.value = data as ContactBalance | null
}

async function onSaved(saved: Contact) {
  contact.value = saved
  await loadBalance(saved.id)
}

async function setArchived(shouldArchive: boolean) {
  if (!contact.value) {
    return
  }
  isArchiving.value = true
  const { data, error } = await supabase
    .from('contacts')
    .update({ archived_at: shouldArchive ? new Date().toISOString() : null })
    .eq('id', contact.value.id)
    .select()
    .single()
  isArchiving.value = false
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  contact.value = data
  toast.add({ title: t('common.saved'), color: 'success' })
}

onMounted(async () => {
  const contactId = String(route.params.id)
  let paymentsQuery = supabase
    .from('payments')
    .select('*')
    .eq('contact_id', contactId)
    .order('payment_date', { ascending: false })
    .order('created_at', { ascending: false })
  let chargesQuery = supabase
    .from('charges')
    .select('*')
    .eq('contact_id', contactId)
    .order('charge_date', { ascending: false })
    .order('created_at', { ascending: false })
  // Payments and charges before the start of tracking are already inside the opening amounts.
  if (company.value?.tracking_start_on) {
    paymentsQuery = paymentsQuery.gte('payment_date', company.value.tracking_start_on)
    chargesQuery = chargesQuery.gte('charge_date', company.value.tracking_start_on)
  }
  const [contactResult, machinesResult, purchasesResult, paymentsResult, ordersResult, orderBalancesResult, chargesResult] = await Promise.all([
    supabase.from('contacts').select('*').eq('id', contactId).maybeSingle(),
    supabase.from('equipment').select('*'),
    supabase
      .from('expenses')
      .select('*')
      .eq('contact_id', contactId)
      .order('expense_date', { ascending: false })
      .order('created_at', { ascending: false }),
    paymentsQuery,
    supabase.from('orders').select('*').eq('contact_id', contactId).order('created_at', { ascending: false }),
    supabase.from('order_balances').select('*').eq('contact_id', contactId),
    chargesQuery,
    loadBalance(contactId),
  ])
  if (contactResult.error || machinesResult.error || purchasesResult.error || paymentsResult.error
    || ordersResult.error || orderBalancesResult.error || chargesResult.error) {
    toast.add({ title: t('errors.unknown'), color: 'error' })
    return
  }
  contact.value = contactResult.data
  machines.value = machinesResult.data
  purchases.value = purchasesResult.data
  payments.value = paymentsResult.data
  orders.value = ordersResult.data
  orderBalances.value = Object.fromEntries((orderBalancesResult.data as OrderBalance[]).map(item => [item.order_id, item]))
  charges.value = chargesResult.data
  hasLoaded.value = true
})
</script>

<template>
  <div class="space-y-4">
    <UButton to="/app/contacts" color="neutral" variant="link" icon="i-lucide-chevron-left" class="px-0">{{ t('common.back') }}</UButton>

    <p v-if="hasLoaded && !contact" class="text-[var(--muted)]">{{ t('errors.contact_not_found') }}</p>

    <template v-else-if="contact">
      <h1 class="text-2xl font-semibold">{{ contact.name }}</h1>

      <UAlert
        v-if="contact.archived_at"
        color="neutral"
        variant="subtle"
        icon="i-lucide-archive"
        :title="t('archivedTitle', { date: formatDate(contact.archived_at) })"
        :description="t('archivedText')"
      />

      <section v-if="balance" class="space-y-3 rounded-lg border border-[var(--line)] bg-white p-4">
        <dl class="space-y-2">
          <div>
            <div class="flex justify-between gap-3 font-medium">
              <dt>{{ balance.receivable_minor < 0 ? t('advanceFromContact') : t('owesUs') }}</dt>
              <dd class="tabular-nums">{{ formatMoney(Math.abs(balance.receivable_minor)) }}</dd>
            </div>
            <p class="text-sm text-[var(--muted)]">
              {{ t('receivableParts', { opening: formatMoney(balance.opening_receivable_minor), charged: formatMoney(balance.charged_minor), received: formatMoney(balance.received_minor) }) }}
            </p>
          </div>
          <div>
            <div class="flex justify-between gap-3 font-medium">
              <dt>{{ balance.payable_minor < 0 ? t('ourAdvance') : t('weOwe') }}</dt>
              <dd class="tabular-nums">{{ formatMoney(Math.abs(balance.payable_minor)) }}</dd>
            </div>
            <p class="text-sm text-[var(--muted)]">
              {{ t('payableParts', { opening: formatMoney(balance.opening_payable_minor), purchased: formatMoney(balance.purchased_minor), paid: formatMoney(balance.paid_minor) }) }}
            </p>
          </div>
          <div class="flex justify-between gap-3 border-t border-[var(--line)] pt-2 text-sm">
            <dt class="text-[var(--muted)]">{{ netLabel }}</dt>
            <dd class="tabular-nums">{{ formatMoney(Math.abs(net)) }}</dd>
          </div>
        </dl>
        <div v-if="!contact.archived_at" class="flex flex-wrap gap-2">
          <UButton :to="paymentLink('in')" size="sm" color="neutral" variant="outline" icon="i-lucide-arrow-down-left">{{ t('payments.in') }}</UButton>
          <UButton :to="paymentLink('out')" size="sm" color="neutral" variant="outline" icon="i-lucide-arrow-up-right">{{ t('payments.out') }}</UButton>
        </div>
      </section>

      <section class="rounded-lg border border-[var(--line)] bg-white p-4">
        <ContactForm :contact="contact" @saved="onSaved" />
      </section>

      <section class="space-y-3">
        <div class="flex items-center justify-between gap-3">
          <h2 class="font-semibold">{{ t('ordersTitle') }}</h2>
          <UButton
            v-if="!contact.archived_at"
            :to="{ path: '/app/orders/new', query: { contact: contact.id } }"
            size="sm"
            color="neutral"
            variant="outline"
            icon="i-lucide-plus"
          >
            {{ t('addOrder') }}
          </UButton>
        </div>
        <ul v-if="orders.length > 0" class="divide-y divide-[var(--line)] rounded-lg border border-[var(--line)] bg-white">
          <li v-for="order in orders" :key="order.id">
            <NuxtLink :to="`/app/orders/${order.id}`" class="flex items-center gap-3 px-4 py-3 text-[var(--ink)]">
              <div class="min-w-0 flex-1">
                <p class="truncate font-medium">{{ order.title }}</p>
                <p class="text-sm text-[var(--muted)]">{{ orderDetails(order) }}</p>
              </div>
              <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-[var(--muted)]" />
            </NuxtLink>
          </li>
        </ul>
        <p v-else class="text-sm text-[var(--muted)]">{{ t('noOrders') }}</p>
      </section>

      <section v-if="charges.length > 0" class="space-y-3">
        <h2 class="font-semibold">{{ t('chargesTitle') }}</h2>
        <ChargeList :charges="recentCharges" :machines="machines" :orders="orders" />
        <p v-if="charges.length > RECENT_LIMIT" class="text-sm text-[var(--muted)]">{{ t('recentOnly', { count: RECENT_LIMIT }) }}</p>
      </section>

      <section class="space-y-3">
        <div class="flex items-center justify-between gap-3">
          <h2 class="font-semibold">{{ t('purchases') }}</h2>
          <UButton
            v-if="!contact.archived_at"
            :to="{ path: '/app/expenses/new', query: { contact: contact.id } }"
            size="sm"
            color="neutral"
            variant="outline"
            icon="i-lucide-plus"
          >
            {{ t('addExpense') }}
          </UButton>
        </div>
        <template v-if="purchases.length > 0">
          <p class="text-sm text-[var(--muted)]">{{ t('purchasesTotal', { amount: formatMoney(purchasesTotal) }) }}</p>
          <ExpenseList :expenses="recentPurchases" :machines="machines" />
          <p v-if="purchases.length > RECENT_LIMIT" class="text-sm text-[var(--muted)]">{{ t('recentOnly', { count: RECENT_LIMIT }) }}</p>
        </template>
        <p v-else class="text-sm text-[var(--muted)]">{{ t('noPurchases') }}</p>
      </section>

      <section class="space-y-3">
        <h2 class="font-semibold">{{ t('paymentsTitle') }}</h2>
        <template v-if="payments.length > 0">
          <PaymentList :payments="recentPayments" :expense-descriptions="expenseDescriptions" is-party-hidden />
          <p v-if="payments.length > RECENT_LIMIT" class="text-sm text-[var(--muted)]">{{ t('recentOnly', { count: RECENT_LIMIT }) }}</p>
        </template>
        <p v-else class="text-sm text-[var(--muted)]">{{ t('noPayments') }}</p>
      </section>

      <UButton
        v-if="contact.archived_at"
        color="neutral"
        variant="outline"
        icon="i-lucide-archive-restore"
        :loading="isArchiving"
        @click="setArchived(false)"
      >
        {{ t('common.restore') }}
      </UButton>
      <div v-else class="space-y-1">
        <UButton color="neutral" variant="outline" icon="i-lucide-archive" :loading="isArchiving" @click="setArchived(true)">
          {{ t('common.archive') }}
        </UButton>
        <p class="text-sm text-[var(--muted)]">{{ t('archiveHelp') }}</p>
      </div>
    </template>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Contact",
    "purchases": "Purchases",
    "addExpense": "Add expense",
    "purchasesTotal": "Bought in total: {amount}",
    "owesUs": "Owes us",
    "advanceFromContact": "Advance from the contact",
    "weOwe": "We owe",
    "ourAdvance": "Our advance",
    "receivableParts": "At the start {opening}, charged {charged}, received {received}",
    "ordersTitle": "Orders",
    "addOrder": "Add order",
    "noOrders": "No orders for this contact yet.",
    "orderOwes": "owes {amount}",
    "orderAdvance": "advance {amount}",
    "chargesTitle": "Charges",
    "payableParts": "At the start {opening}, bought {purchased}, paid {paid}",
    "netOurs": "Net, in our favour",
    "netTheirs": "Net, in their favour",
    "netZero": "Net",
    "paymentsTitle": "Payments",
    "noPayments": "No payments with this contact yet.",
    "recentOnly": "The latest {count} are shown.",
    "noPurchases": "No purchases from this contact yet.",
    "archiveHelp": "An archived contact is not offered in new entries. Its history stays.",
    "archivedTitle": "Archived on {date}",
    "archivedText": "Not offered in new entries. The history still shows it."
  },
  "th": {
    "title": "ผู้ติดต่อ",
    "purchases": "รายการซื้อ",
    "addExpense": "เพิ่มค่าใช้จ่าย",
    "purchasesTotal": "ซื้อรวมทั้งหมด: {amount}",
    "owesUs": "เขาค้างเรา",
    "advanceFromContact": "เงินล่วงหน้าจากผู้ติดต่อ",
    "weOwe": "เราค้างเขา",
    "ourAdvance": "เงินล่วงหน้าของเรา",
    "receivableParts": "ยอดเริ่มต้น {opening} เรียกเก็บ {charged} รับแล้ว {received}",
    "ordersTitle": "ออเดอร์",
    "addOrder": "เพิ่มออเดอร์",
    "noOrders": "ยังไม่มีออเดอร์ของผู้ติดต่อนี้",
    "orderOwes": "ค้าง {amount}",
    "orderAdvance": "รับล่วงหน้า {amount}",
    "chargesTitle": "รายการเรียกเก็บ",
    "payableParts": "ยอดเริ่มต้น {opening} ซื้อ {purchased} จ่ายแล้ว {paid}",
    "netOurs": "สุทธิ เขาค้างเรา",
    "netTheirs": "สุทธิ เราค้างเขา",
    "netZero": "สุทธิ",
    "paymentsTitle": "รายการเงิน",
    "noPayments": "ยังไม่มีรายการเงินกับผู้ติดต่อนี้",
    "recentOnly": "แสดง {count} รายการล่าสุด",
    "noPurchases": "ยังไม่มีรายการซื้อจากผู้ติดต่อนี้",
    "archiveHelp": "ผู้ติดต่อที่เก็บถาวรจะไม่แสดงให้เลือกในรายการใหม่ ประวัติยังคงอยู่",
    "archivedTitle": "เก็บถาวรเมื่อ {date}",
    "archivedText": "ไม่แสดงให้เลือกในรายการใหม่ ประวัติยังแสดงอยู่"
  },
  "ru": {
    "title": "Контакт",
    "purchases": "Покупки",
    "addExpense": "Добавить расход",
    "purchasesTotal": "Всего куплено: {amount}",
    "owesUs": "Должен нам",
    "advanceFromContact": "Аванс от контакта",
    "weOwe": "Мы должны",
    "ourAdvance": "Наш аванс",
    "receivableParts": "На начало {opening}, начислено {charged}, получено {received}",
    "ordersTitle": "Заказы",
    "addOrder": "Добавить заказ",
    "noOrders": "У этого контакта пока нет заказов.",
    "orderOwes": "должен {amount}",
    "orderAdvance": "аванс {amount}",
    "chargesTitle": "Начисления",
    "payableParts": "На начало {opening}, куплено {purchased}, оплачено {paid}",
    "netOurs": "Итого, в нашу пользу",
    "netTheirs": "Итого, в их пользу",
    "netZero": "Итого",
    "paymentsTitle": "Платежи",
    "noPayments": "С этим контактом пока нет платежей.",
    "recentOnly": "Показаны последние {count}.",
    "noPurchases": "У этого контакта пока нет покупок.",
    "archiveHelp": "Контакт в архиве не предлагается в новых записях. Его история остается.",
    "archivedTitle": "В архиве с {date}",
    "archivedText": "Не предлагается в новых записях. История по-прежнему его показывает."
  }
}
</i18n>
