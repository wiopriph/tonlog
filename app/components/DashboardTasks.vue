<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'
import type { DashboardTasks } from '~/utils/dashboard'

// The weekly check: every task shows a count and opens the list where it is cleared.
const props = defineProps<{ tasks: DashboardTasks }>()

const { t } = useI18n({ useScope: 'local' })

interface TaskRow {
  key: string
  label: string
  count: number | null
  to: RouteLocationRaw
}

function weekOf(date: string | null): string | undefined {
  return date ? weekStart(date) : undefined
}

const rows = computed(() => {
  const tasks = props.tasks
  const list: TaskRow[] = [
    { key: 'reviewWork', label: t('reviewWork'), count: tasks.review_work, to: { path: '/app/work', query: { week: weekOf(tasks.review_work_date) } } },
    { key: 'reviewExpenses', label: t('reviewExpenses'), count: tasks.review_expenses, to: { path: '/app/expenses', query: { review: '1' } } },
    { key: 'reviewPayments', label: t('reviewPayments'), count: tasks.review_payments, to: { path: '/app/money', query: { review: '1' } } },
    { key: 'reviewCharges', label: t('reviewCharges'), count: tasks.review_charges, to: { path: '/app/charges', query: { review: '1' } } },
    { key: 'workNotCharged', label: t('workNotCharged'), count: tasks.work_not_charged, to: { path: '/app/charges/week', query: { week: weekOf(tasks.work_not_charged_date) } } },
    { key: 'timesheet', label: t('timesheet'), count: tasks.timesheet_unconfirmed, to: { path: '/app/payroll', query: { week: weekOf(tasks.timesheet_date) } } },
  ]
  const shown = list.filter(row => row.count !== null && row.count > 0)
  if (tasks.is_start_missing || tasks.is_cash_missing) {
    shown.push({ key: 'opening', label: tasks.is_start_missing ? t('startMissing') : t('cashMissing'), count: null, to: '/app/settings' })
  }
  return shown
})
</script>

<template>
  <section v-if="rows.length > 0" class="rounded-lg border border-amber-300 bg-amber-50">
    <div class="px-4 pt-4 pb-2">
      <h2 class="flex items-center gap-2 font-semibold">
        <UIcon name="i-lucide-list-checks" class="size-4" />
        {{ t('title') }}
      </h2>
    </div>
    <ul class="divide-y divide-amber-200">
      <li v-for="row in rows" :key="row.key">
        <NuxtLink :to="row.to" class="flex items-center gap-3 px-4 py-2.5 text-[var(--ink)]">
          <span class="min-w-0 flex-1">{{ row.label }}</span>
          <span v-if="row.count !== null" class="shrink-0 font-semibold tabular-nums">{{ row.count }}</span>
          <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-[var(--muted)]" />
        </NuxtLink>
      </li>
    </ul>
  </section>
</template>

<i18n lang="json">
{
  "en": {
    "title": "To check",
    "reviewWork": "Work to clarify",
    "reviewExpenses": "Expenses to clarify",
    "reviewPayments": "Payments to clarify",
    "reviewCharges": "Charges to clarify",
    "workNotCharged": "Work not charged to a client",
    "timesheet": "Timesheet days not confirmed",
    "startMissing": "Set the start date and the money at the start",
    "cashMissing": "Set the money at the start"
  },
  "th": {
    "title": "ต้องตรวจ",
    "reviewWork": "งานที่ต้องตรวจสอบ",
    "reviewExpenses": "ค่าใช้จ่ายที่ต้องตรวจสอบ",
    "reviewPayments": "รายการเงินที่ต้องตรวจสอบ",
    "reviewCharges": "รายการเรียกเก็บที่ต้องตรวจสอบ",
    "workNotCharged": "งานที่ยังไม่ได้เรียกเก็บจากลูกค้า",
    "timesheet": "วันในตารางลงเวลาที่ยังไม่ยืนยัน",
    "startMissing": "กำหนดวันเริ่มบันทึกบัญชีและเงินของบริษัท ณ วันนั้น",
    "cashMissing": "กำหนดเงินของบริษัท ณ วันเริ่มบันทึกบัญชี"
  },
  "ru": {
    "title": "Проверить",
    "reviewWork": "Работа на уточнение",
    "reviewExpenses": "Расходы на уточнение",
    "reviewPayments": "Платежи на уточнение",
    "reviewCharges": "Начисления на уточнение",
    "workNotCharged": "Работа, не начисленная клиенту",
    "timesheet": "Неподтвержденные дни табеля",
    "startMissing": "Укажите дату начала и деньги на начало",
    "cashMissing": "Укажите деньги на начало"
  }
}
</i18n>
