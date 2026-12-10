import type { Database } from '~/types/database.types'
import type { WorkEntry } from '~/utils/equipment'

type Tables = Database['public']['Tables']
export type Order = Tables['orders']['Row']
export type Charge = Tables['charges']['Row']
export type OrderRate = Tables['order_rates']['Row']

export const PRICING_METHODS = ['hourly', 'daily', 'weekly', 'per_trip', 'fixed'] as const
export type PricingMethod = typeof PRICING_METHODS[number]
export const FIXED_METHOD: PricingMethod = 'fixed'
// A machine of an order is paid by what it does; a fixed price belongs to the whole order.
export const MACHINE_PRICING_METHODS = PRICING_METHODS.filter(method => method !== FIXED_METHOD)

export const ROUNDING_STEPS = [0, 15, 30, 60] as const
export const DEFAULT_ROUNDING_STEP = 30

// A paid week is six working days.
const WEEK_DAYS = 6

// One row of the order_balances view; a negative balance is an advance from the client.
export interface OrderBalance {
  order_id: string
  contact_id: string
  charged_minor: number
  received_minor: number
  balance_minor: number
  uncharged_count: number
}

export interface Pricing {
  method: PricingMethod
  unitPriceMinor: number | null
}

// The machine's own rate in the order, or the method and rate of the order itself.
// A fixed price order has no rates by machine.
export function pricingFor(order: Order, rates: OrderRate[], equipmentId: string | null | undefined): Pricing {
  const rate = order.pricing_method === FIXED_METHOD
    ? undefined
    : rates.find(item => item.order_id === order.id && item.equipment_id === equipmentId)
  const source = rate ?? order
  return { method: source.pricing_method as PricingMethod, unitPriceMinor: source.unit_price_minor }
}

export type ChargeableEntry = Pick<WorkEntry, 'id' | 'work_date' | 'kind' | 'net_minutes' | 'trip_count'>

export interface ChargeCalculation {
  quantity: number
  amountMinor: number
}

export function roundQuantity(quantity: number): number {
  return Math.round(quantity * 1000) / 1000
}

// Time is charged by the hour, trips by the trip; days, weeks and a fixed price take any work.
export function fitsMethod(entry: Pick<WorkEntry, 'kind'>, method: string): boolean {
  if (method === 'hourly') {
    return entry.kind === 'time'
  }
  return method === 'per_trip' ? entry.kind === 'trips' : true
}

// The same rules as charge_calculation in the database, which has the last word when a charge is saved.
// The amount comes from the exact fraction: 2 days of a 12 000 week are 4 000, not 0.333 x 12 000.
export function calculateCharge(method: string, entries: ChargeableEntry[], unitPriceMinor: number, roundingStep: number): ChargeCalculation {
  const minutesByDate = new Map<string, number>()
  let trips = 0
  for (const entry of entries) {
    minutesByDate.set(entry.work_date, (minutesByDate.get(entry.work_date) ?? 0) + (entry.net_minutes ?? 0))
    trips += entry.trip_count ?? 0
  }
  const dates = minutesByDate.size
  if (method === 'hourly') {
    let minutes = 0
    for (const dayMinutes of minutesByDate.values()) {
      minutes += roundingStep > 0 ? Math.ceil(dayMinutes / roundingStep) * roundingStep : dayMinutes
    }
    return { quantity: roundQuantity(minutes / 60), amountMinor: Math.round(minutes * unitPriceMinor / 60) }
  }
  if (method === 'daily') {
    return { quantity: dates, amountMinor: dates * unitPriceMinor }
  }
  if (method === 'weekly') {
    return { quantity: roundQuantity(dates / WEEK_DAYS), amountMinor: Math.round(dates * unitPriceMinor / WEEK_DAYS) }
  }
  if (method === 'per_trip') {
    return { quantity: trips, amountMinor: trips * unitPriceMinor }
  }
  return { quantity: 1, amountMinor: 0 }
}

// '1.5', '0,333', '12' -> a positive number with up to three decimals. Null when the text is not one.
export function parseQuantityInput(text: string): number | null {
  const cleaned = text.trim().replace(',', '.')
  if (!/^\d{1,9}(\.\d{0,3})?$/.test(cleaned)) {
    return null
  }
  const quantity = Number(cleaned)
  return quantity > 0 ? quantity : null
}

export function sumCharges(charges: Pick<Charge, 'amount_minor' | 'needs_review'>[]): number {
  return charges.reduce((total, charge) => total + (charge.needs_review ? 0 : charge.amount_minor), 0)
}
