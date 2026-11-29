import { useEffect, useState } from 'react'
import WidgetCard from './WidgetCard'

type PriorityBreakdownWidgetProps = {
  counts: { high: number; medium: number; low: number }
  delay?: number
}

// Same colour mapping as the priority accent strip on task cards.
const rows = [
  { key: 'high', label: 'High', bar: 'bg-danger' },
  { key: 'medium', label: 'Medium', bar: 'bg-gold' },
  { key: 'low', label: 'Low', bar: 'bg-muted/40' },
] as const

/** Share of all tasks in each priority, as three horizontal bars. */
export default function PriorityBreakdownWidget({ counts, delay = 0 }: PriorityBreakdownWidgetProps) {
  const total = counts.high + counts.medium + counts.low
  // Bars start empty and grow to their real width on mount.
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setMounted(true))
    return () => window.cancelAnimationFrame(frame)
  }, [])

  return (
    <WidgetCard title="By priority" delay={delay}>
      <div className="flex flex-1 flex-col justify-center gap-3">
        {rows.map((row) => {
          const value = counts[row.key]
          const width = total === 0 ? 0 : Math.round((value / total) * 100)

          return (
            <div key={row.key}>
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="font-medium text-ink">{row.label}</span>
                <span className="tabular-nums text-muted">{value}</span>
              </div>
              <div aria-hidden="true" className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-app">
                <div
                  style={{ width: mounted ? `${width}%` : '0%' }}
                  className={`h-full rounded-full motion-safe:transition-[width] motion-safe:duration-500 motion-safe:ease-out ${row.bar}`}
                />
              </div>
            </div>
          )
        })}
      </div>
    </WidgetCard>
  )
}
