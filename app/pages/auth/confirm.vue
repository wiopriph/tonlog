<script setup lang="ts">
import type { EmailOtpType } from '@supabase/supabase-js'

definePageMeta({ layout: 'auth' })

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const route = useRoute()

useHead({ title: () => t('confirming') })

const OAUTH_WAIT_MS = 8000
const hasFailed = ref(false)

function queryValue(name: string): string {
  const value = route.query[name]
  return typeof value === 'string' ? value : ''
}

// The OAuth code is exchanged by the Supabase client on startup; wait for the resulting session.
async function waitForSession(): Promise<boolean> {
  const { data } = await supabase.auth.getSession()
  if (data.session) {
    return true
  }
  return new Promise((resolve) => {
    const timer = setTimeout(() => finish(false), OAUTH_WAIT_MS)
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        finish(true)
      }
    })
    function finish(hasSession: boolean) {
      clearTimeout(timer)
      listener.subscription.unsubscribe()
      resolve(hasSession)
    }
  })
}

onMounted(async () => {
  const tokenHash = queryValue('token_hash')
  const type = queryValue('type')

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: type as EmailOtpType })
    if (error) {
      hasFailed.value = true
      return
    }
    // Invited users and password resets still have to choose a password.
    const shouldSetPassword = type === 'invite' || type === 'recovery'
    await navigateTo(shouldSetPassword ? '/auth/reset-password' : '/app', { replace: true })
    return
  }

  if (queryValue('error') || !(await waitForSession())) {
    hasFailed.value = true
    return
  }
  await navigateTo('/app', { replace: true })
})
</script>

<template>
  <div v-if="hasFailed" class="space-y-4">
    <h1 class="text-xl font-semibold">{{ t('failedTitle') }}</h1>
    <p class="text-sm leading-relaxed">{{ t('failedText') }}</p>
    <UButton block class="h-12 rounded-[10px] text-base font-semibold" to="/auth/login">{{ t('backToLogin') }}</UButton>
  </div>
  <div v-else class="flex items-center justify-center gap-3 py-6 text-sm text-[var(--muted)]">
    <UIcon name="i-lucide-loader-circle" class="size-5 animate-spin" />
    {{ t('confirming') }}
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "confirming": "Confirming...",
    "failedTitle": "This link did not work",
    "failedText": "It may have expired or been used already. Request a new one.",
    "backToLogin": "Back to sign in"
  },
  "th": {
    "confirming": "กำลังยืนยัน...",
    "failedTitle": "ลิงก์นี้ใช้ไม่ได้",
    "failedText": "ลิงก์อาจหมดอายุหรือถูกใช้ไปแล้ว กรุณาขอลิงก์ใหม่",
    "backToLogin": "กลับไปหน้าเข้าสู่ระบบ"
  },
  "ru": {
    "confirming": "Подтверждаем...",
    "failedTitle": "Эта ссылка не сработала",
    "failedText": "Возможно, срок ее действия истек или ее уже использовали. Запросите новую.",
    "backToLogin": "Назад ко входу"
  }
}
</i18n>
