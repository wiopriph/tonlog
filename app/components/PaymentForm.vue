<script setup lang="ts">
import type { FormError } from '@nuxt/ui'
import type { Contact, Expense } from '~/utils/expenses'
import type { Order, OrderBalance } from '~/utils/orders'
import type { Employee, EmployeeBalance } from '~/utils/payroll'
import type { ContactBalance, Payment, PaymentDirection } from '~/utils/payments'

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
const contactBalances = ref<ContactBalance[]>([])
const employeeBalances = ref<EmployeeBalance[]>([])
// The id is chosen here, so a save that is sent twice creates one payment.
const draftId = ref(crypto.randomUUID())
const isSaving = ref(false)
const shouldAddAnother = ref(false)
const isDeleteOpen = ref(false)
const isDeleting = ref(false)

const isOut = computed(() => state.direction === 'out')
const isEmployee = computed(() => state.partyKind === 'employee')
const amountMinor = computed(() => parseAmountInput(state.amount, minorUnit.value))
const partyLabel = computed(() => isOut.value ? t('contactTo') : t('contactFrom'))

const directionItems = computed(() => (['in', 'out'] as const).map(direction => ({ label: t(`payments.${direction}`), value: direction })))
const partyKindItems = computed(() => (['contact', 'employee'] as const).map(kind => ({ label: t(`partyKinds.${kind}`), value: kind })))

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
    description: (orderDebts.value[order.id] ?? 0) > 0 ? t('owes', { amount: formatMoney(orderDebts.value[order.id] ?? 0) }) : undefined,
  })))

// The debt of the chosen party, on the side this payment changes.
const contactHint = computed(() => {
  const balance = contactBalances.value.find(item => item.contact_id === state.contactId)
  if (!balance) {
    return undefined
  }
  if (isOut.value) {
    return balance.payable_minor > 0 ? t('weOwe', { amount: formatMoney(balance.payable_minor) }) : undefined
  }
  return balance.receivable_minor > 0 ? t('owes', { amount: formatMoney(balance.receivable_minor) }) : undefined
})

const employeeHint = computed(() => {
  const owed = employeeBalances.value.find(item => item.employee_id === state.employeeId)?.balance_minor ?? 0
  if (owed === 0) {
    return undefined
  }
  return owed > 0 ? t('weOwe', { amount: formatMoney(owed) }) : t('advance', { amount: formatMoney(-owed) })
})

const expenseHint = computed(() => {
  const expense = unpaidExpenses.value.find(item => item.id === state.expenseId)
  return expense ? t('leftToPay', { amount: formatMoney(Math.max(remaining(expense), 0)) }) : undefined
})

const orderHint = computed(() => {
  const debt = state.orderId ? orderDebts.value[state.orderId] ?? 0 : 0
  return debt > 0 ? t('owes', { amount: formatMoney(debt) }) : undefined
})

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
  const { data, error } = await supabase.from('contacts').insert({ name: trimmed }).select().single()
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
  const [contactsResult, employeesResult, expensesResult, paymentsResult, ordersResult, balancesResult, contactDebtsResult, employeeDebtsResult] = await Promise.all([
    supabase.from('contacts').select('*').order('name'),
    supabase.from('employees').select('*').order('name'),
    supabase.from('expenses').select('*').eq('is_paid_now', false).order('expense_date', { ascending: false }),
    supabase.from('payments').select('expense_id, amount_minor, needs_review').eq('is_auto', false).not('expense_id', 'is', null),
    supabase.from('orders').select('*').order('created_at', { ascending: false }),
    supabase.from('order_balances').select('order_id, balance_minor'),
    supabase.from('contact_balances').select('*'),
    supabase.from('employee_balances').select('*'),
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
  // The debts are only a hint under the chosen party, so the form works without them.
  contactBalances.value = (contactDebtsResult.data ?? []) as ContactBalance[]
  employeeBalances.value = (employeeDebtsResult.data ?? []) as EmployeeBalance[]
})
</script>

