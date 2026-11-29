import TaskCard from './TaskCard'
import type { Task, TaskStatus } from '../types/task'

type TaskBoardProps = {
  tasks: Task[]
  onChangeStatus: (id: string, status: TaskStatus) => Promise<void>
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
}

// Labels match the ones already used in TaskCard and TaskForm.
const columns: { status: TaskStatus; label: string }[] = [
  { status: 'todo', label: 'To do' },
  { status: 'in_progress', label: 'In progress' },
  { status: 'done', label: 'Done' },
]

function groupByStatus(tasks: Task[]): Record<TaskStatus, Task[]> {
  const groups: Record<TaskStatus, Task[]> = { todo: [], in_progress: [], done: [] }
  for (const task of tasks) groups[task.status].push(task)
  return groups
}

/** Three-column board for large screens. The list view stays below lg. */
export default function TaskBoard({ tasks, onChangeStatus, onEdit, onDelete }: TaskBoardProps) {
  const groups = groupByStatus(tasks)

  return (
    <div className="grid grid-cols-3 gap-3 sm:gap-4">
      {columns.map((column) => {
        const columnTasks = groups[column.status]

        return (
          <section key={column.status} className="flex min-w-0 flex-col rounded-2xl border border-line bg-app p-3">
            <div className="flex items-center justify-between gap-2 px-1 pb-2.5">
              <h2 className="truncate text-sm font-semibold text-ink">{column.label}</h2>
              <span
                key={columnTasks.length}
                className="rounded-full bg-surface px-2 py-0.5 text-xs font-medium text-muted shadow-sm motion-safe:animate-number-fade"
              >
                {columnTasks.length}
              </span>
            </div>

            {columnTasks.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line px-3 py-8 text-center text-xs text-muted">
                No tasks
              </p>
            ) : (
              <ul className="board-cards flex max-h-[calc(100vh-19rem)] flex-col gap-2.5 overflow-y-auto pr-0.5">
                {columnTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    showProgress
                    onChangeStatus={onChangeStatus}
                    onEdit={onEdit}
                    onDelete={onDelete}
                  />
                ))}
              </ul>
            )}
          </section>
        )
      })}
    </div>
  )
}
