import WidgetCard from './WidgetCard'

const SIZE = 120
const RADIUS = 52
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

type ProgressRingWidgetProps = {
  percent: number
  done: number
  total: number
  delay?: number
}

/** Completion share of all tasks, as a ring with the percentage inside. */
export default function ProgressRingWidget({
  percent,
  done,
  total,
  delay = 0,
}: ProgressRingWidgetProps) {
  const offset = CIRCUMFERENCE * (1 - percent / 100)

  return (
    <WidgetCard title="Completed" delay={delay}>
      <div className="flex flex-1 flex-col items-center justify-center gap-2">
        <div className="relative" style={{ width: SIZE, height: SIZE }}>
          <svg aria-hidden="true" viewBox={`0 0 ${SIZE} ${SIZE}`} className="h-full w-full -rotate-90">
            <circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              fill="none"
              stroke="currentColor"
              strokeWidth="10"
              className="text-app"
            />
            <circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              fill="none"
              stroke="currentColor"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={offset}
              className="text-accent motion-safe:transition-[stroke-dashoffset] motion-safe:duration-500 motion-safe:ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-2xl font-semibold tabular-nums text-ink">{percent}%</span>
          </div>
        </div>
        <p className="text-xs text-muted">
          {done} of {total} {total === 1 ? 'task' : 'tasks'} done
        </p>
      </div>
    </WidgetCard>
  )
}
