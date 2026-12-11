<template>
  <div class="min-h-svh flex flex-col">
    <SiteHeader />

    <main class="legal mx-auto w-full max-w-3xl flex-1 px-4 py-10">
      <slot />
    </main>

    <SiteFooter />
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
.legal :deep(.translation-note) { margin: -8px 0 28px; padding: 12px 16px; border-radius: 10px; background: var(--fill); font-size: 14px; line-height: 1.6; }
</style>
