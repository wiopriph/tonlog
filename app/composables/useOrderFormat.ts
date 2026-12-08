import type { Order } from '~/utils/orders'

export function useOrderFormat() {
  const { t, locale } = useI18n({ useScope: 'global' })
  const { formatMoney } = useMoney()

  // '฿1,000 per hour'; the method alone while the price is not agreed.
  function formatRate(method: string, unitPriceMinor: number | null): string {
    return unitPriceMinor ? t(`pricingRates.${method}`, { amount: formatMoney(unitPriceMinor) }) : t(`pricingMethods.${method}`)
  }

  // '1.5 h', '0.333 week', '12 trips'.
  function formatQuantity(method: string, quantity: number): string {
    const count = new Intl.NumberFormat(locale.value === 'th' ? 'th-TH' : 'en-GB', { maximumFractionDigits: 3 }).format(quantity)
    return t(`pricingQuantities.${method}`, { count }, quantity)
  }

  function orderSummary(order: Order): string {
    return [order.place, formatRate(order.pricing_method, order.unit_price_minor)].filter(Boolean).join(' · ')
  }

  return { formatRate, formatQuantity, orderSummary }
}
