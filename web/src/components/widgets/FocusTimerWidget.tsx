import { useEffect, useRef, useState } from 'react'
import WidgetCard from './WidgetCard'

const TOTAL_SECONDS = 25 * 60
const RADIUS = 38
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  const rest = seconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`
}

type FocusTimerWidgetProps = { delay?: number }

/** In-memory 25 minute focus timer. Nothing is persisted. */
export default function FocusTimerWidget({ delay = 0 }: FocusTimerWidgetProps) {
  const [remaining, setRemaining] = useState(TOTAL_SECONDS)
  const [running, setRunning] = useState(false)
  // Mirror of `remaining` for the interval, so the tick can stop itself without
  // a follow-up effect or a state write inside a state updater.
  const remainingRef = useRef(TOTAL_SECONDS)

  useEffect(() => {
    if (!running) return

    const id = window.setInterval(() => {
      if (remainingRef.current <= 1) {
        remainingRef.current = 0
        setRemaining(0)
        setRunning(false)
        return
      }
      remainingRef.current -= 1
      setRemaining(remainingRef.current)
    }, 1000)

    return () => window.clearInterval(id)
  }, [running])

  function handleStart() {
    if (remainingRef.current === 0) {
      remainingRef.current = TOTAL_SECONDS
      setRemaining(TOTAL_SECONDS)
    }
    setRunning(true)
  }

  function handleReset() {
    remainingRef.current = TOTAL_SECONDS
    setRemaining(TOTAL_SECONDS)
    setRunning(false)
  }

  const complete = remaining === 0
  const offset = CIRCUMFERENCE * (1 - remaining / TOTAL_SECONDS)

  return (
    <WidgetCard title="Focus timer" delay={delay}>
      <div className="flex flex-1 items-center gap-4">
        <div className="relative h-[88px] w-[88px] shrink-0">
          <svg aria-hidden="true" viewBox="0 0 88 88" className="h-full w-full -rotate-90">
            <circle
              cx="44"
              cy="44"
              r={RADIUS}
              fill="none"
              stroke="currentColor"
              strokeWidth="6"
              className="text-app"
            />
            <circle
              cx="44"
              cy="44"
              r={RADIUS}
              fill="none"
              stroke="currentColor"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={offset}
              className="text-accent motion-safe:transition-[stroke-dashoffset] motion-safe:duration-1000 motion-safe:ease-linear"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span role="timer" aria-live="off" className="text-xl font-semibold tabular-nums text-ink">
              {formatTime(remaining)}
            </span>
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <p className="text-xs text-muted">Deep work</p>
          {complete ? (
            <p className="text-sm font-medium text-success-ink">Session complete</p>
          ) : null}
          <button
            type="button"
            onClick={running ? () => setRunning(false) : handleStart}
            className="min-h-11 rounded-lg bg-sidebar px-3 text-sm font-semibold text-white shadow-sm hover:bg-sidebar-soft motion-safe:transition motion-safe:duration-150 motion-safe:active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            {running ? 'Pause' : 'Start'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="min-h-11 rounded-lg border border-line bg-white px-3 text-sm font-medium text-ink hover:bg-app motion-safe:transition motion-safe:duration-150 motion-safe:active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            Reset
          </button>
        </div>
      </div>
    </WidgetCard>
  )
}
