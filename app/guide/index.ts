import { charges } from './articles/charges'
import { contacts } from './articles/contacts'
import { debts } from './articles/debts'
import { expenses } from './articles/expenses'
import { gettingStarted } from './articles/getting-started'
import { home } from './articles/home'
import { machines } from './articles/machines'
import { money } from './articles/money'
import { orders } from './articles/orders'
import { overview } from './articles/overview'
import { payroll } from './articles/payroll'
import { repairs } from './articles/repairs'
import { team } from './articles/team'
import { work } from './articles/work'
import type { GuideArticle, GuideGroup, GuideText } from './types'

export const OVERVIEW_SLUG = 'overview'

// The order of reading: setup, daily entry, clients, money, the result.
export const guideArticles: GuideArticle[] = [
  overview, gettingStarted, machines,
  work, expenses, repairs,
  contacts, orders, charges,
  money, debts, payroll,
  home, team,
]

export const guideGroups: GuideGroup[] = ['start', 'daily', 'clients', 'money', 'result']

export function findGuideArticle(slug: string): GuideArticle | undefined {
  return guideArticles.find(article => article.slug === slug)
}

export function guideText(article: GuideArticle, locale: string): GuideText {
  if (locale === 'th') {
    return article.th
  }
  return locale === 'ru' ? article.ru : article.en
}

// The address without a language code; pages wrap it in sitePath().
export function guideLink(slug: string): string {
  return slug === OVERVIEW_SLUG ? '/guide' : `/guide/${slug}`
}
