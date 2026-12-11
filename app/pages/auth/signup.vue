<script setup lang="ts">
import type { FormError } from '@nuxt/ui'

definePageMeta({ layout: 'auth' })

const { t } = useI18n({ useScope: 'local' })
const { locale } = useI18n({ useScope: 'global' })
const supabase = useSupabaseClient()

useHead({ title: () => t('title') })

const state = reactive({ name: '', email: '', password: '' })
const isSubmitting = ref(false)
const isEmailSent = ref(false)
const errorMessage = ref('')

function validate(values: Partial<typeof state>): FormError[] {
  const errors: FormError[] = []
  const name = (values.name ?? '').trim()
  if (!name) {
    errors.push({ name: 'name', message: t('validation.required') })
  }
  else if (name.length > 80) {
    errors.push({ name: 'name', message: t('validation.tooLong') })
  }
  if (!isValidEmail((values.email ?? '').trim())) {
    errors.push({ name: 'email', message: t('validation.email') })
  }
  if ((values.password ?? '').length < PASSWORD_MIN_LENGTH) {
    errors.push({ name: 'password', message: t('validation.passwordMin') })
  }
  return errors
}

async function onSubmit() {
  isSubmitting.value = true
  errorMessage.value = ''
  const { data, error } = await supabase.auth.signUp({
    email: state.email.trim(),
    password: state.password,
    options: { data: { display_name: state.name.trim() } },
  })
  isSubmitting.value = false
  if (error) {
    errorMessage.value = t(errorKey(error))
    return
  }
  // A session right away means email confirmation is switched off for this project.
  if (data.session) {
    await navigateTo('/app')
    return
  }
  isEmailSent.value = true
}
</script>

<template>
  <div v-if="isEmailSent" class="space-y-4">
    <h1 class="text-xl font-semibold">{{ t('checkEmailTitle') }}</h1>
    <p class="text-sm leading-relaxed">{{ t('checkEmailText', { email: state.email.trim() }) }}</p>
    <ResendConfirmation :email="state.email.trim()" />
    <p class="text-center text-sm">
      <NuxtLink to="/auth/login" class="underline">{{ t('backToLogin') }}</NuxtLink>
    </p>
  </div>

  <div v-else class="space-y-5">
    <h1 class="text-xl font-semibold">{{ t('title') }}</h1>

    <UAlert v-if="errorMessage" color="error" variant="soft" :title="errorMessage" />

    <UForm :state="state" :validate="validate" class="space-y-4" @submit="onSubmit">
      <UFormField :label="t('common.name')" name="name">
        <UInput v-model="state.name" autocomplete="name" class="w-full" :ui="AUTH_INPUT_UI" />
      </UFormField>
      <UFormField :label="t('common.email')" name="email">
        <UInput v-model="state.email" type="email" autocomplete="email" inputmode="email" class="w-full" :ui="AUTH_INPUT_UI" />
      </UFormField>
      <UFormField :label="t('common.password')" name="password" :hint="t('passwordHint')">
        <UInput v-model="state.password" type="password" autocomplete="new-password" class="w-full" :ui="AUTH_INPUT_UI" />
      </UFormField>
      <UButton type="submit" block class="h-12 rounded-[10px] text-base font-semibold" :loading="isSubmitting">{{ t('signUp') }}</UButton>
    </UForm>

    <USeparator :label="t('common.or')" />
    <GoogleButton @error="errorMessage = $event" />

    <i18n-t keypath="agreement" tag="p" class="text-center text-xs leading-relaxed text-[var(--muted)]" scope="parent">
      <template #terms>
        <NuxtLink :to="sitePath('/terms', locale)" class="underline">{{ t('terms') }}</NuxtLink>
      </template>
      <template #privacy>
        <NuxtLink :to="sitePath('/privacy', locale)" class="underline">{{ t('privacy') }}</NuxtLink>
      </template>
    </i18n-t>

    <p class="text-center text-sm text-[var(--muted)]">
      {{ t('haveAccount') }}
      <NuxtLink to="/auth/login" class="text-[var(--ink)] underline">{{ t('signIn') }}</NuxtLink>
    </p>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Create account",
    "signUp": "Create account",
    "passwordHint": "At least 8 characters",
    "checkEmailTitle": "Check your email",
    "checkEmailText": "We sent a confirmation link to {email}. Open it to finish creating your account.",
    "haveAccount": "Already have an account?",
    "signIn": "Sign in",
    "backToLogin": "Back to sign in",
    "agreement": "By creating an account you agree to the {terms} and the {privacy}.",
    "terms": "Terms of Service",
    "privacy": "Privacy Policy"
  },
  "th": {
    "title": "สร้างบัญชี",
    "signUp": "สร้างบัญชี",
    "passwordHint": "อย่างน้อย 8 ตัวอักษร",
    "checkEmailTitle": "ตรวจสอบอีเมลของคุณ",
    "checkEmailText": "เราส่งลิงก์ยืนยันไปที่ {email} แล้ว เปิดลิงก์เพื่อสร้างบัญชีให้เสร็จ",
    "haveAccount": "มีบัญชีอยู่แล้ว?",
    "signIn": "เข้าสู่ระบบ",
    "backToLogin": "กลับไปหน้าเข้าสู่ระบบ",
    "agreement": "เมื่อสร้างบัญชี ถือว่าคุณยอมรับ{terms}และ{privacy}",
    "terms": "ข้อกำหนดการใช้งาน",
    "privacy": "นโยบายความเป็นส่วนตัว"
  },
  "ru": {
    "title": "Создать аккаунт",
    "signUp": "Создать аккаунт",
    "passwordHint": "Не меньше 8 символов",
    "checkEmailTitle": "Проверьте почту",
    "checkEmailText": "Мы отправили ссылку для подтверждения на {email}. Откройте ее, чтобы завершить создание аккаунта.",
    "haveAccount": "Уже есть аккаунт?",
    "signIn": "Войти",
    "backToLogin": "Назад ко входу",
    "agreement": "Создавая аккаунт, вы принимаете {terms} и {privacy}.",
    "terms": "Условия использования",
    "privacy": "Политику конфиденциальности"
  }
}
</i18n>
