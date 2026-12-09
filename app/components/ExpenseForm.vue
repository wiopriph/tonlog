<script setup lang="ts">
import type { FormError } from '@nuxt/ui'
import type { Equipment } from '~/utils/equipment'
import type { Contact, Expense, ExpenseCategory, Repair } from '~/utils/expenses'
import type { Order } from '~/utils/orders'

const props = defineProps<{
  expense?: Expense
  initialDate?: string
  initialEquipmentId?: string
  initialRepairId?: string
  initialContactId?: string
}>()
const emit = defineEmits<{ saved: [expense: Expense], deleted: [expense: Expense] }>()

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const { company } = useAccount()
const { formatWorkDate } = useLocaleDate()
const { minorUnit, formatMoney } = useMoney()
const { pendingReceipt, checkFile, list, upload, removeStored } = useAttachments()

const today = computed(() => todayInTimeZone(company.value?.time_zone ?? 'UTC'))

const state = reactive({
  expenseDate: props.expense?.expense_date ?? props.initialDate ?? today.value,
  description: props.expense?.description ?? '',
  amount: amountInputText(props.expense?.amount_minor, minorUnit.value),
  category: props.expense?.category as ExpenseCategory | undefined,
  liters: props.expense?.fuel_liters ? String(props.expense.fuel_liters) : '',
  equipmentId: (props.expense?.equipment_id ?? props.initialEquipmentId) as string | undefined | null,
  repairId: (props.expense?.repair_id ?? props.initialRepairId) as string | undefined | null,
  contactId: (props.expense?.contact_id ?? props.initialContactId) as string | undefined | null,
  orderId: props.expense?.order_id as string | undefined | null,
  isPaidNow: props.expense?.is_paid_now ?? true,
  needsReview: props.expense?.needs_review ?? false,
  sourceText: props.expense?.source_text ?? '',
  notes: props.expense?.notes ?? '',
})

const form = useTemplateRef('form')
const machines = ref<Equipment[]>([])
const repairs = ref<Repair[]>([])
const contacts = ref<Contact[]>([])
const orders = ref<Order[]>([])
// The id is chosen here, so a save that is sent twice creates one expense.
const draftId = ref(crypto.randomUUID())
const pendingFiles = ref<File[]>([])
const isSaving = ref(false)
const isCreatingContact = ref(false)
const shouldAddAnother = ref(false)
const isDeleteOpen = ref(false)
const isDeleting = ref(false)

const isFuel = computed(() => state.category === FUEL_CATEGORY)
const amountMinor = computed(() => parseAmountInput(state.amount, minorUnit.value))
const liters = computed(() => parseLitersInput(state.liters))

const categoryItems = computed(() => EXPENSE_CATEGORIES.map(category => ({ label: t(`expenseCategories.${category}`), value: category })))

const machineItems = computed(() => machines.value
  .filter(machine => !machine.archived_at || machine.id === state.equipmentId)
  .map(machine => ({ label: machine.name, value: machine.id, description: machine.aliases.join(', '), searchText: equipmentSearchText(machine) })))

function machineName(equipmentId: string): string {
  return machines.value.find(machine => machine.id === equipmentId)?.name ?? ''
}

// Open repairs first; a finished one stays available because the mechanic's bill may come later.
const repairItems = computed(() => [...repairs.value]
  .sort((left, right) => Number(Boolean(left.completed_on)) - Number(Boolean(right.completed_on)))
  .map(repair => ({
    label: repair.title,
    value: repair.id,
    description: [machineName(repair.equipment_id), formatWorkDate(repair.started_on, { day: 'numeric', month: 'short' })].filter(Boolean).join(' · '),
  })))

const contactItems = computed(() => contacts.value
  .filter(contact => !contact.archived_at || contact.id === state.contactId)
  .map(contact => ({ label: contact.name, value: contact.id, description: contact.contact_name ?? undefined })))

const orderItems = computed(() => orders.value
  .filter(order => order.status === 'active' || order.id === state.orderId)
  .map(order => ({ label: order.title, value: order.id })))

