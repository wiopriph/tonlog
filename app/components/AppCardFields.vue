<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'

// The fields of a card for reading: only the filled ones; the empty ones are named in one row that leads to the form.
// A row with an address shows its value as a link.
const props = defineProps<{
  rows: { label: string, value?: string | null, isQuiet?: boolean, to?: RouteLocationRaw }[]
  editTo: RouteLocationRaw
}>()

const { t } = useI18n({ useScope: 'local' })

const filledRows = computed(() => props.rows.filter(row => row.value))
// A quiet row is not named while it is empty.
const missingLabels = computed(() => props.rows
  .filter(row => !row.value && !row.isQuiet)
  .map((row, index) => index === 0 ? row.label : row.label.toLocaleLowerCase()))
</script>

<template>
  <div v-if="filledRows.length > 0 || missingLabels.length > 0" class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
    <dl v-if="filledRows.length > 0" class="divide-y divide-[var(--line)]">
      <div v-for="row in filledRows" :key="row.label" class="flex min-h-12 items-center gap-2 px-3 py-2">
        <dt class="w-[92px] shrink-0 text-sm text-[var(--muted)]">{{ row.label }}</dt>
        <dd class="min-w-0 flex-1 whitespace-pre-line">
          <NuxtLink v-if="row.to" :to="row.to" class="text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4">{{ row.value }}</NuxtLink>
          <template v-else>{{ row.value }}</template>
        </dd>
      </div>
    </dl>
    <NuxtLink v-if="missingLabels.length > 0" :to="editTo" class="flex min-h-12 items-center gap-3 px-3 py-2 text-[var(--ink)]">
      <span class="min-w-0 flex-1 text-sm text-[var(--muted)]">{{ t('missing', { fields: missingLabels.join(', ') }) }}</span>
      <span class="shrink-0 text-sm underline decoration-[var(--line)] underline-offset-4">{{ t('fill') }}</span>
    </NuxtLink>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "missing": "{fields}: not set",
    "fill": "Fill in"
  },
  "th": {
    "missing": "{fields}: ยังไม่ระบุ",
    "fill": "กรอก"
  },
  "ru": {
    "missing": "{fields}: не указано",
    "fill": "Заполнить"
  }
}
</i18n>
