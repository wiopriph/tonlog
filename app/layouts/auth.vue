<template>
  <div class="min-h-svh flex flex-col items-center px-5 py-10">
    <NuxtLink to="/" aria-label="Tonlog" class="mb-8 text-[var(--ink)]">
      <BrandLogo />
    </NuxtLink>
    <main class="w-full max-w-sm rounded-lg border border-[var(--line)] bg-white p-6">
      <slot />
    </main>
    <LocaleSwitch class="mt-6" />
  </div>
</template>
