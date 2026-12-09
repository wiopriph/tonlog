<script setup lang="ts">
import type { Employee } from '~/utils/payroll'

definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const { formatMoney } = useMoney()

useHead({ title: () => t('title') })

const employees = ref<Employee[]>([])
const hasLoaded = ref(false)
const isArchiveShown = ref(false)

const archivedCount = computed(() => employees.value.filter(employee => employee.archived_at).length)
const visibleEmployees = computed(() => employees.value.filter(employee => Boolean(employee.archived_at) === isArchiveShown.value))

function summary(employee: Employee): string {
  const rate = employee.daily_rate_minor ? t('perDay', { amount: formatMoney(employee.daily_rate_minor) }) : t('noRate')
  return [rate, employee.phone].filter(Boolean).join(' · ')
}

onMounted(async () => {
  const { data, error } = await supabase.from('employees').select('*').order('name')
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  employees.value = data
  hasLoaded.value = true
})
</script>

<template>
  <div class="space-y-4">
    <UButton to="/app/payroll" color="neutral" variant="link" icon="i-lucide-chevron-left" class="px-0">{{ t('toTimesheet') }}</UButton>
    <div class="flex items-center justify-between gap-3">
      <h1 class="text-2xl font-semibold">{{ t('title') }}</h1>
      <UButton to="/app/employees/new" icon="i-lucide-plus">{{ t('common.add') }}</UButton>
    </div>

    <section v-if="hasLoaded && employees.length === 0" class="rounded-lg border border-[var(--line)] bg-white p-4">
      <h2 class="font-semibold">{{ t('emptyTitle') }}</h2>
      <p class="mt-1 text-sm leading-relaxed text-[var(--muted)]">{{ t('emptyText') }}</p>
    </section>

    <template v-else-if="hasLoaded">
      <ul v-if="visibleEmployees.length > 0" class="divide-y divide-[var(--line)] rounded-lg border border-[var(--line)] bg-white">
        <li v-for="employee in visibleEmployees" :key="employee.id">
          <NuxtLink :to="`/app/employees/${employee.id}`" class="flex items-center gap-3 px-4 py-3 text-[var(--ink)]">
            <div class="min-w-0 flex-1">
              <p class="truncate font-medium">{{ employee.name }}</p>
              <p class="truncate text-sm text-[var(--muted)]">{{ summary(employee) }}</p>
            </div>
            <UIcon name="i-lucide-chevron-right" class="size-4 shrink-0 text-[var(--muted)]" />
          </NuxtLink>
        </li>
      </ul>
      <p v-else class="text-sm text-[var(--muted)]">{{ t('nothingFound') }}</p>

      <UButton v-if="archivedCount > 0 || isArchiveShown" color="neutral" variant="link" class="px-0" @click="isArchiveShown = !isArchiveShown">
        {{ isArchiveShown ? t('showActive') : t('showArchived', { count: archivedCount }) }}
      </UButton>
    </template>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Employees",
    "toTimesheet": "Timesheet",
    "perDay": "{amount} per day",
    "noRate": "Rate not set",
    "emptyTitle": "No employees yet",
    "emptyText": "Add each worker with a daily rate. Employees do not sign in to Tonlog: you keep their timesheet.",
    "nothingFound": "Nothing found.",
    "showArchived": "Show archived ({count})",
    "showActive": "Show active"
  },
  "th": {
    "title": "พนักงาน",
    "toTimesheet": "ตารางลงเวลา",
    "perDay": "{amount} ต่อวัน",
    "noRate": "ยังไม่ได้กำหนดค่าแรง",
    "emptyTitle": "ยังไม่มีพนักงาน",
    "emptyText": "เพิ่มพนักงานแต่ละคนพร้อมค่าแรงรายวัน พนักงานไม่ต้องเข้าใช้ Tonlog คุณเป็นคนบันทึกตารางลงเวลา",
    "nothingFound": "ไม่พบรายการ",
    "showArchived": "แสดงที่เก็บถาวร ({count})",
    "showActive": "แสดงที่ใช้งานอยู่"
  },
  "ru": {
    "title": "Сотрудники",
    "toTimesheet": "Табель",
    "perDay": "{amount} в день",
    "noRate": "Ставка не указана",
    "emptyTitle": "Сотрудников пока нет",
    "emptyText": "Добавьте каждого работника с дневной ставкой. Сотрудники не входят в Tonlog: табель за них ведете вы.",
    "nothingFound": "Ничего не найдено.",
    "showArchived": "Показать архив ({count})",
    "showActive": "Показать активных"
  }
}
</i18n>
