<script setup lang="ts">
const { t } = useI18n({ useScope: 'local' })
const route = useRoute()

const isContentsOpen = ref(false)

watch(() => route.path, () => {
  isContentsOpen.value = false
})

</script>

<template>
  <div class="flex min-h-svh flex-col">
    <SiteHeader />

    <div class="mx-auto flex w-full max-w-6xl flex-1 gap-10 px-4 py-6 lg:py-10">
      <aside class="hidden w-60 shrink-0 lg:block">
        <div class="sticky top-24">
          <GuideNav />
        </div>
      </aside>

      <main class="w-full min-w-0 max-w-2xl">
        <div class="mb-6 lg:hidden">
          <UButton
            color="neutral"
            variant="outline"
            icon="i-lucide-list"
            :trailing-icon="isContentsOpen ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
            :aria-expanded="isContentsOpen"
            @click="isContentsOpen = !isContentsOpen"
          >
            {{ t('contents') }}
          </UButton>
          <div v-show="isContentsOpen" class="mt-3 rounded-[10px] border border-[var(--line)] bg-white p-3">
            <GuideNav />
          </div>
        </div>

        <slot />
      </main>
    </div>

    <SiteFooter />
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "contents": "All sections"
  },
  "th": {
    "contents": "หัวข้อทั้งหมด"
  },
  "ru": {
    "contents": "Все разделы"
  }
}
</i18n>
