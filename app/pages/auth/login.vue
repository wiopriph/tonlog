<script setup lang="ts">
import type { FormError } from '@nuxt/ui'

definePageMeta({ layout: 'auth' })

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()

useHead({ title: () => t('title') })

const state = reactive({ email: '', password: '' })
const isSubmitting = ref(false)
const isUnconfirmed = ref(false)
const errorMessage = ref('')

function validate(values: Partial<typeof state>): FormError[] {
  const errors: FormError[] = []
  if (!isValidEmail((values.email ?? '').trim())) {
    errors.push({ name: 'email', message: t('validation.email') })
  }
  if (!values.password) {
    errors.push({ name: 'password', message: t('validation.required') })
  }
  return errors
}

async function onSubmit() {
  isSubmitting.value = true
  isUnconfirmed.value = false
  errorMessage.value = ''
  const { error } = await supabase.auth.signInWithPassword({ email: state.email.trim(), password: state.password })
  isSubmitting.value = false
  if (error?.code === 'email_not_confirmed') {
    isUnconfirmed.value = true
    return
  }
  if (error) {
    errorMessage.value = t(errorKey(error))
    return
  }
  await navigateTo('/app')
}
</script>

<template>
  <div class="space-y-5">
    <h1 class="text-xl font-semibold">{{ t('title') }}</h1>

    <UAlert v-if="errorMessage" color="error" variant="soft" :title="errorMessage" />
    <div v-if="isUnconfirmed" class="space-y-3">
      <UAlert color="neutral" variant="subtle" :title="t('notConfirmed')" />
      <ResendConfirmation :email="state.email.trim()" />
    </div>

    <UForm :state="state" :validate="validate" class="space-y-4" @submit="onSubmit">
      <UFormField :label="t('common.email')" name="email">
        <UInput v-model="state.email" type="email" autocomplete="email" inputmode="email" class="w-full" :ui="AUTH_INPUT_UI" />
      </UFormField>
      <UFormField :label="t('common.password')" name="password">
        <UInput v-model="state.password" type="password" autocomplete="current-password" class="w-full" :ui="AUTH_INPUT_UI" />
      </UFormField>
      <UButton type="submit" block class="h-12 rounded-[10px] text-base font-semibold" :loading="isSubmitting">{{ t('signIn') }}</UButton>
    </UForm>

    <USeparator :label="t('common.or')" />
    <GoogleButton @error="errorMessage = $event" />

    <div class="space-y-2 text-center text-sm">
      <p><NuxtLink to="/auth/reset-password" class="underline">{{ t('forgotPassword') }}</NuxtLink></p>
      <p class="text-[var(--muted)]">
        {{ t('noAccount') }}
        <NuxtLink to="/auth/signup" class="text-[var(--ink)] underline">{{ t('signUp') }}</NuxtLink>
      </p>
    </div>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Sign in",
    "signIn": "Sign in",
    "forgotPassword": "Forgot password?",
    "noAccount": "No account yet?",
    "signUp": "Create account",
    "notConfirmed": "This email is not confirmed yet. Open the link we sent you, or request a new one."
  },
  "th": {
    "title": "เข้าสู่ระบบ",
    "signIn": "เข้าสู่ระบบ",
    "forgotPassword": "ลืมรหัสผ่าน?",
    "noAccount": "ยังไม่มีบัญชี?",
    "signUp": "สร้างบัญชี",
    "notConfirmed": "อีเมลนี้ยังไม่ได้ยืนยัน เปิดลิงก์ที่เราส่งให้ หรือขอลิงก์ใหม่"
  },
  "ru": {
    "title": "Вход",
    "signIn": "Войти",
    "forgotPassword": "Забыли пароль?",
    "noAccount": "Еще нет аккаунта?",
    "signUp": "Создать аккаунт",
    "notConfirmed": "Этот email еще не подтвержден. Откройте ссылку, которую мы отправили, или запросите новую."
  }
}
</i18n>
