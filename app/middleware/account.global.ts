export default defineNuxtRouteMiddleware(async (to) => {
  const isAppRoute = to.path === '/app' || to.path.startsWith('/app/')
  const isGuestRoute = to.path === '/auth/login' || to.path === '/auth/signup'
  if (import.meta.server || (!isAppRoute && !isGuestRoute)) {
    return
  }

  const { load, company, isOwner } = useAccount()
  const hasSession = await load()

  if (isGuestRoute) {
    return hasSession ? navigateTo('/app') : undefined
  }
  if (!hasSession) {
    return navigateTo('/auth/login')
  }
  if (!company.value && to.path !== '/app/setup') {
    return navigateTo('/app/setup')
  }
  if (company.value && to.path === '/app/setup') {
    return navigateTo('/app')
  }
  if (to.path === '/app/members' && !isOwner.value) {
    return navigateTo('/app')
  }
})
