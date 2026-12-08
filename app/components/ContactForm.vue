<script setup lang="ts">
import type { FormError } from '@nuxt/ui'
import type { Contact } from '~/utils/expenses'

const props = defineProps<{ contact?: Contact }>()
const emit = defineEmits<{ saved: [contact: Contact] }>()

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()

const state = reactive({
  name: props.contact?.name ?? '',
  contactName: props.contact?.contact_name ?? '',
  phone: props.contact?.phone ?? '',
  notes: props.contact?.notes ?? '',
})
const isSaving = ref(false)

function validate(values: Partial<typeof state>): FormError[] {
  const name = (values.name ?? '').trim()
  if (!name) {
    return [{ name: 'name', message: t('validation.required') }]
  }
  return name.length > 120 ? [{ name: 'name', message: t('validation.tooLong') }] : []
}

async function save() {
  isSaving.value = true
  const values = { name: state.name, contact_name: state.contactName, phone: state.phone, notes: state.notes }
  const request = props.contact
    ? supabase.from('contacts').update(values).eq('id', props.contact.id)
    : supabase.from('contacts').insert(values)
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
      <UInput v-model="state.name" maxlength="120" size="lg" class="w-full" />
    </UFormField>
    <div class="grid grid-cols-2 gap-3">
      <UFormField :label="t('contactName')" name="contactName">
        <UInput v-model="state.contactName" maxlength="120" size="lg" class="w-full" />
      </UFormField>
      <UFormField :label="t('phone')" name="phone">
        <UInput v-model="state.phone" type="tel" maxlength="40" size="lg" class="w-full" />
      </UFormField>
    </div>
    <UFormField :label="t('notes')" name="notes">
      <UTextarea v-model="state.notes" :rows="2" :maxlength="2000" autoresize size="lg" class="w-full" />
    </UFormField>
    <UButton type="submit" :loading="isSaving">{{ t('common.save') }}</UButton>
  </UForm>
</template>

<i18n lang="json">
{
  "en": {
    "name": "Name",
    "nameHelp": "A client, shop, workshop or machine owner. One card for everything you do with them.",
    "contactName": "Contact person",
    "phone": "Phone",
    "notes": "Notes"
  },
  "th": {
    "name": "ชื่อ",
    "nameHelp": "ลูกค้า ร้านค้า อู่ซ่อม หรือเจ้าของเครื่องจักร ใช้การ์ดเดียวสำหรับทุกรายการกับเขา",
    "contactName": "ผู้ติดต่อ",
    "phone": "โทรศัพท์",
    "notes": "หมายเหตุ"
  }
}
</i18n>
