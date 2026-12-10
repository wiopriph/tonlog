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
  equipmentId: (props.repair?.equipment_id ?? props.initialEquipmentId) as string | undefined | null,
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
  <UForm :state="state" :validate="validate" class="space-y-2" @submit="save">
    <div class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
      <AppFieldRow :label="t('machine')" name="equipmentId">
        <AppPicker v-model="state.equipmentId" :items="machineItems" :title="t('machine')" :placeholder="t('chooseMachine')" recent-key="machine" />
      </AppFieldRow>
      <AppFieldRow :label="t('title')" name="title" is-stacked>
        <UInput v-model="state.title" maxlength="120" variant="none" class="w-full" :ui="PLAIN_INPUT_UI" :placeholder="t('titleHelp')" />
      </AppFieldRow>
      <AppFieldRow :label="t('startedOn')" name="startedOn">
        <AppDateField v-model="state.startedOn" :max="today" />
      </AppFieldRow>
      <AppFieldRow :label="t('completedOn')" name="completedOn">
        <AppDateField v-model="state.completedOn" :min="state.startedOn" :max="today" :placeholder="t('completedOnHelp')" is-clearable />
      </AppFieldRow>
      <AppFieldRow :label="t('description')" name="description" is-stacked>
        <UTextarea
          v-model="state.description"
          :rows="2"
          :maxlength="2000"
          autoresize
          variant="none"
          class="w-full"
          :ui="PLAIN_TEXTAREA_UI"
          :placeholder="t('descriptionHelp')"
        />
      </AppFieldRow>
    </div>

    <slot />

    <AppActionBar>
      <UButton type="submit" :loading="isSaving">{{ t('common.save') }}</UButton>
    </AppActionBar>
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
    "completedOnHelp": "Still going",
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
    "completedOnHelp": "ยังซ่อมอยู่",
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
    "completedOnHelp": "Еще идет",
    "description": "Описание",
    "descriptionHelp": "Что сломалось и что сделали."
  }
}
</i18n>
