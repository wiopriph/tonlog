<script setup lang="ts">
import type { Equipment, WorkEntry } from '~/utils/equipment'
import type { Contact } from '~/utils/expenses'
import type { Charge, Order, OrderBalance, OrderRate } from '~/utils/orders'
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
const { formatWorkDate } = useLocaleDate()

const order = ref<Order | null>(null)
const contact = ref<Contact | null>(null)
const balance = ref<OrderBalance | null>(null)
const machines = ref<Equipment[]>([])
const rates = ref<OrderRate[]>([])
const entries = ref<WorkEntry[]>([])
const charges = ref<Charge[]>([])
const payments = ref<Payment[]>([])
const hasLoaded = ref(false)
const isChangingStatus = ref(false)

useHead({ title: () => order.value?.title ?? t('title') })

// The card is for reading; the terms are changed on the same address with ?edit=1.
const isEditing = computed(() => route.query.edit === '1')
const cardLink = computed(() => ({ path: route.path }))
const editLink = { query: { edit: '1' } }

const fields = computed(() => {
  const current = order.value
  if (!current) {
    return []
  }
  const dates = [current.starts_on, current.ends_on]
    .flatMap(date => date ? [formatWorkDate(date, { day: 'numeric', month: 'short', year: 'numeric' })] : [])
    .join(' - ')
  const isFixedPrice = current.pricing_method === FIXED_METHOD
  const shownRates = isFixedPrice ? [] : rates.value
  const hasHourly = current.pricing_method === 'hourly' || shownRates.some(rate => rate.pricing_method === 'hourly')
  const isRounded = hasHourly && current.rounding_step_minutes > 0
  const rateLines = shownRates.map((rate) => {
    const machineName = machines.value.find(machine => machine.id === rate.equipment_id)?.name
    return `${machineName}: ${formatRate(rate.pricing_method, rate.unit_price_minor)}`
  })
  return [
    { label: t('client'), value: contact.value?.name, to: contact.value ? `/app/contacts/${contact.value.id}` : undefined },
    { label: t('place'), value: current.place },
    { label: t('method'), value: formatRate(current.pricing_method, current.unit_price_minor) },
    { label: t('rates'), value: rateLines.join('\n'), isQuiet: true },
    { label: t('rounding'), value: isRounded ? t('units.minutes', { count: current.rounding_step_minutes }) : null, isQuiet: true },
    { label: t('terms'), value: current.terms_text },
    { label: t('dates'), value: dates, isQuiet: true },
  ]
})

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

