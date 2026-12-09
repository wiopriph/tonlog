<script setup lang="ts">
import type { Equipment, WorkEntry } from '~/utils/equipment'

// Pass machines to show the machine name on each row; isDateShown adds the work date.
const props = defineProps<{ entries: WorkEntry[], machines?: Equipment[], isDateShown?: boolean }>()

const { t } = useI18n({ useScope: 'local' })
const { formatWorkDate } = useLocaleDate()
const { formatIntervals, formatAmount } = useWorkFormat()

function machineName(entry: WorkEntry): string {
  return props.machines?.find(machine => machine.id === entry.equipment_id)?.name ?? ''
}

function details(entry: WorkEntry): string {
  return [formatIntervals(entry), entry.place, entry.description].filter(Boolean).join(' · ')
}
</script>

<template>
  <ul class="divide-y divide-[var(--line)] rounded-lg border border-[var(--line)] bg-white">
    <li v-for="entry in entries" :key="entry.id">
      <NuxtLink :to="`/app/work/${entry.id}`" class="flex items-start gap-3 px-4 py-3 text-[var(--ink)]">
        <div class="min-w-0 flex-1">
          <p v-if="machines" class="truncate font-medium">{{ machineName(entry) }}</p>
          <p v-if="isDateShown" :class="machines ? 'text-sm text-[var(--muted)]' : 'font-medium'">{{ formatWorkDate(entry.work_date) }}</p>
          <p v-if="details(entry)" class="text-sm text-[var(--muted)]">{{ details(entry) }}</p>
        </div>
        <div class="flex shrink-0 flex-col items-end gap-1">
          <span v-if="formatAmount(entry)" class="font-medium tabular-nums">{{ formatAmount(entry) }}</span>
          <UBadge v-if="entry.needs_review" color="warning" variant="subtle" icon="i-lucide-pencil">{{ t('needsReview') }}</UBadge>
          <UBadge v-else-if="entry.charge_id" color="success" variant="subtle" icon="i-lucide-check">{{ t('orders.charged') }}</UBadge>
        </div>
        <UIcon name="i-lucide-chevron-right" class="mt-1 size-4 shrink-0 text-[var(--muted)]" />
      </NuxtLink>
    </li>
  </ul>
</template>

<i18n lang="json">
{
  "en": {
    "needsReview": "To clarify"
  },
  "th": {
    "needsReview": "ต้องตรวจสอบ"
  },
  "ru": {
    "needsReview": "Уточнить"
  }
}
</i18n>
