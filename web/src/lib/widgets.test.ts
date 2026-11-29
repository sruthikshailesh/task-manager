import { describe, expect, it } from 'vitest'
import {
  completionPercent,
  countByPriority,
  countByStatus,
  createdPerDay,
  dueSoon,
  overdueCount,
} from './widgets'
import type { Task } from '../types/task'

const TODAY = new Date(2026, 10, 29) // Sunday 29 November 2026, local midnight

function makeTask(overrides: Partial<Task> & { id: string }): Task {
  return {
    user_id: 'user-1',
    title: 'Untitled',
    description: '',
    status: 'todo',
    priority: 'medium',
    due_date: null,
    created_at: '2026-11-29T09:00:00.000Z',
    updated_at: '2026-11-29T09:00:00.000Z',
    ...overrides,
  } as Task
}

describe('countByPriority', () => {
  it('returns zeros for no tasks', () => {
    expect(countByPriority([])).toEqual({ high: 0, medium: 0, low: 0 })
  })

  it('counts each priority', () => {
    const tasks = [
      makeTask({ id: '1', priority: 'high' }),
      makeTask({ id: '2', priority: 'high' }),
      makeTask({ id: '3', priority: 'medium' }),
      makeTask({ id: '4', priority: 'low' }),
    ]
    expect(countByPriority(tasks)).toEqual({ high: 2, medium: 1, low: 1 })
  })
})

describe('countByStatus', () => {
  it('returns zeros for no tasks', () => {
    expect(countByStatus([])).toEqual({ todo: 0, in_progress: 0, done: 0 })
  })

  it('counts each status', () => {
    const tasks = [
      makeTask({ id: '1', status: 'todo' }),
      makeTask({ id: '2', status: 'in_progress' }),
      makeTask({ id: '3', status: 'done' }),
      makeTask({ id: '4', status: 'done' }),
    ]
    expect(countByStatus(tasks)).toEqual({ todo: 1, in_progress: 1, done: 2 })
  })
})

describe('completionPercent', () => {
  it('returns 0 for no tasks', () => {
    expect(completionPercent([])).toBe(0)
  })

  it('rounds to the nearest whole percent', () => {
    const tasks = [
      makeTask({ id: '1', status: 'done' }),
      makeTask({ id: '2', status: 'todo' }),
      makeTask({ id: '3', status: 'todo' }),
    ]
    expect(completionPercent(tasks)).toBe(33)
  })

  it('reaches 100 when everything is done', () => {
    const tasks = [
      makeTask({ id: '1', status: 'done' }),
      makeTask({ id: '2', status: 'done' }),
    ]
    expect(completionPercent(tasks)).toBe(100)
  })
})

describe('dueSoon', () => {
  const tasks = [
    makeTask({ id: 'overdue', due_date: '2026-11-20' }),
    makeTask({ id: 'today', due_date: '2026-11-29' }),
    makeTask({ id: 'in-window', due_date: '2026-12-04' }),
    makeTask({ id: 'edge', due_date: '2026-12-06' }),
    makeTask({ id: 'too-far', due_date: '2026-12-07' }),
    makeTask({ id: 'no-date' }),
    makeTask({ id: 'done', due_date: '2026-11-28', status: 'done' }),
  ]

  it('keeps overdue and the next 7 days, sorted soonest first', () => {
    const result = dueSoon(tasks, TODAY, 10)
    expect(result.map((task) => task.id)).toEqual(['overdue', 'today', 'in-window', 'edge'])
  })

  it('respects the limit', () => {
    expect(dueSoon(tasks, TODAY, 2).map((task) => task.id)).toEqual(['overdue', 'today'])
  })

  it('returns an empty list for no tasks', () => {
    expect(dueSoon([], TODAY, 5)).toEqual([])
  })
})

describe('overdueCount', () => {
  it('counts only past, not-done tasks', () => {
    const tasks = [
      makeTask({ id: 'past', due_date: '2026-11-28' }),
      makeTask({ id: 'older', due_date: '2026-10-01' }),
      makeTask({ id: 'today', due_date: '2026-11-29' }),
      makeTask({ id: 'future', due_date: '2026-12-02' }),
      makeTask({ id: 'done-past', due_date: '2026-11-01', status: 'done' }),
      makeTask({ id: 'no-date' }),
    ]
    expect(overdueCount(tasks, TODAY)).toBe(2)
    expect(overdueCount([], TODAY)).toBe(0)
  })
})

describe('createdPerDay', () => {
  it('returns one entry per day, oldest first', () => {
    const result = createdPerDay([], TODAY, 7)
    expect(result).toHaveLength(7)
    expect(result.map((entry) => entry.count)).toEqual([0, 0, 0, 0, 0, 0, 0])
    expect(result[0].label).toBe(
      new Date(2026, 10, 23).toLocaleDateString(undefined, { weekday: 'short' }),
    )
    expect(result[6].label).toBe(TODAY.toLocaleDateString(undefined, { weekday: 'short' }))
  })

  it('buckets tasks by their created_at day', () => {
    const tasks = [
      makeTask({ id: 'a', created_at: new Date(2026, 10, 24, 8).toISOString() }),
      makeTask({ id: 'b', created_at: new Date(2026, 10, 24, 18).toISOString() }),
      makeTask({ id: 'c', created_at: new Date(2026, 10, 29, 7).toISOString() }),
      // Outside the window, so it is not counted.
      makeTask({ id: 'old', created_at: new Date(2026, 9, 1, 12).toISOString() }),
    ]
    const result = createdPerDay(tasks, TODAY, 7)
    expect(result.map((entry) => entry.count)).toEqual([0, 2, 0, 0, 0, 0, 1])
  })
})
