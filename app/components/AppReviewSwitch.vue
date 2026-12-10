<script setup lang="ts">
// The "To clarify" mark of a record: the only yellow control of a form.
defineProps<{ hint: string }>()
const isOn = defineModel<boolean>({ required: true })

const { t } = useI18n({ useScope: 'global' })
</script>

<template>
  <label
    class="flex min-h-14 cursor-pointer items-center gap-2 rounded-[10px] border px-3 py-2"
    :class="isOn ? 'border-[var(--review-line)] bg-[var(--review-bg)]' : 'border-[var(--line)] bg-white'"
  >
    <UIcon name="i-lucide-pencil" class="size-[18px] shrink-0" :class="isOn ? 'text-[var(--review-ink)]' : 'text-[var(--muted)]'" />
    <span class="min-w-0 flex-1">
      <span class="block">{{ t('common.needsReview') }}</span>
      <span class="block text-[13px]" :class="isOn ? 'text-[var(--review-ink)]' : 'text-[var(--muted)]'">{{ hint }}</span>
    </span>
    <USwitch
      v-model="isOn"
      size="xl"
      :aria-label="t('common.needsReview')"
      :ui="{ base: 'data-[state=checked]:bg-[var(--review)]', thumb: 'data-[state=checked]:bg-[var(--ink)]' }"
    />
  </label>
</template>
