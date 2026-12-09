<script setup lang="ts">
import type { FormError } from '@nuxt/ui'
import type { Contact, Expense } from '~/utils/expenses'
import type { Order, OrderBalance } from '~/utils/orders'
import type { Employee } from '~/utils/payroll'
import type { Payment, PaymentDirection } from '~/utils/payments'

type PartyKind = 'contact' | 'employee'

const props = defineProps<{
  payment?: Payment
  initialDirection?: PaymentDirection
  initialContactId?: string
  initialExpenseId?: string
  initialEmployeeId?: string
  initialOrderId?: string
  initialAmountMinor?: number
}>()
const emit = defineEmits<{ saved: [payment: Payment], deleted: [payment: Payment] }>()

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const { company } = useAccount()
const { formatWorkDate } = useLocaleDate()
const { minorUnit, formatMoney } = useMoney()

const today = computed(() => todayInTimeZone(company.value?.time_zone ?? 'UTC'))
const startDate = computed(() => company.value?.tracking_start_on ?? undefined)

const state = reactive({
  direction: (props.payment?.direction ?? props.initialDirection ?? 'in') as PaymentDirection,
  paymentDate: props.payment?.payment_date ?? today.value,
  partyKind: ((props.payment?.employee_id ?? props.initialEmployeeId) ? 'employee' : 'contact') as PartyKind,
  contactId: (props.payment?.contact_id ?? props.initialContactId) as string | undefined | null,
  employeeId: (props.payment?.employee_id ?? props.initialEmployeeId) as string | undefined | null,
  amount: amountInputText(props.payment?.amount_minor ?? props.initialAmountMinor, minorUnit.value),
  expenseId: (props.payment?.expense_id ?? props.initialExpenseId) as string | undefined | null,
  orderId: (props.payment?.order_id ?? props.initialOrderId) as string | undefined | null,
  description: props.payment?.description ?? '',
  reference: props.payment?.reference ?? '',
  needsReview: props.payment?.needs_review ?? false,
})

const form = useTemplateRef('form')
const contacts = ref<Contact[]>([])
const employees = ref<Employee[]>([])
const unpaidExpenses = ref<Expense[]>([])
const paidAmounts = ref<Record<string, number>>({})
const orders = ref<Order[]>([])
const orderDebts = ref<Record<string, number>>({})
// The id is chosen here, so a save that is sent twice creates one payment.
const draftId = ref(crypto.randomUUID())
const isSaving = ref(false)
const isCreatingContact = ref(false)
const shouldAddAnother = ref(false)
const isDeleteOpen = ref(false)
const isDeleting = ref(false)

const isOut = computed(() => state.direction === 'out')
const isEmployee = computed(() => state.partyKind === 'employee')
const amountMinor = computed(() => parseAmountInput(state.amount, minorUnit.value))

const contactItems = computed(() => contacts.value
  .filter(contact => !contact.archived_at || contact.id === state.contactId)
  .map(contact => ({ label: contact.name, value: contact.id, description: contact.contact_name ?? undefined })))

const employeeItems = computed(() => employees.value
  .filter(employee => !employee.archived_at || employee.id === state.employeeId)
  .map(employee => ({ label: employee.name, value: employee.id })))

// What is still owed for a purchase, without the payment being edited here.
function remaining(expense: Expense): number {
  const payment = props.payment
  const ownPart = payment && payment.expense_id === expense.id && !payment.needs_review ? payment.amount_minor : 0
  return (expense.amount_minor ?? 0) - (paidAmounts.value[expense.id] ?? 0) + ownPart
}

const expenseItems = computed(() => (isEmployee.value ? [] : unpaidExpenses.value)
  .filter(expense => expense.contact_id === state.contactId)
  .filter(expense => remaining(expense) > 0 || expense.id === state.expenseId)
  .map(expense => ({
    label: expense.description,
    value: expense.id,
    description: [
      formatWorkDate(expense.expense_date, { day: 'numeric', month: 'short' }),
      t('leftToPay', { amount: formatMoney(Math.max(remaining(expense), 0)) }),
    ].join(' · '),
  })))

