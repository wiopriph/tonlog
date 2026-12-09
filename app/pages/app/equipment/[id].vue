<script setup lang="ts">
import type { Equipment, WorkEntry } from '~/utils/equipment'

definePageMeta({ layout: 'app' })

const RECENT_LIMIT = 10

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const route = useRoute()
const { formatDate } = useLocaleDate()

const machine = ref<Equipment | null>(null)
const recentEntries = ref<WorkEntry[]>([])
const hasLoaded = ref(false)
const isArchiving = ref(false)

useHead({ title: () => machine.value?.name ?? t('title') })

async function setArchived(shouldArchive: boolean) {
  if (!machine.value) {
    return
  }
  isArchiving.value = true
  const { data, error } = await supabase
    .from('equipment')
    .update({ archived_at: shouldArchive ? new Date().toISOString() : null })
    .eq('id', machine.value.id)
    .select()
    .single()
  isArchiving.value = false
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  machine.value = data
  toast.add({ title: shouldArchive ? t('archivedToast') : t('restoredToast'), color: 'success' })
}

onMounted(async () => {
  const machineId = String(route.params.id)
  const [machineResult, entriesResult] = await Promise.all([
    supabase.from('equipment').select('*').eq('id', machineId).maybeSingle(),
    supabase
      .from('work_entries')
      .select('*')
      .eq('equipment_id', machineId)
      .order('work_date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(RECENT_LIMIT),
  ])
  if (machineResult.error || entriesResult.error) {
    toast.add({ title: t('errors.unknown'), color: 'error' })
    return
  }
  machine.value = machineResult.data
  recentEntries.value = entriesResult.data
  hasLoaded.value = true
})
</script>

<template>
  <div class="space-y-4">
    <UButton to="/app/equipment" color="neutral" variant="link" icon="i-lucide-chevron-left" class="px-0">{{ t('common.back') }}</UButton>

    <p v-if="hasLoaded && !machine" class="text-[var(--muted)]">{{ t('errors.equipment_not_found') }}</p>

    <template v-else-if="machine">
      <h1 class="text-2xl font-semibold">{{ machine.name }}</h1>

      <UAlert
        v-if="machine.archived_at"
        color="neutral"
        variant="subtle"
        icon="i-lucide-archive"
        :title="t('archivedTitle', { date: formatDate(machine.archived_at) })"
        :description="t('archivedText')"
      />

      <section class="rounded-lg border border-[var(--line)] bg-white p-4">
        <EquipmentForm :equipment="machine" @saved="saved => machine = saved" />
      </section>

      <EquipmentCosts :machine="machine" />

      <section class="space-y-3">
        <div class="flex items-center justify-between gap-3">
          <h2 class="font-semibold">{{ t('recentWork') }}</h2>
          <UButton
            v-if="!machine.archived_at"
            :to="{ path: '/app/work/new', query: { equipment: machine.id } }"
            size="sm"
            color="neutral"
            variant="outline"
            icon="i-lucide-plus"
          >
            {{ t('addWork') }}
          </UButton>
        </div>
        <WorkEntryList v-if="recentEntries.length > 0" :entries="recentEntries" is-date-shown />
        <p v-else class="text-sm text-[var(--muted)]">{{ t('noWork') }}</p>
      </section>

      <UButton
        v-if="machine.archived_at"
        color="neutral"
        variant="outline"
        icon="i-lucide-archive-restore"
        :loading="isArchiving"
        @click="setArchived(false)"
      >
        {{ t('restore') }}
      </UButton>
      <div v-else class="space-y-1">
        <UButton color="neutral" variant="outline" icon="i-lucide-archive" :loading="isArchiving" @click="setArchived(true)">
          {{ t('archive') }}
        </UButton>
        <p class="text-sm text-[var(--muted)]">{{ t('archiveHelp') }}</p>
      </div>
    </template>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Machine",
    "recentWork": "Recent work",
    "addWork": "Add work",
    "noWork": "No work entered yet.",
    "archive": "Archive",
    "archiveHelp": "An archived machine is not offered for new entries. Its history stays.",
    "restore": "Restore",
    "archivedTitle": "Archived on {date}",
    "archivedText": "Not offered for new entries. The history and reports still show it.",
    "archivedToast": "Machine archived",
    "restoredToast": "Machine restored"
  },
  "th": {
    "title": "เครื่องจักร",
    "recentWork": "งานล่าสุด",
    "addWork": "เพิ่มงาน",
    "noWork": "ยังไม่มีการบันทึกงาน",
    "archive": "เก็บถาวร",
    "archiveHelp": "เครื่องจักรที่เก็บถาวรจะไม่แสดงให้เลือกในรายการใหม่ ประวัติยังคงอยู่",
    "restore": "กู้คืน",
    "archivedTitle": "เก็บถาวรเมื่อ {date}",
    "archivedText": "ไม่แสดงให้เลือกในรายการใหม่ ประวัติและรายงานยังแสดงอยู่",
    "archivedToast": "เก็บเครื่องจักรถาวรแล้ว",
    "restoredToast": "กู้คืนเครื่องจักรแล้ว"
  },
  "ru": {
    "title": "Машина",
    "recentWork": "Недавняя работа",
    "addWork": "Добавить работу",
    "noWork": "Работа пока не внесена.",
    "archive": "В архив",
    "archiveHelp": "Машина в архиве не предлагается в новых записях. Ее история остается.",
    "restore": "Восстановить",
    "archivedTitle": "В архиве с {date}",
    "archivedText": "Не предлагается в новых записях. История и отчеты по-прежнему ее показывают.",
    "archivedToast": "Машина в архиве",
    "restoredToast": "Машина восстановлена"
  }
}
</i18n>
