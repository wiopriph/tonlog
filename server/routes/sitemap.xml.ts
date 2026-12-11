import { guideArticles, guideLink } from '~~/app/guide'

function urlEntry(location: string, alternates: string[] = []): string {
  return ['  <url>', `    <loc>${location}</loc>`, ...alternates, '  </url>'].join('\n')
}

export default defineEventHandler((event) => {
  const localizedPaths = ['/', ...guideArticles.map(article => guideLink(article.slug)), '/privacy', '/terms']
  const entries: string[] = []

  for (const basePath of localizedPaths) {
    const alternates = [
      ...SITE_LOCALES.map(code => `    <xhtml:link rel="alternate" hreflang="${code}" href="${siteUrl(sitePath(basePath, code))}"/>`),
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${siteUrl(basePath)}"/>`,
    ]
    for (const code of SITE_LOCALES) {
      entries.push(urlEntry(siteUrl(sitePath(basePath, code)), alternates))
    }
  }

  setResponseHeader(event, 'content-type', 'application/xml; charset=utf-8')
  setResponseHeader(event, 'cache-control', 'public, max-age=3600')
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...entries,
    '</urlset>',
    '',
  ].join('\n')
})
