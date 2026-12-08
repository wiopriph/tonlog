<script setup lang="ts">
import type { Equipment } from '~/utils/equipment'
import type { Contact, Expense } from '~/utils/expenses'

definePageMeta({ layout: 'app' })

const RECENT_LIMIT = 20

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const route = useRoute()
const { formatDate } = useLocaleDate()
const { formatMoney } = useMoney()

const contact = ref<Contact | null>(null)
const machines = ref<Equipment[]>([])
const purchases = ref<Expense[]>([])
const hasLoaded = ref(false)
const isArchiving = ref(false)

useHead({ title: () => contact.value?.name ?? t('title') })

const recentPurchases = computed(() => purchases.value.slice(0, RECENT_LIMIT))
const purchasesTotal = computed(() => sumExpenses(purchases.value))
const unpaidTotal = computed(() => sumExpenses(purchases.value.filter(expense => !expense.is_paid_now)))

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
  const [contactResult, machinesResult, purchasesResult] = await Promise.all([
    supabase.from('contacts').select('*').eq('id', contactId).maybeSingle(),
    supabase.from('equipment').select('*'),
    supabase
      .from('expenses')
      .select('*')
      .eq('contact_id', contactId)
      .order('expense_date', { ascending: false })
      .order('created_at', { ascending: false }),
  ])
  if (contactResult.error || machinesResult.error || purchasesResult.error) {
    toast.add({ title: t('errors.unknown'), color: 'error' })
    return
  }
  contact.value = contactResult.data
  machines.value = machinesResult.data
  purchases.value = purchasesResult.data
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

      <section class="rounded-lg border border-[var(--line)] bg-white p-4">
        <ContactForm :contact="contact" @saved="saved => contact = saved" />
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
          <div class="grid grid-cols-2 gap-3">
            <div class="rounded-lg border border-[var(--line)] bg-white p-3">
              <p class="text-sm text-[var(--muted)]">{{ t('purchasesTotal') }}</p>
              <p class="text-lg font-semibold tabular-nums">{{ formatMoney(purchasesTotal) }}</p>
            </div>
            <div class="rounded-lg border border-[var(--line)] bg-white p-3">
              <p class="text-sm text-[var(--muted)]">{{ t('unpaidTotal') }}</p>
              <p class="text-lg font-semibold tabular-nums">{{ formatMoney(unpaidTotal) }}</p>
            </div>
          </div>
          <ExpenseList :expenses="recentPurchases" :machines="machines" />
          <p v-if="purchases.length > RECENT_LIMIT" class="text-sm text-[var(--muted)]">{{ t('recentOnly', { count: RECENT_LIMIT }) }}</p>
        </template>
        <p v-else class="text-sm text-[var(--muted)]">{{ t('noPurchases') }}</p>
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
    "purchasesTotal": "Bought in total",
    "unpaidTotal": "Of that, not paid",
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
    "purchasesTotal": "ซื้อรวมทั้งหมด",
    "unpaidTotal": "ในจำนวนนี้ยังไม่จ่าย",
    "recentOnly": "แสดง {count} รายการล่าสุด",
    "noPurchases": "ยังไม่มีรายการซื้อจากผู้ติดต่อนี้",
    "archiveHelp": "ผู้ติดต่อที่เก็บถาวรจะไม่แสดงให้เลือกในรายการใหม่ ประวัติยังคงอยู่",
    "archivedTitle": "เก็บถาวรเมื่อ {date}",
    "archivedText": "ไม่แสดงให้เลือกในรายการใหม่ ประวัติยังแสดงอยู่"
  }
}
</i18n>
