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

const backTo = computed(() => entry.value ? `/app/work/day/${entry.value.work_date}` : '/app/work')

function onDeleted(deleted: WorkEntry) {
  toast.add({ title: t('deletedToast'), color: 'success' })
  navigateTo(`/app/work/day/${deleted.work_date}`)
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
  <div class="space-y-4">
    <UButton :to="backTo" color="neutral" variant="link" icon="i-lucide-chevron-left" class="px-0">{{ t('common.back') }}</UButton>
    <h1 class="text-2xl font-semibold">{{ t('title') }}</h1>
    <p v-if="hasLoaded && !entry" class="text-[var(--muted)]">{{ t('notFound') }}</p>
    <section v-else-if="entry" class="rounded-lg border border-[var(--line)] bg-white p-4">
      <WorkEntryForm :entry="entry" @saved="saved => navigateTo(`/app/work/day/${saved.work_date}`)" @deleted="onDeleted" />
    </section>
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
