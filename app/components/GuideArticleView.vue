<script setup lang="ts">
import { findGuideArticle, guideArticles, guideLink, guideText } from '~/guide'
import type { GuideArticle, GuideText } from '~/guide/types'

const props = defineProps<{ article: GuideArticle }>()

const { t, locale } = useI18n({ useScope: 'local' })

function localized(article: GuideArticle): GuideText {
  return guideText(article, locale.value)
}

const content = computed(() => localized(props.article))

function relatedLinks(slugs: string[]) {
  return slugs
    .map(slug => findGuideArticle(slug))
    .filter((article): article is GuideArticle => Boolean(article))
    .map(article => ({ to: sitePath(guideLink(article.slug), locale.value), title: localized(article).title }))
}

const neighbours = computed(() => {
  const index = guideArticles.findIndex(article => article.slug === props.article.slug)
  const previous = guideArticles[index - 1]
  const next = guideArticles[index + 1]
  return {
    previous: previous ? { to: sitePath(guideLink(previous.slug), locale.value), title: localized(previous).title } : null,
    next: next ? { to: sitePath(guideLink(next.slug), locale.value), title: localized(next).title } : null,
  }
})

useSiteSeo({
  title: () => t('pageTitle', { title: content.value.title }),
  description: () => content.value.summary,
  type: 'article',
  schema: () => {
    const address = siteUrl(sitePath(guideLink(props.article.slug), locale.value))
    const guideAddress = siteUrl(sitePath('/guide', locale.value))
    const trail = [
      { name: 'Tonlog', item: siteUrl(sitePath('/', locale.value)) },
      { name: t('guide'), item: guideAddress },
      ...(address === guideAddress ? [] : [{ name: content.value.title, item: address }]),
    ]
    return [
      {
        '@type': 'BreadcrumbList',
        'itemListElement': trail.map((step, index) => ({ '@type': 'ListItem', 'position': index + 1, ...step })),
      },
      {
        '@type': 'TechArticle',
        'headline': content.value.title,
        'description': content.value.summary,
        'inLanguage': locale.value,
        'url': address,
        'image': siteUrl('/og.png'),
        'publisher': { '@type': 'Organization', 'name': 'Tonlog', 'url': SITE_URL },
      },
    ]
  },
})
</script>

<template>
  <article>
    <h1 class="text-3xl leading-tight font-semibold tracking-tight">{{ content.title }}</h1>
    <p class="mt-3 text-lg leading-relaxed text-[var(--muted)]">{{ content.summary }}</p>
    <UButton
      v-if="article.appLink"
      :to="article.appLink"
      class="mt-4"
      color="neutral"
      variant="outline"
      size="sm"
      trailing-icon="i-lucide-arrow-up-right"
    >
      {{ t('openInApp') }}
    </UButton>

    <section v-for="section in content.sections" :key="section.heading" class="mt-9">
      <h2 class="text-xl font-semibold">{{ section.heading }}</h2>
      <template v-for="(block, blockIndex) in section.blocks" :key="blockIndex">
        <p v-if="block.type === 'text'" class="mt-3 leading-relaxed">{{ block.text }}</p>

        <ol v-else-if="block.type === 'steps'" class="mt-3 space-y-2.5">
          <li v-for="(item, itemIndex) in block.items" :key="itemIndex" class="flex gap-3 leading-relaxed">
            <span class="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-[var(--fill)] text-xs font-bold">{{ itemIndex + 1 }}</span>
            <span>{{ item }}</span>
          </li>
        </ol>

        <ul v-else-if="block.type === 'list'" class="mt-3 list-disc space-y-2 pl-5 leading-relaxed marker:text-[var(--faint)]">
          <li v-for="(item, itemIndex) in block.items" :key="itemIndex">{{ item }}</li>
        </ul>

        <p v-else-if="block.type === 'note'" class="mt-4 flex gap-2.5 rounded-[10px] bg-[var(--fill)] px-4 py-3 text-[15px] leading-relaxed">
          <UIcon name="i-lucide-lightbulb" class="mt-1 size-4 shrink-0 text-[var(--muted)]" />
          <span>{{ block.text }}</span>
        </p>

        <div v-else-if="block.type === 'example'" class="mt-4 rounded-[10px] border border-[var(--line)] bg-white px-4 py-3">
          <p class="text-xs font-semibold tracking-wide text-[var(--muted)] uppercase">{{ t('example') }}</p>
          <p v-for="(line, lineIndex) in block.lines" :key="lineIndex" class="mt-1.5 text-[15px] leading-relaxed">{{ line }}</p>
        </div>

        <p v-else-if="block.type === 'links'" class="mt-4 flex flex-wrap gap-2">
          <NuxtLink
            v-for="link in relatedLinks(block.slugs)"
            :key="link.to"
            :to="link.to"
            class="inline-flex items-center gap-1 rounded-full border border-[var(--line)] bg-white px-3 py-1 text-sm text-[var(--ink)] hover:border-[var(--ink)]"
          >
            {{ link.title }}
            <UIcon name="i-lucide-arrow-right" class="size-3.5" />
          </NuxtLink>
        </p>
      </template>
    </section>

    <slot />

    <nav :aria-label="t('pager')" class="mt-12 grid gap-3 border-t border-[var(--line)] pt-6 sm:grid-cols-2">
      <NuxtLink
        v-if="neighbours.previous"
        :to="neighbours.previous.to"
        class="rounded-[10px] border border-[var(--line)] bg-white px-4 py-3 hover:border-[var(--ink)]"
      >
        <span class="block text-xs text-[var(--muted)]">{{ t('previous') }}</span>
        <span class="font-semibold text-[var(--ink)]">{{ neighbours.previous.title }}</span>
      </NuxtLink>
      <NuxtLink
        v-if="neighbours.next"
        :to="neighbours.next.to"
        class="rounded-[10px] border border-[var(--line)] bg-white px-4 py-3 hover:border-[var(--ink)] sm:col-start-2 sm:text-right"
      >
        <span class="block text-xs text-[var(--muted)]">{{ t('next') }}</span>
        <span class="font-semibold text-[var(--ink)]">{{ neighbours.next.title }}</span>
      </NuxtLink>
    </nav>
  </article>
</template>

<i18n lang="json">
{
  "en": {
    "pageTitle": "{title} - Tonlog guide",
    "guide": "Guide",
    "openInApp": "Open in Tonlog",
    "example": "Example",
    "pager": "Other sections",
    "previous": "Previous",
    "next": "Next"
  },
  "th": {
    "pageTitle": "{title} - คู่มือ Tonlog",
    "guide": "คู่มือ",
    "openInApp": "เปิดใน Tonlog",
    "example": "ตัวอย่าง",
    "pager": "หัวข้ออื่น",
    "previous": "ก่อนหน้า",
    "next": "ถัดไป"
  },
  "ru": {
    "pageTitle": "{title} - руководство Tonlog",
    "guide": "Руководство",
    "openInApp": "Открыть в Tonlog",
    "example": "Пример",
    "pager": "Другие разделы",
    "previous": "Назад",
    "next": "Дальше"
  }
}
</i18n>
