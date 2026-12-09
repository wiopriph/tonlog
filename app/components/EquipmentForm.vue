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
  type: (props.equipment?.type ?? 'excavator') as EquipmentType,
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
    type: state.type,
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
  <UForm :state="state" :validate="validate" class="space-y-4" @submit="save">
    <UFormField :label="t('name')" :help="t('nameHelp')" name="name">
      <UInput v-model="state.name" size="lg" class="w-full" />
    </UFormField>
    <UFormField :label="t('type')" name="type">
      <USelect v-model="state.type" :items="typeItems" size="lg" class="w-full" />
    </UFormField>
    <UFormField :label="t('aliases')" :help="t('aliasesHelp')" name="aliases">
      <UInputTags v-model="state.aliases" add-on-blur add-on-paste size="lg" class="w-full" />
    </UFormField>
    <UFormField name="isExternal">
      <USwitch v-model="state.isExternal" :label="t('isExternal')" :description="t('isExternalHelp')" />
    </UFormField>
    <div class="grid grid-cols-2 gap-3">
      <UFormField :label="t('brand')" name="brand">
        <UInput v-model="state.brand" size="lg" class="w-full" />
      </UFormField>
      <UFormField :label="t('model')" name="model">
        <UInput v-model="state.model" size="lg" class="w-full" />
      </UFormField>
    </div>
    <UFormField :label="t('plateNumber')" name="plateNumber">
      <UInput v-model="state.plateNumber" size="lg" class="w-full" />
    </UFormField>
    <UFormField :label="t('notes')" name="notes">
      <UTextarea v-model="state.notes" :rows="2" autoresize size="lg" class="w-full" />
    </UFormField>
    <UButton type="submit" :loading="isSaving">{{ t('common.save') }}</UButton>
  </UForm>
</template>

<i18n lang="json">
{
  "en": {
    "name": "Name",
    "nameHelp": "The nickname your team uses for this machine.",
    "type": "Type",
    "aliases": "Other names",
    "aliasesHelp": "Every way this machine is written in the chat, Thai and Latin. Used for search.",
    "isExternal": "Hired from someone else",
    "isExternalHelp": "Not your own machine.",
    "brand": "Brand",
    "model": "Model",
    "plateNumber": "Plate number",
    "notes": "Notes"
  },
  "th": {
    "name": "ชื่อ",
    "nameHelp": "ชื่อเล่นที่ทีมของคุณใช้เรียกเครื่องจักรนี้",
    "type": "ประเภท",
    "aliases": "ชื่อเรียกอื่น",
    "aliasesHelp": "ทุกแบบที่เขียนถึงเครื่องจักรนี้ในแชต ทั้งไทยและอังกฤษ ใช้สำหรับค้นหา",
    "isExternal": "เช่าจากผู้อื่น",
    "isExternalHelp": "ไม่ใช่เครื่องจักรของคุณเอง",
    "brand": "ยี่ห้อ",
    "model": "รุ่น",
    "plateNumber": "ทะเบียน",
    "notes": "หมายเหตุ"
  },
  "ru": {
    "name": "Название",
    "nameHelp": "Как эту машину называет ваша команда.",
    "type": "Тип",
    "aliases": "Другие названия",
    "aliasesHelp": "Все варианты, как эту машину пишут в чате, на тайском и латиницей. Используется для поиска.",
    "isExternal": "Арендована у других",
    "isExternalHelp": "Не ваша собственная машина.",
    "brand": "Марка",
    "model": "Модель",
    "plateNumber": "Госномер",
    "notes": "Заметки"
  }
}
</i18n>
