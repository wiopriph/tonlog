const KNOWN_ERROR_CODES = [
  'invalid_credentials',
  'email_not_confirmed',
  'weak_password',
  'same_password',
  'over_email_send_rate_limit',
  'over_request_rate_limit',
  'otp_expired',
  'provider_disabled',
  'not_authenticated',
  'already_has_company',
  'invalid_time_zone',
  'not_owner',
  'invalid_email',
  'cannot_invite_self',
  'user_has_company',
  'already_member',
  'member_not_found',
  'invite_failed',
  'invalid_aliases',
  'equipment_not_found',
  'work_date_in_future',
  'invalid_intervals',
  'intervals_overlap',
  'incomplete_work_entry',
  'invalid_work_entry',
  'day_minutes_exceeded',
  'contact_exists',
  'contact_not_found',
  'repair_not_found',
  'expense_not_found',
  'date_in_future',
  'invalid_repair_dates',
  'expense_amount_required',
  'fuel_liters_required',
  'contact_required_for_unpaid',
  'expense_has_payments',
  'invalid_attachment',
  'too_many_attachments',
  'currency_locked',
  'payment_not_found',
  'payment_party_required',
  'payment_before_start',
  'expense_already_paid',
  'payment_expense_mismatch',
  'start_date_required',
  'start_after_payments',
  'employee_exists',
  'employee_not_found',
  'daily_rate_required',
  'timesheet_amount_required',
  'timesheet_note_required',
  'invalid_week',
  'order_not_found',
  'order_in_use',
  'invalid_order_dates',
  'invalid_order_rates',
  'charge_not_found',
  'invalid_charge',
  'charge_equipment_required',
  'invalid_charge_period',
  'charge_rate_required',
  'charge_quantity_required',
  'charge_amount_required',
  'charge_reason_required',
  'work_entry_not_chargeable',
  'work_entry_charged',
  'payment_order_mismatch',
]

interface ErrorLike {
  code?: unknown
  message?: unknown
  statusMessage?: unknown
  data?: unknown
}

// Auth errors carry a code, database functions raise the code as the message, server routes use statusMessage.
export function errorKey(error: unknown): string {
  const source = (error ?? {}) as ErrorLike
  const nested = (source.data ?? {}) as ErrorLike
  const candidates = [source.code, source.message, source.statusMessage, nested.statusMessage, nested.message]
  const match = candidates.find(candidate => typeof candidate === 'string' && KNOWN_ERROR_CODES.includes(candidate))
  return `errors.${match ?? 'unknown'}`
}

// File problems found in the browser carry their own translation key as the message.
export function attachmentErrorKey(error: unknown): string {
  const message = (error as ErrorLike | null)?.message
  return typeof message === 'string' && message.startsWith('attachments.') ? message : errorKey(error)
}