// Money received from a client can name one of that client's orders.
const orderItems = computed(() => (isOut.value || isEmployee.value ? [] : orders.value)
  .filter(order => order.contact_id === state.contactId)
  .filter(order => order.status === 'active' || (orderDebts.value[order.id] ?? 0) > 0 || order.id === state.orderId)
  .map(order => ({
    label: order.title,
    value: order.id,
    description: (orderDebts.value[order.id] ?? 0) > 0 ? t('orderOwes', { amount: formatMoney(orderDebts.value[order.id] ?? 0) }) : undefined,
  })))

watch(() => [state.direction, state.partyKind, state.contactId, orders.value] as const, () => {
  const order = orders.value.find(item => item.id === state.orderId)
  if (order && (isOut.value || isEmployee.value || order.contact_id !== state.contactId)) {
    state.orderId = undefined
  }
})

// A purchase is paid to its own contact, so the link does not survive another contact or a receipt.
watch(() => [state.direction, state.partyKind, state.contactId, unpaidExpenses.value] as const, () => {
  const expense = unpaidExpenses.value.find(item => item.id === state.expenseId)
  if (expense && (!isOut.value || isEmployee.value || expense.contact_id !== state.contactId)) {
    state.expenseId = undefined
  }
})

// Choosing a purchase offers what is left to pay for it.
watch(() => [state.expenseId, unpaidExpenses.value] as const, () => {
  const expense = unpaidExpenses.value.find(item => item.id === state.expenseId)
  if (expense && !state.amount.trim() && remaining(expense) > 0) {
    state.amount = amountInputText(remaining(expense), minorUnit.value)
  }
})

function validate(): FormError[] {
  const errors: FormError[] = []
  if (!isIsoDate(state.paymentDate)) {
    errors.push({ name: 'paymentDate', message: t('validation.date') })
  }
  else if (state.paymentDate > today.value) {
    errors.push({ name: 'paymentDate', message: t('validation.dateInFuture') })
  }
  else if (startDate.value && state.paymentDate < startDate.value) {
    errors.push({ name: 'paymentDate', message: t('validation.dateBeforeStart') })
  }
  if (isEmployee.value && !state.employeeId) {
    errors.push({ name: 'employeeId', message: t('errors.payment_party_required') })
  }
  if (!isEmployee.value && !state.contactId) {
    errors.push({ name: 'contactId', message: t('errors.payment_party_required') })
  }
  if (amountMinor.value === null) {
    errors.push({ name: 'amount', message: t('validation.amount') })
  }
  return errors
}

async function createContact(name: string) {
  const trimmed = name.trim()
  if (!trimmed) {
    return
  }
  // The same name typed again selects its card instead of failing.
  const existing = contacts.value.find(contact => contact.name.toLocaleLowerCase() === trimmed.toLocaleLowerCase())
  if (existing) {
    state.contactId = existing.id
    return
  }
  isCreatingContact.value = true
  const { data, error } = await supabase.from('contacts').insert({ name: trimmed }).select().single()
  isCreatingContact.value = false
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  contacts.value.push(data)
  state.contactId = data.id
}

function resetForNext() {
  draftId.value = crypto.randomUUID()
  state.contactId = undefined
  state.employeeId = undefined
  state.amount = ''
  state.expenseId = undefined
  state.orderId = undefined
  state.description = ''
  state.reference = ''
  state.needsReview = false
  form.value?.clear()
  window.scrollTo({ top: 0 })
}

async function save() {
  const partyId = isEmployee.value ? state.employeeId : state.contactId
  if (amountMinor.value === null || !partyId) {
    return
  }
  isSaving.value = true
  const values = {
    payment_date: state.paymentDate,
    direction: state.direction,
    amount_minor: amountMinor.value,
    contact_id: isEmployee.value ? null : partyId,
    employee_id: isEmployee.value ? partyId : null,
    expense_id: isOut.value && !isEmployee.value ? state.expenseId || null : null,
    order_id: !isOut.value && !isEmployee.value ? state.orderId || null : null,
    description: state.description,
    reference: state.reference,
    needs_review: state.needsReview,
  }
  let result
  if (props.payment) {
    result = await supabase.from('payments').update(values).eq('id', props.payment.id).select().single()
  }
  else {
    result = await supabase.from('payments').insert({ id: draftId.value, ...values }).select().single()
    // Duplicate key: the first request already saved this payment.
    if (result.error?.code === '23505') {
      result = await supabase.from('payments').select().eq('id', draftId.value).single()
    }
  }
  isSaving.value = false
  if (result.error) {
    toast.add({ title: t(errorKey(result.error)), color: 'error' })
    return
  }
  toast.add({ title: t('common.saved'), color: 'success' })
  if (shouldAddAnother.value) {
    resetForNext()
    return
  }
  emit('saved', result.data)
}

