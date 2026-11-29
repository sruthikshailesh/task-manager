import { useRef, useState, type FormEvent } from 'react'
import { validateTaskInput, type TaskInputErrors } from '../lib/validation'
import type { TaskInput, TaskPriority, TaskStatus } from '../types/task'

type TaskFormProps = {
  initialValues?: TaskInput
  onSubmit: (input: TaskInput) => Promise<void>
  onCancel: () => void
}

const inputClasses =
  'mt-1 w-full min-h-11 rounded-lg border border-line bg-white px-3 text-ink outline-none motion-safe:transition motion-safe:duration-150 placeholder:text-muted hover:border-muted/50 focus-visible:border-accent focus-visible:shadow-sm focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 sm:min-h-10'
const labelClasses = 'block text-sm font-semibold text-ink'

function FieldError({ message }: { message: string }) {
  return (
    <p className="mt-1 flex items-start gap-1.5 break-words text-sm text-danger">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        className="mt-0.5 h-4 w-4 shrink-0"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v4M12 16h.01" />
      </svg>
      <span>{message}</span>
    </p>
  )
}

export default function TaskForm({ initialValues, onSubmit, onCancel }: TaskFormProps) {
  const [title, setTitle] = useState(initialValues?.title ?? '')
  const [description, setDescription] = useState(initialValues?.description ?? '')
  const [status, setStatus] = useState<TaskStatus>(initialValues?.status ?? 'todo')
  const [priority, setPriority] = useState<TaskPriority>(initialValues?.priority ?? 'medium')
  const [dueDate, setDueDate] = useState<string>(initialValues?.due_date ?? '')
  const [errors, setErrors] = useState<TaskInputErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  // A ref, not just state: two clicks in the same tick would both read the old
  // `submitting` value and send the task twice.
  const submittingRef = useRef(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submittingRef.current) return

    const trimmedTitle = title.trim()
    const trimmedDescription = description.trim()
    const nextErrors = validateTaskInput({ title, description })

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    submittingRef.current = true
    setFormError(null)
    setSubmitting(true)

    try {
      await onSubmit({
        title: trimmedTitle,
        description: trimmedDescription,
        status,
        priority,
        due_date: dueDate ? dueDate : null,
      })
    } catch (err) {
      submittingRef.current = false
      setFormError(err instanceof Error ? err.message : 'Could not save the task.')
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {formError ? <p className="break-words text-sm text-danger">{formError}</p> : null}

      <div>
        <label htmlFor="task-title" className={labelClasses}>
          Title
        </label>
        <input
          id="task-title"
          name="title"
          type="text"
          value={title}
          maxLength={200}
          onChange={(event) => setTitle(event.target.value)}
          className={inputClasses}
        />
        {errors.title ? <FieldError message={errors.title} /> : null}
      </div>

      <div>
        <label htmlFor="task-description" className={labelClasses}>
          Description
        </label>
        <textarea
          id="task-description"
          name="description"
          rows={3}
          value={description}
          maxLength={2000}
          onChange={(event) => setDescription(event.target.value)}
          className={inputClasses}
        />
        {errors.description ? <FieldError message={errors.description} /> : null}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="task-status" className={labelClasses}>
            Status
          </label>
          <select
            id="task-status"
            name="status"
            value={status}
            onChange={(event) => setStatus(event.target.value as TaskStatus)}
            className={inputClasses}
          >
            <option value="todo">To do</option>
            <option value="in_progress">In progress</option>
            <option value="done">Done</option>
          </select>
        </div>

        <div>
          <label htmlFor="task-priority" className={labelClasses}>
            Priority
          </label>
          <select
            id="task-priority"
            name="priority"
            value={priority}
            onChange={(event) => setPriority(event.target.value as TaskPriority)}
            className={inputClasses}
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="task-due-date" className={labelClasses}>
          Due date
        </label>
        <input
          id="task-due-date"
          name="due_date"
          type="date"
          value={dueDate}
          onChange={(event) => setDueDate(event.target.value)}
          className={inputClasses}
        />
      </div>

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="min-h-11 w-full rounded-lg border border-line bg-white px-4 text-sm font-medium text-ink hover:bg-app motion-safe:transition motion-safe:duration-150 motion-safe:active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-10 sm:w-auto"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-white shadow-sm hover:bg-accent-hover motion-safe:transition motion-safe:duration-150 motion-safe:active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-10 sm:w-auto"
        >
          {submitting ? (
            <>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                className="h-4 w-4 motion-safe:animate-spin"
              >
                <circle
                  cx="12"
                  cy="12"
                  r="9"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  opacity="0.3"
                />
                <path
                  d="M21 12a9 9 0 0 0-9-9"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
              Saving...
            </>
          ) : (
            'Save'
          )}
        </button>
      </div>
    </form>
  )
}
