<script setup lang="ts">
import type { LocationQueryRaw, RouteLocationRaw } from 'vue-router'
import type { DashboardMachine } from '~/utils/dashboard'

type SortKey = 'name' | 'workDays' | 'minutes' | 'trips' | 'charged' | 'expenses' | 'perDay' | 'result'

// Machines of the period with the rows that tie them to the company result:
// company result = machine results + charged without a machine - shared expenses.
const props = defineProps<{
  machines: DashboardMachine[]
  chargedSharedMinor: number
  purchasesSharedMinor: number
  salaryMinor: number
  chargedMinor: number
  expensesMinor: number
  periodQuery: LocationQueryRaw
  salaryLink: RouteLocationRaw
}>()

const { t } = useI18n({ useScope: 'local' })
const { formatMoney } = useMoney()
const { formatDuration } = useWorkFormat()

const sortKey = ref<SortKey>('name')
const isDescending = ref(false)

const columns: { key: SortKey, isNumber: boolean }[] = [
  { key: 'name', isNumber: false },
  { key: 'workDays', isNumber: true },
  { key: 'minutes', isNumber: true },
  { key: 'trips', isNumber: true },
  { key: 'charged', isNumber: true },
  { key: 'expenses', isNumber: true },
  { key: 'perDay', isNumber: true },
  { key: 'result', isNumber: true },
]

function sortValue(machine: DashboardMachine, key: SortKey): number | string | null {
  switch (key) {
    case 'name': return machine.name.toLowerCase()
    case 'workDays': return machine.work_days
    case 'minutes': return machine.minutes
    case 'trips': return machine.trips
    case 'charged': return machine.charged_minor
    case 'expenses': return machine.expenses_minor
    case 'perDay': return expensesPerWorkDay(machine)
    default: return machineResult(machine)
  }
}

const rows = computed(() => {
  const direction = isDescending.value ? -1 : 1
  return [...props.machines].sort((left, right) => {
    const leftValue = sortValue(left, sortKey.value)
    const rightValue = sortValue(right, sortKey.value)
    // A machine without a value (no day of work) stays at the bottom in both directions.
    if (leftValue === null || rightValue === null) {
      return leftValue === rightValue ? 0 : leftValue === null ? 1 : -1
    }
    if (leftValue === rightValue) {
      return left.name.localeCompare(right.name)
    }
    return (leftValue < rightValue ? -1 : 1) * direction
  })
})

const sortItems = computed(() => columns.map(column => ({ label: t(`columns.${column.key}`), value: column.key })))
const sharedExpensesMinor = computed(() => props.purchasesSharedMinor + props.salaryMinor)
const machinesResultMinor = computed(() => props.machines.reduce((total, machine) => total + machineResult(machine), 0))
const resultMinor = computed(() => props.chargedMinor - props.expensesMinor)

// Numbers start from the largest: that is what the owner looks for first.
function chooseSort(key: SortKey) {
  sortKey.value = key
  isDescending.value = key !== 'name'
}

function sortBy(key: SortKey) {
  if (sortKey.value === key) {
    isDescending.value = !isDescending.value
    return
  }
  chooseSort(key)
}

function workParts(machine: DashboardMachine): string {
  const parts = [t('workDays', { count: machine.work_days })]
  if (machine.minutes > 0) {
    parts.push(t('hours', { amount: formatDuration(machine.minutes) }))
  }
  if (machine.trips > 0) {
    parts.push(t('trips', { count: machine.trips }))
  }
  return parts.join(' · ')
}

function ariaSort(key: SortKey): 'ascending' | 'descending' | 'none' {
  if (sortKey.value !== key) {
    return 'none'
  }
  return isDescending.value ? 'descending' : 'ascending'
}

function costParts(machine: DashboardMachine): string[] {
  const parts = []
  if (machine.repairs_minor > 0) {
    parts.push(t('repairsPart', { amount: formatMoney(machine.repairs_minor) }))
  }
  if (machine.fuel_minor > 0) {
    parts.push(t('fuelPart', { amount: formatMoney(machine.fuel_minor) }))
  }
  return parts
}

