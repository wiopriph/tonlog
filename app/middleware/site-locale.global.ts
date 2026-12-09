// On the public site the address decides the language: /th and /ru pages render in their language,
// and a visitor with another language is sent from the plain address to their own one.
export default defineNuxtRouteMiddleware(async (to) => {
  const parsed = parseSitePath(to.path)
  if (!parsed) {
    return
  }

  const { $i18n } = useNuxtApp()
  const isPlainAddress = to.path === parsed.basePath || to.path === `${parsed.basePath}/`

  if (!isPlainAddress) {
    if ($i18n.locale.value !== parsed.locale) {
      await $i18n.setLocale(parsed.locale as typeof $i18n.locale.value)
    }
    return
  }

  if ($i18n.locale.value !== DEFAULT_SITE_LOCALE) {
    return navigateTo({ path: sitePath(parsed.basePath, $i18n.locale.value), query: to.query, hash: to.hash }, { redirectCode: 302 })
  }
})
