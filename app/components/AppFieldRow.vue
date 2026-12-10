<script setup lang="ts">
// One row of a form block: a short label on the left, the control after it. Rows sit in a block that draws the lines between them.
defineProps<{ label: string, name?: string, isStacked?: boolean }>()

// The row with an error gets a red frame; the block lines stay as they are.
const ERROR_FRAME = 'has-[[data-slot=error]]:shadow-[inset_0_0_0_1px_var(--danger)]'

const ROW_UI = {
  root: `flex min-h-12 items-center gap-2 px-3 py-1 text-base ${ERROR_FRAME}`,
  wrapper: 'w-[92px] shrink-0',
  label: 'text-sm font-normal text-[var(--muted)]',
  container: 'mt-0 min-w-0 flex-1',
  error: 'mt-0 pb-1 text-[13px] text-[var(--danger)]',
}
// A label too long for the left column, or a control of several lines, goes above the control.
const STACKED_UI = {
  root: `px-3 py-2 text-base ${ERROR_FRAME}`,
  label: 'text-[13px] font-normal text-[var(--muted)]',
  container: 'mt-1',
  error: 'mt-1 text-[13px] text-[var(--danger)]',
}
</script>

<template>
  <UFormField :name="name" :label="label" :ui="isStacked ? STACKED_UI : ROW_UI">
    <slot />
  </UFormField>
</template>
