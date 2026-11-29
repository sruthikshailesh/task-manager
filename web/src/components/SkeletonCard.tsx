/**
 * Loading placeholder with the same box, border, radius and spacing as
 * TaskCard, so the list does not jump when the tasks arrive. The shimmer only
 * runs under motion-safe; otherwise the bars stay a flat grey.
 */
export default function SkeletonCard() {
  return (
    <li
      aria-hidden="true"
      className="relative w-full overflow-hidden rounded-xl border border-line bg-surface p-4 pl-5 shadow-sm sm:p-5 sm:pl-6"
    >
      <span className="absolute inset-y-3 left-0 w-1 rounded-r-full bg-line" />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0 flex-1">
          <div className="h-4 w-2/3 rounded bg-line/80 sm:h-5" />
          <div className="mt-2 h-3 w-full rounded bg-line/60" />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <div className="h-4 w-14 rounded-full bg-line/60" />
            <div className="h-4 w-16 rounded-full bg-line/60" />
            <div className="h-3 w-24 rounded bg-line/50" />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:shrink-0 sm:flex-col sm:items-end">
          <div className="h-11 w-32 rounded-lg bg-line/50 sm:h-8" />
          <div className="h-11 w-28 rounded-lg bg-line/40 sm:h-7" />
        </div>
      </div>

      <span className="pointer-events-none absolute inset-0 motion-safe:animate-shimmer bg-gradient-to-r from-transparent via-white/60 to-transparent" />
    </li>
  )
}
