<script setup lang="ts">
// The "+" of the home screen: a window with the four things added most often.
const { t } = useI18n({ useScope: 'local' })
const { pendingReceipt } = useAttachments()

const isOpen = ref(false)
const rowClass = 'flex h-14 w-full items-center gap-3 px-4 text-left text-[var(--ink)]'

function onReceipt(files: File[]) {
  pendingReceipt.value = files[0] ?? null
  isOpen.value = false
  navigateTo('/app/expenses/new')
}
</script>

<template>
  <UButton icon="i-lucide-plus" class="hidden lg:inline-flex" @click="isOpen = true">{{ t('common.add') }}</UButton>
  <AppAddButton :label="t('common.add')" @press="isOpen = true" />

  <UModal
    v-model:open="isOpen"
    :title="t('title')"
    fullscreen
    :ui="{ content: 'top-auto divide-y-0 rounded-t-[14px] pb-[env(safe-area-inset-bottom)] lg:inset-auto lg:top-1/2 lg:left-1/2 lg:w-full lg:max-w-sm lg:-translate-x-1/2 lg:-translate-y-1/2 lg:rounded-[14px] lg:ring lg:ring-[var(--line)]' }"
  >
    <template #content>
      <div class="flex h-12 shrink-0 items-center pr-1 pl-4">
        <p class="min-w-0 flex-1 truncate text-lg font-semibold">{{ t('title') }}</p>
        <button type="button" class="flex size-11 items-center justify-center" :aria-label="t('close')" @click="isOpen = false">
          <UIcon name="i-lucide-x" class="size-5" />
        </button>
      </div>
      <div class="divide-y divide-[var(--line)] border-t border-[var(--line)]">
        <NuxtLink to="/app/work/new" :class="rowClass">
          <UIcon name="i-lucide-calendar-days" class="size-5 shrink-0 text-[var(--muted)]" />
          {{ t('work') }}
        </NuxtLink>
        <NuxtLink to="/app/expenses/new" :class="rowClass">
          <UIcon name="i-lucide-receipt" class="size-5 shrink-0 text-[var(--muted)]" />
          {{ t('expense') }}
        </NuxtLink>
        <FilePickButton is-camera :label="t('receipt')" class="block" @picked="onReceipt">
          <template #default="{ open }">
            <button type="button" :class="rowClass" @click="open">
              <UIcon name="i-lucide-camera" class="size-5 shrink-0 text-[var(--muted)]" />
              {{ t('receipt') }}
            </button>
          </template>
        </FilePickButton>
        <NuxtLink to="/app/money/new" :class="rowClass">
          <UIcon name="i-lucide-wallet" class="size-5 shrink-0 text-[var(--muted)]" />
          {{ t('payment') }}
        </NuxtLink>
      </div>
    </template>
  </UModal>
</template>

<i18n lang="json">
{
  "en": {
    "title": "What to add",
    "work": "Work",
    "expense": "Expense",
    "receipt": "Photograph receipt",
    "payment": "Payment",
    "close": "Close"
  },
  "th": {
    "title": "เพิ่มอะไร",
    "work": "งาน",
    "expense": "ค่าใช้จ่าย",
    "receipt": "ถ่ายรูปใบเสร็จ",
    "payment": "รายการเงิน",
    "close": "ปิด"
  },
  "ru": {
    "title": "Что добавить",
    "work": "Работа",
    "expense": "Расход",
    "receipt": "Сфотографировать чек",
    "payment": "Платеж",
    "close": "Закрыть"
  }
}
</i18n>
