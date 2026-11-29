import { useEffect, useState } from 'react'
import WidgetCard from './WidgetCard'

type CreatedPerWeekWidgetProps = {
  days: { label: string; count: number }[]
  delay?: number
}

/** Tasks created on each of the last seven days, oldest first. */
export default function CreatedPerWeekWidget({ days, delay = 0 }: CreatedPerWeekWidgetProps) {
  const max = days.reduce((highest, day) => Math.max(highest, day.count), 0)
  // Bars start flat and grow to their real height on mount.
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setMounted(true))
    return () => window.cancelAnimationFrame(frame)
  }, [])

  return (
    <WidgetCard title="Created this week" delay={delay}>
      <div className="flex flex-1 items-end justify-between gap-1.5">
        {days.map((day, index) => {
          const isToday = index === days.length - 1
          const raw = max === 0 ? 0 : (day.count / max) * 100
          const height = day.count === 0 ? 0 : Math.max(raw, 10)

          return (
            <div key={day.label} className="flex min-w-0 flex-1 flex-col items-center gap-1">
              <span className="h-3 text-[10px] font-medium leading-3 tabular-nums text-muted">
                {day.count > 0 ? day.count : ''}
              </span>
              <div aria-hidden="true" className="flex h-16 w-full items-end">
                <div
                  style={{ height: mounted ? `${height}%` : '0%' }}
                  className={`w-full rounded-t-md motion-safe:transition-[height] motion-safe:duration-500 motion-safe:ease-out ${
                    isToday ? 'bg-gold' : 'bg-accent'
                  }`}
                />
              </div>
              <span className="truncate text-[10px] text-muted">{day.label}</span>
            </div>
          )
        })}
      </div>
    </WidgetCard>
  )
}
