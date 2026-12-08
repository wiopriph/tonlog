export function useMoney() {
  const { locale, t } = useI18n({ useScope: 'global' })
  const { company } = useAccount()

  const minorUnit = computed(() => company.value?.currency_minor_unit ?? 2)
  const tag = computed(() => locale.value === 'th' ? 'th-TH' : 'en-GB')

  // 370000 -> '฿3,700'; decimals appear only when the amount has them.
  function formatMoney(amountMinor: number): string {
    const divisor = 10 ** minorUnit.value
    return new Intl.NumberFormat(tag.value, {
      style: 'currency',
      currency: company.value?.currency_code ?? 'THB',
      currencyDisplay: 'narrowSymbol',
      minimumFractionDigits: amountMinor % divisor === 0 ? 0 : minorUnit.value,
      maximumFractionDigits: minorUnit.value,
    }).format(amountMinor / divisor)
  }

  function formatLiters(liters: number): string {
    return t('units.liters', { count: new Intl.NumberFormat(tag.value, { maximumFractionDigits: 3 }).format(liters) })
  }

  return { minorUnit, formatMoney, formatLiters }
}
