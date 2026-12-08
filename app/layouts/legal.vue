<template>
  <div class="min-h-svh flex flex-col">
    <header class="border-b border-[var(--line)]">
      <div class="mx-auto flex h-20 w-full max-w-3xl items-center px-5">
        <NuxtLink to="/" aria-label="Tonlog home" class="text-[var(--ink)]">
          <BrandLogo />
        </NuxtLink>
      </div>
    </header>

    <main class="legal mx-auto w-full max-w-3xl flex-1 px-5 py-10">
      <slot />
    </main>

    <footer class="border-t border-[var(--line)]">
      <div class="mx-auto flex w-full max-w-3xl flex-wrap gap-x-5 gap-y-2 px-5 py-6 text-sm text-[var(--muted)]">
        <span>© {{ new Date().getFullYear() }} Tonlog</span>
        <NuxtLink to="/privacy" class="underline">Privacy Policy</NuxtLink>
        <NuxtLink to="/terms" class="underline">Terms of Service</NuxtLink>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.legal :deep(h1) { font-size: 30px; line-height: 1.2; font-weight: 600; letter-spacing: -0.5px; margin: 0 0 8px; }
.legal :deep(h2) { font-size: 19px; line-height: 1.3; font-weight: 600; margin: 36px 0 10px; }
.legal :deep(p), .legal :deep(li) { font-size: 16px; line-height: 1.7; }
.legal :deep(p) { margin: 0 0 14px; }
.legal :deep(ul) { list-style: disc; padding-left: 22px; margin: 0 0 14px; }
.legal :deep(li) { margin-bottom: 6px; }
.legal :deep(a) { text-decoration: underline; }
.legal :deep(.updated) { color: var(--muted); font-size: 14px; margin-bottom: 28px; }
</style>
