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
  <div>
    <AppTopBar :title="t('title')" :back-to="origin" />
    <OrderForm :initial-contact-id="initialContactId" @saved="onSaved" />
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
