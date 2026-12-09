<script setup lang="ts">
import type { Equipment, WorkEntry } from '~/utils/equipment'

definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const route = useRoute()
const { company } = useAccount()
const { formatWorkDate } = useLocaleDate()
const { isRepeating, repeatPreviousDay } = useRepeatPreviousDay()

const machines = ref<Equipment[]>([])
const entries = ref<WorkEntry[]>([])
const hasLoaded = ref(false)

const today = computed(() => todayInTimeZone(company.value?.time_zone ?? 'UTC'))
const date = computed(() => String(route.params.date))
const isValidDate = computed(() => isIsoDate(date.value) && date.value <= today.value)
const title = computed(() => isValidDate.value ? formatWorkDate(date.value) : t('title'))

useHead({ title })

// Grouped by machine name so one machine's entries stay together.
const sortedEntries = computed(() => {
  const names = new Map(machines.value.map(machine => [machine.id, machine.name]))
  return [...entries.value].sort((left, right) => {
    const byName = (names.get(left.equipment_id) ?? '').localeCompare(names.get(right.equipment_id) ?? '')
    return byName || left.created_at.localeCompare(right.created_at)
  })
})

async function loadEntries() {
  const { data, error } = await supabase.from('work_entries').select('*').eq('work_date', date.value)
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  entries.value = data
}

async function repeat() {
  const copied = await repeatPreviousDay(date.value)
  if (copied > 0) {
    await loadEntries()
  }
}

async function load() {
  hasLoaded.value = false
  if (!isValidDate.value) {
    await navigateTo('/app/work', { replace: true })
    return
  }
  const [machinesResult] = await Promise.all([
    supabase.from('equipment').select('*'),
    loadEntries(),
  ])
  if (machinesResult.error) {
    toast.add({ title: t(errorKey(machinesResult.error)), color: 'error' })
    return
  }
  machines.value = machinesResult.data
  hasLoaded.value = true
}

watch(date, load)
onMounted(load)
</script>

<template>
  <div v-if="isValidDate" class="space-y-4">
    <UButton
      :to="{ path: '/app/work', query: { week: weekStart(date) } }"
      color="neutral"
      variant="link"
      icon="i-lucide-chevron-left"
      class="px-0"
    >
      {{ t('week') }}
    </UButton>

    <div class="flex items-center gap-2">
      <UButton
        :to="`/app/work/day/${addDays(date, -1)}`"
        color="neutral"
        variant="outline"
        icon="i-lucide-chevron-left"
        :aria-label="t('previousDay')"
      />
      <h1 class="flex-1 text-center text-lg font-semibold">{{ title }}</h1>
      <UButton
        :to="`/app/work/day/${addDays(date, 1)}`"
        color="neutral"
        variant="outline"
        icon="i-lucide-chevron-right"
        :disabled="date >= today"
        :aria-label="t('nextDay')"
      />
    </div>

    <div class="flex flex-wrap gap-2">
      <UButton :to="{ path: '/app/work/new', query: { date } }" icon="i-lucide-plus">{{ t('addEntry') }}</UButton>
      <UButton color="neutral" variant="outline" icon="i-lucide-copy" :loading="isRepeating" @click="repeat">
        {{ t('work.repeatPrevious') }}
      </UButton>
    </div>

    <template v-if="hasLoaded">
      <WorkEntryList v-if="sortedEntries.length > 0" :entries="sortedEntries" :machines="machines" />
      <p v-else class="text-sm text-[var(--muted)]">{{ t('empty') }}</p>
    </template>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Day",
    "week": "Week",
    "previousDay": "Previous day",
    "nextDay": "Next day",
    "addEntry": "Add entry",
    "empty": "No work entered for this day."
  },
  "th": {
    "title": "วัน",
    "week": "สัปดาห์",
    "previousDay": "วันก่อนหน้า",
    "nextDay": "วันถัดไป",
    "addEntry": "เพิ่มรายการ",
    "empty": "ยังไม่มีการบันทึกงานของวันนี้"
  },
  "ru": {
    "title": "День",
    "week": "Неделя",
    "previousDay": "Предыдущий день",
    "nextDay": "Следующий день",
    "addEntry": "Добавить запись",
    "empty": "За этот день работа не внесена."
  }
}
</i18n>
