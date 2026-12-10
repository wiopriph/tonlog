<script setup lang="ts">
import type { FormError } from '@nuxt/ui'

definePageMeta({ layout: 'auth' })

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()

// With a session (after an email link) the user chooses a password; without one they request the link.
const hasSession = ref(false)
const isReady = ref(false)
const isSubmitting = ref(false)
const isEmailSent = ref(false)
const errorMessage = ref('')
const state = reactive({ email: '', password: '' })

useHead({ title: () => hasSession.value ? t('newPasswordTitle') : t('resetTitle') })

onMounted(async () => {
  const { data } = await supabase.auth.getSession()
  hasSession.value = Boolean(data.session)
  isReady.value = true
})

function validate(values: Partial<typeof state>): FormError[] {
  if (hasSession.value) {
    return (values.password ?? '').length < PASSWORD_MIN_LENGTH
      ? [{ name: 'password', message: t('validation.passwordMin') }]
      : []
  }
  return isValidEmail((values.email ?? '').trim())
    ? []
    : [{ name: 'email', message: t('validation.email') }]
}

async function onSubmit() {
  isSubmitting.value = true
  errorMessage.value = ''
  const { error } = hasSession.value
    ? await supabase.auth.updateUser({ password: state.password })
    : await supabase.auth.resetPasswordForEmail(state.email.trim())
  isSubmitting.value = false
  if (error) {
    errorMessage.value = t(errorKey(error))
    return
  }
  if (hasSession.value) {
    await navigateTo('/app')
    return
  }
  isEmailSent.value = true
}
</script>

<template>
  <div v-if="isReady" class="space-y-5">
    <template v-if="isEmailSent">
      <h1 class="text-xl font-semibold">{{ t('sentTitle') }}</h1>
      <p class="text-sm leading-relaxed">{{ t('sentText', { email: state.email.trim() }) }}</p>
    </template>

    <template v-else>
      <h1 class="text-xl font-semibold">{{ hasSession ? t('newPasswordTitle') : t('resetTitle') }}</h1>
      <p class="text-sm leading-relaxed text-[var(--muted)]">{{ hasSession ? t('newPasswordText') : t('resetText') }}</p>

      <UAlert v-if="errorMessage" color="error" variant="soft" :title="errorMessage" />

      <UForm :state="state" :validate="validate" class="space-y-4" @submit="onSubmit">
        <UFormField v-if="hasSession" :label="t('newPassword')" name="password" :hint="t('passwordHint')">
          <UInput v-model="state.password" type="password" autocomplete="new-password" class="w-full" :ui="AUTH_INPUT_UI" />
        </UFormField>
        <UFormField v-else :label="t('common.email')" name="email">
          <UInput v-model="state.email" type="email" autocomplete="email" inputmode="email" class="w-full" :ui="AUTH_INPUT_UI" />
        </UFormField>
        <UButton type="submit" block class="h-12 rounded-[10px] text-base font-semibold" :loading="isSubmitting">
          {{ hasSession ? t('savePassword') : t('sendLink') }}
        </UButton>
      </UForm>
    </template>

    <p v-if="!hasSession" class="text-center text-sm">
      <NuxtLink to="/auth/login" class="underline">{{ t('backToLogin') }}</NuxtLink>
    </p>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "resetTitle": "Reset password",
    "resetText": "Enter your email and we will send you a link to choose a new password.",
    "sendLink": "Send link",
    "sentTitle": "Check your email",
    "sentText": "If an account exists for {email}, a reset link is on its way.",
    "newPasswordTitle": "Choose a password",
    "newPasswordText": "You will use it to sign in next time.",
    "newPassword": "New password",
    "savePassword": "Save password",
    "passwordHint": "At least 8 characters",
    "backToLogin": "Back to sign in"
  },
  "th": {
    "resetTitle": "รีเซ็ตรหัสผ่าน",
    "resetText": "กรอกอีเมล แล้วเราจะส่งลิงก์สำหรับตั้งรหัสผ่านใหม่ให้",
    "sendLink": "ส่งลิงก์",
    "sentTitle": "ตรวจสอบอีเมลของคุณ",
    "sentText": "หากมีบัญชีสำหรับ {email} ลิงก์รีเซ็ตกำลังถูกส่งไป",
    "newPasswordTitle": "ตั้งรหัสผ่าน",
    "newPasswordText": "คุณจะใช้รหัสนี้เข้าสู่ระบบครั้งต่อไป",
    "newPassword": "รหัสผ่านใหม่",
    "savePassword": "บันทึกรหัสผ่าน",
    "passwordHint": "อย่างน้อย 8 ตัวอักษร",
    "backToLogin": "กลับไปหน้าเข้าสู่ระบบ"
  },
  "ru": {
    "resetTitle": "Сброс пароля",
    "resetText": "Введите email, и мы отправим ссылку для выбора нового пароля.",
    "sendLink": "Отправить ссылку",
    "sentTitle": "Проверьте почту",
    "sentText": "Если для {email} есть аккаунт, ссылка для сброса уже в пути.",
    "newPasswordTitle": "Придумайте пароль",
    "newPasswordText": "С ним вы будете входить в следующий раз.",
    "newPassword": "Новый пароль",
    "savePassword": "Сохранить пароль",
    "passwordHint": "Не меньше 8 символов",
    "backToLogin": "Назад ко входу"
  }
}
</i18n>
