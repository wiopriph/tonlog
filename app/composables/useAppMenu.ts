// Sections outside the four main ones: groups on the "More" page of a phone, one list in the side menu of a computer.
export function useAppMenu() {
  const { t } = useI18n({ useScope: 'global' })
  const { isOwner } = useAccount()

  const moreGroups = computed(() => [
    [
      { to: '/app/orders', label: t('menu.orders'), icon: 'i-lucide-clipboard-list' },
      { to: '/app/charges/week', label: t('menu.chargeWeek'), icon: 'i-lucide-receipt-text' },
      { to: '/app/charges', label: t('menu.charges'), icon: 'i-lucide-list' },
    ],
    [
      { to: '/app/payroll', label: t('menu.payroll'), icon: 'i-lucide-calendar-check' },
      { to: '/app/debts', label: t('menu.debts'), icon: 'i-lucide-scale' },
    ],
    [
      { to: '/app/equipment', label: t('menu.equipment'), icon: 'i-lucide-tractor' },
      { to: '/app/employees', label: t('menu.employees'), icon: 'i-lucide-hard-hat' },
      { to: '/app/contacts', label: t('menu.contacts'), icon: 'i-lucide-contact' },
    ],
    [
      ...(isOwner.value ? [{ to: '/app/members', label: t('menu.members'), icon: 'i-lucide-users' }] : []),
      { to: '/app/settings', label: t('menu.settings'), icon: 'i-lucide-settings' },
      { to: '/guide', label: t('menu.guide'), icon: 'i-lucide-book-open' },
    ],
  ])

  const moreLinks = computed(() => moreGroups.value.flat())

  return { moreGroups, moreLinks }
}
