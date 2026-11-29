import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { daysUntil, formatDaysLeft, parseDueDate } from './dates'

describe('parseDueDate', () => {
  it('parses a YYYY-MM-DD date as local midnight', () => {
    const date = parseDueDate('2026-12-08')
    expect(date.getFullYear()).toBe(2026)
    expect(date.getMonth()).toBe(11) // December
    expect(date.getDate()).toBe(8)
    expect(date.getHours()).toBe(0)
    expect(date.getMinutes()).toBe(0)
  })
})

describe('daysUntil', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    // Fixed "today": 28 November 2026, 12:00 local time.
    vi.setSystemTime(new Date(2026, 10, 28, 12, 0, 0))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('returns -1 for yesterday', () => {
    expect(daysUntil('2026-11-27')).toBe(-1)
  })

  it('returns 0 for today', () => {
    expect(daysUntil('2026-11-28')).toBe(0)
  })

  it('returns 5 for five days ahead', () => {
    expect(daysUntil('2026-12-03')).toBe(5)
  })
})

describe('formatDaysLeft', () => {
  it('uses the documented strings', () => {
    expect(formatDaysLeft(0)).toBe('Due today')
    expect(formatDaysLeft(1)).toBe('1 day left')
    expect(formatDaysLeft(5)).toBe('5 days left')
    expect(formatDaysLeft(-1)).toBe('1 day overdue')
    expect(formatDaysLeft(-3)).toBe('3 days overdue')
  })
})
