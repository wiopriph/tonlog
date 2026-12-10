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
  <div>
    <AppTopBar :title="t('title')" back-to="/app/more" add-to="/app/employees/new">
      <NuxtLink to="/app/payroll" class="flex h-9 shrink-0 items-center px-2 text-sm text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4">{{ t('toTimesheet') }}</NuxtLink>
    </AppTopBar>

    <section v-if="hasLoaded && employees.length === 0" class="rounded-[10px] border border-[var(--line)] bg-white p-3">
      <h2 class="font-semibold">{{ t('emptyTitle') }}</h2>
      <p class="mt-1 text-sm leading-relaxed text-[var(--muted)]">{{ t('emptyText') }}</p>
    </section>

    <div v-else-if="hasLoaded" class="space-y-2">
      <ul v-if="visibleEmployees.length > 0" class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
        <li v-for="employee in visibleEmployees" :key="employee.id">
          <NuxtLink :to="`/app/employees/${employee.id}`" class="flex min-h-[52px] items-center gap-3 px-3 py-2 text-[var(--ink)]">
            <div class="min-w-0 flex-1">
              <p class="truncate font-medium">{{ employee.name }}</p>
              <p v-if="summary(employee)" class="truncate text-[13px] text-[var(--muted)]">{{ summary(employee) }}</p>
            </div>
            <UIcon name="i-lucide-chevron-right" class="size-[18px] shrink-0 text-[var(--faint)]" />
          </NuxtLink>
        </li>
      </ul>
      <p v-else class="px-1 text-sm text-[var(--muted)]">{{ t('nothingFound') }}</p>

      <button v-if="archivedCount > 0 || isArchiveShown" type="button" class="flex h-10 items-center px-1 text-sm text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4" @click="isArchiveShown = !isArchiveShown">
        {{ isArchiveShown ? t('showActive') : t('showArchived', { count: archivedCount }) }}
      </button>
    </div>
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
