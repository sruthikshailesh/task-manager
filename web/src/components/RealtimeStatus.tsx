type RealtimeStatusValue = 'SUBSCRIBED' | 'CHANNEL_ERROR' | 'TIMED_OUT' | 'CLOSED' | 'CONNECTING'

type RealtimeStatusProps = {
  status: RealtimeStatusValue
  /** 'dark' is the variant used inside the sidebar rail. */
  variant?: 'light' | 'dark'
}

export default function RealtimeStatus({ status, variant = 'light' }: RealtimeStatusProps) {
  const isLive = status === 'SUBSCRIBED'
  const isConnecting = status === 'CONNECTING'
  const isDark = variant === 'dark'

  const pillClasses = isLive
    ? isDark
      ? 'bg-success/20 text-success-soft'
      : 'bg-success-soft text-success-ink'
    : isConnecting
      ? isDark
        ? 'bg-white/5 text-sidebar-muted'
        : 'bg-app text-muted'
      : isDark
        ? 'bg-gold/20 text-gold-soft'
        : 'bg-warning-soft text-warning-ink'
  const dotClasses = isLive
    ? 'bg-success motion-safe:animate-pulse-slow'
    : isConnecting
      ? isDark
        ? 'bg-sidebar-muted'
        : 'bg-muted'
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
