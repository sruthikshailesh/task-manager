import { describe, expect, it } from 'vitest'
import { DEFAULT_QUERY, applyTaskQuery, countActiveFilters, type TaskQuery } from './taskFilters'
import type { Task } from '../types/task'

function makeTask(overrides: Partial<Task> & { id: string }): Task {
  return {
    user_id: 'user-1',
    title: 'Untitled',
    description: '',
    status: 'todo',
    priority: 'medium',
    due_date: null,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    ...overrides,
  } as Task
}

function makeQuery(patch: Partial<TaskQuery> = {}): TaskQuery {
  return { ...DEFAULT_QUERY, ...patch }
}

describe('applyTaskQuery search', () => {
  const tasks = [
    makeTask({ id: 'a', title: 'Write report', description: 'Quarterly numbers' }),
    makeTask({ id: 'b', title: 'Groceries', description: 'Buy REPORT paper' }),
    makeTask({ id: 'c', title: 'Call plumber', description: 'Leaking tap' }),
  ]

  it('matches title and description case-insensitively', () => {
    const result = applyTaskQuery(tasks, makeQuery({ search: 'report' }))
    expect(result.map((task) => task.id).sort()).toEqual(['a', 'b'])
  })

  it('ignores whitespace-only search', () => {
    const result = applyTaskQuery(tasks, makeQuery({ search: '   \t ' }))
    expect(result).toHaveLength(3)
  })

  it('treats special characters as plain text, not patterns', () => {
    const withLiterals = [
      makeTask({ id: 'pct', title: '100% done' }),
      makeTask({ id: 'word', title: 'one hundred percent done' }),
      makeTask({ id: 'quote', title: "Manager's review" }),
    ]
    expect(applyTaskQuery(withLiterals, makeQuery({ search: '%' })).map((t) => t.id)).toEqual(['pct'])
    expect(applyTaskQuery(withLiterals, makeQuery({ search: "'" })).map((t) => t.id)).toEqual([
      'quote',
    ])
  })
})

describe('applyTaskQuery filters', () => {
  const tasks = [
    makeTask({ id: 'todo-high', status: 'todo', priority: 'high' }),
    makeTask({ id: 'todo-low', status: 'todo', priority: 'low' }),
    makeTask({ id: 'done-high', status: 'done', priority: 'high' }),
    makeTask({ id: 'progress-medium', status: 'in_progress', priority: 'medium' }),
  ]

  it('filters by status', () => {
    const result = applyTaskQuery(tasks, makeQuery({ status: 'todo' }))
    expect(result.map((task) => task.id).sort()).toEqual(['todo-high', 'todo-low'])
  })

  it('filters by priority', () => {
    const result = applyTaskQuery(tasks, makeQuery({ priority: 'high' }))
    expect(result.map((task) => task.id).sort()).toEqual(['done-high', 'todo-high'])
  })

  it('combines status and priority filters', () => {
    const result = applyTaskQuery(tasks, makeQuery({ status: 'todo', priority: 'high' }))
    expect(result.map((task) => task.id)).toEqual(['todo-high'])
  })
})

describe('applyTaskQuery sorting', () => {
  const noDue = makeTask({
    id: 'no-due',
    priority: 'high',
    created_at: '2026-01-01T00:00:00.000Z',
  })
  const dueLate = makeTask({
    id: 'due-late',
    priority: 'low',
    due_date: '2026-12-20',
    created_at: '2026-01-02T00:00:00.000Z',
  })
  const dueSoonOld = makeTask({
    id: 'due-soon-old',
    priority: 'medium',
    due_date: '2026-12-01',
    created_at: '2026-01-03T00:00:00.000Z',
  })
  const dueSoonNew = makeTask({
    id: 'due-soon-new',
    priority: 'medium',
    due_date: '2026-12-01',
    created_at: '2026-01-04T00:00:00.000Z',
  })
  const tasks = [noDue, dueLate, dueSoonOld, dueSoonNew]

  it('sorts due date soonest, undated last', () => {
    const result = applyTaskQuery(tasks, makeQuery({ sort: 'due_soonest' }))
    expect(result.map((task) => task.id)).toEqual([
      'due-soon-new',
      'due-soon-old',
      'due-late',
      'no-due',
    ])
  })

  it('sorts due date latest, undated last', () => {
    const result = applyTaskQuery(tasks, makeQuery({ sort: 'due_latest' }))
    expect(result.map((task) => task.id)).toEqual([
      'due-late',
      'due-soon-new',
      'due-soon-old',
      'no-due',
    ])
  })

  it('sorts newest first by created_at', () => {
    const result = applyTaskQuery(tasks, makeQuery({ sort: 'newest' }))
    expect(result.map((task) => task.id)).toEqual([
      'due-soon-new',
      'due-soon-old',
      'due-late',
      'no-due',
    ])
  })

  it('sorts high priority first, then due soonest', () => {
    const result = applyTaskQuery(tasks, makeQuery({ sort: 'priority_high' }))
    expect(result.map((task) => task.id)).toEqual([
      'no-due',
      'due-soon-new',
      'due-soon-old',
      'due-late',
    ])
  })
})

describe('applyTaskQuery input handling', () => {
  it('does not mutate the input array', () => {
    const tasks = [
      makeTask({ id: 'later', due_date: '2026-12-20' }),
      makeTask({ id: 'sooner', due_date: '2026-12-01' }),
    ]
    const before = tasks.map((task) => task.id)

    const result = applyTaskQuery(tasks, makeQuery({ sort: 'due_soonest' }))

    expect(tasks.map((task) => task.id)).toEqual(before)
    expect(result).not.toBe(tasks)
  })
})

describe('countActiveFilters', () => {
  it('ignores sort order and whitespace-only search', () => {
    expect(countActiveFilters(makeQuery({ sort: 'newest' }))).toBe(0)
    expect(countActiveFilters(makeQuery({ search: '   ' }))).toBe(0)
  })

  it('counts search, status and priority', () => {
    expect(
      countActiveFilters(makeQuery({ search: 'report', status: 'todo', priority: 'high' })),
    ).toBe(3)
  })
})