async function remove() {
  if (!props.payment) {
    return
  }
  isDeleting.value = true
  const { error } = await supabase.from('payments').delete().eq('id', props.payment.id)
  isDeleting.value = false
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  isDeleteOpen.value = false
  emit('deleted', props.payment)
}

onMounted(async () => {
  const [contactsResult, employeesResult, expensesResult, paymentsResult, ordersResult, balancesResult] = await Promise.all([
    supabase.from('contacts').select('*').order('name'),
    supabase.from('employees').select('*').order('name'),
    supabase.from('expenses').select('*').eq('is_paid_now', false).order('expense_date', { ascending: false }),
    supabase.from('payments').select('expense_id, amount_minor, needs_review').eq('is_auto', false).not('expense_id', 'is', null),
    supabase.from('orders').select('*').order('created_at', { ascending: false }),
    supabase.from('order_balances').select('order_id, balance_minor'),
  ])
  if (contactsResult.error || employeesResult.error || expensesResult.error || paymentsResult.error || ordersResult.error || balancesResult.error) {
    toast.add({ title: t('errors.unknown'), color: 'error' })
    return
  }
  contacts.value = contactsResult.data
  employees.value = employeesResult.data
  paidAmounts.value = paidByExpense(paymentsResult.data)
  unpaidExpenses.value = expensesResult.data
  orderDebts.value = Object.fromEntries((balancesResult.data as Pick<OrderBalance, 'order_id' | 'balance_minor'>[])
    .map(balance => [balance.order_id, balance.balance_minor]))
  orders.value = ordersResult.data
})
</script>

