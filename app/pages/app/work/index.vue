<script setup lang="ts">
import type { Equipment, WorkEntry } from '~/utils/equipment'

definePageMeta({ layout: 'app' })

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
const { formatTrips, formatDuration } = useWorkFormat()
const { isRepeating, repeatPreviousDay } = useRepeatPreviousDay()

useHead({ title: () => t('title') })

const machines = ref<Equipment[]>([])
const entries = ref<WorkEntry[]>([])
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
// The address decides the view: ?week=... is the week table, ?date=... (or nothing) is one day.
const isWeekView = computed(() => isIsoDate(route.query.week))
const selectedDate = computed(() => {
  const asked = isIsoDate(route.query.date) ? route.query.date : today.value
  return asked > today.value ? today.value : asked
})
const monday = computed(() => weekStart(isIsoDate(route.query.week) ? route.query.week : selectedDate.value))
const days = computed(() => weekDates(monday.value))
const isCurrentWeek = computed(() => monday.value === weekStart(today.value))
const weekLabel = computed(() => {
  const sunday = addDays(monday.value, 6)
  const year = sunday.slice(0, 4) === today.value.slice(0, 4) ? undefined : 'numeric'
  return `${formatWorkDate(monday.value, { day: 'numeric', month: 'short' })} - ${formatWorkDate(sunday, { day: 'numeric', month: 'short', year })}`
})
const dayTitle = computed(() => formatWorkDate(selectedDate.value, { weekday: 'long', day: 'numeric', month: 'long' }))

function dayLink(date: string) {
  return { query: date === today.value ? {} : { date } }
}

function weekLink(weekMonday: string) {
  return { query: { week: weekMonday } }
}

function shiftedLink(weeks: number) {
  if (isWeekView.value) {
    return weekLink(addDays(monday.value, weeks * 7))
  }
  const shifted = addDays(selectedDate.value, weeks * 7)
  return dayLink(shifted > today.value ? today.value : shifted)
}

// The other view shows the same week; a past week opens on its Monday.
const viewItems = computed(() => {
  const dayOfWeek = isCurrentWeek.value ? today.value : monday.value
  return [
    { label: t('day'), value: 'day' as const, to: dayLink(isWeekView.value ? dayOfWeek : selectedDate.value) },
    { label: t('week'), value: 'week' as const, to: weekLink(monday.value) },
  ]
})
const thisWeekLink = computed(() => isWeekView.value ? weekLink(weekStart(today.value)) : dayLink(today.value))
const addLink = computed(() => ({ path: '/app/work/new', query: { date: isWeekView.value ? undefined : selectedDate.value } }))

function emptyCell(): Cell {
  return { minutes: 0, trips: 0, entryCount: 0, hasReview: false }
}

function addToCell(cell: Cell, entry: WorkEntry) {
  cell.entryCount += 1
  // Entries marked to clarify are shown but stay out of the totals.
  if (entry.needs_review) {
    cell.hasReview = true
    return
  }
  cell.minutes += entry.net_minutes ?? 0
  cell.trips += entry.trip_count ?? 0
}

function sumCells(list: WorkEntry[]): Cell {
  const cell = emptyCell()
  for (const entry of list) {
    addToCell(cell, entry)
  }
  return cell
}

function groupCells(keyOf: (entry: WorkEntry) => string): Map<string, Cell> {
  const byKey = new Map<string, Cell>()
  for (const entry of entries.value) {
    const key = keyOf(entry)
    const cell = byKey.get(key) ?? emptyCell()
    addToCell(cell, entry)
    byKey.set(key, cell)
  }
  return byKey
}

const cells = computed(() => groupCells(entry => `${entry.equipment_id}|${entry.work_date}`))
const dayCells = computed(() => groupCells(entry => entry.work_date))

// Active machines, plus archived ones that still have work in this week.
const rows = computed(() => {
  const workedIds = new Set(entries.value.map(entry => entry.equipment_id))
  return machines.value
    .filter(machine => !machine.archived_at || workedIds.has(machine.id))
    .map(machine => ({
      machine,
      total: sumCells(entries.value.filter(entry => entry.equipment_id === machine.id)),
      days: days.value.map(day => ({ day, cell: cells.value.get(`${machine.id}|${day}`) })),
    }))
})

