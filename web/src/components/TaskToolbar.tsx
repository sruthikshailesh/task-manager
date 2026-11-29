import { countActiveFilters, type PriorityFilter, type SortOption, type StatusFilter, type TaskQuery } from '../lib/taskFilters'

type TaskToolbarProps = {
  query: TaskQuery
  onChange: (patch: Partial<TaskQuery>) => void
  onClear: () => void
  resultCount: number
  totalCount: number
}

const labelClasses = 'block text-xs font-semibold text-ink'
const controlClasses =
  'mt-1 w-full min-h-11 rounded-lg border border-line bg-app px-3 text-ink outline-none motion-safe:transition motion-safe:duration-150 placeholder:text-muted hover:border-accent/40 focus-visible:border-accent focus-visible:shadow-sm focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 sm:min-h-10'

export default function TaskToolbar({
  query,
  onChange,
  onClear,
  resultCount,
  totalCount,
}: TaskToolbarProps) {
  const activeFilters = countActiveFilters(query)

  return (
    <div className="rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-5">
      <div className="space-y-3">
        <div>
          <label htmlFor="task-search" className={labelClasses}>
            Search tasks
          </label>
          <div className="relative">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              id="task-search"
              name="search"
              type="search"
              placeholder="Search by title or description"
              value={query.search}
              onChange={(event) => onChange({ search: event.target.value })}
              className={`${controlClasses} pl-10`}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="filter-status" className={labelClasses}>
              Status
            </label>
            <select
              id="filter-status"
              name="status"
              value={query.status}
              onChange={(event) => onChange({ status: event.target.value as StatusFilter })}
              className={controlClasses}
            >
              <option value="all">All statuses</option>
              <option value="todo">To do</option>
              <option value="in_progress">In progress</option>
              <option value="done">Done</option>
            </select>
          </div>

          <div>
            <label htmlFor="filter-priority" className={labelClasses}>
              Priority
            </label>
            <select
              id="filter-priority"
              name="priority"
              value={query.priority}
              onChange={(event) => onChange({ priority: event.target.value as PriorityFilter })}
              className={controlClasses}
            >
              <option value="all">All priorities</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>

          <div className="col-span-2 sm:col-span-1">
            <label htmlFor="sort-by" className={labelClasses}>
              Sort by
            </label>
            <select
              id="sort-by"
              name="sort"
              value={query.sort}
              onChange={(event) => onChange({ sort: event.target.value as SortOption })}
              className={controlClasses}
            >
              <option value="due_soonest">Due date (soonest)</option>
              <option value="due_latest">Due date (latest)</option>
              <option value="newest">Newest first</option>
              <option value="priority_high">Priority (high first)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-line pt-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted">
            Showing {resultCount} of {totalCount} {totalCount === 1 ? 'task' : 'tasks'}
          </p>
          <button
            type="button"
            onClick={onClear}
            disabled={activeFilters === 0}
            className="min-h-11 w-full rounded-lg px-3 text-sm font-medium text-accent hover:bg-accent-soft motion-safe:transition motion-safe:duration-150 motion-safe:active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:text-muted disabled:opacity-60 disabled:hover:bg-transparent sm:inline-block sm:min-h-10 sm:w-auto"
          >
            Clear filters
          </button>
        </div>
      </div>
    </div>
  )
}
