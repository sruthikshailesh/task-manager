import TaskCard from './TaskCard'
import type { Task, TaskStatus } from '../types/task'

type TaskListProps = {
  tasks: Task[]
  onChangeStatus: (id: string, status: TaskStatus) => Promise<void>
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
}

export default function TaskList({ tasks, onChangeStatus, onEdit, onDelete }: TaskListProps) {
  if (tasks.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-line bg-surface p-8 text-center text-sm text-muted sm:p-10">
        No tasks yet. Create your first task to get started.
      </div>
    )
  }

  return (
    <ul className="flex w-full flex-col gap-3 sm:gap-4">
      {tasks.map((task) => (
        <TaskCard
          key={task.id}
          task={task}
          onChangeStatus={onChangeStatus}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </ul>
  )
}
