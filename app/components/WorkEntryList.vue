<script setup lang="ts">
import type { Equipment, WorkEntry } from '~/utils/equipment'

// Pass machines to show the machine name on each row; isDateShown adds the work date.
const props = defineProps<{ entries: WorkEntry[], machines?: Equipment[], isDateShown?: boolean }>()

const { t } = useI18n({ useScope: 'global' })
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
  <ul class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
    <li v-for="entry in entries" :key="entry.id">
      <NuxtLink
        :to="`/app/work/${entry.id}`"
        class="flex min-h-[52px] items-center gap-3 px-3 py-2 text-[var(--ink)]"
        :class="entry.needs_review ? 'bg-[var(--review-bg)]' : ''"
      >
        <div class="min-w-0 flex-1">
          <p v-if="machines" class="truncate font-medium">{{ machineName(entry) }}</p>
          <p v-if="isDateShown" :class="machines ? 'text-[13px] text-[var(--muted)]' : 'font-medium'">{{ formatWorkDate(entry.work_date) }}</p>
          <p v-if="details(entry)" class="text-[13px] text-[var(--muted)]">{{ details(entry) }}</p>
        </div>
        <div class="flex shrink-0 flex-col items-end">
          <span class="font-medium tabular-nums">{{ formatAmount(entry) || (entry.needs_review ? '?' : '') }}</span>
          <span v-if="entry.needs_review" class="flex items-center gap-1 text-[13px] text-[var(--review-ink)]">
            <UIcon name="i-lucide-pencil" class="size-3.5" />
            {{ t('common.needsReview') }}
          </span>
          <span v-else-if="entry.charge_id" class="text-[13px] text-[var(--muted)]">{{ t('orders.charged') }}</span>
        </div>
      </NuxtLink>
    </li>
  </ul>
</template>
