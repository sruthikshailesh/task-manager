import { useEffect, useState } from 'react'

type StatsStripProps = {
  total: number
  inProgress: number
  completed: number
}

const MAX_DOTS = 24

const cardTone = {
  total: 'bg-accent-soft text-accent',
  inProgress: 'bg-gold-soft text-warning-ink',
  completed: 'bg-success-soft text-success-ink',
} as const

const barTone = {
  inProgress: 'bg-gold',
  completed: 'bg-success',
} as const

/** Presentational summary cards; counts are computed by the dashboard. */
export default function StatsStrip({ total, inProgress, completed }: StatsStripProps) {
  // Bars start empty and grow to their real width on mount, so the transition
  // has something to animate. Later value changes transition the same way.
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setMounted(true))
    return () => window.cancelAnimationFrame(frame)
  }, [])

  function percent(value: number): number {
    if (total === 0) return 0
    return Math.round((value / total) * 100)
  }

  const bars = [
    { key: 'inProgress', label: 'In progress', value: inProgress },
    { key: 'completed', label: 'Completed', value: completed },
  ] as const

  return (
    <div className="grid grid-cols-3 gap-2 sm:gap-3">
      <div className="rounded-2xl border border-line bg-surface p-3 shadow-sm motion-safe:animate-card-rise sm:p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-muted">Total</p>
            <p key={total} className="mt-1 text-xl font-semibold text-ink motion-safe:animate-number-fade sm:text-2xl">
              {total}
            </p>
            <span className={`mt-2 inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${cardTone.total}`}>
              {total - completed > 0 ? 'Active' : 'None yet'}
            </span>
          </div>
          <div aria-hidden="true" className="flex max-w-16 flex-wrap justify-end gap-1 pt-1">
            {Array.from({ length: Math.min(total, MAX_DOTS) }, (_, index) => (
              <span key={index} className="h-1.5 w-1.5 rounded-full bg-accent" />
            ))}
          </div>
        </div>
      </div>

      {bars.map((bar, index) => {
        const value = percent(bar.value)

        return (
          <div
            key={bar.key}
            style={{ animationDelay: `${(index + 1) * 60}ms` }}
            className="rounded-2xl border border-line bg-surface p-3 shadow-sm motion-safe:animate-card-rise sm:p-4"
          >
            <p className="truncate text-xs font-medium text-muted">{bar.label}</p>
            <p key={bar.value} className="mt-1 text-xl font-semibold text-ink motion-safe:animate-number-fade sm:text-2xl">
              {bar.value}
            </p>
            <span className={`mt-2 inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${cardTone[bar.key]}`}>
              {value}% of total
            </span>
            <div
              aria-hidden="true"
              className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-app"
            >
              <div
                style={{ width: mounted ? `${value}%` : '0%' }}
                className={`h-full rounded-full motion-safe:transition-[width] motion-safe:duration-500 motion-safe:ease-out ${barTone[bar.key]}`}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}
