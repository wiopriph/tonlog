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

// The card is for reading; the fields are changed on the same address with ?edit=1.
const isEditing = computed(() => route.query.edit === '1')
const cardLink = computed(() => ({ path: route.path }))
const editLink = { query: { edit: '1' } }

const fields = computed(() => {
  const current = contact.value
  if (!current) {
    return []
  }
  const oldDebts = [
    current.opening_receivable_minor ? t('oldOwesUs', { amount: formatMoney(current.opening_receivable_minor) }) : null,
    current.opening_payable_minor ? t('oldWeOwe', { amount: formatMoney(current.opening_payable_minor) }) : null,
    current.opening_note,
  ].filter(Boolean).join(' · ')
  return [
    { label: t('contactName'), value: current.contact_name },
    { label: t('phone'), value: current.phone },
    { label: t('notes'), value: current.notes, isQuiet: true },
    { label: t('oldDebts'), value: oldDebts, isQuiet: true },
  ]
})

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
  return [formatRate(order.pricing_method, order.unit_price_minor), order.status === 'completed' ? t('orders.completed') : null]
    .filter(Boolean)
    .join(' · ')
}

function orderDebt(order: Order): number {
  return orderBalances.value[order.id]?.balance_minor ?? 0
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
  await navigateTo(cardLink.value, { replace: true })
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
  await navigateTo(cardLink.value, { replace: true })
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
  <div>
    <p v-if="hasLoaded && !contact" class="px-1 pt-3 text-[var(--muted)]">{{ t('errors.contact_not_found') }}</p>

    <template v-else-if="contact && isEditing">
      <AppTopBar :title="t('editTitle')" :back-to="cardLink" />
      <ContactForm :contact="contact" @saved="onSaved">
        <AppArchiveRow :is-archived="Boolean(contact.archived_at)" :is-loading="isArchiving" :help="t('archiveHelp')" @toggle="setArchived" />
      </ContactForm>
    </template>

    <template v-else-if="contact">
      <AppTopBar :title="contact.name" back-to="/app/contacts">
        <NuxtLink :to="editLink" class="flex h-9 shrink-0 items-center px-2 text-sm text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4">{{ t('common.edit') }}</NuxtLink>
      </AppTopBar>

      <div class="space-y-2">
        <AppArchivedNote v-if="contact.archived_at" :title="t('archivedTitle', { date: formatDate(contact.archived_at) })" :text="t('archivedText')" />

        <dl v-if="balance" class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
          <div class="px-3 py-2">
            <div class="flex items-baseline gap-3">
              <dt class="min-w-0 flex-1">{{ balance.receivable_minor < 0 ? t('advanceFromContact') : t('owesUs') }}</dt>
              <dd class="text-lg font-semibold tabular-nums">{{ formatMoney(Math.abs(balance.receivable_minor)) }}</dd>
            </div>
            <p class="text-[13px] text-[var(--muted)]">
              {{ t('receivableParts', { opening: formatMoney(balance.opening_receivable_minor), charged: formatMoney(balance.charged_minor), received: formatMoney(balance.received_minor) }) }}
            </p>
          </div>
          <div class="px-3 py-2">
            <div class="flex items-baseline gap-3">
              <dt class="min-w-0 flex-1">{{ balance.payable_minor < 0 ? t('ourAdvance') : t('weOwe') }}</dt>
              <dd class="text-lg font-semibold tabular-nums" :class="balance.payable_minor > 0 ? 'text-[var(--danger)]' : ''">{{ formatMoney(Math.abs(balance.payable_minor)) }}</dd>
            </div>
            <p class="text-[13px] text-[var(--muted)]">
              {{ t('payableParts', { opening: formatMoney(balance.opening_payable_minor), purchased: formatMoney(balance.purchased_minor), paid: formatMoney(balance.paid_minor) }) }}
            </p>
          </div>
          <div class="flex min-h-10 items-center gap-3 px-3 text-sm">
            <dt class="min-w-0 flex-1 text-[var(--muted)]">{{ netLabel }}</dt>
            <dd class="tabular-nums">{{ formatMoney(Math.abs(net)) }}</dd>
          </div>
          <div v-if="!contact.archived_at" class="flex gap-2 p-2">
            <UButton :to="paymentLink('in')" color="neutral" variant="outline" class="h-10 min-w-0 flex-1 justify-center">{{ t('payments.in') }}</UButton>
            <UButton :to="paymentLink('out')" color="neutral" variant="outline" class="h-10 min-w-0 flex-1 justify-center">{{ t('payments.out') }}</UButton>
          </div>
        </dl>

        <AppCardFields :rows="fields" :edit-to="editLink" />

        <AppSectionHead :title="t('ordersTitle')" :add-to="contact.archived_at ? undefined : { path: '/app/orders/new', query: { contact: contact.id } }" />
        <ul v-if="orders.length > 0" class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
          <li v-for="order in orders" :key="order.id">
            <NuxtLink :to="`/app/orders/${order.id}`" class="flex min-h-[52px] items-center gap-3 px-3 py-2 text-[var(--ink)]">
              <div class="min-w-0 flex-1">
                <p class="truncate font-medium">{{ order.title }}</p>
                <p class="truncate text-[13px] text-[var(--muted)]">{{ orderDetails(order) }}</p>
              </div>
              <div v-if="orderDebt(order) !== 0" class="flex shrink-0 flex-col items-end">
                <span class="font-medium tabular-nums">{{ formatMoney(Math.abs(orderDebt(order))) }}</span>
                <span class="text-[13px] text-[var(--muted)]">{{ orderDebt(order) > 0 ? t('orderOwes') : t('orderAdvance') }}</span>
              </div>
              <UIcon name="i-lucide-chevron-right" class="size-[18px] shrink-0 text-[var(--faint)]" />
            </NuxtLink>
          </li>
        </ul>
        <p v-else class="px-1 text-sm text-[var(--muted)]">{{ t('noOrders') }}</p>

        <template v-if="charges.length > 0">
          <AppSectionHead :title="t('chargesTitle')" />
          <ChargeList :charges="recentCharges" :machines="machines" :orders="orders" />
          <p v-if="charges.length > RECENT_LIMIT" class="px-1 text-[13px] leading-snug text-[var(--muted)]">{{ t('recentOnly', { count: RECENT_LIMIT }) }}</p>
        </template>

        <AppSectionHead :title="t('purchases')" :add-to="contact.archived_at ? undefined : { path: '/app/expenses/new', query: { contact: contact.id } }" />
        <template v-if="purchases.length > 0">
          <ExpenseList :expenses="recentPurchases" :machines="machines" />
          <p class="px-1 text-[13px] leading-snug text-[var(--muted)]">
            {{ t('purchasesTotal', { amount: formatMoney(purchasesTotal) }) }}
            <template v-if="purchases.length > RECENT_LIMIT">· {{ t('recentOnly', { count: RECENT_LIMIT }) }}</template>
          </p>
        </template>
        <p v-else class="px-1 text-sm text-[var(--muted)]">{{ t('noPurchases') }}</p>

        <AppSectionHead :title="t('paymentsTitle')" />
        <template v-if="payments.length > 0">
          <PaymentList :payments="recentPayments" :expense-descriptions="expenseDescriptions" is-party-hidden />
          <p v-if="payments.length > RECENT_LIMIT" class="px-1 text-[13px] leading-snug text-[var(--muted)]">{{ t('recentOnly', { count: RECENT_LIMIT }) }}</p>
        </template>
        <p v-else class="px-1 text-sm text-[var(--muted)]">{{ t('noPayments') }}</p>
      </div>
    </template>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Contact",
    "purchases": "Purchases",
    "purchasesTotal": "Bought in total: {amount}",
    "owesUs": "Owes us",
    "advanceFromContact": "Advance from the contact",
    "weOwe": "We owe",
    "ourAdvance": "Our advance",
    "receivableParts": "At the start {opening}, charged {charged}, received {received}",
    "ordersTitle": "Orders",
    "noOrders": "No orders for this contact yet.",
    "orderOwes": "owes",
    "orderAdvance": "advance",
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
    "archivedText": "Not offered in new entries. The history still shows it.",
    "editTitle": "Edit contact",
    "contactName": "Contact person",
    "phone": "Phone",
    "notes": "Notes",
    "oldDebts": "Old debts",
    "oldOwesUs": "owed us {amount}",
    "oldWeOwe": "we owed {amount}"
  },
  "th": {
    "title": "ผู้ติดต่อ",
    "purchases": "รายการซื้อ",
    "purchasesTotal": "ซื้อรวมทั้งหมด: {amount}",
    "owesUs": "เขาค้างเรา",
    "advanceFromContact": "เงินล่วงหน้าจากผู้ติดต่อ",
    "weOwe": "เราค้างเขา",
    "ourAdvance": "เงินล่วงหน้าของเรา",
    "receivableParts": "ยอดเริ่มต้น {opening} เรียกเก็บ {charged} รับแล้ว {received}",
    "ordersTitle": "ออเดอร์",
    "noOrders": "ยังไม่มีออเดอร์ของผู้ติดต่อนี้",
    "orderOwes": "ค้าง",
    "orderAdvance": "รับล่วงหน้า",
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
    "archivedText": "ไม่แสดงให้เลือกในรายการใหม่ ประวัติยังแสดงอยู่",
    "editTitle": "แก้ไขผู้ติดต่อ",
    "contactName": "ผู้ติดต่อ",
    "phone": "โทรศัพท์",
    "notes": "หมายเหตุ",
    "oldDebts": "ยอดค้างเก่า",
    "oldOwesUs": "เขาค้างเรา {amount}",
    "oldWeOwe": "เราค้างเขา {amount}"
  },
  "ru": {
    "title": "Контакт",
    "purchases": "Покупки",
    "purchasesTotal": "Всего куплено: {amount}",
    "owesUs": "Должен нам",
    "advanceFromContact": "Аванс от контакта",
    "weOwe": "Мы должны",
    "ourAdvance": "Наш аванс",
    "receivableParts": "На начало {opening}, начислено {charged}, получено {received}",
    "ordersTitle": "Заказы",
    "noOrders": "У этого контакта пока нет заказов.",
    "orderOwes": "должен",
    "orderAdvance": "аванс",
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
    "archivedText": "Не предлагается в новых записях. История по-прежнему его показывает.",
    "editTitle": "Изменить контакт",
    "contactName": "Контактное лицо",
    "phone": "Телефон",
    "notes": "Заметки",
    "oldDebts": "Старые долги",
    "oldOwesUs": "были должны нам {amount}",
    "oldWeOwe": "были должны мы {amount}"
  }
}
</i18n>
