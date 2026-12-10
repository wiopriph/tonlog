<script setup lang="ts">
// A rarely used field: one row that opens the control under it. A field that already has text starts open.
const props = defineProps<{ label: string, hasValue?: boolean }>()

const isOpen = ref(Boolean(props.hasValue))
</script>

<template>
  <div>
    <button type="button" class="flex min-h-12 w-full items-center gap-2 px-3 text-left text-sm text-[var(--muted)]" :aria-expanded="isOpen" @click="isOpen = !isOpen">
      <span class="min-w-0 flex-1 truncate">{{ label }}</span>
      <UIcon name="i-lucide-chevron-down" class="size-[18px] shrink-0 transition-transform" :class="isOpen ? 'rotate-180' : ''" />
    </button>
    <div v-if="isOpen" class="px-3 pb-2">
      <slot />
    </div>
  </div>
</template>
