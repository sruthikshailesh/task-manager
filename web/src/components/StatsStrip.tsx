type StatsStripProps = {
  total: number
  inProgress: number
  completed: number
}

const cards = [
  { label: 'Total', key: 'total', dot: 'bg-accent', top: 'border-t-accent' },
  { label: 'In progress', key: 'inProgress', dot: 'bg-gold', top: 'border-t-gold' },
  { label: 'Completed', key: 'completed', dot: 'bg-success', top: 'border-t-success' },
] as const

/** Presentational summary cards; counts are computed by the dashboard. */
export default function StatsStrip({ total, inProgress, completed }: StatsStripProps) {
  const values = { total, inProgress, completed }

  return (
    <div className="grid grid-cols-3 gap-2 sm:gap-4">
      {cards.map((card) => (
        <div
          key={card.key}
          className={`rounded-xl border border-line border-t-[3px] bg-surface p-3 shadow-sm sm:p-4 ${card.top}`}
        >
          <div className="flex items-center gap-1.5">
            <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${card.dot}`} />
            <span className="min-w-0 text-[10px] font-medium uppercase leading-tight tracking-wide text-muted sm:text-xs">
              {card.label}
            </span>
          </div>
          <p
            key={values[card.key]}
            className="mt-1 text-xl font-semibold text-ink motion-safe:animate-number-fade sm:mt-2 sm:text-2xl"
          >
            {values[card.key]}
          </p>
        </div>
      ))}
    </div>
  )
}
