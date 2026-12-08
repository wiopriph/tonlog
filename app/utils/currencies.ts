export interface CurrencyOption {
  code: string
  minorUnit: number
}

// Short list kept in code on purpose; minor unit follows ISO 4217.
export const CURRENCIES: CurrencyOption[] = [
  { code: 'THB', minorUnit: 2 },
  { code: 'USD', minorUnit: 2 },
  { code: 'EUR', minorUnit: 2 },
  { code: 'RUB', minorUnit: 2 },
  { code: 'GBP', minorUnit: 2 },
  { code: 'CNY', minorUnit: 2 },
  { code: 'JPY', minorUnit: 0 },
  { code: 'SGD', minorUnit: 2 },
  { code: 'MYR', minorUnit: 2 },
  { code: 'VND', minorUnit: 0 },
  { code: 'IDR', minorUnit: 2 },
  { code: 'LAK', minorUnit: 2 },
  { code: 'KHR', minorUnit: 2 },
]

export function findCurrency(code: string): CurrencyOption | undefined {
  return CURRENCIES.find(currency => currency.code === code)
}