// Grouped by machine name so one machine's entries stay together.
const dayEntries = computed(() => {
  const names = new Map(machines.value.map(machine => [machine.id, machine.name]))
  return entries.value
    .filter(entry => entry.work_date === selectedDate.value)
    .sort((left, right) => {
      const byName = (names.get(left.equipment_id) ?? '').localeCompare(names.get(right.equipment_id) ?? '')
      return byName || left.created_at.localeCompare(right.created_at)
    })
})
const dayTotal = computed(() => sumCells(dayEntries.value))
const idleMachines = computed(() => {
  const workedIds = new Set(dayEntries.value.map(entry => entry.equipment_id))
  return machines.value.filter(machine => !machine.archived_at && !workedIds.has(machine.id))
})

function amountsText(cell: Cell, isCompact: boolean): string {
  const amounts = []
  if (cell.minutes > 0) {
    amounts.push(isCompact ? formatClock(cell.minutes) : formatDuration(cell.minutes))
  }
  if (cell.trips > 0) {
    amounts.push(formatTrips(cell.trips))
  }
  return amounts.join(' · ')
}

function dotClass(day: string): string {
  const cell = dayCells.value.get(day)
  if (!cell) {
    return 'bg-transparent'
  }
  if (cell.hasReview) {
    return 'bg-[var(--review)]'
  }
  return day === selectedDate.value ? 'bg-white' : 'bg-[var(--ink)]'
}

function cellClass(cell?: Cell): string {
  if (!cell) {
    return 'border border-[var(--line)]'
  }
  return cell.hasReview
    ? 'border border-[var(--review-line)] bg-[var(--review-bg)] text-[var(--review-ink)]'
    : 'bg-[var(--fill)]'
}

function openCell(machine: Equipment, date: string, cell?: Cell) {
  if (cell) {
    navigateTo(dayLink(date))
    return
  }
  selectedCell.value = { machine, date }
}

async function loadEntries() {
  const { data, error } = await supabase
    .from('work_entries')
    .select('*')
    .gte('work_date', monday.value)
    .lte('work_date', addDays(monday.value, 6))
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  entries.value = data
}

async function repeatDay() {
  const copied = await repeatPreviousDay(selectedDate.value)
  if (copied > 0) {
    await loadEntries()
  }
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
})
</script>

