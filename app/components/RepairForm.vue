<script setup lang="ts">
import type { FormError } from '@nuxt/ui'
import type { Equipment } from '~/utils/equipment'
import type { Repair } from '~/utils/expenses'

const props = defineProps<{ repair?: Repair, initialEquipmentId?: string }>()
const emit = defineEmits<{ saved: [repair: Repair] }>()

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const { company } = useAccount()

const today = computed(() => todayInTimeZone(company.value?.time_zone ?? 'UTC'))

const state = reactive({
  equipmentId: props.repair?.equipment_id ?? props.initialEquipmentId,
  title: props.repair?.title ?? '',
  startedOn: props.repair?.started_on ?? today.value,
  completedOn: props.repair?.completed_on ?? '',
  description: props.repair?.description ?? '',
})
const machines = ref<Equipment[]>([])
const isSaving = ref(false)

const machineItems = computed(() => machines.value
  .filter(machine => !machine.archived_at || machine.id === props.repair?.equipment_id)
  .map(machine => ({ label: machine.name, value: machine.id, description: machine.aliases.join(', '), searchText: equipmentSearchText(machine) })))

function validate(): FormError[] {
  const errors: FormError[] = []
  if (!state.equipmentId) {
    errors.push({ name: 'equipmentId', message: t('validation.required') })
  }
  if (!state.title.trim()) {
    errors.push({ name: 'title', message: t('validation.required') })
  }
  if (!isIsoDate(state.startedOn)) {
    errors.push({ name: 'startedOn', message: t('validation.date') })
  }
  else if (state.startedOn > today.value) {
    errors.push({ name: 'startedOn', message: t('validation.dateInFuture') })
  }
  if (state.completedOn) {
    if (!isIsoDate(state.completedOn)) {
      errors.push({ name: 'completedOn', message: t('validation.date') })
    }
    else if (state.completedOn > today.value) {
      errors.push({ name: 'completedOn', message: t('validation.dateInFuture') })
    }
    else if (state.completedOn < state.startedOn) {
      errors.push({ name: 'completedOn', message: t('errors.invalid_repair_dates') })
    }
  }
  return errors
}

async function save() {
  if (!state.equipmentId) {
    return
  }
  isSaving.value = true
  const values = {
    equipment_id: state.equipmentId,
    title: state.title,
    started_on: state.startedOn,
    completed_on: state.completedOn || null,
    description: state.description,
  }
  const request = props.repair
    ? supabase.from('repairs').update(values).eq('id', props.repair.id)
    : supabase.from('repairs').insert(values)
  const { data, error } = await request.select().single()
  isSaving.value = false
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  toast.add({ title: t('common.saved'), color: 'success' })
  emit('saved', data)
}

onMounted(async () => {
  const { data, error } = await supabase.from('equipment').select('*').order('name')
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  machines.value = data
})
</script>

<template>
  <UForm :state="state" :validate="validate" class="space-y-4" @submit="save">
    <UFormField :label="t('machine')" name="equipmentId">
      <USelectMenu
        v-model="state.equipmentId"
        :items="machineItems"
        value-key="value"
        :filter-fields="['label', 'searchText']"
        :search-input="{ placeholder: t('common.search') }"
        :placeholder="t('chooseMachine')"
        size="lg"
        class="w-full"
      />
    </UFormField>
    <UFormField :label="t('title')" :help="t('titleHelp')" name="title">
      <UInput v-model="state.title" maxlength="120" size="lg" class="w-full" />
    </UFormField>
    <div class="grid grid-cols-2 gap-3">
      <UFormField :label="t('startedOn')" name="startedOn">
        <UInput v-model="state.startedOn" type="date" :max="today" size="lg" class="w-full" />
      </UFormField>
      <UFormField :label="t('completedOn')" :help="t('completedOnHelp')" name="completedOn">
        <UInput v-model="state.completedOn" type="date" :min="state.startedOn" :max="today" size="lg" class="w-full" />
      </UFormField>
    </div>
    <UFormField :label="t('description')" :help="t('descriptionHelp')" name="description">
      <UTextarea v-model="state.description" :rows="2" :maxlength="2000" autoresize size="lg" class="w-full" />
    </UFormField>
    <UButton type="submit" :loading="isSaving">{{ t('common.save') }}</UButton>
  </UForm>
</template>

<i18n lang="json">
{
  "en": {
    "machine": "Machine",
    "chooseMachine": "Choose a machine",
    "title": "What is repaired",
    "titleHelp": "For example: hydraulic hose replacement.",
    "startedOn": "Started",
    "completedOn": "Finished",
    "completedOnHelp": "Empty while the repair goes on.",
    "description": "Description",
    "descriptionHelp": "What broke and what was done."
  },
  "th": {
    "machine": "เครื่องจักร",
    "chooseMachine": "เลือกเครื่องจักร",
    "title": "ซ่อมอะไร",
    "titleHelp": "เช่น เปลี่ยนสายไฮดรอลิก",
    "startedOn": "เริ่ม",
    "completedOn": "เสร็จ",
    "completedOnHelp": "เว้นว่างไว้ขณะที่ยังซ่อมอยู่",
    "description": "รายละเอียด",
    "descriptionHelp": "อะไรเสียและซ่อมอะไรไป"
  },
  "ru": {
    "machine": "Машина",
    "chooseMachine": "Выберите машину",
    "title": "Что ремонтируется",
    "titleHelp": "Например: замена гидравлического шланга.",
    "startedOn": "Начат",
    "completedOn": "Закончен",
    "completedOnHelp": "Пусто, пока ремонт идет.",
    "description": "Описание",
    "descriptionHelp": "Что сломалось и что сделали."
  }
}
</i18n>
