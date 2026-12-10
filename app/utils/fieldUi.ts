// Text controls inside a field row carry no frame of their own: the row is the frame.
// The library makes input text smaller from the md width; the md class keeps the size of the row.
export const PLAIN_INPUT_UI = { base: 'px-0 text-base ring-0! md:text-base' }
export const PLAIN_TEXTAREA_UI = { base: 'resize-none px-0 text-base ring-0! md:text-base' }
// A short framed field for a number or a time.
export const SHORT_INPUT_UI = { base: 'h-10 text-center text-base tabular-nums md:text-base' }
// The main amount of a form: a large number in a stacked row.
export const AMOUNT_INPUT_UI = { base: 'px-0 py-0 text-[28px] leading-9 font-semibold tabular-nums ring-0! md:text-[28px]' }
// Name tags typed one by one inside a stacked row.
export const TAGS_INPUT_UI = {
  root: 'gap-1.5 p-0',
  item: 'rounded-md bg-[var(--fill)] px-2 py-1 text-sm text-[var(--ink)] ring-0',
  input: 'min-w-24 text-base md:text-base',
}
// A framed field of the sign-in screens: the label stands above it.
export const AUTH_INPUT_UI = { base: 'h-12 rounded-lg text-base md:text-base' }
