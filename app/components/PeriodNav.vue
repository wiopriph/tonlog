<script setup lang="ts">
// Week or month switch with arrows in one row; the period itself lives in the page address, see usePeriod.
const { t } = useI18n({ useScope: 'global' })
const { mode, isCurrent, label, previousLink, nextLink, currentLink, modeLink } = usePeriod()
</script>

<template>
  <div>
    <div class="flex h-10 items-center gap-1">
      <div class="flex shrink-0 rounded-lg border border-[var(--line)] bg-white p-0.5 text-[13px]">
        <NuxtLink
          v-for="option in (['week', 'month'] as const)"
          :key="option"
          :to="modeLink(option)"
          replace
          class="rounded-md px-2.5 py-1.5"
          :class="mode === option ? 'bg-[var(--ink)] text-white' : 'text-[var(--muted)]'"
          :aria-current="mode === option ? 'true' : undefined"
        >
          {{ t(`period.${option}`) }}
        </NuxtLink>
      </div>
      <p class="min-w-0 flex-1 truncate text-right text-[15px] font-medium first-letter:uppercase">{{ label }}</p>
      <NuxtLink :to="previousLink" replace class="flex size-9 shrink-0 items-center justify-center text-[var(--ink)]" :aria-label="t('period.previous')">
        <UIcon name="i-lucide-chevron-left" class="size-5" />
      </NuxtLink>
      <NuxtLink v-if="!isCurrent" :to="nextLink" replace class="flex size-9 shrink-0 items-center justify-center text-[var(--ink)]" :aria-label="t('period.next')">
        <UIcon name="i-lucide-chevron-right" class="size-5" />
      </NuxtLink>
      <span v-else class="flex size-9 shrink-0 items-center justify-center text-[var(--faint)]">
        <UIcon name="i-lucide-chevron-right" class="size-5" />
      </span>
    </div>
    <NuxtLink v-if="!isCurrent" :to="currentLink" replace class="flex h-8 items-center justify-end px-2 text-sm text-[var(--ink)] underline decoration-[var(--line)] underline-offset-4">
      {{ mode === 'month' ? t('period.thisMonth') : t('period.thisWeek') }}
    </NuxtLink>
  </div>
</template>
