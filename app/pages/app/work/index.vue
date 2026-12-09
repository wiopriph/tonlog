<script setup lang="ts">
import type { Equipment, WorkEntry } from '~/utils/equipment'

definePageMeta({ layout: 'app' })

type WeekEntry = Pick<WorkEntry, 'id' | 'equipment_id' | 'work_date' | 'kind' | 'net_minutes' | 'trip_count' | 'needs_review'>

interface Cell {
  minutes: number
  trips: number
  entryCount: number
  hasReview: boolean
}

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const route = useRoute()
const { company } = useAccount()
const { formatWorkDate } = useLocaleDate()
const { formatTrips } = useWorkFormat()
const { isRepeating, repeatPreviousDay } = useRepeatPreviousDay()

useHead({ title: () => t('title') })

const scroller = useTemplateRef('scroller')
const machines = ref<Equipment[]>([])
const entries = ref<WeekEntry[]>([])
const hasLoaded = ref(false)
const selectedCell = ref<{ machine: Equipment, date: string } | null>(null)
const isCellOpen = computed({
  get: () => selectedCell.value !== null,
  set: (isOpen) => {
    if (!isOpen) {
      selectedCell.value = null
    }
  },
})

const today = computed(() => todayInTimeZone(company.value?.time_zone ?? 'UTC'))
const monday = computed(() => weekStart(isIsoDate(route.query.week) ? route.query.week : today.value))
const days = computed(() => weekDates(monday.value))
const isCurrentWeek = computed(() => monday.value === weekStart(today.value))
const weekLabel = computed(() => {
  const firstDay = formatWorkDate(monday.value, { day: 'numeric', month: 'short' })
  const lastDay = formatWorkDate(addDays(monday.value, 6), { day: 'numeric', month: 'short', year: 'numeric' })
  return `${firstDay} - ${lastDay}`
})

function emptyCell(): Cell {
  return { minutes: 0, trips: 0, entryCount: 0, hasReview: false }
}

function addToCell(cell: Cell, entry: WeekEntry) {
  cell.entryCount += 1
  // Entries marked to clarify are shown but stay out of the totals.
  if (entry.needs_review) {
    cell.hasReview = true
    return
  }
  cell.minutes += entry.net_minutes ?? 0
  cell.trips += entry.trip_count ?? 0
}

const cells = computed(() => {
  const byKey = new Map<string, Cell>()
  for (const entry of entries.value) {
    const key = `${entry.equipment_id}|${entry.work_date}`
    const cell = byKey.get(key) ?? emptyCell()
    addToCell(cell, entry)
    byKey.set(key, cell)
  }
  return byKey
})

// Active machines, plus archived ones that still have work in this week.
const rows = computed(() => {
  const workedIds = new Set(entries.value.map(entry => entry.equipment_id))
  return machines.value
    .filter(machine => !machine.archived_at || workedIds.has(machine.id))
    .map((machine) => {
      const total = emptyCell()
      for (const entry of entries.value) {
        if (entry.equipment_id === machine.id) {
          addToCell(total, entry)
        }
      }
      return { machine, total }
    })
})

function cellOf(machineId: string, date: string): Cell | undefined {
  return cells.value.get(`${machineId}|${date}`)
}

function cellAmounts(cell: Cell): string[] {
  const amounts = []
  if (cell.minutes > 0) {
    amounts.push(formatClock(cell.minutes))
  }
  if (cell.trips > 0) {
    amounts.push(formatTrips(cell.trips))
  }
  return amounts
}

function openCell(machine: Equipment, date: string) {
  if (cellOf(machine.id, date)) {
    navigateTo(`/app/work/day/${date}`)
    return
  }
  selectedCell.value = { machine, date }
}

async function loadEntries() {
  const { data, error } = await supabase
    .from('work_entries')
    .select('id, equipment_id, work_date, kind, net_minutes, trip_count, needs_review')
    .gte('work_date', monday.value)
    .lte('work_date', addDays(monday.value, 6))
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  entries.value = data
}

