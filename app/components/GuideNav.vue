<script setup lang="ts">
import { guideArticles, guideGroups, guideLink, guideText } from '~/guide'

const { t, locale } = useI18n({ useScope: 'local' })
const route = useRoute()

const groups = computed(() => guideGroups.map(group => ({
  key: group,
  label: t(`groups.${group}`),
  items: guideArticles
    .filter(article => article.group === group)
    .map(article => ({
      to: sitePath(guideLink(article.slug), locale.value),
      icon: article.icon,
      title: guideText(article, locale.value).title,
    })),
})))

function isCurrent(to: string): boolean {
  return route.path.replace(/\/$/, '') === to
}
</script>

<template>
  <nav :aria-label="t('label')" class="space-y-5">
    <div v-for="group in groups" :key="group.key">
      <p class="px-3 text-xs font-semibold tracking-wide text-[var(--muted)] uppercase">{{ group.label }}</p>
      <ul class="mt-1.5 space-y-0.5">
        <li v-for="item in group.items" :key="item.to">
          <NuxtLink
            :to="item.to"
            class="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm"
            :class="isCurrent(item.to) ? 'bg-white font-semibold text-[var(--ink)] ring-1 ring-[var(--line)]' : 'text-[var(--muted)] hover:text-[var(--ink)]'"
            :aria-current="isCurrent(item.to) ? 'page' : undefined"
          >
            <UIcon :name="item.icon" class="size-4 shrink-0" />
            {{ item.title }}
          </NuxtLink>
        </li>
      </ul>
    </div>
  </nav>
</template>

<i18n lang="json">
{
  "en": {
    "label": "Guide sections",
    "groups": {
      "start": "Start here",
      "daily": "Every day",
      "clients": "Clients",
      "money": "Money and people",
      "result": "Result and team"
    }
  },
  "th": {
    "label": "หัวข้อของคู่มือ",
    "groups": {
      "start": "เริ่มต้น",
      "daily": "ทุกวัน",
      "clients": "ลูกค้า",
      "money": "เงินและพนักงาน",
      "result": "ผลลัพธ์และทีม"
    }
  },
  "ru": {
    "label": "Разделы руководства",
    "groups": {
      "start": "С чего начать",
      "daily": "Каждый день",
      "clients": "Клиенты",
      "money": "Деньги и люди",
      "result": "Результат и команда"
    }
  }
}
</i18n>
