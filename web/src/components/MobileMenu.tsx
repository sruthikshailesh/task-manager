import { useEffect, useRef, useState } from 'react'
import RealtimeStatus from './RealtimeStatus'
import type { RealtimeStatusValue } from '../hooks/useTasks'

type MobileMenuProps = {
  userEmail: string
  realtimeStatus: RealtimeStatusValue
  onLogout: () => void
  signingOut: boolean
}

/**
 * Header account controls. Below sm they collapse into a menu button and a
 * small panel; from sm up the same elements sit inline in the header row.
 */
export default function MobileMenu({
  userEmail,
  realtimeStatus,
  onLogout,
  signingOut,
}: MobileMenuProps) {
  const [open, setOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setOpen(false)
      buttonRef.current?.focus()
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open])

  function handleLogout() {
    setOpen(false)
    onLogout()
  }

  return (
    <div className="relative ml-auto flex min-w-0 items-center justify-end gap-3">
      <button
        ref={buttonRef}
        type="button"
        aria-label="Open menu"
        aria-expanded={open}
        onClick={() => setOpen((previous) => !previous)}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-line bg-white text-ink hover:bg-app motion-safe:transition motion-safe:duration-150 motion-safe:active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 sm:hidden"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          className="h-5 w-5"
        >
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>

      <div
        className={`${
          open ? 'flex' : 'hidden'
        } absolute right-0 top-full z-20 mt-2 w-64 max-w-[calc(100vw-2rem)] flex-col items-stretch gap-3 rounded-xl border border-line bg-surface p-4 shadow-lg sm:static sm:mt-0 sm:flex sm:w-auto sm:max-w-none sm:flex-row sm:items-center sm:gap-3 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none`}
      >
        <span className="min-w-0 truncate text-sm text-muted sm:max-w-[16rem]">
          {userEmail}
        </span>
        <RealtimeStatus status={realtimeStatus} />
        <button
          type="button"
          onClick={handleLogout}
          disabled={signingOut}
          className="min-h-11 w-full rounded-lg border border-line bg-white px-3 text-sm font-medium text-ink hover:bg-app motion-safe:transition motion-safe:duration-150 motion-safe:active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-10 sm:w-auto sm:shrink-0"
        >
          {signingOut ? 'Logging out...' : 'Log out'}
        </button>
      </div>
    </div>
  )
}
