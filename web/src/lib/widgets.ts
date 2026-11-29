import { parseDueDate } from './dates'
import type { Task } from '../types/task'

/**
 * Pure summary maths for the dashboard widgets.
 *
 * Every function takes its data as arguments and the date helpers take an
 * injected `today`, so nothing here reads the clock, React or Supabase and the
 * results are testable with a fixed date.
 */

const MS_PER_DAY = 86400000
const SOON_WINDOW_DAYS = 7

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

/**
 * Day difference against the injected `today`. Same parsing as `daysUntil` in
 * lib/dates.ts (`parseDueDate`), which cannot take a date parameter itself.
 */
function daysFrom(dueDate: string, today: Date): number {
  const difference = parseDueDate(dueDate).getTime() - startOfDay(today).getTime()
  return Math.round(difference / MS_PER_DAY)
}

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

export function countByPriority(tasks: Task[]): { high: number; medium: number; low: number } {
  const counts = { high: 0, medium: 0, low: 0 }

  for (const task of tasks) {
    counts[task.priority] += 1
  }

  return counts
}

export function countByStatus(tasks: Task[]): { todo: number; in_progress: number; done: number } {
  const counts = { todo: 0, in_progress: 0, done: 0 }

  for (const task of tasks) {
    counts[task.status] += 1
  }

  return counts
}

export function completionPercent(tasks: Task[]): number {
  if (tasks.length === 0) return 0

  const done = tasks.filter((task) => task.status === 'done').length
  return Math.round((done / tasks.length) * 100)
}

/** Not-done tasks due in the next 7 days or already overdue, soonest first. */
export function dueSoon(tasks: Task[], today: Date, limit: number): Task[] {
  return tasks
    .filter((task) => {
      if (!task.due_date || task.status === 'done') return false
      return daysFrom(task.due_date, today) <= SOON_WINDOW_DAYS
    })
    // ISO 'YYYY-MM-DD' values sort chronologically as strings.
    .sort((a, b) => (a.due_date as string).localeCompare(b.due_date as string))
    .slice(0, Math.max(0, limit))
}

export function overdueCount(tasks: Task[], today: Date): number {
  return tasks.filter((task) => {
    if (!task.due_date || task.status === 'done') return false
    return daysFrom(task.due_date, today) < 0
  }).length
}

/**
 * Tasks created on each of the last `days` local days, oldest first. Uses
 * created_at on purpose: updated_at changes on every edit, so it is not a
 * reliable completion date.
 */
export function createdPerDay(
  tasks: Task[],
  today: Date,
  days: number,
): { label: string; count: number }[] {
  const start = startOfDay(today)

  const dayList = Array.from({ length: Math.max(0, days) }, (_, index) => {
    const offset = days - 1 - index
    return new Date(start.getFullYear(), start.getMonth(), start.getDate() - offset)
  })

  const indexByKey = new Map<string, number>()
  dayList.forEach((day, index) => indexByKey.set(dayKey(day), index))

  const counts = dayList.map(() => 0)

  for (const task of tasks) {
    const created = new Date(task.created_at)
    if (Number.isNaN(created.getTime())) continue

    const index = indexByKey.get(dayKey(created))
    if (index !== undefined) counts[index] += 1
  }

  return dayList.map((day, index) => ({
    label: day.toLocaleDateString(undefined, { weekday: 'short' }),
    count: counts[index],
  }))
}
