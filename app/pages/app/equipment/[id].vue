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

// The card is for reading; the fields are changed on the same address with ?edit=1.
const isEditing = computed(() => route.query.edit === '1')
const cardLink = computed(() => ({ path: route.path }))
const editLink = { query: { edit: '1' } }

const fields = computed(() => {
  const current = machine.value
  if (!current) {
    return []
  }
  return [
    { label: t('type'), value: [t(`equipmentTypes.${current.type}`), current.is_external ? t('external') : null].filter(Boolean).join(' · ') },
    { label: t('aliases'), value: current.aliases.join(', ') },
    { label: t('brand'), value: current.brand },
    { label: t('model'), value: current.model },
    { label: t('plateNumber'), value: current.plate_number },
    { label: t('notes'), value: current.notes, isQuiet: true },
  ]
})

function onSaved(saved: Equipment) {
  machine.value = saved
  navigateTo(cardLink.value, { replace: true })
}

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
  await navigateTo(cardLink.value, { replace: true })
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
  <div>
    <p v-if="hasLoaded && !machine" class="px-1 pt-3 text-[var(--muted)]">{{ t('errors.equipment_not_found') }}</p>

    <template v-else-if="machine && isEditing">
      <AppTopBar :title="t('editTitle')" :back-to="cardLink" />
      <EquipmentForm :equipment="machine" @saved="onSaved">
        <AppArchiveRow :is-archived="Boolean(machine.archived_at)" :is-loading="isArchiving" :help="t('archiveHelp')" @toggle="setArchived" />
      </EquipmentForm>
    </template>

    <template v-else-if="machine">
      <AppTopBar :title="machine.name" back-to="/app/equipment">
        <NuxtLink :to="editLink" class="flex h-9 shrink-0 items-center px-2 text-sm text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4">{{ t('common.edit') }}</NuxtLink>
      </AppTopBar>

      <div class="space-y-2">
        <AppArchivedNote v-if="machine.archived_at" :title="t('archivedTitle', { date: formatDate(machine.archived_at) })" :text="t('archivedText')" />

        <AppCardFields :rows="fields" :edit-to="editLink" />

        <EquipmentCosts :machine="machine" />

        <AppSectionHead :title="t('recentWork')" :add-to="machine.archived_at ? undefined : { path: '/app/work/new', query: { equipment: machine.id } }" />
        <WorkEntryList v-if="recentEntries.length > 0" :entries="recentEntries" is-date-shown />
        <p v-else class="px-1 text-sm text-[var(--muted)]">{{ t('noWork') }}</p>
      </div>
    </template>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Machine",
    "recentWork": "Recent work",
    "noWork": "No work entered yet.",
    "archiveHelp": "An archived machine is not offered for new entries. Its history stays.",
    "archivedTitle": "Archived on {date}",
    "archivedText": "Not offered for new entries. The history and reports still show it.",
    "archivedToast": "Machine archived",
    "restoredToast": "Machine restored",
    "editTitle": "Edit machine",
    "type": "Type",
    "aliases": "Other names",
    "brand": "Brand",
    "model": "Model",
    "plateNumber": "Plate number",
    "notes": "Notes",
    "external": "hired"
  },
  "th": {
    "title": "เครื่องจักร",
    "recentWork": "งานล่าสุด",
    "noWork": "ยังไม่มีการบันทึกงาน",
    "archiveHelp": "เครื่องจักรที่เก็บถาวรจะไม่แสดงให้เลือกในรายการใหม่ ประวัติยังคงอยู่",
    "archivedTitle": "เก็บถาวรเมื่อ {date}",
    "archivedText": "ไม่แสดงให้เลือกในรายการใหม่ ประวัติและรายงานยังแสดงอยู่",
    "archivedToast": "เก็บเครื่องจักรถาวรแล้ว",
    "restoredToast": "กู้คืนเครื่องจักรแล้ว",
    "editTitle": "แก้ไขเครื่องจักร",
    "type": "ประเภท",
    "aliases": "ชื่อเรียกอื่น",
    "brand": "ยี่ห้อ",
    "model": "รุ่น",
    "plateNumber": "ทะเบียน",
    "notes": "หมายเหตุ",
    "external": "เช่ามา"
  },
  "ru": {
    "title": "Машина",
    "recentWork": "Недавняя работа",
    "noWork": "Работа пока не внесена.",
    "archiveHelp": "Машина в архиве не предлагается в новых записях. Ее история остается.",
    "archivedTitle": "В архиве с {date}",
    "archivedText": "Не предлагается в новых записях. История и отчеты по-прежнему ее показывают.",
    "archivedToast": "Машина в архиве",
    "restoredToast": "Машина восстановлена",
    "editTitle": "Изменить машину",
    "type": "Тип",
    "aliases": "Другие названия",
    "brand": "Марка",
    "model": "Модель",
    "plateNumber": "Госномер",
    "notes": "Заметки",
    "external": "арендованная"
  }
}
</i18n>
