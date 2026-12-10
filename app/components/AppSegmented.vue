<script setup lang="ts" generic="Value extends string">
import type { RouteLocationRaw } from 'vue-router'

// Two or three options in one row. Options with an address are links: the page address keeps the choice.
defineProps<{ items: { label: string, value: Value, to?: RouteLocationRaw }[], isFull?: boolean }>()
const value = defineModel<Value>({ required: true })

function optionClass(option: Value, isFull?: boolean): string {
  const tone = option === value.value ? 'bg-[var(--ink)] text-white' : 'text-[var(--muted)]'
  return `flex h-8 items-center justify-center rounded-md ${isFull ? 'min-w-0 flex-1 px-1' : 'px-3'} ${tone}`
}
</script>

<template>
  <div class="flex rounded-lg border border-[var(--line)] bg-white p-0.5 text-sm" :class="isFull ? 'w-full' : 'shrink-0'">
    <template v-for="item in items" :key="item.value">
      <NuxtLink
        v-if="item.to"
        :to="item.to"
        replace
        :class="optionClass(item.value, isFull)"
        :aria-current="item.value === value ? 'true' : undefined"
      >
        <span class="truncate">{{ item.label }}</span>
      </NuxtLink>
      <button v-else type="button" :class="optionClass(item.value, isFull)" :aria-pressed="item.value === value" @click="value = item.value">
        <span class="truncate">{{ item.label }}</span>
      </button>
    </template>
  </div>
</template>