function listLink(path: string, equipment: string): RouteLocationRaw {
  return { path, query: { ...props.periodQuery, equipment } }
}
</script>

<template>
  <div>
    <!-- Phone: one card per machine; a table of eight columns would hide the sums behind a sideways scroll. -->
    <div class="space-y-2 md:hidden">
      <div class="flex items-center gap-2">
        <USelect
          :model-value="sortKey"
          :items="sortItems"
          value-key="value"
          :aria-label="t('sortBy')"
          class="min-w-0 flex-1"
          @update:model-value="chooseSort($event as SortKey)"
        />
        <UButton
          color="neutral"
          variant="outline"
          :icon="isDescending ? 'i-lucide-arrow-down' : 'i-lucide-arrow-up'"
          :aria-label="isDescending ? t('descending') : t('ascending')"
          @click="isDescending = !isDescending"
        />
      </div>
      <ul class="divide-y divide-[var(--line)] rounded-lg border border-[var(--line)] bg-white">
        <li v-for="machine in rows" :key="machine.equipment_id" class="space-y-2 px-4 py-3">
          <div class="flex items-start gap-3">
            <div class="min-w-0 flex-1">
              <NuxtLink :to="{ path: `/app/equipment/${machine.equipment_id}`, query: periodQuery }" class="block truncate font-medium text-[var(--ink)]">
                {{ machine.name }}
              </NuxtLink>
              <p class="text-sm text-[var(--muted)]">
                <template v-if="machine.is_archived">{{ t('archived') }} · </template>
                <template v-else-if="machine.is_external">{{ t('external') }} · </template>
                {{ workParts(machine) }}
              </p>
            </div>
            <div class="shrink-0 text-right">
              <p class="text-xs text-[var(--muted)]">{{ t('columns.result') }}</p>
              <p class="font-semibold tabular-nums">{{ formatMoney(machineResult(machine)) }}</p>
            </div>
          </div>
          <dl class="grid grid-cols-3 gap-2 text-sm">
            <div>
              <dt class="text-xs text-[var(--muted)]">{{ t('columns.charged') }}</dt>
              <dd class="tabular-nums">
                <NuxtLink :to="listLink('/app/charges', machine.equipment_id)" class="text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4">{{ formatMoney(machine.charged_minor) }}</NuxtLink>
              </dd>
            </div>
            <div>
              <dt class="text-xs text-[var(--muted)]">{{ t('columns.expenses') }}</dt>
              <dd class="tabular-nums">
                <NuxtLink :to="listLink('/app/expenses', machine.equipment_id)" class="text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4">{{ formatMoney(machine.expenses_minor) }}</NuxtLink>
              </dd>
            </div>
            <div>
              <dt class="text-xs text-[var(--muted)]">{{ t('perDayShort') }}</dt>
              <dd class="tabular-nums">{{ expensesPerWorkDay(machine) === null ? '-' : formatMoney(expensesPerWorkDay(machine) ?? 0) }}</dd>
            </div>
          </dl>
          <p v-if="costParts(machine).length > 0" class="text-xs text-[var(--muted)]">{{ t('ofExpenses', { parts: costParts(machine).join(', ') }) }}</p>
        </li>
      </ul>
      <ul class="divide-y divide-[var(--line)] rounded-lg border border-[var(--line)] bg-white">
        <li>
          <NuxtLink :to="listLink('/app/charges', 'none')" class="flex items-start gap-3 px-4 py-3 text-[var(--ink)]">
            <div class="min-w-0 flex-1">
              <p class="font-medium">{{ t('chargedShared') }}</p>
              <p class="text-sm text-[var(--muted)]">{{ t('chargedSharedHelp') }}</p>
            </div>
            <p class="shrink-0 font-medium tabular-nums">{{ formatMoney(chargedSharedMinor) }}</p>
            <UIcon name="i-lucide-chevron-right" class="mt-1 size-4 shrink-0 text-[var(--muted)]" />
          </NuxtLink>
        </li>
        <li class="flex items-start gap-3 px-4 py-3 pr-11">
          <div class="min-w-0 flex-1">
            <p class="font-medium">{{ t('sharedExpenses') }}</p>
            <p class="text-sm text-[var(--muted)]">
              <NuxtLink :to="listLink('/app/expenses', 'shared')" class="text-[var(--muted)] underline underline-offset-2">
                {{ t('sharedPurchases', { amount: formatMoney(purchasesSharedMinor) }) }}
              </NuxtLink>,
              <NuxtLink :to="salaryLink" class="text-[var(--muted)] underline underline-offset-2">
                {{ t('sharedSalary', { amount: formatMoney(salaryMinor) }) }}
              </NuxtLink>
            </p>
          </div>
          <p class="shrink-0 font-medium tabular-nums">{{ formatMoney(sharedExpensesMinor) }}</p>
        </li>
        <li class="px-4 py-3 pr-11">
          <div class="flex items-baseline justify-between gap-3">
            <p class="font-semibold">{{ t('companyResult') }}</p>
            <p class="font-semibold tabular-nums">{{ formatMoney(resultMinor) }}</p>
          </div>
          <p class="text-sm text-[var(--muted)]">
            {{ t('companyFormula', {
              machines: formatMoney(machinesResultMinor),
              charged: formatMoney(chargedSharedMinor),
              shared: formatMoney(sharedExpensesMinor),
            }) }}
          </p>
        </li>
      </ul>
    </div>

    <div class="hidden overflow-x-auto rounded-lg border border-[var(--line)] bg-white md:block">
      <table class="w-full min-w-[36rem] border-collapse text-sm">
        <thead>
          <tr class="border-b border-[var(--line)] text-[var(--muted)]">
            <th
              v-for="column in columns"
              :key="column.key"
              scope="col"
              :aria-sort="ariaSort(column.key)"
              class="p-0 font-normal"
              :class="column.key === 'name' ? 'text-left' : 'text-right'"
            >
              <button
                type="button"
                class="flex w-full items-end gap-1 px-2 py-2 leading-tight"
                :class="[column.isNumber ? 'justify-end text-right' : 'text-left', sortKey === column.key ? 'font-medium text-[var(--ink)]' : '']"
                @click="sortBy(column.key)"
              >
                {{ t(`columns.${column.key}`) }}
                <UIcon
                  v-if="sortKey === column.key"
                  :name="isDescending ? 'i-lucide-arrow-down' : 'i-lucide-arrow-up'"
                  class="size-3.5 shrink-0"
                />
              </button>
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-[var(--line)]">
          <tr v-for="machine in rows" :key="machine.equipment_id" class="align-top">
            <th scope="row" class="max-w-[9rem] px-2 py-2.5 text-left font-medium">
              <NuxtLink :to="{ path: `/app/equipment/${machine.equipment_id}`, query: periodQuery }" class="block truncate text-[var(--ink)] underline-offset-2 hover:underline">
                {{ machine.name }}
              </NuxtLink>
              <span v-if="machine.is_archived" class="block text-xs font-normal text-[var(--muted)]">{{ t('archived') }}</span>
              <span v-else-if="machine.is_external" class="block text-xs font-normal text-[var(--muted)]">{{ t('external') }}</span>
            </th>
            <td class="px-2 py-2.5 text-right whitespace-nowrap tabular-nums">{{ machine.work_days }}</td>
            <td class="px-2 py-2.5 text-right whitespace-nowrap tabular-nums">{{ machine.minutes > 0 ? formatDuration(machine.minutes) : '-' }}</td>
            <td class="px-2 py-2.5 text-right whitespace-nowrap tabular-nums">{{ machine.trips > 0 ? machine.trips : '-' }}</td>
            <td class="px-2 py-2.5 text-right whitespace-nowrap tabular-nums">
              <NuxtLink :to="listLink('/app/charges', machine.equipment_id)" class="text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4">
                {{ formatMoney(machine.charged_minor) }}
              </NuxtLink>
            </td>
            <td class="px-2 py-2.5 text-right whitespace-nowrap tabular-nums">
              <NuxtLink :to="listLink('/app/expenses', machine.equipment_id)" class="text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4">
                {{ formatMoney(machine.expenses_minor) }}
              </NuxtLink>
              <span v-for="part in costParts(machine)" :key="part" class="block text-xs text-[var(--muted)]">{{ part }}</span>
            </td>
            <td class="px-2 py-2.5 text-right whitespace-nowrap tabular-nums">
              {{ expensesPerWorkDay(machine) === null ? '-' : formatMoney(expensesPerWorkDay(machine) ?? 0) }}
            </td>
            <td class="px-2 py-2.5 text-right whitespace-nowrap font-medium tabular-nums">{{ formatMoney(machineResult(machine)) }}</td>
          </tr>
        </tbody>
        <tfoot class="border-t-2 border-[var(--line)]">
          <tr class="align-top">
            <th scope="row" colspan="4" class="px-2 py-2.5 text-left font-medium">
              {{ t('chargedShared') }}
              <span class="block text-xs font-normal text-[var(--muted)]">{{ t('chargedSharedHelp') }}</span>
            </th>
            <td class="px-2 py-2.5 text-right whitespace-nowrap tabular-nums">
              <NuxtLink :to="listLink('/app/charges', 'none')" class="text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4">
                {{ formatMoney(chargedSharedMinor) }}
              </NuxtLink>
            </td>
            <td colspan="2" />
            <td class="px-2 py-2.5 text-right whitespace-nowrap font-medium tabular-nums">{{ formatMoney(chargedSharedMinor) }}</td>
          </tr>
          <tr class="border-t border-[var(--line)] align-top">
            <th scope="row" colspan="4" class="px-2 py-2.5 text-left font-medium">
              {{ t('sharedExpenses') }}
              <span class="block text-xs font-normal text-[var(--muted)]">
                <NuxtLink :to="listLink('/app/expenses', 'shared')" class="text-[var(--muted)] underline underline-offset-2">
                  {{ t('sharedPurchases', { amount: formatMoney(purchasesSharedMinor) }) }}
                </NuxtLink>,
                <NuxtLink :to="salaryLink" class="text-[var(--muted)] underline underline-offset-2">
                  {{ t('sharedSalary', { amount: formatMoney(salaryMinor) }) }}
                </NuxtLink>
              </span>
            </th>
            <td />
            <td class="px-2 py-2.5 text-right whitespace-nowrap tabular-nums">{{ formatMoney(sharedExpensesMinor) }}</td>
            <td />
            <td class="px-2 py-2.5 text-right whitespace-nowrap font-medium tabular-nums">{{ formatMoney(-sharedExpensesMinor) }}</td>
          </tr>
          <tr class="border-t border-[var(--line)] font-semibold">
            <th scope="row" colspan="4" class="px-2 py-2.5 text-left">{{ t('company') }}</th>
            <td class="px-2 py-2.5 text-right whitespace-nowrap tabular-nums">{{ formatMoney(chargedMinor) }}</td>
            <td class="px-2 py-2.5 text-right whitespace-nowrap tabular-nums">{{ formatMoney(expensesMinor) }}</td>
            <td />
            <td class="px-2 py-2.5 text-right whitespace-nowrap tabular-nums">{{ formatMoney(resultMinor) }}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "columns": {
      "name": "Machine",
      "workDays": "Days with work",
      "minutes": "Hours",
      "trips": "Trips",
      "charged": "Charged",
      "expenses": "Expenses",
      "perDay": "Expenses per day of work",
      "result": "Result"
    },
    "sortBy": "Sort by",
    "ascending": "Smallest first",
    "descending": "Largest first",
    "workDays": "Days with work: {count}",
    "hours": "hours: {amount}",
    "trips": "trips: {count}",
    "perDayShort": "Per day of work",
    "ofExpenses": "Of the expenses: {parts}",
    "companyResult": "Company result",
    "companyFormula": "Machines {machines} + without a machine {charged} - shared {shared}",
    "archived": "In archive",
    "external": "Hired",
    "repairsPart": "repairs {amount}",
    "fuelPart": "fuel {amount}",
    "chargedShared": "Charged without a machine",
    "chargedSharedHelp": "Fixed prices, delivery and extras with no machine named.",
    "sharedExpenses": "Shared expenses",
    "sharedPurchases": "no machine {amount}",
    "sharedSalary": "salary {amount}",
    "company": "Company"
  },
  "th": {
    "columns": {
      "name": "เครื่องจักร",
      "workDays": "วันที่มีงาน",
      "minutes": "ชั่วโมง",
      "trips": "เที่ยว",
      "charged": "เรียกเก็บ",
      "expenses": "ค่าใช้จ่าย",
      "perDay": "ค่าใช้จ่ายต่อวันทำงาน",
      "result": "ผลลัพธ์"
    },
    "sortBy": "เรียงตาม",
    "ascending": "น้อยไปมาก",
    "descending": "มากไปน้อย",
    "workDays": "วันที่มีงาน: {count}",
    "hours": "ชั่วโมง: {amount}",
    "trips": "เที่ยว: {count}",
    "perDayShort": "ต่อวันทำงาน",
    "ofExpenses": "ในค่าใช้จ่าย: {parts}",
    "companyResult": "ผลลัพธ์ของบริษัท",
    "companyFormula": "เครื่องจักร {machines} + ไม่ระบุเครื่องจักร {charged} - ค่าใช้จ่ายรวม {shared}",
    "archived": "เก็บถาวร",
    "external": "เช่ามา",
    "repairsPart": "ซ่อม {amount}",
    "fuelPart": "น้ำมัน {amount}",
    "chargedShared": "เรียกเก็บโดยไม่ระบุเครื่องจักร",
    "chargedSharedHelp": "ราคาเหมา ค่าขนส่ง และค่าบริการเพิ่มที่ไม่ได้ระบุเครื่องจักร",
    "sharedExpenses": "ค่าใช้จ่ายรวม",
    "sharedPurchases": "ไม่ระบุเครื่องจักร {amount}",
    "sharedSalary": "ค่าแรง {amount}",
    "company": "บริษัท"
  },
  "ru": {
    "columns": {
      "name": "Машина",
      "workDays": "Дни с работой",
      "minutes": "Часы",
      "trips": "Рейсы",
      "charged": "Начислено",
      "expenses": "Расходы",
      "perDay": "Расходы на день работы",
      "result": "Результат"
    },
    "sortBy": "Сортировать по",
    "ascending": "Сначала меньшие",
    "descending": "Сначала большие",
    "workDays": "Дни с работой: {count}",
    "hours": "часы: {amount}",
    "trips": "рейсы: {count}",
    "perDayShort": "На день работы",
    "ofExpenses": "Из расходов: {parts}",
    "companyResult": "Результат компании",
    "companyFormula": "Техника {machines} + без машины {charged} - общие {shared}",
    "archived": "В архиве",
    "external": "Арендованная",
    "repairsPart": "ремонты {amount}",
    "fuelPart": "топливо {amount}",
    "chargedShared": "Начислено без машины",
    "chargedSharedHelp": "Фиксированные цены, доставка и дополнительные работы без указания машины.",
    "sharedExpenses": "Общие расходы",
    "sharedPurchases": "без машины {amount}",
    "sharedSalary": "зарплата {amount}",
    "company": "Компания"
  }
}
</i18n>
