import DueDateBadge from '../DueDateBadge'
import WidgetCard from './WidgetCard'
import type { Task } from '../../types/task'

type DueSoonWidgetProps = {
  items: Task[]
  overdue: number
  delay?: number
}

/** Nearest unfinished due dates; the badge logic stays in DueDateBadge. */
export default function DueSoonWidget({ items, overdue, delay = 0 }: DueSoonWidgetProps) {
  return (
    <WidgetCard
      title="Due soon"
      delay={delay}
      header={
        overdue > 0 ? (
          <span className="shrink-0 rounded-full bg-danger-soft px-2 py-0.5 text-[10px] font-medium text-danger">
            {overdue} overdue
          </span>
        ) : null
      }
    >
      {items.length === 0 ? (
        <p className="flex flex-1 items-center text-sm text-muted">Nothing due in the next 7 days.</p>
      ) : (
        <ul className="-mx-2 flex flex-1 flex-col">
          {items.map((task) => (
            <li
              key={task.id}
              className="flex items-center justify-between gap-3 rounded-lg px-2 py-2 hover:bg-app motion-safe:transition-colors motion-safe:duration-150"
            >
              <span className="min-w-0 truncate text-sm text-ink">{task.title}</span>
              <span className="shrink-0 text-xs">
                <DueDateBadge dueDate={task.due_date} status={task.status} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </WidgetCard>
  )
}
