export type GuideBlock
  = | { type: 'text', text: string }
    | { type: 'steps', items: string[] }
    | { type: 'list', items: string[] }
    | { type: 'note', text: string }
    | { type: 'example', lines: string[] }
    | { type: 'links', slugs: string[] }

export interface GuideSection {
  heading: string
  blocks: GuideBlock[]
}

export interface GuideText {
  title: string
  summary: string
  sections: GuideSection[]
}

export type GuideGroup = 'start' | 'daily' | 'clients' | 'money' | 'result'

export interface GuideArticle {
  slug: string
  group: GuideGroup
  icon: string
  // The screen of the app this article is about.
  appLink?: string
  en: GuideText
  th: GuideText
  ru: GuideText
}

export const text = (value: string): GuideBlock => ({ type: 'text', text: value })
export const steps = (items: string[]): GuideBlock => ({ type: 'steps', items })
export const list = (items: string[]): GuideBlock => ({ type: 'list', items })
export const note = (value: string): GuideBlock => ({ type: 'note', text: value })
export const example = (lines: string[]): GuideBlock => ({ type: 'example', lines })
export const links = (slugs: string[]): GuideBlock => ({ type: 'links', slugs })
