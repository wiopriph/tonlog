// Public pages that also live under a language code: /th, /ru/guide, /th/guide/orders.
const LOCALIZED_PAGE_PATHS = ['/', '/guide', '/guide/:slug()', '/privacy', '/terms']
const PREFIXED_LOCALES = ['th', 'ru']

export default defineNuxtConfig({
  compatibilityDate: '2026-10-24',
  modules: ['@nuxt/ui', '@nuxtjs/supabase', '@nuxtjs/i18n'],
  css: ['~/assets/css/main.css'],
  devtools: { enabled: false },
  // Fixed port: local Supabase builds email links from site_url in supabase/config.toml.
  devServer: { port: 3010 },
  ui: { fonts: false },
  colorMode: { preference: 'light' },
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'Tonlog — Equipment work and finances, in one place',
      meta: [
        { name: 'description', content: 'Track jobs, repairs, fuel, and finances in one place. Tonlog helps heavy equipment owners understand what each machine earns.' },
        { name: 'theme-color', content: '#f6f5f0' },
        { name: 'mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-title', content: 'Tonlog' },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'manifest', href: '/manifest.webmanifest' },
        { rel: 'apple-touch-icon', href: '/icons/apple-touch-icon.png' },
      ],
    },
  },
  // The app and auth screens run in the browser only; data access is guarded by RLS.
  routeRules: {
    '/app/**': { ssr: false, headers: { 'X-Robots-Tag': 'noindex' } },
    '/auth/**': { ssr: false, headers: { 'X-Robots-Tag': 'noindex' } },
  },
  supabase: {
    // Redirects are handled by app/middleware/account.global.ts.
    redirect: false,
    // Session lives in localStorage: auth cookies are several KB and overflow the request header limit.
    useSsrCookies: false,
    clientOptions: { auth: { flowType: 'pkce' } },
  },
  hooks: {
    'pages:extend'(pages) {
      const localizedPages = pages.filter(page => LOCALIZED_PAGE_PATHS.includes(page.path))
      for (const page of localizedPages) {
        for (const code of PREFIXED_LOCALES) {
          pages.push({ ...page, name: `${code}-${page.name}`, path: page.path === '/' ? `/${code}` : `/${code}${page.path}` })
        }
      }
    },
  },
  i18n: {
    strategy: 'no_prefix',
    defaultLocale: 'en',
    locales: [
      { code: 'en', language: 'en-US', name: 'English', file: 'en.json' },
      { code: 'th', language: 'th-TH', name: 'ไทย', file: 'th.json' },
      { code: 'ru', language: 'ru-RU', name: 'Русский', file: 'ru.json' },
    ],
    detectBrowserLanguage: { useCookie: true, cookieKey: 'tonlog_locale', fallbackLocale: 'en' },
  },
  nitro: {
    preset: 'cloudflare_module',
    cloudflare: {
      nodeCompat: true,
      // Keep wrangler.jsonc as the single deployment configuration, including D1.
      deployConfig: false,
    },
  },
})