const pricePerLiter = computed(() => {
  if (!isFuel.value || !amountMinor.value || !liters.value) {
    return null
  }
  return formatMoney(Math.round(amountMinor.value / liters.value))
})

// A repair fixes the machine: its expenses always belong to the machine being repaired.
watch(() => [state.repairId, repairs.value] as const, () => {
  const repair = repairs.value.find(item => item.id === state.repairId)
  if (repair) {
    state.equipmentId = repair.equipment_id
  }
}, { immediate: true })

function validate(): FormError[] {
  const errors: FormError[] = []
  if (!isIsoDate(state.expenseDate)) {
    errors.push({ name: 'expenseDate', message: t('validation.date') })
  }
  else if (state.expenseDate > today.value) {
    errors.push({ name: 'expenseDate', message: t('validation.dateInFuture') })
  }
  if (!state.description.trim()) {
    errors.push({ name: 'description', message: t('validation.required') })
  }
  if (state.amount.trim() ? amountMinor.value === null : !state.needsReview) {
    errors.push({ name: 'amount', message: t('validation.amount') })
  }
  if (!state.category) {
    errors.push({ name: 'category', message: t('validation.required') })
  }
  if (isFuel.value && (state.liters.trim() ? liters.value === null : !state.needsReview)) {
    errors.push({ name: 'liters', message: t('validation.number') })
  }
  if (!state.isPaidNow && !state.contactId) {
    errors.push({ name: 'contactId', message: t('errors.contact_required_for_unpaid') })
  }
  return errors
}

function addFiles(files: File[]) {
  for (const file of files) {
    if (pendingFiles.value.length >= MAX_ATTACHMENTS) {
      toast.add({ title: t('errors.too_many_attachments'), color: 'error' })
      return
    }
    const problem = checkFile(file)
    if (problem) {
      toast.add({ title: t(problem), color: 'error' })
      continue
    }
    pendingFiles.value.push(file)
  }
}

async function createContact(name: string) {
  const trimmed = name.trim()
  if (!trimmed) {
    return
  }
  // The same shop typed again selects its card instead of failing.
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
  pendingFiles.value = []
  state.description = ''
  state.amount = ''
  state.category = undefined
  state.liters = ''
  state.equipmentId = undefined
  state.repairId = undefined
  state.contactId = undefined
  state.orderId = undefined
  state.isPaidNow = true
  state.needsReview = false
  state.sourceText = ''
  state.notes = ''
  form.value?.clear()
  window.scrollTo({ top: 0 })
}

async function insertExpense(values: Omit<Expense, 'id' | 'company_id' | 'created_by' | 'updated_by' | 'created_at' | 'updated_at'>) {
  const result = await supabase.from('expenses').insert({ id: draftId.value, ...values }).select().single()
  // Duplicate key: the first request already saved this expense.
  if (result.error?.code === '23505') {
    return supabase.from('expenses').select().eq('id', draftId.value).single()
  }
  return result
}

// Returns false when at least one file was left out; the expense itself is already saved.
async function uploadPending(expenseId: string): Promise<boolean> {
  let hasFailure = false
  for (const file of pendingFiles.value) {
    try {
      await upload(file, { expenseId })
    }
    catch {
      hasFailure = true
    }
  }
  pendingFiles.value = []
  return !hasFailure
}

