// Money is kept in minor units of the company currency; text never goes through floating point.
const MAX_AMOUNT_MINOR = 999_999_999_999

// '3,700', '3700.5', '3 700,50' -> minor units. Null when the text is not a positive amount.
export function parseAmountInput(text: string, minorUnit: number): number | null {
  const [whole, fraction] = splitDecimal(text)
  if (whole === null || fraction.length > minorUnit) {
    return null
  }
  const amountMinor = Number(whole + fraction.padEnd(minorUnit, '0'))
  return amountMinor > 0 && amountMinor <= MAX_AMOUNT_MINOR ? amountMinor : null
}

export function amountInputText(amountMinor: number | null | undefined, minorUnit: number): string {
  if (!amountMinor) {
    return ''
  }
  const digits = String(amountMinor).padStart(minorUnit + 1, '0')
  const whole = digits.slice(0, digits.length - minorUnit)
  const fraction = minorUnit > 0 ? digits.slice(-minorUnit).replace(/0+$/, '') : ''
  return fraction ? `${whole}.${fraction}` : whole
}

// Liters with up to three decimals. Null when the text is not a positive number.
export function parseLitersInput(text: string): number | null {
  const [whole, fraction] = splitDecimal(text)
  if (whole === null || fraction.length > 3 || whole.length > 9) {
    return null
  }
  const liters = Number(`${whole}.${fraction || '0'}`)
  return liters > 0 ? liters : null
}

// A comma is a thousands separator in '3,700' and '1,250,000.50', and a decimal mark in '37,5'.
function splitDecimal(text: string): [string | null, string] {
  let cleaned = text.replace(/\s/g, '')
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(cleaned)) {
    cleaned = cleaned.replace(/,/g, '')
  }
  cleaned = cleaned.replace(',', '.')
  const match = /^(\d+)(?:\.(\d*))?$/.exec(cleaned)
  return match ? [match[1] ?? null, match[2] ?? ''] : [null, '']
}
