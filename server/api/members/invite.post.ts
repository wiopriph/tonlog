import { createClient } from '@supabase/supabase-js'
import { serverSupabaseServiceRole } from '#supabase/server'
import type { Database } from '~~/app/types/database.types'

const INVITE_ERRORS = ['not_owner', 'invalid_email', 'cannot_invite_self', 'user_has_company', 'already_member']

export default defineEventHandler(async (event) => {
  // The session is not in cookies, so the browser sends its access token explicitly.
  const authorization = getHeader(event, 'authorization') ?? ''
  const accessToken = authorization.startsWith('Bearer ') ? authorization.slice('Bearer '.length).trim() : ''
  if (!accessToken) {
    throw createError({ statusCode: 401, statusMessage: 'not_authenticated' })
  }

  const { url, key } = useRuntimeConfig(event).public.supabase
  const client = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  })
  const { data: claimsData } = await client.auth.getClaims(accessToken)
  const userId = claimsData?.claims.sub
  if (!userId) {
    throw createError({ statusCode: 401, statusMessage: 'not_authenticated' })
  }

  const body = await readBody(event)
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (!email) {
    throw createError({ statusCode: 400, statusMessage: 'invalid_email' })
  }

  // Runs as the caller: the database checks ownership and adds an already registered user right away.
  const { data: outcome, error } = await client.rpc('invite_member', { p_email: email })
  if (error) {
    const isKnown = INVITE_ERRORS.includes(error.message)
    throw createError({ statusCode: isKnown ? 400 : 500, statusMessage: isKnown ? error.message : 'invite_failed' })
  }
  if (outcome === 'added') {
    return { outcome: 'added' as const }
  }

  const admin = serverSupabaseServiceRole(event)
  const { data: invited, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email)
  if (inviteError || !invited.user) {
    console.error('Invitation email failed', inviteError?.code)
    throw createError({ statusCode: 502, statusMessage: 'invite_failed' })
  }

  const { error: attachError } = await admin.rpc('attach_invited_member', {
    p_owner_id: userId,
    p_user_id: invited.user.id,
    p_email: email,
  })
  if (attachError) {
    const isKnown = INVITE_ERRORS.includes(attachError.message)
    throw createError({ statusCode: isKnown ? 400 : 500, statusMessage: isKnown ? attachError.message : 'invite_failed' })
  }

  return { outcome: 'invited' as const }
})
