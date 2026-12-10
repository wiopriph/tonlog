<script setup lang="ts">
import type { Contact } from '~/utils/expenses'
import type { Employee, EmployeeBalance } from '~/utils/payroll'
import type { ContactBalance } from '~/utils/payments'

definePageMeta({ layout: 'app' })

interface DebtRow {
  id: string
  name: string
  link: string
  amountMinor: number
}

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const route = useRoute()
const { company } = useAccount()
const { formatMoney } = useMoney()
const { formatWorkDate } = useLocaleDate()

useHead({ title: () => t('title') })

const contacts = ref<Contact[]>([])
const balances = ref<ContactBalance[]>([])
const employees = ref<Employee[]>([])
const employeeBalances = ref<EmployeeBalance[]>([])
const hasLoaded = ref(false)

// ?on=2026-11-30 shows the debts as they stood at the end of that day; the home page links here for a past period.
const onDate = computed(() => {
  const today = todayInTimeZone(company.value?.time_zone ?? 'UTC')
  return isIsoDate(route.query.on) && route.query.on < today ? route.query.on : null
})

// Debts first, largest on top; advances (negative amounts) after them.
function sorted(rows: DebtRow[]): DebtRow[] {
  return rows.sort((left, right) => right.amountMinor - left.amountMinor)
}

function rowsFor(side: 'receivable_minor' | 'payable_minor'): DebtRow[] {
  const rows: DebtRow[] = []
  for (const balance of balances.value) {
    const contact = contacts.value.find(item => item.id === balance.contact_id)
    if (contact && balance[side] !== 0) {
      rows.push({ id: contact.id, name: contact.name, link: `/app/contacts/${contact.id}`, amountMinor: balance[side] })
    }
  }
  return sorted(rows)
}

function employeeRows(): DebtRow[] {
  const rows: DebtRow[] = []
  for (const balance of employeeBalances.value) {
    const employee = employees.value.find(item => item.id === balance.employee_id)
    if (employee && balance.balance_minor !== 0) {
      rows.push({ id: employee.id, name: employee.name, link: `/app/employees/${employee.id}`, amountMinor: balance.balance_minor })
    }
  }
  return sorted(rows)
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
  const staff = employeeRows()
  return [
    { key: 'receivable', rows: receivable, total: debtTotal(receivable), advances: advanceTotal(receivable) },
    { key: 'payable', rows: payable, total: debtTotal(payable), advances: advanceTotal(payable) },
    // Shown once the company has employees, so a company without staff keeps two lists.
    ...(employees.value.length > 0 ? [{ key: 'staff', rows: staff, total: debtTotal(staff), advances: advanceTotal(staff) }] : []),
  ]
})

async function load() {
  const [contactsResult, balancesResult, employeesResult, employeeBalancesResult] = await Promise.all([
    supabase.from('contacts').select('*').order('name'),
    onDate.value ? supabase.rpc('contact_balances_on', { p_on: onDate.value }) : supabase.from('contact_balances').select('*'),
    supabase.from('employees').select('*').order('name'),
    onDate.value ? supabase.rpc('employee_balances_on', { p_on: onDate.value }) : supabase.from('employee_balances').select('*'),
  ])
  if (contactsResult.error || balancesResult.error || employeesResult.error || employeeBalancesResult.error) {
    toast.add({ title: t('errors.unknown'), color: 'error' })
    return
  }
  contacts.value = contactsResult.data
  balances.value = balancesResult.data as ContactBalance[]
  employees.value = employeesResult.data
  employeeBalances.value = employeeBalancesResult.data as EmployeeBalance[]
  hasLoaded.value = true
}

watch(onDate, load)

onMounted(load)
</script>

