<script setup lang="ts">
// The line on top of a card that is out of use: archived or completed.
defineProps<{ title: string, text: string, icon?: string }>()
</script>

<template>
  <div class="flex items-start gap-2 rounded-[10px] border border-[var(--line)] bg-[var(--fill)] px-3 py-2 text-sm">
    <UIcon :name="icon ?? 'i-lucide-archive'" class="mt-0.5 size-4 shrink-0 text-[var(--muted)]" />
    <p class="min-w-0 flex-1">
      <span class="font-medium">{{ title }}.</span>
      {{ text }}
    </p>
  </div>
</template>