<template>
  <div>
    <AppTopBar :title="t('title')" :add-to="addLink" :add-label="t('addEntry')">
      <AppSegmented :model-value="isWeekView ? 'week' : 'day'" :items="viewItems" />
    </AppTopBar>

    <section v-if="hasLoaded && rows.length === 0" class="rounded-[10px] border border-[var(--line)] bg-white p-3">
      <h2 class="font-semibold">{{ t('emptyTitle') }}</h2>
      <p class="mt-1 text-sm leading-relaxed text-[var(--muted)]">{{ t('emptyText') }}</p>
      <UButton to="/app/equipment/new" class="mt-3" icon="i-lucide-plus">{{ t('addMachine') }}</UButton>
    </section>

    <template v-else>
      <div class="flex h-10 items-center gap-1">
        <p class="min-w-0 flex-1 truncate px-1 text-[15px] font-medium">{{ weekLabel }}</p>
        <NuxtLink v-if="!isCurrentWeek" :to="thisWeekLink" replace class="shrink-0 px-2 text-sm text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4">
          {{ t('period.thisWeek') }}
        </NuxtLink>
        <NuxtLink :to="shiftedLink(-1)" replace class="flex size-9 shrink-0 items-center justify-center text-[var(--ink)]" :aria-label="t('previousWeek')">
          <UIcon name="i-lucide-chevron-left" class="size-5" />
        </NuxtLink>
        <NuxtLink v-if="!isCurrentWeek" :to="shiftedLink(1)" replace class="flex size-9 shrink-0 items-center justify-center text-[var(--ink)]" :aria-label="t('nextWeek')">
          <UIcon name="i-lucide-chevron-right" class="size-5" />
        </NuxtLink>
        <span v-else class="flex size-9 shrink-0 items-center justify-center text-[var(--faint)]">
          <UIcon name="i-lucide-chevron-right" class="size-5" />
        </span>
      </div>

      <template v-if="!isWeekView">
        <div class="grid grid-cols-7 gap-1">
          <template v-for="day in days" :key="day">
            <NuxtLink
              v-if="day <= today"
              :to="dayLink(day)"
              replace
              class="flex h-[52px] flex-col items-center justify-center rounded-lg border"
              :class="day === selectedDate ? 'border-[var(--ink)] bg-[var(--ink)] text-white' : 'border-[var(--line)] bg-white text-[var(--ink)]'"
              :aria-current="day === selectedDate ? 'date' : undefined"
              :aria-label="formatWorkDate(day)"
            >
              <span class="text-[11px] leading-none" :class="day === selectedDate ? '' : 'text-[var(--muted)]'">{{ formatWorkDate(day, { weekday: 'short' }) }}</span>
              <span class="mt-1 text-[15px] leading-none font-medium tabular-nums">{{ formatWorkDate(day, { day: 'numeric' }) }}</span>
              <span class="mt-1 size-1.5 rounded-full" :class="dotClass(day)" />
            </NuxtLink>
            <span v-else class="flex h-[52px] flex-col items-center justify-center text-[var(--faint)]">
              <span class="text-[11px] leading-none">{{ formatWorkDate(day, { weekday: 'short' }) }}</span>
              <span class="mt-1 text-[15px] leading-none tabular-nums">{{ formatWorkDate(day, { day: 'numeric' }) }}</span>
              <span class="mt-1 size-1.5" />
            </span>
          </template>
        </div>

        <div class="flex min-h-11 items-center gap-2 px-1 pt-1">
          <h2 class="min-w-0 flex-1 truncate font-semibold first-letter:uppercase">{{ dayTitle }}</h2>
          <span class="shrink-0 font-medium tabular-nums">{{ amountsText(dayTotal, false) }}</span>
        </div>

        <template v-if="hasLoaded">
          <WorkEntryList v-if="dayEntries.length > 0" :entries="dayEntries" :machines="machines" />
          <template v-else>
            <p class="px-1 pb-2 text-sm text-[var(--muted)]">{{ t('dayEmpty') }}</p>
            <button
              type="button"
              class="flex h-12 w-full items-center justify-center gap-2 rounded-[10px] border border-[var(--line)] bg-white font-semibold disabled:opacity-60"
              :disabled="isRepeating"
              @click="repeatDay"
            >
              <UIcon :name="isRepeating ? 'i-lucide-loader-circle' : 'i-lucide-copy'" class="size-5" :class="isRepeating ? 'animate-spin' : ''" />
              {{ t('work.repeatPrevious') }}
            </button>
          </template>
          <p v-if="dayTotal.hasReview" class="px-1 pt-2 text-[13px] text-[var(--muted)]">{{ t('reviewNote') }}</p>

          <template v-if="idleMachines.length > 0">
            <p class="px-1 pt-3 pb-1 text-xs text-[var(--muted)]">{{ t('idle') }}</p>
            <ul class="divide-y divide-[var(--line)] rounded-[10px] border border-[var(--line)] bg-white">
              <li v-for="machine in idleMachines" :key="machine.id">
                <NuxtLink
                  :to="{ path: '/app/work/new', query: { date: selectedDate, equipment: machine.id } }"
                  class="flex min-h-12 items-center gap-3 py-1.5 pr-1.5 pl-3 text-[var(--ink)]"
                  :aria-label="t('addFor', { machine: machine.name })"
                >
                  <span class="min-w-0 flex-1 truncate">{{ machine.name }}</span>
                  <span class="flex size-9 shrink-0 items-center justify-center rounded-lg border border-[var(--line)]">
                    <UIcon name="i-lucide-plus" class="size-5" />
                  </span>
                </NuxtLink>
              </li>
            </ul>
          </template>
        </template>
      </template>

      <template v-else-if="hasLoaded">
        <div class="rounded-[10px] border border-[var(--line)] bg-white">
          <div class="sticky top-0 z-[1] grid grid-cols-7 gap-1 rounded-t-[10px] border-b border-[var(--line)] bg-white px-2 py-1.5">
            <template v-for="day in days" :key="day">
              <NuxtLink
                v-if="day <= today"
                :to="dayLink(day)"
                class="flex flex-col items-center"
                :class="day === today ? 'font-semibold text-[var(--ink)]' : 'text-[var(--muted)]'"
                :aria-label="formatWorkDate(day)"
              >
                <span class="text-[11px] leading-none">{{ formatWorkDate(day, { weekday: 'short' }) }}</span>
                <span class="mt-1 text-sm leading-none tabular-nums">{{ formatWorkDate(day, { day: 'numeric' }) }}</span>
              </NuxtLink>
              <span v-else class="flex flex-col items-center text-[var(--faint)]">
                <span class="text-[11px] leading-none">{{ formatWorkDate(day, { weekday: 'short' }) }}</span>
                <span class="mt-1 text-sm leading-none tabular-nums">{{ formatWorkDate(day, { day: 'numeric' }) }}</span>
              </span>
            </template>
          </div>

          <div v-for="row in rows" :key="row.machine.id" class="border-b border-[var(--line)] px-2 py-2 last:border-b-0">
            <div class="flex items-baseline gap-2 px-1">
              <NuxtLink :to="`/app/equipment/${row.machine.id}`" class="min-w-0 flex-1 truncate font-medium text-[var(--ink)]">{{ row.machine.name }}</NuxtLink>
              <span class="shrink-0 text-[13px] text-[var(--muted)] tabular-nums">{{ amountsText(row.total, true) || '-' }}</span>
            </div>
            <div class="mt-1.5 grid grid-cols-7 gap-1">
              <button
                v-for="item in row.days"
                :key="item.day"
                type="button"
                class="flex h-11 flex-col items-center justify-center rounded-lg text-xs leading-tight tabular-nums disabled:opacity-40"
                :class="cellClass(item.cell)"
                :disabled="item.day > today"
                :aria-label="t('cellLabel', { machine: row.machine.name, date: formatWorkDate(item.day) })"
                @click="openCell(row.machine, item.day, item.cell)"
              >
                <template v-if="item.cell">
                  <span v-if="item.cell.minutes > 0" class="font-medium">{{ formatClock(item.cell.minutes) }}</span>
                  <span v-if="item.cell.trips > 0" class="flex items-center gap-0.5 font-medium">
                    <UIcon name="i-lucide-truck" class="size-3" />
                    {{ item.cell.trips }}
                  </span>
                  <UIcon v-if="item.cell.hasReview && item.cell.minutes === 0 && item.cell.trips === 0" name="i-lucide-pencil" class="size-3.5" />
                </template>
              </button>
            </div>
          </div>
        </div>
        <p class="px-1 pt-2 text-[13px] text-[var(--muted)]">{{ t('hint') }}</p>
      </template>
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
    "day": "Day",
    "week": "Week",
    "previousWeek": "Previous week",
    "nextWeek": "Next week",
    "emptyTitle": "No machines yet",
    "emptyText": "Add your machines first. Then this screen shows hours and trips of each machine by day.",
    "addMachine": "Add machine",
    "addEntry": "Add entry",
    "dayEmpty": "No work entered for this day.",
    "idle": "No work yet",
    "addFor": "Add work: {machine}",
    "reviewNote": "Entries to clarify are not in the totals.",
    "hint": "Tap a cell to add work or open the day. Yellow cells have entries to clarify; they are not in the totals.",
    "cellLabel": "{machine}, {date}"
  },
  "th": {
    "title": "งาน",
    "day": "วัน",
    "week": "สัปดาห์",
    "previousWeek": "สัปดาห์ก่อน",
    "nextWeek": "สัปดาห์ถัดไป",
    "emptyTitle": "ยังไม่มีเครื่องจักร",
    "emptyText": "เพิ่มเครื่องจักรก่อน แล้วหน้านี้จะแสดงชั่วโมงและเที่ยวของแต่ละคันในแต่ละวัน",
    "addMachine": "เพิ่มเครื่องจักร",
    "addEntry": "เพิ่มรายการ",
    "dayEmpty": "ยังไม่มีการบันทึกงานของวันนี้",
    "idle": "ยังไม่มีงาน",
    "addFor": "เพิ่มงาน: {machine}",
    "reviewNote": "รายการที่ต้องตรวจสอบยังไม่นับรวม",
    "hint": "แตะช่องเพื่อเพิ่มงานหรือเปิดดูวันนั้น ช่องสีเหลืองมีรายการที่ต้องตรวจสอบ และยังไม่นับรวม",
    "cellLabel": "{machine}, {date}"
  },
  "ru": {
    "title": "Работа",
    "day": "День",
    "week": "Неделя",
    "previousWeek": "Предыдущая неделя",
    "nextWeek": "Следующая неделя",
    "emptyTitle": "Техники пока нет",
    "emptyText": "Сначала добавьте технику. После этого экран покажет часы и рейсы каждой машины по дням.",
    "addMachine": "Добавить машину",
    "addEntry": "Добавить запись",
    "dayEmpty": "За этот день работа не внесена.",
    "idle": "Без работы",
    "addFor": "Добавить работу: {machine}",
    "reviewNote": "Записи на уточнении в итог не входят.",
    "hint": "Нажмите на ячейку, чтобы добавить работу или открыть день. В желтых ячейках есть записи на уточнение; в итоги они не входят.",
    "cellLabel": "{machine}, {date}"
  }
}
</i18n>
