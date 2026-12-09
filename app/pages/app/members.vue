<script setup lang="ts">
import type { FormError } from '@nuxt/ui'

definePageMeta({ layout: 'app' })

interface MemberRow {
  id: string
  user_id: string
  role: string
  status: string
  invited_email: string | null
  created_at: string
  profile: { display_name: string } | null
}

const { t } = useI18n({ useScope: 'local' })
const supabase = useSupabaseClient()
const toast = useToast()
const { formatDate } = useLocaleDate()
const { profile, company } = useAccount()

useHead({ title: () => t('title') })

const members = ref<MemberRow[]>([])
const inviteState = reactive({ email: '' })
const isInviting = ref(false)
const resendingId = ref<string | null>(null)
const memberToRevoke = ref<MemberRow | null>(null)
const isRevoking = ref(false)
const isRevokeOpen = computed({
  get: () => memberToRevoke.value !== null,
  set: (isOpen) => {
    if (!isOpen) {
      memberToRevoke.value = null
    }
  },
})

function memberName(member: MemberRow): string {
  return member.profile?.display_name || member.invited_email || ''
}

function validateInvite(values: Partial<typeof inviteState>): FormError[] {
  return isValidEmail((values.email ?? '').trim()) ? [] : [{ name: 'email', message: t('validation.email') }]
}

async function loadMembers() {
  if (!company.value) {
    return
  }
  const { data, error } = await supabase
    .from('company_members')
    .select('id, user_id, role, status, invited_email, created_at, profile:profiles!company_members_user_id_fkey(display_name)')
    .eq('company_id', company.value.id)
    .order('created_at')
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  members.value = data
}

async function sendInvite(email: string): Promise<boolean> {
  try {
    const { data: { session } } = await supabase.auth.getSession()
    const result = await $fetch('/api/members/invite', {
      method: 'POST',
      body: { email },
      headers: { Authorization: `Bearer ${session?.access_token ?? ''}` },
    })
    const messageKey = result.outcome === 'added' ? 'addedToast' : 'invitedToast'
    toast.add({ title: t(messageKey, { email }), color: 'success' })
    await loadMembers()
    return true
  }
  catch (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return false
  }
}

async function onInvite() {
  isInviting.value = true
  const wasSent = await sendInvite(inviteState.email.trim().toLowerCase())
  isInviting.value = false
  if (wasSent) {
    inviteState.email = ''
  }
}

async function resend(member: MemberRow) {
  if (!member.invited_email) {
    return
  }
  resendingId.value = member.id
  await sendInvite(member.invited_email)
  resendingId.value = null
}

async function confirmRevoke() {
  if (!memberToRevoke.value) {
    return
  }
  isRevoking.value = true
  const { error } = await supabase.rpc('revoke_member', { p_member_id: memberToRevoke.value.id })
  isRevoking.value = false
  if (error) {
    toast.add({ title: t(errorKey(error)), color: 'error' })
    return
  }
  memberToRevoke.value = null
  toast.add({ title: t('revokedToast'), color: 'success' })
  await loadMembers()
}

onMounted(loadMembers)
</script>

