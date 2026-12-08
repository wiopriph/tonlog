<script setup lang="ts">
definePageMeta({ layout: 'app' })

const { t } = useI18n({ useScope: 'local' })
const { isOwner, email, signOut } = useAccount()

useHead({ title: () => t('title') })

const links = computed(() => [
  { to: '/app/orders', label: t('orders'), icon: 'i-lucide-clipboard-list' },
  { to: '/app/charges/week', label: t('chargeWeek'), icon: 'i-lucide-receipt-text' },
  { to: '/app/charges', label: t('charges'), icon: 'i-lucide-list' },
  { to: '/app/payroll', label: t('payroll'), icon: 'i-lucide-calendar-check' },
  { to: '/app/employees', label: t('employees'), icon: 'i-lucide-hard-hat' },
  { to: '/app/equipment', label: t('equipment'), icon: 'i-lucide-tractor' },
  { to: '/app/contacts', label: t('contacts'), icon: 'i-lucide-contact' },
  { to: '/app/debts', label: t('debts'), icon: 'i-lucide-scale' },
  ...(isOwner.value ? [{ to: '/app/members', label: t('members'), icon: 'i-lucide-users' }] : []),
  { to: '/app/settings', label: t('settings'), icon: 'i-lucide-settings' },
])
</script>

<template>
  <div class="space-y-4">
    <h1 class="text-2xl font-semibold">{{ t('title') }}</h1>

    <nav class="divide-y divide-[var(--line)] rounded-lg border border-[var(--line)] bg-white">
      <NuxtLink v-for="link in links" :key="link.to" :to="link.to" class="flex items-center gap-3 px-4 py-3.5 text-[var(--ink)]">
        <UIcon :name="link.icon" class="size-5 text-[var(--muted)]" />
        <span class="flex-1">{{ link.label }}</span>
        <UIcon name="i-lucide-chevron-right" class="size-4 text-[var(--muted)]" />
      </NuxtLink>
    </nav>

    <div class="space-y-2">
      <p class="truncate text-sm text-[var(--muted)]">{{ email }}</p>
      <UButton color="neutral" variant="outline" icon="i-lucide-log-out" @click="signOut">{{ t('common.signOut') }}</UButton>
    </div>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "title": "More",
    "orders": "Orders",
    "chargeWeek": "Charge the week",
    "charges": "Charges",
    "payroll": "Timesheet and salary",
    "employees": "Employees",
    "equipment": "Machines",
    "contacts": "Contacts",
    "debts": "Debts",
    "members": "Members",
    "settings": "Settings"
  },
  "th": {
    "title": "เพิ่มเติม",
    "orders": "ออเดอร์",
    "chargeWeek": "เรียกเก็บประจำสัปดาห์",
    "charges": "รายการเรียกเก็บ",
    "payroll": "ตารางลงเวลาและค่าแรง",
    "employees": "พนักงาน",
    "equipment": "เครื่องจักร",
    "contacts": "ผู้ติดต่อ",
    "debts": "ยอดค้าง",
    "members": "สมาชิก",
    "settings": "การตั้งค่า"
  }
}
</i18n>
