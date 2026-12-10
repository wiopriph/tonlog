<script setup lang="ts">
const props = defineProps<{ email: string }>()

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const isPending = ref(false)
const wasSent = ref(false)
const errorMessage = ref('')

async function resend() {
  isPending.value = true
  errorMessage.value = ''
  const { error } = await supabase.auth.resend({ type: 'signup', email: props.email })
  isPending.value = false
  if (error) {
    errorMessage.value = t(errorKey(error))
    return
  }
  wasSent.value = true
}
</script>

<template>
  <div class="space-y-2">
    <UButton block class="h-11 rounded-[10px] text-base" color="neutral" variant="outline" :loading="isPending" :disabled="wasSent" @click="resend">
      {{ wasSent ? t('resent') : t('resend') }}
    </UButton>
    <p v-if="errorMessage" class="text-[13px] text-[var(--danger)]">{{ errorMessage }}</p>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "resend": "Send the link again",
    "resent": "The link was sent again"
  },
  "th": {
    "resend": "ส่งลิงก์อีกครั้ง",
    "resent": "ส่งลิงก์อีกครั้งแล้ว"
  },
  "ru": {
    "resend": "Отправить ссылку еще раз",
    "resent": "Ссылка отправлена еще раз"
  }
}
</i18n>
