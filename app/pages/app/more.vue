<script setup lang="ts">
definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })
const { email, signOut } = useAccount()
const { moreLinks } = useAppMenu()

useHead({ title: () => t('title') })
</script>

<template>
  <div class="space-y-4">
    <h1 class="text-2xl font-semibold">{{ t('title') }}</h1>

    <nav class="divide-y divide-[var(--line)] rounded-lg border border-[var(--line)] bg-white">
      <NuxtLink v-for="link in moreLinks" :key="link.to" :to="link.to" class="flex items-center gap-3 px-4 py-3.5 text-[var(--ink)]">
        <UIcon :name="link.icon" class="size-5 text-[var(--muted)]" />
        <span class="flex-1">{{ link.label }}</span>
        <UIcon name="i-lucide-chevron-right" class="size-4 text-[var(--muted)]" />
      </NuxtLink>
    </nav>

    <div class="space-y-2">
      <p class="truncate text-sm text-[var(--muted)]">{{ email }}</p>
      <UButton color="neutral" variant="outline" icon="i-lucide-log-out" @click="signOut">{{ t('common.signOut') }}</UButton>
    </div>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "More"
  },
  "th": {
    "title": "เพิ่มเติม"
  },
  "ru": {
    "title": "Еще"
  }
}
</i18n>
