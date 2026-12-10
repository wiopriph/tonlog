<script setup lang="ts">
import type { WorkEntry } from '~/utils/equipment'

definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const route = useRoute()

useHead({ title: () => t('title') })

const entry = ref<WorkEntry | null>(null)
const hasLoaded = ref(false)

function dayLink(workDate: string) {
  return { path: '/app/work', query: { date: workDate } }
}

const backTo = computed(() => entry.value ? dayLink(entry.value.work_date) : '/app/work')

function onDeleted(deleted: WorkEntry) {
  toast.add({ title: t('deletedToast'), color: 'success' })
  navigateTo(dayLink(deleted.work_date))
}

onMounted(async () => {
  const { data, error } = await supabase.from('work_entries').select('*').eq('id', String(route.params.id)).maybeSingle()
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  entry.value = data
  hasLoaded.value = true
})
</script>

<template>
  <div>
    <AppTopBar :title="t('title')" :back-to="backTo" />
    <p v-if="hasLoaded && !entry" class="px-1 text-[var(--muted)]">{{ t('notFound') }}</p>
    <WorkEntryForm v-else-if="entry" :entry="entry" @saved="saved => navigateTo(dayLink(saved.work_date))" @deleted="onDeleted" />
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Work entry",
    "notFound": "Entry not found.",
    "deletedToast": "Entry deleted"
  },
  "th": {
    "title": "รายการงาน",
    "notFound": "ไม่พบรายการ",
    "deletedToast": "ลบรายการแล้ว"
  },
  "ru": {
    "title": "Запись о работе",
    "notFound": "Запись не найдена.",
    "deletedToast": "Запись удалена"
  }
}
</i18n>
