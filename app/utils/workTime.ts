import type { Json } from '~/types/database.types'

// A type alias, not an interface, so the value is assignable to the generated Json type.
export type WorkInterval = {
  start: string
  end: string | null
}

export const DAY_MINUTES = 1440

// Accepts what people type from a chat message: '8.40', '0840', '840', '13', '8:40'. '24:00' only as an end.
export function parseTimeInput(text: string, isEnd = false): string | null {
  const trimmed = text.trim()
  const separated = trimmed.match(/^(\d{1,2})\s*[:.,\s]\s*(\d{1,2})$/)
  let hours: number
  let minutes: number
  if (separated) {
    hours = Number(separated[1])
    minutes = Number(separated[2])
  }
  else if (/^\d{1,2}$/.test(trimmed)) {
    hours = Number(trimmed)
    minutes = 0
  }
  else if (/^\d{3,4}$/.test(trimmed)) {
    hours = Number(trimmed.slice(0, -2))
    minutes = Number(trimmed.slice(-2))
  }
  else {
    return null
  }
  const isMidnightEnd = isEnd && hours === 24 && minutes === 0
  if (!isMidnightEnd && (hours > 23 || minutes > 59)) {
    return null
  }
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

export function timeToMinutes(value: string): number {
  const [hours = '0', minutes = '0'] = value.split(':')
  return Number(hours) * 60 + Number(minutes)
}

export function intervalsMinutes(intervals: WorkInterval[]): number {
  return intervals.reduce((total, interval) => {
    return interval.end ? total + timeToMinutes(interval.end) - timeToMinutes(interval.start) : total
  }, 0)
}

export function hasOverlap(first: WorkInterval[], second: WorkInterval[]): boolean {
  return first.some(left => second.some((right) => {
    if (!left.end || !right.end) {
      return false
    }
    return timeToMinutes(left.start) < timeToMinutes(right.end) && timeToMinutes(right.start) < timeToMinutes(left.end)
  }))
}

export function readIntervals(value: Json): WorkInterval[] {
  if (!Array.isArray(value)) {
    return []
  }
  return value.flatMap((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item) || typeof item.start !== 'string') {
      return []
    }
    return [{ start: item.start, end: typeof item.end === 'string' ? item.end : null }]
  })
}

// 170 -> '2:50', the compact form for table cells.
export function formatClock(minutes: number): string {
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`
}
