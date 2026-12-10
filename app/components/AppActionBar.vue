<script setup lang="ts">
// The save bar of a form: fixed to the bottom on a phone, under the form on a computer.
// The top slot is a line over the buttons, like the total of what is chosen.
useActionBar().register()
</script>

<template>
  <div class="fixed inset-x-0 bottom-0 z-10 border-t border-[var(--line)] bg-[var(--paper)] px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] lg:static lg:mt-4 lg:border-0 lg:bg-transparent lg:p-0">
    <div v-if="$slots.top" class="mx-auto w-full max-w-2xl px-1 pb-2">
      <slot name="top" />
    </div>
    <div class="mx-auto flex w-full max-w-2xl gap-2 *:h-12 *:flex-1 *:justify-center *:rounded-[10px] *:text-base *:font-semibold lg:*:flex-none lg:*:px-6">
      <slot />
    </div>
  </div>
</template>
