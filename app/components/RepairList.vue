<script setup lang="ts">
import type { Equipment } from '~/utils/equipment'
import type { Repair } from '~/utils/expenses'

// costs maps a repair id to the sum of its expenses; pass machines to show the machine name.
const props = defineProps<{ repairs: Repair[], costs: Record<string, number>, machines?: Equipment[] }>()

const { t } = useI18n({ useScope: 'global' })
const { formatMoney } = useMoney()
const { formatRepairPeriod } = useRepairFormat()

function details(repair: Repair): string {
  const machineName = props.machines?.find(machine => machine.id === repair.equipment_id)?.name
  return [machineName, formatRepairPeriod(repair)].filter(Boolean).join(' · ')
}
</script>

<template>
  <ul class="divide-y divide-[var(--line)] rounded-lg border border-[var(--line)] bg-white">
    <li v-for="repair in repairs" :key="repair.id">
      <NuxtLink :to="`/app/repairs/${repair.id}`" class="flex items-start gap-3 px-4 py-3 text-[var(--ink)]">
        <div class="min-w-0 flex-1">
          <p class="truncate font-medium">{{ repair.title }}</p>
          <p class="text-sm text-[var(--muted)]">{{ details(repair) }}</p>
        </div>
        <div class="flex shrink-0 flex-col items-end gap-1">
          <span class="font-medium tabular-nums">{{ formatMoney(costs[repair.id] ?? 0) }}</span>
          <UBadge v-if="!repair.completed_on" color="warning" variant="subtle">{{ t('repairs.open') }}</UBadge>
        </div>
        <UIcon name="i-lucide-chevron-right" class="mt-1 size-4 shrink-0 text-[var(--muted)]" />
      </NuxtLink>
    </li>
  </ul>
</template>
