<script setup lang="ts">
import type { Equipment } from '~/utils/equipment'
import type { Charge, Order } from '~/utils/orders'

// Pass orders to name the order on each row: a contact card lists charges of several orders.
const props = defineProps<{ charges: Charge[], machines?: Equipment[], orders?: Order[] }>()

const { t } = useI18n({ useScope: 'local' })
const { formatWorkDate } = useLocaleDate()
const { formatMoney } = useMoney()
const { formatQuantity } = useOrderFormat()

// The order when several are listed, else the machine; a charge without a machine is named by its note.
function title(charge: Charge): string {
  const orderTitle = props.orders?.find(order => order.id === charge.order_id)?.title
  const machineName = props.machines?.find(machine => machine.id === charge.equipment_id)?.name
  return orderTitle ?? machineName ?? charge.description ?? t(`pricingMethods.${charge.pricing_method}`)
}

function period(charge: Charge): string {
  const from = formatWorkDate(charge.period_from, { day: 'numeric', month: 'short' })
  const to = formatWorkDate(charge.period_to, { day: 'numeric', month: 'short' })
  return charge.period_from === charge.period_to ? from : `${from} - ${to}`
}

function details(charge: Charge): string {
  const machineName = props.orders ? props.machines?.find(machine => machine.id === charge.equipment_id)?.name : null
  return [
    period(charge),
    machineName,
    charge.pricing_method === FIXED_METHOD ? t('pricingMethods.fixed') : formatQuantity(charge.pricing_method, charge.quantity),
    charge.description === title(charge) ? null : charge.description,
  ].filter(Boolean).join(' · ')
}
</script>

<template>
  <ul class="divide-y divide-[var(--line)] rounded-lg border border-[var(--line)] bg-white">
    <li v-for="charge in charges" :key="charge.id">
      <NuxtLink :to="`/app/charges/${charge.id}`" class="flex items-start gap-3 px-4 py-3 text-[var(--ink)]">
        <div class="min-w-0 flex-1">
          <p class="truncate font-medium">{{ title(charge) }}</p>
          <p class="text-sm text-[var(--muted)]">{{ details(charge) }}</p>
          <p v-if="charge.reason" class="text-sm text-[var(--muted)]">{{ t('byHand', { reason: charge.reason }) }}</p>
        </div>
        <div class="flex shrink-0 flex-col items-end gap-1">
          <span class="font-medium tabular-nums">{{ formatMoney(charge.amount_minor) }}</span>
          <UBadge v-if="charge.needs_review" color="warning" variant="subtle" icon="i-lucide-pencil">{{ t('common.needsReview') }}</UBadge>
        </div>
        <UIcon name="i-lucide-chevron-right" class="mt-1 size-4 shrink-0 text-[var(--muted)]" />
      </NuxtLink>
    </li>
  </ul>
</template>

<i18n lang="json">
{
  "en": {
    "byHand": "Changed by hand: {reason}"
  },
  "th": {
    "byHand": "แก้ไขเอง: {reason}"
  },
  "ru": {
    "byHand": "Изменено вручную: {reason}"
  }
}
</i18n>
