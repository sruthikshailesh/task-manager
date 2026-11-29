/**
 * Date helpers for due dates.
 *
 * 'YYYY-MM-DD' values come from a Postgres `date` column. They are parsed as
 * LOCAL midnight on purpose: `new Date('2026-12-08')` is parsed as UTC and can
 * display as 07 Dec for users west of UTC.
 */

export function parseDueDate(dueDate: string): Date {
  return new Date(`${dueDate}T00:00:00`)
}

export function startOfToday(): Date {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

export function daysUntil(dueDate: string): number {
  const difference = parseDueDate(dueDate).getTime() - startOfToday().getTime()
  return Math.round(difference / 86400000)
}

export function formatDaysLeft(days: number): string {
  if (days === 0) return 'Due today'
  if (days === 1) return '1 day left'
  if (days > 1) return `${days} days left`
  if (days === -1) return '1 day overdue'
  return `${Math.abs(days)} days overdue`
}