async function save() {
  if (!state.category) {
    return
  }
  isSaving.value = true
  const values = {
    expense_date: state.expenseDate,
    description: state.description,
    amount_minor: amountMinor.value,
    category: state.category,
    equipment_id: state.equipmentId || null,
    repair_id: state.repairId || null,
    contact_id: state.contactId || null,
    order_id: state.orderId || null,
    fuel_liters: isFuel.value ? liters.value : null,
    is_paid_now: state.isPaidNow,
    needs_review: state.needsReview,
    source_text: state.sourceText,
    notes: state.notes,
  }
  const { data, error } = props.expense
    ? await supabase.from('expenses').update(values).eq('id', props.expense.id).select().single()
    : await insertExpense(values)
  if (error) {
    isSaving.value = false
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  const hasUploadedAll = await uploadPending(data.id)
  isSaving.value = false
  if (!hasUploadedAll) {
    toast.add({ title: t('attachments.notUploaded'), color: 'warning' })
    await navigateTo(`/app/expenses/${data.id}`)
    return
  }
  toast.add({ title: t('common.saved'), color: 'success' })
  if (shouldAddAnother.value) {
    resetForNext()
    return
  }
  emit('saved', data)
}

async function remove() {
  if (!props.expense) {
    return
  }
  isDeleting.value = true
  try {
    const files = await list({ expenseId: props.expense.id })
    const { error } = await supabase.from('expenses').delete().eq('id', props.expense.id)
    if (error) {
      throw error
    }
    await removeStored(files)
  }
  catch (error) {
    isDeleting.value = false
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  isDeleting.value = false
  isDeleteOpen.value = false
  emit('deleted', props.expense)
}

onMounted(async () => {
  if (!props.expense && pendingReceipt.value) {
    addFiles([pendingReceipt.value])
    pendingReceipt.value = null
  }
  const [machinesResult, repairsResult, contactsResult, ordersResult] = await Promise.all([
    supabase.from('equipment').select('*').order('name'),
    supabase.from('repairs').select('*').order('started_on', { ascending: false }),
    supabase.from('contacts').select('*').order('name'),
    supabase.from('orders').select('*').order('created_at', { ascending: false }),
  ])
  if (machinesResult.error || repairsResult.error || contactsResult.error || ordersResult.error) {
    toast.add({ title: t('errors.unknown'), color: 'error' })
    return
  }
  machines.value = machinesResult.data
  repairs.value = repairsResult.data
  contacts.value = contactsResult.data
  orders.value = ordersResult.data
})
</script>

<template>
  <UForm ref="form" :state="state" :validate="validate" class="space-y-4" @submit="save">
    <UFormField :label="t('date')" :help="isIsoDate(state.expenseDate) ? formatWorkDate(state.expenseDate) : undefined" name="expenseDate">
      <UInput v-model="state.expenseDate" type="date" :max="today" size="lg" class="w-full" />
    </UFormField>

    <UFormField :label="t('description')" :help="t('descriptionHelp')" name="description">
      <UInput v-model="state.description" maxlength="200" size="lg" class="w-full" />
    </UFormField>

    <UFormField :label="t('category')" name="category">
      <USelect v-model="state.category" :items="categoryItems" :placeholder="t('chooseCategory')" size="lg" class="w-full" />
    </UFormField>

    <div class="grid grid-cols-2 gap-3">
      <UFormField :label="t('amount', { currency: company?.currency_code })" name="amount">
        <UInput v-model="state.amount" inputmode="decimal" size="lg" class="w-full" />
      </UFormField>
      <UFormField v-if="isFuel" :label="t('liters')" :help="pricePerLiter ? t('pricePerLiter', { price: pricePerLiter }) : undefined" name="liters">
        <UInput v-model="state.liters" inputmode="decimal" size="lg" class="w-full" />
      </UFormField>
    </div>

    <UFormField :label="t('machine')" :help="state.repairId ? t('machineFromRepair') : t('machineHelp')" name="equipmentId">
      <USelectMenu
        v-model="state.equipmentId"
        :items="machineItems"
        value-key="value"
        :filter-fields="['label', 'searchText']"
        :search-input="{ placeholder: t('common.search') }"
        :placeholder="t('noMachine')"
        :disabled="Boolean(state.repairId)"
        clear
        size="lg"
        class="w-full"
      />
    </UFormField>

    <UFormField v-if="repairItems.length > 0" :label="t('repair')" name="repairId">
      <USelectMenu
        v-model="state.repairId"
        :items="repairItems"
        value-key="value"
        :search-input="{ placeholder: t('common.search') }"
        :placeholder="t('noRepair')"
        clear
        size="lg"
        class="w-full"
      />
    </UFormField>

    <UFormField :label="t('contact')" :help="t('contactHelp')" name="contactId">
      <USelectMenu
        v-model="state.contactId"
        :items="contactItems"
        value-key="value"
        :search-input="{ placeholder: t('contactSearch') }"
        :placeholder="t('noContact')"
        :loading="isCreatingContact"
        create-item
        clear
        size="lg"
        class="w-full"
        @create="createContact"
      />
    </UFormField>

    <UFormField v-if="orderItems.length > 0" :label="t('order')" :help="t('orderHelp')" name="orderId">
      <USelectMenu
        v-model="state.orderId"
        :items="orderItems"
        value-key="value"
        :search-input="{ placeholder: t('common.search') }"
        :placeholder="t('orders.noOrder')"
        clear
        size="lg"
        class="w-full"
      />
    </UFormField>

    <UFormField name="isPaidNow">
      <USwitch v-model="state.isPaidNow" :label="t('paidNow')" :description="state.isPaidNow ? t('paidNowOn') : t('paidNowOff')" />
    </UFormField>

    <section class="space-y-3">
      <h3 class="text-sm font-medium">{{ t('attachments.title') }}</h3>
      <AttachmentList v-if="expense" :parent="{ expenseId: expense.id }" />
      <template v-else>
        <ul v-if="pendingFiles.length > 0" class="divide-y divide-[var(--line)] rounded-lg border border-[var(--line)]">
          <li v-for="(file, index) in pendingFiles" :key="index" class="flex items-center gap-2 px-3 py-2 text-sm">
            <UIcon :name="file.type === 'application/pdf' ? 'i-lucide-file-text' : 'i-lucide-image'" class="size-4 shrink-0 text-[var(--muted)]" />
            <span class="min-w-0 flex-1 truncate">{{ file.name }}</span>
            <UButton
              icon="i-lucide-x"
              size="xs"
              color="neutral"
              variant="ghost"
              :aria-label="t('attachments.remove')"
              @click="pendingFiles.splice(index, 1)"
            />
          </li>
        </ul>
        <FilePickButton v-if="pendingFiles.length < MAX_ATTACHMENTS" :label="t('attachments.add')" @picked="addFiles" />
        <p class="text-sm text-[var(--muted)]">{{ t('attachments.help') }}</p>
      </template>
    </section>

    <UFormField :label="t('notes')" name="notes">
      <UTextarea v-model="state.notes" :rows="2" :maxlength="2000" autoresize size="lg" class="w-full" />
    </UFormField>
    <UFormField :label="t('sourceText')" :help="t('sourceTextHelp')" name="sourceText">
      <UTextarea v-model="state.sourceText" :rows="2" :maxlength="4000" autoresize size="lg" class="w-full" />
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
        v-if="!expense"
        type="submit"
        color="neutral"
        variant="outline"
        :loading="isSaving && shouldAddAnother"
        @click="shouldAddAnother = true"
      >
        {{ t('saveAndAdd') }}
      </UButton>
      <UButton v-if="expense" color="error" variant="soft" icon="i-lucide-trash-2" class="ml-auto" @click="isDeleteOpen = true">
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
    "date": "Date of purchase",
    "description": "What was bought",
    "descriptionHelp": "For example: hydraulic hose PC 70.",
    "amount": "Amount, {currency}",
    "category": "Category",
    "chooseCategory": "Choose",
    "liters": "Liters",
    "pricePerLiter": "{price} per liter",
    "machine": "Machine",
    "machineHelp": "Without a machine the expense is shared by the whole company.",
    "machineFromRepair": "Taken from the repair.",
    "noMachine": "No machine, shared expense",
    "repair": "Repair",
    "noRepair": "Not part of a repair",
    "contact": "Shop or workshop",
    "contactHelp": "Type a new name to add it.",
    "contactSearch": "Find or type a new name",
    "noContact": "Not set",
    "order": "Order",
    "orderHelp": "For a cost of one order, for example dumping fees.",
    "paidNow": "Paid at once",
    "paidNowOn": "The money has already left the company.",
    "paidNowOff": "Not paid yet: the company owes this amount to the contact.",
    "notes": "Notes",
    "sourceText": "Original message",
    "sourceTextHelp": "Paste the chat message as it is.",
    "needsReviewOn": "Saved, but not counted in totals until you clarify it.",
    "needsReviewOff": "Use it when the amount, the date or the machine is unclear.",
    "saveAndAdd": "Save and add another",
    "deleteTitle": "Delete this expense?",
    "deleteText": "The expense, its photos and its payment will be removed. This cannot be undone."
  },
  "th": {
    "date": "วันที่ซื้อ",
    "description": "ซื้ออะไร",
    "descriptionHelp": "เช่น สายไฮดรอลิก PC 70",
    "amount": "จำนวนเงิน {currency}",
    "category": "หมวด",
    "chooseCategory": "เลือก",
    "liters": "ลิตร",
    "pricePerLiter": "{price} ต่อลิตร",
    "machine": "เครื่องจักร",
    "machineHelp": "ถ้าไม่ระบุเครื่องจักร ค่าใช้จ่ายนี้เป็นของทั้งบริษัท",
    "machineFromRepair": "ใช้เครื่องจักรจากงานซ่อม",
    "noMachine": "ไม่ระบุ เป็นค่าใช้จ่ายรวม",
    "repair": "งานซ่อม",
    "noRepair": "ไม่ใช่งานซ่อม",
    "contact": "ร้านค้าหรืออู่ซ่อม",
    "contactHelp": "พิมพ์ชื่อใหม่เพื่อเพิ่ม",
    "contactSearch": "ค้นหาหรือพิมพ์ชื่อใหม่",
    "noContact": "ไม่ระบุ",
    "order": "ออเดอร์",
    "orderHelp": "สำหรับค่าใช้จ่ายของออเดอร์เดียว เช่น ค่าทิ้งดิน",
    "paidNow": "จ่ายแล้วทันที",
    "paidNowOn": "เงินออกจากบริษัทแล้ว",
    "paidNowOff": "ยังไม่จ่าย: บริษัทค้างจ่ายยอดนี้กับผู้ติดต่อ",
    "notes": "หมายเหตุ",
    "sourceText": "ข้อความต้นฉบับ",
    "sourceTextHelp": "วางข้อความจากแชตตามเดิม",
    "needsReviewOn": "บันทึกแล้ว แต่ยังไม่นับรวมจนกว่าจะตรวจสอบ",
    "needsReviewOff": "ใช้เมื่อจำนวนเงิน วันที่ หรือเครื่องจักรยังไม่ชัดเจน",
    "saveAndAdd": "บันทึกและเพิ่มอีก",
    "deleteTitle": "ลบค่าใช้จ่ายนี้?",
    "deleteText": "ค่าใช้จ่าย รูป และรายการจ่ายเงินของรายการนี้จะถูกลบ และไม่สามารถกู้คืนได้"
  },
  "ru": {
    "date": "Дата покупки",
    "description": "Что купили",
    "descriptionHelp": "Например: гидравлический шланг PC 70.",
    "amount": "Сумма, {currency}",
    "category": "Категория",
    "chooseCategory": "Выберите",
    "liters": "Литры",
    "pricePerLiter": "{price} за литр",
    "machine": "Машина",
    "machineHelp": "Без машины расход считается общим для всей компании.",
    "machineFromRepair": "Взята из ремонта.",
    "noMachine": "Без машины, общий расход",
    "repair": "Ремонт",
    "noRepair": "Не относится к ремонту",
    "contact": "Магазин или мастерская",
    "contactHelp": "Введите новое название, чтобы добавить.",
    "contactSearch": "Найдите или введите новое название",
    "noContact": "Не указан",
    "order": "Заказ",
    "orderHelp": "Для затрат одного заказа, например плата за свалку.",
    "paidNow": "Оплачено сразу",
    "paidNowOn": "Деньги уже ушли из компании.",
    "paidNowOff": "Еще не оплачено: компания должна эту сумму контакту.",
    "notes": "Заметки",
    "sourceText": "Исходное сообщение",
    "sourceTextHelp": "Вставьте сообщение из чата как есть.",
    "needsReviewOn": "Сохранено, но не считается в итогах, пока вы не уточните.",
    "needsReviewOff": "Включите, если непонятна сумма, дата или машина.",
    "saveAndAdd": "Сохранить и добавить еще",
    "deleteTitle": "Удалить этот расход?",
    "deleteText": "Расход, его фото и его платеж будут удалены. Это нельзя отменить."
  }
}
</i18n>
