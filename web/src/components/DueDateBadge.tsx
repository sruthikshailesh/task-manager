import { daysUntil, formatDaysLeft, parseDueDate } from '../lib/dates'
import type { TaskStatus } from '../types/task'

type DueDateBadgeProps = {
  dueDate: string | null
  status: TaskStatus
}

const baseClasses = 'rounded-full px-2 py-0.5 font-medium'

export default function DueDateBadge({ dueDate, status }: DueDateBadgeProps) {
  if (!dueDate) return null

  const title = `Due ${parseDueDate(dueDate).toLocaleDateString()}`

  if (status === 'done') {
    return (
      <span title={title} className={`${baseClasses} bg-app text-muted`}>
        Completed
      </span>
    )
  }

  const days = daysUntil(dueDate)
  const tone =
    days < 0
      ? 'bg-danger-soft text-danger'
      : days <= 2
        ? 'bg-warning-soft text-warning-ink'
        : 'bg-success-soft text-success-ink'

  return (
    <span title={title} className={`${baseClasses} ${tone}`}>
      {formatDaysLeft(days)}
    </span>
  )
}