async function onSaved(saved: Order, savedRates: OrderRate[]) {
  const hasNewContact = saved.contact_id !== order.value?.contact_id
  order.value = saved
  rates.value = savedRates
  if (hasNewContact) {
    await loadContact(saved.contact_id)
  }
  await navigateTo(cardLink.value, { replace: true })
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
  const [orderResult, machinesResult, ratesResult, entriesResult, chargesResult, paymentsResult] = await Promise.all([
    supabase.from('orders').select('*').eq('id', orderId).maybeSingle(),
    supabase.from('equipment').select('*'),
    supabase.from('order_rates').select('*').eq('order_id', orderId).order('created_at'),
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
  if (orderResult.error || machinesResult.error || ratesResult.error || entriesResult.error || chargesResult.error || paymentsResult.error) {
    toast.add({ title: t('errors.unknown'), color: 'error' })
    return
  }
  order.value = orderResult.data
  machines.value = machinesResult.data
  rates.value = ratesResult.data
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
  <div>
    <p v-if="hasLoaded && !order" class="px-1 pt-3 text-[var(--muted)]">{{ t('errors.order_not_found') }}</p>

    <template v-else-if="order && hasLoaded && isEditing">
      <AppTopBar :title="t('editTitle')" :back-to="cardLink" />
      <OrderForm :order="order" :rates="rates" @saved="onSaved" @deleted="navigateTo('/app/orders')" />
    </template>

    <template v-else-if="order && hasLoaded">
      <AppTopBar :title="order.title" back-to="/app/orders">
        <NuxtLink :to="editLink" class="flex h-9 shrink-0 items-center px-2 text-sm text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4">{{ t('common.edit') }}</NuxtLink>
      </AppTopBar>

      <div class="space-y-2">
        <AppArchivedNote v-if="isCompleted" icon="i-lucide-circle-check" :title="t('orders.completed')" :text="t('completedText')" />

        <div v-if="balance" class="rounded-[10px] border border-[var(--line)] bg-white p-3">
          <p class="text-[13px] text-[var(--muted)]">{{ balance.balance_minor < 0 ? t('advance') : t('owes') }}</p>
          <p class="text-[28px] leading-9 font-semibold tabular-nums">{{ formatMoney(Math.abs(balance.balance_minor)) }}</p>
          <p class="text-[13px] text-[var(--muted)]">
            {{ t('balanceParts', { charged: formatMoney(balance.charged_minor), received: formatMoney(balance.received_minor) }) }}
          </p>
          <p v-if="contractLeft !== null" class="text-[13px] text-[var(--muted)]">
            {{ contractLeft >= 0
              ? t('contractLeft', { total: formatMoney(order.unit_price_minor ?? 0), left: formatMoney(contractLeft) })
              : t('contractOver', { total: formatMoney(order.unit_price_minor ?? 0), over: formatMoney(-contractLeft) }) }}
          </p>
          <p v-if="unchargedCount > 0" class="text-[13px] text-[var(--muted)]">{{ t('orders.uncharged', { count: unchargedCount }) }}</p>
          <div class="mt-2 flex gap-2">
            <UButton :to="{ path: '/app/charges/new', query: { order: order.id } }" class="h-10 min-w-0 flex-1 justify-center rounded-[10px] font-semibold">{{ t('charge') }}</UButton>
            <UButton :to="paymentLink" color="neutral" variant="outline" class="h-10 min-w-0 flex-1 justify-center rounded-[10px] font-semibold">{{ t('payments.in') }}</UButton>
          </div>
        </div>

        <AppCardFields :rows="fields" :edit-to="editLink" />

        <AppSectionHead :title="t('chargesTitle')" />
        <ChargeList v-if="charges.length > 0" :charges="charges" :machines="machines" />
        <p v-else class="px-1 text-sm text-[var(--muted)]">{{ t('noCharges') }}</p>

        <AppSectionHead :title="t('workTitle')" :add-to="isCompleted ? undefined : { path: '/app/work/new', query: { order: order.id } }" />
        <template v-if="entries.length > 0">
          <WorkEntryList :entries="recentEntries" :machines="machines" is-date-shown />
          <p v-if="entries.length > RECENT_LIMIT" class="px-1 text-[13px] leading-snug text-[var(--muted)]">{{ t('recentOnly', { count: RECENT_LIMIT }) }}</p>
        </template>
        <p v-else class="px-1 text-sm text-[var(--muted)]">{{ t('noWork') }}</p>

        <AppSectionHead :title="t('paymentsTitle')" />
        <PaymentList v-if="payments.length > 0" :payments="payments" is-party-hidden />
        <p v-else class="px-1 text-sm text-[var(--muted)]">{{ t('noPayments') }}</p>

        <div class="space-y-2 rounded-[10px] border border-[var(--line)] bg-white p-3">
          <div>
            <h2 class="text-sm text-[var(--muted)]">{{ t('filesTitle') }}</h2>
            <p class="text-[13px] text-[var(--muted)]">{{ t('filesText') }}</p>
          </div>
          <AttachmentList :parent="{ orderId: order.id }" />
        </div>

        <div>
          <button
            type="button"
            class="flex h-12 w-full items-center justify-center gap-2 text-[var(--ink)] disabled:text-[var(--faint)]"
            :disabled="isChangingStatus"
            @click="setStatus(isCompleted ? 'active' : 'completed')"
          >
            <UIcon :name="isCompleted ? 'i-lucide-rotate-ccw' : 'i-lucide-circle-check'" class="size-[18px]" />
            {{ isCompleted ? t('reopen') : t('complete') }}
          </button>
          <p v-if="!isCompleted" class="px-1 text-center text-[13px] text-[var(--muted)]">{{ t('completeHelp') }}</p>
        </div>
      </div>
    </template>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Order",
    "owes": "The client owes",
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
    "noWork": "No work entries for this order yet.",
    "recentOnly": "The latest {count} are shown.",
    "paymentsTitle": "Money received",
    "noPayments": "No money received for this order yet.",
    "complete": "Mark as completed",
    "completeHelp": "A completed order is not offered in new work entries. Its history and the debt stay.",
    "completedText": "Not offered in new work entries. The history and the debt stay.",
    "reopen": "Return to active",
    "editTitle": "Edit order",
    "client": "Client",
    "place": "Place",
    "method": "Pricing",
    "rates": "By machine",
    "rounding": "Rounding",
    "terms": "Agreed",
    "dates": "Dates"
  },
  "th": {
    "title": "ออเดอร์",
    "owes": "ลูกค้าค้าง",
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
    "noWork": "ยังไม่มีรายการงานของออเดอร์นี้",
    "recentOnly": "แสดง {count} รายการล่าสุด",
    "paymentsTitle": "เงินที่รับแล้ว",
    "noPayments": "ยังไม่ได้รับเงินสำหรับออเดอร์นี้",
    "complete": "เปลี่ยนเป็นเสร็จแล้ว",
    "completeHelp": "ออเดอร์ที่เสร็จแล้วจะไม่แสดงให้เลือกในรายการงานใหม่ ประวัติและยอดค้างยังคงอยู่",
    "completedText": "ไม่แสดงให้เลือกในรายการงานใหม่ ประวัติและยอดค้างยังคงอยู่",
    "reopen": "กลับไปเป็นกำลังทำ",
    "editTitle": "แก้ไขออเดอร์",
    "client": "ลูกค้า",
    "place": "หน้างาน",
    "method": "คิดราคา",
    "rates": "รายเครื่อง",
    "rounding": "ปัดเวลา",
    "terms": "ข้อตกลง",
    "dates": "ช่วงเวลา"
  },
  "ru": {
    "title": "Заказ",
    "owes": "Клиент должен",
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
    "noWork": "По этому заказу пока нет записей о работе.",
    "recentOnly": "Показаны последние {count}.",
    "paymentsTitle": "Полученные деньги",
    "noPayments": "По этому заказу денег пока не получали.",
    "complete": "Отметить завершенным",
    "completeHelp": "Завершенный заказ не предлагается в новых записях о работе. Его история и долг остаются.",
    "completedText": "Не предлагается в новых записях о работе. История и долг остаются.",
    "reopen": "Вернуть в активные",
    "editTitle": "Изменить заказ",
    "client": "Клиент",
    "place": "Место",
    "method": "Как платит",
    "rates": "По машинам",
    "rounding": "Округление",
    "terms": "Условия",
    "dates": "Сроки"
  }
}
</i18n>
