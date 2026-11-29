import { useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { useTasks } from '../hooks/useTasks'
import ConfirmDialog from '../components/ConfirmDialog'
import MobileMenu from '../components/MobileMenu'
import Sidebar from '../components/Sidebar'
import SkeletonCard from '../components/SkeletonCard'
import StatsStrip from '../components/StatsStrip'
import TaskBoard from '../components/TaskBoard'
import TaskForm from '../components/TaskForm'
import TaskList from '../components/TaskList'
import TaskToolbar from '../components/TaskToolbar'
import CreatedPerWeekWidget from '../components/widgets/CreatedPerWeekWidget'
import DueSoonWidget from '../components/widgets/DueSoonWidget'
import FocusTimerWidget from '../components/widgets/FocusTimerWidget'
import PriorityBreakdownWidget from '../components/widgets/PriorityBreakdownWidget'
import ProgressRingWidget from '../components/widgets/ProgressRingWidget'
import { DEFAULT_QUERY, applyTaskQuery, type TaskQuery } from '../lib/taskFilters'
import {
  completionPercent,
  countByPriority,
  countByStatus,
  createdPerDay,
  dueSoon,
  overdueCount,
} from '../lib/widgets'
import type { Task, TaskInput } from '../types/task'

type FormState = { mode: 'create' } | { mode: 'edit'; task: Task }

const DELETE_MESSAGE = 'Delete this task? This cannot be undone.'

/**
 * Board from lg up, list below it. Only one view is mounted at a time so the
 * per-task status selects keep unique ids in the document.
 */
function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches,
  )

  useEffect(() => {
    const query = window.matchMedia('(min-width: 1024px)')
    const handleChange = (event: MediaQueryListEvent) => setIsDesktop(event.matches)
    query.addEventListener('change', handleChange)
    return () => query.removeEventListener('change', handleChange)
  }, [])

  return isDesktop
}

