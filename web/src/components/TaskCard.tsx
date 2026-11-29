import { useState } from 'react'
import DueDateBadge from './DueDateBadge'
import { parseDueDate } from '../lib/dates'
import type { Task, TaskStatus } from '../types/task'

type TaskCardProps = {
  task: Task
  onChangeStatus: (id: string, status: TaskStatus) => Promise<void>
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
}

const statusLabels: Record<TaskStatus, string> = {
  todo: 'To do',
  in_progress: 'In progress',
  done: 'Done',
}

const priorityLabels = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
} as const

const statusStyles: Record<TaskStatus, string> = {
  todo: 'bg-app text-muted',
  in_progress: 'bg-gold-soft text-warning',
  done: 'bg-success-soft text-success',
}

const priorityStyles = {
  low: 'bg-app text-muted',
  medium: 'bg-gold-soft text-warning',
  high: 'bg-danger-soft text-danger',
} as const

// Left accent strip colours, keyed by priority.
const priorityBar = {
  low: 'bg-muted/40',
  medium: 'bg-gold',
  high: 'bg-danger',
} as const

function formatDueDate(dueDate: string | null): string {
  if (!dueDate) return 'No due date'
  return parseDueDate(dueDate).toLocaleDateString()
}

export default function TaskCard({ task, onChangeStatus, onEdit, onDelete }: TaskCardProps) {
  // While a save is in flight the dropdown shows the picked value; afterwards it
  // follows the task itself, so a failed save falls back to the stored status.
  const [optimisticStatus, setOptimisticStatus] = useState<TaskStatus | null>(null)
  const selectValue = optimisticStatus ?? task.status
  const [pending, setPending] = useState(false)
  const [statusError, setStatusError] = useState<string | null>(null)

  async function handleStatusChange(nextStatus: TaskStatus) {
    setOptimisticStatus(nextStatus)
    setStatusError(null)
    setPending(true)

    try {
      await onChangeStatus(task.id, nextStatus)
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Could not update the status.')
    } finally {
      setOptimisticStatus(null)
      setPending(false)
    }
  }

  return (
    <li className="relative w-full overflow-hidden rounded-xl border border-line bg-surface p-4 pl-5 shadow-sm hover:border-accent/30 hover:shadow-md motion-safe:transition-shadow motion-safe:duration-150 sm:p-5 sm:pl-6">
      <span
        aria-hidden="true"
        className={`absolute inset-y-3 left-0 w-1 rounded-r-full ${priorityBar[task.priority]}`}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0 flex-1">
          <h2 className="break-words text-base font-semibold text-ink sm:text-lg">{task.title}</h2>
          {task.description ? (
            <p className="mt-1 line-clamp-2 break-words text-sm text-muted">{task.description}</p>
          ) : null}

          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className={`rounded-full px-2 py-0.5 font-medium ${priorityStyles[task.priority]}`}>
              {priorityLabels[task.priority]}
            </span>
            <span className={`rounded-full px-2 py-0.5 font-medium ${statusStyles[task.status]}`}>
              {statusLabels[task.status]}
            </span>
            <span className="break-words text-muted">Due: {formatDueDate(task.due_date)}</span>
            <DueDateBadge dueDate={task.due_date} status={task.status} />
          </div>
        </div>

        <div className="flex min-w-0 flex-wrap items-center gap-2 sm:shrink-0 sm:flex-col sm:items-end">
          <div className="min-w-0">
            <label htmlFor={`status-${task.id}`} className="sr-only">
              Status for {task.title}
            </label>
            <select
              id={`status-${task.id}`}
              value={selectValue}
              onChange={(event) => void handleStatusChange(event.target.value as TaskStatus)}
              disabled={pending}
              className="min-h-11 w-full rounded-lg border border-line bg-white px-2 text-sm text-ink outline-none motion-safe:transition-colors motion-safe:duration-150 focus:border-accent focus:ring-2 focus:ring-accent/30 disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-10 sm:w-auto sm:py-1"
            >
              <option value="todo">To do</option>
              <option value="in_progress">In progress</option>
              <option value="done">Done</option>
            </select>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onEdit(task)}
              disabled={pending}
              className="min-h-11 rounded-lg border border-line bg-white px-3 text-sm font-medium text-ink hover:bg-app motion-safe:transition-colors motion-safe:duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-0 sm:px-2.5 sm:py-1.5"
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => onDelete(task)}
              disabled={pending}
              className="min-h-11 rounded-lg px-3 text-sm font-medium text-danger hover:bg-danger-soft motion-safe:transition-colors motion-safe:duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-0 sm:px-2.5 sm:py-1.5"
            >
              Delete
            </button>
          </div>
        </div>
      </div>

      {statusError ? <p className="mt-2 break-words text-sm text-danger">{statusError}</p> : null}
    </li>
  )
}
