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
  return [t(`equipmentTypes.${machine.type}`), machine.is_external ? t('external') : null, machine.model, machine.aliases.join(', ')].filter(Boolean).join(' · ')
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
  <div>
    <AppTopBar :title="t('title')" back-to="/app/more" add-to="/app/equipment/new"></AppTopBar>

    <section v-if="hasLoaded && machines.length === 0" class="rounded-[10px] border border-[var(--line)] bg-white p-3">
      <h2 class="font-semibold">{{ t('emptyTitle') }}</h2>
      <p class="mt-1 text-sm leading-relaxed text-[var(--muted)]">{{ t('emptyText') }}</p>
    </section>

    <div v-else-if="hasLoaded" class="space-y-2">
      <AppSearchField v-model="search" :placeholder="t('searchPlaceholder')" />
      <ul v-if="visibleMachines.length > 0" class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
        <li v-for="machine in visibleMachines" :key="machine.id">
          <NuxtLink :to="`/app/equipment/${machine.id}`" class="flex min-h-[52px] items-center gap-3 px-3 py-2 text-[var(--ink)]">
            <div class="min-w-0 flex-1">
              <p class="truncate font-medium">{{ machine.name }}</p>
              <p v-if="summary(machine)" class="truncate text-[13px] text-[var(--muted)]">{{ summary(machine) }}</p>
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
    "title": "Machines",
    "emptyTitle": "No machines yet",
    "emptyText": "Add each machine with the nickname your team uses. Then you can enter its work.",
    "searchPlaceholder": "Name or other name",
    "nothingFound": "Nothing found.",
    "external": "hired",
    "showArchived": "Show archived ({count})",
    "showActive": "Show active"
  },
  "th": {
    "title": "เครื่องจักร",
    "emptyTitle": "ยังไม่มีเครื่องจักร",
    "emptyText": "เพิ่มเครื่องจักรแต่ละคันด้วยชื่อเล่นที่ทีมใช้ แล้วจึงบันทึกงานได้",
    "searchPlaceholder": "ชื่อหรือชื่อเรียกอื่น",
    "nothingFound": "ไม่พบรายการ",
    "external": "เช่ามา",
    "showArchived": "แสดงที่เก็บถาวร ({count})",
    "showActive": "แสดงที่ใช้งานอยู่"
  },
  "ru": {
    "title": "Техника",
    "emptyTitle": "Техники пока нет",
    "emptyText": "Добавьте каждую машину под названием, которым ее зовет команда. После этого можно вносить ее работу.",
    "searchPlaceholder": "Название или другое название",
    "nothingFound": "Ничего не найдено.",
    "external": "арендованная",
    "showArchived": "Показать архив ({count})",
    "showActive": "Показать активные"
  }
}
</i18n>
