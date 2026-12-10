<script setup lang="ts">
import type { FormError } from '@nuxt/ui'
import type { Equipment, EquipmentType } from '~/utils/equipment'

const props = defineProps<{ equipment?: Equipment }>()
const emit = defineEmits<{ saved: [equipment: Equipment] }>()

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()

const state = reactive({
  name: props.equipment?.name ?? '',
  type: (props.equipment?.type ?? 'excavator') as EquipmentType | null | undefined,
  isExternal: props.equipment?.is_external ?? false,
  aliases: [...(props.equipment?.aliases ?? [])],
  brand: props.equipment?.brand ?? '',
  model: props.equipment?.model ?? '',
  plateNumber: props.equipment?.plate_number ?? '',
  notes: props.equipment?.notes ?? '',
})
const isSaving = ref(false)

const typeItems = computed(() => EQUIPMENT_TYPES.map(type => ({ label: t(`equipmentTypes.${type}`), value: type })))

function validate(values: Partial<typeof state>): FormError[] {
  const errors: FormError[] = []
  const name = (values.name ?? '').trim()
  if (!name) {
    errors.push({ name: 'name', message: t('validation.required') })
  }
  else if (name.length > 80) {
    errors.push({ name: 'name', message: t('validation.tooLong') })
  }
  const aliases = values.aliases ?? []
  if (aliases.length > 20 || aliases.some(alias => alias.length > 60)) {
    errors.push({ name: 'aliases', message: t('validation.tooLong') })
  }
  return errors
}

async function save() {
  isSaving.value = true
  const values = {
    name: state.name,
    type: state.type ?? 'excavator',
    is_external: state.isExternal,
    aliases: state.aliases,
    brand: state.brand,
    model: state.model,
    plate_number: state.plateNumber,
    notes: state.notes,
  }
  const request = props.equipment
    ? supabase.from('equipment').update(values).eq('id', props.equipment.id)
    : supabase.from('equipment').insert(values)
  const { data, error } = await request.select().single()
  isSaving.value = false
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  toast.add({ title: t('common.saved'), color: 'success' })
  emit('saved', data)
}
</script>

<template>
  <UForm :state="state" :validate="validate" class="space-y-2" @submit="save">
    <div class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
      <AppFieldRow :label="t('name')" name="name">
        <UInput v-model="state.name" maxlength="80" variant="none" class="w-full" :ui="PLAIN_INPUT_UI" :placeholder="t('nameHelp')" />
      </AppFieldRow>
      <AppFieldRow :label="t('type')" name="type">
        <AppPicker v-model="state.type" :items="typeItems" :title="t('type')" />
      </AppFieldRow>
      <AppFieldRow :label="t('aliasesHelp')" name="aliases" is-stacked>
        <UInputTags v-model="state.aliases" add-on-blur add-on-paste variant="none" class="w-full" :ui="TAGS_INPUT_UI" :placeholder="t('aliasesAdd')" />
      </AppFieldRow>
    </div>

    <h2 class="px-1 pt-2 text-xs text-[var(--muted)]">{{ t('passport') }}</h2>
    <div class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
      <AppFieldRow :label="t('brand')" name="brand">
        <UInput v-model="state.brand" maxlength="80" variant="none" class="w-full" :ui="PLAIN_INPUT_UI" />
      </AppFieldRow>
      <AppFieldRow :label="t('model')" name="model">
        <UInput v-model="state.model" maxlength="80" variant="none" class="w-full" :ui="PLAIN_INPUT_UI" />
      </AppFieldRow>
      <AppFieldRow :label="t('plateNumber')" name="plateNumber">
        <UInput v-model="state.plateNumber" maxlength="40" variant="none" class="w-full" :ui="PLAIN_INPUT_UI" />
      </AppFieldRow>
    </div>

    <div class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
      <AppSwitchRow v-model="state.isExternal" :label="t('isExternal')" :hint="t('isExternalHelp')" />
      <AppCollapseRow :label="t('notes')" :has-value="Boolean(state.notes)">
        <UTextarea v-model="state.notes" :rows="2" :maxlength="2000" autoresize variant="none" class="w-full" :ui="PLAIN_TEXTAREA_UI" :aria-label="t('notes')" />
      </AppCollapseRow>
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
    "name": "Name",
    "nameHelp": "what the team calls it",
    "type": "Type",
    "aliasesHelp": "Other names, for search",
    "isExternal": "Hired from someone else",
    "isExternalHelp": "Not your own machine.",
    "brand": "Brand",
    "model": "Model",
    "plateNumber": "Plate number",
    "notes": "Notes",
    "aliasesAdd": "add",
    "passport": "Machine papers, optional"
  },
  "th": {
    "name": "ชื่อ",
    "nameHelp": "ชื่อที่ทีมใช้เรียก",
    "type": "ประเภท",
    "aliasesHelp": "ชื่อเรียกอื่น สำหรับค้นหา",
    "isExternal": "เช่าจากผู้อื่น",
    "isExternalHelp": "ไม่ใช่เครื่องจักรของคุณเอง",
    "brand": "ยี่ห้อ",
    "model": "รุ่น",
    "plateNumber": "ทะเบียน",
    "notes": "หมายเหตุ",
    "aliasesAdd": "เพิ่ม",
    "passport": "ข้อมูลเครื่องจักร ไม่บังคับ"
  },
  "ru": {
    "name": "Название",
    "nameHelp": "как машину зовет команда",
    "type": "Тип",
    "aliasesHelp": "Другие названия, для поиска",
    "isExternal": "Арендована у других",
    "isExternalHelp": "Не ваша собственная машина.",
    "brand": "Марка",
    "model": "Модель",
    "plateNumber": "Госномер",
    "notes": "Заметки",
    "aliasesAdd": "добавить",
    "passport": "Паспорт машины, необязательно"
  }
}
</i18n>
