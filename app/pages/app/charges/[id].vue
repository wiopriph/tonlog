<script setup lang="ts">
import type { Equipment } from '~/utils/equipment'
import type { Charge, Order } from '~/utils/orders'

definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const route = useRoute()

useHead({ title: () => t('title') })

const charge = ref<Charge | null>(null)
const order = ref<Order | null>(null)
const machines = ref<Equipment[]>([])
const hasLoaded = ref(false)

const backTo = computed(() => order.value ? `/app/orders/${order.value.id}` : '/app/orders')

onMounted(async () => {
  const [chargeResult, machinesResult] = await Promise.all([
    supabase.from('charges').select('*').eq('id', String(route.params.id)).maybeSingle(),
    supabase.from('equipment').select('*').order('name'),
  ])
  if (chargeResult.error || machinesResult.error) {
    toast.add({ title: t('errors.unknown'), color: 'error' })
    return
  }
  machines.value = machinesResult.data
  if (chargeResult.data) {
    const { data } = await supabase.from('orders').select('*').eq('id', chargeResult.data.order_id).maybeSingle()
    order.value = data
    charge.value = chargeResult.data
  }
  hasLoaded.value = true
})
</script>

<template>
  <div>
    <AppTopBar :title="t('title')" :back-to="backTo" />

    <p v-if="hasLoaded && (!charge || !order)" class="px-1 pt-3 text-[var(--muted)]">{{ t('errors.charge_not_found') }}</p>

    <template v-else-if="charge && order">
      <NuxtLink :to="`/app/orders/${order.id}`" class="mb-2 flex min-h-12 items-center gap-2 rounded-[10px] border border-[var(--line)] bg-white px-3 text-[var(--ink)]">
        <span class="w-[92px] shrink-0 text-sm text-[var(--muted)]">{{ t('order') }}</span>
        <span class="min-w-0 flex-1 truncate">{{ order.title }}</span>
        <UIcon name="i-lucide-chevron-right" class="size-[18px] shrink-0 text-[var(--faint)]" />
      </NuxtLink>
      <ChargeForm :order="order" :charge="charge" :machines="machines" @saved="navigateTo(backTo)" @deleted="navigateTo(backTo)" />
    </template>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Charge",
    "order": "Order"
  },
  "th": {
    "title": "รายการเรียกเก็บ",
    "order": "ออเดอร์"
  },
  "ru": {
    "title": "Начисление",
    "order": "Заказ"
  }
}
</i18n>
