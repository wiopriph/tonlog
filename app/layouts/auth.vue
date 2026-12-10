<script setup lang="ts">
// The sign-in screens wear the cabinet theme: the same colors, font and buttons.
useHead({ htmlAttrs: { class: 'app-ui' } })
if (import.meta.client) {
  document.documentElement.classList.add('app-ui')
}
</script>

<template>
  <div class="flex min-h-svh flex-col items-center px-3 py-8">
    <NuxtLink to="/" aria-label="Tonlog" class="mb-8 text-[var(--ink)]">
      <BrandLogo />
    </NuxtLink>
    <main class="w-full max-w-sm rounded-[10px] border border-[var(--line)] bg-white p-5">
      <slot />
    </main>
    <LocaleSwitch class="mt-6" />
  </div>
</template>
