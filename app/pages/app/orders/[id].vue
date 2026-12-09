<script setup lang="ts">
import type { Equipment, WorkEntry } from '~/utils/equipment'
import type { Contact } from '~/utils/expenses'
import type { Charge, Order, OrderBalance } from '~/utils/orders'
import type { Payment } from '~/utils/payments'

definePageMeta({ layout: 'app' })

const RECENT_LIMIT = 30

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const route = useRoute()
const { company } = useAccount()
const { formatMoney } = useMoney()
const { formatRate } = useOrderFormat()

const order = ref<Order | null>(null)
const contact = ref<Contact | null>(null)
const balance = ref<OrderBalance | null>(null)
const machines = ref<Equipment[]>([])
const entries = ref<WorkEntry[]>([])
const charges = ref<Charge[]>([])
const payments = ref<Payment[]>([])
const hasLoaded = ref(false)
const isChangingStatus = ref(false)

useHead({ title: () => order.value?.title ?? t('title') })

const isCompleted = computed(() => order.value?.status === 'completed')
const isFixed = computed(() => order.value?.pricing_method === FIXED_METHOD)
const recentEntries = computed(() => entries.value.slice(0, RECENT_LIMIT))
const unchargedCount = computed(() => balance.value?.uncharged_count ?? 0)

// For a fixed price: how much of the agreed total is not charged yet.
const contractLeft = computed(() => {
  if (!isFixed.value || !order.value?.unit_price_minor || !balance.value) {
    return null
  }
  return order.value.unit_price_minor - balance.value.charged_minor
})

const paymentLink = computed(() => ({
  path: '/app/money/new',
  query: {
    direction: 'in',
    contact: order.value?.contact_id,
    order: order.value?.id,
    amount: balance.value && balance.value.balance_minor > 0 ? String(balance.value.balance_minor) : undefined,
  },
}))

async function loadBalance(orderId: string) {
  const { data } = await supabase.from('order_balances').select('*').eq('order_id', orderId).maybeSingle()
  balance.value = data as OrderBalance | null
}

async function loadContact(contactId: string) {
  const { data } = await supabase.from('contacts').select('*').eq('id', contactId).maybeSingle()
  contact.value = data
}

async function onSaved(saved: Order) {
  const hasNewContact = saved.contact_id !== order.value?.contact_id
  order.value = saved
  if (hasNewContact) {
    await loadContact(saved.contact_id)
  }
}

async function setStatus(status: 'active' | 'completed') {
  if (!order.value) {
    return
  }
  isChangingStatus.value = true
  const { data, error } = await supabase.from('orders').update({ status }).eq('id', order.value.id).select().single()
  isChangingStatus.value = false
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  order.value = data
  toast.add({ title: t('common.saved'), color: 'success' })
}

onMounted(async () => {
  const orderId = String(route.params.id)
  let chargesQuery = supabase
    .from('charges')
    .select('*')
    .eq('order_id', orderId)
    .order('charge_date', { ascending: false })
    .order('created_at', { ascending: false })
  let paymentsQuery = supabase
    .from('payments')
    .select('*')
    .eq('order_id', orderId)
    .order('payment_date', { ascending: false })
    .order('created_at', { ascending: false })
  // What happened before the start of tracking is already inside the opening amounts.
  if (company.value?.tracking_start_on) {
    chargesQuery = chargesQuery.gte('charge_date', company.value.tracking_start_on)
    paymentsQuery = paymentsQuery.gte('payment_date', company.value.tracking_start_on)
  }
  const [orderResult, machinesResult, entriesResult, chargesResult, paymentsResult] = await Promise.all([
    supabase.from('orders').select('*').eq('id', orderId).maybeSingle(),
    supabase.from('equipment').select('*'),
    supabase
      .from('work_entries')
      .select('*')
      .eq('order_id', orderId)
      .order('work_date', { ascending: false })
      .order('created_at', { ascending: false }),
    chargesQuery,
    paymentsQuery,
    loadBalance(orderId),
  ])
  if (orderResult.error || machinesResult.error || entriesResult.error || chargesResult.error || paymentsResult.error) {
    toast.add({ title: t('errors.unknown'), color: 'error' })
    return
  }
  order.value = orderResult.data
  machines.value = machinesResult.data
  entries.value = entriesResult.data
  charges.value = chargesResult.data
  payments.value = paymentsResult.data
  if (order.value) {
    await loadContact(order.value.contact_id)
  }
  hasLoaded.value = true
})
</script>

