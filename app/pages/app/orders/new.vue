<script setup lang="ts">
import type { Order } from '~/utils/orders'

definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })
const route = useRoute()

useHead({ title: () => t('title') })

const initialContactId = typeof route.query.contact === 'string' && route.query.contact ? route.query.contact : undefined
const origin = initialContactId ? `/app/contacts/${initialContactId}` : '/app/orders'

function onSaved(order: Order) {
  navigateTo(`/app/orders/${order.id}`)
}
</script>

<template>
  <div class="space-y-4">
    <UButton :to="origin" color="neutral" variant="link" icon="i-lucide-chevron-left" class="px-0">{{ t('common.back') }}</UButton>
    <h1 class="text-2xl font-semibold">{{ t('title') }}</h1>
    <section class="rounded-lg border border-[var(--line)] bg-white p-4">
      <OrderForm :initial-contact-id="initialContactId" @saved="onSaved" />
    </section>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "New order"
  },
  "th": {
    "title": "ออเดอร์ใหม่"
  },
  "ru": {
    "title": "Новый заказ"
  }
}
</i18n>
