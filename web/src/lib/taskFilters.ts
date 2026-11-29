import type { Task, TaskPriority, TaskStatus } from '../types/task'

/**
 * Pure client-side query logic for the task list. No React imports, no
 * Supabase, so it can be reasoned about (or tested) in isolation.
 */

export type StatusFilter = 'all' | TaskStatus
export type PriorityFilter = 'all' | TaskPriority
export type SortOption = 'due_soonest' | 'due_latest' | 'newest' | 'priority_high'

export interface TaskQuery {
  search: string
  status: StatusFilter
  priority: PriorityFilter
  sort: SortOption
}

export const DEFAULT_QUERY: TaskQuery = {
  search: '',
  status: 'all',
  priority: 'all',
  sort: 'due_soonest',
}

const priorityRank: Record<TaskPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
}

function compareCreatedDescending(a: Task, b: Task): number {
  // ISO timestamps sort correctly as strings.
  return b.created_at.localeCompare(a.created_at)
}

/**
 * Tasks with a due date come first, earliest first; tasks without one go last.
 * Due dates are compared as 'YYYY-MM-DD' strings, which sort chronologically.
 */
function compareDueSoonest(a: Task, b: Task): number {
  if (a.due_date && b.due_date) {
    if (a.due_date !== b.due_date) return a.due_date < b.due_date ? -1 : 1
    return compareCreatedDescending(a, b)
  }
  if (a.due_date) return -1
  if (b.due_date) return 1
  return compareCreatedDescending(a, b)
}

function compareDueLatest(a: Task, b: Task): number {
  if (a.due_date && b.due_date) {
    if (a.due_date !== b.due_date) return a.due_date < b.due_date ? 1 : -1
    return compareCreatedDescending(a, b)
  }
  if (a.due_date) return -1
  if (b.due_date) return 1
  return compareCreatedDescending(a, b)
}

function comparePriorityHigh(a: Task, b: Task): number {
  const byRank = priorityRank[a.priority] - priorityRank[b.priority]
  if (byRank !== 0) return byRank
  return compareDueSoonest(a, b)
}

function comparatorFor(sort: SortOption): (a: Task, b: Task) => number {
  switch (sort) {
    case 'due_latest':
      return compareDueLatest
    case 'newest':
      return compareCreatedDescending
    case 'priority_high':
      return comparePriorityHigh
    case 'due_soonest':
    default:
      return compareDueSoonest
  }
}

export function applyTaskQuery(tasks: Task[], query: TaskQuery): Task[] {
  const search = query.search.trim().toLowerCase()

  const filtered = tasks.filter((task) => {
    if (search) {
      const inTitle = task.title.toLowerCase().includes(search)
      const inDescription = task.description.toLowerCase().includes(search)
      if (!inTitle && !inDescription) return false
    }

    if (query.status !== 'all' && task.status !== query.status) return false
    if (query.priority !== 'all' && task.priority !== query.priority) return false

    return true
  })

  // filter() already returned a new array, so sorting it never mutates the input.
  return filtered.sort(comparatorFor(query.sort))
}

export function countActiveFilters(query: TaskQuery): number {
  let count = 0
  if (query.search.trim() !== '') count += 1
  if (query.status !== 'all') count += 1
  if (query.priority !== 'all') count += 1
  return count
}
