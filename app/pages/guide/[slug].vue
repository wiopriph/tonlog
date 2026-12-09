<script setup lang="ts">
import { findGuideArticle, OVERVIEW_SLUG } from '~/guide'

definePageMeta({ layout: 'guide' })

const route = useRoute()
const { locale } = useI18n({ useScope: 'global' })

const article = computed(() => findGuideArticle(String(route.params.slug)))

if (route.params.slug === OVERVIEW_SLUG) {
  await navigateTo(sitePath('/guide', locale.value), { redirectCode: 301 })
}
else if (!article.value) {
  throw createError({ statusCode: 404, statusMessage: 'Page not found', fatal: true })
}
</script>

<template>
  <GuideArticleView v-if="article" :key="article.slug" :article="article" />
</template>
