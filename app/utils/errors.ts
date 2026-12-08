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
