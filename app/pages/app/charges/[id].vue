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
  <div class="space-y-4">
    <UButton :to="backTo" color="neutral" variant="link" icon="i-lucide-chevron-left" class="px-0">{{ t('common.back') }}</UButton>

    <p v-if="hasLoaded && (!charge || !order)" class="text-[var(--muted)]">{{ t('errors.charge_not_found') }}</p>

    <template v-else-if="charge && order">
      <div>
        <h1 class="text-2xl font-semibold">{{ t('title') }}</h1>
        <p class="text-sm text-[var(--muted)]">
          <NuxtLink :to="backTo" class="underline">{{ order.title }}</NuxtLink>
        </p>
      </div>
      <section class="rounded-lg border border-[var(--line)] bg-white p-4">
        <ChargeForm :order="order" :charge="charge" :machines="machines" @saved="navigateTo(backTo)" @deleted="navigateTo(backTo)" />
      </section>
    </template>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Charge"
  },
  "th": {
    "title": "รายการเรียกเก็บ"
  },
  "ru": {
    "title": "Начисление"
  }
}
</i18n>
