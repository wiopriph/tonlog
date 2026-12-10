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

const filterItems = computed(() => [
  { label: t('common.all'), value: 'all' as const },
  { label: t('clients'), value: 'clients' as const },
  { label: t('suppliers'), value: 'suppliers' as const },
])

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
  <div>
    <AppTopBar :title="t('title')" back-to="/app/more" add-to="/app/contacts/new"></AppTopBar>

    <section v-if="hasLoaded && contacts.length === 0" class="rounded-[10px] border border-[var(--line)] bg-white p-3">
      <h2 class="font-semibold">{{ t('emptyTitle') }}</h2>
      <p class="mt-1 text-sm leading-relaxed text-[var(--muted)]">{{ t('emptyText') }}</p>
    </section>

    <div v-else-if="hasLoaded" class="space-y-2">
      <AppSearchField v-model="search" :placeholder="t('searchPlaceholder')" />
      <AppSegmented v-model="filter" :items="filterItems" is-full />
      <ul v-if="visibleContacts.length > 0" class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
        <li v-for="contact in visibleContacts" :key="contact.id">
          <NuxtLink :to="`/app/contacts/${contact.id}`" class="flex min-h-[52px] items-center gap-3 px-3 py-2 text-[var(--ink)]">
            <div class="min-w-0 flex-1">
              <p class="truncate font-medium">{{ contact.name }}</p>
              <p v-if="summary(contact)" class="truncate text-[13px] text-[var(--muted)]">{{ summary(contact) }}</p>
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