async function repeatSelected() {
  if (!selectedCell.value) {
    return
  }
  const { machine, date } = selectedCell.value
  await repeatPreviousDay(date, machine.id)
  selectedCell.value = null
  await loadEntries()
}

watch(monday, loadEntries)

onMounted(async () => {
  const [machinesResult] = await Promise.all([
    supabase.from('equipment').select('*').order('name'),
    loadEntries(),
  ])
  if (machinesResult.error) {
    toast.add({ title: t(errorKey(machinesResult.error)), color: 'error' })
    return
  }
  machines.value = machinesResult.data
  hasLoaded.value = true
  // On a phone only a few days fit, so the table opens on today's column.
  await nextTick()
  scroller.value?.querySelector('[data-today]')?.scrollIntoView({ inline: 'nearest', block: 'nearest' })
})
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between gap-3">
      <h1 class="text-2xl font-semibold">{{ t('title') }}</h1>
      <UButton to="/app/work/new" icon="i-lucide-plus">{{ t('common.add') }}</UButton>
    </div>

    <div class="flex items-center gap-2">
      <UButton
        :to="{ query: { week: addDays(monday, -7) } }"
        color="neutral"
        variant="outline"
        icon="i-lucide-chevron-left"
        :aria-label="t('previousWeek')"
      />
      <p class="flex-1 text-center font-medium">{{ weekLabel }}</p>
      <UButton
        :to="{ query: { week: addDays(monday, 7) } }"
        color="neutral"
        variant="outline"
        icon="i-lucide-chevron-right"
        :disabled="isCurrentWeek"
        :aria-label="t('nextWeek')"
      />
    </div>
    <UButton v-if="!isCurrentWeek" :to="{ query: {} }" color="neutral" variant="link" class="px-0">{{ t('thisWeek') }}</UButton>

    <section v-if="hasLoaded && rows.length === 0" class="rounded-lg border border-[var(--line)] bg-white p-4">
      <h2 class="font-semibold">{{ t('emptyTitle') }}</h2>
      <p class="mt-1 text-sm leading-relaxed text-[var(--muted)]">{{ t('emptyText') }}</p>
      <UButton to="/app/equipment/new" class="mt-3" icon="i-lucide-plus">{{ t('addMachine') }}</UButton>
    </section>

    <template v-else-if="hasLoaded">
      <div ref="scroller" class="overflow-x-auto rounded-lg border border-[var(--line)] bg-white">
        <table class="w-full border-separate border-spacing-0 text-sm">
          <thead>
            <tr>
              <th scope="col" class="sticky left-0 z-[1] w-28 min-w-28 border-b border-[var(--line)] bg-white px-3 py-2 text-left font-medium text-[var(--muted)]">
                {{ t('machine') }}
              </th>
              <th
                v-for="day in days"
                :key="day"
                scope="col"
                class="min-w-14 border-b border-l border-[var(--line)] p-0"
                :data-today="day === today ? '' : undefined"
              >
                <NuxtLink
                  :to="`/app/work/day/${day}`"
                  class="block px-1 py-2 text-center"
                  :class="day === today ? 'font-semibold text-[var(--ink)]' : 'font-normal text-[var(--muted)]'"
                >
                  <span class="block text-xs">{{ formatWorkDate(day, { weekday: 'short' }) }}</span>
                  <span class="block">{{ formatWorkDate(day, { day: 'numeric' }) }}</span>
                </NuxtLink>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in rows" :key="row.machine.id" class="group">
              <th scope="row" class="sticky left-0 z-[1] w-28 min-w-28 max-w-28 border-b border-[var(--line)] bg-white px-3 py-2 text-left group-last:border-b-0">
                <NuxtLink :to="`/app/equipment/${row.machine.id}`" class="block truncate font-medium text-[var(--ink)]">{{ row.machine.name }}</NuxtLink>
                <span class="block truncate text-xs font-normal text-[var(--muted)]">{{ cellAmounts(row.total).join(' · ') || '-' }}</span>
              </th>
              <td v-for="day in days" :key="day" class="border-b border-l border-[var(--line)] p-0 group-last:border-b-0">
                <button
                  type="button"
                  class="flex min-h-12 w-full flex-col items-center justify-center px-1 py-1 text-xs tabular-nums disabled:opacity-40"
                  :class="cellOf(row.machine.id, day)?.hasReview ? 'bg-amber-100' : ''"
                  :disabled="day > today"
                  :aria-label="t('cellLabel', { machine: row.machine.name, date: formatWorkDate(day) })"
                  @click="openCell(row.machine, day)"
                >
                  <template v-if="cellOf(row.machine.id, day)">
                    <span v-for="amount in cellAmounts(cellOf(row.machine.id, day)!)" :key="amount" class="font-medium">{{ amount }}</span>
                    <UIcon v-if="cellOf(row.machine.id, day)!.hasReview" name="i-lucide-pencil" class="size-3.5 text-amber-700" />
                  </template>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="text-sm text-[var(--muted)]">{{ t('hint') }}</p>
    </template>

    <UModal
      v-model:open="isCellOpen"
      :title="selectedCell?.machine.name"
      :description="selectedCell ? formatWorkDate(selectedCell.date) : ''"
    >
      <template #footer>
        <UButton
          :to="{ path: '/app/work/new', query: { date: selectedCell?.date, equipment: selectedCell?.machine.id } }"
          icon="i-lucide-plus"
        >
          {{ t('addEntry') }}
        </UButton>
        <UButton color="neutral" variant="outline" icon="i-lucide-copy" :loading="isRepeating" @click="repeatSelected">
          {{ t('work.repeatPrevious') }}
        </UButton>
      </template>
    </UModal>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Work",
    "machine": "Machine",
    "previousWeek": "Previous week",
    "nextWeek": "Next week",
    "thisWeek": "Back to this week",
    "emptyTitle": "No machines yet",
    "emptyText": "Add your machines first. Then this table shows hours and trips of each machine by day.",
    "addMachine": "Add machine",
    "addEntry": "Add entry",
    "hint": "Tap a cell to add work or open the day. Yellow cells have entries to clarify; they are not in the totals.",
    "cellLabel": "{machine}, {date}"
  },
  "th": {
    "title": "งาน",
    "machine": "เครื่องจักร",
    "previousWeek": "สัปดาห์ก่อน",
    "nextWeek": "สัปดาห์ถัดไป",
    "thisWeek": "กลับไปสัปดาห์นี้",
    "emptyTitle": "ยังไม่มีเครื่องจักร",
    "emptyText": "เพิ่มเครื่องจักรก่อน แล้วตารางนี้จะแสดงชั่วโมงและเที่ยวของแต่ละคันในแต่ละวัน",
    "addMachine": "เพิ่มเครื่องจักร",
    "addEntry": "เพิ่มรายการ",
    "hint": "แตะช่องเพื่อเพิ่มงานหรือเปิดดูวันนั้น ช่องสีเหลืองมีรายการที่ต้องตรวจสอบ และยังไม่นับรวม",
    "cellLabel": "{machine}, {date}"
  },
  "ru": {
    "title": "Работа",
    "machine": "Машина",
    "previousWeek": "Предыдущая неделя",
    "nextWeek": "Следующая неделя",
    "thisWeek": "К этой неделе",
    "emptyTitle": "Техники пока нет",
    "emptyText": "Сначала добавьте технику. После этого таблица покажет часы и рейсы каждой машины по дням.",
    "addMachine": "Добавить машину",
    "addEntry": "Добавить запись",
    "hint": "Нажмите на ячейку, чтобы добавить работу или открыть день. В желтых ячейках есть записи на уточнение; в итоги они не входят.",
    "cellLabel": "{machine}, {date}"
  }
}
</i18n>
