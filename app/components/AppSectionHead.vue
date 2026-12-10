<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'

// The small title over a list inside a card, with an optional "Add" on the right.
defineProps<{ title: string, addTo?: RouteLocationRaw, addLabel?: string }>()

const { t } = useI18n({ useScope: 'global' })
</script>

<template>
  <div class="flex min-h-10 items-center gap-2 px-1 pt-1">
    <h2 class="min-w-0 flex-1 text-xs text-[var(--muted)]">{{ title }}</h2>
    <slot />
    <NuxtLink v-if="addTo" :to="addTo" class="flex h-9 shrink-0 items-center gap-1 rounded-lg border border-[var(--line)] bg-white px-3 text-sm text-[var(--ink)]">
      <UIcon name="i-lucide-plus" class="size-4" />
      {{ addLabel ?? t('common.add') }}
    </NuxtLink>
  </div>
</template>
