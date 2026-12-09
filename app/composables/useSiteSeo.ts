import type { MaybeRefOrGetter } from 'vue'

const OG_LOCALES: Record<string, string> = { en: 'en_US', th: 'th_TH', ru: 'ru_RU' }

interface SiteSeoOptions {
  title: MaybeRefOrGetter<string>
  description: MaybeRefOrGetter<string>
  type?: 'website' | 'article'
  // Structured data for search engines, as schema.org objects without '@context'.
  schema?: MaybeRefOrGetter<Record<string, unknown>[]>
}

// Title, description, canonical address, language versions and link preview of a public page.
export function useSiteSeo(options: SiteSeoOptions) {
  const route = useRoute()
  const { locale } = useI18n({ useScope: 'global' })

  const parsed = computed(() => parseSitePath(route.path))
  // A page with one address for every language is written in English.
  const pageLocale = computed(() => parsed.value ? locale.value : DEFAULT_SITE_LOCALE)
  const canonical = computed(() => siteUrl(parsed.value ? sitePath(parsed.value.basePath, pageLocale.value) : route.path))
  const image = siteUrl('/og.png')

  useSeoMeta({
    title: options.title,
    description: options.description,
    ogTitle: options.title,
    ogDescription: options.description,
    ogUrl: canonical,
    ogType: options.type ?? 'website',
    ogSiteName: 'Tonlog',
    ogLocale: () => OG_LOCALES[pageLocale.value] ?? OG_LOCALES.en,
    ogImage: image,
    ogImageWidth: 1200,
    ogImageHeight: 630,
    ogImageAlt: 'Tonlog',
    twitterCard: 'summary_large_image',
    twitterTitle: options.title,
    twitterDescription: options.description,
    twitterImage: image,
  })

  useHead({
    htmlAttrs: { lang: pageLocale },
    link: computed(() => {
      const canonicalLink = { rel: 'canonical' as const, href: canonical.value }
      const basePath = parsed.value?.basePath
      if (!basePath) {
        return [canonicalLink]
      }
      return [
        canonicalLink,
        ...SITE_LOCALES.map(code => ({ rel: 'alternate' as const, hreflang: code, href: siteUrl(sitePath(basePath, code)) })),
        { rel: 'alternate' as const, hreflang: 'x-default', href: siteUrl(basePath) },
      ]
    }),
    script: computed(() => {
      const items = toValue(options.schema) ?? []
      if (!items.length) {
        return []
      }
      return [{ type: 'application/ld+json', innerHTML: JSON.stringify({ '@context': 'https://schema.org', '@graph': items }) }]
    }),
  })
}
