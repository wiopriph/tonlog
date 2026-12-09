<script setup lang="ts">
import type { Equipment } from '~/utils/equipment'

definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()

useHead({ title: () => t('title') })

const machines = ref<Equipment[]>([])
const hasLoaded = ref(false)
const search = ref('')
const isArchiveShown = ref(false)

const archivedCount = computed(() => machines.value.filter(machine => machine.archived_at).length)
const visibleMachines = computed(() => machines.value.filter((machine) => {
  return Boolean(machine.archived_at) === isArchiveShown.value && matchesEquipmentSearch(machine, search.value)
}))

function summary(machine: Equipment): string {
  return [t(`equipmentTypes.${machine.type}`), machine.model, ...machine.aliases].filter(Boolean).join(' · ')
}

onMounted(async () => {
  const { data, error } = await supabase.from('equipment').select('*').order('name')
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  machines.value = data
  hasLoaded.value = true
})
</script>

<template>
  <div class="space-y-4">
    <UButton to="/app/more" color="neutral" variant="link" icon="i-lucide-chevron-left" class="px-0">{{ t('common.back') }}</UButton>
    <div class="flex items-center justify-between gap-3">
      <h1 class="text-2xl font-semibold">{{ t('title') }}</h1>
      <UButton to="/app/equipment/new" icon="i-lucide-plus">{{ t('common.add') }}</UButton>
    </div>

    <template v-if="hasLoaded && machines.length === 0">
      <section class="rounded-lg border border-[var(--line)] bg-white p-4">
        <h2 class="font-semibold">{{ t('emptyTitle') }}</h2>
        <p class="mt-1 text-sm leading-relaxed text-[var(--muted)]">{{ t('emptyText') }}</p>
      </section>
    </template>

    <template v-else-if="hasLoaded">
      <UInput v-model="search" icon="i-lucide-search" :placeholder="t('searchPlaceholder')" size="lg" class="w-full" />

      <ul v-if="visibleMachines.length > 0" class="divide-y divide-[var(--line)] rounded-lg border border-[var(--line)] bg-white">
        <li v-for="machine in visibleMachines" :key="machine.id">
          <NuxtLink :to="`/app/equipment/${machine.id}`" class="flex items-center gap-3 px-4 py-3 text-[var(--ink)]">
            <div class="min-w-0 flex-1">
              <p class="truncate font-medium">{{ machine.name }}</p>
              <p class="truncate text-sm text-[var(--muted)]">{{ summary(machine) }}</p>
            </div>
            <UBadge v-if="machine.is_external" color="neutral" variant="outline">{{ t('external') }}</UBadge>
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
    "title": "Machines",
    "emptyTitle": "No machines yet",
    "emptyText": "Add each machine with the nickname your team uses in the chat. Then you can enter its work.",
    "searchPlaceholder": "Name or other name",
    "nothingFound": "Nothing found.",
    "external": "Hired",
    "showArchived": "Show archived ({count})",
    "showActive": "Show active"
  },
  "th": {
    "title": "เครื่องจักร",
    "emptyTitle": "ยังไม่มีเครื่องจักร",
    "emptyText": "เพิ่มเครื่องจักรแต่ละคันด้วยชื่อเล่นที่ทีมใช้ในแชต แล้วจึงบันทึกงานได้",
    "searchPlaceholder": "ชื่อหรือชื่อเรียกอื่น",
    "nothingFound": "ไม่พบรายการ",
    "external": "เช่ามา",
    "showArchived": "แสดงที่เก็บถาวร ({count})",
    "showActive": "แสดงที่ใช้งานอยู่"
  },
  "ru": {
    "title": "Техника",
    "emptyTitle": "Техники пока нет",
    "emptyText": "Добавьте каждую машину под названием, которым ее зовет команда в чате. После этого можно вносить ее работу.",
    "searchPlaceholder": "Название или другое название",
    "nothingFound": "Ничего не найдено.",
    "external": "Арендованная",
    "showArchived": "Показать архив ({count})",
    "showActive": "Показать активные"
  }
}
</i18n>
