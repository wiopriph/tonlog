<script setup lang="ts">
definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })
const { isOwner } = useAccount()

useHead({ title: () => t('title') })
</script>

<template>
  <div class="space-y-4">
    <h1 class="text-2xl font-semibold">{{ t('title') }}</h1>

    <section class="rounded-lg border border-[var(--line)] bg-white p-4">
      <h2 class="font-semibold">{{ t('readyTitle') }}</h2>
      <p class="mt-1 text-sm leading-relaxed text-[var(--muted)]">{{ t('readyText') }}</p>
    </section>

    <section v-if="isOwner" class="rounded-lg border border-[var(--line)] bg-white p-4">
      <h2 class="font-semibold">{{ t('inviteTitle') }}</h2>
      <p class="mt-1 text-sm leading-relaxed text-[var(--muted)]">{{ t('inviteText') }}</p>
      <UButton to="/app/members" class="mt-3" icon="i-lucide-user-plus">{{ t('inviteAction') }}</UButton>
    </section>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Home",
    "readyTitle": "Your company is ready",
    "readyText": "Work, expenses and money will appear here as soon as these sections are released.",
    "inviteTitle": "Work together",
    "inviteText": "Invite your partner so you both see the same numbers.",
    "inviteAction": "Invite partner"
  },
  "th": {
    "title": "หน้าหลัก",
    "readyTitle": "บริษัทของคุณพร้อมแล้ว",
    "readyText": "งาน ค่าใช้จ่าย และเงินจะแสดงที่นี่เมื่อส่วนเหล่านี้เปิดใช้งาน",
    "inviteTitle": "ทำงานร่วมกัน",
    "inviteText": "เชิญหุ้นส่วนของคุณ เพื่อให้ทั้งสองคนเห็นตัวเลขเดียวกัน",
    "inviteAction": "เชิญหุ้นส่วน"
  }
}
</i18n>