<template>
  <UForm ref="form" :state="state" :validate="validate" class="space-y-4" @submit="save">
    <div class="flex rounded-lg border border-[var(--line)] bg-white p-1 text-sm" role="group" :aria-label="t('direction')">
      <button
        v-for="option in (['in', 'out'] as const)"
        :key="option"
        type="button"
        class="flex-1 rounded-md py-2 text-center"
        :class="state.direction === option ? 'bg-[var(--ink)] font-medium text-white' : 'text-[var(--muted)]'"
        :aria-pressed="state.direction === option"
        @click="state.direction = option"
      >
        {{ t(`payments.${option}`) }}
      </button>
    </div>

    <UFormField :label="t('date')" :help="isIsoDate(state.paymentDate) ? formatWorkDate(state.paymentDate) : undefined" name="paymentDate">
      <UInput v-model="state.paymentDate" type="date" :min="startDate" :max="today" size="lg" class="w-full" />
    </UFormField>

    <div v-if="employees.length > 0" class="flex rounded-lg border border-[var(--line)] bg-white p-1 text-sm" role="group" :aria-label="t('partyKind')">
      <button
        v-for="option in (['contact', 'employee'] as const)"
        :key="option"
        type="button"
        class="flex-1 rounded-md py-2 text-center"
        :class="state.partyKind === option ? 'bg-[var(--ink)] font-medium text-white' : 'text-[var(--muted)]'"
        :aria-pressed="state.partyKind === option"
        @click="state.partyKind = option"
      >
        {{ t(`partyKinds.${option}`) }}
      </button>
    </div>

    <UFormField v-if="isEmployee" :label="isOut ? t('contactTo') : t('contactFrom')" :help="isOut ? t('employeeOutHelp') : t('employeeInHelp')" name="employeeId">
      <USelectMenu
        v-model="state.employeeId"
        :items="employeeItems"
        value-key="value"
        :search-input="{ placeholder: t('common.search') }"
        :placeholder="t('chooseEmployee')"
        clear
        size="lg"
        class="w-full"
      />
    </UFormField>
    <UFormField v-else :label="isOut ? t('contactTo') : t('contactFrom')" :help="t('contactHelp')" name="contactId">
      <USelectMenu
        v-model="state.contactId"
        :items="contactItems"
        value-key="value"
        :search-input="{ placeholder: t('contactSearch') }"
        :placeholder="t('chooseContact')"
        :loading="isCreatingContact"
        create-item
        clear
        size="lg"
        class="w-full"
        @create="createContact"
      />
    </UFormField>

    <UFormField :label="t('amount', { currency: company?.currency_code })" name="amount">
      <UInput v-model="state.amount" inputmode="decimal" size="lg" class="w-full" />
    </UFormField>

    <UFormField v-if="isOut && expenseItems.length > 0" :label="t('expense')" :help="t('expenseHelp')" name="expenseId">
      <USelectMenu
        v-model="state.expenseId"
        :items="expenseItems"
        value-key="value"
        :search-input="{ placeholder: t('common.search') }"
        :placeholder="t('noExpense')"
        clear
        size="lg"
        class="w-full"
      />
    </UFormField>

    <UFormField v-if="!isOut && orderItems.length > 0" :label="t('order')" :help="t('orderHelp')" name="orderId">
      <USelectMenu
        v-model="state.orderId"
        :items="orderItems"
        value-key="value"
        :search-input="{ placeholder: t('common.search') }"
        :placeholder="t('noOrder')"
        clear
        size="lg"
        class="w-full"
      />
    </UFormField>

    <UFormField :label="t('description')" name="description">
      <UInput v-model="state.description" maxlength="500" size="lg" class="w-full" />
    </UFormField>
    <UFormField :label="t('reference')" name="reference">
      <UInput v-model="state.reference" maxlength="120" size="lg" class="w-full" />
    </UFormField>

    <div class="space-y-1">
      <UButton
        icon="i-lucide-pencil"
        :color="state.needsReview ? 'warning' : 'neutral'"
        :variant="state.needsReview ? 'soft' : 'outline'"
        :aria-pressed="state.needsReview"
        @click="state.needsReview = !state.needsReview"
      >
        {{ t('common.needsReview') }}
      </UButton>
      <p class="text-sm text-[var(--muted)]">{{ state.needsReview ? t('needsReviewOn') : t('needsReviewOff') }}</p>
    </div>

    <div class="flex flex-wrap gap-2 pt-2">
      <UButton type="submit" :loading="isSaving && !shouldAddAnother" @click="shouldAddAnother = false">{{ t('common.save') }}</UButton>
      <UButton
        v-if="!payment"
        type="submit"
        color="neutral"
        variant="outline"
        :loading="isSaving && shouldAddAnother"
        @click="shouldAddAnother = true"
      >
        {{ t('saveAndAdd') }}
      </UButton>
      <UButton v-if="payment" color="error" variant="soft" icon="i-lucide-trash-2" class="ml-auto" @click="isDeleteOpen = true">
        {{ t('common.delete') }}
      </UButton>
    </div>

    <UModal v-model:open="isDeleteOpen" :title="t('deleteTitle')" :description="t('deleteText')">
      <template #footer>
        <UButton color="neutral" variant="outline" @click="isDeleteOpen = false">{{ t('common.cancel') }}</UButton>
        <UButton color="error" :loading="isDeleting" @click="remove">{{ t('common.delete') }}</UButton>
      </template>
    </UModal>
  </UForm>
</template>

