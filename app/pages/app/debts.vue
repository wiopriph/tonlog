<script setup lang="ts">
import type { Contact } from '~/utils/expenses'
import type { ContactBalance } from '~/utils/payments'

definePageMeta({ layout: 'app' })

interface DebtRow {
  contact: Contact
  amountMinor: number
}

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const { formatMoney } = useMoney()

useHead({ title: () => t('title') })

const contacts = ref<Contact[]>([])
const balances = ref<ContactBalance[]>([])
const hasLoaded = ref(false)

// Debts first, largest on top; advances (negative amounts) after them.
function rowsFor(side: 'receivable_minor' | 'payable_minor'): DebtRow[] {
  const rows: DebtRow[] = []
  for (const balance of balances.value) {
    const contact = contacts.value.find(item => item.id === balance.contact_id)
    if (contact && balance[side] !== 0) {
      rows.push({ contact, amountMinor: balance[side] })
    }
  }
  return rows.sort((left, right) => right.amountMinor - left.amountMinor)
}

function debtTotal(rows: DebtRow[]): number {
  return rows.reduce((total, row) => total + Math.max(row.amountMinor, 0), 0)
}

function advanceTotal(rows: DebtRow[]): number {
  return rows.reduce((total, row) => total + Math.max(-row.amountMinor, 0), 0)
}

const sections = computed(() => {
  const receivable = rowsFor('receivable_minor')
  const payable = rowsFor('payable_minor')
  return [
    { key: 'receivable', rows: receivable, total: debtTotal(receivable), advances: advanceTotal(receivable) },
    { key: 'payable', rows: payable, total: debtTotal(payable), advances: advanceTotal(payable) },
  ]
})

onMounted(async () => {
  const [contactsResult, balancesResult] = await Promise.all([
    supabase.from('contacts').select('*').order('name'),
    supabase.from('contact_balances').select('*'),
  ])
  if (contactsResult.error || balancesResult.error) {
    toast.add({ title: t('errors.unknown'), color: 'error' })
    return
  }
  contacts.value = contactsResult.data
  balances.value = balancesResult.data as ContactBalance[]
  hasLoaded.value = true
})
</script>

<template>
  <div class="space-y-4">
    <UButton to="/app/money" color="neutral" variant="link" icon="i-lucide-chevron-left" class="px-0">{{ t('common.back') }}</UButton>
    <h1 class="text-2xl font-semibold">{{ t('title') }}</h1>
    <p class="text-sm leading-relaxed text-[var(--muted)]">{{ t('help') }}</p>

    <template v-if="hasLoaded">
      <section v-for="section in sections" :key="section.key" class="space-y-2">
        <div class="flex items-baseline justify-between gap-3">
          <h2 class="font-semibold">{{ t(`${section.key}.title`) }}</h2>
          <p class="text-lg font-semibold tabular-nums">{{ formatMoney(section.total) }}</p>
        </div>
        <ul v-if="section.rows.length > 0" class="divide-y divide-[var(--line)] rounded-lg border border-[var(--line)] bg-white">
          <li v-for="row in section.rows" :key="row.contact.id">
            <NuxtLink :to="`/app/contacts/${row.contact.id}`" class="flex items-center gap-3 px-4 py-3 text-[var(--ink)]">
              <p class="min-w-0 flex-1 truncate font-medium">{{ row.contact.name }}</p>
              <div class="flex shrink-0 flex-col items-end gap-1">
                <span class="font-medium tabular-nums">{{ formatMoney(Math.abs(row.amountMinor)) }}</span>
                <UBadge v-if="row.amountMinor < 0" color="neutral" variant="subtle">{{ t(`${section.key}.advance`) }}</UBadge>
              </div>
              <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-[var(--muted)]" />
            </NuxtLink>
          </li>
        </ul>
        <p v-else class="text-sm text-[var(--muted)]">{{ t(`${section.key}.empty`) }}</p>
        <p v-if="section.advances > 0" class="text-sm text-[var(--muted)]">
          {{ t(`${section.key}.advances`, { amount: formatMoney(section.advances) }) }}
        </p>
      </section>
    </template>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Debts",
    "help": "A debt is what was bought or charged minus what was paid. The two lists are never set off against each other.",
    "receivable": {
      "title": "They owe us",
      "advance": "Advance from the contact",
      "advances": "Advances received and not worked off yet: {amount}",
      "empty": "Nobody owes the company."
    },
    "payable": {
      "title": "We owe",
      "advance": "Our advance",
      "advances": "Our advances not used yet: {amount}",
      "empty": "The company owes nobody."
    }
  },
  "th": {
    "title": "ยอดค้าง",
    "help": "ยอดค้างคือยอดที่ซื้อหรือเรียกเก็บ ลบด้วยยอดที่จ่ายแล้ว สองรายการนี้ไม่หักกลบกัน",
    "receivable": {
      "title": "เขาค้างเรา",
      "advance": "เงินล่วงหน้าจากผู้ติดต่อ",
      "advances": "เงินล่วงหน้าที่รับมาและยังไม่ได้ทำงาน: {amount}",
      "empty": "ไม่มีใครค้างบริษัท"
    },
    "payable": {
      "title": "เราค้างเขา",
      "advance": "เงินล่วงหน้าของเรา",
      "advances": "เงินล่วงหน้าของเราที่ยังไม่ได้ใช้: {amount}",
      "empty": "บริษัทไม่ค้างใคร"
    }
  }
}
</i18n>
