import type { ReactNode } from 'react'

type WidgetCardProps = {
  title: string
  /** Optional right-aligned header content, e.g. a count pill. */
  header?: ReactNode
  /** Mount stagger in ms; the animation itself is CSS-only. */
  delay?: number
  children: ReactNode
}

/** Shared white card shell so every dashboard widget has the same frame. */
export default function WidgetCard({ title, header, delay = 0, children }: WidgetCardProps) {
  return (
    <section
      style={{ animationDelay: `${delay}ms` }}
      className="flex h-full min-h-[12rem] flex-col rounded-2xl border border-line bg-surface p-5 shadow-sm motion-safe:animate-card-rise lg:min-h-[12.5rem]"
    >
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-muted">{title}</h2>
        {header}
      </div>
      <div className="mt-3 flex flex-1 flex-col">{children}</div>
    </section>
  )
}
