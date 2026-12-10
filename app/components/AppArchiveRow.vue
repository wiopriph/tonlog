<script setup lang="ts">
// The last row of an edit form: moves the card to the archive or brings it back.
defineProps<{ isArchived: boolean, isLoading?: boolean, help?: string }>()
const emit = defineEmits<{ toggle: [shouldArchive: boolean] }>()

const { t } = useI18n({ useScope: 'global' })
</script>

<template>
  <div>
    <button type="button" class="flex h-12 w-full items-center justify-center gap-2 text-[var(--ink)] disabled:text-[var(--faint)]" :disabled="isLoading" @click="emit('toggle', !isArchived)">
      <UIcon :name="isArchived ? 'i-lucide-archive-restore' : 'i-lucide-archive'" class="size-[18px]" />
      {{ isArchived ? t('common.restore') : t('common.archive') }}
    </button>
    <p v-if="help && !isArchived" class="px-1 text-center text-[13px] text-[var(--muted)]">{{ help }}</p>
  </div>
</template>
