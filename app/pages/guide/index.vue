<script setup lang="ts">
import { findGuideArticle, guideArticles, guideLink, guideText, OVERVIEW_SLUG } from '~/guide'
import type { GuideArticle } from '~/guide/types'

definePageMeta({ layout: 'guide' })

const { t, locale } = useI18n({ useScope: 'local' })

const overview = findGuideArticle(OVERVIEW_SLUG) as GuideArticle

const cards = computed(() => guideArticles
  .filter(article => article.slug !== OVERVIEW_SLUG)
  .map((article) => {
    const content = guideText(article, locale.value)
    return { to: sitePath(guideLink(article.slug), locale.value), icon: article.icon, title: content.title, summary: content.summary }
  }))
</script>

<template>
  <GuideArticleView :article="overview">
    <section class="mt-10">
      <h2 class="text-xl font-semibold">{{ t('allSections') }}</h2>
      <ul class="mt-4 grid gap-3 sm:grid-cols-2">
        <li v-for="card in cards" :key="card.to">
          <NuxtLink :to="card.to" class="flex h-full gap-3 rounded-[10px] border border-[var(--line)] bg-white p-4 hover:border-[var(--ink)]">
            <UIcon :name="card.icon" class="mt-0.5 size-5 shrink-0 text-[var(--muted)]" />
            <span>
              <span class="block font-semibold text-[var(--ink)]">{{ card.title }}</span>
              <span class="mt-1 block text-sm leading-relaxed text-[var(--muted)]">{{ card.summary }}</span>
            </span>
          </NuxtLink>
        </li>
      </ul>
    </section>
  </GuideArticleView>
</template>

<i18n lang="json">
{
  "en": {
    "allSections": "Every section in detail"
  },
  "th": {
    "allSections": "ทุกหัวข้อโดยละเอียด"
  },
  "ru": {
    "allSections": "Все разделы подробно"
  }
}
</i18n>
