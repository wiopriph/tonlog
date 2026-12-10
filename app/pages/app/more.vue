<script setup lang="ts">
definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })
const { company, email, signOut } = useAccount()
const { moreGroups } = useAppMenu()

useHead({ title: () => t('title') })
</script>

<template>
  <div>
    <AppTopBar :title="t('title')" />

    <div class="px-1 pb-3">
      <p class="truncate text-lg font-semibold">{{ company?.name }}</p>
      <p class="truncate text-[13px] text-[var(--muted)]">{{ email }}</p>
    </div>

    <div class="space-y-2">
      <nav v-for="(group, groupIndex) in moreGroups" :key="groupIndex" class="divide-y divide-[var(--line)] overflow-hidden rounded-[10px] border border-[var(--line)] bg-white">
        <NuxtLink v-for="link in group" :key="link.to" :to="link.to" class="flex min-h-12 items-center gap-3 px-3 text-[var(--ink)]">
          <UIcon :name="link.icon" class="size-5 shrink-0 text-[var(--muted)]" />
          <span class="min-w-0 flex-1 truncate">{{ link.label }}</span>
          <UIcon name="i-lucide-chevron-right" class="size-[18px] shrink-0 text-[var(--muted)]" />
        </NuxtLink>
      </nav>

      <button type="button" class="flex h-12 w-full items-center justify-center gap-2 rounded-[10px] border border-[var(--line)] bg-white font-semibold" @click="signOut">
        <UIcon name="i-lucide-log-out" class="size-5" />
        {{ t('common.signOut') }}
      </button>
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
