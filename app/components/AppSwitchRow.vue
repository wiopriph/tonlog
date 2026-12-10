<script setup lang="ts">
// A yes or no choice as a row of a form block: the text with a hint on the left, the switch on the right.
defineProps<{ label: string, hint?: string }>()
const isOn = defineModel<boolean>({ required: true })
</script>

<template>
  <label class="flex min-h-12 cursor-pointer items-center gap-2 px-3 py-2">
    <span class="min-w-0 flex-1">
      <span class="block">{{ label }}</span>
      <span v-if="hint" class="block text-[13px] text-[var(--muted)]">{{ hint }}</span>
    </span>
    <USwitch v-model="isOn" size="xl" :aria-label="label" />
  </label>
</template>
