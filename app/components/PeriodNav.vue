<script setup lang="ts">
// Week or month switch with arrows; the period itself lives in the page address, see usePeriod.
const { t } = useI18n({ useScope: 'global' })
const { mode, isCurrent, label, previousLink, nextLink, currentLink, modeLink } = usePeriod()
</script>

<template>
  <div class="space-y-2">
    <div class="flex rounded-lg border border-[var(--line)] bg-white p-1 text-sm">
      <NuxtLink
        v-for="option in (['week', 'month'] as const)"
        :key="option"
        :to="modeLink(option)"
        replace
        class="flex-1 rounded-md py-1.5 text-center"
        :class="mode === option ? 'bg-[var(--ink)] font-medium text-white' : 'text-[var(--muted)]'"
        :aria-current="mode === option ? 'true' : undefined"
      >
        {{ t(`period.${option}`) }}
      </NuxtLink>
    </div>
    <div class="flex items-center gap-2">
      <UButton :to="previousLink" replace color="neutral" variant="outline" icon="i-lucide-chevron-left" :aria-label="t('period.previous')" />
      <p class="flex-1 text-center font-medium">{{ label }}</p>
      <UButton
        :to="nextLink"
        replace
        color="neutral"
        variant="outline"
        icon="i-lucide-chevron-right"
        :disabled="isCurrent"
        :aria-label="t('period.next')"
      />
    </div>
    <UButton v-if="!isCurrent" :to="currentLink" replace color="neutral" variant="link" class="px-0">
      {{ mode === 'month' ? t('period.thisMonth') : t('period.thisWeek') }}
    </UButton>
  </div>
</template>