<template>
  <div class="space-y-6">
    <h1 class="text-2xl font-semibold">{{ t('title') }}</h1>

    <ul class="divide-y divide-[var(--line)] rounded-lg border border-[var(--line)] bg-white">
      <li v-for="member in members" :key="member.id" class="space-y-2 px-4 py-3.5">
        <div class="flex items-start gap-3">
          <div class="min-w-0 flex-1">
            <p class="truncate font-medium">
              {{ memberName(member) }}
              <span v-if="member.user_id === profile?.id" class="font-normal text-[var(--muted)]">({{ t('you') }})</span>
            </p>
            <p v-if="member.invited_email && member.profile?.display_name" class="truncate text-sm text-[var(--muted)]">{{ member.invited_email }}</p>
            <p class="text-sm text-[var(--muted)]">{{ t('since', { date: formatDate(member.created_at) }) }}</p>
          </div>
          <UBadge v-if="member.status === 'invited'" color="warning" variant="subtle">{{ t('statusInvited') }}</UBadge>
          <UBadge v-else-if="member.status === 'revoked'" color="neutral" variant="subtle">{{ t('statusRevoked') }}</UBadge>
          <UBadge v-else color="neutral" variant="outline">
            {{ member.role === 'owner' ? t('roleOwner') : t('roleManager') }}
          </UBadge>
        </div>
        <div v-if="member.role !== 'owner' && member.status !== 'revoked'" class="flex gap-2">
          <UButton
            v-if="member.status === 'invited'"
            size="sm"
            color="neutral"
            variant="outline"
            :loading="resendingId === member.id"
            @click="resend(member)"
          >
            {{ t('resend') }}
          </UButton>
          <UButton size="sm" color="error" variant="soft" @click="memberToRevoke = member">{{ t('revoke') }}</UButton>
        </div>
      </li>
    </ul>

    <section class="space-y-4 rounded-lg border border-[var(--line)] bg-white p-4">
      <div class="space-y-1">
        <h2 class="font-semibold">{{ t('inviteTitle') }}</h2>
        <p class="text-sm leading-relaxed text-[var(--muted)]">{{ t('inviteText') }}</p>
      </div>
      <UForm :state="inviteState" :validate="validateInvite" class="space-y-4" @submit="onInvite">
        <UFormField :label="t('common.email')" name="email">
          <UInput v-model="inviteState.email" type="email" autocomplete="off" inputmode="email" size="lg" class="w-full" />
        </UFormField>
        <UButton type="submit" icon="i-lucide-send" :loading="isInviting">{{ t('invite') }}</UButton>
      </UForm>
    </section>

    <UModal
      v-model:open="isRevokeOpen"
      :title="t('revokeTitle')"
      :description="t('revokeText', { name: memberToRevoke ? memberName(memberToRevoke) : '' })"
    >
      <template #footer>
        <UButton color="neutral" variant="outline" @click="memberToRevoke = null">{{ t('common.cancel') }}</UButton>
        <UButton color="error" :loading="isRevoking" @click="confirmRevoke">{{ t('revoke') }}</UButton>
      </template>
    </UModal>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "Members",
    "inviteTitle": "Invite a partner",
    "inviteText": "They will see and edit everything in the company except settings and members.",
    "invite": "Invite",
    "invitedToast": "Invitation sent to {email}",
    "addedToast": "{email} now has access",
    "you": "you",
    "since": "since {date}",
    "roleOwner": "Owner",
    "roleManager": "Manager",
    "statusInvited": "Invited",
    "statusRevoked": "Access revoked",
    "resend": "Send again",
    "revoke": "Revoke access",
    "revokeTitle": "Revoke access?",
    "revokeText": "{name} will no longer see or change anything in this company.",
    "revokedToast": "Access revoked"
  },
  "th": {
    "title": "สมาชิก",
    "inviteTitle": "เชิญหุ้นส่วน",
    "inviteText": "เขาจะเห็นและแก้ไขทุกอย่างในบริษัทได้ ยกเว้นการตั้งค่าและสมาชิก",
    "invite": "เชิญ",
    "invitedToast": "ส่งคำเชิญไปที่ {email} แล้ว",
    "addedToast": "{email} เข้าถึงได้แล้ว",
    "you": "คุณ",
    "since": "ตั้งแต่ {date}",
    "roleOwner": "เจ้าของ",
    "roleManager": "ผู้จัดการ",
    "statusInvited": "เชิญแล้ว",
    "statusRevoked": "ถูกยกเลิกสิทธิ์",
    "resend": "ส่งอีกครั้ง",
    "revoke": "ยกเลิกสิทธิ์",
    "revokeTitle": "ยกเลิกสิทธิ์การเข้าถึง?",
    "revokeText": "{name} จะไม่เห็นและแก้ไขข้อมูลในบริษัทนี้ได้อีก",
    "revokedToast": "ยกเลิกสิทธิ์แล้ว"
  },
  "ru": {
    "title": "Участники",
    "inviteTitle": "Пригласить партнера",
    "inviteText": "Он будет видеть и менять все в компании, кроме настроек и участников.",
    "invite": "Пригласить",
    "invitedToast": "Приглашение отправлено на {email}",
    "addedToast": "У {email} теперь есть доступ",
    "you": "вы",
    "since": "с {date}",
    "roleOwner": "Владелец",
    "roleManager": "Менеджер",
    "statusInvited": "Приглашен",
    "statusRevoked": "Доступ отозван",
    "resend": "Отправить еще раз",
    "revoke": "Отозвать доступ",
    "revokeTitle": "Отозвать доступ?",
    "revokeText": "{name} больше не сможет ничего видеть и менять в этой компании.",
    "revokedToast": "Доступ отозван"
  }
}
</i18n>
