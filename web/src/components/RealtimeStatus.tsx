type RealtimeStatusValue = 'SUBSCRIBED' | 'CHANNEL_ERROR' | 'TIMED_OUT' | 'CLOSED' | 'CONNECTING'

type RealtimeStatusProps = {
  status: RealtimeStatusValue
}

export default function RealtimeStatus({ status }: RealtimeStatusProps) {
  const isLive = status === 'SUBSCRIBED'
  const isConnecting = status === 'CONNECTING'

  const pillClasses = isLive
    ? 'bg-success-soft text-success-ink'
    : isConnecting
      ? 'bg-app text-muted'
      : 'bg-warning-soft text-warning-ink'
  const dotClasses = isLive
    ? 'bg-success motion-safe:animate-pulse-slow'
    : isConnecting
      ? 'bg-muted'
      : 'bg-gold'
  const label = isLive
    ? 'Live'
    : isConnecting
      ? 'Connecting…'
      : 'Offline. Changes may not update live. Refresh to reconnect.'

  return (
    <span
      role="status"
      aria-live="polite"
      className={`flex min-w-0 items-center gap-2 rounded-full px-2.5 py-1 text-xs leading-snug ${pillClasses}`}
    >
      <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${dotClasses}`} />
      <span className="min-w-0 break-words">{label}</span>
    </span>
  )
}