export default function DashboardPage() {
  const { user, signOut } = useAuth()
  const { tasks, loading, error, realtimeStatus, addTask, editTask, removeTask, changeStatus, refetch } =
    useTasks()
  const isDesktop = useIsDesktop()

  const [authError, setAuthError] = useState<string | null>(null)
  const [signingOut, setSigningOut] = useState(false)

  const [formState, setFormState] = useState<FormState | null>(null)
  const [deletingTask, setDeletingTask] = useState<Task | null>(null)
  const [deletePending, setDeletePending] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const [query, setQuery] = useState<TaskQuery>(DEFAULT_QUERY)
  const visibleTasks = useMemo(() => applyTaskQuery(tasks, query), [tasks, query])

  // Visual only: the summary counts come from the tasks already in memory.
  const stats = useMemo(
    () => ({
      total: tasks.length,
      inProgress: tasks.filter((task) => task.status === 'in_progress').length,
      completed: tasks.filter((task) => task.status === 'done').length,
    }),
    [tasks],
  )

  // One "today" for the whole visit, so the summary maths stays pure during
  // render and every widget agrees on the same day.
  const [today] = useState(() => new Date())

  // Widget summaries always cover every task, never the filtered list.
  const widgets = useMemo(() => {
    return {
      status: countByStatus(tasks),
      percent: completionPercent(tasks),
      priority: countByPriority(tasks),
      due: dueSoon(tasks, today, 5),
      overdue: overdueCount(tasks, today),
      week: createdPerDay(tasks, today, 7),
    }
  }, [tasks, today])

  // Another window may delete the task this form or dialog is showing. Derive it
  // from the current list during render, so no timer or effect is involved.
  const editingTaskMissing =
    formState?.mode === 'edit' && !tasks.some((task) => task.id === formState.task.id)
  const deletingTaskMissing =
    deletingTask !== null && !tasks.some((task) => task.id === deletingTask.id)
  const showDeletedElsewhere = editingTaskMissing || deletingTaskMissing

  const createButtonRef = useRef<HTMLButtonElement>(null)

  // Escape closes the task modal and returns focus to the button that opened it.
  useEffect(() => {
    if (!formState) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setFormState(null)
      createButtonRef.current?.focus()
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [formState])

  function dismissDeletedElsewhere() {
    setFormState(null)
    setDeletingTask(null)
    setDeletePending(false)
    setDeleteError(null)
  }

  function handleQueryChange(patch: Partial<TaskQuery>) {
    setQuery((previous) => ({ ...previous, ...patch }))
  }

  function clearFilters() {
    setQuery(DEFAULT_QUERY)
  }

  async function handleLogout() {
    setAuthError(null)
    setSigningOut(true)
    const message = await signOut()
    if (message) {
      setAuthError(message)
      setSigningOut(false)
    }
  }

  function openCreateForm() {
    setFormState({ mode: 'create' })
  }

  function openEditForm(task: Task) {
    setFormState({ mode: 'edit', task })
  }

  function closeForm() {
    setFormState(null)
  }

  async function handleCreate(input: TaskInput) {
    await addTask(input)
    setFormState(null)
  }

  async function handleEdit(input: TaskInput) {
    if (formState?.mode !== 'edit') return
    await editTask(formState.task.id, input)
    setFormState(null)
  }

  function openDeleteDialog(task: Task) {
    setDeleteError(null)
    setDeletingTask(task)
  }

  function closeDeleteDialog() {
    setDeleteError(null)
    setDeletingTask(null)
  }

  async function handleConfirmDelete() {
    if (!deletingTask) return
    setDeleteError(null)
    setDeletePending(true)

    try {
      await removeTask(deletingTask.id)
      setDeletingTask(null)
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Could not delete the task.')
    } finally {
      setDeletePending(false)
    }
  }

  return (
    <div className="min-h-screen">
      <Sidebar
        userEmail={user?.email ?? ''}
        realtimeStatus={realtimeStatus}
        statusFilter={query.status}
        onSelectStatus={(status) => handleQueryChange({ status })}
        onLogout={handleLogout}
        signingOut={signingOut}
      />

      <div className="lg:pl-[240px]">
        <header className="sticky top-0 z-10 border-b border-line bg-surface/95 shadow-sm backdrop-blur">
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 border-b border-line/70 py-2.5 lg:hidden">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-accent to-accent-hover text-white shadow-sm"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-4 w-4"
                  >
                    <path d="M5 13l4 4L19 7" />
                  </svg>
                </span>
                <span className="truncate text-lg font-semibold text-ink">Task Manager</span>
              </div>
              <MobileMenu
                userEmail={user?.email ?? ''}
                realtimeStatus={realtimeStatus}
                onLogout={handleLogout}
                signingOut={signingOut}
              />
            </div>

            <div className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:py-4">
              <div className="min-w-0">
                <h1 className="text-2xl font-semibold text-ink sm:text-[28px]">Dashboard</h1>
                <p className="mt-1 text-sm text-muted">Plan, track, and finish your work.</p>
              </div>
              <button
                ref={createButtonRef}
                type="button"
                onClick={openCreateForm}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-sidebar px-4 text-sm font-semibold text-white shadow-sm hover:bg-sidebar-soft motion-safe:transition motion-safe:duration-150 motion-safe:active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 sm:min-h-10 sm:w-auto"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  className="h-4 w-4"
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>
                New task
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {authError ? <p className="text-sm text-danger">{authError}</p> : null}

          {showDeletedElsewhere ? (
            <div className="mb-3 flex items-center justify-between gap-3 rounded-lg border border-warning/30 bg-warning-soft px-3 py-2 text-sm text-warning">
              <span>This task was deleted elsewhere.</span>
              <button
                type="button"
                onClick={dismissDeletedElsewhere}
                className="rounded font-medium underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              >
                Dismiss
              </button>
            </div>
          ) : null}

          <section className="space-y-4 sm:space-y-5">
            {loading || error ? null : (
              <StatsStrip
                total={stats.total}
                inProgress={stats.inProgress}
                completed={stats.completed}
              />
            )}

            <div>
              <p className="mb-2 text-xs text-muted">Summary of all your tasks</p>
              <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-12">
                <div className="lg:col-span-4">
                  <FocusTimerWidget />
                </div>
                <div className="lg:col-span-4">
                  <ProgressRingWidget
                    percent={widgets.percent}
                    done={widgets.status.done}
                    total={tasks.length}
                    delay={60}
                  />
                </div>
                <div className="lg:col-span-4">
                  <DueSoonWidget items={widgets.due} overdue={widgets.overdue} delay={120} />
                </div>
                <div className="lg:col-span-6">
                  <PriorityBreakdownWidget counts={widgets.priority} delay={180} />
                </div>
                <div className="lg:col-span-6">
                  <CreatedPerWeekWidget days={widgets.week} delay={240} />
                </div>
              </div>
            </div>

            {loading ? (
              <div className="space-y-4">
                <p role="status" className="sr-only">
                  Loading tasks...
                </p>
                <ul className="flex w-full flex-col gap-3 sm:gap-4">
                  <SkeletonCard />
                  <SkeletonCard />
                  <SkeletonCard />
                </ul>
              </div>
            ) : error ? (
              <div className="rounded-xl border border-danger/30 bg-danger-soft p-4">
                <p className="text-sm text-danger">Could not load tasks: {error}</p>
                <button
                  type="button"
                  onClick={() => void refetch()}
                  className="mt-3 min-h-11 rounded-lg border border-danger/40 bg-white px-3 text-sm font-medium text-danger hover:bg-danger-soft motion-safe:transition motion-safe:duration-150 motion-safe:active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 sm:min-h-10"
                >
                  Try again
                </button>
              </div>
            ) : (
              <>
                <TaskToolbar
                  query={query}
                  onChange={handleQueryChange}
                  onClear={clearFilters}
                  resultCount={visibleTasks.length}
                  totalCount={tasks.length}
                />

                {tasks.length === 0 ? (
                  <div className="flex flex-col items-center rounded-2xl border border-dashed border-line bg-app p-8 text-center sm:p-10">
                    <span
                      aria-hidden="true"
                      className="flex h-12 w-12 items-center justify-center rounded-full bg-surface text-accent shadow-sm"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-6 w-6"
                      >
                        <path d="M9 5h9a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V9" />
                        <path d="M9 13l2.5 2.5L17 10" />
                      </svg>
                    </span>
                    <p className="mt-4 max-w-sm text-balance text-base font-medium leading-snug text-ink sm:text-lg">
                      No tasks yet. Create your first task to get started.
                    </p>
                    <p className="mt-2 max-w-sm text-sm text-muted">
                      Tasks you create here are private to your account.
                    </p>
                    <button
                      type="button"
                      onClick={openCreateForm}
                      className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-sidebar px-4 text-sm font-semibold text-white shadow-sm hover:bg-sidebar-soft motion-safe:transition motion-safe:duration-150 motion-safe:active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 sm:min-h-10"
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        className="h-4 w-4"
                      >
                        <path d="M12 5v14M5 12h14" />
                      </svg>
                      New task
                    </button>
                  </div>
                ) : visibleTasks.length === 0 ? (
                  <div className="flex flex-col items-center rounded-2xl border border-dashed border-line bg-app p-8 text-center sm:p-10">
                    <span
                      aria-hidden="true"
                      className="flex h-12 w-12 items-center justify-center rounded-full bg-surface text-accent shadow-sm"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-6 w-6"
                      >
                        <circle cx="11" cy="11" r="7" />
                        <path d="m20 20-3.5-3.5" />
                      </svg>
                    </span>
                    <p className="mt-4 text-sm text-muted sm:text-base">
                      No tasks match your filters.
                    </p>
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="mt-4 min-h-11 rounded-lg border border-line bg-white px-3 text-sm font-medium text-ink hover:bg-app motion-safe:transition motion-safe:duration-150 motion-safe:active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 sm:min-h-10"
                    >
                      Clear filters
                    </button>
                  </div>
                ) : isDesktop ? (
                  <TaskBoard
                    tasks={visibleTasks}
                    onChangeStatus={changeStatus}
                    onEdit={openEditForm}
                    onDelete={openDeleteDialog}
                  />
                ) : (
                  <TaskList
                    tasks={visibleTasks}
                    onChangeStatus={changeStatus}
                    onEdit={openEditForm}
                    onDelete={openDeleteDialog}
                  />
                )}
              </>
            )}
          </section>
        </main>
      </div>

      {formState && !editingTaskMissing ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/40 px-4 py-4 backdrop-blur-sm motion-safe:animate-overlay-in sm:py-12">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={formState.mode === 'create' ? 'New task' : 'Edit task'}
            className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-line bg-surface p-4 shadow-xl motion-safe:animate-dialog-in sm:p-6"
          >
            <button
              type="button"
              onClick={closeForm}
              aria-label="Close"
              className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-app hover:text-ink motion-safe:transition motion-safe:duration-150 motion-safe:active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 sm:right-3 sm:top-3 sm:h-9 sm:w-9"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                className="h-5 w-5"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
            <h2 className="pr-12 text-lg font-semibold text-ink">
              {formState.mode === 'create' ? 'New task' : 'Edit task'}
            </h2>
            <div className="mt-4">
              <TaskForm
                key={formState.mode === 'edit' ? formState.task.id : 'new'}
                initialValues={
                  formState.mode === 'edit'
                    ? {
                        title: formState.task.title,
                        description: formState.task.description,
                        status: formState.task.status,
                        priority: formState.task.priority,
                        due_date: formState.task.due_date,
                      }
                    : undefined
                }
                onSubmit={formState.mode === 'create' ? handleCreate : handleEdit}
                onCancel={closeForm}
              />
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={deletingTask !== null && !deletingTaskMissing}
        message={DELETE_MESSAGE}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={closeDeleteDialog}
        pending={deletePending}
        error={deleteError}
      />
    </div>
  )
}
