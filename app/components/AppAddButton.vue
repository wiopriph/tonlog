<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'

// The round "+" above the bottom menu on a phone. Without an address it only reports the press.
defineProps<{ label: string, to?: RouteLocationRaw }>()
const emit = defineEmits<{ press: [] }>()

const shape = 'fixed right-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 flex size-14 items-center justify-center rounded-full bg-[var(--ink)] text-white lg:hidden'
</script>

<template>
  <NuxtLink v-if="to" :to="to" :class="shape" :aria-label="label">
    <UIcon name="i-lucide-plus" class="size-7" />
  </NuxtLink>
  <button v-else type="button" :class="shape" :aria-label="label" @click="emit('press')">
    <UIcon name="i-lucide-plus" class="size-7" />
  </button>
</template>
