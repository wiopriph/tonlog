<script setup lang="ts">
import type { Contact } from '~/utils/expenses'

definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()

useHead({ title: () => t('title') })

const contacts = ref<Contact[]>([])
const supplierIds = ref(new Set<string>())
const clientIds = ref(new Set<string>())
const hasLoaded = ref(false)
const search = ref('')
const filter = ref<'all' | 'clients' | 'suppliers'>('all')
const isArchiveShown = ref(false)

const archivedCount = computed(() => contacts.value.filter(contact => contact.archived_at).length)
const visibleContacts = computed(() => {
  const needle = search.value.trim().toLocaleLowerCase()
  return contacts.value.filter((contact) => {
    if (Boolean(contact.archived_at) !== isArchiveShown.value) {
      return false
    }
    if (filter.value === 'suppliers' && !supplierIds.value.has(contact.id)) {
      return false
    }
    if (filter.value === 'clients' && !clientIds.value.has(contact.id)) {
      return false
    }
    const text = [contact.name, contact.contact_name, contact.phone].filter(Boolean).join(' ').toLocaleLowerCase()
    return !needle || text.includes(needle)
  })
})

function summary(contact: Contact): string {
  return [contact.contact_name, contact.phone].filter(Boolean).join(' · ')
}

onMounted(async () => {
  const [contactsResult, expensesResult, ordersResult] = await Promise.all([
    supabase.from('contacts').select('*').order('name'),
    supabase.from('expenses').select('contact_id').not('contact_id', 'is', null),
    supabase.from('orders').select('contact_id'),
  ])
  if (contactsResult.error || expensesResult.error || ordersResult.error) {
    toast.add({ title: t('errors.unknown'), color: 'error' })
    return
  }
  contacts.value = contactsResult.data
  supplierIds.value = new Set(expensesResult.data.flatMap(expense => expense.contact_id ? [expense.contact_id] : []))
  clientIds.value = new Set(ordersResult.data.map(order => order.contact_id))
  hasLoaded.value = true
})
</script>

<template>
  <div class="space-y-4">
    <UButton to="/app/more" color="neutral" variant="link" icon="i-lucide-chevron-left" class="px-0">{{ t('common.back') }}</UButton>
    <div class="flex items-center justify-between gap-3">
      <h1 class="text-2xl font-semibold">{{ t('title') }}</h1>
      <UButton to="/app/contacts/new" icon="i-lucide-plus">{{ t('common.add') }}</UButton>
    </div>

    <section v-if="hasLoaded && contacts.length === 0" class="rounded-lg border border-[var(--line)] bg-white p-4">
      <h2 class="font-semibold">{{ t('emptyTitle') }}</h2>
      <p class="mt-1 text-sm leading-relaxed text-[var(--muted)]">{{ t('emptyText') }}</p>
    </section>

    <template v-else-if="hasLoaded">
      <UInput v-model="search" icon="i-lucide-search" :placeholder="t('searchPlaceholder')" size="lg" class="w-full" />
      <div class="flex gap-2">
        <UButton
          v-for="option in (['all', 'clients', 'suppliers'] as const)"
          :key="option"
          size="sm"
          :color="filter === option ? 'primary' : 'neutral'"
          :variant="filter === option ? 'solid' : 'outline'"
          :aria-pressed="filter === option"
          @click="filter = option"
        >
          {{ option === 'all' ? t('common.all') : t(option) }}
        </UButton>
      </div>

      <ul v-if="visibleContacts.length > 0" class="divide-y divide-[var(--line)] rounded-lg border border-[var(--line)] bg-white">
        <li v-for="contact in visibleContacts" :key="contact.id">
          <NuxtLink :to="`/app/contacts/${contact.id}`" class="flex items-center gap-3 px-4 py-3 text-[var(--ink)]">
            <div class="min-w-0 flex-1">
              <p class="truncate font-medium">{{ contact.name }}</p>
              <p v-if="summary(contact)" class="truncate text-sm text-[var(--muted)]">{{ summary(contact) }}</p>
            </div>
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
    "title": "Contacts",
    "clients": "Clients",
    "suppliers": "We buy from",
    "emptyTitle": "No contacts yet",
    "emptyText": "Clients, shops, workshops and machine owners live in one list. You can also add a contact right in the expense form.",
    "searchPlaceholder": "Name or phone",
    "nothingFound": "Nothing found.",
    "showArchived": "Show archived ({count})",
    "showActive": "Show active"
  },
  "th": {
    "title": "ผู้ติดต่อ",
    "clients": "ลูกค้า",
    "suppliers": "ที่เราซื้อของ",
    "emptyTitle": "ยังไม่มีผู้ติดต่อ",
    "emptyText": "ลูกค้า ร้านค้า อู่ซ่อม และเจ้าของเครื่องจักรอยู่ในรายการเดียวกัน เพิ่มผู้ติดต่อได้จากแบบฟอร์มค่าใช้จ่ายเช่นกัน",
    "searchPlaceholder": "ชื่อหรือโทรศัพท์",
    "nothingFound": "ไม่พบรายการ",
    "showArchived": "แสดงที่เก็บถาวร ({count})",
    "showActive": "แสดงที่ใช้งานอยู่"
  },
  "ru": {
    "title": "Контакты",
    "clients": "Клиенты",
    "suppliers": "У кого покупаем",
    "emptyTitle": "Контактов пока нет",
    "emptyText": "Клиенты, магазины, мастерские и владельцы техники живут в одном списке. Контакт можно добавить и прямо в форме расхода.",
    "searchPlaceholder": "Название или телефон",
    "nothingFound": "Ничего не найдено.",
    "showArchived": "Показать архив ({count})",
    "showActive": "Показать активные"
  }
}
</i18n>