<i18n lang="json">
{
  "en": {
    "direction": "Received or paid",
    "date": "Date the money moved",
    "contactFrom": "From whom",
    "contactTo": "To whom",
    "contactHelp": "Type a new name to add it.",
    "contactSearch": "Find or type a new name",
    "chooseContact": "Choose a contact",
    "partyKind": "Contact or employee",
    "partyKinds": { "contact": "Contact", "employee": "Employee" },
    "chooseEmployee": "Choose an employee",
    "employeeOutHelp": "Salary or an advance. It reduces what we owe this employee.",
    "employeeInHelp": "Money the employee gave back. It increases what we owe them.",
    "amount": "Amount, {currency}",
    "expense": "For which purchase",
    "expenseHelp": "Optional. Without it the payment still reduces the debt to this contact.",
    "noExpense": "Not for a specific purchase",
    "leftToPay": "left to pay {amount}",
    "order": "For which order",
    "orderHelp": "Optional. Without it the money still reduces what this client owes.",
    "noOrder": "Not for a specific order",
    "orderOwes": "owes {amount}",
    "description": "Note",
    "reference": "Transfer number",
    "needsReviewOn": "Saved, but not counted in money and debts until you clarify it.",
    "needsReviewOff": "Use it when the amount, the date or the recipient is unclear.",
    "saveAndAdd": "Save and add another",
    "deleteTitle": "Delete this payment?",
    "deleteText": "Money and debts will be recalculated. This cannot be undone."
  },
  "th": {
    "direction": "รับเงินหรือจ่ายเงิน",
    "date": "วันที่เงินเข้าหรือออก",
    "contactFrom": "รับจากใคร",
    "contactTo": "จ่ายให้ใคร",
    "contactHelp": "พิมพ์ชื่อใหม่เพื่อเพิ่ม",
    "contactSearch": "ค้นหาหรือพิมพ์ชื่อใหม่",
    "chooseContact": "เลือกผู้ติดต่อ",
    "partyKind": "ผู้ติดต่อหรือพนักงาน",
    "partyKinds": { "contact": "ผู้ติดต่อ", "employee": "พนักงาน" },
    "chooseEmployee": "เลือกพนักงาน",
    "employeeOutHelp": "ค่าแรงหรือเงินเบิกล่วงหน้า ลดยอดที่เราค้างพนักงานคนนี้",
    "employeeInHelp": "เงินที่พนักงานคืนให้ เพิ่มยอดที่เราค้างเขา",
    "amount": "จำนวนเงิน {currency}",
    "expense": "จ่ายสำหรับการซื้อรายการใด",
    "expenseHelp": "ไม่บังคับ ถ้าไม่เลือก รายการนี้ยังลดยอดค้างจ่ายกับผู้ติดต่อนี้",
    "noExpense": "ไม่ระบุรายการซื้อ",
    "leftToPay": "เหลือต้องจ่าย {amount}",
    "order": "สำหรับออเดอร์ใด",
    "orderHelp": "ไม่บังคับ ถ้าไม่เลือก เงินนี้ยังลดยอดที่ลูกค้าค้าง",
    "noOrder": "ไม่ระบุออเดอร์",
    "orderOwes": "ค้าง {amount}",
    "description": "หมายเหตุ",
    "reference": "เลขที่โอน",
    "needsReviewOn": "บันทึกแล้ว แต่ยังไม่นับรวมในเงินและยอดค้างจนกว่าจะตรวจสอบ",
    "needsReviewOff": "ใช้เมื่อจำนวนเงิน วันที่ หรือผู้ติดต่อยังไม่ชัดเจน",
    "saveAndAdd": "บันทึกและเพิ่มอีก",
    "deleteTitle": "ลบรายการเงินนี้?",
    "deleteText": "เงินและยอดค้างจะคำนวณใหม่ และไม่สามารถกู้คืนได้"
  },
  "ru": {
    "direction": "Получено или выплачено",
    "date": "Дата движения денег",
    "contactFrom": "От кого",
    "contactTo": "Кому",
    "contactHelp": "Введите новое название, чтобы добавить.",
    "contactSearch": "Найдите или введите новое название",
    "chooseContact": "Выберите контакт",
    "partyKind": "Контакт или сотрудник",
    "partyKinds": {
      "contact": "Контакт",
      "employee": "Сотрудник"
    },
    "chooseEmployee": "Выберите сотрудника",
    "employeeOutHelp": "Зарплата или аванс. Уменьшает то, что мы должны этому сотруднику.",
    "employeeInHelp": "Деньги, которые сотрудник вернул. Увеличивает то, что мы ему должны.",
    "amount": "Сумма, {currency}",
    "expense": "За какую покупку",
    "expenseHelp": "Необязательно. Без этого платеж все равно уменьшит долг этому контакту.",
    "noExpense": "Не за конкретную покупку",
    "leftToPay": "осталось оплатить {amount}",
    "order": "За какой заказ",
    "orderHelp": "Необязательно. Без этого деньги все равно уменьшат долг этого клиента.",
    "noOrder": "Не за конкретный заказ",
    "orderOwes": "должен {amount}",
    "description": "Заметка",
    "reference": "Номер перевода",
    "needsReviewOn": "Сохранено, но не считается в деньгах и долгах, пока вы не уточните.",
    "needsReviewOff": "Включите, если непонятна сумма, дата или получатель.",
    "saveAndAdd": "Сохранить и добавить еще",
    "deleteTitle": "Удалить этот платеж?",
    "deleteText": "Деньги и долги будут пересчитаны. Это нельзя отменить."
  }
}
</i18n>