<template>
  <div class="space-y-4">
    <UButton to="/app/orders" color="neutral" variant="link" icon="i-lucide-chevron-left" class="px-0">{{ t('common.back') }}</UButton>

    <p v-if="hasLoaded && !order" class="text-[var(--muted)]">{{ t('errors.order_not_found') }}</p>

    <template v-else-if="order && hasLoaded">
      <div>
        <h1 class="text-2xl font-semibold">{{ order.title }}</h1>
        <p class="text-sm text-[var(--muted)]">
          <NuxtLink v-if="contact" :to="`/app/contacts/${contact.id}`" class="underline">{{ contact.name }}</NuxtLink>
          · {{ formatRate(order.pricing_method, order.unit_price_minor) }}
        </p>
      </div>

      <UAlert
        v-if="isCompleted"
        color="neutral"
        variant="subtle"
        icon="i-lucide-circle-check"
        :title="t('orders.completed')"
        :description="t('completedText')"
      />

      <section v-if="balance" class="space-y-3 rounded-lg border border-[var(--line)] bg-white p-4">
        <div>
          <p class="text-sm text-[var(--muted)]">{{ balance.balance_minor < 0 ? t('advance') : t('owes') }}</p>
          <p class="text-2xl font-semibold tabular-nums">{{ formatMoney(Math.abs(balance.balance_minor)) }}</p>
          <p class="text-sm text-[var(--muted)]">
            {{ t('balanceParts', { charged: formatMoney(balance.charged_minor), received: formatMoney(balance.received_minor) }) }}
          </p>
          <p v-if="contractLeft !== null" class="text-sm text-[var(--muted)]">
            {{ contractLeft >= 0
              ? t('contractLeft', { total: formatMoney(order.unit_price_minor ?? 0), left: formatMoney(contractLeft) })
              : t('contractOver', { total: formatMoney(order.unit_price_minor ?? 0), over: formatMoney(-contractLeft) }) }}
          </p>
        </div>
        <UBadge v-if="unchargedCount > 0" color="warning" variant="subtle">{{ t('orders.uncharged', { count: unchargedCount }) }}</UBadge>
        <div class="flex flex-wrap gap-2">
          <UButton :to="{ path: '/app/charges/new', query: { order: order.id } }" icon="i-lucide-receipt-text">{{ t('charge') }}</UButton>
          <UButton :to="paymentLink" color="neutral" variant="outline" icon="i-lucide-arrow-down-left">{{ t('payments.in') }}</UButton>
        </div>
      </section>

      <section class="space-y-3 rounded-lg border border-[var(--line)] bg-white p-4">
        <div>
          <h2 class="font-semibold">{{ t('filesTitle') }}</h2>
          <p class="text-sm text-[var(--muted)]">{{ t('filesText') }}</p>
        </div>
        <AttachmentList :parent="{ orderId: order.id }" />
      </section>

      <section class="space-y-3">
        <h2 class="font-semibold">{{ t('chargesTitle') }}</h2>
        <ChargeList v-if="charges.length > 0" :charges="charges" :machines="machines" />
        <p v-else class="text-sm text-[var(--muted)]">{{ t('noCharges') }}</p>
      </section>

      <section class="space-y-3">
        <div class="flex items-center justify-between gap-3">
          <h2 class="font-semibold">{{ t('workTitle') }}</h2>
          <UButton
            v-if="!isCompleted"
            :to="{ path: '/app/work/new', query: { order: order.id } }"
            size="sm"
            color="neutral"
            variant="outline"
            icon="i-lucide-plus"
          >
            {{ t('addWork') }}
          </UButton>
        </div>
        <template v-if="entries.length > 0">
          <WorkEntryList :entries="recentEntries" :machines="machines" is-date-shown />
          <p v-if="entries.length > RECENT_LIMIT" class="text-sm text-[var(--muted)]">{{ t('recentOnly', { count: RECENT_LIMIT }) }}</p>
        </template>
        <p v-else class="text-sm text-[var(--muted)]">{{ t('noWork') }}</p>
      </section>

      <section class="space-y-3">
        <h2 class="font-semibold">{{ t('paymentsTitle') }}</h2>
        <PaymentList v-if="payments.length > 0" :payments="payments" is-party-hidden />
        <p v-else class="text-sm text-[var(--muted)]">{{ t('noPayments') }}</p>
      </section>

      <section class="space-y-3">
        <h2 class="font-semibold">{{ t('termsTitle') }}</h2>
        <div class="rounded-lg border border-[var(--line)] bg-white p-4">
          <OrderForm :order="order" @saved="onSaved" @deleted="navigateTo('/app/orders')" />
        </div>
      </section>

      <UButton
        v-if="isCompleted"
        color="neutral"
        variant="outline"
        icon="i-lucide-rotate-ccw"
        :loading="isChangingStatus"
        @click="setStatus('active')"
      >
        {{ t('reopen') }}
      </UButton>
      <div v-else class="space-y-1">
        <UButton color="neutral" variant="outline" icon="i-lucide-circle-check" :loading="isChangingStatus" @click="setStatus('completed')">
          {{ t('complete') }}
        </UButton>
        <p class="text-sm text-[var(--muted)]">{{ t('completeHelp') }}</p>
      </div>
    </template>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Order",
    "owes": "The client owes for this order",
    "advance": "Advance from the client",
    "balanceParts": "Charged {charged}, received {received}",
    "contractLeft": "Agreed {total}, still to charge {left}",
    "contractOver": "Agreed {total}, charged {over} more",
    "charge": "Charge",
    "filesTitle": "Offer and files",
    "filesText": "The offer given to the client, the final receipt, photos of the site.",
    "chargesTitle": "Charges",
    "noCharges": "Nothing charged yet. A charge is what the client has to pay for the work.",
    "workTitle": "Work",
    "addWork": "Add work",
    "noWork": "No work entries for this order yet.",
    "recentOnly": "The latest {count} are shown.",
    "paymentsTitle": "Money received",
    "noPayments": "No money received for this order yet.",
    "termsTitle": "Terms of the order",
    "complete": "Mark as completed",
    "completeHelp": "A completed order is not offered in new work entries. Its history and the debt stay.",
    "completedText": "Not offered in new work entries. The history and the debt stay.",
    "reopen": "Return to active"
  },
  "th": {
    "title": "ออเดอร์",
    "owes": "ลูกค้าค้างสำหรับออเดอร์นี้",
    "advance": "เงินล่วงหน้าจากลูกค้า",
    "balanceParts": "เรียกเก็บ {charged} รับแล้ว {received}",
    "contractLeft": "ตกลงไว้ {total} เหลือเรียกเก็บ {left}",
    "contractOver": "ตกลงไว้ {total} เรียกเก็บเกิน {over}",
    "charge": "เรียกเก็บ",
    "filesTitle": "ใบเสนอราคาและไฟล์",
    "filesText": "ใบเสนอราคาที่ให้ลูกค้า ใบเสร็จตอนจบงาน รูปหน้างาน",
    "chargesTitle": "รายการเรียกเก็บ",
    "noCharges": "ยังไม่ได้เรียกเก็บ รายการเรียกเก็บคือยอดที่ลูกค้าต้องจ่ายสำหรับงาน",
    "workTitle": "งาน",
    "addWork": "เพิ่มงาน",
    "noWork": "ยังไม่มีรายการงานของออเดอร์นี้",
    "recentOnly": "แสดง {count} รายการล่าสุด",
    "paymentsTitle": "เงินที่รับแล้ว",
    "noPayments": "ยังไม่ได้รับเงินสำหรับออเดอร์นี้",
    "termsTitle": "เงื่อนไขของออเดอร์",
    "complete": "เปลี่ยนเป็นเสร็จแล้ว",
    "completeHelp": "ออเดอร์ที่เสร็จแล้วจะไม่แสดงให้เลือกในรายการงานใหม่ ประวัติและยอดค้างยังคงอยู่",
    "completedText": "ไม่แสดงให้เลือกในรายการงานใหม่ ประวัติและยอดค้างยังคงอยู่",
    "reopen": "กลับไปเป็นกำลังทำ"
  },
  "ru": {
    "title": "Заказ",
    "owes": "Клиент должен по этому заказу",
    "advance": "Аванс от клиента",
    "balanceParts": "Начислено {charged}, получено {received}",
    "contractLeft": "Согласовано {total}, осталось начислить {left}",
    "contractOver": "Согласовано {total}, начислено на {over} больше",
    "charge": "Начислить",
    "filesTitle": "Оффер и файлы",
    "filesText": "Оффер, который дали клиенту, итоговый чек, фото объекта.",
    "chargesTitle": "Начисления",
    "noCharges": "Пока ничего не начислено. Начисление - это то, что клиент должен заплатить за работу.",
    "workTitle": "Работа",
    "addWork": "Добавить работу",
    "noWork": "По этому заказу пока нет записей о работе.",
    "recentOnly": "Показаны последние {count}.",
    "paymentsTitle": "Полученные деньги",
    "noPayments": "По этому заказу денег пока не получали.",
    "termsTitle": "Условия заказа",
    "complete": "Отметить завершенным",
    "completeHelp": "Завершенный заказ не предлагается в новых записях о работе. Его история и долг остаются.",
    "completedText": "Не предлагается в новых записях о работе. История и долг остаются.",
    "reopen": "Вернуть в активные"
  }
}
</i18n>
