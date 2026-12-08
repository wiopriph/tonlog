import type { Database } from '~/types/database.types'

type Tables = Database['public']['Tables']
export type Profile = Tables['profiles']['Row']
export type Company = Tables['companies']['Row']
export type Membership = Tables['company_members']['Row']

const REFRESH_AFTER_MS = 5 * 60 * 1000

export function useAccount() {
  const supabase = useSupabaseClient()
  const profile = useState<Profile | null>('account-profile', () => null)
  const membership = useState<Membership | null>('account-membership', () => null)
  const company = useState<Company | null>('account-company', () => null)
  const email = useState<string | null>('account-email', () => null)
  const loadedUserId = useState<string | null>('account-user-id', () => null)
  const loadedAt = useState<number>('account-loaded-at', () => 0)

  const isOwner = computed(() => membership.value?.role === 'owner')

  function reset() {
    profile.value = null
    membership.value = null
    company.value = null
    email.value = null
    loadedUserId.value = null
    loadedAt.value = 0
  }

  function fail(error: unknown): never {
    console.error(error)
    throw createError({ statusCode: 503, statusMessage: 'Unable to load your account. Please try again.', fatal: true })
  }

  async function fetchMembership(userId: string) {
    const { data, error } = await supabase
      .from('company_members')
      .select('*')
      .eq('user_id', userId)
      .neq('status', 'revoked')
      .maybeSingle()
    if (error) {
      fail(error)
    }
    return data
  }

  // Returns false when there is no session.
  async function load(options: { shouldForce?: boolean } = {}): Promise<boolean> {
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) {
      reset()
      return false
    }

    const userId = session.user.id
    const isFresh = loadedUserId.value === userId && Date.now() - loadedAt.value < REFRESH_AFTER_MS
    if (isFresh && !options.shouldForce) {
      return true
    }

    const profileResult = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
    if (profileResult.error) {
      fail(profileResult.error)
    }

    let currentMembership = await fetchMembership(userId)
    if (currentMembership?.status === 'invited') {
      const { error } = await supabase.rpc('accept_invitation')
      if (error) {
        fail(error)
      }
      currentMembership = await fetchMembership(userId)
    }

    let currentCompany: Company | null = null
    if (currentMembership?.status === 'active') {
      const companyResult = await supabase.from('companies').select('*').eq('id', currentMembership.company_id).maybeSingle()
      if (companyResult.error) {
        fail(companyResult.error)
      }
      currentCompany = companyResult.data
    }

    profile.value = profileResult.data
    membership.value = currentCompany ? currentMembership : null
    company.value = currentCompany
    email.value = session.user.email ?? null
    loadedUserId.value = userId
    loadedAt.value = Date.now()
    return true
  }

  async function signOut() {
    await supabase.auth.signOut()
    reset()
    await navigateTo('/auth/login')
  }

  return { profile, membership, company, email, isOwner, load, reset, signOut }
}