<template>
  <div>
    <AppTopBar :title="t('title')" back-to="/app/money" />
    <div v-if="onDate" class="flex min-h-10 items-center gap-2 px-1">
      <p class="min-w-0 flex-1 truncate text-[15px] font-medium">{{ t('onDate', { date: formatWorkDate(onDate, { day: 'numeric', month: 'short', year: 'numeric' }) }) }}</p>
      <NuxtLink :to="{ query: {} }" replace class="shrink-0 px-2 text-sm text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4">{{ t('showToday') }}</NuxtLink>
    </div>

    <template v-if="hasLoaded">
      <section v-for="section in sections" :key="section.key" class="pb-2">
        <div class="flex min-h-10 items-baseline gap-3 px-1 pt-2">
          <h2 class="min-w-0 flex-1 truncate font-medium">{{ t(`${section.key}.title`) }}</h2>
          <p class="shrink-0 text-lg font-semibold tabular-nums">{{ formatMoney(section.total) }}</p>
        </div>
        <ul v-if="section.rows.length > 0" class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
          <li v-for="row in section.rows" :key="row.id">
            <NuxtLink :to="row.link" class="flex min-h-12 items-center gap-2 px-3 py-1.5 text-[var(--ink)]">
              <p class="min-w-0 flex-1 truncate">{{ row.name }}</p>
              <div class="flex shrink-0 flex-col items-end">
                <span class="font-medium tabular-nums">{{ formatMoney(Math.abs(row.amountMinor)) }}</span>
                <span v-if="row.amountMinor < 0" class="text-[13px] text-[var(--muted)]">{{ t(`${section.key}.advance`) }}</span>
              </div>
              <UIcon name="i-lucide-chevron-right" class="size-[18px] shrink-0 text-[var(--faint)]" />
            </NuxtLink>
          </li>
        </ul>
        <p v-else class="px-1 text-sm text-[var(--muted)]">{{ t(`${section.key}.empty`) }}</p>
        <p v-if="section.advances > 0" class="px-1 pt-1.5 text-[13px] text-[var(--muted)]">
          {{ t(`${section.key}.advances`, { amount: formatMoney(section.advances) }) }}
        </p>
      </section>
      <p class="px-1 pt-1 text-[13px] leading-snug text-[var(--muted)]">{{ t('help') }}</p>
    </template>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Debts",
    "onDate": "At the end of {date}",
    "showToday": "Show today",
    "help": "A debt is what was bought, charged or earned minus what was paid. The lists are never set off against each other.",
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
    },
    "staff": {
      "title": "We owe employees",
      "advance": "Advance to the employee",
      "advances": "Advances to employees not worked off yet: {amount}",
      "empty": "No salary debt to employees."
    }
  },
  "th": {
    "title": "ยอดค้าง",
    "onDate": "ณ สิ้นวันที่ {date}",
    "showToday": "ดูของวันนี้",
    "help": "ยอดค้างคือยอดที่ซื้อ เรียกเก็บ หรือค่าแรง ลบด้วยยอดที่จ่ายแล้ว แต่ละรายการไม่หักกลบกัน",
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
    },
    "staff": {
      "title": "เราค้างพนักงาน",
      "advance": "เงินเบิกล่วงหน้าของพนักงาน",
      "advances": "เงินเบิกล่วงหน้าของพนักงานที่ยังไม่ได้ทำงาน: {amount}",
      "empty": "ไม่มีค่าแรงค้างจ่ายพนักงาน"
    }
  },
  "ru": {
    "title": "Долги",
    "onDate": "На конец {date}",
    "showToday": "Показать сегодня",
    "help": "Долг - это купленное, начисленное или заработанное минус оплаченное. Списки никогда не зачитываются друг против друга.",
    "receivable": {
      "title": "Нам должны",
      "advance": "Аванс от контакта",
      "advances": "Авансы получены и еще не отработаны: {amount}",
      "empty": "Компании никто не должен."
    },
    "payable": {
      "title": "Мы должны",
      "advance": "Наш аванс",
      "advances": "Наши авансы, еще не использованные: {amount}",
      "empty": "Компания никому не должна."
    },
    "staff": {
      "title": "Мы должны сотрудникам",
      "advance": "Аванс сотруднику",
      "advances": "Авансы сотрудникам, еще не отработанные: {amount}",
      "empty": "Долга по зарплате перед сотрудниками нет."
    }
  }
}
</i18n>
