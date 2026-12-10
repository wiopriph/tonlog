<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'

// The first row of a screen. A section shows a large title; an inner screen shows the back arrow and a smaller one.
defineProps<{ title: string, backTo?: RouteLocationRaw, addTo?: RouteLocationRaw, addLabel?: string }>()

const { t } = useI18n({ useScope: 'global' })
</script>

<template>
  <header class="flex h-12 items-center gap-2">
    <NuxtLink v-if="backTo" :to="backTo" class="-ml-3 flex size-11 shrink-0 items-center justify-center text-[var(--ink)]" :aria-label="t('common.back')">
      <UIcon name="i-lucide-chevron-left" class="size-6" />
    </NuxtLink>
    <h1 class="min-w-0 flex-1 truncate font-semibold" :class="backTo ? '-ml-2 text-lg' : 'px-1 text-[22px]'">{{ title }}</h1>
    <slot />
    <UButton v-if="addTo" :to="addTo" icon="i-lucide-plus" class="hidden lg:inline-flex">{{ addLabel ?? t('common.add') }}</UButton>
  </header>
  <AppAddButton v-if="addTo" :to="addTo" :label="addLabel ?? t('common.add')" />
</template>