<template>
  <UForm ref="form" :state="state" :validate="validate" class="space-y-2" @submit="save">
    <div class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
      <div class="p-2" role="group" :aria-label="t('direction')">
        <AppSegmented v-model="state.direction" :items="directionItems" is-full />
      </div>
      <AppFieldRow :label="t('amount', { currency: company?.currency_code })" name="amount" is-stacked>
        <UInput
          v-model="state.amount"
          inputmode="decimal"
          variant="none"
          class="w-full"
          :ui="AMOUNT_INPUT_UI"
          placeholder="0"
        />
      </AppFieldRow>
      <AppFieldRow :label="t('date')" name="paymentDate">
        <AppDateField v-model="state.paymentDate" :min="startDate" :max="today" />
      </AppFieldRow>
    </div>

    <div class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
      <div v-if="employees.length > 0" class="p-2" role="group" :aria-label="t('partyKind')">
        <AppSegmented v-model="state.partyKind" :items="partyKindItems" is-full />
      </div>
      <AppFieldRow v-if="isEmployee" :label="partyLabel" name="employeeId">
        <AppPicker v-model="state.employeeId" :items="employeeItems" :title="partyLabel" :placeholder="t('chooseEmployee')" :hint="employeeHint" />
      </AppFieldRow>
      <AppFieldRow v-else :label="partyLabel" name="contactId">
        <AppPicker
          v-model="state.contactId"
          :items="contactItems"
          :title="partyLabel"
          :placeholder="t('chooseContact')"
          :hint="contactHint"
          recent-key="contact"
          can-create
          @create="createContact"
        />
      </AppFieldRow>
      <AppFieldRow v-if="isOut && expenseItems.length > 0" :label="t('expense')" name="expenseId">
        <AppPicker v-model="state.expenseId" :items="expenseItems" :title="t('expense')" :placeholder="t('noExpense')" :hint="expenseHint" is-clearable />
      </AppFieldRow>
      <AppFieldRow v-if="!isOut && orderItems.length > 0" :label="t('order')" name="orderId">
        <AppPicker v-model="state.orderId" :items="orderItems" :title="t('order')" :placeholder="t('orders.noOrder')" :hint="orderHint" is-clearable />
      </AppFieldRow>
    </div>
    <p v-if="isEmployee" class="px-1 text-[13px] leading-snug text-[var(--muted)]">{{ isOut ? t('employeeOutHelp') : t('employeeInHelp') }}</p>

    <div class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
      <AppFieldRow :label="t('description')" name="description">
        <UInput v-model="state.description" maxlength="500" variant="none" class="w-full" :ui="PLAIN_INPUT_UI" />
      </AppFieldRow>
      <AppFieldRow :label="t('reference')" name="reference">
        <UInput v-model="state.reference" maxlength="120" variant="none" class="w-full" :ui="PLAIN_INPUT_UI" />
      </AppFieldRow>
    </div>

    <AppReviewSwitch v-model="state.needsReview" :hint="state.needsReview ? t('needsReviewOn') : t('needsReviewOff')" />

    <button v-if="payment" type="button" class="flex h-12 w-full items-center justify-center gap-2 text-[var(--danger)]" @click="isDeleteOpen = true">
      <UIcon name="i-lucide-trash-2" class="size-[18px]" />
      {{ t('common.delete') }}
    </button>

    <AppActionBar>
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
      <UButton type="submit" :loading="isSaving && !shouldAddAnother" @click="shouldAddAnother = false">{{ t('common.save') }}</UButton>
    </AppActionBar>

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
    "date": "Date",
    "contactFrom": "From whom",
    "contactTo": "To whom",
    "chooseContact": "Choose a contact",
    "partyKind": "Contact or employee",
    "partyKinds": {
      "contact": "Contact",
      "employee": "Employee"
    },
    "chooseEmployee": "Choose an employee",
    "employeeOutHelp": "Salary or an advance. It reduces what we owe this employee.",
    "employeeInHelp": "Money the employee gave back. It increases what we owe them.",
    "amount": "Amount, {currency}",
    "expense": "Purchase",
    "noExpense": "Not set",
    "leftToPay": "left to pay {amount}",
    "order": "Order",
    "description": "Note",
    "reference": "Transfer no.",
    "needsReviewOn": "Saved, but not counted in money and debts until you clarify it.",
    "needsReviewOff": "Use it when the amount, the date or the recipient is unclear.",
    "saveAndAdd": "Save and more",
    "deleteTitle": "Delete this payment?",
    "deleteText": "Money and debts will be recalculated. This cannot be undone.",
    "owes": "owes {amount}",
    "weOwe": "we owe {amount}",
    "advance": "advance {amount}"
  },
  "th": {
    "direction": "รับเงินหรือจ่ายเงิน",
    "date": "วันที่",
    "contactFrom": "รับจากใคร",
    "contactTo": "จ่ายให้ใคร",
    "chooseContact": "เลือกผู้ติดต่อ",
    "partyKind": "ผู้ติดต่อหรือพนักงาน",
    "partyKinds": {
      "contact": "ผู้ติดต่อ",
      "employee": "พนักงาน"
    },
    "chooseEmployee": "เลือกพนักงาน",
    "employeeOutHelp": "ค่าแรงหรือเงินเบิกล่วงหน้า ลดยอดที่เราค้างพนักงานคนนี้",
    "employeeInHelp": "เงินที่พนักงานคืนให้ เพิ่มยอดที่เราค้างเขา",
    "amount": "จำนวนเงิน {currency}",
    "expense": "รายการซื้อ",
    "noExpense": "ไม่ระบุ",
    "leftToPay": "เหลือต้องจ่าย {amount}",
    "order": "ออเดอร์",
    "description": "หมายเหตุ",
    "reference": "เลขที่โอน",
    "needsReviewOn": "บันทึกแล้ว แต่ยังไม่นับรวมในเงินและยอดค้างจนกว่าจะตรวจสอบ",
    "needsReviewOff": "ใช้เมื่อจำนวนเงิน วันที่ หรือผู้ติดต่อยังไม่ชัดเจน",
    "saveAndAdd": "บันทึกและเพิ่ม",
    "deleteTitle": "ลบรายการเงินนี้?",
    "deleteText": "เงินและยอดค้างจะคำนวณใหม่ และไม่สามารถกู้คืนได้",
    "owes": "ค้าง {amount}",
    "weOwe": "เราค้าง {amount}",
    "advance": "เบิกล่วงหน้า {amount}"
  },
  "ru": {
    "direction": "Получено или выплачено",
    "date": "Дата",
    "contactFrom": "От кого",
    "contactTo": "Кому",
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
    "expense": "Покупка",
    "noExpense": "Не указана",
    "leftToPay": "осталось оплатить {amount}",
    "order": "Заказ",
    "description": "Заметка",
    "reference": "Перевод №",
    "needsReviewOn": "Сохранено, но не считается в деньгах и долгах, пока вы не уточните.",
    "needsReviewOff": "Включите, если непонятна сумма, дата или получатель.",
    "saveAndAdd": "Сохранить и еще",
    "deleteTitle": "Удалить этот платеж?",
    "deleteText": "Деньги и долги будут пересчитаны. Это нельзя отменить.",
    "owes": "должен {amount}",
    "weOwe": "мы должны {amount}",
    "advance": "аванс {amount}"
  }
}
</i18n>
