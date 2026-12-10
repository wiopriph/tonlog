<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'
import { NuxtLink } from '#components'

// A sum with its name as a row of a block. With an address the row opens the records the sum is made of.
defineProps<{ label: string, value: string, hint?: string, to?: RouteLocationRaw, isDanger?: boolean }>()
</script>

<template>
  <component :is="to ? NuxtLink : 'div'" :to="to" class="flex min-h-12 items-center gap-2 px-3 py-1.5 text-[var(--ink)]">
    <span class="min-w-0 flex-1">
      <span class="block">{{ label }}</span>
      <span v-if="hint" class="block text-[13px] text-[var(--muted)]">{{ hint }}</span>
    </span>
    <span class="shrink-0 font-medium tabular-nums" :class="isDanger ? 'text-[var(--danger)]' : ''">{{ value }}</span>
    <UIcon name="i-lucide-chevron-right" class="size-[18px] shrink-0 text-[var(--faint)]" :class="to ? '' : 'invisible'" />
  </component>
</template>
