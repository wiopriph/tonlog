<script setup lang="ts">
import type { Expense } from '~/utils/expenses'

definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const route = useRoute()

useHead({ title: () => t('title') })

const expense = ref<Expense | null>(null)
const hasLoaded = ref(false)

function listLink(item: Expense) {
  return { path: '/app/expenses', query: { from: item.expense_date } }
}

function onDeleted(deleted: Expense) {
  toast.add({ title: t('deletedToast'), color: 'success' })
  navigateTo(listLink(deleted))
}

onMounted(async () => {
  const { data, error } = await supabase.from('expenses').select('*').eq('id', String(route.params.id)).maybeSingle()
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  expense.value = data
  hasLoaded.value = true
})
</script>

<template>
  <div class="space-y-4">
    <UButton :to="expense ? listLink(expense) : '/app/expenses'" color="neutral" variant="link" icon="i-lucide-chevron-left" class="px-0">
      {{ t('common.back') }}
    </UButton>
    <h1 class="text-2xl font-semibold">{{ t('title') }}</h1>
    <p v-if="hasLoaded && !expense" class="text-[var(--muted)]">{{ t('errors.expense_not_found') }}</p>
    <section v-else-if="expense" class="rounded-lg border border-[var(--line)] bg-white p-4">
      <ExpenseForm :expense="expense" @saved="saved => navigateTo(listLink(saved))" @deleted="onDeleted" />
    </section>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Expense",
    "deletedToast": "Expense deleted"
  },
  "th": {
    "title": "ค่าใช้จ่าย",
    "deletedToast": "ลบค่าใช้จ่ายแล้ว"
  }
}
</i18n>
