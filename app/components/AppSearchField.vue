<script setup lang="ts">
// The search over a directory list: one white row above the list.
defineProps<{ placeholder: string }>()
const text = defineModel<string>({ required: true })
</script>

<template>
  <label class="flex h-11 items-center gap-2 rounded-[10px] border border-[var(--line)] bg-white px-3 focus-within:border-[var(--ink)]">
    <UIcon name="i-lucide-search" class="size-[18px] shrink-0 text-[var(--muted)]" />
    <input
      v-model="text"
      type="search"
      enterkeyhint="search"
      autocomplete="off"
      :placeholder="placeholder"
      :aria-label="placeholder"
      class="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-[var(--faint)]"
    >
  </label>
</template>
