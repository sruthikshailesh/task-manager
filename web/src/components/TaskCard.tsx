import { useEffect, useRef, useState } from 'react'
import DueDateBadge from './DueDateBadge'
import { parseDueDate } from '../lib/dates'
import type { Task, TaskStatus } from '../types/task'

type TaskCardProps = {
  task: Task
  onChangeStatus: (id: string, status: TaskStatus) => Promise<void>
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
  /** Board-only: a thin status progress bar under the title. */
  showProgress?: boolean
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
  in_progress: 'bg-gold-soft text-warning-ink',
  done: 'bg-success-soft text-success-ink',
}

const priorityStyles = {
  low: 'bg-app text-muted',
  medium: 'bg-gold-soft text-warning-ink',
  high: 'bg-danger-soft text-danger',
} as const

// Priority dot and left accent strip colours.
const priorityDots = {
  low: 'bg-muted',
  medium: 'bg-gold',
  high: 'bg-danger',
} as const

const priorityBar = {
  low: 'bg-muted/40',
  medium: 'bg-gold',
  high: 'bg-danger',
} as const

// Presentation only: how far along a status is, not stored data.
const progress = {
  todo: { width: '0%', tone: 'bg-accent' },
  in_progress: { width: '50%', tone: 'bg-gold' },
  done: { width: '100%', tone: 'bg-success' },
} as const

function formatDueDate(dueDate: string | null): string {
  if (!dueDate) return 'No due date'
  return parseDueDate(dueDate).toLocaleDateString()
}

export default function TaskCard({
  task,
  onChangeStatus,
  onEdit,
  onDelete,
  showProgress = false,
}: TaskCardProps) {
  // While a save is in flight the dropdown shows the picked value; afterwards it
  // follows the task itself, so a failed save falls back to the stored status.
  const [optimisticStatus, setOptimisticStatus] = useState<TaskStatus | null>(null)
  const selectValue = optimisticStatus ?? task.status
  const [pending, setPending] = useState(false)
  const [statusError, setStatusError] = useState<string | null>(null)
  // Presentation only: a short accent ring after a successful status change.
  const [flash, setFlash] = useState(false)
  const flashTimer = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (flashTimer.current !== null) window.clearTimeout(flashTimer.current)
    }
  }, [])

  async function handleStatusChange(nextStatus: TaskStatus) {
    setOptimisticStatus(nextStatus)
    setStatusError(null)
    setPending(true)

    try {
      await onChangeStatus(task.id, nextStatus)
      setFlash(true)
      if (flashTimer.current !== null) window.clearTimeout(flashTimer.current)
      flashTimer.current = window.setTimeout(() => setFlash(false), 650)
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Could not update the status.')
    } finally {
      setOptimisticStatus(null)
      setPending(false)
    }
  }

  const isDone = task.status === 'done'

  return (
    <li className="group relative w-full min-w-0 overflow-hidden rounded-xl border border-line bg-surface p-4 pl-5 shadow-sm hover:border-accent/30 motion-safe:transition motion-safe:duration-150 motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-md sm:p-5 sm:pl-6">
      <span
        aria-hidden="true"
        className={`absolute inset-y-3 left-0 w-1 rounded-r-full opacity-80 motion-safe:transition-opacity motion-safe:duration-150 motion-safe:group-hover:opacity-100 ${priorityBar[task.priority]}`}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className={`min-w-0 flex-1 ${isDone ? 'opacity-80' : ''}`}>
          <h2
            className={`break-words text-base font-semibold sm:text-lg ${
              isDone ? 'text-muted line-through decoration-muted/50' : 'text-ink'
            }`}
          >
            {task.title}
          </h2>

          {showProgress ? (
            <div aria-hidden="true" className="mt-2 h-1 w-full overflow-hidden rounded-full bg-app">
              <div
                style={{ width: progress[task.status].width }}
                className={`h-full rounded-full motion-safe:transition-[width] motion-safe:duration-500 motion-safe:ease-out ${progress[task.status].tone}`}
              />
            </div>
          ) : null}

          {task.description ? (
            <p className="mt-1 line-clamp-2 break-words text-sm text-muted">{task.description}</p>
          ) : null}

          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span
              className={`flex items-center gap-1.5 rounded-full px-2 py-0.5 font-medium ${priorityStyles[task.priority]}`}
            >
              <span aria-hidden="true" className={`h-1.5 w-1.5 shrink-0 rounded-full ${priorityDots[task.priority]}`} />
              {priorityLabels[task.priority]}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 font-medium ${statusStyles[task.status]} ${
                flash ? 'motion-safe:animate-status-flash' : ''
              }`}
            >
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
              className="min-h-11 w-full rounded-lg border border-line bg-white px-2 text-sm text-ink outline-none motion-safe:transition motion-safe:duration-150 hover:border-muted/50 focus-visible:border-accent focus-visible:shadow-sm focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-10 sm:w-auto sm:py-1"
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
              className="min-h-11 rounded-lg border border-line bg-white px-3 text-sm font-medium text-ink hover:bg-app motion-safe:transition motion-safe:duration-150 motion-safe:active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-0 sm:px-2.5 sm:py-1.5"
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => onDelete(task)}
              disabled={pending}
              className="min-h-11 rounded-lg px-3 text-sm font-medium text-danger hover:bg-danger-soft motion-safe:transition motion-safe:duration-150 motion-safe:active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-0 sm:px-2.5 sm:py-1.5"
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
